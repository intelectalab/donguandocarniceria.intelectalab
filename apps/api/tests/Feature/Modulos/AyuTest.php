<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Support\Totp;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** AYU-03 Manual en PDF y AYU-04 Contenido del manual (consola). */
class AyuTest extends TestCase
{
    private const VENDEDORA = 'ana.torres@donguando.pe';

    private const GERENTE = 'rquispe@donguando.pe';

    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    private array $secretos = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(ThrottleRequests::class);
    }

    private function consola(?string $token = null): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->withHeaders(['Accept' => 'application/json'] + ($token ? ['Authorization' => "Bearer {$token}"] : []));
    }

    private function activar(string $email, string $codigo): void
    {
        $prep = $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA,
            'password_confirmation' => self::CLAVE_CONSOLA])->assertOk();
        $this->secretos[$email] = $prep->json('secreto');
        $this->consola()->postJson('/api/v1/consola/activar', ['email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA,
            'password_confirmation' => self::CLAVE_CONSOLA, 'totp' => Totp::codigo($this->secretos[$email], Totp::pasoActual())])->assertOk();
    }

    private function entrar(string $email): string
    {
        $this->travel(31)->seconds();

        return $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($this->secretos[$email], Totp::pasoActual())])->assertOk()->json('token');
    }

    private function cuentas(string ...$roles): array
    {
        $this->activar('ana.rios@intelectalab.com', UsuariosPlataforma::primeraCuenta('ana.rios@intelectalab.com', 'Ana Ríos Paredes'));
        $out = ['admin' => $this->entrar('ana.rios@intelectalab.com')];
        foreach ($roles as $rol) {
            $email = strtolower($rol).'@intelectalab.com';
            $this->consola($out['admin'])->postJson('/api/v1/consola/usuarios', ['email' => $email, 'full_name' => "Persona {$rol}", 'role' => $rol])->assertCreated();
            $this->activar($email, UsuariosPlataforma::$ultimoCodigo);
            $out[$rol] = $this->entrar($email);
        }

        return $out;
    }

    private function pantalla(string $que = 'Tomas el pedido del cliente.'): array
    {
        return ['queHaces' => $que, 'acciones' => [['boton' => 'Guardar', 'hace' => 'Guarda el pedido.']], 'pasos' => ['Elige el cliente.', 'Agrega productos.'],
            'dudas' => [['pregunta' => '¿Puedo cambiarlo?', 'respuesta' => 'Sí, hasta que salga.']]];
    }

    public function test_editar_el_manual_en_la_consola_con_historial_y_volver_al_texto_del_sistema(): void
    {
        $t = $this->cuentas('SUPPORT_L1', 'SUPPORT_L2');

        // Solo consulta: soporte nivel 1 lo ve pero no lo edita.
        $this->consola($t['SUPPORT_L1'])->getJson('/api/v1/consola/ayuda')->assertOk()->assertJsonPath('ediciones', []);
        $this->consola($t['SUPPORT_L1'])->putJson('/api/v1/consola/ayuda/PED-02', ['contenido' => $this->pantalla(), 'motivo' => 'Mejor redacción'])
            ->assertStatus(422)->assertJsonFragment(['code' => 'RN-OPS-10']);

        // Validación: falta el texto principal, largos y claves que no existen.
        $this->consola($t['SUPPORT_L2'])->putJson('/api/v1/consola/ayuda/PED-02', ['contenido' => ['queHaces' => '  ', 'acciones' => [], 'pasos' => [], 'dudas' => []], 'motivo' => 'Mejor redacción'])
            ->assertStatus(422)->assertJsonValidationErrors(['queHaces']);
        $this->consola($t['SUPPORT_L2'])->putJson('/api/v1/consola/ayuda/XX', ['contenido' => $this->pantalla(), 'motivo' => 'Mejor redacción'])->assertNotFound();
        $this->consola($t['SUPPORT_L2'])->putJson('/api/v1/consola/ayuda/PED-02', ['contenido' => $this->pantalla(), 'motivo' => 'x'])
            ->assertStatus(422)->assertJsonValidationErrors(['motivo']);

        // Guarda una pantalla: texto limpio (sin caracteres de control ni campos de más), versión 1 y bitácora.
        $c = $this->pantalla("Tomas el pedido\u{0007} del cliente.\nCon su franja.") + ['html' => '<script>x</script>'];
        $r = $this->consola($t['SUPPORT_L2'])->putJson('/api/v1/consola/ayuda/PED-02', ['contenido' => $c, 'base_hash' => 'abc12345', 'motivo' => 'Mejor redacción'])->assertOk();
        $this->assertSame("Tomas el pedido del cliente.\nCon su franja.", $r->json('contenido.queHaces'));
        $this->assertArrayNotHasKey('html', $r->json('contenido'));
        $this->assertSame(1, $r->json('version'));
        $this->assertSame('Persona SUPPORT_L2', $r->json('por'));
        $this->assertSame(1, DB::table('platform_audit_log')->where('action', 'HELP_EDITED')->where('entity_id', 'PED-02')->count());

        // Un módulo y las preguntas generales.
        $this->consola($t['SUPPORT_L2'])->putJson('/api/v1/consola/ayuda/MOD-PED', ['contenido' => ['resumen' => 'Pedidos de todos los canales.', 'preguntas' => []], 'motivo' => 'Resumen nuevo'])->assertOk();
        $this->consola($t['admin'])->putJson('/api/v1/consola/ayuda/GENERAL', ['contenido' => ['preguntas' => [['pregunta' => '¿Cómo entro?', 'respuesta' => 'Con tu correo.']]]], ['motivo' => 'Pregunta nueva'])
            ->assertStatus(422);
        $this->consola($t['admin'])->putJson('/api/v1/consola/ayuda/GENERAL', ['contenido' => ['preguntas' => [['pregunta' => '¿Cómo entro?', 'respuesta' => 'Con tu correo.']]], 'motivo' => 'Pregunta nueva'])->assertOk();

        // Segunda edición: versión 2; la empresa recibe lo último.
        $this->consola($t['SUPPORT_L2'])->putJson('/api/v1/consola/ayuda/PED-02', ['contenido' => $this->pantalla('Registras el pedido.'), 'motivo' => 'Más corto'])->assertOk()->assertJsonPath('version', 2);
        $e = $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))->getJson('/api/v1/ayuda/ediciones')->assertOk();
        $this->assertSame('Registras el pedido.', $e->json('ediciones.PED-02.queHaces'));
        $this->assertSame('Pedidos de todos los canales.', $e->json('ediciones.MOD-PED.resumen'));
        $this->assertSame('¿Cómo entro?', $e->json('ediciones.GENERAL.preguntas.0.pregunta'));

        // Volver al texto del sistema: se borra lo editado, el historial queda (3 versiones) y la empresa deja de recibirlo.
        $v = $this->consola($t['SUPPORT_L2'])->postJson('/api/v1/consola/ayuda/PED-02/quitar', ['motivo' => 'El del sistema está bien'])->assertOk();
        $this->assertFalse($v->json('editada'));
        $this->assertSame(['REVERT', 'EDIT', 'EDIT'], array_column($v->json('historial'), 'accion'));
        $this->consola($t['SUPPORT_L2'])->postJson('/api/v1/consola/ayuda/PED-02/quitar', ['motivo' => 'El del sistema está bien'])->assertStatus(422)->assertJsonFragment(['code' => 'RN-AYU-02']);
        $this->assertSame(['GENERAL', 'MOD-PED'], array_column($this->consola($t['admin'])->getJson('/api/v1/consola/ayuda')->json('ediciones'), 'clave'));
        $e = $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))->getJson('/api/v1/ayuda/ediciones')->assertOk();
        $this->assertNull($e->json('ediciones.PED-02'));
    }

    public function test_manual_en_pdf_solo_con_lo_que_la_persona_puede_abrir(): void
    {
        $manual = [
            'alcance' => 'Todo lo que ves',
            'modulos' => [
                ['codigo' => 'PED', 'nombre' => 'Pedidos', 'resumen' => 'Pedidos de todos los canales.', 'pantallas' => [
                    ['codigo' => 'PED-02', 'nombre' => 'Nuevo pedido', ...$this->pantalla()],
                ], 'preguntas' => []],
                // La vendedora no abre Auditoría: no sale en el PDF aunque la web lo mande.
                ['codigo' => 'AUD', 'nombre' => 'Auditoría', 'resumen' => '', 'pantallas' => [
                    ['codigo' => 'AUD-01', 'nombre' => 'Cambios', ...$this->pantalla('<b>Secreto</b>')],
                ]],
                // Una pantalla que no es del módulo indicado tampoco pasa.
                ['codigo' => 'CLI', 'nombre' => 'Clientes', 'pantallas' => [['codigo' => 'AUD-02', 'nombre' => 'Otra', ...$this->pantalla()]]],
                // Las de la cuenta las ve todo el que entra.
                ['codigo' => 'SEG', 'nombre' => 'Seguridad', 'pantallas' => [['codigo' => 'SEG-06', 'nombre' => 'Mi cuenta', ...$this->pantalla()]]],
            ],
            'generales' => [['pregunta' => '¿Cómo entro?', 'respuesta' => 'Con tu correo.']],
        ];

        \App\Support\TenantContext::set(\App\Support\TenantContext::find(DB::connection('pgsql_owner')->table('tenants')->where('short', 'Don Guando')->value('id')));
        $user = \App\Models\User::where('email', self::VENDEDORA)->first();
        $d = \App\Modulos\Ayu\Services\ManualPdf::datos($manual, $user);
        \App\Support\TenantContext::set(null);
        $this->assertSame(['PED', 'SEG'], array_column($d['modulos'], 'codigo'));

        $r = $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))->postJson('/api/v1/ayuda/pdf', $manual)->assertOk();
        $this->assertSame('application/pdf', $r->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF', $r->getContent());
        $this->assertStringContainsString('manual-de-uso-', $r->headers->get('Content-Disposition'));

        $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))->postJson('/api/v1/ayuda/pdf', ['alcance' => 'x', 'modulos' => [['codigo' => 'ped', 'nombre' => 'P', 'pantallas' => []]]])
            ->assertStatus(422);
    }

    public function test_perfiles_del_manual_solo_para_quien_administra_usuarios_o_roles(): void
    {
        // La gerencia ve el manual entero: módulos encendidos y lo que usa cada rol (para «Aplica a» y los chips).
        $r = $this->desde(self::DG, $this->ingresar(self::DG, self::GERENTE))->getJson('/api/v1/ayuda/perfiles')->assertOk();
        $this->assertTrue($r->json('completo'));
        $this->assertContains('PED', $r->json('encendidos'));
        $roles = collect($r->json('roles'))->keyBy('code');
        $this->assertContains('PED', $roles['VENDEDORA']['modulos']);
        $this->assertNotContains('AUD', $roles['VENDEDORA']['modulos']);
        $this->assertSame(['code', 'name', 'modulos'], array_keys($roles['GERENTE']));

        // La vendedora no administra usuarios ni roles: no recibe nada.
        $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))->getJson('/api/v1/ayuda/perfiles')->assertOk()
            ->assertExactJson(['completo' => false, 'encendidos' => [], 'roles' => []]);
    }
}
