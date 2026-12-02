<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Onb\Services\Registro;
use App\Modulos\Plt\Services\Ruc;
use App\Support\TenantContext;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** ONB-01 · registro de una empresa desde la página pública: código al correo y alta en prueba al verificarlo. */
class OnbTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-11-19 10:00:00', 'America/Lima'));
        $this->withoutMiddleware(ThrottleRequests::class);
    }

    private function publico(): static
    {
        $this->flushHeaders();

        return $this->withHeaders(['Accept' => 'application/json']);
    }

    private function datos(array $cambios = []): array
    {
        return $cambios + [
            'ruc' => '20100047218', 'legal_name' => 'Distribuidora Cárnica del Norte SAC', 'trade_name' => 'Carnes del Norte', 'business_type' => 'DISTRIBUIDORA',
            'tax_regime' => 'MYPE', 'fiscal_address' => 'Av. Industrial 123, Trujillo', 'plan_code' => 'CRECIMIENTO', 'contact_name' => 'Rosa Medina Paz',
            'email' => 'Rosa.Medina@CarnesDelNorte.pe', 'phone' => '987654321', 'password' => 'Norte#Carnes2026', 'password_confirmation' => 'Norte#Carnes2026', 'terms' => true,
        ];
    }

    public function test_registro_verificacion_y_alta_en_prueba(): void
    {
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos())->assertCreated()->assertJsonPath('email', 'rosa.medina@carnesdelnorte.pe');
        $codigo = Registro::$ultimoCodigo;
        $this->assertDatabaseHas('tenant_signups', ['ruc' => '20100047218', 'status' => 'PENDING']);
        $this->assertNull(DB::table('tenants')->where('ruc', '20100047218')->value('id'), 'Sin verificar no hay empresa');

        // Código errado: avisa cuántos intentos quedan.
        $this->publico()->postJson('/api/v1/publico/registro/verificar', ['email' => 'rosa.medina@carnesdelnorte.pe', 'codigo' => 'ZZZZZZ'])
            ->assertStatus(422)->assertJsonFragment(['El código no es correcto. Te quedan 4 intento(s).']);
        $r = $this->publico()->postJson('/api/v1/publico/registro/verificar', ['email' => 'rosa.medina@carnesdelnorte.pe', 'codigo' => strtolower($codigo)])
            ->assertOk()->assertJsonPath('dias', 14);
        $id = $r->json('tenant_id');

        $s = DB::table('tenant_signups')->where('ruc', '20100047218')->first();
        $this->assertSame('PROVISIONED', $s->status);
        $this->assertNull($s->password_hash, 'La contraseña no queda en el registro');
        $this->assertSame('TRIAL', DB::table('subscriptions')->where('tenant_id', $id)->value('status'));
        TenantContext::set(TenantContext::find($id));
        $this->assertSame('ACTIVE', DB::table('users')->where('email', 'rosa.medina@carnesdelnorte.pe')->value('status'));
        $this->assertSame('Av. Industrial 123, Trujillo', DB::table('companies')->value('fiscal_address'));
        TenantContext::set(null);

        // Entra a su sistema con la contraseña que eligió.
        $token = $this->ingresar(self::DG, 'rosa.medina@carnesdelnorte.pe', 'Norte#Carnes2026');
        $this->desde(self::DG, $token)->getJson('/api/v1/me')->assertOk()->assertJsonPath('tenant.id', $id);
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TENANT_SIGNUP', 'target_tenant_id' => $id]);

        // El mismo RUC ya no se puede registrar.
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['email' => 'otra@carnesdelnorte.pe']))->assertStatus(422)->assertJsonValidationErrors('ruc');
    }

    public function test_validaciones_del_registro(): void
    {
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['ruc' => '20100047219']))->assertStatus(422)->assertJsonValidationErrors('ruc');
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['ruc' => '20609147254']))->assertStatus(422)->assertJsonValidationErrors('ruc');
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['password' => 'corta', 'password_confirmation' => 'corta']))->assertStatus(422)->assertJsonValidationErrors('password');
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['terms' => false]))->assertStatus(422)->assertJsonValidationErrors('terms');
        // La trampa para robots responde igual pero no guarda.
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['sitio_web' => 'http://spam']))->assertCreated();
        $this->assertSame(0, DB::table('tenant_signups')->count());

        // Un registro en curso con otro correo bloquea el RUC; con el mismo correo manda un código nuevo.
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos())->assertCreated();
        $primero = Registro::$ultimoCodigo;
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['email' => 'otra@carnesdelnorte.pe']))->assertStatus(422)->assertJsonValidationErrors('ruc');
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos())->assertCreated();
        $this->assertSame(1, DB::table('tenant_signups')->count());
        $this->publico()->postJson('/api/v1/publico/registro/verificar', ['email' => 'rosa.medina@carnesdelnorte.pe', 'codigo' => $primero === Registro::$ultimoCodigo ? 'ZZZZZZ' : $primero])
            ->assertStatus(422);
    }

    public function test_cinco_intentos_y_vencimiento(): void
    {
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos())->assertCreated();
        for ($i = 0; $i < 5; $i++) {
            $this->publico()->postJson('/api/v1/publico/registro/verificar', ['email' => 'rosa.medina@carnesdelnorte.pe', 'codigo' => 'ZZZZZZ'])->assertStatus(422);
        }
        $this->assertSame('EXPIRED', DB::table('tenant_signups')->value('status'));

        // Otro registro vence a las 48 horas del código.
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos())->assertCreated();
        $codigo = Registro::$ultimoCodigo;
        $this->travel(49)->hours();
        $this->publico()->postJson('/api/v1/publico/registro/verificar', ['email' => 'rosa.medina@carnesdelnorte.pe', 'codigo' => $codigo])
            ->assertStatus(422)->assertJsonFragment(['El código venció. Vuelve a registrarte para recibir uno nuevo.']);
    }

    public function test_ruc_en_sunat_rechaza_no_habido_y_de_baja_y_guarda_como_nos_conocio(): void
    {
        $vienesa = Ruc::conVerificador('2061234501');
        $noHabido = Ruc::conVerificador('2048899105');
        $baja = Ruc::conVerificador('2052200306');

        // Consulta del padrón: los conocidos traen sus datos; un RUC desconocido no inventa nada.
        $r = $this->publico()->getJson("/api/v1/publico/ruc/{$vienesa}")->assertOk();
        $this->assertSame([true, 'CHARCUTERÍA LA VIENESA SAC', 'ACTIVO', 'HABIDO', true],
            [$r->json('encontrado'), $r->json('legal_name'), $r->json('status'), $r->json('condition'), $r->json('puede_registrarse')]);
        $this->assertSame([false, true, null], [$this->publico()->getJson('/api/v1/publico/ruc/20100047218')->json('encontrado'),
            $this->publico()->getJson('/api/v1/publico/ruc/20100047218')->json('puede_registrarse'), $this->publico()->getJson('/api/v1/publico/ruc/20100047218')->json('legal_name')]);
        $n = $this->publico()->getJson("/api/v1/publico/ruc/{$noHabido}")->assertOk();
        $this->assertFalse($n->json('puede_registrarse'));
        $this->assertStringContainsString('NO HABIDO', $n->json('motivo'));
        $this->publico()->getJson('/api/v1/publico/ruc/20100047219')->assertStatus(422)->assertJsonPath('code', 'RN-ONB-01');
        $this->publico()->getJson('/api/v1/publico/ruc/123')->assertNotFound();

        // RN-ONB-01: NO HABIDO o de baja no se registran, aunque se salten la consulta.
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['ruc' => $noHabido]))->assertStatus(422)->assertJsonValidationErrors('ruc');
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['ruc' => $baja]))->assertStatus(422)->assertJsonValidationErrors('ruc');
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['ruc' => $vienesa, 'how_found' => 'radio']))->assertStatus(422)->assertJsonValidationErrors('how_found');

        // Se guarda cómo nos conoció y lo que respondió SUNAT.
        $this->publico()->postJson('/api/v1/publico/registro', $this->datos(['ruc' => $vienesa, 'how_found' => 'tiktok']))->assertCreated();
        $this->assertDatabaseHas('tenant_signups', ['ruc' => $vienesa, 'how_found' => 'tiktok', 'sunat_status' => 'ACTIVO', 'sunat_condition' => 'HABIDO']);
        // El origen sale de lo elegido o, si no, del utm_source del enlace.
        $this->assertSame('tiktok', Registro::origen((object) ['how_found' => 'tiktok', 'source' => '?utm_source=google']));
        $this->assertSame('meta', Registro::origen((object) ['how_found' => null, 'source' => '?utm_source=instagram&utm_medium=cpc']));
        $this->assertSame('directo', Registro::origen((object) ['how_found' => null, 'source' => null]));
    }
}
