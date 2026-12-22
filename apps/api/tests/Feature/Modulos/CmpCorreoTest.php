<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Cmp\Services\Audiencia;
use App\Modulos\Cmp\Services\Campanas;
use App\Modulos\Cmp\Services\Correo;
use App\Modulos\Int\Services\Conectores;
use App\Modulos\Int\Services\Credenciales;
use App\Modulos\Int\Services\Proveedores\ElasticEmail;
use App\Modulos\Int\Services\Salientes;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Http\Client\Request as Pedido;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * CMP · campañas por correo (paquete de gerencia del 19/12/2026): RN-CMP-20 envío por el conector de Elastic Email de
 * la marca, RN-CMP-21 lista de supresión (rebote duro al instante, blando al tercero, quejas y bajas) y RN-CMP-22 baja
 * con un clic que no toca WhatsApp. Base: la campaña de demo CMP-0006 (segmento SEG-RFM-TOP de Don Guando).
 */
class CmpCorreoTest extends TestCase
{
    private const MARKETING = 'lparedes@donguando.pe';

    private const GERENTE = 'rquispe@donguando.pe';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-10 10:00', 'America/Lima'));
    }

    private function usuario(string $email): User
    {
        $tenantId = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [$email])->t;
        TenantContext::set(TenantContext::find($tenantId));
        $u = User::where('email', $email)->firstOrFail();
        TenantContext::setUser($u->id);

        return $u;
    }

    private function falla(string $regla, callable $fn): RuleError
    {
        try {
            $fn();
        } catch (RuleError $e) {
            $this->assertSame($regla, $e->rule, $e->getMessage());

            return $e;
        }
        $this->fail("Se esperaba el rechazo {$regla} y la acción pasó.");
    }

    /**
     * Plantilla de correo activa, conector de prueba activo y cuatro clientes del segmento: «a» recibe, «b» no aceptó
     * correos, «c» no tiene correo y «d» está en la lista de supresión.
     */
    private function preparar(bool $conConector = true): array
    {
        $u = $this->usuario(self::MARKETING);
        $base = DB::table('campaigns')->where('code', 'CMP-0006')->first();
        $marca = $base->brand_id;
        $tpl = DB::table('email_templates')->insertGetId(['brand_id' => $marca, 'code' => 'EML-0001', 'name' => 'Promo de prueba', 'subject' => 'Hola {{nombre}}',
            'preheader' => 'Solo esta semana', 'blocks' => '[]', 'html' => '<p>Hola {{nombre}}, usa {{cupon}}</p>', 'text_body' => 'Hola {{nombre}}, usa {{cupon}}',
            'status' => 'ACTIVE', 'created_by' => $u->id, 'created_at' => now(), 'updated_at' => now()], 'id');
        $conector = null;
        if ($conConector) {
            $conector = Conectores::crear(['provider' => 'ELASTIC_EMAIL', 'environment' => 'SANDBOX', 'name' => 'Correo de prueba', 'brand_id' => $marca], 'Prueba')['id'];
            DB::table('integration_connectors')->where('id', $conector)->update(['status' => 'ACTIVE']);
        }
        $semana = Audiencia::enLaSemana();
        $ids = collect(Audiencia::refrescar($base->segment_id))->reject(fn ($id) => isset($semana[$id]))->values();
        $this->assertGreaterThanOrEqual(4, $ids->count(), 'El segmento de demo debería tener clientes.');
        [$a, $b, $c, $d] = $ids->take(4)->all();
        foreach (['a' => $a, 'b' => $b, 'd' => $d] as $k => $id) {
            DB::table('customers')->where('id', $id)->update(['email' => "Cliente.{$k}@Correo.test"]);
        }
        DB::table('customers')->where('id', $c)->update(['email' => null]);
        foreach ([$a => true, $b => false, $c => true, $d => true] as $id => $si) {
            DB::table('contact_consents')->insert(['customer_id' => $id, 'purpose' => 'MARKETING', 'granted' => $si, 'channel' => 'EMAIL', 'brand_id' => $marca,
                'evidence_text' => 'Prueba de consentimiento por correo', 'recorded_at' => now(), 'source' => 'MANUAL', 'created_at' => now(), 'updated_at' => now()]);
        }
        Correo::suprimir($marca, 'cliente.d@correo.test', 'HARD_BOUNCE', 'Rebote de prueba');
        Audiencia::olvidar();
        $camp = Campanas::guardar(['name' => 'Promo por correo', 'brand_id' => $marca, 'segment_id' => $base->segment_id, 'channel' => 'EMAIL',
            'email_template_id' => $tpl, 'control_group_pct' => 0], null, $u);

        return compact('u', 'marca', 'tpl', 'conector', 'camp', 'a', 'b', 'c', 'd');
    }

    private function aprobada(object $camp): void
    {
        DB::table('campaigns')->where('id', $camp->id)->update(['status' => 'APPROVED', 'approved_at' => now()]);
    }

    private function aviso(string $url, array $cuerpo, ?string $secreto, int $desfase = 0)
    {
        $crudo = json_encode($cuerpo);
        $ruta = parse_url($url, PHP_URL_PATH);
        $cab = ['Content-Type' => 'application/json', 'Accept' => 'application/json'];
        if ($secreto) {
            $ts = (string) (time() + $desfase);
            $cab['X-ElasticEmail-Timestamp'] = $ts;
            $cab['X-ElasticEmail-Signature'] = 'v1=deadbeef,v1='.hash_hmac('sha256', $ts."\nPOST\n".$ruta."\n".$crudo, $secreto);
        }
        $this->app['auth']->forgetGuards();
        TenantContext::set(null);

        return $this->call('POST', $ruta, [], [], [], $this->transformHeadersToServerVars($cab), $crudo);
    }

    /* ------------------------------------------------------------ reglas */

    public function test_rn_cmp_20_la_campana_por_correo_respeta_consentimiento_correo_y_supresion(): void
    {
        ['camp' => $camp, 'a' => $a, 'b' => $b, 'c' => $c, 'd' => $d, 'marca' => $marca] = $this->preparar();
        $this->assertSame('EMAIL', $camp->channel);
        $this->assertNull($camp->channel_id);
        $p = Campanas::planificar($camp);
        $this->assertSame('QUEUED', $p['rows'][$a]);
        $this->assertSame('SKIPPED_CONSENT', $p['rows'][$b], 'Rechazó los correos aunque acepte WhatsApp');
        $this->assertSame('SKIPPED_NO_EMAIL', $p['rows'][$c]);
        $this->assertSame('SKIPPED_SUPPRESSED', $p['rows'][$d]);
        $this->assertSame(Correo::tarifa(), $p['estimate']['unit_cost'] ?? Correo::tarifa());
        $this->assertGreaterThanOrEqual(2, $p['estimate']['excluded_channel']);

        // Una plantilla de otra marca o archivada no sirve.
        $otra = DB::table('brands')->where('id', '<>', $marca)->value('id');
        $ajena = DB::table('email_templates')->insertGetId(['brand_id' => $otra, 'code' => 'EML-0002', 'name' => 'Ajena', 'subject' => 'x', 'html' => '<p>x</p>',
            'text_body' => 'x', 'blocks' => '[]', 'status' => 'ACTIVE', 'created_at' => now(), 'updated_at' => now()], 'id');
        $this->falla('RN-CMP-17', fn () => Campanas::guardar(['name' => 'X', 'brand_id' => $marca, 'segment_id' => $camp->segment_id, 'channel' => 'EMAIL',
            'email_template_id' => $ajena], null, $this->usuario(self::MARKETING)));
        // Por WhatsApp sigue pidiendo número y plantilla aprobada.
        $this->falla('RN-CMP-17', fn () => Campanas::guardar(['name' => 'X', 'brand_id' => $marca, 'segment_id' => $camp->segment_id, 'channel' => 'WHATSAPP'],
            null, $this->usuario(self::MARKETING)));
        $this->falla('RN-CMP-17', fn () => Campanas::guardar(['name' => 'X', 'brand_id' => $marca, 'segment_id' => $camp->segment_id, 'channel' => 'SMS'],
            null, $this->usuario(self::MARKETING)));
    }

    public function test_rn_cmp_20_el_envio_por_correo_va_por_la_cola_con_baja_y_sin_duplicar(): void
    {
        ['camp' => $camp, 'a' => $a, 'conector' => $conector] = $this->preparar();
        $this->aprobada($camp);
        $r = Campanas::enviar($camp->id, $this->usuario(self::GERENTE));
        $this->assertGreaterThanOrEqual(1, $r['sent']);
        $camp = DB::table('campaigns')->where('id', $camp->id)->first();
        $this->assertSame('SENT', $camp->status);
        $this->assertSame($conector, $camp->connector_id);

        $rec = DB::table('campaign_recipients')->where('campaign_id', $camp->id)->where('customer_id', $a)->first();
        $this->assertSame('cliente.a@correo.test', $rec->email);
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9]{40}$/', $rec->unsubscribe_token);
        $m = DB::table('outbox_messages')->where('idempotency_key', 'cmp-'.$rec->id)->first();
        $this->assertNotNull($m, 'El correo queda en la cola de salientes');
        $p = json_decode($m->payload, true);
        $this->assertSame('cliente.a@correo.test', $p['to']);
        $this->assertStringStartsWith('Hola ', $p['subject']);
        $this->assertStringContainsString('/baja/'.$rec->unsubscribe_token, $p['html']);
        $this->assertStringContainsString('/baja/'.$rec->unsubscribe_token, $p['text']);
        $this->assertSame('List-Unsubscribe=One-Click', $p['headers']['List-Unsubscribe-Post']);
        $this->assertStringContainsString('/api/v1/publico/correo/baja/'.$rec->unsubscribe_token, $p['headers']['List-Unsubscribe']);
        $this->assertSame(1, DB::table('campaign_recipients')->where('campaign_id', $camp->id)->where('status', 'SKIPPED_SUPPRESSED')->count());

        // El conector de prueba lo «envía» y el id queda en el destinatario.
        Salientes::despachar($m->id);
        $rec = DB::table('campaign_recipients')->where('id', $rec->id)->first();
        $this->assertStringStartsWith('FAKE-', (string) $rec->provider_message_id);
        // Ya cuenta para el tope semanal de mensajes de marketing.
        $this->assertSame(1, Audiencia::enLaSemana(null, [$a])[$a] ?? 0);
    }

    public function test_sin_conector_de_correo_activo_la_campana_no_sale(): void
    {
        ['camp' => $camp] = $this->preparar(false);
        $this->aprobada($camp);
        $e = $this->falla('RN-CMP-20', fn () => Campanas::enviar($camp->id, $this->usuario(self::GERENTE)));
        $this->assertStringContainsString('conector de correo', $e->getMessage());
        $this->assertSame('APPROVED', DB::table('campaigns')->where('id', $camp->id)->value('status'));
    }

    public function test_rn_cmp_22_baja_con_un_clic_solo_del_correo_y_repetible(): void
    {
        ['camp' => $camp, 'a' => $a, 'marca' => $marca] = $this->preparar();
        $this->aprobada($camp);
        Campanas::enviar($camp->id, $this->usuario(self::GERENTE));
        $rec = DB::table('campaign_recipients')->where('campaign_id', $camp->id)->where('customer_id', $a)->first();
        $wa = Audiencia::tieneConsentimiento($a, $marca, 'WHATSAPP');

        TenantContext::set(null);
        $this->getJson('/api/v1/publico/correo/baja/'.str_repeat('x', 40))->assertNotFound();
        $this->getJson('/api/v1/publico/correo/baja/corto')->assertNotFound();
        $info = $this->getJson("/api/v1/publico/correo/baja/{$rec->unsubscribe_token}")->assertOk();
        $this->assertFalse($info->json('dado_de_baja'));
        $this->assertStringStartsWith('cl', $info->json('correo'));
        $this->assertStringNotContainsString('cliente.a', $info->json('correo'), 'El correo va enmascarado');
        $this->postJson("/api/v1/publico/correo/baja/{$rec->unsubscribe_token}")->assertOk()->assertJsonPath('dado_de_baja', true);
        $this->postJson("/api/v1/publico/correo/baja/{$rec->unsubscribe_token}")->assertOk();

        $this->usuario(self::MARKETING);
        Audiencia::olvidar();
        $this->assertSame(1, DB::table('contact_consents')->where('customer_id', $a)->where('channel', 'EMAIL')->where('granted', false)->count(), 'Una sola baja aunque se repita');
        $this->assertFalse(Audiencia::tieneConsentimiento($a, $marca, 'EMAIL'));
        $this->assertSame($wa, Audiencia::tieneConsentimiento($a, $marca, 'WHATSAPP'), 'La baja del correo no toca WhatsApp');
        $s = DB::table('email_suppressions')->where('brand_id', $marca)->where('email', 'cliente.a@correo.test')->first();
        $this->assertSame('UNSUBSCRIBE', $s->reason);
        $this->assertTrue((bool) $s->active);
        // Una baja no se quita desde la lista.
        $this->falla('RN-CMP-21', fn () => Correo::reactivar($s->id, 'Lo pidió por teléfono'));
    }

    public function test_rn_cmp_21_avisos_firmados_de_elastic_email(): void
    {
        ['camp' => $camp, 'a' => $a, 'b' => $b, 'marca' => $marca, 'conector' => $conector] = $this->preparar();
        // «b» vuelve a aceptar correos para tener dos destinatarios.
        DB::table('contact_consents')->insert(['customer_id' => $b, 'purpose' => 'MARKETING', 'granted' => true, 'channel' => 'EMAIL', 'brand_id' => $marca,
            'evidence_text' => 'Volvió a aceptar', 'recorded_at' => now()->addSecond(), 'source' => 'MANUAL', 'created_at' => now(), 'updated_at' => now()]);
        Audiencia::olvidar();
        $this->aprobada($camp);
        Campanas::enviar($camp->id, $this->usuario(self::GERENTE));
        $ra = DB::table('campaign_recipients')->where('campaign_id', $camp->id)->where('customer_id', $a)->first();
        $rb = DB::table('campaign_recipients')->where('campaign_id', $camp->id)->where('customer_id', $b)->first();
        $this->assertSame('SENT', $rb->status);
        DB::table('campaign_recipients')->where('id', $rb->id)->update(['provider_message_id' => 'MSG-B-1']);
        $ep = DB::table('webhook_endpoints')->where('connector_id', $conector)->first();
        $this->assertNotNull($ep, 'El conector trae su webhook');
        $secreto = 'whsec_prueba_correo_42';
        \App\Modulos\Int\Services\Webhooks::cargarSecreto($ep->id, $secreto, $this->usuario(self::GERENTE));

        // Sin firma, con firma mala o vencida: rechazado y sin efecto.
        $this->aviso($ep->url, ['status' => 'Opened', 'postback' => $ra->id, 'to' => 'cliente.a@correo.test'], null)->assertStatus(401);
        $this->aviso($ep->url, ['status' => 'Opened', 'postback' => $ra->id, 'to' => 'cliente.a@correo.test', 'x' => 1], 'whsec_otro')->assertStatus(401);
        $this->aviso($ep->url, ['status' => 'Opened', 'postback' => $ra->id, 'to' => 'cliente.a@correo.test', 'x' => 2], $secreto, -600)->assertStatus(401);
        $this->usuario(self::MARKETING);
        $this->assertSame('SENT', DB::table('campaign_recipients')->where('id', $ra->id)->value('status'));

        // Entregado, abierto y clic; un «Sent» tardío no lo baja.
        foreach (['Sent', 'Clicked', 'Sent'] as $i => $st) {
            $this->aviso($ep->url, ['status' => $st, 'postback' => $ra->id, 'to' => 'cliente.a@correo.test', 'date' => "2026-10-10T10:0{$i}:00"], $secreto)->assertOk();
        }
        $this->usuario(self::MARKETING);
        $r = DB::table('campaign_recipients')->where('id', $ra->id)->first();
        $this->assertSame('READ', $r->status);
        $this->assertNotNull($r->clicked_at);
        $this->assertNotNull($r->delivered_at);

        // Rebote duro por el id del proveedor: suprimido al instante.
        $this->aviso($ep->url, ['status' => 'Error', 'category' => 'NoMailbox', 'messageid' => 'MSG-B-1', 'to' => 'cliente.b@correo.test'], $secreto)->assertOk();
        $this->usuario(self::MARKETING);
        $rb = DB::table('campaign_recipients')->where('id', $rb->id)->first();
        $this->assertSame('FAILED', $rb->status);
        $this->assertSame('NoMailbox', $rb->failure_reason);
        $this->assertSame('HARD_BOUNCE', DB::table('email_suppressions')->where('brand_id', $marca)->where('email', 'cliente.b@correo.test')->where('active', true)->value('reason'));

        // Queja: suprime y quita el consentimiento del correo.
        $this->aviso($ep->url, ['status' => 'AbuseReport', 'postback' => $ra->id, 'to' => 'cliente.a@correo.test'], $secreto)->assertOk();
        $this->usuario(self::MARKETING);
        Audiencia::olvidar();
        $this->assertSame('COMPLAINT', DB::table('email_suppressions')->where('brand_id', $marca)->where('email', 'cliente.a@correo.test')->value('reason'));
        $this->assertFalse(Audiencia::tieneConsentimiento($a, $marca, 'EMAIL'));
        $this->assertTrue((bool) DB::table('campaign_recipients')->where('id', $ra->id)->value('opted_out'));
    }

    public function test_rn_cmp_21_el_rebote_blando_suprime_al_tercero_y_el_ajeno_no_cuenta(): void
    {
        $this->usuario(self::MARKETING);
        $marca = DB::table('campaigns')->where('code', 'CMP-0006')->value('brand_id');
        DB::transaction(function () use ($marca) {
            foreach ([1, 2] as $n) {
                $s = Correo::reboteBlando($marca, 'Lleno@Correo.test', 'Buzón lleno', null, null);
                $this->assertSame($n, $s->soft_bounces);
                $this->assertFalse((bool) $s->active);
            }
            $this->assertSame([], Correo::suprimidos($marca, ['lleno@correo.test']));
            $s = Correo::reboteBlando($marca, 'lleno@correo.test', 'Buzón lleno', null, null);
            $this->assertTrue((bool) $s->active);
            $this->assertSame('SOFT_BOUNCE', $s->reason);
            $this->assertSame(['lleno@correo.test' => true], Correo::suprimidos($marca, ['lleno@correo.test']));
            // Un rebote blando se puede reactivar con motivo (el buzón ya tiene espacio).
            $s = Correo::reactivar($s->id, 'Confirmó por teléfono que liberó espacio');
            $this->assertFalse((bool) $s->active);
            $this->assertSame(0, $s->soft_bounces);
        });
        $this->assertTrue(in_array('SPFProblem', Correo::NO_CUENTAN, true), 'Un problema de nuestro SPF no castiga al cliente');
    }

    public function test_cmp_11_lista_de_supresion_y_registro_de_consentimiento_por_canal(): void
    {
        ['marca' => $marca, 'a' => $a] = $this->preparar(false);
        $api = $this->desde(self::DG, $this->ingresar(self::DG, self::MARKETING));
        $l = $api->getJson('/api/v1/cmp/supresiones')->assertOk();
        $this->assertSame(1, $l->json('summary.HARD_BOUNCE'));
        $this->assertSame('cliente.d@correo.test', $l->json('data.0.email'));
        $api->postJson('/api/v1/cmp/supresiones', ['brand_id' => $marca, 'email' => 'no-correos@correo.test', 'detail' => 'Lo pidió por teléfono'])->assertCreated();
        $api->postJson('/api/v1/cmp/supresiones', ['brand_id' => $marca, 'email' => 'no es correo', 'detail' => 'Prueba mala'])->assertStatus(422);
        $this->assertSame(1, $api->getJson('/api/v1/cmp/supresiones?reason=MANUAL')->assertOk()->json('summary.MANUAL'));
        $this->assertCount(1, $api->getJson('/api/v1/cmp/supresiones?q=no-correos')->assertOk()->json('data'));

        $api->postJson('/api/v1/cmp/consentimientos', ['customer_id' => $a, 'brand_id' => $marca, 'granted' => false, 'channel' => 'EMAIL',
            'evidence' => 'Pidió en tienda no recibir correos'])->assertSuccessful();
        $this->usuario(self::MARKETING);
        Audiencia::olvidar();
        $this->assertFalse(Audiencia::tieneConsentimiento($a, $marca, 'EMAIL'));
        $o = $api->getJson('/api/v1/cmp/opciones')->assertOk();
        $this->assertSame('Correo', $o->json('channel_kinds.EMAIL'));
        $this->assertNotEmpty($o->json('email_templates'));
    }

    /* ------------------------------------------------------------ proveedor */

    public function test_el_adaptador_de_elastic_email_envia_por_la_api_v4(): void
    {
        $this->usuario(self::MARKETING);
        $marca = DB::table('campaigns')->where('code', 'CMP-0006')->value('brand_id');
        $id = Conectores::crear(['provider' => 'ELASTIC_EMAIL', 'environment' => 'PRODUCTION', 'name' => 'Correo real', 'brand_id' => $marca], 'Prueba')['id'];
        DB::table('integration_connectors')->where('id', $id)->update(['config' => json_encode(['from_address' => 'promos@donguando.pe', 'from_name' => 'Don "Guando"'])]);
        $c = DB::table('integration_connectors')->where('id', $id)->first();
        $this->assertSame('ElasticEmailAdapter', $c->adapter);
        $this->assertFalse(ElasticEmail::listo($c), 'Sin api_key no está listo');
        Credenciales::cargar(['connector_id' => $id, 'name' => 'api_key', 'secret' => 'clave-de-prueba-123'], $this->usuario(self::MARKETING));
        $this->assertTrue(ElasticEmail::listo($c));

        Http::fake(function (Pedido $p) {
            if (str_ends_with($p->url(), '/security/apikeys')) {
                return Http::response(['Error' => 'Access Denied.'], 400);
            }

            return Http::response(['TransactionID' => 'tx-1', 'MessageID' => 'msg-1'], 200);
        });
        $this->assertTrue((new ElasticEmail)->probar($c)['ok'], 'Una clave solo de envío responde «Access Denied»: es válida');
        $m = (object) ['idempotency_key' => 'cmp-xyz', 'payload' => json_encode(['to' => 'cliente@correo.test', 'subject' => 'Hola', 'html' => '<p>Hola</p>', 'text' => 'Hola',
            'headers' => ['List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click'], 'recipient_id' => 'r-1'])];
        $this->assertSame(['ok' => true, 'ref' => 'msg-1'], (new ElasticEmail)->enviar($c, $m));
        Http::assertSent(function (Pedido $p) {
            return str_ends_with($p->url(), '/v4/emails/transactional') && $p->hasHeader('X-ElasticEmail-ApiKey', 'clave-de-prueba-123')
                && $p->hasHeader('Idempotency-Key', 'cmp-xyz') && $p['Recipients']['To'] === ['cliente@correo.test']
                && $p['Content']['From'] === 'Don Guando <promos@donguando.pe>' && $p['Content']['Postback'] === 'r-1';
        });
        $mal = (object) ['idempotency_key' => 'k', 'payload' => json_encode(['to' => 'no-es-correo'])];
        $this->assertFalse((new ElasticEmail)->enviar($c, $mal)['ok']);
    }
}
