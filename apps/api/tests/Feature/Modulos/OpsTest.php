<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Ops\Services\Accesos;
use App\Modulos\Ops\Services\Planes;
use App\Modulos\Ops\Services\Tickets;
use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Modulos\Plt\Services\Modulos;
use App\Modulos\Sus\Services\ModulosDelPlan;
use App\Modulos\Sus\Services\Pasarelas\PasarelaFake;
use App\Modulos\Sus\Services\Suscripcion;
use App\Support\RuleError;
use App\Support\TenantContext;
use App\Support\Totp;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/** OPS · consola de Intelectalab, tanda 1: OPS-01 Ingreso a la consola y OPS-12 Usuarios de plataforma. */
class OpsTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    /** Secreto TOTP del administrador, para volver a ingresar cuando la sesión vence en una prueba larga. */
    private string $secretoAdmin = '';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-11-19 10:00:00', 'America/Lima'));
        // Muchas activaciones e ingresos seguidos desde la misma IP: el límite por minuto se prueba aparte.
        $this->withoutMiddleware(ThrottleRequests::class);
    }

    private function consola(?string $token = null): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->withHeaders(['Accept' => 'application/json'] + ($token ? ['Authorization' => "Bearer {$token}"] : []));
    }

    /** Activa una cuenta invitada (contraseña + app autenticadora) y devuelve su secreto TOTP. */
    private function activar(string $email, string $codigo): string
    {
        $prep = $this->consola()->postJson('/api/v1/consola/activar/preparar', [
            'email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA,
        ])->assertOk();
        $secreto = $prep->json('secreto');
        $this->assertStringStartsWith('otpauth://totp/', $prep->json('enlace'));
        $this->consola()->postJson('/api/v1/consola/activar', [
            'email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA,
            'totp' => Totp::codigo($secreto, Totp::pasoActual()),
        ])->assertOk();

        return $secreto;
    }

    /** Ingresa con un código de un paso nuevo (el mismo código no sirve dos veces). */
    private function entrar(string $email, string $secreto): string
    {
        $this->travel(31)->seconds();

        return $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk()->json('token');
    }

    /** Administrador activo con sesión: [token, secreto]. */
    private function admin(): array
    {
        $secreto = $this->activar('ana.rios@intelectalab.com', UsuariosPlataforma::primeraCuenta('ana.rios@intelectalab.com', 'Ana Ríos Paredes'));
        $this->secretoAdmin = $secreto;

        return [$this->entrar('ana.rios@intelectalab.com', $secreto), $secreto];
    }

    /** Crea desde OPS-12 una cuenta con ese rol, la activa y devuelve [id, token]. */
    private function cuenta(string $tokenAdmin, string $email, string $rol): array
    {
        $id = $this->consola($tokenAdmin)->postJson('/api/v1/consola/usuarios', ['email' => $email, 'full_name' => 'Persona de Prueba', 'role' => $rol])
            ->assertCreated()->json('id');
        $secreto = $this->activar($email, UsuariosPlataforma::$ultimoCodigo);

        return [$id, $this->entrar($email, $secreto)];
    }

    public function test_totp_cumple_el_vector_de_la_rfc_6238(): void
    {
        // Secreto «12345678901234567890» en base32; a los 59 s el código de 8 dígitos es 94287082 → 287082 con 6.
        $secreto = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
        $this->assertSame('287082', Totp::codigo($secreto, Totp::pasoActual(59)));
        $this->assertSame(1, Totp::verificar($secreto, '287082', null, 59));
        $this->assertNull(Totp::verificar($secreto, '287082', 1, 59), 'El mismo paso no sirve dos veces');
        $this->assertSame(32, strlen(Totp::secreto()));
    }

    public function test_primera_cuenta_activacion_e_ingreso_con_segundo_factor(): void
    {
        $codigo = UsuariosPlataforma::primeraCuenta('ana.rios@intelectalab.com', 'Ana Ríos Paredes');
        // Invitada: no entra aunque escriba algo.
        $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => 'ana.rios@intelectalab.com', 'password' => self::CLAVE_CONSOLA, 'codigo' => '000000'])
            ->assertStatus(422);
        // Contraseña débil o con el nombre.
        $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => 'ana.rios@intelectalab.com', 'codigo' => $codigo,
            'password' => 'corta1A', 'password_confirmation' => 'corta1A'])->assertStatus(422)->assertJsonValidationErrors('password');
        $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => 'ana.rios@intelectalab.com', 'codigo' => 'MALCODIG',
            'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA])->assertStatus(422)->assertJsonValidationErrors('codigo');

        $secreto = $this->activar('ana.rios@intelectalab.com', $codigo);
        $u = DB::table('platform_users')->where('email', 'ana.rios@intelectalab.com')->first();
        $this->assertSame('ACTIVE', $u->status);
        $this->assertNotSame($secreto, $u->totp_secret, 'El secreto se guarda cifrado');
        // El código de la invitación ya no sirve.
        $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => 'ana.rios@intelectalab.com', 'codigo' => $codigo,
            'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA])->assertStatus(422);

        // Sin el código de la app, o con el ya usado en la activación, no entra.
        $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => 'ana.rios@intelectalab.com', 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertStatus(422);
        $token = $this->entrar('ana.rios@intelectalab.com', $secreto);
        $this->consola($token)->getJson('/api/v1/consola/yo')->assertOk()->assertJsonPath('role', 'PLATFORM_ADMIN')
            ->assertJsonMissingPath('password')->assertJsonMissingPath('totp_secret');
        $this->assertTrue($this->consola($token)->getJson('/api/v1/consola/yo')->json('puede')['users.manage']);
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'CONSOLE_LOGIN', 'platform_user_id' => $u->id]);

        $this->consola($token)->postJson('/api/v1/consola/salir')->assertNoContent();
        $this->consola($token)->getJson('/api/v1/consola/yo')->assertStatus(401);
    }

    public function test_bloqueo_al_quinto_intento_y_reactivacion_con_motivo(): void
    {
        [$tokenAdmin] = $this->admin();
        [$id] = $this->cuenta($tokenAdmin, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        for ($i = 0; $i < 5; $i++) {
            $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => 'karen.vilchez@intelectalab.com', 'password' => 'Equivocada#2026', 'codigo' => '123456'])
                ->assertStatus(422);
        }
        $this->assertSame('LOCKED', DB::table('platform_users')->where('id', $id)->value('status'));
        $this->assertSame(0, DB::table('platform_sessions')->where('platform_user_id', $id)->whereNull('ended_at')->count(), 'Bloquear cierra sus sesiones');
        // Con la contraseña correcta se le dice que está bloqueada.
        $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => 'karen.vilchez@intelectalab.com', 'password' => self::CLAVE_CONSOLA, 'codigo' => '123456'])
            ->assertStatus(422)->assertJsonFragment(['Tu cuenta está bloqueada. Un administrador de plataforma la reactiva en Usuarios de plataforma.']);

        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$id}/estado", ['status' => 'ACTIVE'])->assertStatus(422)->assertJsonValidationErrors('reason');
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$id}/estado", ['status' => 'ACTIVE', 'reason' => 'Se equivocó de contraseña'])
            ->assertOk()->assertJsonPath('status', 'ACTIVE');
    }

    public function test_solo_el_administrador_maneja_usuarios_y_con_correo_de_intelectalab(): void
    {
        [$tokenAdmin] = $this->admin();
        $this->consola($tokenAdmin)->postJson('/api/v1/consola/usuarios', ['email' => 'alguien@gmail.com', 'full_name' => 'Alguien', 'role' => 'SUPPORT_L1'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-01');
        $this->consola($tokenAdmin)->postJson('/api/v1/consola/usuarios', ['email' => 'ana.rios@intelectalab.com', 'full_name' => 'Repetida', 'role' => 'SUPPORT_L1'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-01');

        [, $tokenL1] = $this->cuenta($tokenAdmin, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        $this->consola($tokenL1)->getJson('/api/v1/consola/usuarios')->assertOk();   // puede consultar
        $this->consola($tokenL1)->postJson('/api/v1/consola/usuarios', ['email' => 'otro@intelectalab.com', 'full_name' => 'Otro', 'role' => 'READ_ONLY'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
    }

    public function test_no_se_queda_sin_administrador_ni_se_bloquea_a_si_mismo(): void
    {
        [$tokenAdmin] = $this->admin();
        $anaId = DB::table('platform_users')->where('email', 'ana.rios@intelectalab.com')->value('id');
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$anaId}/estado", ['status' => 'DISABLED', 'reason' => 'Prueba de baja'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($tokenAdmin)->putJson("/api/v1/consola/usuarios/{$anaId}", ['full_name' => 'Ana Ríos', 'role' => 'READ_ONLY'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');

        // Reiniciar el segundo factor deja la cuenta invitada, sin sesiones y con un código nuevo.
        [$id, $tokenL2] = $this->cuenta($tokenAdmin, 'soporte@intelectalab.com', 'SUPPORT_L2');
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$id}/reiniciar-2fa", ['reason' => 'Perdió su celular'])->assertOk()->assertJsonPath('status', 'INVITED');
        $this->consola($tokenL2)->getJson('/api/v1/consola/yo')->assertStatus(401);
        $this->assertNotNull(UsuariosPlataforma::$ultimoCodigo);
    }

    public function test_un_administrador_desactiva_el_segundo_factor_de_otra_persona(): void
    {
        [$tokenAdmin] = $this->admin();
        [$id, $token] = $this->cuenta($tokenAdmin, 'soporte@intelectalab.com', 'SUPPORT_L2');
        $url = "/api/v1/consola/usuarios/{$id}/desactivar-2fa";
        $anaId = DB::table('platform_users')->where('email', 'ana.rios@intelectalab.com')->value('id');

        // Con motivo, solo administración, y el propio se desactiva aparte (con el código de la app).
        $this->consola($tokenAdmin)->postJson($url, [])->assertStatus(422)->assertJsonValidationErrors('reason');
        $this->consola($token)->postJson("/api/v1/consola/usuarios/{$anaId}/desactivar-2fa", ['reason' => 'Quiero entrar fácil'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$anaId}/desactivar-2fa", ['reason' => 'Mi propia cuenta'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');

        // Con segundo factor, la contraseña sola no abre sesión: pide el código.
        $clave = ['email' => 'soporte@intelectalab.com', 'password' => self::CLAVE_CONSOLA];
        $this->consola()->postJson('/api/v1/consola/ingreso', $clave)->assertOk()->assertJsonPath('pide_codigo', true)->assertJsonMissingPath('token');

        $this->consola($tokenAdmin)->postJson($url, ['reason' => 'No tiene celular'])->assertOk()->assertJsonPath('status', 'ACTIVE')->assertJsonPath('twofa_activo', false);
        $this->consola($token)->getJson('/api/v1/consola/yo')->assertStatus(401);
        $u = DB::table('platform_users')->where('id', $id)->first();
        $this->assertNull($u->totp_secret);
        $this->assertNotNull($u->twofa_disabled_at);
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'PLATFORM_USER_2FA_DISABLED', 'entity_id' => $id, 'reason' => 'No tiene celular']);
        $this->consola($tokenAdmin)->postJson($url, ['reason' => 'Otra vez igual'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-01');

        // Entra solo con la contraseña correcta; bloquear y reactivar no le devuelve ni le exige el segundo factor.
        $this->consola()->postJson('/api/v1/consola/ingreso', ['password' => 'Otra#Clave2026'] + $clave)->assertStatus(422)->assertJsonValidationErrors('email');
        $this->assertNotEmpty($this->consola()->postJson('/api/v1/consola/ingreso', $clave)->assertOk()->json('token'));
        foreach (['LOCKED', 'ACTIVE'] as $estado) {
            $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$id}/estado", ['status' => $estado, 'reason' => 'Prueba de estado'])->assertOk();
        }
        $this->consola()->postJson('/api/v1/consola/ingreso', $clave)->assertOk()->assertJsonStructure(['token']);

        // Reiniciar el acceso la deja invitada y conserva que no se le pide segundo factor.
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$id}/reiniciar-2fa", ['reason' => 'Olvidó su contraseña'])->assertOk();
        $this->activarSinApp('soporte@intelectalab.com', UsuariosPlataforma::$ultimoCodigo);
    }

    /** Activa una cuenta a la que no se le pide segundo factor: basta la contraseña, y entra con ella. */
    private function activarSinApp(string $email, string $codigo): void
    {
        $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => $email, 'codigo' => $codigo,
            'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA])
            ->assertOk()->assertJsonPath('activa', true)->assertJsonMissingPath('secreto');
        $this->assertNotEmpty($this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA])->assertOk()->json('token'));
    }

    public function test_invitar_sin_segundo_factor_o_quitarlo_antes_de_que_active(): void
    {
        [$tokenAdmin] = $this->admin();
        $datos = ['full_name' => 'Persona de Prueba', 'role' => 'PLATFORM_ADMIN'];
        $id = $this->consola($tokenAdmin)->postJson('/api/v1/consola/usuarios', $datos + ['email' => 'nueva@intelectalab.com', 'segundo_factor' => false])->assertCreated()->json('id');
        $codigo = UsuariosPlataforma::$ultimoCodigo;
        // Sin contraseña creada no se reactiva a mano, y una clave débil no la activa.
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$id}/estado", ['status' => 'ACTIVE', 'reason' => 'Activar a mano'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-01');
        $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => 'nueva@intelectalab.com', 'codigo' => $codigo,
            'password' => 'corta1A', 'password_confirmation' => 'corta1A'])->assertStatus(422)->assertJsonValidationErrors('password');
        $this->activarSinApp('nueva@intelectalab.com', $codigo);
        // El código de la invitación sirve una sola vez.
        $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => 'nueva@intelectalab.com', 'codigo' => $codigo,
            'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA])->assertStatus(422);

        // Ya invitada con segundo factor: se le quita y su mismo código sirve.
        $otra = $this->consola($tokenAdmin)->postJson('/api/v1/consola/usuarios', $datos + ['email' => 'otra@intelectalab.com'])->assertCreated()->json('id');
        $codigo = UsuariosPlataforma::$ultimoCodigo;
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$otra}/desactivar-2fa", ['reason' => 'No usará la app'])->assertOk()->assertJsonPath('status', 'INVITED');
        $this->consola($tokenAdmin)->postJson("/api/v1/consola/usuarios/{$otra}/desactivar-2fa", ['reason' => 'No usará la app'])->assertStatus(422);
        $this->activarSinApp('otra@intelectalab.com', $codigo);
    }

    public function test_cada_persona_desactiva_y_vuelve_a_activar_su_segundo_factor(): void
    {
        [$token, $secreto] = $this->admin();
        $otra = $this->entrar('ana.rios@intelectalab.com', $secreto);
        $mio = '/api/v1/consola/mi-segundo-factor';
        $clave = ['email' => 'ana.rios@intelectalab.com', 'password' => self::CLAVE_CONSOLA];

        $this->consola($token)->postJson("{$mio}/preparar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-01');
        $this->consola($token)->postJson("{$mio}/desactivar", ['codigo' => '000000'])->assertStatus(422)->assertJsonValidationErrors('codigo');
        $this->assertSame(1, (int) DB::table('platform_users')->where('email', $clave['email'])->value('failed_logins'));
        $this->travel(31)->seconds();
        $this->consola($token)->postJson("{$mio}/desactivar", ['codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk()->assertJsonPath('twofa_activo', false);
        $this->consola($token)->getJson('/api/v1/consola/yo')->assertOk()->assertJsonPath('twofa_activo', false);
        $this->consola($otra)->getJson('/api/v1/consola/yo')->assertStatus(401);
        $this->assertNotEmpty($this->consola()->postJson('/api/v1/consola/ingreso', $clave)->assertOk()->json('token'));

        // Volver a activarlo: el código de antes no cambia nada hasta confirmar con el nuevo secreto, y el QR vence.
        $nuevo = $this->consola($token)->postJson("{$mio}/preparar")->assertOk()->json('secreto');
        $this->assertStringNotContainsString($nuevo, (string) DB::table('platform_users')->where('email', $clave['email'])->value('totp_pending'));
        $this->consola($token)->postJson("{$mio}/activar", ['codigo' => '000000'])->assertStatus(422)->assertJsonValidationErrors('codigo');
        $this->travel(16)->minutes();
        $this->consola($token)->postJson("{$mio}/activar", ['codigo' => Totp::codigo($nuevo, Totp::pasoActual())])->assertStatus(422)->assertJsonValidationErrors('codigo');
        $nuevo = $this->consola($token)->postJson("{$mio}/preparar")->assertOk()->json('secreto');
        $this->consola($token)->postJson("{$mio}/activar", ['codigo' => Totp::codigo($nuevo, Totp::pasoActual())])->assertOk()->assertJsonPath('twofa_activo', true);
        $this->consola()->postJson('/api/v1/consola/ingreso', $clave)->assertOk()->assertJsonPath('pide_codigo', true);
        $this->entrar('ana.rios@intelectalab.com', $nuevo);
    }

    public function test_la_sesion_vence_por_inactividad_y_respeta_las_redes_permitidas(): void
    {
        [$token] = $this->admin();
        $this->travel(31)->minutes();
        $this->consola($token)->getJson('/api/v1/consola/yo')->assertStatus(401);
        $this->assertDatabaseHas('platform_sessions', ['end_reason' => 'Inactividad de más de 30 minutos']);

        // Con lista de redes, una IP fuera de ella no entra (las pruebas llegan desde 127.0.0.1).
        DB::table('platform_parameters')->where('key', 'ops_console_ip_allowlist')->update(['value' => json_encode(['10.0.0.0/8'])]);
        $this->travel(31)->seconds();
        $u = DB::table('platform_users')->where('email', 'ana.rios@intelectalab.com')->first();
        $secreto = Crypt::decryptString($u->totp_secret);
        $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => 'ana.rios@intelectalab.com', 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-16');
        DB::table('platform_parameters')->where('key', 'ops_console_ip_allowlist')->update(['value' => json_encode(['127.0.0.0/8'])]);
        $this->entrar('ana.rios@intelectalab.com', $secreto);
    }

    public function test_la_consola_y_las_empresas_no_comparten_sesiones_ni_datos(): void
    {
        [$token] = $this->admin();
        $tokenEmpresa = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        // Token de empresa en la consola, y de consola en la API de empresa: ninguno sirve.
        $this->consola($tokenEmpresa)->getJson('/api/v1/consola/yo')->assertStatus(401);
        $this->desde(self::DG, $token)->getJson('/api/v1/me')->assertStatus(401);
        // Sin empresa fijada (como en la consola), RLS no devuelve datos de negocio.
        $this->assertSame(0, DB::table('customers')->count());
    }

    public function test_la_base_protege_la_bitacora_y_el_segundo_factor(): void
    {
        $this->admin();
        // RN-OPS-05: la aplicación no puede cambiar ni borrar la bitácora de la consola.
        DB::beginTransaction();
        try {
            DB::table('platform_audit_log')->update(['reason' => 'cambiado']);
            $this->fail('La bitácora de la consola no debe poder cambiarse');
        } catch (QueryException $e) {
            $this->assertSame('42501', $e->getCode());
        } finally {
            DB::rollBack();
        }
        // RN-OPS-01: activo sin segundo factor lo rechaza la base.
        DB::beginTransaction();
        try {
            DB::table('platform_users')->insert(['email' => 'sin2fa@intelectalab.com', 'full_name' => 'Sin Segundo', 'role' => 'READ_ONLY', 'status' => 'ACTIVE', 'password' => 'x']);
            $this->fail('Un usuario activo sin segundo factor no debe guardarse');
        } catch (QueryException $e) {
            $this->assertSame('23514', $e->getCode());
        } finally {
            DB::rollBack();
        }
    }

    /* ------------------------------------------------------------------ tanda 2: empresas y alta */

    private function datosAlta(array $cambios = []): array
    {
        return $cambios + [
            'ruc' => '20100047218', 'legal_name' => 'Distribuidora Cárnica del Norte SAC', 'trade_name' => 'Carnes del Norte', 'tax_regime' => 'MYPE',
            'fiscal_address' => 'Av. Industrial 123, Trujillo', 'business_type' => 'DISTRIBUIDORA', 'plan_code' => 'CRECIMIENTO',
            'admin_name' => 'Rosa Medina Paz', 'admin_email' => 'rosa.medina@carnesdelnorte.pe', 'admin_phone' => '987654321',
        ];
    }

    public function test_alta_de_empresa_crea_todo_y_su_administrador_puede_entrar(): void
    {
        [$token] = $this->admin();
        $r = $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta())->assertCreated();
        $id = $r->json('id');
        $codigo = $r->json('codigo');

        $t = DB::table('tenants')->where('id', $id)->first();
        $this->assertSame('20100047218', $t->ruc);
        $this->assertSame('CRECIMIENTO', $t->plan);
        $s = DB::table('subscriptions')->where('tenant_id', $id)->first();
        $this->assertSame('TRIAL', $s->status);
        $this->assertSame('2026-12-03', Carbon::parse($s->trial_ends_at)->timezone('America/Lima')->toDateString(), '14 días de prueba (RN-SUS-15)');
        $this->assertDatabaseHas('subscription_events', ['subscription_id' => $s->id, 'event' => 'CREATED', 'to_status' => 'TRIAL', 'actor_type' => 'PLATFORM_USER']);
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TENANT_CREATED', 'target_tenant_id' => $id]);

        // Dentro de la empresa nueva (con su contexto, como la API): razón social, roles, permisos y módulos del plan.
        TenantContext::set(TenantContext::find($id));
        $this->assertSame(1, DB::table('companies')->count());
        $this->assertSame(22, DB::table('roles')->count());
        $this->assertTrue(DB::table('permissions')->where('code', 'equ.usage.record')->exists(), 'Incluye los permisos que agregaron los módulos');
        $encendidos = DB::table('tenant_modules')->where('enabled', true)->pluck('module_code')->all();
        $this->assertContains('CRM', $encendidos, 'CRM viene en Crecimiento');
        $this->assertNotContains('TEL', $encendidos, 'Telefonía no viene en Crecimiento');
        $this->assertSame('INVITED', DB::table('users')->where('email', 'rosa.medina@carnesdelnorte.pe')->value('status'));
        // Inicio por rol: la empresa nueva tiene los tableros de cada rol, como las que ya existían.
        $this->assertTrue(DB::table('dashboards')->where('code', 'DELIVERY')->exists());
        // Motivos: puede cancelar pedidos y cada motivo del repartidor tiene el suyo en el catálogo.
        $motivos = DB::table('order_cancel_reasons')->where('status', 'ACTIVE')->whereIn('applies_to', ['NOT_DELIVERED', 'BOTH'])->pluck('code')->all();
        foreach (\App\Modulos\Del\Services\Base::MOTIVOS as $clave => [, $codigoPed]) {
            $this->assertContains($codigoPed, $motivos, "El repartidor puede elegir {$clave}");
        }
        $this->assertTrue(DB::table('order_cancel_reasons')->where('code', 'CLIENTE_DESISTIO')->exists());
        TenantContext::set(null);

        // La administradora crea su contraseña con el código y entra a su empresa.
        $this->desde(self::DG)->postJson('/api/v1/auth/reset', ['email' => 'rosa.medina@carnesdelnorte.pe', 'code' => $codigo, 'password' => 'Norte#Carnes2026'])->assertOk();
        $tokenEmpresa = $this->ingresar(self::DG, 'rosa.medina@carnesdelnorte.pe', 'Norte#Carnes2026');
        $this->desde(self::DG, $tokenEmpresa)->getJson('/api/v1/me')->assertOk()->assertJsonPath('tenant.id', $id);
        // Y no ve nada de Don Guando: solo «Clientes varios», que el alta crea para vender sin documento.
        TenantContext::set(TenantContext::find($id));
        $this->assertSame(['Clientes varios'], DB::table('customers')->pluck('full_name')->all());
        TenantContext::set(null);
    }

    /** Subdominio propio de cada empresa nueva: se reserva al crearla y solo se usa cuando ya abre. */
    public function test_la_empresa_nueva_recibe_su_subdominio_y_se_activa_cuando_ya_abre(): void
    {
        config(['app.url' => 'https://gestioncarnica.com']);
        [$token] = $this->admin();
        $alta = fn (array $d) => $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta($d));

        // Sale del nombre comercial, sin tildes ni ñ; una empresa con el mismo nombre lleva un número.
        $r = $alta(['trade_name' => 'Carroñero SAC'])->assertCreated()->assertJsonPath('direccion', 'carronero-sac.gestioncarnica.com');
        $otra = ['ruc' => \App\Modulos\Plt\Services\Ruc::conVerificador('2055500011'), 'admin_email' => 'otra@carronero.pe', 'admin_phone' => '987654322'];
        $alta($otra + ['trade_name' => 'Carroñero S.A.C.'])->assertCreated()->assertJsonPath('direccion', 'carronero-sac-2.gestioncarnica.com');

        // Escrita a mano: ni reservada, ni tomada, ni inválida; y no va en «Dominio propio».
        $tercera = ['ruc' => \App\Modulos\Plt\Services\Ruc::conVerificador('2055500012'), 'admin_email' => 'tercera@carnes.pe', 'admin_phone' => '987654323'];
        foreach (['admin', 'carronero-sac', 'con espacio', 'carroñero', 'a.b', '-mal', 'x'] as $mala) {
            $alta($tercera + ['subdomain' => $mala])->assertUnprocessable()->assertJsonValidationErrors('subdomain');
        }
        $alta($tercera + ['hostname' => 'tercera.gestioncarnica.com'])->assertUnprocessable()->assertJsonPath('code', 'RN-PLT-15');
        $alta($tercera + ['trade_name' => 'Admin'])->assertCreated()->assertJsonPath('direccion', 'admin-2.gestioncarnica.com');

        // En preparación: el servidor la ve por publicar, pero los enlaces y el ingreso siguen por la dirección general.
        $id = $r->json('id');
        $lista = function (array $op = []): string {
            \Illuminate\Support\Facades\Artisan::call('plt:dominios-activos', $op);

            return \Illuminate\Support\Facades\Artisan::output();
        };
        $this->assertStringContainsString("carronero-sac.gestioncarnica.com\n", str_replace("\r", '', $lista(['--pendientes' => true])));
        $this->assertStringContainsString('carronero-sac.gestioncarnica.com', $lista());
        $this->assertSame('https://gestioncarnica.com', \App\Modulos\Plt\Services\Dominios::base($id));
        $this->desde(self::DG)->postJson('/api/v1/auth/reset', ['email' => 'rosa.medina@carnesdelnorte.pe', 'code' => $r->json('codigo'), 'password' => 'Norte#Carnes2026'])->assertOk();
        $entrar = fn (string $host) => $this->desde($host)->postJson('/api/v1/auth/login', ['email' => 'rosa.medina@carnesdelnorte.pe', 'password' => 'Norte#Carnes2026']);
        $abierta = $entrar('gestioncarnica.com')->assertOk()->assertJsonMissingPath('redirect')->json('token');
        // Quien entró antes de que estuviera lista se queda en la general, y ahí se le avisa cuando ya abre.
        $aviso = fn (string $host) => $this->desde($host, $abierta)->getJson('/api/v1/me/direccion')->assertOk()->json('direccion');
        $this->assertSame(['host' => 'carronero-sac.gestioncarnica.com', 'url' => 'https://carronero-sac.gestioncarnica.com', 'lista' => false], $aviso('gestioncarnica.com'));

        // Ya abre: queda activa y principal, y el ingreso general lleva ahí.
        $this->artisan('plt:dominio-publicado', ['hostname' => 'carronero-sac.gestioncarnica.com'])->assertSuccessful();
        $this->assertStringNotContainsString('carronero-sac.gestioncarnica.com', $lista(['--pendientes' => true]));
        $this->assertSame('https://carronero-sac.gestioncarnica.com', \App\Modulos\Plt\Services\Dominios::base($id));
        $entrar('gestioncarnica.com')->assertOk()->assertJsonPath('redirect', 'https://carronero-sac.gestioncarnica.com/login?email='.rawurlencode('rosa.medina@carnesdelnorte.pe'));
        $this->assertTrue($aviso('gestioncarnica.com')['lista']);
        $this->desde('gestioncarnica.com', $abierta)->getJson('/api/v1/me')->assertOk()->assertJsonPath('direccion.lista', true);
        $this->assertNull($aviso('carronero-sac.gestioncarnica.com'), 'Ya está en la suya');
        $this->assertNull($aviso('localhost'), 'En local o pruebas nunca se manda a producción');
        $t2 = $entrar('carronero-sac.gestioncarnica.com')->assertOk()->json('token');
        $this->desde('carronero-sac.gestioncarnica.com', $t2)->getJson('/api/v1/me')->assertOk()->assertJsonPath('tenant.id', $id);

        // Con dominio propio principal no se lo quita; y en un servidor de pruebas no se publica ninguna.
        $cuarta = ['ruc' => \App\Modulos\Plt\Services\Ruc::conVerificador('2055500013'), 'admin_email' => 'cuarta@carnes.pe', 'admin_phone' => '987654324'];
        $c = $alta($cuarta + ['trade_name' => 'Cuarta', 'hostname' => 'sistema.cuarta.pe', 'subdomain' => 'la-cuarta'])->assertCreated()->json('id');
        $this->artisan('plt:dominio-publicado', ['hostname' => 'la-cuarta.gestioncarnica.com'])->assertSuccessful();
        $this->assertSame('https://sistema.cuarta.pe', \App\Modulos\Plt\Services\Dominios::base($c));
        config(['app.url' => 'http://localhost', 'aycha.hosts_plataforma' => ['pruebas.ejemplo.com']]);
        $this->assertStringNotContainsString('admin-2.gestioncarnica.com', $lista());
    }

    public function test_alta_valida_ruc_unico_y_solo_la_hace_el_administrador(): void
    {
        [$token] = $this->admin();
        $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta(['ruc' => '20100047219']))
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-01');
        // El RUC de Don Guando ya es cliente (RN-ONB-02).
        $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta(['ruc' => '20609147254']))
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-02');
        $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta(['trial_days' => 45]))
            ->assertStatus(422)->assertJsonPath('code', 'RN-SUS-15');
        [, $tokenL1] = $this->cuenta($token, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        $this->consola($tokenL1)->postJson('/api/v1/consola/empresas', $this->datosAlta())->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->assertFalse(DB::table('tenants')->where('ruc', '20100047218')->exists());
    }

    public function test_lista_y_ficha_muestran_plan_estado_y_uso_sin_datos_de_negocio(): void
    {
        [$token] = $this->admin();
        $id = $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta())->assertCreated()->json('id');
        $lista = collect($this->consola($token)->getJson('/api/v1/consola/empresas')->assertOk()->json('data'));
        $dg = $lista->firstWhere('ruc', '20609147254');
        $this->assertSame('Sin suscripción', $dg['subscription_status_name'], 'Don Guando es piloto (RN-SUS-21)');
        $this->assertGreaterThan(0, $dg['uso'][0]['usado']);
        $this->assertNull($dg['uso'][0]['limite']);
        $nueva = $lista->firstWhere('id', $id);
        $this->assertSame('TRIAL', $nueva['subscription_status']);
        $this->assertSame(15, $nueva['uso'][0]['limite']);
        $this->assertSame(0.0, (float) $nueva['mrr'], 'En prueba no suma al MRR');

        $f = $this->consola($token)->getJson("/api/v1/consola/empresas/{$id}")->assertOk();
        $f->assertJsonPath('suscripcion.status', 'TRIAL')->assertJsonPath('contact_email', 'rosa.medina@carnesdelnorte.pe');
        $f->assertJsonPath('address', 'Av. Industrial 123, Trujillo');   // el domicilio fiscal del alta, mientras nadie la corrija
        // Corregir solo el teléfono, con la dirección que muestra el formulario, no cuenta como cambio de dirección.
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}", ['name' => $f->json('name'), 'short' => $f->json('short'), 'ruc' => $f->json('ruc'),
            'business_type' => $f->json('business_type'), 'address' => $f->json('address'), 'phone' => '044 612345'])->assertOk()->assertJsonPath('cambios', ['phone']);
        $this->assertNotEmpty($f->json('modulos_encendidos'));
        $this->assertSame('TENANT_CREATED', $f->json('acciones_consola.0.action'));
        $this->assertArrayNotHasKey('customers', $f->json());
    }

    public function test_editar_datos_de_la_empresa_desde_su_ficha_con_bitacora_del_antes_y_el_despues(): void
    {
        [$token] = $this->admin();
        $id = $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta())->assertCreated()->json('id');
        $datos = ['name' => 'Distribuidora Carnica del Norte S.A.C.', 'short' => 'Norte Carnes', 'ruc' => '20131312955', 'business_type' => 'DISTRIBUIDORA',
            'address' => 'Av. Industrial 456, Trujillo', 'phone' => '044 612345', 'email' => 'Ventas@CarnesDelNorte.pe', 'website' => 'www.carnesdelnorte.pe'];

        // RUC con dígito verificador malo, el de otra empresa (Don Guando), correo inválido y web inválida.
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}", ['ruc' => '20131312956'] + $datos)->assertStatus(422)->assertJsonPath('code', 'RN-ONB-01');
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}", ['ruc' => '20609147254'] + $datos)->assertStatus(422)->assertJsonPath('code', 'RN-ONB-02');
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}", ['email' => 'ventas@'] + $datos)->assertStatus(422)->assertJsonValidationErrors('email');
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}", ['website' => 'no es una web'] + $datos)->assertStatus(422)->assertJsonPath('code', 'RN-OPS-03');
        // Solo el administrador de plataforma (tenant.edit).
        [, $tokenL1] = $this->cuenta($token, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        $this->consola($tokenL1)->putJson("/api/v1/consola/empresas/{$id}", $datos)->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');

        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}", $datos)->assertOk()->assertJsonPath('razon_social_actualizada', true);
        $t = DB::table('tenants')->where('id', $id)->first();
        $this->assertSame(['DISTRIBUIDORA CARNICA DEL NORTE S.A.C.', 'Norte Carnes', '20131312955', 'ventas@carnesdelnorte.pe', 'https://www.carnesdelnorte.pe'],
            [$t->name, $t->short, $t->ruc, $t->email, $t->website]);
        // Su razón social del alta sigue a la corrección (dentro de la empresa, con RLS).
        TenantContext::set(TenantContext::find($id));
        $c = DB::table('companies')->first();
        $this->assertSame(['20131312955', 'DISTRIBUIDORA CARNICA DEL NORTE S.A.C.', 'Av. Industrial 456, Trujillo'], [$c->ruc, $c->legal_name, $c->fiscal_address]);
        TenantContext::set(null);
        $log = DB::table('platform_audit_log')->where(['action' => 'TENANT_EDITED', 'target_tenant_id' => $id])->first();
        $detalle = json_decode($log->detail, true);
        $this->assertSame('20100047218', $detalle['antes']['ruc']);
        $this->assertSame('20131312955', $detalle['despues']['ruc']);
        $this->assertSame('Ana Ríos Paredes', $log->actor_name);
        // Sin cambios no se guarda nada; la ficha muestra los datos nuevos y la acción con su detalle.
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}", $datos)->assertStatus(422)->assertJsonPath('code', 'RN-OPS-03');
        $f = $this->consola($token)->getJson("/api/v1/consola/empresas/{$id}")->assertOk();
        $f->assertJsonPath('phone', '044 612345')->assertJsonPath('acciones_consola.0.action', 'TENANT_EDITED')->assertJsonPath('acciones_consola.0.detail.despues.short', 'Norte Carnes');
        // Don Guando ya facturó con su RUC: se corrige el de la consola, pero su razón social conserva el RUC de sus comprobantes.
        $dg = DB::table('tenants')->where('ruc', '20609147254')->first();
        TenantContext::set(TenantContext::find($dg->id));
        $razon = DB::table('companies')->where('ruc', '20609147254')->value('id');
        $this->assertTrue(DB::table('sales_documents')->where('company_id', $razon)->exists(), 'La siembra de Don Guando tiene comprobantes');
        TenantContext::set(null);
        $this->consola($token)->getJson("/api/v1/consola/empresas/{$dg->id}")->assertJsonPath('razon_social_facturo', true);
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$dg->id}", ['name' => $dg->name, 'short' => $dg->short, 'ruc' => '20100047218', 'business_type' => $dg->business_type])
            ->assertOk()->assertJsonPath('ruc_sin_cambiar', true);
        $this->assertSame('20100047218', DB::table('tenants')->where('id', $dg->id)->value('ruc'));
        TenantContext::set(TenantContext::find($dg->id));
        $this->assertSame('20609147254', DB::table('companies')->where('id', $razon)->value('ruc'));
        TenantContext::set(null);

        // La base también lo exige: un usuario de soporte no corrige aunque llame a la función directamente.
        $l1 = DB::table('platform_users')->where('email', 'karen.vilchez@intelectalab.com')->value('id');
        $this->expectException(QueryException::class);
        DB::select('SELECT platform_update_tenant(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [$id, 'X', 'X', '20131312955', null, null, null, null, null, $l1]);
    }

    public function test_corregir_deshabilitar_y_reenviar_el_acceso_del_administrador_de_la_empresa(): void
    {
        [$token] = $this->admin();
        $r = $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta(['admin_email' => 'rosa.medina@carnesdelnorte.ep']))->assertCreated();
        $id = $r->json('id');
        $codigoViejo = $r->json('codigo');
        $f = $this->consola($token)->getJson("/api/v1/consola/empresas/{$id}")->assertOk()
            ->assertJsonPath('administradores.0.email', 'rosa.medina@carnesdelnorte.ep')->assertJsonPath('administradores.0.status', 'INVITED')
            ->assertJsonPath('administradores.0.es_contacto', true)->assertJsonCount(1, 'administradores.0.roles');
        $rosa = $f->json('administradores.0.id');

        // Otro usuario de la empresa ya tiene un correo: no se repite.
        TenantContext::set(TenantContext::find($id));
        $luis = DB::table('users')->insertGetId(['name' => 'Luis Caja', 'email' => 'luis@carnesdelnorte.pe', 'role' => 'CAJERO', 'status' => 'ACTIVE', 'password' => 'x', 'failed_logins' => 0]);
        // Y un segundo administrador (Administrador del sistema): la ficha los lista a todos, el contacto del alta primero.
        $marta = DB::table('users')->insertGetId(['name' => 'Marta Sistemas', 'email' => 'marta@carnesdelnorte.pe', 'role' => 'ADMIN_SISTEMA', 'status' => 'ACTIVE', 'password' => 'x', 'failed_logins' => 0]);
        DB::table('user_roles')->insert(['user_id' => $marta, 'role_id' => DB::table('roles')->where('code', 'ADMIN_SISTEMA')->value('id')]);
        TenantContext::set(null);
        $admins = $this->consola($token)->getJson("/api/v1/consola/empresas/{$id}")->json('administradores');
        $this->assertSame(['rosa.medina@carnesdelnorte.ep', 'marta@carnesdelnorte.pe'], array_column($admins, 'email'));
        $this->assertFalse($admins[1]['es_contacto']);
        // Un usuario que no administra la empresa no se toca desde la consola.
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}/administradores/{$luis}", ['name' => 'Luis', 'email' => 'luis2@carnesdelnorte.pe'])->assertNotFound();
        // Corregir a otro administrador no cambia el contacto del alta.
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}/administradores/{$marta}", ['name' => 'Marta Sistemas Ruiz', 'email' => 'marta@carnesdelnorte.pe'])
            ->assertOk()->assertJsonPath('cambios', ['name']);
        $this->assertSame('rosa.medina@carnesdelnorte.ep', DB::table('tenants')->where('id', $id)->value('contact_email'));
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}", ['name' => 'Rosa Medina Paz', 'email' => 'LUIS@carnesdelnorte.pe'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-SEG-01');
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}", ['name' => 'Rosa Medina Paz', 'email' => 'rosa.medina@'])
            ->assertStatus(422)->assertJsonValidationErrors('email');

        // Corrige el correo mal escrito: el código que se mandó al correo equivocado deja de servir.
        $this->consola($token)->putJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}", ['name' => 'Rosa Medina Paz', 'email' => 'Rosa.Medina@carnesdelnorte.pe', 'phone' => '987654321'])
            ->assertOk()->assertJsonPath('cambios', ['email'])->assertJsonPath('pide_reenviar', true);
        $this->assertSame('rosa.medina@carnesdelnorte.pe', DB::table('tenants')->where('id', $id)->value('contact_email'));
        $log = DB::table('platform_audit_log')->where(['action' => 'TENANT_ADMIN_EDITED', 'target_tenant_id' => $id, 'entity_id' => $rosa])->first();
        $this->assertSame(['antes' => ['email' => 'rosa.medina@carnesdelnorte.ep'], 'despues' => ['email' => 'rosa.medina@carnesdelnorte.pe'], 'codigos_anulados' => 1],
            json_decode($log->detail, true));
        $this->desde(self::DG)->postJson('/api/v1/auth/reset', ['email' => 'rosa.medina@carnesdelnorte.pe', 'code' => $codigoViejo, 'password' => 'Norte#Carnes2026'])->assertStatus(422);

        // Reenviar acceso: un código nuevo por correo, registrado en la bitácora.
        $this->consola($token)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/reenviar")->assertOk()->assertJsonPath('email', 'rosa.medina@carnesdelnorte.pe');
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TENANT_ADMIN_INVITED', 'target_tenant_id' => $id]);
        TenantContext::set(TenantContext::find($id));
        $this->assertSame(1, DB::table('password_reset_tokens')->whereNull('used_at')->whereNull('voided_at')->count());
        TenantContext::set(null);

        // Deshabilitar pide motivo; deshabilitado no se le reenvía y al habilitarlo vuelve a esperar su contraseña.
        $this->consola($token)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/acceso", ['habilitar' => false])->assertStatus(422)->assertJsonValidationErrors('reason');
        $this->consola($token)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/acceso", ['habilitar' => false, 'reason' => 'El correo no es de la empresa'])
            ->assertOk()->assertJsonPath('status', 'INACTIVE');
        $this->consola($token)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/reenviar")->assertStatus(422)->assertJsonPath('code', 'RN-SEG-01');
        $this->consola($token)->getJson("/api/v1/consola/empresas/{$id}")->assertJsonPath('administradores.0.status', 'INACTIVE');
        $this->consola($token)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/acceso", ['habilitar' => true])->assertOk()->assertJsonPath('status', 'INVITED');
        $this->assertSame(2, DB::table('platform_audit_log')->where('target_tenant_id', $id)->whereIn('action', ['TENANT_ADMIN_DISABLED', 'TENANT_ADMIN_ENABLED'])->count());

        // Habilitado, se le vuelve a mandar el acceso. Soporte nivel 2 también reenvía, pero no corrige; nivel 1, ninguna de las dos.
        $this->consola($token)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/reenviar")->assertOk();
        [, $tokenL1] = $this->cuenta($token, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        $this->consola($tokenL1)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/reenviar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($tokenL1)->putJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}", ['name' => 'Otra', 'email' => 'otra@x.pe'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        [, $tokenL2] = $this->cuenta($token, 'pedro.salas@intelectalab.com', 'SUPPORT_L2');
        $this->consola($tokenL2)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/reenviar")->assertOk();
        $this->consola($tokenL2)->putJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}", ['name' => 'Otra', 'email' => 'otra@x.pe'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($tokenL2)->postJson("/api/v1/consola/empresas/{$id}/administradores/{$rosa}/acceso", ['habilitar' => false, 'reason' => 'Motivo de prueba'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
    }

    /* ------------------------------------------------------------------ tanda 3: planes, suscripciones y suspender */

    /** Empresa nueva en prueba: [token de consola, id de la suscripción, id de la empresa, token de su administradora]. */
    private function empresaEnPrueba(): array
    {
        [$token] = $this->admin();
        $r = $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta())->assertCreated();
        $this->desde(self::DG)->postJson('/api/v1/auth/reset', ['email' => 'rosa.medina@carnesdelnorte.pe', 'code' => $r->json('codigo'), 'password' => 'Norte#Carnes2026'])->assertOk();
        $tokenEmpresa = $this->ingresar(self::DG, 'rosa.medina@carnesdelnorte.pe', 'Norte#Carnes2026');

        return [$token, DB::table('subscriptions')->where('tenant_id', $r->json('id'))->value('id'), $r->json('id'), $tokenEmpresa];
    }

    public function test_planes_con_versiones_publicar_y_retirar(): void
    {
        [$token, $sub] = $this->empresaEnPrueba();
        $cat = collect($this->consola($token)->getJson('/api/v1/consola/planes')->assertOk()->json('planes'))->keyBy('code');
        $this->assertSame(1, $cat['CRECIMIENTO']['publicada']['version']);
        $this->assertSame(1, $cat['CRECIMIENTO']['publicada']['suscripciones'], 'La empresa nueva usa la versión 1');
        $this->assertNotEmpty($cat['INICIAL']['publicada']['faltan'], 'Inicial trae ONB sin los módulos de los que depende (RN-SUS-01)');

        // Versión 2 de Crecimiento: copia la publicada, se edita y se publica.
        $v2 = $this->consola($token)->postJson('/api/v1/consola/planes/borradores', ['plan_code' => 'CRECIMIENTO'])->assertCreated()->json();
        $this->assertSame(2, $v2['version']);
        $edicion = ['name' => 'Crecimiento', 'description' => 'Para distribuidoras con varios canales.', 'price_pen' => 349, 'users_max' => 20,
            'brands_max' => 3, 'sites_max' => 2, 'all_modules' => false, 'modules' => [...$v2['modules'], 'TEL'], 'highlights' => ['Hasta 20 usuarios']];
        $this->consola($token)->putJson("/api/v1/consola/planes/borradores/{$v2['id']}", $edicion)->assertOk();
        $this->consola($token)->postJson("/api/v1/consola/planes/borradores/{$v2['id']}/publicar")->assertOk();
        $this->assertSame('349.00', DB::table('saas_plans')->where('code', 'CRECIMIENTO')->value('price_pen'));
        $this->assertTrue(DB::table('saas_plan_modules')->where('plan_code', 'CRECIMIENTO')->where('module_code', 'TEL')->exists());
        $this->assertSame('RETIRED', DB::table('saas_plan_versions')->where('plan_code', 'CRECIMIENTO')->where('version', 1)->value('status'));
        // RN-SUS-02: la empresa conserva su versión (15 usuarios), y lo publicado no se puede cambiar ni en la base.
        $lista = collect($this->consola($token)->getJson('/api/v1/consola/empresas')->json('data'))->firstWhere('subscription_id', $sub);
        $this->assertSame(15, $lista['uso'][0]['limite']);
        $this->consola($token)->putJson("/api/v1/consola/planes/borradores/{$v2['id']}", $edicion)->assertStatus(422)->assertJsonPath('code', 'RN-SUS-02');
        DB::beginTransaction();
        try {
            DB::table('saas_plan_versions')->where('id', $v2['id'])->update(['price_pen' => 1]);
            $this->fail('Una versión publicada no debe cambiar');
        } catch (QueryException $e) {
            $this->assertSame('23514', $e->getCode());
        } finally {
            DB::rollBack();
        }

        // Plan nuevo: sin las dependencias no se publica (RN-SUS-01); con ellas sí, y la página pública lo muestra.
        $g = $this->consola($token)->postJson('/api/v1/consola/planes/borradores', ['plan_code' => 'GOURMET', 'name' => 'Gourmet', 'nuevo' => true])->assertCreated()->json();
        $base = ['name' => 'Gourmet', 'description' => 'Para tiendas gourmet.', 'price_pen' => 199, 'users_max' => 5, 'brands_max' => 1, 'sites_max' => 1, 'all_modules' => false];
        $this->consola($token)->putJson("/api/v1/consola/planes/borradores/{$g['id']}", $base + ['modules' => ['TEL']])->assertOk();
        $this->consola($token)->postJson("/api/v1/consola/planes/borradores/{$g['id']}/publicar")->assertStatus(422)->assertJsonPath('code', 'RN-SUS-01');
        $this->consola($token)->putJson("/api/v1/consola/planes/borradores/{$g['id']}", $base + ['modules' => ['TEL', 'CRM', 'CLI', 'PED', 'CAT']])->assertOk();
        $this->consola($token)->postJson("/api/v1/consola/planes/borradores/{$g['id']}/publicar")->assertOk();
        $this->assertContains('GOURMET', collect($this->consola()->getJson('/api/v1/publico/planes')->json())->flatten()->all());

        // Retirar: deja de venderse y no se puede dar de alta con él.
        $this->consola($token)->postJson('/api/v1/consola/planes/GOURMET/retirar', ['reason' => 'Se deja de vender'])->assertOk();
        $this->assertSame('INACTIVE', DB::table('saas_plans')->where('code', 'GOURMET')->value('status'));
        $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta(['ruc' => '20131312955', 'plan_code' => 'GOURMET']))
            ->assertStatus(422)->assertJsonPath('code', 'RN-SUS-05');
    }

    public function test_suscripcion_prueba_estados_solo_lectura_y_suspension(): void
    {
        [$token, $sub, , $tokenEmpresa] = $this->empresaEnPrueba();
        // RN-SUS-15: 14 + 10 = 24 días sí; 10 más pasarían de 30.
        $this->consola($token)->postJson("/api/v1/consola/suscripciones/{$sub}/extender", ['days' => 10, 'reason' => 'Pidió más tiempo'])->assertOk()
            ->assertJsonPath('trial_days_granted', 24);
        $this->consola($token)->postJson("/api/v1/consola/suscripciones/{$sub}/extender", ['days' => 10, 'reason' => 'Otra vez'])->assertStatus(422)->assertJsonPath('code', 'RN-SUS-15');

        // RN-SUS-04: transiciones válidas.
        $estado = fn (string $a) => $this->consola($token)->postJson("/api/v1/consola/suscripciones/{$sub}/estado", ['status' => $a, 'reason' => "Pasa a {$a}"]);
        $estado('ACTIVE')->assertOk();
        $estado('READ_ONLY')->assertStatus(422)->assertJsonPath('code', 'RN-SUS-04');
        $estado('PAST_DUE')->assertOk();
        // Con deuda opera normal (la regla de negocio responde, no el bloqueo).
        $this->desde(self::DG, $tokenEmpresa)->postJson('/api/v1/plt/marcas', [])->assertStatus(422);
        $estado('READ_ONLY')->assertOk();
        // RN-SUS-07: en solo lectura consulta pero no registra.
        $this->desde(self::DG, $tokenEmpresa)->postJson('/api/v1/plt/marcas', [])->assertStatus(402)->assertJsonPath('code', 'RN-SUS-07');
        $this->desde(self::DG, $tokenEmpresa)->getJson('/api/v1/me')->assertOk();
        // Suspendida: nadie de la empresa entra; reactivada, vuelve a operar.
        $estado('SUSPENDED')->assertOk();
        $this->desde(self::DG, $tokenEmpresa)->getJson('/api/v1/me')->assertStatus(403)->assertJsonPath('code', 'TENANT_BLOCKED');
        $estado('ACTIVE')->assertOk();
        $this->desde(self::DG, $tokenEmpresa)->postJson('/api/v1/plt/marcas', [])->assertStatus(422);
        $this->assertSame(5, DB::table('subscription_events')->where('subscription_id', $sub)->where('event', 'STATUS_CHANGED')->count(), 'Cada cambio de estado deja su evento');
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TENANT_SUSPENDED']);
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TENANT_REACTIVATED']);

        // Descuento pactado: entra al MRR (299 − 10 % = 269,10).
        $this->consola($token)->postJson("/api/v1/consola/suscripciones/{$sub}/descuento", ['pct' => 10, 'reason' => 'Cliente fundador'])->assertOk()->assertJsonPath('mrr', 269.1);

        // Cancelada es final y queda en solo lectura.
        $estado('CANCELLED')->assertOk();
        $estado('ACTIVE')->assertStatus(422)->assertJsonPath('code', 'RN-SUS-04');
        $this->desde(self::DG, $tokenEmpresa)->postJson('/api/v1/plt/marcas', [])->assertStatus(402);
    }

    public function test_solo_administracion_y_cobranza_cambian_planes_y_suscripciones(): void
    {
        [$token, $sub] = $this->empresaEnPrueba();
        [, $tokenL1] = $this->cuenta($token, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        $this->consola($tokenL1)->postJson("/api/v1/consola/suscripciones/{$sub}/estado", ['status' => 'ACTIVE', 'reason' => 'Intento'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($tokenL1)->postJson('/api/v1/consola/planes/borradores', ['plan_code' => 'INICIAL'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($tokenL1)->getJson('/api/v1/consola/suscripciones')->assertOk();   // consultar sí
        [, $tokenCobranza] = $this->cuenta($token, 'oscar.delgado@intelectalab.com', 'BILLING');
        $this->consola($tokenCobranza)->postJson("/api/v1/consola/suscripciones/{$sub}/estado", ['status' => 'ACTIVE', 'reason' => 'Pagó la primera cuota'])->assertOk();
    }

    /* ------------------------------------------------------------------ tanda 4: bitácora, parámetros y catálogos */

    public function test_bitacora_de_la_consola_con_filtros(): void
    {
        [$token] = $this->admin();
        $this->consola($token)->postJson('/api/v1/consola/empresas', $this->datosAlta())->assertCreated();
        $r = $this->consola($token)->getJson('/api/v1/consola/bitacora?action=TENANT_CREATED')->assertOk();
        $this->assertSame(1, $r->json('total'));
        $this->assertSame('Alta de empresa', $r->json('data.0.action_name'));
        $this->assertSame('Carnes del Norte', $r->json('data.0.tenant_short'));
        $this->assertSame('20100047218', $r->json('data.0.detail.ruc'), 'El detalle llega como datos, no como texto');
        $this->assertGreaterThan(0, $this->consola($token)->getJson('/api/v1/consola/bitacora?search=ana')->json('total'));
        $this->assertNotEmpty($r->json('acciones'));

        // Cifras de la cabecera (como el prototipo): no dependen de los filtros.
        $c = $r->json('cifras');
        $this->assertGreaterThanOrEqual(2, $c['registradas'], 'Al menos el ingreso del administrador y el alta');
        $this->assertSame($c['registradas'], $c['hoy']);
        $this->assertSame(0, $c['soporte']);
        $this->assertSame(0, $c['rechazados']);
        $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => 'nadie@intelectalab.com', 'password' => 'Incorrecta-2026', 'codigo' => '000000']);
        $this->assertSame(1, $this->consola($token)->getJson('/api/v1/consola/bitacora')->json('cifras.rechazados'), 'Un ingreso fallido cuenta como rechazado');

        // Orden por columna en el servidor: ?sort=campo o -campo; un campo que no está en la lista se ignora (no llega al SQL).
        $asc = array_column($this->consola($token)->getJson('/api/v1/consola/bitacora?sort=occurred_at&per_page=100')->json('data'), 'occurred_at');
        $desc = array_column($this->consola($token)->getJson('/api/v1/consola/bitacora?sort=-occurred_at&per_page=100')->json('data'), 'occurred_at');
        $esperado = $asc;
        sort($esperado);
        $this->assertSame($esperado, $asc);
        $this->assertSame(array_reverse($esperado), $desc);
        $nombres = array_column($this->consola($token)->getJson('/api/v1/consola/bitacora?sort=actor_name&per_page=100')->json('data'), 'actor_name');
        $ordenados = $nombres;
        usort($ordenados, fn ($x, $y) => strcmp(mb_strtolower($x), mb_strtolower($y)));
        $this->assertSame(array_map('mb_strtolower', $ordenados), array_map('mb_strtolower', $nombres));
        $this->consola($token)->getJson('/api/v1/consola/bitacora?sort=occurred_at;DROP%20TABLE%20tenants')->assertOk();
        $this->assertSame($desc, array_column($this->consola($token)->getJson('/api/v1/consola/bitacora?sort=password&per_page=100')->json('data'), 'occurred_at'), 'Sin orden válido queda el de siempre (lo más nuevo primero)');
    }

    public function test_parametros_de_plataforma_con_motivo_historial_y_reglas(): void
    {
        [$token] = $this->admin();
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_console_session_minutes', ['value' => 45, 'reason' => 'Turnos largos de soporte'])
            ->assertOk()->assertJsonPath('value', 45)->assertJsonPath('historial.0.reason', 'Turnos largos de soporte');
        $this->assertSame(45, (int) json_decode(DB::table('platform_parameters')->where('key', 'ops_console_session_minutes')->value('value')));
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_console_session_minutes', ['value' => 500, 'reason' => 'Demasiado'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-05');
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_console_session_minutes', ['value' => 60])->assertStatus(422)->assertJsonValidationErrors('reason');
        // RN-OPS-16: no puede dejarse afuera a sí mismo (las pruebas llegan desde 127.0.0.1).
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_console_ip_allowlist', ['value' => '10.0.0.0/8', 'reason' => 'Solo la oficina'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-16');
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_console_ip_allowlist', ['value' => '10.0.0.0/8, 127.0.0.1', 'reason' => 'Oficina y local'])
            ->assertOk()->assertJsonPath('value', ['10.0.0.0/8', '127.0.0.1']);
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_console_ip_allowlist', ['value' => '999.1.1.1', 'reason' => 'Red errada'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-16');
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'PARAMETER_CHANGED', 'entity_id' => 'ops_console_session_minutes']);
        [, $tokenL1] = $this->cuenta($token, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        $this->consola($tokenL1)->getJson('/api/v1/consola/parametros')->assertOk();
        $this->consola($tokenL1)->putJson('/api/v1/consola/parametros/ops_console_session_minutes', ['value' => 20, 'reason' => 'Intento'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');

        // Origen (modificado o por defecto) e historial general de cambios.
        $lista = $this->consola($token)->getJson('/api/v1/consola/parametros')->assertOk();
        $porClave = collect($lista->json('data'))->keyBy('key');
        $this->assertSame([true, false], [$porClave['ops_console_session_minutes']['modificado'], $porClave['ops_ticket_auto_close_days']['modificado']]);
        $this->assertEqualsCanonicalizing(['Turnos largos de soporte', 'Oficina y local'], array_column($lista->json('historial'), 'reason'));
        // Qué hace cada rol: administración puede todo; solo consulta, nada.
        $caps = collect($this->consola($token)->getJson('/api/v1/consola/usuarios')->json('capacidades'))->keyBy('code');
        $this->assertStringStartsWith('Todo', $caps['PLATFORM_ADMIN']['puede'][0]);
        $this->assertSame([], $caps['READ_ONLY']['puede']);
    }

    public function test_catalogos_globales_se_revisan_antes_de_importar(): void
    {
        [$token] = $this->admin();
        $u = DB::table('ubigeo')->where('code', '150101')->first() ?? DB::table('ubigeo')->first();
        $existente = "{$u->code};{$u->department};{$u->province};{$u->district}";
        $archivo = fn (string $texto) => UploadedFile::fake()->createWithContent('ubigeo.txt', $texto);

        // Revisar: una igual, una nueva y una con error; no graba nada.
        $r = $this->consola($token)->post('/api/v1/consola/catalogos/revisar', ['tabla' => 'ubigeo', 'archivo' => $archivo("{$existente}\n999901;PRUEBA;PRUEBA;DISTRITO NUEVO\nabc;sin datos")])
            ->assertOk();
        $this->assertSame(2, $r->json('validas'));
        $this->assertSame(3, $r->json('errores.0.linea'));
        $this->assertSame(1, $r->json('previa.nuevas'));
        $this->assertSame(1, $r->json('previa.iguales'));
        $this->assertFalse(DB::table('ubigeo')->where('code', '999901')->exists());

        // Con errores no importa nada.
        $this->consola($token)->post('/api/v1/consola/catalogos/importar', ['tabla' => 'ubigeo', 'reason' => 'Actualización INEI', 'archivo' => $archivo("{$existente}\nabc;sin datos")])
            ->assertStatus(422)->assertJsonPath('code', 'RN-MAE-11');

        // Sin errores importa (con el dueño de la base) y queda en la bitácora. Se deshace al terminar la prueba.
        $owner = DB::connection('pgsql_owner');
        $owner->beginTransaction();
        try {
            $this->consola($token)->post('/api/v1/consola/catalogos/importar', ['tabla' => 'ubigeo', 'reason' => 'Actualización INEI', 'archivo' => $archivo("{$existente}\n999901;PRUEBA;PRUEBA;DISTRITO NUEVO")])
                ->assertOk()->assertJsonPath('previa.nuevas', 1);
            $this->assertTrue($owner->table('ubigeo')->where('code', '999901')->exists());
        } finally {
            $owner->rollBack();
        }
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'CATALOG_IMPORTED', 'entity' => 'ubigeo']);

        [, $tokenL2] = $this->cuenta($token, 'soporte@intelectalab.com', 'SUPPORT_L2');
        $this->consola($tokenL2)->post('/api/v1/consola/catalogos/revisar', ['tabla' => 'ubigeo', 'archivo' => $archivo($existente)])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
    }

    public function test_dominios_de_correo_permitidos_se_cambian_en_parametros(): void
    {
        [$token] = $this->admin();
        $alta = fn (string $email) => $this->consola($token)->postJson('/api/v1/consola/usuarios', ['email' => $email, 'full_name' => 'Persona de Prueba', 'role' => 'READ_ONLY']);
        $alta('persona@gmail.com')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-01');
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_platform_email_domains', ['value' => "intelectalab.com\n@Gmail.com", 'reason' => 'Personal con Gmail'])
            ->assertOk()->assertJsonPath('value', ['intelectalab.com', 'gmail.com']);
        $alta('persona@gmail.com')->assertCreated();
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_platform_email_domains', ['value' => 'no es dominio', 'reason' => 'Prueba de error'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-01');
        // Vacío: cualquier correo.
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_platform_email_domains', ['value' => '', 'reason' => 'Sin restricción de dominio'])->assertOk();
        $alta('otra@empresa.pe')->assertCreated();
    }

    public function test_la_primera_cuenta_puede_agregar_su_dominio_desde_el_servidor(): void
    {
        try {
            UsuariosPlataforma::primeraCuenta('yadira@gmail.com', 'Yadira Prueba');
            $this->fail('Sin --agregar-dominio, un correo de otro dominio no entra');
        } catch (RuleError $e) {
            $this->assertSame('RN-OPS-01', $e->rule);
        }
        $this->assertNotEmpty(UsuariosPlataforma::primeraCuenta('yadira@gmail.com', 'Yadira Prueba', true));
        $this->assertContains('gmail.com', json_decode(DB::table('platform_parameters')->where('key', 'ops_platform_email_domains')->value('value'), true));
        $this->assertDatabaseHas('platform_parameter_history', ['key' => 'ops_platform_email_domains', 'changed_by_name' => 'Instalación del servidor']);
    }

    /* ------------------------------------------------------------------ tanda 5: registros y pedidos de demo */

    public function test_registros_y_pedidos_de_demo_en_la_consola(): void
    {
        [$token] = $this->admin();
        // Un registro desde la página y un pedido de demo.
        $this->flushHeaders();
        $this->withHeaders(['Accept' => 'application/json'])->postJson('/api/v1/publico/registro', ['ruc' => '20100047218', 'legal_name' => 'Distribuidora del Norte SAC',
            'trade_name' => 'Carnes del Norte', 'business_type' => 'DISTRIBUIDORA', 'tax_regime' => 'MYPE', 'fiscal_address' => 'Av. Industrial 123, Trujillo',
            'plan_code' => 'INICIAL', 'contact_name' => 'Rosa Medina Paz', 'email' => 'rosa@carnesdelnorte.pe', 'phone' => '987654321',
            'password' => 'Norte#Carnes2026', 'password_confirmation' => 'Norte#Carnes2026', 'terms' => true])->assertCreated();
        $this->withHeaders(['Accept' => 'application/json'])->postJson('/api/v1/publico/demo', ['name' => 'Luis Pérez', 'phone' => '999888777',
            'business_type' => 'CARNICERIA', 'consent' => true])->assertCreated();

        $registros = $this->consola($token)->getJson('/api/v1/consola/registros')->assertOk()->json('data');
        $this->assertSame('Por verificar', $registros[0]['status_name']);
        $demos = $this->consola($token)->getJson('/api/v1/consola/demos')->assertOk()->json('data');
        $this->assertSame('Luis Pérez', $demos[0]['name']);
        $this->assertNull($demos[0]['attended_at']);

        $this->consola($token)->postJson("/api/v1/consola/demos/{$demos[0]['id']}/atender", ['attended' => true, 'note' => 'Demo agendada el lunes'])->assertNoContent();
        $this->assertSame('Demo agendada el lunes', $this->consola($token)->getJson('/api/v1/consola/demos')->json('data.0.attended_note'));

        // Rechazar un registro libera el RUC y deja constancia; solo el administrador.
        [, $tokenL1] = $this->cuenta($token, 'karen.vilchez@intelectalab.com', 'SUPPORT_L1');
        // Marcar o reabrir una demo es de quien da de alta empresas.
        $this->consola($tokenL1)->postJson("/api/v1/consola/demos/{$demos[0]['id']}/atender", ['attended' => false])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($tokenL1)->postJson("/api/v1/consola/registros/{$registros[0]['id']}/rechazar", ['reason' => 'Datos falsos'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($token)->postJson("/api/v1/consola/registros/{$registros[0]['id']}/rechazar", ['reason' => 'RUC de otra persona'])->assertNoContent();
        $this->assertSame('REJECTED', DB::table('tenant_signups')->value('status'));
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'SIGNUP_REJECTED']);
    }

    /* ---------------------------------------------------------------- tanda 6: tickets de soporte */

    private function ticket(string $token, array $cambios = []): array
    {
        return $this->desde(self::DG, $token)->postJson('/api/v1/soporte/tickets', $cambios + [
            'subject' => 'No sale la boleta del pedido', 'description' => 'Al emitir la boleta del pedido de ayer sale un error.', 'category' => 'EINVOICE', 'priority' => 'NORMAL',
        ])->assertCreated()->json();
    }

    public function test_tickets_de_la_empresa_y_bandeja_de_la_consola(): void
    {
        $contadora = $this->ingresar(self::DG, 'mcardenas@donguando.pe');
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $cajero = $this->ingresar(self::DG, 'jsalas@donguando.pe');

        // Sin los permisos de soporte, no entra; abrir valida los datos.
        $this->desde(self::DG, $cajero)->getJson('/api/v1/soporte/tickets')->assertStatus(403);
        $this->desde(self::DG, $contadora)->postJson('/api/v1/soporte/tickets', ['subject' => 'x', 'category' => 'NADA', 'priority' => 'YA'])
            ->assertStatus(422)->assertJsonValidationErrors(['subject', 'description', 'category', 'priority']);

        // Jueves 10:00 en Lima, prioridad normal (8 horas hábiles): vence a las 18:00 del mismo día.
        $t = $this->ticket($contadora);
        $this->assertMatchesRegularExpression('/^TK-\d{4}$/', $t['number']);
        $this->assertSame('OPEN', $t['status']);
        $this->assertSame('2026-11-19 18:00', Carbon::parse($t['plazo']['vence'])->timezone('America/Lima')->format('Y-m-d H:i'));
        $this->ticket($gerente, ['subject' => 'Duda con el plan', 'category' => 'BILLING', 'priority' => 'LOW']);

        // Cada quien ve los suyos; con «ver todos» (gerencia), los de toda la empresa.
        $this->assertCount(1, $this->desde(self::DG, $contadora)->getJson('/api/v1/soporte/tickets')->assertOk()->json('data'));
        $this->assertCount(2, $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/tickets')->assertOk()->json('data'));
        TenantContext::platform();
        $deGerente = DB::table('support_tickets')->where('subject', 'Duda con el plan')->value('id');
        TenantContext::set(null);
        $this->desde(self::DG, $contadora)->getJson("/api/v1/soporte/tickets/{$deGerente}")->assertStatus(404);

        // Soporte ve los de todas las empresas; los demás roles de la consola no (análisis GC-10 #106).
        [$admin] = $this->admin();
        [, $soporte] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        [, $lectura] = $this->cuenta($admin, 'eva.lectura@intelectalab.com', 'READ_ONLY');
        $this->consola($lectura)->getJson('/api/v1/consola/tickets')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($lectura)->getJson("/api/v1/consola/tickets/{$t['id']}")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $b = $this->consola($soporte)->getJson('/api/v1/consola/tickets')->assertOk();
        $this->assertSame(2, $b->json('cifras.abiertos'));
        $this->assertSame(2, $b->json('cifras.sin_asignar'));
        $this->assertNotEmpty($b->json('data.0.tenant_short'));
        // Sin respuestas todavía no hay mediana; los plazos llegan para la línea que los explica.
        $this->assertNull($b->json('cifras.mediana_primera_respuesta'));
        $this->assertSame([1, 7], [$b->json('plazos.primera_respuesta_horas.URGENT'), $b->json('plazos.cierre_automatico_dias')]);
        // Paginada: una por página, pero las cifras son de todo lo filtrado.
        $p = $this->consola($soporte)->getJson('/api/v1/consola/tickets?per_page=1&page=2')->assertOk();
        $this->assertSame([1, 2, 2, 2, 2], [count($p->json('data')), $p->json('total'), $p->json('last_page'), $p->json('current_page'), $p->json('cifras.abiertos')]);
        $this->consola($lectura)->postJson("/api/v1/consola/tickets/{$t['id']}/responder", ['body' => 'Hola', 'status' => 'RESOLVED'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($soporte)->getJson('/api/v1/consola/tickets?status=OPEN&priority=LOW')->assertOk()->assertJsonCount(1, 'data');

        // Soporte responde a las 10:20: a tiempo, queda asignado y le avisa en la campana a quien lo abrió.
        $this->travelTo(Carbon::parse('2026-11-19 10:20:00', 'America/Lima'));
        $r = $this->consola($soporte)->postJson("/api/v1/consola/tickets/{$t['id']}/responder", ['body' => 'Ya corregimos la serie, prueba de nuevo.', 'status' => 'RESOLVED'])->assertOk();
        $this->assertSame('RESOLVED', $r->json('status'));
        $this->assertSame('CUMPLIDO', $r->json('plazo.estado'));
        $this->assertSame('Persona de Prueba', $r->json('assigned_name'));
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TICKET_ANSWERED', 'entity_id' => $t['id']]);
        $campana = $this->desde(self::DG, $contadora)->getJson('/api/v1/me/notifications')->assertOk()->json('data');
        $aviso = collect($campana)->first(fn ($n) => str_contains($n['title'], $t['number']));
        $this->assertNotNull($aviso, 'Le avisa en la campana');
        $this->assertSame("/soporte?ticket={$t['id']}", $aviso['link']);

        // El cliente escribe de nuevo: se reabre. Resuelto otra vez, lo cierra y califica.
        $this->desde(self::DG, $contadora)->postJson("/api/v1/soporte/tickets/{$t['id']}/responder", ['body' => 'Sigue saliendo el error.'])->assertOk()->assertJsonPath('status', 'IN_PROGRESS');
        $this->desde(self::DG, $contadora)->postJson("/api/v1/soporte/tickets/{$t['id']}/cerrar", ['satisfaction' => 5])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-15');
        $this->consola($soporte)->postJson("/api/v1/consola/tickets/{$t['id']}/responder", ['body' => 'Era el certificado: renovado.', 'status' => 'RESOLVED'])->assertOk();
        $c = $this->desde(self::DG, $contadora)->postJson("/api/v1/soporte/tickets/{$t['id']}/cerrar", ['satisfaction' => 5])->assertOk();
        $this->assertSame(['CLOSED', 5], [$c->json('status'), $c->json('satisfaction')]);
        $this->assertSame(['PLATFORM', 'CUSTOMER', 'PLATFORM', 'SYSTEM'], array_column($c->json('mensajes'), 'author_type'));
        $this->desde(self::DG, $contadora)->postJson("/api/v1/soporte/tickets/{$t['id']}/responder", ['body' => 'Otra cosa'])->assertStatus(422);
        $this->consola($soporte)->postJson("/api/v1/consola/tickets/{$t['id']}/responder", ['body' => 'Hola', 'status' => 'IN_PROGRESS'])->assertStatus(422);

        // Asignar a alguien del equipo; la conversación no se puede cambiar en la base.
        $ana = DB::table('platform_users')->where('email', 'ana.rios@intelectalab.com')->value('id');
        $this->consola($soporte)->postJson("/api/v1/consola/tickets/{$deGerente}/asignar", ['platform_user_id' => $ana])
            ->assertOk()->assertJsonPath('assigned_name', 'Ana Ríos Paredes');
        $this->expectException(QueryException::class);
        DB::table('support_ticket_messages')->update(['body' => 'cambiado']);
    }

    public function test_tickets_aislados_entre_empresas_y_en_solo_lectura_igual_pide_ayuda(): void
    {
        [$admin, $sub, $norte, $tokenNorte] = $this->empresaEnPrueba();
        foreach (['ACTIVE' => 'Pagó la prueba', 'PAST_DUE' => 'Tiene deuda', 'READ_ONLY' => 'Sigue debiendo'] as $estado => $motivo) {
            $this->consola($admin)->postJson("/api/v1/consola/suscripciones/{$sub}/estado", ['status' => $estado, 'reason' => $motivo])->assertOk();
        }
        // En solo lectura no registra nada, pero sí puede pedir ayuda.
        $deNorte = $this->ticket($tokenNorte, ['category' => 'BILLING', 'subject' => 'Quiero regularizar el pago']);
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $this->ticket($gerente);

        TenantContext::set(TenantContext::find($norte));
        $this->assertSame(['Quiero regularizar el pago'], DB::table('support_tickets')->pluck('subject')->all(), 'Cada empresa ve solo sus tickets');
        TenantContext::set(null);
        $this->assertSame(0, DB::table('support_tickets')->count(), 'Sin empresa ni consola, ninguno');
        $this->desde(self::DG, $gerente)->getJson("/api/v1/soporte/tickets/{$deNorte['id']}")->assertStatus(404);
        $this->assertCount(2, $this->consola($admin)->getJson('/api/v1/consola/tickets')->assertOk()->json('data'));
    }

    public function test_plazo_en_horario_habil_y_cierre_automatico_de_resueltos(): void
    {
        $lima = fn (Carbon $t) => $t->timezone('America/Lima')->format('D H:i');
        // Sábado 17:00, normal (8 h): 1 h el sábado, el domingo no cuenta, 7 h el lunes desde las 9 → lunes 16:00.
        $this->assertSame('Mon 16:00', $lima(Tickets::vencimiento(Carbon::parse('2026-11-21 17:00', 'America/Lima'), 'NORMAL')));
        // Abierto de noche, alta (4 h): empieza a contar a las 9 del día siguiente.
        $this->assertSame('Fri 13:00', $lima(Tickets::vencimiento(Carbon::parse('2026-11-19 22:00', 'America/Lima'), 'HIGH')));
        // Urgente cuenta las 24 horas.
        $this->assertSame('Sun 00:30', $lima(Tickets::vencimiento(Carbon::parse('2026-11-21 23:30', 'America/Lima'), 'URGENT')));

        $t = $this->ticket($this->ingresar(self::DG, 'mcardenas@donguando.pe'));
        [$admin] = $this->admin();
        $this->consola($admin)->postJson("/api/v1/consola/tickets/{$t['id']}/responder", ['body' => 'Listo, ya quedó.', 'status' => 'RESOLVED'])->assertOk();
        $estado = function () use ($t) {
            TenantContext::platform();
            $s = DB::table('support_tickets')->where('id', $t['id'])->value('status');
            TenantContext::set(null);

            return $s;
        };
        $this->travel(6)->days();
        $this->artisan('ops:cerrar-tickets')->assertSuccessful();
        $this->assertSame('RESOLVED', $estado(), 'A los 6 días sigue resuelto');
        $this->travel(2)->days();
        $this->artisan('ops:cerrar-tickets')->expectsOutput('1 ticket cerrado.')->assertSuccessful();
        $this->assertSame('CLOSED', $estado());
    }

    /* ---------------------------------------------------------------- tanda 7: accesos de soporte */

    private function dg(): string
    {
        return DB::table('tenants')->where('short', 'Don Guando')->value('id');
    }

    private function pedirAcceso(string $token, array $cambios = []): TestResponse
    {
        return $this->consola($token)->postJson('/api/v1/consola/accesos', $cambios + [
            // Con exportación: sigue pidiendo la aprobación de la empresa (el de solo lectura sin exportar se aprueba solo).
            'tenant_id' => $this->dg(), 'reason' => 'Revisar la boleta rechazada del ticket', 'level' => 'RO', 'modules' => ['CLI'], 'can_export' => true, 'hours' => 8,
        ]);
    }

    public function test_acceso_de_solo_lectura_sin_exportar_queda_vigente_al_pedirlo_y_la_empresa_se_entera(): void
    {
        [$admin] = $this->admin();
        [, $soporte] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        // Supervisor: no pide horas (las que mande no cuentan) y dura 30 minutos.
        $a = $this->pedirAcceso($soporte, ['can_export' => false, 'hours' => null, 'modules' => ['CLI', 'B2B']])->assertCreated()->json();
        $this->assertSame(['ACTIVE', 'Aprobación automática (solo lectura)'], [$a['status'], DB::table('support_accesses')->where('id', $a['id'])->value('decided_by_name')]);
        $this->assertNull($a['hours']);
        $this->assertEqualsWithDelta(now()->addMinutes(30)->timestamp, strtotime($a['expires_at']), 5);
        $this->assertSame(30, $this->consola($soporte)->getJson('/api/v1/consola/accesos/opciones')->assertOk()->json('minutos_supervisor'));

        // Lo que se consulta en la consola no gasta el límite de «Entrar» (cada ruta lleva su cuenta): con los límites encendidos.
        $this->withMiddleware(ThrottleRequests::class);
        for ($i = 0; $i < 12; $i++) {
            $this->consola($soporte)->getJson('/api/v1/consola/accesos')->assertOk();
        }
        // Entra en el momento, como usuario técnico de solo lectura: mira, pero no cambia.
        $token = $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertOk()->json('token');
        // Pasado el límite, el aviso sale en español.
        for ($i = 0; $i < 10; $i++) {
            $r = $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar");
        }
        $r->assertStatus(429)->assertJsonPath('code', 'TOO_MANY_ATTEMPTS');
        $this->assertStringStartsWith('Hiciste muchos intentos seguidos.', $r->json('message'));
        $this->withoutMiddleware(ThrottleRequests::class);
        $this->desde(self::DG, $token)->getJson('/api/v1/cli/clientes')->assertOk();
        $this->desde(self::DG, $token)->postJson('/api/v1/cli/clientes', ['name' => 'No debe crearse'])->assertForbidden();

        // La empresa recibe el aviso aunque no haya aprobado nada, y lo puede revocar.
        $tenant = $this->dg();
        TenantContext::set(TenantContext::find($tenant));
        $this->assertStringContainsString('por 30 minutos', (string) DB::table('notifications')->where('title', 'GestionCarnica tiene acceso de solo lectura')->value('body'));
        TenantContext::set(null);
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/revocar", ['reason' => 'No lo pedimos'])->assertOk()->assertJsonPath('status', 'REVOKED');
        $this->desde(self::DG, $token)->getJson('/api/v1/cli/clientes')->assertStatus(401);

        // Lectura y escritura sigue esperando a la empresa.
        $rw = $this->pedirAcceso($admin, ['level' => 'RW', 'can_export' => false])->assertCreated()->json();
        $this->assertSame('PENDING', $rw['status']);
        $this->pedirAcceso($admin, ['level' => 'RW', 'can_export' => false, 'hours' => null])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-02');
    }

    public function test_terminar_la_sesion_de_soporte_puede_terminar_tambien_el_acceso(): void
    {
        [$admin] = $this->admin();
        [, $soporte] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $a = $this->pedirAcceso($soporte, ['can_export' => false, 'hours' => null])->assertCreated()->json();

        // Sale sin terminar el acceso: sigue vigente y puede volver a entrar. La franja sabe que no lo aprobó la empresa.
        $token = $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertOk()->json('token');
        $this->desde(self::DG, $token)->getJson('/api/v1/me')->assertOk()->assertJsonPath('soporte.aprobado_por_la_empresa', false);
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->assertSame('ACTIVE', DB::table('support_accesses')->where('id', $a['id'])->value('status'));

        // Sale terminándolo: ya no está vigente, no se puede volver a entrar y queda en la bitácora de la consola.
        $token = $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertOk()->json('token');
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/logout', ['terminar_acceso' => true])->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->assertSame('FINISHED', DB::table('support_accesses')->where('id', $a['id'])->value('status'));
        $this->assertTrue(DB::table('platform_audit_log')->where(['action' => 'ACCESS_FINISHED', 'entity_id' => $a['id']])->exists());
        $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-04');

        // Un usuario de la empresa que manda terminar_acceso solo cierra su sesión.
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $this->desde(self::DG, $gerente)->postJson('/api/v1/auth/logout', ['terminar_acceso' => true])->assertNoContent();
    }

    public function test_acceso_con_la_hora_pasada_se_ve_vencido_aunque_la_tarea_de_cada_minuto_no_haya_corrido(): void
    {
        [$admin] = $this->admin();
        [, $soporte] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $a = $this->pedirAcceso($soporte, ['can_export' => false, 'hours' => null])->assertCreated()->json();
        // Pasó su hora, pero ops:vencer-accesos todavía no lo cerró: en la base sigue ACTIVE.
        TenantContext::platform();
        DB::table('support_accesses')->where('id', $a['id'])->update(['expires_at' => now()->subMinutes(5)]);
        TenantContext::set(null);

        $ids = fn (string $filtro) => array_column($this->consola($soporte)->getJson("/api/v1/consola/accesos?status={$filtro}")->assertOk()->json('data'), 'id');
        $this->assertNotContains($a['id'], $ids('ABIERTOS'));
        $this->assertNotContains($a['id'], $ids('ACTIVE'));
        $this->assertContains($a['id'], $ids('EXPIRED'));
        $fila = collect($this->consola($soporte)->getJson('/api/v1/consola/accesos')->json('data'))->firstWhere('id', $a['id']);
        $this->assertSame(['EXPIRED', 'Vencido'], [$fila['status'], $fila['status_name']]);
        $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-04');

        // La empresa tampoco lo cuenta como vigente.
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $empresa = $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos?grupo=ACTIVE')->assertOk();
        $this->assertNotContains($a['id'], array_column($empresa->json('data'), 'id'));
        $this->assertSame(0, $empresa->json('cifras.vigentes'));
        $this->assertContains($a['id'], array_column($this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos?grupo=HISTORIAL')->json('data'), 'id'));

        // Ya puede pedir otro, y la tarea lo cierra igual que siempre.
        $this->pedirAcceso($soporte, ['can_export' => false, 'hours' => null])->assertCreated();
        $this->assertSame(1, Accesos::vencer());
        TenantContext::platform();
        $this->assertSame('EXPIRED', DB::table('support_accesses')->where('id', $a['id'])->value('status'));
        TenantContext::set(null);
    }

    public function test_acceso_de_soporte_se_pide_se_aprueba_y_se_revoca(): void
    {
        [$admin] = $this->admin();
        [, $soporte] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $ticket = $this->ticket($this->ingresar(self::DG, 'mcardenas@donguando.pe'));

        // RN-OPS-10: nivel 1 pide solo lectura; RN-OPS-02: tope de 72 horas.
        $this->pedirAcceso($soporte, ['level' => 'RW'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->pedirAcceso($soporte, ['hours' => 100])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-02');
        $a = $this->pedirAcceso($soporte, ['ticket_id' => $ticket['id']])->assertCreated()->json();
        $this->assertSame(['PENDING', 'TK'], [$a['status'], substr($a['ticket_number'], 0, 2)]);
        $this->pedirAcceso($soporte)->assertStatus(422)->assertJsonPath('code', 'RN-OPS-03');
        // Nace pendiente: todavía no puede entrar.
        $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-04');

        // La empresa: quien no tiene el permiso no aprueba; el gerente recibió el aviso y aprueba sin horas → 8 h.
        $cajero = $this->ingresar(self::DG, 'jsalas@donguando.pe');
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $this->desde(self::DG, $cajero)->postJson("/api/v1/soporte/accesos/{$a['id']}/aprobar")->assertStatus(403);
        $this->assertContains('GestionCarnica pide acceso de soporte', array_column($this->desde(self::DG, $gerente)->getJson('/api/v1/me/notifications')->json('data'), 'title'));
        $ok = $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/aprobar", [])->assertOk();
        $this->assertSame(['ACTIVE', 8], [$ok->json('status'), $ok->json('hours')]);
        $this->assertSame(now()->addHours(8)->format('Y-m-d H:i'), Carbon::parse($ok->json('expires_at'))->timezone('America/Lima')->format('Y-m-d H:i'));
        $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/aprobar", [])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-03');
        // Se pidió con exportación para que esperara la aprobación; para revisar abajo que sin ella no exporta, se le quita.
        DB::table('support_accesses')->where('id', $a['id'])->update(['can_export' => false]);

        // Es personal: otra persona de la consola no entra. Quien lo pidió, sí.
        $this->consola($admin)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-04');
        $sesion = $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertOk()->json('token');

        // RN-OPS-04: consulta su módulo; no modifica (solo lectura), no exporta y no ve otros módulos.
        $this->desde(self::DG, $sesion)->getJson('/api/v1/me')->assertOk()->assertJsonPath('soporte.level', 'RO')->assertJsonPath('roles', ['SOPORTE_TECNICO']);
        $this->desde(self::DG, $sesion)->getJson('/api/v1/cli/clientes')->assertOk();
        $this->desde(self::DG, $sesion)->postJson('/api/v1/cli/clientes', [])->assertStatus(403)->assertJsonPath('code', 'RN-OPS-04');
        $this->desde(self::DG, $sesion)->getJson('/api/v1/cli/clientes/exportar')->assertStatus(403)->assertJsonPath('code', 'RN-OPS-04');
        $this->desde(self::DG, $sesion)->getJson('/api/v1/ped/pedidos')->assertStatus(403);
        // Ni aprueba accesos ni ve los tickets de la empresa.
        $this->desde(self::DG, $sesion)->getJson('/api/v1/soporte/accesos')->assertStatus(403);

        // CA-OPS-03: la empresa y la consola ven lo mismo que hizo el soporte.
        $empresa = $this->desde(self::DG, $gerente)->getJson("/api/v1/soporte/accesos/{$a['id']}")->assertOk();
        $tipos = array_column($empresa->json('eventos'), 'kind');
        $this->assertContains('READ', $tipos);
        $this->assertSame(3, $empresa->json('resumen.DENIED'), 'Modificar, exportar y otro módulo quedan como rechazados');
        $this->assertSame($tipos, array_column($this->consola($soporte)->getJson("/api/v1/consola/accesos/{$a['id']}")->assertOk()->json('eventos'), 'kind'));
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'ACCESS_SESSION_STARTED', 'entity_id' => $a['id']]);

        // Revocado: el usuario técnico queda inactivo y su sesión ya no sirve; un acceso cerrado no se reabre.
        $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/revocar", ['reason' => 'Ya se resolvió'])->assertOk()->assertJsonPath('status', 'REVOKED');
        $this->desde(self::DG, $sesion)->getJson('/api/v1/cli/clientes')->assertStatus(401);
        TenantContext::set(TenantContext::find($this->dg()));
        $this->assertSame('INACTIVE', DB::table('users')->where('email', 'luis.soporte+soporte@intelectalab.com')->value('status'));
        TenantContext::set(null);
        $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/aprobar", [])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-03');
        // El usuario técnico no ingresa con contraseña.
        $this->desde(self::DG)->postJson('/api/v1/auth/login', ['email' => 'luis.soporte+soporte@intelectalab.com', 'password' => 'cualquiera'])->assertStatus(422);
        // La bitácora del acceso no se puede cambiar.
        $this->expectException(QueryException::class);
        TenantContext::platform();
        DB::table('support_access_events')->delete();
    }

    public function test_acceso_de_lectura_y_escritura_exporta_y_vence_solo(): void
    {
        [$admin] = $this->admin();
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $a = $this->pedirAcceso($admin, ['level' => 'RW', 'can_export' => true, 'hours' => 4])->assertCreated()->json();
        // RN-OPS-02: quien aprueba no pasa del tope.
        $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/aprobar", ['hours' => 80])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-02');
        $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/aprobar", ['hours' => 2])->assertOk();
        $sesion = $this->consola($admin)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertOk()->json('token');

        // Lectura y escritura: llega a la regla del negocio (no la corta el acceso) y exporta.
        $this->desde(self::DG, $sesion)->postJson('/api/v1/cli/clientes', [])->assertStatus(422);
        $this->desde(self::DG, $sesion)->get('/api/v1/cli/clientes/exportar')->assertOk();
        TenantContext::platform();
        $this->assertSame(['EXPORT', 'WRITE'], DB::table('support_access_events')->where('access_id', $a['id'])->whereIn('kind', ['EXPORT', 'WRITE'])->orderBy('kind')->pluck('kind')->all());
        TenantContext::set(null);

        // RN-OPS-09: a las 2 horas vence solo y la sesión deja de servir.
        $this->travel(2)->hours();
        $this->artisan('ops:vencer-accesos')->expectsOutput('1 acceso vencido.')->assertSuccessful();
        $this->desde(self::DG, $sesion)->getJson('/api/v1/cli/clientes')->assertStatus(401);
        $this->assertSame('EXPIRED', $this->desde(self::DG, $this->ingresar(self::DG, 'rquispe@donguando.pe'))->getJson('/api/v1/soporte/accesos')->assertOk()->json('data.0.status'));
    }

    /* ---------------------------------------------------------------- tanda 8: salud, incidentes y anuncios */

    public function test_salud_lee_componentes_y_una_caida_abre_un_incidente(): void
    {
        $this->artisan('ops:leer-salud')->expectsOutput('4 lecturas registradas.')->assertSuccessful();
        [$admin] = $this->admin();
        [, $l1] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        [, $ing] = $this->cuenta($admin, 'iris.ingenieria@intelectalab.com', 'ENGINEER');

        $s = collect($this->consola($l1)->getJson('/api/v1/consola/salud')->assertOk()->json('data'))->keyBy('code');
        $this->assertCount(13, $s);
        $this->assertSame(['UP', 'UP', 'UNKNOWN'], [$s['DB']['status'], $s['APP']['status'], $s['OSE']['status']]);
        $this->assertEquals(100, $s['DB']['disponibilidad_24h']);
        $this->assertNull($s['OSE']['disponibilidad_24h'], 'Sin lecturas no hay disponibilidad (no se inventa)');

        // Solo ingeniería y administración registran a mano. CA-OPS-07: OSE caído abre un SEV2 (uno solo).
        $lectura = ['status' => 'DOWN', 'latency_ms' => 30000, 'detail' => 'El proveedor del OSE no responde'];
        $this->consola($l1)->postJson('/api/v1/consola/salud/OSE/lecturas', $lectura)->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($ing)->postJson('/api/v1/consola/salud/OSE/lecturas', $lectura)->assertOk()->assertJsonPath('status', 'DOWN');
        $this->consola($ing)->postJson('/api/v1/consola/salud/OSE/lecturas', $lectura)->assertOk();
        $inc = $this->consola($ing)->getJson('/api/v1/consola/incidentes?status=ABIERTOS')->assertOk()->json('data');
        $this->assertCount(1, $inc);
        $this->assertSame(['SEV2', 'OSE', 'AUTO', 'PENDIENTE'], [$inc[0]['severity'], $inc[0]['component_code'], $inc[0]['source'], $inc[0]['aviso']['estado']]);

        // Vuelve: la disponibilidad del día baja en proporción (2 caídas de 3 lecturas → 33,33 %).
        $this->consola($ing)->postJson('/api/v1/consola/salud/OSE/lecturas', ['status' => 'UP', 'detail' => 'El proveedor normalizó'])->assertOk();
        $tablero = $this->consola($ing)->getJson('/api/v1/consola/salud')->json();
        $this->assertEquals(33.33, collect($tablero['data'])->firstWhere('code', 'OSE')['disponibilidad_24h']);
        // Cifras de cabecera: el incidente sigue abierto hasta resolverlo, y la disponibilidad total queda bajo 100 %.
        $this->assertSame(1, $tablero['incidentes_abiertos']);
        $this->assertLessThan(100, $tablero['disponibilidad_7d']);

        // Las lecturas son de solo inserción.
        $this->expectException(QueryException::class);
        TenantContext::platform();
        DB::table('platform_health_readings')->delete();
    }

    public function test_incidente_avisa_a_los_afectados_y_se_resuelve_con_causa_raiz(): void
    {
        [$admin, , $norte, $tokenNorte] = $this->empresaEnPrueba();
        [, $ing] = $this->cuenta($admin, 'iris.ingenieria@intelectalab.com', 'ENGINEER');
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $dg = $this->dg();

        // El mensaje público es obligatorio al abrir el incidente (como el prototipo).
        $this->consola($ing)->postJson('/api/v1/consola/incidentes', ['title' => 'Boletas sin respuesta del OSE', 'severity' => 'SEV1', 'component_code' => 'OSE',
            'affects_all' => false, 'tenants' => [$dg]])->assertStatus(422)->assertJsonValidationErrors('public_message');
        $i = $this->consola($ing)->postJson('/api/v1/consola/incidentes', ['title' => 'Boletas sin respuesta del OSE', 'severity' => 'SEV1', 'component_code' => 'OSE',
            'affects_all' => false, 'tenants' => [$dg], 'public_message' => 'Las boletas tardan en enviarse a la SUNAT.'])->assertCreated()->json();
        $this->assertSame(['INC-', 'PENDIENTE'], [substr($i['number'], 0, 4), $i['aviso']['estado']]);

        // A los 10 minutos se publica el mensaje: a tiempo (30 min), anuncio y aviso solo a la empresa afectada.
        $this->travel(10)->minutes();
        $u = $this->consola($ing)->postJson("/api/v1/consola/incidentes/{$i['id']}/actualizaciones", ['status' => 'IDENTIFIED', 'public' => true,
            'message' => 'Las boletas se están enviando con demora; no hace falta volver a emitirlas.'])->assertOk();
        $this->assertSame(['IDENTIFIED', 'A_TIEMPO'], [$u->json('status'), $u->json('aviso.estado')]);
        $this->assertContains('Incidente en GestionCarnica: Boletas sin respuesta del OSE', array_column($this->desde(self::DG, $gerente)->getJson('/api/v1/me/notifications')->json('data'), 'title'));
        $this->assertSame('INCIDENT', $this->desde(self::DG, $gerente)->getJson('/api/v1/anuncios')->assertOk()->json('data.0.kind'));
        $this->assertSame([], $this->desde(self::DG, $tokenNorte)->getJson('/api/v1/anuncios')->assertOk()->json('data'), 'Otra empresa no ve el incidente');

        // RN-OPS-14: el ticket que abrieron por esa causa se vincula.
        $t = $this->ticket($this->ingresar(self::DG, 'mcardenas@donguando.pe'));
        $this->consola($ing)->postJson("/api/v1/consola/tickets/{$t['id']}/incidente", ['incident_id' => $i['id']])->assertNoContent();
        $this->assertSame($t['number'], $this->consola($ing)->getJson("/api/v1/consola/incidentes/{$i['id']}")->json('tickets.0.number'));

        // Ficha de la empresa: los incidentes que la afectaron, sus tickets abiertos y las acciones con su nombre.
        $this->assertSame([$i['id']], array_column($this->consola($ing)->getJson("/api/v1/consola/incidentes?tenant={$dg}")->json('data'), 'id'));
        $this->assertSame([], $this->consola($ing)->getJson("/api/v1/consola/incidentes?tenant={$norte}")->json('data'), 'No afectó a la otra empresa');
        $ficha = $this->consola($admin)->getJson("/api/v1/consola/empresas/{$dg}")->assertOk();
        $this->assertSame([1, 0], [$ficha->json('tickets_abiertos'), $ficha->json('accesos_vigentes')]);
        $this->assertSame(1, collect($this->consola($admin)->getJson('/api/v1/consola/empresas')->json('data'))->firstWhere('id', $dg)['tickets_abiertos']);
        $this->assertSame('Alta de empresa', collect($this->consola($admin)->getJson("/api/v1/consola/empresas/{$norte}")->json('acciones_consola'))->last()['action_name']);

        // RN-OPS-08: sin causa raíz no se resuelve; la hora de cierre va después del inicio.
        $this->consola($ing)->postJson("/api/v1/consola/incidentes/{$i['id']}/resolver", [])->assertStatus(422)->assertJsonValidationErrors(['root_cause']);
        $this->consola($ing)->postJson("/api/v1/consola/incidentes/{$i['id']}/resolver", ['root_cause' => 'Caída del proveedor', 'resolved_at' => now()->subHour()->toIso8601String()])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-08');
        $r = $this->consola($ing)->postJson("/api/v1/consola/incidentes/{$i['id']}/resolver", ['root_cause' => 'Caída del proveedor del OSE', 'message' => 'Las boletas pendientes ya se enviaron.'])->assertOk();
        $this->assertSame(['RESOLVED', 10], [$r->json('status'), $r->json('duracion_min')]);
        $this->assertSame('Resuelto: Boletas sin respuesta del OSE', $this->desde(self::DG, $gerente)->getJson('/api/v1/anuncios')->json('data.0.title'));
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'INCIDENT_RESOLVED', 'entity_id' => $i['id']]);

        // Cifras de la cabecera: ya no hay abiertos, el SEV1 cuenta en el mes, se avisó a tiempo y la mediana es 10 min.
        $c = $this->consola($ing)->getJson('/api/v1/consola/incidentes?status=ABIERTOS')->json('cifras');
        $this->assertSame([0, 1, 0, 0.2, 30], [$c['abiertos'], $c['graves_mes'], $c['fuera_de_plazo'], $c['mediana_horas'], $c['plazo_minutos']]);

        // Un SEV2 abierto sin aviso pasado el plazo cuenta como fuera de plazo.
        $this->consola($ing)->postJson('/api/v1/consola/incidentes', ['title' => 'Pagos lentos', 'severity' => 'SEV2', 'component_code' => 'PAYMENTS',
            'affects_all' => true, 'started_at' => now()->subMinutes(31)->toIso8601String(), 'public_message' => 'Los pagos con tarjeta tardan más de lo normal.'])->assertCreated();
        $c = $this->consola($ing)->getJson('/api/v1/consola/incidentes')->json('cifras');
        $this->assertSame([1, 1], [$c['abiertos'], $c['fuera_de_plazo']]);
        unset($norte);
    }

    public function test_anuncios_por_plan_programados_y_mantenimiento_con_anticipacion(): void
    {
        [$admin, $sub, , $tokenNorte] = $this->empresaEnPrueba();
        [, $l1] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        TenantContext::platform();
        $plan = DB::table('subscriptions')->where('id', $sub)->value('plan_code');
        TenantContext::set(null);
        $nuevo = fn (array $d) => $this->consola($admin)->postJson('/api/v1/consola/anuncios', $d + ['body' => 'Texto del anuncio para las empresas.', 'kind' => 'INFO', 'audience' => 'ALL']);

        // Solo ingeniería y administración; un borrador no se ve.
        $this->consola($l1)->postJson('/api/v1/consola/anuncios', ['title' => 'Novedad', 'body' => 'Texto del anuncio.', 'kind' => 'INFO', 'audience' => 'ALL'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $porPlan = $nuevo(['title' => "Novedades del plan {$plan}", 'audience' => 'PLANS', 'audience_plans' => [$plan], 'kind' => 'FEATURE'])->assertCreated()->json();
        $this->assertSame('DRAFT', $porPlan['status']);
        $this->assertSame([], $this->desde(self::DG, $tokenNorte)->getJson('/api/v1/anuncios')->json('data'));

        // Publicado por plan: lo ve la empresa del plan, no Don Guando.
        $this->consola($admin)->postJson("/api/v1/consola/anuncios/{$porPlan['id']}/publicar")->assertOk()->assertJsonPath('status', 'ACTIVE');
        $this->assertSame([$porPlan['id']], array_column($this->desde(self::DG, $tokenNorte)->getJson('/api/v1/anuncios')->json('data'), 'id'));
        $this->assertSame([], $this->desde(self::DG, $gerente)->getJson('/api/v1/anuncios')->json('data'));

        // RN-OPS-18: un mantenimiento en 24 h no se publica; en 72 h, sí.
        $mant = fn (int $h) => $nuevo(['title' => 'Mantenimiento programado', 'kind' => 'MAINTENANCE',
            'maintenance_starts_at' => now()->addHours($h)->toIso8601String(), 'maintenance_ends_at' => now()->addHours($h + 2)->toIso8601String()])->assertCreated()->json('id');
        $this->consola($admin)->postJson('/api/v1/consola/anuncios/'.$mant(24).'/publicar')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-18');
        $m = $mant(72);
        $this->consola($admin)->postJson("/api/v1/consola/anuncios/{$m}/publicar")->assertOk();
        $this->assertSame('MAINTENANCE', $this->desde(self::DG, $gerente)->getJson('/api/v1/anuncios')->json('data.0.kind'));

        // Programado para mañana: hoy no se ve. Cancelado, deja de verse.
        $prog = $nuevo(['title' => 'Nueva pantalla de reportes', 'starts_at' => now()->addDay()->toIso8601String()])->assertCreated()->json('id');
        $this->consola($admin)->postJson("/api/v1/consola/anuncios/{$prog}/publicar")->assertOk()->assertJsonPath('status', 'SCHEDULED');
        $this->assertCount(1, $this->desde(self::DG, $gerente)->getJson('/api/v1/anuncios')->json('data'));
        $this->consola($admin)->postJson("/api/v1/consola/anuncios/{$m}/cancelar")->assertOk()->assertJsonPath('status', 'CANCELLED');
        $this->assertSame([], $this->desde(self::DG, $gerente)->getJson('/api/v1/anuncios')->json('data'));

        // Filtros de la consola por estado y tipo.
        $this->assertSame([$prog], array_column($this->consola($admin)->getJson('/api/v1/consola/anuncios?status=SCHEDULED')->json('data'), 'id'));
        $this->assertSame([$m], array_column($this->consola($admin)->getJson('/api/v1/consola/anuncios?status=CANCELLED')->json('data'), 'id'));
        $this->assertSame(['MAINTENANCE'], array_values(array_unique(array_column($this->consola($admin)->getJson('/api/v1/consola/anuncios?kind=MAINTENANCE')->json('data'), 'kind'))));
    }

    /* ---------------------------------------------------------------- tanda 9a: facturación, cobros y mora del SaaS */

    /** Empresa en plan activo (sin prueba) y el precio de su versión de plan. */
    private function empresaActiva(): array
    {
        [$admin, $sub, $norte, $tokenNorte] = $this->empresaEnPrueba();
        $this->consola($admin)->postJson("/api/v1/consola/suscripciones/{$sub}/estado", ['status' => 'ACTIVE', 'reason' => 'Contrató el plan'])->assertOk();
        TenantContext::platform();
        $precio = (float) DB::table('subscriptions as s')->join('saas_plan_versions as v', 'v.id', '=', 's.plan_version_id')->where('s.id', $sub)->value('v.price_pen');
        TenantContext::set(null);

        return [$admin, $sub, $norte, $tokenNorte, $precio];
    }

    private function emisor(string $admin): void
    {
        $ruc = DB::table('tenants')->where('short', 'Don Guando')->value('ruc');
        $this->consola($admin)->putJson('/api/v1/consola/parametros/sus_issuer_ruc', ['value' => '20123456780', 'reason' => 'RUC de prueba'])->assertStatus(422);
        $this->consola($admin)->putJson('/api/v1/consola/parametros/sus_issuer_ruc', ['value' => $ruc, 'reason' => 'RUC de Intelectalab'])->assertOk();
    }

    private function medioDePago(string $tenant, string $token): void
    {
        TenantContext::platform();
        DB::table('saas_payment_methods')->where('tenant_id', $tenant)->update(['active' => false]);
        DB::table('saas_payment_methods')->insert(['tenant_id' => $tenant, 'gateway' => 'FAKE', 'token' => $token, 'brand' => 'Visa', 'last4' => '4242',
            'exp_month' => 12, 'exp_year' => 2030, 'auto_pay' => true, 'created_at' => now(), 'updated_at' => now()]);
        TenantContext::set(null);
    }

    public function test_corrida_sin_emisor_deja_borradores_y_con_emisor_emite_cobra_y_concilia(): void
    {
        [$admin, $sub, $norte, , $precio] = $this->empresaActiva();
        [, $l1] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $this->consola($l1)->postJson('/api/v1/consola/facturacion/corridas', ['period' => '2026-11'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');

        // Vista previa (como el prototipo): lo que armaría la corrida, sin grabar nada; soporte no la ve.
        $this->consola($l1)->getJson('/api/v1/consola/facturacion/vista-previa?period=2026-11')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $vp = $this->consola($admin)->getJson('/api/v1/consola/facturacion/vista-previa?period=2026-11')->assertOk();
        $fila = collect($vp->json('data'))->firstWhere('tenant_short', 'Carnes del Norte');
        $this->assertEquals(['Factura', $precio, round($precio * 0.18, 2)], [$fila['doc_type_name'], $fila['subtotal'], $fila['igv']]);
        $this->assertSame(0, DB::table('saas_invoices')->count(), 'La vista previa no graba');

        // D-SUS-06: sin RUC emisor la corrida arma el borrador y no emite. Una segunda corrida no duplica.
        $r = $this->consola($admin)->postJson('/api/v1/consola/facturacion/corridas', ['period' => '2026-11'])->assertCreated();
        $this->assertSame([1, 0, 1], [$r->json('drafts'), $r->json('issued'), $r->json('run_no')]);
        $this->assertStringContainsString('RUC emisor', implode(' ', $r->json('notes')));
        $this->assertSame(0, $this->consola($admin)->postJson('/api/v1/consola/facturacion/corridas', ['period' => '2026-11'])->assertCreated()->json('drafts'));
        $lf = $this->consola($admin)->getJson("/api/v1/consola/facturacion?tenant={$norte}")->assertOk();
        $f = $lf->json('data.0');
        $this->assertSame([1, 0], [$lf->json('cifras.borradores'), $lf->json('cifras.por_cobrar')]);
        $this->assertSame('Carnes del Norte', $lf->json('empresas.0.short'));
        $igv = round($precio * 0.18, 2);
        $this->assertSame(['DRAFT', 'INVOICE', 'RUC', round($precio + $igv, 2)], [$f['status'], $f['doc_type'], $f['customer_doc_type'], $f['total']]);
        $this->consola($admin)->postJson("/api/v1/consola/facturacion/{$f['id']}/emitir")->assertStatus(422)->assertJsonPath('code', 'RN-SUS-19');

        // Con RUC emisor: serie F001, correlativo desde 1, vence en 5 días.
        $this->emisor($admin);
        $e = $this->consola($admin)->postJson("/api/v1/consola/facturacion/{$f['id']}/emitir")->assertOk();
        $this->assertSame(['ISSUED', 'F001-00000001', today()->addDays(5)->toDateString()], [$e->json('status'), $e->json('number'), substr($e->json('due_date'), 0, 10)]);
        $c = $this->consola($admin)->getJson('/api/v1/consola/facturacion')->json('cifras');
        $this->assertSame([0, 1, 0], [$c['borradores'], $c['por_cobrar'], $c['vencidos']]);
        $this->assertEquals($e->json('total'), $c['emitido_mes']);

        // Cobro rechazado: queda con deuda. Con otra tarjeta, aprobado: pagado y activa (RN-SUS-14, RN-SUS-10).
        $this->medioDePago($norte, 'fake_tok_declined');
        $this->consola($admin)->postJson("/api/v1/consola/facturacion/{$f['id']}/cobrar")->assertOk()->assertJsonPath('status', 'DECLINED');
        $this->assertSame('PAST_DUE', DB::table('subscriptions')->where('id', $sub)->value('status'));
        $this->medioDePago($norte, 'fake_tok_ok');
        // GC-10 #138: donde no se permiten los proveedores de prueba (producción), la tarjeta de prueba no cobra nada.
        config(['aycha.proveedores_de_prueba' => false]);
        $this->consola($admin)->postJson("/api/v1/consola/facturacion/{$f['id']}/cobrar")->assertStatus(422)->assertJsonPath('code', 'RN-SUS-20');
        config(['aycha.proveedores_de_prueba' => true]);
        $this->travel(1)->seconds();   // la hora se guarda al segundo: el segundo intento va después
        $this->consola($admin)->postJson("/api/v1/consola/facturacion/{$f['id']}/cobrar")->assertOk()->assertJsonPath('status', 'APPROVED');
        $v = $this->consola($admin)->getJson("/api/v1/consola/facturacion/{$f['id']}")->assertOk();
        $this->assertSame(['PAID', 0, 2], [$v->json('payment_status'), $v->json('saldo'), count($v->json('cobros'))]);
        $this->assertSame('ACTIVE', DB::table('subscriptions')->where('id', $sub)->value('status'));

        // RN-SUS-13: el aviso repetido no tiene efecto; uno sin firma válida tampoco.
        $cobros = $this->consola($admin)->getJson('/api/v1/consola/cobros?status=APPROVED')->assertOk()->json('data');
        $this->assertSame(2, $cobros[0]['attempt_no'], 'El aprobado fue el segundo intento de ese comprobante');

        // SUS-13: detalle del intento y «Reenviar el mismo aviso» (no cobra dos veces); conciliación con comisión estimada.
        $dc = $this->consola($admin)->getJson("/api/v1/consola/cobros/{$cobros[0]['id']}")->assertOk();
        $this->assertSame(['Carnes del Norte', 'Pasarela de prueba', true, true], [$dc->json('empresa'), $dc->json('pasarela'), $dc->json('por_webhook'), $dc->json('puede_reenviar')]);
        $this->assertNotEmpty($dc->json('avisos'));
        $pagosAntes = DB::table('saas_payments')->count();
        $re = $this->consola($admin)->postJson("/api/v1/consola/cobros/{$cobros[0]['id']}/reenviar-aviso")->assertOk();
        $this->assertSame('Aviso repetido: sin efecto', $re->json('resultado'));
        $this->assertSame([$pagosAntes, 'APPROVED'], [DB::table('saas_payments')->count(), $re->json('estado')]);
        $dia = $this->consola($admin)->getJson('/api/v1/consola/cobros')->json('por_dia.0');
        $this->assertEquals([round($dia['bruto'] * 0.0399, 2), false], [$dia['comision'], $dia['conciliado']]);
        $this->assertSame(\Illuminate\Support\Carbon::parse($dia['dia'])->addDays(2)->toDateString(), $dia['fecha_abono']);
        $evento = json_encode($cobros[0]['raw_event']);
        $this->postJson('/api/v1/publico/pasarela/fake', json_decode($evento, true), ['X-Firma' => str_repeat('0', 64)])
            ->assertStatus(401)->assertJsonPath('result', 'Firma inválida: sin efecto');
        $this->call('POST', '/api/v1/publico/pasarela/fake', [], [], [], ['HTTP_X_FIRMA' => PasarelaFake::firmar($evento), 'CONTENT_TYPE' => 'application/json'], $evento)
            ->assertOk()->assertJsonPath('result', 'Aviso repetido: sin efecto');
        TenantContext::platform();
        $this->assertSame(1, DB::table('saas_payments')->where('invoice_id', $f['id'])->where('status', 'APPROVED')->count());
        TenantContext::set(null);

        // Cifras de la cabecera (sin depender del filtro) y los cobros por conciliar agrupados por día.
        $l = $this->consola($admin)->getJson('/api/v1/consola/cobros?status=DECLINED')->assertOk();
        // Dos avisos repetidos: el reenviado desde la consola y el de la prueba de firma.
        $this->assertSame([1, 1, 1, 2], [$l->json('cifras.aprobados'), $l->json('cifras.rechazados'), $l->json('cifras.por_conciliar'), $l->json('cifras.avisos_repetidos')]);
        $this->assertEquals($cobros[0]['amount'], $l->json('cifras.por_conciliar_monto'));
        $this->assertSame([$cobros[0]['id']], $l->json('por_dia.0.ids'));

        // Conciliación: el abono menor que lo cobrado deja la comisión.
        $abono = $this->consola($admin)->postJson('/api/v1/consola/cobros/conciliar', ['payments' => [$cobros[0]['id']], 'reference' => 'ABONO-001',
            'settled_on' => today()->toDateString(), 'amount' => round($cobros[0]['amount'] - 10, 2)])->assertCreated();
        $this->assertEquals(10, $abono->json('fee'));
        $tras = $this->consola($admin)->getJson('/api/v1/consola/cobros')->assertOk();
        // El día queda en la tabla como «Conciliado», sin cobros por conciliar (como el prototipo).
        $this->assertSame([0, true, []], [$tras->json('cifras.por_conciliar'), $tras->json('por_dia.0.conciliado'), $tras->json('por_dia.0.ids')]);
        $this->consola($admin)->postJson('/api/v1/consola/cobros/conciliar', ['payments' => [$cobros[0]['id']], 'reference' => 'ABONO-002',
            'settled_on' => today()->toDateString(), 'amount' => 1])->assertStatus(422)->assertJsonPath('code', 'RN-SUS-13');

        // RN-SUS-11: se corrige con nota de crédito (serie FC01) que no pasa lo que queda; el emitido no cambia.
        $this->consola($admin)->postJson("/api/v1/consola/facturacion/{$f['id']}/nota-credito", ['amount' => 9999, 'reason' => 'Monto mayor'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-SUS-11');
        $n = $this->consola($admin)->postJson("/api/v1/consola/facturacion/{$f['id']}/nota-credito", ['amount' => 59, 'reason' => 'Días sin servicio por el incidente'])->assertOk();
        $this->assertSame('FC01-00000001', $n->json('notas.0.number'));
        $this->expectException(QueryException::class);
        TenantContext::platform();
        DB::table('saas_invoices')->where('id', $f['id'])->update(['total' => 1]);
    }

    public function test_mora_pasa_a_solo_lectura_y_suspension_y_el_pago_la_reactiva(): void
    {
        [$admin, $sub, $norte] = $this->empresaActiva();
        $this->emisor($admin);
        $this->consola($admin)->postJson('/api/v1/consola/facturacion/corridas', ['period' => now()->format('Y-m')])->assertCreated()->assertJsonPath('issued', 1);
        $estado = fn () => DB::table('subscriptions')->where('id', $sub)->value('status');
        $mora = fn () => $this->artisan('sus:mora')->assertSuccessful();

        // Vence a los 5 días; al día siguiente, con deuda (opera normal).
        $this->travel(6)->days();
        $mora();
        $this->assertSame('PAST_DUE', $estado());

        // Prórroga hasta el día 9 de mora: a los 7 no pasa a solo lectura; a los 10, sí.
        DB::table('subscriptions')->where('id', $sub)->update(['grace_until' => today()->addDays(8)->toDateString()]);
        $this->travel(6)->days();
        $mora();
        $this->assertSame('PAST_DUE', $estado(), 'La prórroga pospone el paso');
        $this->travel(3)->days();
        $mora();
        $this->assertSame('READ_ONLY', $estado());
        $empresa = $this->ingresar(self::DG, 'rosa.medina@carnesdelnorte.pe', 'Norte#Carnes2026');
        $this->desde(self::DG, $empresa)->postJson('/api/v1/plt/marcas', [])->assertStatus(402)->assertJsonPath('code', 'RN-SUS-07');

        // A los 22 días de mora (7 + 15), suspendida: la empresa no entra.
        $this->travel(12)->days();
        $mora();
        $this->assertSame('SUSPENDED', $estado());
        $this->assertSame('SUSPENDED', DB::table('tenants')->where('id', $norte)->value('status'));

        // CA-SUS-04: el pago confirmado la devuelve a activa en el momento.
        $this->medioDePago($norte, 'fake_tok_ok');
        $token = $this->entrar('ana.rios@intelectalab.com', $this->secretoAdmin);
        $r = $this->consola($token)->getJson('/api/v1/consola/mora')->assertOk();
        $cola = $r->json('data.0');
        $this->assertSame(['SUSPENDED', 22], [$cola['status'], $cola['dias']]);
        $this->assertMatchesRegularExpression('/^[A-Z0-9]{4}-\d{8}$/', $cola['factura_numero'], 'El número del comprobante que se debe');
        // Cifras de la cabecera y la última corrida de la tarea diaria (queda en la bitácora).
        $this->assertSame([1, 0, 1], [$r->json('cifras.en_mora'), $r->json('cifras.solo_lectura'), $r->json('cifras.suspendidas')]);
        $this->assertEquals($cola['deuda'], $r->json('cifras.deuda_vencida'));
        $this->assertSame(['Tarea diaria', 1], [$r->json('ultima_corrida.actor_name'), $r->json('ultima_corrida.resumen.suspendidas')]);
        // A mano desde la consola: solo administración y cobranza; queda con su nombre.
        [, $l1] = $this->cuenta($token, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $this->consola($l1)->postJson('/api/v1/consola/mora/proceso')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($token)->postJson('/api/v1/consola/mora/proceso')->assertOk()->assertJsonPath('suspendidas', 0);
        $this->assertSame('Ana Ríos Paredes', $this->consola($token)->getJson('/api/v1/consola/mora')->json('ultima_corrida.actor_name'));
        $this->consola($token)->postJson("/api/v1/consola/mora/{$sub}/cobrar")->assertOk()->assertJsonPath('status', 'APPROVED');
        $this->assertSame('ACTIVE', $estado());
        $this->assertSame('ACTIVE', DB::table('tenants')->where('id', $norte)->value('status'));
        $this->assertSame(['PAST_DUE', 'READ_ONLY', 'SUSPENDED', 'ACTIVE'], DB::table('subscription_events')->where('subscription_id', $sub)->where('event', 'STATUS_CHANGED')
            ->where('actor_type', 'SYSTEM')->orderBy('occurred_at')->pluck('to_status')->all());
        $this->assertSame([], $this->consola($token)->getJson('/api/v1/consola/mora')->json('data'));
    }

    public function test_salud_de_empresas_con_niveles_fotos_diarias_y_cortes(): void
    {
        [$admin, $sub, $norte] = $this->empresaActiva();
        $salud = fn () => collect($this->consola($admin)->getJson('/api/v1/consola/empresas')->assertOk()->json('data'))->firstWhere('id', $norte)['salud'];

        // Activa, su administradora ingresó hoy y sin tickets: 100, saludable.
        $s = $salud();
        $this->assertSame([100, 'HEALTHY'], [$s['score'], $s['level']]);
        $this->assertSame(['Actividad', 'Cobro', 'Soporte'], array_column($s['parts'], 'label'));

        // Suspendida: el cobro pesa 35 → 65, en riesgo (corte 70).
        TenantContext::platform();
        DB::table('subscriptions')->where('id', $sub)->update(['status' => 'SUSPENDED']);
        TenantContext::set(null);
        $this->assertSame([65, 'AT_RISK'], [$salud()['score'], $salud()['level']]);

        // Recalcular guarda una foto por día; soporte nivel 1 no puede.
        [, $l1] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $this->consola($l1)->postJson('/api/v1/consola/empresas/salud')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($admin)->postJson('/api/v1/consola/empresas/salud')->assertOk();
        $this->consola($admin)->postJson('/api/v1/consola/empresas/salud')->assertOk();
        $ficha = $this->consola($admin)->getJson("/api/v1/consola/empresas/{$norte}")->assertOk();
        $this->assertSame([[65, 'AT_RISK']], array_map(fn ($x) => [$x['score'], $x['level']], $ficha->json('salud_evolucion')), 'Una sola foto por día');
        $this->assertSame([70, 40], $ficha->json('salud_cortes'));
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'HEALTH_RECOMPUTED']);

        // Los cortes se cambian en Parámetros, pero «crítica» no puede quedar sobre «en riesgo».
        $this->consola($admin)->putJson('/api/v1/consola/parametros/ops_health_critical_below', ['value' => 80, 'reason' => 'Prueba de cortes'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-05');
        $this->consola($admin)->putJson('/api/v1/consola/parametros/ops_health_risk_below', ['value' => 60, 'reason' => 'Bajar el corte de riesgo'])->assertOk();
        $this->assertSame('HEALTHY', $salud()['level'], 'Con el corte en 60, 65 ya es saludable');

        // Sin suscripción (Don Guando, piloto) el cobro cuenta como al día.
        $dg = collect($this->consola($admin)->getJson('/api/v1/consola/empresas')->json('data'))->firstWhere('short', 'Don Guando')['salud'];
        $this->assertSame(100, $dg['parts'][1]['score']);
    }

    public function test_prueba_vencida_sin_medio_de_pago_pasa_a_solo_lectura(): void
    {
        [, $sub, $norte] = $this->empresaEnPrueba();
        $this->travel(15)->days();
        $this->artisan('sus:mora')->assertSuccessful();
        $this->assertSame('READ_ONLY', DB::table('subscriptions')->where('id', $sub)->value('status'));
        $this->assertSame('Terminó la prueba sin medio de pago', DB::table('subscription_events')->where('subscription_id', $sub)->orderByDesc('occurred_at')->value('reason'));
        unset($norte);
    }

    /* ---------------------------------------------------------------- tanda 9b: la suscripción vista por la empresa */

    private function tarjeta(string $token, string $resultado, string $ultimos): void
    {
        $this->desde(self::DG, $token)->putJson('/api/v1/suscripcion/medio-de-pago', ['gateway' => 'FAKE', 'token' => "fake_tok_{$resultado}_abcdefgh12345678",
            'brand' => 'Visa', 'last4' => $ultimos, 'exp_month' => 12, 'exp_year' => 2030, 'auto_pay' => true, 'billing_email' => 'pagos@carnesdelnorte.pe'])->assertOk();
    }

    public function test_mi_suscripcion_tarjeta_pago_de_comprobantes_y_franja_de_mora(): void
    {
        [$admin, $sub, $norte, $empresa] = $this->empresaActiva();

        // SUS-01 y SUS-04: plan, estado y uso. Don Guando opera sin suscripción (RN-SUS-21).
        $r = $this->desde(self::DG, $empresa)->getJson('/api/v1/suscripcion')->assertOk();
        $this->assertSame([false, 'ACTIVE', 'CRECIMIENTO'], [$r->json('sin_suscripcion'), $r->json('status'), $r->json('plan_code')]);
        $this->assertSame(['users', 'companies', 'sites', 'brands', 'orders_month', 'whatsapp', 'tel_minutes', 'api_calls_day', 'storage_gb'], array_column($r->json('uso'), 'clave'));
        $this->assertSame(1, $r->json('uso.0.usado'));
        $gerenteDg = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $this->desde(self::DG, $gerenteDg)->getJson('/api/v1/suscripcion')->assertOk()->assertJsonPath('sin_suscripcion', true);
        $this->desde(self::DG, $gerenteDg)->getJson('/api/v1/me')->assertOk()->assertJsonPath('suscripcion', null);

        // SUS-06 (RN-SUS-20): llega el token de la pasarela, nunca el número de la tarjeta.
        $this->desde(self::DG, $empresa)->putJson('/api/v1/suscripcion/medio-de-pago', ['gateway' => 'FAKE', 'token' => '4111111111111111', 'brand' => 'Visa',
            'last4' => '1111', 'exp_month' => 12, 'exp_year' => 2030, 'auto_pay' => true])->assertStatus(422)->assertJsonValidationErrors('token');
        $this->tarjeta($empresa, 'declined', '0002');

        // La corrida cobra con esa tarjeta: rechazada → con deuda y franja en /me.
        $this->emisor($admin);
        $this->consola($admin)->postJson('/api/v1/consola/facturacion/corridas', ['period' => now()->format('Y-m')])->assertCreated()->assertJsonPath('charged', 1);
        $this->assertSame('PAST_DUE', DB::table('subscriptions')->where('id', $sub)->value('status'));
        $this->desde(self::DG, $empresa)->getJson('/api/v1/me')->assertOk()->assertJsonPath('suscripcion.status', 'PAST_DUE');

        // SUS-05: ve solo sus comprobantes emitidos; otra empresa no los ve.
        $lista = $this->desde(self::DG, $empresa)->getJson('/api/v1/suscripcion/comprobantes')->assertOk()->json('data');
        $this->assertCount(1, $lista);
        $this->assertArrayNotHasKey('tenant_id', $lista[0]);
        $contadoraDg = $this->ingresar(self::DG, 'mcardenas@donguando.pe');
        $this->assertSame([], $this->desde(self::DG, $contadoraDg)->getJson('/api/v1/suscripcion/comprobantes')->assertOk()->json('data'));
        $this->desde(self::DG, $contadoraDg)->getJson("/api/v1/suscripcion/comprobantes/{$lista[0]['id']}")->assertStatus(404);

        // Cambia la tarjeta y paga el vencido: vuelve a activa y la franja desaparece.
        $this->tarjeta($empresa, 'ok', '4242');
        $p = $this->desde(self::DG, $empresa)->postJson("/api/v1/suscripcion/comprobantes/{$lista[0]['id']}/pagar")->assertOk();
        $this->assertSame(['APPROVED', 'PAID'], [$p->json('status'), $p->json('comprobante.payment_status')]);
        $this->assertSame('ACTIVE', DB::table('subscriptions')->where('id', $sub)->value('status'));
        $this->desde(self::DG, $empresa)->getJson('/api/v1/me')->assertOk()->assertJsonPath('suscripcion', null);
        $this->assertSame('Visa', $this->desde(self::DG, $empresa)->getJson('/api/v1/suscripcion')->json('medio_pago.brand'));
        TenantContext::platform();
        $this->assertSame(1, DB::table('saas_payment_methods')->where('tenant_id', $norte)->where('active', true)->count(), 'Una sola tarjeta activa');
        $this->assertStringNotContainsString('4111', (string) DB::table('saas_payment_methods')->where('tenant_id', $norte)->pluck('token')->implode(','));
        TenantContext::set(null);
    }

    public function test_cancelar_al_fin_del_periodo_deshacer_y_conservar_en_solo_lectura(): void
    {
        [, $sub, , $empresa] = $this->empresaActiva();
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/cancelar', ['reason' => 'Cerramos la tienda', 'survey' => 'CLOSING'])
            ->assertStatus(422)->assertJsonValidationErrors('score');
        $datos = ['reason' => 'Cerramos la tienda por remodelación', 'survey' => 'CLOSING', 'score' => 2];

        // RN-SUS-17: al fin del período (el primer día del mes siguiente), y se puede deshacer antes.
        $c = $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/cancelar', $datos)->assertOk();
        $this->assertSame([true, now()->startOfMonth()->addMonth()->toDateString()], [$c->json('cancel_at_period_end'), $c->json('cancel_effective_on')]);
        $this->desde(self::DG, $empresa)->getJson('/api/v1/me')->assertJsonPath('suscripcion.cancel_effective_on', now()->startOfMonth()->addMonth()->toDateString());
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/cancelar/deshacer')->assertOk()->assertJsonPath('cancel_at_period_end', false);
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/cancelar', $datos)->assertOk();

        // Llega la fecha: cancelada, en solo lectura, con sus datos guardados 90 días.
        $this->travelTo(now()->startOfMonth()->addMonth()->setTime(6, 20));
        $this->artisan('sus:mora')->assertSuccessful();
        $this->assertSame('CANCELLED', DB::table('subscriptions')->where('id', $sub)->value('status'));
        $empresa = $this->ingresar(self::DG, 'rosa.medina@carnesdelnorte.pe', 'Norte#Carnes2026');
        $this->desde(self::DG, $empresa)->postJson('/api/v1/plt/marcas', [])->assertStatus(402);
        $r = $this->desde(self::DG, $empresa)->getJson('/api/v1/suscripcion')->assertOk();
        $this->assertSame(['CANCELLED', today()->addDays(90)->toDateString()], [$r->json('status'), $r->json('conservacion_hasta')]);
        // Sus rutas siguen respondiendo en solo lectura (con la regla, no con el bloqueo).
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/cancelar/deshacer')->assertStatus(422)->assertJsonPath('code', 'RN-SUS-17');
    }

    public function test_contrato_de_limites_del_plan(): void
    {
        [, , $norte] = $this->empresaActiva();
        TenantContext::set(TenantContext::find($norte));
        $limite = Suscripcion::limite('users');
        $this->assertNotNull($limite);
        Suscripcion::exigirLimite('users', $limite - 1);   // cabe
        try {
            Suscripcion::exigirLimite('users', $limite);
            $this->fail('Debió rechazar por el límite');
        } catch (RuleError $e) {
            $this->assertSame('RN-SUS-06', $e->rule);
            $this->assertStringContainsString("permite {$limite} usuarios", $e->getMessage());
        }
        TenantContext::set(TenantContext::find($this->dg()));
        $this->assertNull(Suscripcion::limite('users'), 'Sin suscripción no hay límites (RN-SUS-21)');
        $this->assertTrue(Suscripcion::operativa());
        TenantContext::set(null);
    }

    /* ---------------------------------------------------------------- tanda 9c: cambio de plan y complementos */

    private function enEmpresa(string $tenant, \Closure $fn): mixed
    {
        TenantContext::set(TenantContext::find($tenant));
        try {
            return $fn();
        } finally {
            TenantContext::set(null);
        }
    }

    private function modulosEncendidos(string $tenant): array
    {
        return $this->enEmpresa($tenant, fn () => DB::table('tenant_modules')->where('enabled', true)->orderBy('module_code')->pluck('module_code')->all());
    }

    public function test_subir_de_plan_con_prorrateo_y_bajar_al_fin_del_periodo(): void
    {
        [$admin, $sub, $norte, $empresa] = $this->empresaActiva();
        $this->emisor($admin);
        $this->tarjeta($empresa, 'ok', '4242');
        $multi = DB::table('saas_plan_versions')->where('plan_code', 'MULTIMARCA')->where('status', 'PUBLISHED')->value('id');
        $inicial = DB::table('saas_plan_versions')->where('plan_code', 'INICIAL')->where('status', 'PUBLISHED')->value('id');
        $antes = $this->modulosEncendidos($norte);

        // CA-SUS-06: el 19 de noviembre quedan 12 de 30 días: (599 − 299) × 12 / 30 = 120,00.
        $planes = collect($this->desde(self::DG, $empresa)->getJson('/api/v1/suscripcion/planes')->assertOk()->json('planes'))->keyBy('plan_code');
        $this->assertSame(['ACTUAL', 'SUBE', 'BAJA'], [$planes['CRECIMIENTO']['tipo'], $planes['MULTIMARCA']['tipo'], $planes['INICIAL']['tipo']]);
        $this->assertEquals(120, $planes['MULTIMARCA']['prorrateo']['monto']);
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/plan', ['plan_version_id' => $multi])->assertOk();
        $this->assertSame('MULTIMARCA', DB::table('subscriptions')->where('id', $sub)->value('plan_code'));
        TenantContext::platform();
        $p = DB::table('saas_invoices')->where('tenant_id', $norte)->where('kind', 'PRORATION')->first();
        TenantContext::set(null);
        $this->assertSame(['141.60', 'PAID'], [$p->total, $p->payment_status], 'Comprobante aparte, emitido y cobrado');
        $despues = $this->modulosEncendidos($norte);
        $this->assertGreaterThan(count($antes), count($despues), 'RN-SUS-08: el plan nuevo enciende sus módulos en el momento');

        // CA-SUS-07: con 6 usuarios no se baja a Inicial (5).
        $this->enEmpresa($norte, function () {
            foreach (range(1, 5) as $i) {
                DB::table('users')->insert(['name' => "Persona {$i}", 'email' => "persona{$i}@carnesdelnorte.pe", 'role' => 'VENDEDORA', 'status' => 'ACTIVE',
                    'password' => 'x', 'failed_logins' => 0]);
            }
        });
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/plan', ['plan_version_id' => $inicial])->assertStatus(422)
            ->assertJsonPath('code', 'RN-SUS-18')->assertJsonFragment(['message' => 'Con tu uso actual no entras en el plan Inicial: Usuarios del personal 6 de 5 (te sobran 1).']);

        // Sin esos usuarios cabe: se programa para el 1 de diciembre, se puede deshacer, y la tarea lo aplica ese día.
        $this->enEmpresa($norte, fn () => DB::table('users')->where('email', 'like', 'persona%')->update(['status' => 'INACTIVE']));
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/plan', ['plan_version_id' => $inicial])->assertOk()->assertJsonPath('pendiente_desde', '2026-12-01');
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/plan/deshacer')->assertOk()->assertJsonPath('pendiente', null);
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/plan', ['plan_version_id' => $inicial])->assertOk();
        $this->travelTo(Carbon::parse('2026-12-01 06:20', 'America/Lima'));
        $this->artisan('sus:mora')->assertSuccessful();
        $this->assertSame('INICIAL', DB::table('subscriptions')->where('id', $sub)->value('plan_code'));
        $this->assertLessThan(count($antes), count($this->modulosEncendidos($norte)), 'Al bajar se apagan los módulos que el plan no incluye');
    }

    public function test_complementos_se_publican_con_precio_suben_limites_y_encienden_modulos(): void
    {
        [$admin, $sub, $norte, $empresa] = $this->empresaActiva();
        [, $l1] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');

        // SUS-10: nacen en borrador sin precio; se publican con precio; solo administración y cobranza.
        $lista = collect($this->consola($admin)->getJson('/api/v1/consola/complementos')->assertOk()->json('data'))->keyBy('code');
        $this->assertSame('DRAFT', $lista['USERS_5']['status']);
        $this->consola($admin)->postJson('/api/v1/consola/complementos/USERS_5/publicar')->assertStatus(422)->assertJsonPath('code', 'RN-SUS-01');
        $this->consola($l1)->putJson('/api/v1/consola/complementos/USERS_5', ['name' => '5 usuarios más', 'kind' => 'LIMIT', 'limit_key' => 'users', 'unit_qty' => 5, 'price_pen' => 25])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($admin)->putJson('/api/v1/consola/complementos/USERS_5', ['name' => '5 usuarios más', 'kind' => 'LIMIT', 'limit_key' => 'users', 'unit_qty' => 5, 'price_pen' => 25])->assertOk();
        $this->consola($admin)->postJson('/api/v1/consola/complementos/USERS_5/publicar')->assertOk()->assertJsonPath('status', 'PUBLISHED');

        // Un módulo que Crecimiento no trae y cuyas dependencias sí trae.
        $deseados = $this->enEmpresa($norte, fn () => ModulosDelPlan::deseados(Suscripcion::vigente()));
        $catalogo = Planes::modulos();
        $modulo = collect($catalogo)->first(fn ($m) => ! isset($deseados[$m['code']]) && ! $m['is_core'] && ! array_diff($m['depends_on'], array_keys($deseados)))['code'];
        $this->consola($admin)->postJson('/api/v1/consola/complementos', ['code' => 'MOD_X', 'name' => 'Módulo extra', 'kind' => 'MODULE', 'module_code' => $modulo, 'price_pen' => 30])->assertCreated();
        $this->consola($admin)->postJson('/api/v1/consola/complementos/MOD_X/publicar')->assertOk();

        // SUS-03: la empresa contrata 2 × 5 usuarios (15 + 10 = 25) y el módulo, que se enciende como complemento.
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/complementos/USERS_5', ['quantity' => 2])->assertOk();
        $this->assertSame(25, $this->enEmpresa($norte, fn () => Suscripcion::limite('users')));
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/complementos/MOD_X')->assertOk();
        $this->assertSame('ADDON', $this->enEmpresa($norte, fn () => DB::table('tenant_modules')->where('module_code', $modulo)->where('enabled', true)->value('sus_source')));
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/complementos/MOD_X')->assertStatus(422)->assertJsonPath('code', 'RN-SUS-01');

        // La corrida cobra el plan y los complementos.
        $this->emisor($admin);
        $this->consola($admin)->postJson('/api/v1/consola/facturacion/corridas', ['period' => '2026-11'])->assertCreated();
        $f = $this->consola($admin)->getJson("/api/v1/consola/facturacion?tenant={$norte}")->json('data.0.id');
        $lineas = $this->consola($admin)->getJson("/api/v1/consola/facturacion/{$f}")->json('lineas');
        $this->assertCount(3, $lineas);
        $this->assertEquals(50, collect($lineas)->firstWhere('description', 'Complemento 5 usuarios más × 2')['subtotal']);

        // Quitar: baja el límite y apaga el módulo; RN-SUS-09: la empresa ya no lo enciende a mano.
        $this->desde(self::DG, $empresa)->deleteJson('/api/v1/suscripcion/complementos/USERS_5', ['quantity' => 1])->assertOk();
        $this->assertSame(20, $this->enEmpresa($norte, fn () => Suscripcion::limite('users')));
        $this->desde(self::DG, $empresa)->deleteJson('/api/v1/suscripcion/complementos/MOD_X')->assertOk();
        $this->assertNotContains($modulo, $this->modulosEncendidos($norte));
        $this->enEmpresa($norte, function () use ($modulo) {
            $gerente = User::where('email', 'rosa.medina@carnesdelnorte.pe')->first();
            try {
                Modulos::cambiar($modulo, true, 'Lo quiero encender sin contratarlo', $gerente);
                $this->fail('Debió rechazar un módulo no contratado');
            } catch (RuleError $e) {
                $this->assertSame('RN-SUS-09', $e->rule);
            }
        });
        unset($sub);
    }

    /* ---------------------------------------------------------------- tanda 9d: métricas del negocio e historial de uso */

    public function test_metricas_del_mes_churn_y_congelar_el_cierre(): void
    {
        [$admin, , , $empresa] = $this->empresaActiva();
        // Otra empresa en el plan Inicial, activa: MRR 299 + 149 = 448, 2 clientes, ingreso promedio 224.
        $otra = $this->consola($admin)->postJson('/api/v1/consola/empresas', $this->datosAlta(['ruc' => '20555000007', 'legal_name' => 'Carnicería La Española EIRL',
            'trade_name' => 'La Española', 'plan_code' => 'INICIAL', 'admin_email' => 'gerencia@laespanola.pe']))->assertCreated()->json('id');
        $subOtra = DB::table('subscriptions')->where('tenant_id', $otra)->value('id');
        $this->consola($admin)->postJson("/api/v1/consola/suscripciones/{$subOtra}/estado", ['status' => 'ACTIVE', 'reason' => 'Contrató el plan'])->assertOk();

        $mes = collect($this->consola($admin)->getJson('/api/v1/consola/metricas')->assertOk()->json('meses'))->last();
        $this->assertSame(['2026-11', false, 448, 2, 224], [$mes['period'], $mes['congelado'], (int) $mes['mrr'], $mes['clientes_activos'], (int) $mes['ingreso_promedio']]);
        $this->assertNull($mes['tiempo_de_alta'], 'Sin el primer comprobante aceptado no se inventa');

        // SUS-04: la foto de uso del mes llega al historial de la empresa.
        $this->artisan('ops:metricas uso')->assertSuccessful();
        $h = $this->desde(self::DG, $empresa)->getJson('/api/v1/suscripcion')->assertOk()->json('historial');
        $this->assertSame(['2026-11', 1, 15], [$h[0]['period'], $h[0]['users'], $h[0]['users_limit']]);

        // En diciembre cancela La Española: churn de clientes 1/2 = 50 %, de MRR 149/448, retención neta 299/448.
        $this->travelTo(Carbon::parse('2026-12-10 10:00', 'America/Lima'));
        $token = $this->entrar('ana.rios@intelectalab.com', $this->secretoAdmin);
        $this->consola($token)->postJson("/api/v1/consola/suscripciones/{$subOtra}/estado", ['status' => 'CANCELLED', 'reason' => 'Cerró el negocio'])->assertOk();
        $dic = collect($this->consola($token)->getJson('/api/v1/consola/metricas')->json('meses'))->last();
        $this->assertSame(['2026-12', 50.0, 33.26, 66.74, 299, 1], [$dic['period'], (float) $dic['churn_clientes'], (float) $dic['churn_mrr'], (float) $dic['retencion_neta'],
            (int) $dic['mrr'], $dic['clientes_activos']]);
        // Movimiento del MRR: 448 al inicio, se cancelan 149, sin nuevos ni cambios de plan; cierra en 299.
        $this->assertEquals([448, 0, 0, 0, 149], [$dic['mrr_inicio'], $dic['mrr_nuevo'], $dic['mrr_expansion'], $dic['mrr_contraccion'], $dic['mrr_cancelado']]);

        // RN-OPS-17: noviembre se congela; recalcular pide motivo y crea otra corrida; el mes en curso no se congela.
        [, $l1] = $this->cuenta($token, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $this->consola($l1)->postJson('/api/v1/consola/metricas/congelar', ['period' => '2026-11'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($token)->postJson('/api/v1/consola/metricas/congelar', ['period' => '2026-11'])->assertCreated()->assertJsonPath('run_no', 1);
        $this->consola($token)->postJson('/api/v1/consola/metricas/congelar', ['period' => '2026-11'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-17');
        $this->consola($token)->postJson('/api/v1/consola/metricas/congelar', ['period' => '2026-11', 'reason' => 'Se corrigió un descuento'])->assertCreated()->assertJsonPath('run_no', 2);
        $this->consola($token)->postJson('/api/v1/consola/metricas/congelar', ['period' => '2026-12'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-17');
        $meses = collect($this->consola($token)->getJson('/api/v1/consola/metricas')->json('meses'))->keyBy('period');
        $this->assertSame([true, 2, 448], [$meses['2026-11']['congelado'], $meses['2026-11']['run_no'], (int) $meses['2026-11']['mrr']]);

        // Las corridas congeladas no se cambian.
        $this->expectException(QueryException::class);
        TenantContext::platform();
        DB::table('platform_metric_runs')->delete();
    }

    /* ---------------------------------------------------------------- límites del plan en SEG y PLT (RN-SUS-06) */

    public function test_limites_del_plan_en_marcas_locales_y_usuarios(): void
    {
        [$admin, , $norte, $empresa] = $this->empresaActiva();   // Crecimiento: 15 usuarios, 3 marcas, 2 locales
        $compania = $this->enEmpresa($norte, fn () => DB::table('companies')->value('id'));
        $marca = fn (string $code, string $estado = 'ACTIVE') => $this->desde(self::DG, $empresa)->postJson('/api/v1/plt/marcas', [
            'company_id' => $compania, 'code' => $code, 'name' => "Marca {$code}", 'primary_color' => '#8B1E3F', 'whatsapp_display_name' => "Marca {$code}",
            'legal_footer' => 'Representación impresa del comprobante electrónico', 'sort_order' => 1, 'status' => $estado,
        ]);

        // CA-SUS-02: tres marcas entran; la cuarta activa se rechaza con el límite y el uso; inactiva sí se guarda.
        foreach (['MA', 'MB', 'MC'] as $c) {
            $marca($c)->assertCreated();
        }
        $marca('MD')->assertStatus(422)->assertJsonPath('code', 'RN-SUS-06')
            ->assertJsonPath('message', 'Tu plan permite 3 marcas y ya tienes 3. Cambia de plan o contrata un complemento para agregar más.');
        $cuarta = $marca('MD', 'INACTIVE')->assertCreated()->json('id');
        $this->desde(self::DG, $empresa)->putJson('/api/v1/plt/marcas/estado', ['ids' => [$cuarta], 'status' => 'ACTIVE'])->assertStatus(422)->assertJsonPath('code', 'RN-SUS-06');

        // Con el complemento «1 marca más» entra la cuarta.
        $this->consola($admin)->putJson('/api/v1/consola/complementos/BRAND_1', ['name' => '1 marca más', 'kind' => 'LIMIT', 'limit_key' => 'brands', 'unit_qty' => 1, 'price_pen' => 40])->assertOk();
        $this->consola($admin)->postJson('/api/v1/consola/complementos/BRAND_1/publicar')->assertOk();
        $this->desde(self::DG, $empresa)->postJson('/api/v1/suscripcion/complementos/BRAND_1')->assertOk();
        $this->desde(self::DG, $empresa)->putJson('/api/v1/plt/marcas/estado', ['ids' => [$cuarta], 'status' => 'ACTIVE'])->assertOk()->assertJsonPath('cambiadas', 1);

        // Locales: dos entran, el tercero activo no.
        $local = fn (string $code, string $sunat) => $this->desde(self::DG, $empresa)->postJson('/api/v1/plt/locales', [
            'company_id' => $compania, 'code' => $code, 'name' => "Local {$code}", 'short' => "Local {$code}", 'est_type' => 'STORE',
            'sunat_code' => $sunat, 'address' => 'Av. Industrial 123', 'has_counter' => true, 'status' => 'ACTIVE',
        ]);
        $local('L1', '0001')->assertCreated();
        $local('L2', '0002')->assertCreated();
        $local('L3', '0003')->assertStatus(422)->assertJsonPath('code', 'RN-SUS-06');

        // Usuarios: las invitaciones pendientes cuentan; con 15 no se invita ni se reactiva.
        $this->enEmpresa($norte, function () {
            foreach (range(1, 14) as $i) {
                DB::table('users')->insert(['name' => "Persona {$i}", 'email' => "persona{$i}@carnesdelnorte.pe", 'role' => 'VENDEDORA',
                    'status' => $i === 14 ? 'INVITED' : 'ACTIVE', 'password' => 'x', 'failed_logins' => 0]);
            }
        });
        $rol = $this->enEmpresa($norte, fn () => DB::table('roles')->where('code', 'ADMINISTRACION')->value('id'));
        $nuevo = ['name' => 'Persona Nueva', 'email' => 'nueva@carnesdelnorte.pe', 'role_id' => $rol];
        $this->desde(self::DG, $empresa)->postJson('/api/v1/seg/usuarios', $nuevo)->assertStatus(422)->assertJsonPath('code', 'RN-SUS-06');
        $baja = $this->enEmpresa($norte, function () {
            DB::table('users')->where('email', 'persona1@carnesdelnorte.pe')->update(['status' => 'INACTIVE']);

            return DB::table('users')->where('email', 'persona1@carnesdelnorte.pe')->value('id');
        });
        $this->desde(self::DG, $empresa)->postJson('/api/v1/seg/usuarios', $nuevo)->assertCreated();
        $this->desde(self::DG, $empresa)->postJson("/api/v1/seg/usuarios/{$baja}/reactivar")->assertStatus(422)->assertJsonPath('code', 'RN-SUS-06');
    }

    /* ---------------------------------------------------------------- OPS-04, OPS-14 y OPS-15 como el prototipo */

    public function test_cambio_de_estado_con_tipo_de_motivo_avisa_y_queda_en_el_historial(): void
    {
        [$admin, $sub, $norte] = $this->empresaActiva();
        $ruta = "/api/v1/consola/suscripciones/{$sub}/estado";
        $this->consola($admin)->postJson($ruta, ['status' => 'SUSPENDED', 'reason' => 'Uso prohibido', 'category' => 'NADA'])
            ->assertStatus(422)->assertJsonValidationErrors('category');

        // Vista previa: a cuántos se avisa, días de mora y los tipos de motivo.
        $d = $this->consola($admin)->getJson("/api/v1/consola/suscripciones/{$sub}")->assertOk();
        $this->assertSame([1, 0], [$d->json('admins_a_avisar'), $d->json('dias_mora')]);
        $this->assertSame('Uso prohibido', $d->json('categorias_motivo.PROHIBITED_USE'));

        $this->consola($admin)->postJson($ruta, ['status' => 'SUSPENDED', 'reason' => 'Envío masivo de mensajes no autorizados', 'category' => 'PROHIBITED_USE'])->assertOk();
        $this->travel(1)->minutes();
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TENANT_SUSPENDED', 'entity_id' => $sub]);
        $this->consola($admin)->postJson($ruta, ['status' => 'ACTIVE', 'reason' => 'El cliente regularizó el uso', 'category' => 'CUSTOMER_REQUEST'])->assertOk();
        $this->travel(1)->minutes();
        $this->consola($admin)->postJson($ruta, ['status' => 'PAST_DUE', 'reason' => 'Comprobante vencido', 'category' => 'PAYMENT'])->assertOk();
        $this->travel(1)->minutes();
        $this->consola($admin)->postJson($ruta, ['status' => 'READ_ONLY', 'reason' => 'Pago pendiente de dos meses', 'category' => 'PAYMENT'])->assertOk();

        // Quien administra la empresa recibió el aviso con el motivo, y la franja de su suscripción lo muestra.
        $norteTok = $this->ingresar(self::DG, 'rosa.medina@carnesdelnorte.pe', 'Norte#Carnes2026');
        $avisos = collect($this->desde(self::DG, $norteTok)->getJson('/api/v1/me/notifications')->assertOk()->json('data'));
        $titulos = $avisos->pluck('title')->all();
        $this->assertContains('Tu cuenta GestionCarnica fue suspendida', $titulos);
        $this->assertContains('Tu cuenta GestionCarnica fue reactivada', $titulos);
        $this->assertContains('Tu cuenta GestionCarnica está en solo lectura', $titulos);
        $this->assertSame(1, $avisos->where('title', 'Tu cuenta GestionCarnica fue reactivada')->count(), 'Contratar desde la prueba no avisa «reactivada»');
        $this->assertStringContainsString('Envío masivo de mensajes no autorizados', $avisos->firstWhere('title', 'Tu cuenta GestionCarnica fue suspendida')['body']);
        $this->assertSame('Pago pendiente de dos meses', $this->desde(self::DG, $norteTok)->getJson('/api/v1/me')->assertOk()->json('suscripcion.motivo'));

        // Historial de todas las empresas: lo más reciente primero, con filtros y buscador.
        $h = $this->consola($admin)->getJson("/api/v1/consola/suscripciones/cambios-estado?tenant={$norte}")->assertOk();
        $this->assertSame(5, $h->json('total'));
        $this->assertSame(['READ_ONLY', 'Pago / mora', 'Ana Ríos Paredes'], [$h->json('data.0.to_status'), $h->json('data.0.category_name'), $h->json('data.0.actor_name')]);
        $this->assertSame(1, $this->consola($admin)->getJson("/api/v1/consola/suscripciones/cambios-estado?tenant={$norte}&category=PROHIBITED_USE")->json('total'));
        $this->assertSame(1, $this->consola($admin)->getJson('/api/v1/consola/suscripciones/cambios-estado?search=masivo')->json('total'));
        $this->assertSame(2, $this->consola($admin)->getJson("/api/v1/consola/suscripciones/cambios-estado?tenant={$norte}&to_status=ACTIVE")->json('total'));
    }

    public function test_tickets_con_adjuntos_cifras_y_filtros(): void
    {
        Storage::fake('local');
        $contadora = $this->ingresar(self::DG, 'mcardenas@donguando.pe');
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $t = $this->ticket($contadora);
        $urgente = $this->ticket($gerente, ['subject' => 'No podemos facturar nada', 'priority' => 'URGENT']);

        // Cifras de lo que ve cada quien (no dependen de los filtros); filtros y buscador en el servidor.
        $l = $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/tickets?priority=URGENT')->assertOk();
        $this->assertSame([1, 2, 0, 0], [$l->json('total'), $l->json('cifras.abiertos'), $l->json('cifras.esperan_respuesta'), $l->json('cifras.por_calificar')]);
        $this->assertSame(1, $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/tickets?search=boleta')->json('total'));
        $this->assertSame(1, $this->desde(self::DG, $contadora)->getJson('/api/v1/soporte/tickets')->json('cifras.abiertos'));
        $this->assertSame(8, $this->desde(self::DG, $contadora)->getJson("/api/v1/soporte/tickets/{$t['id']}")->json('plazo_horas'));

        // Adjuntos: se revisa el contenido real, queda nota en la conversación y solo quien ve el ticket adjunta.
        $subir = fn (string $tok, string $id, UploadedFile $f) => $this->desde(self::DG, $tok)->post("/api/v1/soporte/tickets/{$id}/adjuntos", ['file' => $f], ['Accept' => 'application/json']);
        $subir($contadora, $t['id'], UploadedFile::fake()->create('error.exe', 10))->assertStatus(422)->assertJsonPath('code', 'RN-INT-16');
        $subir($contadora, $t['id'], UploadedFile::fake()->createWithContent('captura.png', 'no es una imagen'))->assertStatus(422)->assertJsonPath('code', 'RN-INT-16');
        $subir($contadora, $urgente['id'], UploadedFile::fake()->image('otra.png'))->assertNotFound();
        $r = $subir($contadora, $t['id'], UploadedFile::fake()->image('captura del error.png', 30, 30))->assertOk();
        $this->assertSame('captura del error.png', $r->json('adjuntos.0.file_name'));
        $this->assertStringContainsString('adjuntó captura del error.png', collect($r->json('mensajes'))->last()['body']);
        $archivo = $r->json('adjuntos.0.id');

        // Descarga: quien ve el ticket y la consola (queda en su bitácora); nunca por otro ticket ni por quien no lo ve.
        $this->desde(self::DG, $contadora)->get("/api/v1/soporte/tickets/{$t['id']}/adjuntos/{$archivo}")->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->desde(self::DG, $contadora)->getJson("/api/v1/soporte/tickets/{$urgente['id']}/adjuntos/{$archivo}")->assertNotFound();
        $this->desde(self::DG, $gerente)->getJson("/api/v1/soporte/tickets/{$urgente['id']}/adjuntos/{$archivo}")->assertNotFound();
        [$admin] = $this->admin();
        $this->assertCount(1, $this->consola($admin)->getJson("/api/v1/consola/tickets/{$t['id']}")->assertOk()->json('adjuntos'));
        $this->consola($admin)->get("/api/v1/consola/tickets/{$t['id']}/adjuntos/{$archivo}")->assertOk();
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'TICKET_FILE_DOWNLOADED', 'entity_id' => $t['id']]);

        // Resuelto: queda por calificar; cerrado ya no admite adjuntos.
        [, $soporte] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $this->consola($soporte)->postJson("/api/v1/consola/tickets/{$t['id']}/responder", ['body' => 'Listo, ya sale.', 'status' => 'RESOLVED'])->assertOk();
        $this->assertSame(1, $this->desde(self::DG, $contadora)->getJson('/api/v1/soporte/tickets')->json('cifras.por_calificar'));
        $this->desde(self::DG, $contadora)->postJson("/api/v1/soporte/tickets/{$t['id']}/cerrar", ['satisfaction' => 4])->assertOk();
        $subir($contadora, $t['id'], UploadedFile::fake()->image('tarde.png'))->assertStatus(422)->assertJsonPath('code', 'RN-OPS-15');
    }

    public function test_accesos_de_la_empresa_por_grupos_cifras_y_lo_que_hizo_el_soporte(): void
    {
        [$admin] = $this->admin();
        [, $soporte] = $this->cuenta($admin, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $a = $this->pedirAcceso($soporte)->assertCreated()->json();

        $l = $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos?grupo=PENDING')->assertOk();
        $this->assertSame([1, 1, 0], [$l->json('total'), $l->json('cifras.por_aprobar'), $l->json('cifras.vigentes')]);
        $this->desde(self::DG, $gerente)->postJson("/api/v1/soporte/accesos/{$a['id']}/aprobar", ['hours' => 4])->assertOk();
        $sesion = $this->consola($soporte)->postJson("/api/v1/consola/accesos/{$a['id']}/entrar")->assertOk()->json('token');
        $this->desde(self::DG, $sesion)->getJson('/api/v1/cli/clientes')->assertOk();
        $this->travel(30)->minutes();

        $v = $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos?grupo=ACTIVE')->assertOk();
        $this->assertSame([1, 0, 1], [$v->json('total'), $v->json('cifras.por_aprobar'), $v->json('cifras.vigentes')]);
        $this->assertNotNull($v->json('cifras.proximo_vence'));
        $this->assertGreaterThanOrEqual(0.5, $v->json('cifras.horas_mes'));
        $this->assertSame(0, $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos?grupo=HISTORIAL')->json('total'));
        $this->assertSame(1, $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos?search=boleta')->json('total'));

        // «Lo que hizo el soporte»: solo lo que hizo dentro (no el trámite), con filtro por acción; pide ver la bitácora.
        $b = $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos/bitacora')->assertOk();
        $tipos = array_column($b->json('data'), 'kind');
        $this->assertContains('SESSION_STARTED', $tipos);
        $this->assertContains('READ', $tipos);
        $this->assertNotContains('APPROVED', $tipos);
        $this->assertSame($v->json('cifras.acciones'), $b->json('total'));
        $soloLecturas = $this->desde(self::DG, $gerente)->getJson('/api/v1/soporte/accesos/bitacora?kind=READ')->assertOk()->json('data');
        $this->assertSame(['READ'], array_values(array_unique(array_column($soloLecturas, 'kind'))));
        $this->desde(self::DG, $this->ingresar(self::DG, 'jsalas@donguando.pe'))->getJson('/api/v1/soporte/accesos/bitacora')->assertForbidden();
    }

    public function test_altas_en_curso_con_avance_y_recordar_pasos(): void
    {
        [$admin] = $this->admin();
        [, $lectura] = $this->cuenta($admin, 'eva.lectura@intelectalab.com', 'READ_ONLY');
        // La corrida del alta de Don Guando (ya no se crea al leer los pasos: nace con la primera acción del alta).
        TenantContext::set(TenantContext::find($this->dg()));
        \App\Modulos\Onb\Services\Asistente::corridaActual();
        TenantContext::set(null);

        $a = $this->consola($lectura)->getJson('/api/v1/consola/registros/altas')->assertOk();
        $dg = collect($a->json('data'))->firstWhere('tenant_short', 'Don Guando');
        $this->assertNotNull($dg, 'Cada corrida se lee dentro de su empresa');
        $this->assertSame('IN_PROGRESS', $dg['status']);
        $this->assertGreaterThan(0, $dg['req']);
        $this->assertNotEmpty($dg['pendientes']);
        $this->assertGreaterThanOrEqual(1, $a->json('cifras.en_curso'));

        // Recordar pasos: soporte o administración; avisa a la administración de la empresa y queda en la bitácora.
        $this->consola($lectura)->postJson("/api/v1/consola/registros/altas/{$dg['tenant_id']}/recordar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $r = $this->consola($admin)->postJson("/api/v1/consola/registros/altas/{$dg['tenant_id']}/recordar")->assertOk();
        $this->assertGreaterThanOrEqual(1, $r->json('avisados'));
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'ONB_REMINDER_SENT', 'target_tenant_id' => $dg['tenant_id']]);
        $campana = $this->desde(self::DG, $this->ingresar(self::DG, 'rquispe@donguando.pe'))->getJson('/api/v1/me/notifications')->json('data');
        $this->assertContains('Tienes pasos pendientes en tu alta', array_column($campana, 'title'));
    }

    public function test_avisar_a_los_afectados_ficha_con_uso_y_metricas_con_volumen(): void
    {
        [$admin] = $this->admin();
        [, $ing] = $this->cuenta($admin, 'iris.ingenieria@intelectalab.com', 'ENGINEER');
        [, $lectura] = $this->cuenta($admin, 'eva.lectura@intelectalab.com', 'READ_ONLY');
        $dg = $this->dg();
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');

        // OPS-08 «Avisar a los clientes afectados»: también en SEV3; una sola vez; solo quien maneja incidentes.
        $i = $this->consola($ing)->postJson('/api/v1/consola/incidentes', ['title' => 'Catálogo lento', 'severity' => 'SEV3', 'component_code' => 'OSE',
            'affects_all' => false, 'tenants' => [$dg], 'public_message' => 'El catálogo carga lento; los pedidos se registran bien.'])->assertCreated()->json();
        $this->consola($lectura)->postJson("/api/v1/consola/incidentes/{$i['id']}/avisar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($ing)->postJson("/api/v1/consola/incidentes/{$i['id']}/avisar")->assertOk();
        $avisos = $this->desde(self::DG, $gerente)->getJson('/api/v1/me/notifications')->json('data');
        $this->assertContains('Incidente en GestionCarnica: Catálogo lento', array_column($avisos, 'title'));
        $this->assertSame('El catálogo carga lento; los pedidos se registran bien.', $this->desde(self::DG, $gerente)->getJson('/api/v1/anuncios')->json('data.0.body'));
        $this->assertDatabaseHas('platform_audit_log', ['action' => 'INCIDENT_NOTIFIED', 'entity_id' => $i['id']]);
        $this->consola($ing)->postJson("/api/v1/consola/incidentes/{$i['id']}/avisar")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-08');

        // OPS-03: los 9 límites del plan y el volumen del mes; lo que hizo el soporte en esa empresa.
        $f = $this->consola($lectura)->getJson("/api/v1/consola/empresas/{$dg}")->assertOk();
        $this->assertCount(9, $f->json('limites'));
        $this->assertIsInt($f->json('volumen.pedidos_mes'));
        $this->assertIsInt($f->json('volumen.mensajes_mes'));
        $this->consola($lectura)->getJson('/api/v1/consola/accesos/bitacora')->assertStatus(422)->assertJsonValidationErrors('tenant');
        $this->assertSame(0, $this->consola($lectura)->getJson("/api/v1/consola/accesos/bitacora?tenant={$dg}")->assertOk()->json('total'));

        // OPS-10: volumen por empresa del mes y los valores de cada indicador congelado.
        $t = $this->consola($admin)->getJson('/api/v1/consola/metricas')->assertOk();
        $this->assertNotNull(collect($t->json('volumen'))->firstWhere('tenant_id', $dg));
        $this->consola($admin)->postJson('/api/v1/consola/metricas/congelar', ['period' => now()->subMonth()->format('Y-m'), 'reason' => 'Recalcular para revisar los valores'])->assertCreated();
        $c = $this->consola($admin)->getJson('/api/v1/consola/metricas')->json('corridas.0');
        $this->assertSame('KPI-OPS-01', $c['valores'][0]['codigo']);
        $this->assertArrayNotHasKey('data', $c);
    }
}
