<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Int\Services\CorreoAvisos;
use App\Modulos\Int\Services\Corridas;
use App\Modulos\Int\Services\Credenciales;
use App\Modulos\Int\Services\Salientes;
use App\Modulos\Int\Services\Webhooks;
use App\Modulos\Web\Services\Procesadores;
use App\Support\Access;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Mail\Transport\ArrayTransport;
use Tests\TestCase;

/** INT · Integraciones. Conectores (INT-01, INT-02), credenciales (INT-03), mensajes salientes y cola muerta (INT-06, INT-07). */
class IntTest extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';     // administración del sistema

    private const SIN_PERMISO = 'chuaman@donguando.pe'; // administración: sin los permisos de INT

    private array $tokens = [];

    private function como(string $email, string $host = self::DG): static
    {
        return $this->desde($host, $this->tokens[$host.$email] ??= $this->ingresar($host, $email));
    }

    /** Lee y escribe como Don Guando (RLS), para revisar filas de la empresa desde la prueba. */
    private function enDonGuando(callable $f): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    private function conector(callable $filtro): array
    {
        return collect($this->como(self::ADMIN)->getJson('/api/v1/int/conectores')->assertOk()->json('data'))->first($filtro);
    }

    public function test_lista_y_ficha_de_conectores_sin_secretos(): void
    {
        $r = $this->como(self::ADMIN)->getJson('/api/v1/int/conectores')->assertOk();
        $this->assertSame(29, $r->json('cifras.total'));   // los 28 de la demostración y el del SIRE de SUNAT
        $this->assertSame('SIRE de SUNAT', collect($r->json('data'))->firstWhere('provider', 'SUNAT_SIRE')['adapter_name'] ?? null);
        $this->assertGreaterThanOrEqual(1, $r->json('cifras.en_error'), 'La balanza en error de la demostración');
        $this->assertSame(count(array_filter($r->json('data'), fn ($c) => $c['provider'] === 'WHATSAPP_CLOUD' && $c['environment'] === 'PRODUCTION')), $r->json('cifras.whatsapp'));
        $this->assertGreaterThan(0, $r->json('cifras.whatsapp'));
        $wa = collect($r->json('data'))->firstWhere('provider', 'WHATSAPP_CLOUD');
        $this->assertSame(['Mensajería', 'WhatsApp Cloud API (oficial)', 'CRM'], [$wa['kind_name'], $wa['adapter_name'], $wa['owner_module']]);

        $f = $this->como(self::ADMIN)->getJson("/api/v1/int/conectores/{$wa['id']}")->assertOk();
        $this->assertTrue($f->json('config.coexistence'), 'La configuración no secreta se muestra');
        $this->assertStringNotContainsString('enc:', $f->getContent(), 'Ningún secreto cifrado sale de la API');
        // Ni el campo del secreto («secret_enc»). La palabra «secreta» sí sale: los pasos dicen «copia la clave secreta de la app».
        $this->assertStringNotContainsString('secret_enc', $f->getContent());
        $this->assertNotEmpty($f->json('pasos'), 'La ficha trae los pasos para dejarlo funcionando');

        // Otra empresa no ve los conectores de Don Guando (RLS): solo el suyo del SIRE.
        $otra = $this->como('hsalas@carnesselectas.pe', self::CS)->getJson('/api/v1/int/conectores')->assertOk();
        $this->assertSame(1, $otra->json('cifras.total'));
        $this->assertSame('SUNAT_SIRE', $otra->json('data.0.provider'));
        $this->assertNotContains($otra->json('data.0.id'), collect($r->json('data'))->pluck('id')->all());
    }

    public function test_probar_conexion_falso_real_y_paso_a_error_con_aviso(): void
    {
        // En producción, sin adaptador real instalado: lo dice y no lo cuenta como falla (RN-INT-01).
        $real = $this->conector(fn ($c) => $c['environment'] === 'PRODUCTION' && $c['status'] === 'ACTIVE' && $c['kind'] === 'EINVOICE');   // el OSE sigue sin adaptador
        $p = $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$real['id']}/probar")->assertOk();
        $this->assertNull($p->json('resultado.ok'));
        $this->assertStringContainsString('todavía no está instalado', $p->json('resultado.mensaje'));
        $this->assertSame(0, $p->json('conector.consecutive_failures'));

        // En prueba, el adaptador falso responde.
        $falso = $this->conector(fn ($c) => $c['environment'] === 'SANDBOX' && $c['status'] === 'ACTIVE');
        $p = $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$falso['id']}/probar")->assertOk();
        $this->assertTrue($p->json('resultado.ok'));
        $this->assertNotNull($p->json('conector.last_ok_at'));

        // Simular la caída solo en prueba; tras 3 fallos pasa a «En error» y avisa (RN-INT-19).
        $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$real['id']}/simular-caida", ['down' => true])->assertStatus(422)->assertJsonPath('code', 'RN-INT-01');
        $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$falso['id']}/simular-caida", ['down' => true])->assertOk();
        foreach ([1, 2] as $n) {
            $this->assertSame('ACTIVE', $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$falso['id']}/probar")->json('conector.status'), "Fallo {$n}: sigue activo");
        }
        $e = $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$falso['id']}/probar")->assertOk();
        $this->assertSame(['ERROR', 3, false], [$e->json('conector.status'), $e->json('conector.consecutive_failures'), $e->json('resultado.ok')]);
        $this->assertCount(3, $e->json('conector.errores'));
        $this->enDonGuando(fn () => $this->assertDatabaseHas('notifications', ['role' => 'ADMIN_SISTEMA', 'module' => 'INT', 'severity' => 'CRITICAL', 'title' => "{$falso['name']} en error"]));

        // Vuelve a responder: pasa a Activo y avisa que volvió.
        $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$falso['id']}/simular-caida", ['down' => false])->assertOk();
        $ok = $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$falso['id']}/probar")->assertOk();
        $this->assertSame(['ACTIVE', 0], [$ok->json('conector.status'), $ok->json('conector.consecutive_failures')]);
        $this->enDonGuando(fn () => $this->assertDatabaseHas('notifications', ['module' => 'INT', 'title' => "{$falso['name']} volvió a conectar"]));

        // Sin el permiso de conectores no se prueba.
        $this->como(self::SIN_PERMISO)->postJson("/api/v1/int/conectores/{$falso['id']}/probar")->assertForbidden();
    }

    public function test_activar_y_desactivar_con_motivo_y_modulo_dueno_apagado(): void
    {
        $c = $this->conector(fn ($x) => $x['environment'] === 'SANDBOX' && $x['status'] === 'ACTIVE');
        $ruta = "/api/v1/int/conectores/{$c['id']}";
        $this->como(self::ADMIN)->postJson("{$ruta}/estado", ['active' => false, 'reason' => 'corto'])->assertStatus(422)->assertJsonValidationErrors('reason');
        $d = $this->como(self::ADMIN)->postJson("{$ruta}/estado", ['active' => false, 'reason' => 'Se cambia de proveedor de prueba'])->assertOk();
        $this->assertSame(['DISABLED', 'Se cambia de proveedor de prueba'], [$d->json('status'), $d->json('status_reason')]);
        $this->como(self::ADMIN)->postJson("{$ruta}/probar")->assertStatus(422)->assertJsonPath('code', 'RN-INT-14');
        $this->como(self::ADMIN)->postJson("{$ruta}/estado", ['active' => true, 'reason' => 'Vuelve el proveedor de prueba'])->assertOk()->assertJsonPath('status', 'ACTIVE');

        // Telefonía viene apagada en Don Guando: su conector no se activa hasta encender el módulo (RN-INT-14).
        $tel = $this->conector(fn ($x) => $x['kind'] === 'TELEPHONY');
        $this->assertFalse($tel['module_on']);
        $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$tel['id']}/estado", ['active' => true, 'reason' => 'Probar la central telefónica'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-14');
        $this->enDonGuando(fn () => $this->assertDatabaseHas('domain_events', ['event_name' => 'connector.disabled', 'aggregate_id' => $c['id']]));
    }

    public function test_credenciales_cifradas_rotar_y_revocar_sin_mostrar_el_secreto(): void
    {
        $c = $this->conector(fn ($x) => $x['environment'] === 'SANDBOX' && $x['status'] === 'ACTIVE');
        $secreto = 'sk_test_SuperSecreto_7781';

        // Cargar: se cifra con la clave de la aplicación y solo vuelven los últimos 4 (RN-INT-02).
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $c['id'], 'name' => 'webhook_secret', 'secret' => $secreto,
            'expires_at' => now()->addDays(3)->toDateString()])->assertCreated();
        $this->assertSame(['••••7781', 1, 'ACTIVE'], [$r->json('value'), $r->json('version'), $r->json('status')]);
        $this->assertStringNotContainsString('SuperSecreto', $r->getContent());
        $this->enDonGuando(function () use ($r, $secreto, $c) {
            $enc = DB::table('integration_credentials')->where('id', $r->json('id'))->value('secret_enc');
            $this->assertStringStartsWith('enc:v2:', $enc);
            $this->assertSame($secreto, Crypt::decryptString(substr($enc, 7)));
            $this->assertSame($secreto, Credenciales::secreto($c['id'], 'webhook_secret'), 'Los adaptadores reales lo leen en claro');
            $this->assertStringNotContainsString('SuperSecreto', (string) DB::table('domain_events')->where('event_name', 'credential.loaded')->value('payload'), 'Ni la bitácora lo guarda');
        });

        // Por vencer (RN-INT-20) y la lista nunca trae el secreto.
        $l = $this->como(self::ADMIN)->getJson("/api/v1/int/credenciales?connector={$c['id']}")->assertOk();
        $this->assertContains($r->json('id'), array_column($l->json('por_vencer'), 'id'));
        $this->assertStringNotContainsString('enc:', $l->getContent());

        // Una sola vigente por nombre (RN-INT-03): cargar de nuevo pide rotar.
        $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $c['id'], 'name' => 'webhook_secret', 'secret' => 'otro_secreto_99'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-03');
        $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $c['id'], 'name' => 'Con Espacios', 'secret' => 'otro_secreto_99'])
            ->assertStatus(422)->assertJsonValidationErrors('name');

        // Rotar: versión 2 vigente, la 1 revocada por rotación.
        $n = $this->como(self::ADMIN)->postJson("/api/v1/int/credenciales/{$r->json('id')}/rotar", ['secret' => 'sk_test_Nuevo_0042'])->assertOk();
        $this->assertSame(['••••0042', 2], [$n->json('value'), $n->json('version')]);
        $this->enDonGuando(function () use ($r, $n) {
            $this->assertSame(['REVOKED', 'Rotación'], array_values((array) DB::table('integration_credentials')->where('id', $r->json('id'))->first(['status', 'revoked_reason'])));
            $this->assertSame($r->json('id'), DB::table('integration_credentials')->where('id', $n->json('id'))->value('rotated_from'));
        });
        $this->como(self::ADMIN)->postJson("/api/v1/int/credenciales/{$r->json('id')}/rotar", ['secret' => 'sk_test_Otra_1111'])->assertStatus(422)->assertJsonPath('code', 'RN-INT-03');

        // Revocar pide motivo; sin el permiso no se carga ni se revoca.
        $this->como(self::ADMIN)->postJson("/api/v1/int/credenciales/{$n->json('id')}/revocar", ['reason' => 'corto'])->assertStatus(422);
        $this->como(self::SIN_PERMISO)->postJson("/api/v1/int/credenciales/{$n->json('id')}/revocar", ['reason' => 'Se filtró el secreto'])->assertForbidden();
        $this->como(self::ADMIN)->postJson("/api/v1/int/credenciales/{$n->json('id')}/revocar", ['reason' => 'Se filtró el secreto en un chat'])->assertOk()
            ->assertJsonPath('status', 'REVOKED')->assertJsonPath('revoked_reason', 'Se filtró el secreto en un chat');
        $this->como(self::SIN_PERMISO)->postJson('/api/v1/int/credenciales', ['connector_id' => $c['id'], 'name' => 'api_key', 'secret' => 'otro_secreto_99'])->assertForbidden();
    }

    public function test_encolar_en_la_transaccion_despachar_con_espera_exponencial_y_cola_muerta(): void
    {
        $falso = $this->conector(fn ($c) => $c['environment'] === 'SANDBOX' && $c['kind'] === 'MESSAGING' && $c['status'] === 'ACTIVE');
        $tel = $this->conector(fn ($c) => $c['kind'] === 'TELEPHONY');

        $this->enDonGuando(function () use ($falso, $tel) {
            // RN-INT-08: si la transacción del cambio de negocio se revierte, el mensaje no existe.
            try {
                DB::transaction(function () use ($falso) {
                    Salientes::encolar($falso['id'], 'CRM', 'MESSAGE', 'order.confirmed', ['to' => '+51999000111'], 'P-REVERTIDO');
                    throw new \RuntimeException('falla el pedido');
                });
            } catch (\RuntimeException) {
            }
            $this->assertFalse(DB::table('outbox_messages')->where('ref', 'P-REVERTIDO')->exists());
            // RN-INT-14: con el módulo apagado (Telefonía) no se crea.
            $this->assertNull(Salientes::encolar($tel['id'], 'TEL', 'MESSAGE', 'call.missed', []));

            // Enviado por el adaptador falso, con su clave de idempotencia (RN-INT-11).
            $id = Salientes::encolar($falso['id'], 'CRM', 'MESSAGE', 'order.confirmed', ['to' => '+51999000111'], 'P-000900', 'ob-prueba-900');
            $m = Salientes::despachar($id);
            $this->assertSame(['SENT', 1], [$m->status, (int) $m->attempts]);
            $this->assertStringStartsWith('FAKE-', $m->provider_ref);
            $this->assertMatchesRegularExpression('/^OB-\d{6}$/', $m->number);
            $this->assertGreaterThan(167, (int) substr($m->number, 3), 'Sigue al último de la demostración (OB-000167)');
            $this->assertSame('SENT', Salientes::despachar($id)->status, 'Un enviado no se vuelve a enviar');
            try {
                Salientes::encolar($falso['id'], 'CRM', 'MESSAGE', 'order.confirmed', [], null, 'ob-prueba-900');
                $this->fail('La clave repetida debía rechazarse');
            } catch (RuleError $e) {
                $this->assertSame('RN-INT-11', $e->rule);
            }

            // RN-INT-09: espera 30 s × 2^(n−1) con tope de 1 hora.
            $this->assertSame([30, 60, 120, 3600], [Salientes::espera(1), Salientes::espera(2), Salientes::espera(3), Salientes::espera(8)]);
            DB::table('integration_connectors')->where('id', $falso['id'])->update(['simulate_down' => true]);
            $id2 = Salientes::encolar($falso['id'], 'CRM', 'MESSAGE', 'order.confirmed', ['to' => '+51999000222'], 'P-000901');
            $m = Salientes::despachar($id2);
            $this->assertSame(['RETRYING', 1], [$m->status, (int) $m->attempts]);
            $this->assertEqualsWithDelta(now()->addSeconds(30)->timestamp, Carbon::parse($m->next_attempt_at)->timestamp, 2);
            foreach (range(2, 8) as $n) {
                $m = Salientes::despachar($id2);
            }
            $this->assertSame(['DEAD', 8], [$m->status, (int) $m->attempts]);
            $this->assertCount(8, json_decode($m->tries, true));
            $this->assertDatabaseHas('notifications', ['module' => 'INT', 'severity' => 'CRITICAL', 'title' => "Mensaje {$m->number} en la cola muerta"]);
            $this->assertDatabaseHas('domain_events', ['event_name' => 'outbox.dead', 'aggregate_id' => $id2]);
            $this->assertSame('ERROR', DB::table('integration_connectors')->where('id', $falso['id'])->value('status'), 'Las caídas del proveedor cuentan para el conector');
        });
    }

    public function test_cola_muerta_se_reintenta_o_cancela_a_mano_con_motivo(): void
    {
        $l = $this->como(self::ADMIN)->getJson('/api/v1/int/salientes?muertos=1')->assertOk();
        $muertos = $l->json('cifras.muertos');
        $this->assertGreaterThanOrEqual(2, $muertos, 'La demostración trae mensajes en la cola muerta');
        $this->assertSame(8, $l->json('max_intentos'));
        $this->assertNotNull($l->json('cifras.exito'));
        $vivos = array_values(array_filter($l->json('data'), fn ($m) => $m['status'] === 'DEAD'));
        [$a, $b] = $vivos;

        $this->como(self::SIN_PERMISO)->postJson("/api/v1/int/salientes/{$a['id']}/reintentar", ['reason' => 'Ya se corrigió la plantilla'])->assertForbidden();
        $this->como(self::ADMIN)->postJson("/api/v1/int/salientes/{$a['id']}/reintentar", ['reason' => 'corto'])->assertStatus(422);

        // Reintento a mano: si su conector es real y sin adaptador instalado, vuelve a fallar y sigue en la cola muerta.
        $r = $this->como(self::ADMIN)->postJson("/api/v1/int/salientes/{$a['id']}/reintentar", ['reason' => 'Ya se corrigió la plantilla en Meta'])->assertOk();
        $this->assertContains($r->json('status'), ['DEAD', 'SENT']);
        $this->assertSame(['RETRY', 'Ya se corrigió la plantilla en Meta'], [$r->json('manual.0.action'), $r->json('manual.0.reason')]);

        // Cancelar con motivo; uno cancelado ya no se toca.
        $c = $this->como(self::ADMIN)->postJson("/api/v1/int/salientes/{$b['id']}/cancelar", ['reason' => 'El comprobante se anuló con nota de crédito'])->assertOk();
        $this->assertSame(['CANCELLED', 'El comprobante se anuló con nota de crédito'], [$c->json('status'), $c->json('cancel_reason')]);
        $this->como(self::ADMIN)->postJson("/api/v1/int/salientes/{$b['id']}/cancelar", ['reason' => 'Otra vez cancelado'])->assertStatus(422)->assertJsonPath('code', 'RN-INT-10');

        // La cola muerta muestra también los atendidos a mano.
        $l2 = $this->como(self::ADMIN)->getJson('/api/v1/int/salientes?muertos=1&per_page=100')->assertOk();
        $this->assertSame($muertos - 1 - ($r->json('status') === 'SENT' ? 1 : 0), $l2->json('cifras.muertos'));
        $this->assertContains($b['id'], array_column($l2->json('data'), 'id'));
        $this->enDonGuando(fn () => $this->assertDatabaseHas('domain_events', ['event_name' => 'outbox.cancelled', 'aggregate_id' => $b['id']]));

        // Filtros, detalle y eventos de dominio.
        $estados = array_unique(array_column($this->como(self::ADMIN)->getJson('/api/v1/int/salientes?status=RETRYING')->assertOk()->json('data'), 'status'));
        $this->assertContains(array_values($estados), [[], ['RETRYING']]);
        $v = $this->como(self::ADMIN)->getJson("/api/v1/int/salientes/{$a['id']}")->assertOk();
        $this->assertNotEmpty($v->json('kind_name'));
        $this->assertIsArray($v->json('tries'));
        $this->assertContains('outbox.cancelled', $this->como(self::ADMIN)->getJson('/api/v1/int/salientes/eventos')->assertOk()->json('eventos'));
    }

    private function endpoint(string $nombre): array
    {
        return collect($this->como(self::ADMIN)->getJson('/api/v1/int/webhooks')->assertOk()->json('data'))->firstWhere('name', $nombre);
    }

    /** Envía al receptor público, sin sesión, firmado (o no) con el secreto. */
    private function enviarWebhook(string $url, array $cuerpo, ?string $secreto, string $cabecera = 'x-signature')
    {
        $crudo = json_encode($cuerpo);
        $cab = ['Content-Type' => 'application/json', 'Accept' => 'application/json'];
        if ($secreto) {
            $cab[$cabecera] = 'sha256='.hash_hmac('sha256', $crudo, $secreto);
        }
        $this->app['auth']->forgetGuards();
        TenantContext::set(null);

        return $this->call('POST', parse_url($url, PHP_URL_PATH), [], [], [], $this->transformHeadersToServerVars($cab), $crudo);
    }

    protected function tearDown(): void
    {
        Webhooks::$procesadores = [];
        Corridas::$procesos = [];
        Procesadores::instalar();
        parent::tearDown();
    }

    /** INT por sí solo: sin lo que instala WEB (sus procesadores se prueban en WebTest). */
    private function sinProcesadoresDeWeb(): void
    {
        Webhooks::$procesadores = [];
        Corridas::$procesos = [];
    }

    public function test_webhook_firmado_una_sola_vez_rechazado_e_ignorado(): void
    {
        $this->sinProcesadoresDeWeb();
        $ep = $this->endpoint('Mercado Pago · prueba');
        $this->assertFalse($ep['con_secreto'], 'Los de la demostración traen un secreto de ejemplo que no sirve');
        $this->assertStringEndsWith('/api/hooks/'.basename($ep['url']), $ep['url']);
        $secreto = 'whsec_prueba_8821';

        // Sin secreto cargado: rechazado aunque venga firmado.
        $this->enviarWebhook($ep['url'], ['id' => 'mp-1', 'type' => 'payment'], $secreto)->assertStatus(401)->assertExactJson(['status' => 'REJECTED']);

        // Cargar el secreto: cifrado y nunca vuelve; sin el permiso no se carga.
        $this->como(self::SIN_PERMISO)->postJson("/api/v1/int/webhooks/{$ep['id']}/secreto", ['secret' => $secreto])->assertForbidden();
        $r = $this->como(self::ADMIN)->postJson("/api/v1/int/webhooks/{$ep['id']}/secreto", ['secret' => $secreto])->assertOk();
        $this->assertTrue($r->json('con_secreto'));
        $this->assertStringNotContainsString($secreto, $r->getContent());

        // Firma inválida: 401, guardado como rechazado, con aviso de seguridad (uno por hora).
        $this->enviarWebhook($ep['url'], ['id' => 'mp-2'], 'otro_secreto_x')->assertStatus(401);
        $this->enviarWebhook($ep['url'], ['id' => 'mp-3'], null)->assertStatus(401);
        $this->enDonGuando(fn () => $this->assertSame(1, DB::table('notifications')->where('title', 'Webhook rechazado por firma inválida')->where('at', '>=', now()->subMinute())->count()));

        // Firmado: se recibe, se guarda crudo y, sin procesador instalado, queda recibido (no es una falla).
        $cuerpo = ['id' => 'mp-100', 'type' => 'payment', 'data' => ['status' => 'approved', 'transaction_amount' => 96.5]];
        $this->enviarWebhook($ep['url'], $cuerpo, $secreto)->assertOk()->assertJson(['status' => 'RECEIVED']);
        // Repetido (RN-INT-05): 200 y suma al contador, sin otro registro. Con otra cabecera de firma también vale.
        $this->enviarWebhook($ep['url'], $cuerpo, $secreto, 'X-Hub-Signature-256')->assertOk()->assertJson(['duplicate' => true]);

        $l = $this->como(self::ADMIN)->getJson("/api/v1/int/webhooks/eventos?endpoint={$ep['id']}")->assertOk();
        $e = collect($l->json('data'))->firstWhere('event_key', 'mp-100');
        $this->assertSame(['RECEIVED', 1], [$e['status'], $e['duplicates']]);
        $this->assertCount(4, $l->json('data'), 'El repetido no crea otro registro');
        $this->assertSame(3, collect($l->json('data'))->where('status', 'REJECTED')->count());
        $v = $this->como(self::ADMIN)->getJson("/api/v1/int/webhooks/eventos/{$e['id']}")->assertOk();
        $this->assertSame(json_encode($cuerpo), $v->json('body'), 'El crudo se guarda tal cual');
        $this->assertArrayHasKey('x-signature', $v->json('headers'));
        $this->assertStringContainsString('procesará cuando el módulo', $v->json('result'));
        $this->assertSame(1, $this->endpoint('Mercado Pago · prueba')['received_count']);

        // Otra empresa no ve la bitácora de Don Guando.
        $this->assertSame(0, $this->como('hsalas@carnesselectas.pe', self::CS)->getJson('/api/v1/int/webhooks/eventos')->assertOk()->json('total'));

        // Token desconocido: 404 sin decir nada más.
        $this->enviarWebhook(url('/api/hooks/'.str_repeat('Z', 32)), ['id' => 'x'], $secreto)->assertNotFound()->assertExactJson(['status' => 'NOT_FOUND']);

        // Telefonía apagada (RN-INT-14): se guarda como ignorado y responde 200.
        $tel = $this->endpoint('Telefonía · llamadas y grabaciones');
        $this->como(self::ADMIN)->postJson("/api/v1/int/webhooks/{$tel['id']}/secreto", ['secret' => $secreto])->assertOk();
        $this->enviarWebhook($tel['url'], ['id' => 'call-1'], $secreto)->assertOk()->assertJson(['status' => 'IGNORED']);
    }

    public function test_regenerar_token_con_gracia_de_24_horas_y_reprocesar_fallidos(): void
    {
        $ep = $this->endpoint('Mercado Pago · prueba');
        $secreto = 'whsec_prueba_8821';
        $this->como(self::ADMIN)->postJson("/api/v1/int/webhooks/{$ep['id']}/secreto", ['secret' => $secreto])->assertOk();

        $this->como(self::SIN_PERMISO)->postJson("/api/v1/int/webhooks/{$ep['id']}/regenerar")->assertForbidden();
        $n = $this->como(self::ADMIN)->postJson("/api/v1/int/webhooks/{$ep['id']}/regenerar")->assertOk();
        $this->assertNotSame($ep['url'], $n->json('url'));
        $this->assertNotNull($n->json('anterior_vale_hasta'));
        // La URL anterior sigue valiendo 24 horas; después, no.
        $this->enviarWebhook($ep['url'], ['id' => 'mp-200'], $secreto)->assertOk();
        $this->enviarWebhook($n->json('url'), ['id' => 'mp-201'], $secreto)->assertOk();
        $this->travel(25)->hours();
        $this->enviarWebhook($ep['url'], ['id' => 'mp-202'], $secreto)->assertNotFound();
        $this->travelBack();

        // Con un procesador que falla: 5 intentos y queda fallido (RN-INT-07); se reprocesa a mano con el permiso.
        $falla = true;
        Webhooks::$procesadores['MERCADOPAGO'] = function (array $b) use (&$falla) {
            if ($falla) {
                throw new \RuntimeException("No existe el pedido {$b['ref']}.");
            }

            return "Cobro aplicado a {$b['ref']}";
        };
        try {
            $this->enviarWebhook($n->json('url'), ['id' => 'mp-300', 'ref' => 'P-099871'], $secreto)->assertOk()->assertJson(['status' => 'FAILED']);
            $l = $this->como(self::ADMIN)->getJson('/api/v1/int/webhooks/eventos?status=FAILED')->assertOk();
            $f = collect($l->json('data'))->firstWhere('event_key', 'mp-300');
            $this->assertSame([5, 'No existe el pedido P-099871.'], [$f['attempts'], $f['last_error']]);
            $this->assertGreaterThanOrEqual(2, $l->json('cifras.fallidos'), 'Con el de la demostración');
            $this->assertStringNotContainsString('RN-INT', $l->getContent(), 'Sin códigos de reglas en pantalla');

            $this->como(self::SIN_PERMISO)->postJson("/api/v1/int/webhooks/eventos/{$f['id']}/reprocesar")->assertForbidden();
            $falla = false;
            $r = $this->como(self::ADMIN)->postJson("/api/v1/int/webhooks/eventos/{$f['id']}/reprocesar")->assertOk();
            $this->assertSame(['PROCESSED', 6, 'Cobro aplicado a P-099871'], [$r->json('status'), $r->json('attempts'), $r->json('result')]);
            $this->como(self::ADMIN)->postJson("/api/v1/int/webhooks/eventos/{$f['id']}/reprocesar")->assertStatus(422)->assertJsonPath('code', 'RN-INT-07');
            $this->enDonGuando(fn () => $this->assertDatabaseHas('domain_events', ['event_name' => 'webhook.reprocessed', 'aggregate_id' => $f['id']]));
        } finally {
            Webhooks::$procesadores = [];
        }
    }

    public function test_corridas_programadas_reales_de_prueba_y_no_instaladas(): void
    {
        $this->sinProcesadoresDeWeb();
        $l = $this->como(self::ADMIN)->getJson('/api/v1/int/corridas')->assertOk();
        $this->assertGreaterThanOrEqual(80, $l->json('total'), 'Las de la demostración');
        $this->assertSame('Tipo de cambio SUNAT', collect($l->json('data'))->firstWhere('job', 'FX_DAILY')['job_name'] ?? 'Tipo de cambio SUNAT');
        $this->assertSame(['FAILED'], array_values(array_unique(array_column($this->como(self::ADMIN)->getJson('/api/v1/int/corridas?status=FAILED')->json('data'), 'status'))));
        $ej = collect($l->json('ejecutables'));

        // Tipo de cambio: el proceso existe (MAE) y corre; sin conexión con SUNAT falla, pero no culpa al conector.
        $fx = $ej->firstWhere('job', 'FX_DAILY');
        $this->assertNull($fx['motivo']);
        foreach ([1, 2, 3] as $n) {
            $r = $this->como(self::ADMIN)->postJson('/api/v1/int/corridas', ['job' => 'FX_DAILY', 'connector_id' => $fx['connector_id']])->assertCreated();
        }
        $this->assertSame(['FAILED', 'Luis Ccahuana Rojas'], [$r->json('status'), $r->json('triggered_by')]);
        $this->assertStringContainsString('SUNAT', $r->json('detail'));
        $this->enDonGuando(function () use ($fx) {
            $this->assertSame('ACTIVE', DB::table('integration_connectors')->where('id', $fx['connector_id'])->value('status'));
            // RN-MAE-14: a la tercera falla del día se pide cargarlo a mano, una sola vez.
            $this->assertSame(1, DB::table('notifications')->where('title', 'Carga el tipo de cambio a mano')->where('at', '>=', now()->subMinute())->count());
        });

        // Catálogo a WooCommerce: en producción no está instalado (lo dice), en el de prueba corre con el falso.
        $prod = $ej->first(fn ($x) => $x['job'] === 'WOO_CATALOG_SYNC' && ! $x['prueba']);
        $this->assertSame('NO_INSTALADO', $prod['motivo']);
        $this->como(self::ADMIN)->postJson('/api/v1/int/corridas', ['job' => 'WOO_CATALOG_SYNC', 'connector_id' => $prod['connector_id']])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-01');
        $sbx = $ej->first(fn ($x) => $x['job'] === 'WOO_CATALOG_SYNC' && $x['prueba']);
        $this->como(self::ADMIN)->postJson('/api/v1/int/corridas', ['job' => 'WOO_CATALOG_SYNC', 'connector_id' => $sbx['connector_id']])->assertCreated()->assertJsonPath('status', 'COMPLETED');
        // Un conector que no es del tipo del proceso, o sin el permiso: no.
        $this->como(self::ADMIN)->postJson('/api/v1/int/corridas', ['job' => 'FX_DAILY', 'connector_id' => $sbx['connector_id']])->assertStatus(422);
        $this->como(self::SIN_PERMISO)->postJson('/api/v1/int/corridas', ['job' => 'WOO_CATALOG_SYNC', 'connector_id' => $sbx['connector_id']])->assertForbidden();
    }

    public function test_salud_de_integraciones_y_simulador_solo_en_prueba(): void
    {
        $s = $this->como(self::ADMIN)->getJson('/api/v1/int/salud')->assertOk();
        $this->assertCount(10, $s->json('latencia.dias'));
        $this->assertCount(10, $s->json('salientes.dias'));
        $this->assertSame(2, $s->json('indicadores.muertos'));
        $this->assertGreaterThanOrEqual(1, $s->json('indicadores.en_error'));
        $this->assertNotNull($s->json('indicadores.exito'));
        $this->assertContains('Balanza de producción · Local 2', array_column($s->json('problemas'), 'name'));
        $this->assertGreaterThan(0, array_sum(array_column($s->json('salientes.dias'), 'enviados')), 'Cada gráfico termina en su última actividad');
        $this->assertNotEmpty(array_filter(array_column($s->json('latencia.dias'), 'p95')), 'La línea tiene puntos');
        // Otro período: un mes completo, día por día.
        $this->assertContains('2026-10', $s->json('meses'));
        $m = $this->como(self::ADMIN)->getJson('/api/v1/int/salud?mes=2026-09')->assertOk();
        $this->assertSame(['2026-09-01', '2026-09-30', 30], [$m->json('latencia.desde'), $m->json('latencia.hasta'), count($m->json('salientes.dias'))]);
        $this->como(self::ADMIN)->getJson('/api/v1/int/salud?mes=octubre')->assertStatus(422);

        // Simulador: el endpoint de prueba recibe el pago firmado; tres envíos iguales se procesan una vez (CA-INT-01).
        $this->assertTrue(collect($this->como(self::ADMIN)->getJson('/api/v1/int/simulador')->assertOk()->json('ejemplos'))->firstWhere('code', 'MP')['disponible']);
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/simulador', ['ejemplo' => 'MP', 'veces' => 3])->assertOk();
        $this->assertSame([[200, false], [200, true], [200, true]], array_map(fn ($x) => [$x['http'], $x['duplicate']], $r->json('respuestas')));
        $this->assertSame(2, $r->json('evento.duplicates'));
        $this->assertSame('Mercado Pago · prueba', $r->json('endpoint'));
        // Con firma inválida: 401 y rechazado.
        $this->como(self::ADMIN)->postJson('/api/v1/int/simulador', ['ejemplo' => 'WA', 'veces' => 1, 'firma_invalida' => true])->assertOk()
            ->assertJsonPath('respuestas.0.http', 401)->assertJsonPath('respuestas.0.status', 'REJECTED');
        // La sesión sigue siendo de quien simula (la bitácora lo registra con su usuario).
        $this->enDonGuando(fn () => $this->assertNotNull(DB::table('domain_events')->where('event_name', 'integration.simulated')->orderByDesc('id')->value('user_id')));
        $this->como(self::SIN_PERMISO)->postJson('/api/v1/int/simulador', ['ejemplo' => 'MP', 'veces' => 1])->assertForbidden();
    }

    public function test_centro_de_notificaciones_y_preferencias_respetadas(): void
    {
        $l = $this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones')->assertOk();
        $sinLeer = $l->json('cifras.sin_leer');
        $this->assertTrue($l->json('ve_todas'));
        $this->assertStringNotContainsString('(RN-', $this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones?per_page=100')->getContent(), 'Sin códigos de reglas en pantalla');
        $this->assertGreaterThan(0, $l->json('total'));
        $n = collect($l->json('data'))->first(fn ($x) => $x['severity'] !== 'CRITICAL' && $x['type']);

        // Leída y no leída.
        $this->como(self::ADMIN)->postJson("/api/v1/int/notificaciones/{$n['id']}/leida", ['leida' => ! $n['read']])->assertNoContent();
        $this->assertSame(! $n['read'], collect($this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones?per_page=100')->json('data'))->firstWhere('id', $n['id'])['read']);

        // Todas (por destinatario) solo para quien puede; las de otra persona no se marcan.
        $todas = $this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones?scope=all&per_page=100')->assertOk();
        $this->assertNotNull($todas->json('data.0.destino'));
        $ajena = collect($todas->json('data'))->firstWhere('mia', false);
        $this->como(self::ADMIN)->postJson("/api/v1/int/notificaciones/{$ajena['id']}/leida", ['leida' => true])->assertNotFound();
        $this->como(self::SIN_PERMISO)->getJson('/api/v1/int/notificaciones?scope=all')->assertStatus(422)->assertJsonPath('code', 'RN-INT-15');

        // RN-INT-15: apagar «en la app» un tipo lo oculta aquí y en la campana; los críticos siguen llegando.
        $yo = $this->como(self::ADMIN)->getJson('/api/v1/int/preferencias')->assertOk();
        $uid = $yo->json('usuario.id');
        $this->assertTrue(collect($yo->json('data'))->firstWhere('type', 'CRITICAL')['fijo']);
        $this->como(self::ADMIN)->putJson('/api/v1/int/preferencias', ['user' => $uid, 'type' => 'CRITICAL', 'in_app' => false])->assertStatus(422)->assertJsonPath('code', 'RN-INT-15');
        $this->como(self::ADMIN)->putJson('/api/v1/int/preferencias', ['user' => $uid, 'type' => $n['type'], 'in_app' => false, 'email' => true])->assertOk();
        $ids = array_column($this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones?per_page=100')->json('data'), 'id');
        $this->assertNotContains($n['id'], $ids);
        $this->assertNotContains($n['id'], array_column($this->como(self::ADMIN)->getJson('/api/v1/me/notifications?per_page=100')->json('data'), 'id'), 'La campana también');
        $criticas = collect($this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones?severidad=CRITICAL&per_page=100')->json('data'));
        $this->assertGreaterThan(0, $criticas->count());
        $this->como(self::ADMIN)->putJson('/api/v1/int/preferencias', ['user' => $uid, 'type' => $n['type'], 'in_app' => true])->assertOk();
        $this->assertContains($n['id'], array_column($this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones?per_page=100')->json('data'), 'id'));

        // Marcar todas: quedan cero sin leer.
        $this->como(self::ADMIN)->postJson('/api/v1/int/notificaciones/leer-todas')->assertOk();
        $this->assertSame(0, $this->como(self::ADMIN)->getJson('/api/v1/int/notificaciones')->json('cifras.sin_leer'));
        $this->assertGreaterThanOrEqual(0, $sinLeer);

        // Las preferencias de otra persona: solo gerencia o administración del sistema.
        $otro = $this->como(self::SIN_PERMISO)->getJson('/api/v1/int/preferencias')->assertOk()->json('usuario.id');
        $this->como(self::SIN_PERMISO)->getJson("/api/v1/int/preferencias?user={$uid}")->assertStatus(422);
        $this->como(self::ADMIN)->getJson("/api/v1/int/preferencias?user={$otro}")->assertOk()->assertJsonPath('usuario.id', $otro);
    }

    public function test_archivos_adjuntos_tipos_enlace_firmado_y_eliminar_con_motivo(): void
    {
        Storage::fake('local');
        $gerente = 'rquispe@donguando.pe';
        $l = $this->como($gerente)->getJson('/api/v1/int/archivos')->assertOk();
        $this->assertGreaterThanOrEqual(25, $l->json('total'), 'Los de la demostración');
        $this->assertContains('PDF', $l->json('permitidos'));
        $pedido = $this->como($gerente)->getJson('/api/v1/int/archivos/registros?entity=sales_orders')->assertOk()->json('0');

        // RN-INT-16: tipo no permitido, contenido que no corresponde y demasiado grande.
        $this->como($gerente)->post('/api/v1/int/archivos', ['file' => UploadedFile::fake()->create('virus.exe', 10), 'classification' => 'INTERNAL'], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-16');
        $this->como($gerente)->post('/api/v1/int/archivos', ['file' => UploadedFile::fake()->createWithContent('falso.pdf', 'esto no es un pdf'), 'classification' => 'INTERNAL'], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-16');
        $this->como($gerente)->post('/api/v1/int/archivos', ['file' => UploadedFile::fake()->create('grande.pdf', 21 * 1024, 'application/pdf'), 'classification' => 'INTERNAL'], ['Accept' => 'application/json'])
            ->assertStatus(422);
        // Quien solo consulta (auditoría) no sube.
        $this->como('aexterno@donguando.pe')->post('/api/v1/int/archivos', ['file' => UploadedFile::fake()->image('foto.png'), 'classification' => 'INTERNAL'], ['Accept' => 'application/json'])->assertForbidden();

        // Subir una foto de entrega a un pedido: huella SHA-256 y guardado con nombre propio.
        $foto = UploadedFile::fake()->image('entrega P-1.png', 40, 40);
        $r = $this->como($gerente)->post('/api/v1/int/archivos', ['file' => $foto, 'entity' => 'sales_orders', 'entity_id' => $pedido['id'], 'classification' => 'CONFIDENTIAL'], ['Accept' => 'application/json'])
            ->assertCreated();
        $this->assertSame(['PNG', 'CONFIDENTIAL', 'Pedido '.$pedido['label']], [$r->json('ext'), $r->json('classification'), $r->json('registro')]);
        $this->assertSame(64, strlen($r->json('sha256')));
        $id = $r->json('id');
        // El mismo archivo otra vez en el mismo registro: no se guarda otra copia.
        $this->como($gerente)->post('/api/v1/int/archivos', ['file' => $foto, 'entity' => 'sales_orders', 'entity_id' => $pedido['id'], 'classification' => 'INTERNAL'], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonPath('message', 'Este archivo ya está adjunto a este registro.');

        // RN-INT-17: enlace firmado y temporal; el confidencial pide permiso (y el intento queda en la bitácora).
        $this->como('aexterno@donguando.pe')->postJson("/api/v1/int/archivos/{$id}/enlace")->assertStatus(422)->assertJsonPath('code', 'RN-INT-17');
        $e = $this->como($gerente)->postJson("/api/v1/int/archivos/{$id}/enlace")->assertOk();
        $this->assertSame(10, $e->json('minutos'));
        $ruta = parse_url($e->json('url'), PHP_URL_PATH).'?'.parse_url($e->json('url'), PHP_URL_QUERY);
        $this->app['auth']->forgetGuards();
        TenantContext::set(null);
        $this->call('GET', $ruta)->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->call('GET', str_replace('signature=', 'signature=x', $ruta))->assertForbidden();
        $this->travel(11)->minutes();
        $this->call('GET', $ruta)->assertForbidden();
        $this->travelBack();
        $this->enDonGuando(function () use ($id) {
            $this->assertDatabaseHas('domain_events', ['event_name' => 'file.download_denied', 'aggregate_id' => $id]);
            $this->assertDatabaseHas('domain_events', ['event_name' => 'file.downloaded', 'aggregate_id' => $id]);
        });
        // Los de la demostración no tienen contenido guardado: lo dice.
        $demo = collect($l->json('data'))->first(fn ($x) => $x['status'] === 'ACTIVE' && ! $x['sensible']);
        $this->como($gerente)->postJson("/api/v1/int/archivos/{$demo['id']}/enlace")->assertStatus(422)->assertJsonPath('code', 'RN-INT-17');

        // RN-INT-18: eliminar con permiso y motivo; queda marcado y ya no se descarga.
        $this->como(self::SIN_PERMISO)->postJson("/api/v1/int/archivos/{$id}/eliminar", ['reason' => 'Foto equivocada del pedido'])->assertForbidden();
        $this->como($gerente)->postJson("/api/v1/int/archivos/{$id}/eliminar", ['reason' => 'corto'])->assertStatus(422);
        $this->como($gerente)->postJson("/api/v1/int/archivos/{$id}/eliminar", ['reason' => 'Foto equivocada del pedido'])->assertOk()
            ->assertJsonPath('status', 'DELETED')->assertJsonPath('deleted_reason', 'Foto equivocada del pedido');
        $this->como($gerente)->postJson("/api/v1/int/archivos/{$id}/enlace")->assertStatus(422)->assertJsonPath('code', 'RN-INT-18');
        $this->assertSame(1, $this->como($gerente)->getJson("/api/v1/int/archivos?entity=sales_orders&entity_id={$pedido['id']}")->json('total'));
    }

    public function test_el_simulador_no_existe_en_produccion(): void
    {
        $this->assertSame([], $this->como(self::ADMIN)->getJson('/api/v1/me')->assertOk()->json('pantallas_ocultas'));
        $this->app['env'] = 'production';
        try {
            $this->como(self::ADMIN)->getJson('/api/v1/int/simulador')->assertNotFound();
            $this->como(self::ADMIN)->postJson('/api/v1/int/simulador', ['ejemplo' => 'MP', 'veces' => 1])->assertNotFound();
            $this->assertSame(['INT-13'], $this->como(self::ADMIN)->getJson('/api/v1/me')->assertOk()->json('pantallas_ocultas'), 'La web lo saca del menú');
        } finally {
            $this->app['env'] = 'testing';
        }
    }

    public function test_el_despacho_programado_envia_lo_que_toca(): void
    {
        $falso = $this->conector(fn ($c) => $c['environment'] === 'SANDBOX' && $c['kind'] === 'MESSAGING' && $c['status'] === 'ACTIVE');
        $id = $this->enDonGuando(fn () => Salientes::encolar($falso['id'], 'CRM', 'MESSAGE', 'order.confirmed', ['to' => '+51999000333'], 'P-000902'));
        $this->artisan('int:despachar')->assertSuccessful();
        $this->assertSame('SENT', $this->enDonGuando(fn () => DB::table('outbox_messages')->where('id', $id)->value('status')));
        // «Procesar ahora» desde la pantalla: solo con el permiso de la cola.
        $this->como(self::SIN_PERMISO)->postJson('/api/v1/int/salientes/procesar')->assertForbidden();
        $this->como(self::ADMIN)->postJson('/api/v1/int/salientes/procesar')->assertOk();
    }

    public function test_archivos_sin_permiso_no_muestra_confidenciales_tickets_ni_registros_de_otros_modulos(): void
    {
        // La persona sin permisos de INT: solo lee Integraciones y Pedidos (ni Maestros ni Personal) y no ve confidenciales.
        [$pedido, $trabajador] = $this->enDonGuando(function () {
            $uid = DB::table('users')->where('email', self::SIN_PERMISO)->value('id');
            $roles = DB::table('user_roles')->where('user_id', $uid)->pluck('role_id')->all();
            $this->assertNotEmpty($roles);
            $this->assertFalse(DB::table('roles')->whereIn('id', $roles)->whereIn('code', ['GERENTE', 'AUDITOR'])->exists());
            DB::table('role_module_access')->whereIn('role_id', $roles)->update(['actions' => '']);
            foreach ($roles as $r) {
                foreach (['INT', 'PED'] as $m) {
                    DB::table('role_module_access')->updateOrInsert(['role_id' => $r, 'module_code' => $m], ['actions' => 'L']);
                }
            }
            $permiso = DB::table('permissions')->where('code', 'int.file.view_confidential')->value('id');
            DB::table('role_permissions')->whereIn('role_id', $roles)->where('permission_id', $permiso)->delete(); // dentro de la transacción de la prueba

            $pedido = DB::table('sales_orders')->orderBy('created_at')->first(['id', 'number']);
            $trabajador = DB::table('employees')->orderBy('created_at')->first(['id', 'full_name']);
            $fila = fn ($nombre, $registro, $id, $clase) => ['id' => (string) Str::uuid(), 'entity' => $registro, 'entity_id' => $id, 'file_name' => $nombre,
                'ext' => 'PDF', 'mime' => 'application/pdf', 'size_bytes' => 100, 'sha256' => str_repeat('a', 64), 'classification' => $clase, 'storage_key' => 'demo',
                'status' => 'ACTIVE', 'uploaded_by' => 'Prueba', 'uploaded_at' => now(), 'links' => '[]', 'created_at' => now(), 'updated_at' => now()];
            DB::table('file_attachments')->insert([
                $fila('zzprueba-confidencial.pdf', 'sales_orders', $pedido->id, 'CONFIDENTIAL'),
                $fila('zzprueba-datos.pdf', null, null, 'PERSONAL_DATA'),
                $fila('zzprueba-ticket.pdf', 'support_tickets', (string) Str::uuid(), 'INTERNAL'),
                $fila('zzprueba-pedido.pdf', 'sales_orders', $pedido->id, 'INTERNAL'),
                $fila('zzprueba-trabajador.pdf', 'employees', $trabajador->id, 'INTERNAL'),
            ]);

            return [$pedido, $trabajador];
        });
        Access::forget();

        $l = $this->como(self::SIN_PERMISO)->getJson('/api/v1/int/archivos?buscar=zzprueba')->assertOk();
        $filas = collect($l->json('data'))->keyBy('file_name');
        $this->assertEqualsCanonicalizing(['zzprueba-pedido.pdf', 'zzprueba-trabajador.pdf'], $filas->keys()->all(), 'Ni confidenciales, ni datos personales, ni adjuntos de tickets');
        $this->assertStringNotContainsString('zzprueba-confidencial', $l->getContent());
        $this->assertSame('Pedido '.$pedido->number, $filas['zzprueba-pedido.pdf']['registro']);
        $this->assertSame('Trabajador', $filas['zzprueba-trabajador.pdf']['registro'], 'Sin acceso a trabajadores no ve su nombre');
        $this->assertStringNotContainsString($trabajador->full_name, $l->getContent());
        $this->assertSame(0, $l->json('cifras.sensibles'));
        $this->assertSame(['sales_orders'], array_keys($l->json('adjuntables')));
        $this->assertArrayNotHasKey('support_tickets', $l->json('registros'));

        // Los registros para adjuntar: solo de los tipos que puede ver; subir a uno ajeno se rechaza.
        $this->assertSame([], $this->como(self::SIN_PERMISO)->getJson('/api/v1/int/archivos/registros?entity=employees')->assertOk()->json());
        $this->assertSame([], $this->como(self::SIN_PERMISO)->getJson('/api/v1/int/archivos/registros?entity=suppliers')->assertOk()->json());
        $this->assertNotEmpty($this->como(self::SIN_PERMISO)->getJson('/api/v1/int/archivos/registros?entity=sales_orders')->assertOk()->json());

        // Con el permiso (gerencia) se ve todo, con el nombre de cada registro.
        $g = $this->como('rquispe@donguando.pe')->getJson('/api/v1/int/archivos?buscar=zzprueba')->assertOk();
        $this->assertCount(5, $g->json('data'));
        $this->assertSame('Trabajador '.$trabajador->full_name, collect($g->json('data'))->firstWhere('file_name', 'zzprueba-trabajador.pdf')['registro']);
        $this->assertArrayHasKey('employees', $g->json('adjuntables'));
    }

    public function test_avisos_por_correo_segun_preferencias_y_criticos_siempre(): void
    {
        $transporte = app('mail.manager')->mailer()->getSymfonyTransport();
        $this->assertInstanceOf(ArrayTransport::class, $transporte, 'Las pruebas no mandan correos de verdad');
        $enviados = $this->enDonGuando(function () use ($transporte) {
            // Sin el correo propio de la empresa: sale por el de la plataforma (en las pruebas, el de memoria).
            DB::table('integration_connectors')->where('kind', 'EMAIL')->update(['status' => 'DISABLED']);
            $a = DB::table('users')->where('email', self::ADMIN)->first(['id', 'email']);
            $b = DB::table('users')->where('email', self::SIN_PERMISO)->first(['id', 'email']);
            DB::table('notification_preferences')->updateOrInsert(['user_id' => $a->id, 'type' => 'ORDERS'], ['in_app' => true, 'email' => true, 'push' => false, 'updated_at' => now()]);
            DB::table('notification_preferences')->updateOrInsert(['user_id' => $b->id, 'type' => 'ORDERS'], ['in_app' => true, 'email' => false, 'push' => false, 'updated_at' => now()]);
            DB::table('users')->where('id', $b->id)->update(['notify_prefs' => json_encode(['email' => false])]);
            $aviso = fn ($para, $titulo, $tipo, $severidad, $tono) => ['user_id' => $para, 'title' => $titulo, 'body' => 'Texto del aviso (RN-PED-01)', 'tone' => $tono,
                'module' => 'PED', 'type' => $tipo, 'severity' => $severidad, 'at' => now()->subMinute(), 'ref' => json_encode(['href' => '/m/ped/ped-01'])];
            DB::table('notifications')->insert([
                $aviso($a->id, 'zzcorreo pedido para A', 'ORDERS', 'INFO', 'info'),
                $aviso($b->id, 'zzcorreo pedido para B', 'ORDERS', 'INFO', 'info'),
                $aviso($b->id, 'zzcorreo crítico para B', 'SECURITY', 'CRITICAL', 'bad'),
            ]);
            $transporte->flush();
            // Con el interruptor apagado no sale ninguno ni se marcan.
            config(['aycha.avisos_por_correo' => false]);
            $this->assertSame(0, CorreoAvisos::barrer());
            $this->assertSame(0, $transporte->messages()->count());
            $this->assertSame(3, DB::table('notifications')->where('title', 'like', 'zzcorreo%')->whereNull('email_sent_at')->count());
            config(['aycha.avisos_por_correo' => true]);
            CorreoAvisos::barrer();
            $this->assertSame(0, DB::table('notifications')->where('title', 'like', 'zzcorreo%')->whereNull('email_sent_at')->count(), 'Quedan marcados');
            $antes = $transporte->messages()->count();
            CorreoAvisos::barrer();
            $this->assertSame($antes, $transporte->messages()->count(), 'Cada aviso sale una sola vez');

            return $transporte->messages()->map(fn ($m) => [$m->getOriginalMessage()->getTo()[0]->getAddress(), $m->getOriginalMessage()->getSubject(),
                (string) $m->getOriginalMessage()->getTextBody()])->filter(fn ($x) => str_starts_with($x[1], 'zzcorreo'))->values()->all();
        });

        $this->assertEqualsCanonicalizing([[self::ADMIN, 'zzcorreo pedido para A'], [self::SIN_PERMISO, 'zzcorreo crítico para B']],
            array_map(fn ($x) => [$x[0], $x[1]], $enviados), 'Pedidos solo a quien activó el correo; el crítico a pesar de no tenerlo');
        $this->assertStringNotContainsString('RN-PED-01', $enviados[0][2], 'Sin códigos internos en el correo');
    }

    public function test_activar_un_conector_por_configurar_y_credencial_vencida_no_se_entrega(): void
    {
        $c = $this->conector(fn ($x) => $x['environment'] === 'SANDBOX' && $x['status'] === 'ACTIVE');
        $this->enDonGuando(fn () => DB::table('integration_connectors')->where('id', $c['id'])->update(['status' => 'PENDING']));
        $ruta = "/api/v1/int/conectores/{$c['id']}/estado";
        $this->como(self::ADMIN)->postJson($ruta, ['active' => true, 'reason' => 'Ya quedó configurado el proveedor'])->assertOk()->assertJsonPath('status', 'ACTIVE');
        $this->como(self::ADMIN)->postJson($ruta, ['active' => true, 'reason' => 'Ya quedó configurado el proveedor'])->assertStatus(422)
            ->assertJsonPath('message', 'El conector ya está activo.');
        // Uno «Por configurar» también se puede desactivar.
        $this->enDonGuando(fn () => DB::table('integration_connectors')->where('id', $c['id'])->update(['status' => 'PENDING']));
        $this->como(self::ADMIN)->postJson($ruta, ['active' => false, 'reason' => 'No se usará este proveedor'])->assertOk()->assertJsonPath('status', 'DISABLED');

        // Una credencial vencida ya no se entrega a los adaptadores.
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $c['id'], 'name' => 'zz_vencida', 'secret' => 'sk_test_Vence_1234',
            'expires_at' => now()->addDays(3)->toDateString()])->assertCreated();
        $this->enDonGuando(function () use ($r, $c) {
            $this->assertSame('sk_test_Vence_1234', Credenciales::secreto($c['id'], 'zz_vencida'));
            DB::table('integration_credentials')->where('id', $r->json('id'))->update(['expires_at' => now()->subDay()]);
            $this->assertNull(Credenciales::secreto($c['id'], 'zz_vencida'));
        });
    }

    public function test_la_empresa_crea_conectores_por_configurar_con_su_webhook_y_sus_pasos(): void
    {
        $antes = $this->enDonGuando(fn () => DB::table('integration_connectors')->count());
        $marca = $this->enDonGuando(fn () => DB::table('brands')->orderBy('sort_order')->value('id'));
        $l = $this->como(self::ADMIN)->getJson('/api/v1/int/conectores')->assertOk();
        $wa = collect($l->json('proveedores'))->firstWhere('code', 'WHATSAPP_CLOUD');
        $this->assertTrue($wa['instalado']);
        foreach ($l->json('proveedores') as $p) {
            $this->assertNotEmpty($p['pasos'], "{$p['code']} trae sus pasos");
            $this->assertNotEmpty($p['antes']['items'] ?? [], "{$p['code']} trae sus trámites de «Antes de empezar»");
            $this->assertNotEmpty($p['antes']['tiempo'] ?? '');
        }
        $this->assertNull(collect($l->json('proveedores'))->firstWhere('code', 'WOOCOMMERCE'), 'WooCommerce lo crea Tienda web');
        $this->assertNotEmpty($l->json('locales'));

        // WhatsApp de producción con marca: nace «Por configurar», con el adaptador real y su webhook sin secreto.
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/conectores', ['provider' => 'WHATSAPP_CLOUD', 'environment' => 'PRODUCTION', 'name' => 'WhatsApp Ventas', 'brand_id' => $marca])
            ->assertCreated()->assertJsonPath('status', 'PENDING');
        $id = $r->json('id');
        $this->assertStringStartsWith('WA', $r->json('code'));
        $this->enDonGuando(function () use ($id, $marca) {
            $c = DB::table('integration_connectors')->where('id', $id)->first();
            $this->assertSame(['PENDING', 'WhatsAppCloudAdapter', 'CRM', $marca], [$c->status, $c->adapter, $c->owner_module, $c->brand_id]);
            $ep = DB::table('webhook_endpoints')->where('connector_id', $id)->first();
            $this->assertNotNull($ep, 'WhatsApp recibe avisos: lleva su webhook');
            $this->assertSame('', $ep->secret_enc, 'El secreto lo carga la empresa');
            $this->assertStringEndsWith('/api/hooks/'.$ep->token, $ep->url);
            $this->assertTrue(DB::table('domain_events')->where('event_name', 'connector.created')->where('aggregate_id', $id)->exists());
        });
        // Su ficha trae los mismos pasos.
        $ficha = $this->como(self::ADMIN)->getJson("/api/v1/int/conectores/{$id}")->assertOk();
        $this->assertSame($wa['pasos'], $ficha->json('pasos'));
        $this->assertSame($wa['antes'], $ficha->json('antes'));

        // Entorno de prueba: adaptador falso. Un segundo WhatsApp sí se puede (un número por conector).
        $sbx = $this->como(self::ADMIN)->postJson('/api/v1/int/conectores', ['provider' => 'WHATSAPP_CLOUD', 'environment' => 'SANDBOX', 'name' => 'WhatsApp de prueba'])->assertCreated();
        $this->assertStringContainsString('SBX', $sbx->json('code'));
        $this->assertSame('FAKE', $this->enDonGuando(fn () => DB::table('integration_connectors')->where('id', $sbx->json('id'))->value('adapter')));

        // Los de toda la empresa van uno por entorno, marca y local (la demo ya trae el correo de la empresa); el correo no lleva webhook.
        $this->como(self::ADMIN)->postJson('/api/v1/int/conectores', ['provider' => 'SMTP', 'environment' => 'PRODUCTION', 'name' => 'Otro correo'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-01');
        $smtp = $this->como(self::ADMIN)->postJson('/api/v1/int/conectores', ['provider' => 'SMTP', 'environment' => 'PRODUCTION', 'name' => 'Correo de la marca', 'brand_id' => $marca])
            ->assertCreated()->json('id');
        $this->assertFalse($this->enDonGuando(fn () => DB::table('webhook_endpoints')->where('connector_id', $smtp)->exists()));

        // Validaciones: proveedor fuera del catálogo, marca de otra empresa y nombre con etiquetas.
        $this->como(self::ADMIN)->postJson('/api/v1/int/conectores', ['provider' => 'WOOCOMMERCE', 'environment' => 'PRODUCTION', 'name' => 'Tienda'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-01');
        $otraMarca = DB::table('brands')->where('tenant_id', '<>', DB::table('tenants')->where('short', 'Don Guando')->value('id'))->value('id');
        $this->como(self::ADMIN)->postJson('/api/v1/int/conectores', ['provider' => 'GOOGLE_MAPS', 'environment' => 'SANDBOX', 'name' => 'Mapas', 'brand_id' => $otraMarca ?? (string) \Ramsey\Uuid\Uuid::uuid4()])
            ->assertStatus(422)->assertJsonPath('code', 'RN-INT-01');
        $this->como(self::ADMIN)->postJson('/api/v1/int/conectores', ['provider' => 'GOOGLE_MAPS', 'environment' => 'SANDBOX', 'name' => '<b>Mapas</b>'])->assertStatus(422);

        // Sin el permiso de gestionar conectores no se crea.
        $this->como(self::SIN_PERMISO)->postJson('/api/v1/int/conectores', ['provider' => 'GOOGLE_MAPS', 'environment' => 'SANDBOX', 'name' => 'Mapas'])->assertForbidden();
        $this->assertSame($antes + 3, $this->enDonGuando(fn () => DB::table('integration_connectors')->count()));
        // Otra empresa no ve los conectores nuevos de Don Guando (RLS).
        $this->assertNull(collect($this->como('hsalas@carnesselectas.pe', self::CS)->getJson('/api/v1/int/conectores')->assertOk()->json('data'))->firstWhere('id', $id));
    }
}
