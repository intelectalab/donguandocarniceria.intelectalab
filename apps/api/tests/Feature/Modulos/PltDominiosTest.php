<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Plt\Services\Dominios;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** PLT-13 Dominio de acceso (RN-PLT-19). tenant_hostnames es global: se prueba el aislamiento a mano. */
class PltDominiosTest extends TestCase
{
    private ?string $token = null;

    private function gerente(): static
    {
        return $this->desde(self::DG, $this->token ??= $this->ingresar(self::DG, 'rquispe@donguando.pe'));
    }

    protected function tearDown(): void
    {
        Dominios::$resolverTxt = null;
        parent::tearDown();
    }

    public function test_solo_ve_los_dominios_de_su_empresa(): void
    {
        $r = $this->gerente()->getJson('/api/v1/plt/dominios')->assertOk();
        $hosts = array_column($r->json('dominios'), 'hostname');

        $this->assertContains('cliente1.gestioncarnica.com', $hosts);
        $this->assertContains('sistema.donguando.com', $hosts);
        $this->assertNotContains('cliente2.gestioncarnica.com', $hosts);
        $this->assertSame('ACTIVE', $r->json('empresa.status'));

        // Uno asignado por la plataforma no se desactiva desde aquí.
        $local = collect($r->json('dominios'))->firstWhere('hostname', 'donguando.localhost');
        $this->assertTrue($local['plataforma']);
        $this->gerente()->postJson("/api/v1/plt/dominios/{$local['id']}/desactivar")->assertUnprocessable()->assertJsonPath('code', 'RN-PLT-19');
    }

    public function test_no_agrega_dominios_de_la_plataforma_ni_ajenos_ni_invalidos(): void
    {
        $agregar = fn (string $h) => $this->gerente()->postJson('/api/v1/plt/dominios', ['hostname' => $h]);

        $agregar('prueba.gestioncarnica.com')->assertUnprocessable()->assertJsonPath('code', 'RN-PLT-19')
            ->assertJsonPath('message', 'Los dominios de gestioncarnica.com los asigna Intelectalab: aquí solo se agrega un dominio propio.');
        $agregar('gestioncarnica.com')->assertUnprocessable()->assertJsonPath('code', 'RN-PLT-19');
        $agregar('otra.aycha.pe')->assertUnprocessable()->assertJsonPath('code', 'RN-PLT-19');
        $agregar('cliente2.gestioncarnica.com')->assertUnprocessable();
        $agregar('donguando.localhost')->assertUnprocessable();
        $agregar('no es un dominio')->assertUnprocessable();
        $agregar('192.168.0.10')->assertUnprocessable();
        // Ya registrado: no dice de qué empresa es.
        $agregar('sistema.donguando.com')->assertUnprocessable()
            ->assertJsonPath('message', 'sistema.donguando.com ya está registrado: cada dominio identifica a un solo cliente.');

        $nuevo = $agregar('Pedidos.DonGuando.pe')->assertCreated();
        $this->assertSame('pedidos.donguando.pe', $nuevo->json('hostname'));
        $this->assertSame('PENDING_DNS', $nuevo->json('status'));
        $this->assertStringStartsWith('gestioncarnica-verify=', $nuevo->json('verify_token'));
    }

    public function test_verifica_con_el_registro_txt_y_cambia_el_principal(): void
    {
        $nuevo = $this->gerente()->postJson('/api/v1/plt/dominios', ['hostname' => 'pedidos.donguando.pe'])->assertCreated()->json();

        Dominios::$resolverTxt = fn () => ['v=spf1 -all'];
        $this->gerente()->postJson("/api/v1/plt/dominios/{$nuevo['id']}/verificar")->assertUnprocessable()->assertJsonPath('code', 'RN-PLT-19');

        // El TXT va en «_gestioncarnica.<dominio>», porque el dominio mismo lleva el CNAME.
        Dominios::$resolverTxt = fn (string $h) => $h === '_gestioncarnica.pedidos.donguando.pe' ? [$nuevo['verify_token']] : [];
        $this->gerente()->postJson("/api/v1/plt/dominios/{$nuevo['id']}/verificar", ['primary' => true])->assertOk()
            ->assertJsonPath('status', 'ACTIVE')->assertJsonPath('is_primary', true);

        $principales = array_values(array_filter($this->gerente()->getJson('/api/v1/plt/dominios')->json('dominios'), fn ($d) => $d['is_primary']));
        $this->assertSame(['pedidos.donguando.pe'], array_column($principales, 'hostname'));
        $this->gerente()->postJson("/api/v1/plt/dominios/{$nuevo['id']}/desactivar")->assertUnprocessable(); // es el principal
    }

    public function test_no_toca_dominios_de_otra_empresa(): void
    {
        $this->gerente()->getJson('/api/v1/me')->assertOk();
        $ajeno = DB::table('tenant_hostnames')->where('hostname', 'cliente2.gestioncarnica.com')->value('id');

        foreach (['verificar', 'principal', 'desactivar'] as $accion) {
            $this->gerente()->postJson("/api/v1/plt/dominios/{$ajeno}/{$accion}")->assertUnprocessable()->assertJsonPath('message', 'Dominio no encontrado.');
        }
        $this->assertSame('ACTIVE', DB::table('tenant_hostnames')->where('id', $ajeno)->value('status'));
    }

    public function test_sin_el_permiso_solo_ve(): void
    {
        $admin = $this->desde(self::DG, $this->ingresar(self::DG, 'chuaman@donguando.pe'));
        $admin->getJson('/api/v1/plt/dominios')->assertOk();
        $admin->postJson('/api/v1/plt/dominios', ['hostname' => 'pedidos.donguando.pe'])->assertForbidden();
    }

    public function test_mixto_el_dominio_propio_decide_la_empresa_y_lo_demas_sigue_por_el_ingreso_general(): void
    {
        DB::table('tenant_hostnames')->where('hostname', 'sistema.donguando.com')->update(['status' => 'ACTIVE', 'verified_at' => now()]);
        // Por el dominio propio verificado de Don Guando, la pantalla de ingreso ya es de Don Guando.
        $this->desde('sistema.donguando.com')->getJson('/api/v1/tenant')->assertOk()->assertJsonPath('short', fn ($v) => $v !== null);
        // Su gente ingresa por ahí; alguien de otra empresa no, aunque su clave sea correcta.
        $token = $this->ingresar('sistema.donguando.com', 'rquispe@donguando.pe');
        $this->desde('sistema.donguando.com')->postJson('/api/v1/auth/login', ['email' => 'hsalas@carnesselectas.pe', 'password' => self::CLAVE])
            ->assertClientError();
        $this->desde('sistema.donguando.com', $token)->getJson('/api/v1/me')->assertOk();

        // Una sesión de otra empresa no sirve en el dominio de Don Guando.
        $otra = $this->ingresar(self::CS, 'hsalas@carnesselectas.pe');
        $this->desde('sistema.donguando.com', $otra)->getJson('/api/v1/me')->assertUnauthorized()->assertJsonPath('code', 'TENANT_MISMATCH');

        // Por la dirección general (un dominio sin registrar), todo sigue como siempre: la empresa sale del token.
        $this->desde('gestioncarnica.example', $otra)->getJson('/api/v1/me')->assertOk()->assertJsonPath('tenant.short', 'Carnes Selectas');
        $this->desde('gestioncarnica.example', $token)->getJson('/api/v1/me')->assertOk()->assertJsonPath('tenant.short', fn ($v) => $v !== 'Carnes Selectas');
    }

    public function test_un_dominio_desactivado_ya_no_identifica_a_la_empresa(): void
    {
        DB::table('tenant_hostnames')->where('hostname', 'sistema.donguando.com')->update(['status' => 'INACTIVE']);
        // Sin dominio registrado es la dirección general: sin token no hay empresa.
        $this->desde('sistema.donguando.com')->getJson('/api/v1/tenant/logo')->assertNotFound();
    }

    public function test_los_enlaces_de_los_correos_usan_el_dominio_principal_propio(): void
    {
        $this->gerente()->getJson('/api/v1/me')->assertOk();
        $dg = DB::table('tenant_hostnames')->where('hostname', 'sistema.donguando.com')->value('tenant_id');
        DB::table('tenant_hostnames')->where('tenant_id', $dg)->update(['is_primary' => false]);
        $this->assertSame(rtrim((string) config('app.url'), '/'), Dominios::base($dg));

        DB::table('tenant_hostnames')->where('hostname', 'sistema.donguando.com')->update(['is_primary' => true, 'status' => 'ACTIVE']);
        $this->assertSame('https://sistema.donguando.com', Dominios::base($dg));

        // Un subdominio de gestioncarnica.com asignado por Intelectalab sí lleva los enlaces.
        DB::table('tenant_hostnames')->where('tenant_id', $dg)->update(['is_primary' => false]);
        DB::table('tenant_hostnames')->where('hostname', 'cliente1.gestioncarnica.com')->update(['is_primary' => true]);
        $this->assertSame('https://cliente1.gestioncarnica.com', Dominios::base($dg));

        // Uno interno (localhost, aycha.pe) como principal no cambia la dirección de los enlaces.
        DB::table('tenant_hostnames')->where('tenant_id', $dg)->update(['is_primary' => false]);
        DB::table('tenant_hostnames')->where('hostname', 'donguando.localhost')->update(['is_primary' => true, 'status' => 'ACTIVE']);
        $this->assertSame(rtrim((string) config('app.url'), '/'), Dominios::base($dg));
    }

    /** La raíz de la plataforma no es de ninguna empresa aunque PLATAFORMA_HOSTS venga vacía; sus subdominios sí. */
    public function test_raiz_de_la_plataforma_reservada_sin_variable_de_entorno(): void
    {
        config(['aycha.hosts_plataforma' => []]);
        $this->assertFalse(Dominios::esHostDeEmpresa('gestioncarnica.com'));
        $this->assertFalse(Dominios::esHostDeEmpresa('www.gestioncarnica.com'));
        $this->assertFalse(Dominios::esHostDeEmpresa('donguando.aycha.pe'));
        $this->assertTrue(Dominios::esHostDeEmpresa('donguando.gestioncarnica.com'));
        $this->assertTrue(Dominios::esDeLaPlataforma('donguando.gestioncarnica.com'));
    }

    public function test_la_direccion_general_no_se_puede_registrar(): void
    {
        config(['aycha.hosts_plataforma' => ['gestioncarnica.intelectalab.com']]);
        $this->gerente()->postJson('/api/v1/plt/dominios', ['hostname' => 'gestioncarnica.intelectalab.com'])->assertUnprocessable();
        $this->assertSame('gestioncarnica.intelectalab.com', $this->gerente()->getJson('/api/v1/plt/dominios')->json('cname'));
    }

    public function test_subdominio_de_plataforma_asignado_identifica_a_la_empresa_y_se_publica(): void
    {
        config(['aycha.hosts_plataforma' => ['gestioncarnica.com', 'www.gestioncarnica.com']]);
        $this->gerente()->getJson('/api/v1/me')->assertOk();
        $dg = DB::table('tenant_hostnames')->where('hostname', self::DG)->value('tenant_id');

        // Un cliente no puede registrar un subdominio de gestioncarnica.com por su cuenta.
        $this->gerente()->postJson('/api/v1/plt/dominios', ['hostname' => 'donguando.gestioncarnica.com'])->assertUnprocessable();

        // Cuando Intelectalab lo asigna en tenant_hostnames como ACTIVE + principal, identifica a Don Guando.
        DB::table('tenant_hostnames')->where('tenant_id', $dg)->update(['is_primary' => false]);
        DB::table('tenant_hostnames')->insert([
            'tenant_id' => $dg, 'hostname' => 'donguando.gestioncarnica.com', 'is_primary' => true,
            'status' => 'ACTIVE', 'verified_at' => now(), 'created_at' => now(), 'updated_at' => now(),
        ]);

        try {
            $this->desde('donguando.gestioncarnica.com')->getJson('/api/v1/tenant')->assertOk()->assertJsonPath('short', fn ($v) => $v !== null);
            $this->assertSame('https://donguando.gestioncarnica.com', Dominios::base($dg));

            // Una sesión de otra empresa no sirve en donguando.gestioncarnica.com.
            $otra = $this->ingresar(self::CS, 'hsalas@carnesselectas.pe');
            $this->desde('donguando.gestioncarnica.com', $otra)->getJson('/api/v1/me')->assertUnauthorized()->assertJsonPath('code', 'TENANT_MISMATCH');

            // Aparece en plt:dominios-activos para certificado y Nginx.
            $this->artisan('plt:dominios-activos')->expectsOutputToContain('donguando.gestioncarnica.com')->assertSuccessful();
        } finally {
            DB::table('tenant_hostnames')->where('hostname', 'donguando.gestioncarnica.com')->delete();
            DB::table('tenant_hostnames')->where('hostname', self::DG)->update(['is_primary' => true]);
        }
    }
}
