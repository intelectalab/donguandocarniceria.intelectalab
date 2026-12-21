<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Support\Totp;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/** Registro de errores de plataforma (web y API), agrupación, sanitización y alertas opcionales por correo. */
class OpsErroresPlataformaTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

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

    private function admin(): string
    {
        $email = 'ana.rios@intelectalab.com';
        $codigo = UsuariosPlataforma::primeraCuenta($email, 'Ana Ríos Paredes');
        $secreto = $this->consola()->postJson('/api/v1/consola/activar/preparar', [
            'email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA,
        ])->assertOk()->json('secreto');
        $this->consola()->postJson('/api/v1/consola/activar', [
            'email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA,
            'totp' => Totp::codigo($secreto, Totp::pasoActual()),
        ])->assertOk();
        $this->travel(31)->seconds();

        return $this->consola()->postJson('/api/v1/consola/ingreso', [
            'email' => $email, 'password' => self::CLAVE_CONSOLA, 'codigo' => Totp::codigo($secreto, Totp::pasoActual()),
        ])->assertOk()->json('token');
    }

    public function test_registra_agrupa_y_sanitiza_errores_web_sin_enviar_correo_por_defecto(): void
    {
        Mail::fake();

        $r1 = $this->postJson('/api/v1/errores-web', [
            'message' => 'Failed to load chunk /_next/static/chunks/abc123.js from module 964893',
            'route' => '/m/ped/ped-01?token=secreto123',
            'stack' => "ChunkLoadError: Bearer eyJhbGciOiJIUzI1NiJ9.supersecreto\n  at loadChunk",
            'kind' => 'ChunkLoadError',
        ])->assertStatus(202);

        $requestId1 = $r1->json('request_id');
        $this->assertNotEmpty($requestId1);

        // Segunda ocurrencia del mismo error en la misma ruta: se agrupa y suma ocurrencias.
        $this->postJson('/api/v1/errores-web', [
            'message' => 'Failed to load chunk /_next/static/chunks/abc123.js from module 964893',
            'route' => '/m/ped/ped-01',
            'kind' => 'ChunkLoadError',
        ])->assertStatus(202);

        $fila = DB::table('platform_errors')->first();
        $this->assertNotNull($fila);
        $this->assertSame('WEB', $fila->source);
        $this->assertSame('OPEN', $fila->status);
        $this->assertSame(2, (int) $fila->occurrences);
        $this->assertSame('/m/ped/ped-01', $fila->route);
        $this->assertStringNotContainsString('secreto123', (string) $fila->route);
        $this->assertStringNotContainsString('supersecreto', (string) $fila->stack);
        $this->assertStringContainsString('Bearer [REDACTED]', (string) $fila->stack);
        $this->assertNull($fila->last_notified_at);

        // Por defecto ops_error_alert_emails está vacío: no se envía ningún correo.
        Mail::assertNothingSent();
    }

    public function test_no_guarda_datos_personales_ni_claves_de_enlaces(): void
    {
        $r = \App\Modulos\Ops\Services\ErroresPlataforma::registrar([
            'source' => 'API',
            'message' => 'SQLSTATE[23502]: Not null violation (Connection: pgsql, Host: 127.0.0.1, Port: 5432, Database: aycha, SQL: insert into "customers" ("email", "phone") values (rosa@correo.pe, 987654321))',
            'route' => '/u/Q3kYp9vB2mXr7TzL1nWc8sDf4gHj',
            'stack' => 'en Clientes.php:120 con rosa@correo.pe y +51987654321',
        ]);
        $fila = DB::table('platform_errors')->where('id', $r['id'])->first();
        $this->assertSame('/u/:clave', $fila->route);
        foreach (['rosa@correo.pe', '987654321', 'insert into'] as $dato) {
            $this->assertStringNotContainsString($dato, $fila->message.$fila->stack);
        }
        $this->assertStringContainsString('Clientes.php:120', $fila->stack);
    }

    public function test_el_aviso_publico_de_la_web_tiene_tope(): void
    {
        $tope = \App\Modulos\Ops\Services\ErroresPlataforma::TOPE_WEB_NUEVOS;
        $ahora = now();
        DB::table('platform_errors')->insert(array_map(fn ($i) => [
            'fingerprint' => hash('sha256', "WEB|/|error {$i}"), 'source' => 'WEB', 'status' => 'OPEN', 'request_id' => (string) \Illuminate\Support\Str::uuid(),
            'message' => "Error {$i}", 'route' => '/', 'occurrences' => 1, 'first_seen_at' => $ahora, 'last_seen_at' => $ahora, 'created_at' => $ahora, 'updated_at' => $ahora,
        ], range(1, $tope)));

        $this->postJson('/api/v1/errores-web', ['message' => 'Uno nuevo más', 'route' => '/x'])->assertStatus(202);
        $this->assertSame($tope, DB::table('platform_errors')->count(), 'Pasado el tope, un error nuevo de la web no crea fila');
        // Uno que ya existía sigue sumando ocurrencias.
        $this->postJson('/api/v1/errores-web', ['message' => 'Error 1', 'route' => '/'])->assertStatus(202);
        $this->assertSame(2, (int) DB::table('platform_errors')->where('message', 'Error 1')->value('occurrences'));
    }

    public function test_consola_lista_detalla_resuelve_y_configura_alertas_con_enfriamiento(): void
    {
        Mail::fake();

        // Sin sesión de consola devuelve 401.
        $this->consola()->getJson('/api/v1/consola/errores')->assertUnauthorized();

        $token = $this->admin();

        // Configurar un correo dedicado de alertas mediante Parámetros de plataforma.
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_error_alert_emails', [
            'value' => 'alertas@gestioncarnica.com',
            'reason' => 'Activar buzón dedicado de alertas',
        ])->assertOk()->assertJsonPath('value.0', 'alertas@gestioncarnica.com');

        // Rechaza correos inválidos.
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_error_alert_emails', [
            'value' => 'no-es-un-correo',
            'reason' => 'Prueba de validación',
        ])->assertStatus(422);

        // Primer error web dispara correo de alerta.
        $this->postJson('/api/v1/errores-web', [
            'message' => 'TypeError: Cannot read properties of undefined',
            'route' => '/m/del/del-02',
        ])->assertStatus(202);

        $fila = DB::table('platform_errors')->first();
        $this->assertNotNull($fila->last_notified_at);
        $primeraNotificacion = $fila->last_notified_at;

        // Repetición inmediata dentro del enfriamiento: suma ocurrencia pero NO vuelve a actualizar last_notified_at.
        $this->postJson('/api/v1/errores-web', [
            'message' => 'TypeError: Cannot read properties of undefined',
            'route' => '/m/del/del-02',
        ])->assertStatus(202);

        $fila2 = DB::table('platform_errors')->where('id', $fila->id)->first();
        $this->assertSame(2, (int) $fila2->occurrences);
        $this->assertSame($primeraNotificacion, $fila2->last_notified_at);

        // La consola lista, muestra detalle y permite marcar como resuelto.
        $this->consola($token)->getJson('/api/v1/consola/errores?status=OPEN')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('cifras.abiertos', 1)
            ->assertJsonPath('alertas.activo', true)
            ->assertJsonPath('data.0.id', $fila->id);

        $this->consola($token)->getJson("/api/v1/consola/errores/{$fila->id}")
            ->assertOk()
            ->assertJsonPath('route', '/m/del/del-02');

        $this->consola($token)->postJson("/api/v1/consola/errores/{$fila->id}/estado", [
            'status' => 'RESOLVED',
            'note' => 'Corregido en el último despliegue',
        ])->assertOk()->assertJsonPath('status', 'RESOLVED');

        $this->assertDatabaseHas('platform_audit_log', ['action' => 'ERROR_STATUS_CHANGED', 'entity_id' => $fila->id]);

        // Vaciar el parámetro vuelve a desactivar los correos.
        $this->consola($token)->putJson('/api/v1/consola/parametros/ops_error_alert_emails', [
            'value' => '',
            'reason' => 'Desactivar alertas por correo',
        ])->assertOk()->assertJsonPath('value', []);
    }
}
