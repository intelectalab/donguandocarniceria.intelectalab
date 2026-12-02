<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Crm\Services\Recepcion;
use App\Modulos\Int\Services\Salientes;
use App\Support\TenantContext;
use Illuminate\Http\Client\Request as Pedido;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Conexión real con Meta: WhatsApp Cloud API, Messenger e Instagram. Meta se reemplaza con Http::fake y respuestas con la
 * forma que documenta la Graph API (nunca sale a internet).
 */
class CrmMetaTest extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';

    private const MARKETING = 'lparedes@donguando.pe';

    private const SUPERVISORA = 'pleon@donguando.pe';

    private const A = 'ana.torres@donguando.pe';

    private const NUMERO_ID = '106540352242922';

    private const WABA = '102290129340398';

    private const PAGINA = '1122334455667788';

    private const TOKEN = 'EAAGm0PX4ZCpsBAPruebaDeTokenPermanenteDeUsuarioDelSistema1234567890';

    private array $tokens = [];

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function enEmpresa(callable $f): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        TenantContext::setUser(DB::table('users')->where('email', self::ADMIN)->value('id'));
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    private function id(string $email): string
    {
        return $this->enEmpresa(fn () => DB::table('users')->where('email', $email)->value('id'));
    }

    /** Un conector de producción (el que se usa con el cliente de verdad), todavía sin credenciales. */
    private function conector(string $proveedor, string $adaptador, string $codigo): object
    {
        return $this->enEmpresa(function () use ($proveedor, $adaptador, $codigo) {
            $id = DB::table('integration_connectors')->insertGetId([
                'code' => $codigo, 'name' => "Conector {$codigo}", 'kind' => 'MESSAGING', 'interface' => 'MessagingProvider', 'provider' => $proveedor, 'adapter' => $adaptador,
                'environment' => 'PRODUCTION', 'owner_module' => 'CRM', 'status' => 'ACTIVE', 'config' => '{}', 'consecutive_failures' => 0, 'errors' => '[]', 'latency_ms' => 0,
                'created_at' => now(), 'updated_at' => now(),
            ], 'id');

            return DB::table('integration_connectors')->where('id', $id)->first();
        });
    }

    private function credencial(string $conector, string $nombre, string $valor): void
    {
        $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $conector, 'name' => $nombre, 'secret' => $valor])->assertCreated();
    }

    /** Número o cuenta de CRM con A y la supervisora de turno todo el día. */
    private function canal(object $conector, array $datos): string
    {
        $marca = $this->enEmpresa(fn () => DB::table('brands')->where('name', 'Don Guando')->value('id'));
        $canal = $this->como(self::ADMIN)->postJson('/api/v1/crm/canales', $datos + ['brand_id' => $marca, 'connector_id' => $conector->id, 'assignment_mode' => 'SHIFT_ROUND_ROBIN',
            'status' => 'ACTIVE', 'recording_notice_text' => 'Esta conversación queda registrada (Ley 29733).'])->assertCreated()->json('id');
        $m = $this->como(self::ADMIN)->postJson("/api/v1/crm/canales/{$canal}/miembros", ['user_id' => $this->id(self::A)])->assertCreated()->json('id');
        $this->como(self::ADMIN)->putJson("/api/v1/crm/miembros/{$m}/turnos", ['turnos' => array_map(fn ($d) => ['weekday' => $d, 'from' => '00:00', 'to' => '23:59'], range(1, 7))])->assertOk();
        $this->como(self::ADMIN)->postJson("/api/v1/crm/canales/{$canal}/miembros", ['user_id' => $this->id(self::SUPERVISORA)])->assertCreated();
        $this->como(self::A)->postJson('/api/v1/crm/mi-estado', ['estado' => 'ONLINE'])->assertOk();

        return $canal;
    }

    private function numeroWhatsApp(object $conector): string
    {
        return $this->canal($conector, ['kind' => 'WHATSAPP', 'number' => '+15550002222', 'display_name' => 'Ventas Meta', 'connection_mode' => 'CLOUD_API',
            'external_id' => self::NUMERO_ID, 'waba_id' => self::WABA]);
    }

    /** Aviso de Meta con un mensaje de texto del cliente (forma real del webhook de WhatsApp Cloud API). */
    private function avisoWhatsApp(string $de, string $texto, string $wamid): array
    {
        return ['object' => 'whatsapp_business_account', 'entry' => [['id' => self::WABA, 'changes' => [['field' => 'messages', 'value' => [
            'messaging_product' => 'whatsapp', 'metadata' => ['display_phone_number' => '15550002222', 'phone_number_id' => self::NUMERO_ID],
            'contacts' => [['wa_id' => $de, 'profile' => ['name' => 'Carla Meta']]],
            'messages' => [['from' => $de, 'id' => $wamid, 'timestamp' => (string) now()->timestamp, 'type' => 'text', 'text' => ['body' => $texto]]],
        ]]]]]];
    }

    /** Meta falso: /messages devuelve un wamid nuevo, /message_templates la plantilla en revisión y el número su calidad. */
    private function metaFalso(): void
    {
        Http::fake(function (Pedido $p) {
            $ruta = parse_url($p->url(), PHP_URL_PATH);
            if ($ruta === '/v23.0/'.self::NUMERO_ID.'/messages') {
                return Http::response(['messaging_product' => 'whatsapp', 'contacts' => [['input' => $p['to'], 'wa_id' => $p['to']]],
                    'messages' => [['id' => 'wamid.HBgLMTU1NTk5MDA4ODgVAgARGBI'.strtoupper(bin2hex(random_bytes(10)))]]]);
            }
            if ($ruta === '/v23.0/'.self::WABA.'/message_templates') {
                return Http::response(['id' => '1029384756102938', 'status' => 'PENDING', 'category' => $p['category']]);
            }
            if ($ruta === '/v23.0/'.self::NUMERO_ID) {
                return Http::response(['display_phone_number' => '+1 555-000-2222', 'verified_name' => 'Don Guando', 'quality_rating' => 'GREEN',
                    'messaging_limit_tier' => 'TIER_1K', 'id' => self::NUMERO_ID]);
            }
            if ($ruta === '/v23.0/me/messages') {
                return Http::response(['recipient_id' => $p['recipient']['id'], 'message_id' => 'm_'.str_repeat('Ab9', 30).bin2hex(random_bytes(6))]);
            }

            return Http::response(['error' => ['message' => 'Unsupported request', 'type' => 'GraphMethodException', 'code' => 100]], 400);
        });
    }

    public function test_whatsapp_envia_por_la_api_de_meta_con_el_token_y_recibe_estados(): void
    {
        $this->metaFalso();
        $conector = $this->conector('WHATSAPP_CLOUD', 'WhatsAppCloudAdapter', 'WA-META');
        $canal = $this->numeroWhatsApp($conector);

        // Sin token cargado no se encola nada: el aviso de registro queda registrado pero no sale (no llena la cola muerta).
        $this->enEmpresa(fn () => Recepcion::webhookWhatsApp($this->avisoWhatsApp('15559900111', 'Hola', 'wamid.ENTRA'.str_repeat('1', 50)), $conector, (object) []));
        $this->assertSame(0, $this->enEmpresa(fn () => DB::table('outbox_messages')->where('connector_id', $conector->id)->count()));
        $this->assertSame(1, $this->enEmpresa(fn () => DB::table('conversation_messages')->where('external_id', 'wamid.ENTRA'.str_repeat('1', 50))->count()), 'El wamid largo de Meta cabe');

        // Con el token, el siguiente cliente recibe el aviso por Meta y la respuesta de A sale a /{phone-number-id}/messages.
        $this->credencial($conector->id, 'access_token', self::TOKEN);
        $r = $this->enEmpresa(fn () => Recepcion::webhookWhatsApp($this->avisoWhatsApp('15559900888', 'Hola, ¿tienen lomo fino?', 'wamid.ENTRA'.str_repeat('8', 50)), $conector, (object) []));
        $this->assertStringContainsString('1 mensaje(s) recibido(s)', $r);
        $cv = $this->enEmpresa(fn () => DB::table('conversation_messages')->where('external_id', 'wamid.ENTRA'.str_repeat('8', 50))->value('conversation_id'));
        $m = $this->como(self::A)->postJson("/api/v1/crm/conversaciones/{$cv}/mensajes", ['texto' => 'Hola Carla, sí tenemos lomo fino a S/ 48 el kilo.'])->assertCreated();
        $this->assertSame('QUEUED', $m->json('mensaje.estado'));
        $this->enEmpresa(fn () => Salientes::procesar(true));

        Http::assertSent(fn (Pedido $p) => $p->url() === 'https://graph.facebook.com/v23.0/'.self::NUMERO_ID.'/messages'
            && $p->hasHeader('Authorization', 'Bearer '.self::TOKEN) && $p['messaging_product'] === 'whatsapp' && $p['to'] === '15559900888'
            && $p['type'] === 'text' && $p['text']['body'] === 'Hola Carla, sí tenemos lomo fino a S/ 48 el kilo.');
        $salida = $this->enEmpresa(fn () => DB::table('outbox_messages')->where('ref', $m->json('mensaje.id'))->first());
        $this->assertSame('SENT', $salida->status);
        $this->assertStringStartsWith('wamid.HBgL', $salida->provider_ref);

        // Meta avisa «entregado» y «leído» con el wamid.
        $estados = ['object' => 'whatsapp_business_account', 'entry' => [['id' => self::WABA, 'changes' => [['field' => 'messages', 'value' => [
            'metadata' => ['display_phone_number' => '15550002222', 'phone_number_id' => self::NUMERO_ID],
            'statuses' => [['id' => $salida->provider_ref, 'status' => 'delivered', 'timestamp' => (string) now()->timestamp, 'recipient_id' => '15559900888'],
                ['id' => $salida->provider_ref, 'status' => 'read', 'timestamp' => (string) now()->timestamp, 'recipient_id' => '15559900888']],
        ]]]]]];
        $this->assertStringContainsString('2 estado(s)', $this->enEmpresa(fn () => Recepcion::webhookWhatsApp($estados, $conector, (object) [])));
        $this->assertEqualsCanonicalizing(['QUEUED', 'SENT', 'DELIVERED', 'READ'],
            $this->enEmpresa(fn () => DB::table('message_status_events')->where('message_id', $m->json('mensaje.id'))->pluck('status')->all()));

        // «Probar» consulta el número en Meta y trae su calidad y su límite.
        $this->como(self::ADMIN)->postJson("/api/v1/crm/canales/{$canal}/probar")->assertOk()->assertJsonPath('ok', true);
        $ch = $this->enEmpresa(fn () => DB::table('messaging_channels')->where('id', $canal)->first());
        $this->assertSame(['HIGH', 1000], [$ch->quality_rating, (int) $ch->messaging_limit]);
    }

    public function test_plantillas_van_a_revision_de_meta_se_aprueban_por_webhook_y_salen_con_variables(): void
    {
        $this->metaFalso();
        $conector = $this->conector('WHATSAPP_CLOUD', 'WhatsAppCloudAdapter', 'WA-META');
        $this->credencial($conector->id, 'access_token', self::TOKEN);
        $canal = $this->numeroWhatsApp($conector);
        $marca = $this->enEmpresa(fn () => DB::table('brands')->where('name', 'Don Guando')->value('id'));

        $t = $this->como(self::MARKETING)->postJson('/api/v1/crm/plantillas', ['brand_id' => $marca, 'name' => 'aviso_feriado_meta', 'category' => 'UTILITY', 'purpose' => 'OTHER',
            'body' => 'Hola {{cliente}}, el feriado atendemos de 9 a 1. {{marca}}'])->assertCreated()->json('id');
        $this->como(self::MARKETING)->postJson("/api/v1/crm/plantillas/{$t}/revision")->assertOk()->assertJsonPath('status', 'PENDING');
        Http::assertSent(fn (Pedido $p) => $p->url() === 'https://graph.facebook.com/v23.0/'.self::WABA.'/message_templates'
            && $p['name'] === 'aviso_feriado_meta' && $p['category'] === 'UTILITY' && $p['parameter_format'] === 'NAMED' && $p['language'] === 'es'
            && $p['components'][0]['text'] === 'Hola {{cliente}}, el feriado atendemos de 9 a 1. {{marca}}'
            && array_column($p['components'][0]['example']['body_text_named_params'], 'param_name') === ['cliente', 'marca']);
        $this->assertSame('1029384756102938', $this->enEmpresa(fn () => DB::table('message_templates')->where('id', $t)->value('provider_template_id')));
        // Con Meta conectado, la respuesta no se registra a mano.
        $this->como(self::MARKETING)->postJson("/api/v1/crm/plantillas/{$t}/respuesta", ['aprobada' => true])->assertStatus(422);

        // Meta la aprueba por el webhook (campo message_template_status_update).
        $aviso = ['object' => 'whatsapp_business_account', 'entry' => [['id' => self::WABA, 'time' => now()->timestamp, 'changes' => [['field' => 'message_template_status_update', 'value' => [
            'event' => 'APPROVED', 'message_template_id' => 1029384756102938, 'message_template_name' => 'aviso_feriado_meta', 'message_template_language' => 'es', 'reason' => 'NONE',
        ]]]]]];
        $this->assertStringContainsString('1 plantilla(s) actualizada(s)', $this->enEmpresa(fn () => Recepcion::webhookWhatsApp($aviso, $conector, (object) [])));
        $this->assertSame('APPROVED', $this->enEmpresa(fn () => DB::table('message_templates')->where('id', $t)->value('provider_status')));

        // Sale por su nombre, con las variables por nombre.
        $this->enEmpresa(fn () => Recepcion::webhookWhatsApp($this->avisoWhatsApp('15559900999', 'Hola', 'wamid.ENTRA'.str_repeat('9', 50)), $conector, (object) []));
        $cv = $this->enEmpresa(fn () => DB::table('conversation_messages')->where('external_id', 'wamid.ENTRA'.str_repeat('9', 50))->value('conversation_id'));
        $this->como(self::A)->postJson("/api/v1/crm/conversaciones/{$cv}/plantillas", ['template_id' => $t])->assertCreated()->assertJsonPath('mensaje.estado', 'QUEUED');
        $this->enEmpresa(fn () => Salientes::procesar(true));
        Http::assertSent(fn (Pedido $p) => str_ends_with($p->url(), '/messages') && ($p['type'] ?? null) === 'template'
            && $p['template']['name'] === 'aviso_feriado_meta' && $p['template']['language']['code'] === 'es'
            && collect($p['template']['components'][0]['parameters'])->sortBy('parameter_name')->values()->all()
                === [['type' => 'text', 'parameter_name' => 'cliente', 'text' => 'Carla'], ['type' => 'text', 'parameter_name' => 'marca', 'text' => 'Don Guando']]);

        // Si Meta la rechaza después de una apelación, queda rechazada con el motivo en palabras.
        $aviso['entry'][0]['changes'][0]['value']['event'] = 'REJECTED';
        $aviso['entry'][0]['changes'][0]['value']['reason'] = 'INVALID_FORMAT';
        $this->enEmpresa(fn () => Recepcion::webhookWhatsApp($aviso, $conector, (object) []));
        $fila = $this->enEmpresa(fn () => DB::table('message_templates')->where('id', $t)->first());
        $this->assertSame(['REJECTED', 'Meta la rechazó por formato inválido.'], [$fila->provider_status, $fila->rejection_reason]);
    }

    public function test_un_error_de_meta_queda_en_palabras_y_se_reintenta(): void
    {
        Http::fake(['graph.facebook.com/*' => Http::response(['error' => ['message' => '(#131047) Re-engagement message', 'type' => 'OAuthException', 'code' => 131047,
            'error_data' => ['messaging_product' => 'whatsapp', 'details' => 'Message failed to send because more than 24 hours have passed since the customer last replied to this number.'],
            'fbtrace_id' => 'AbC123']], 400)]);
        $conector = $this->conector('WHATSAPP_CLOUD', 'WhatsAppCloudAdapter', 'WA-META');
        $this->credencial($conector->id, 'access_token', self::TOKEN);
        $canal = $this->numeroWhatsApp($conector);
        $this->enEmpresa(fn () => Recepcion::webhookWhatsApp($this->avisoWhatsApp('15559900555', 'Hola', 'wamid.ENTRA'.str_repeat('5', 50)), $conector, (object) []));
        $cv = $this->enEmpresa(fn () => DB::table('conversation_messages')->where('external_id', 'wamid.ENTRA'.str_repeat('5', 50))->value('conversation_id'));
        $m = $this->como(self::A)->postJson("/api/v1/crm/conversaciones/{$cv}/mensajes", ['texto' => '¿Te separo el lomo?'])->assertCreated();
        $this->enEmpresa(fn () => Salientes::procesar(true));
        $salida = $this->enEmpresa(fn () => DB::table('outbox_messages')->where('ref', $m->json('mensaje.id'))->first());
        $this->assertSame('RETRYING', $salida->status);
        $this->assertStringStartsWith('Meta 131047: (#131047) Re-engagement message · Message failed to send', $salida->last_error);
    }

    public function test_verificacion_get_del_webhook_y_avisos_firmados_de_meta(): void
    {
        $conector = $this->conector('WHATSAPP_CLOUD', 'WhatsAppCloudAdapter', 'WA-META');
        $this->numeroWhatsApp($conector);
        $token = 'MetaPrueba'.bin2hex(random_bytes(12));
        $secreto = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';   // el App Secret de la app de Meta
        $this->enEmpresa(fn () => DB::table('webhook_endpoints')->insert(['connector_id' => $conector->id, 'name' => 'WhatsApp Meta', 'owner_module' => 'CRM', 'token' => $token,
            'url' => "/api/hooks/{$token}", 'signature_scheme' => 'HMAC_SHA256', 'secret_enc' => 'enc:v2:'.Crypt::encryptString($secreto), 'status' => 'ACTIVE', 'received_count' => 0,
            'created_at' => now(), 'updated_at' => now()]));

        // Sin frase cargada, Meta no puede verificar.
        $this->get("/api/hooks/{$token}?hub.mode=subscribe&hub.verify_token=frase-de-meta-2026&hub.challenge=1158201444")->assertForbidden();
        $this->credencial($conector->id, 'verify_token', 'frase-de-meta-2026');
        $r = $this->get("/api/hooks/{$token}?hub.mode=subscribe&hub.verify_token=frase-de-meta-2026&hub.challenge=1158201444")->assertOk();
        $this->assertSame('1158201444', $r->getContent());
        $this->assertStringStartsWith('text/plain', $r->headers->get('Content-Type'));
        $this->get("/api/hooks/{$token}?hub.mode=subscribe&hub.verify_token=otra-frase&hub.challenge=1158201444")->assertForbidden();
        $this->get("/api/hooks/{$token}?hub.mode=subscribe&hub.verify_token=frase-de-meta-2026&hub.challenge=%3Cscript%3E")->assertStatus(400);
        $this->get('/api/hooks/NoExisteEsteToken1234567?hub.mode=subscribe&hub.verify_token=frase-de-meta-2026&hub.challenge=1')->assertNotFound();

        // Dos avisos distintos de la misma cuenta (mismo entry.id) firmados con el App Secret: se procesan los dos.
        foreach (['1', '2'] as $n) {
            $cuerpo = json_encode($this->avisoWhatsApp('1555990070'.$n, "Mensaje {$n}", 'wamid.FIRMADO'.str_repeat($n, 40)));
            $this->call('POST', "/api/hooks/{$token}", [], [], [], ['CONTENT_TYPE' => 'application/json',
                'HTTP_X_HUB_SIGNATURE_256' => 'sha256='.hash_hmac('sha256', $cuerpo, $secreto)], $cuerpo)->assertOk()->assertJsonPath('status', 'PROCESSED');
        }
        $this->enEmpresa(function () {
            $this->assertSame(1, DB::table('conversation_messages')->where('external_id', 'wamid.FIRMADO'.str_repeat('1', 40))->count());
            $this->assertSame(1, DB::table('conversation_messages')->where('external_id', 'wamid.FIRMADO'.str_repeat('2', 40))->count());
        });
        // Firmado con otro secreto: rechazado.
        $cuerpo = json_encode($this->avisoWhatsApp('15559900703', 'Falso', 'wamid.FALSO'));
        $this->call('POST', "/api/hooks/{$token}", [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_X_HUB_SIGNATURE_256' => 'sha256='.hash_hmac('sha256', $cuerpo, 'otro-secreto')], $cuerpo)
            ->assertStatus(401);
    }

    public function test_messenger_recibe_responde_por_la_pagina_y_marca_entregado(): void
    {
        $this->metaFalso();
        $conector = $this->conector('META_MESSAGING', 'MetaMessagingAdapter', 'FB-META');
        $this->credencial($conector->id, 'access_token', self::TOKEN);
        $canal = $this->canal($conector, ['kind' => 'MESSENGER', 'number' => 'donguando.prueba', 'display_name' => 'Messenger Don Guando', 'connection_mode' => 'DM_API',
            'external_id' => self::PAGINA]);
        $mid = 'm_'.str_repeat('Zx7', 32);
        $aviso = ['object' => 'page', 'entry' => [['id' => self::PAGINA, 'time' => now()->getTimestampMs(), 'messaging' => [
            ['sender' => ['id' => '7788990011223344'], 'recipient' => ['id' => self::PAGINA], 'timestamp' => now()->getTimestampMs(), 'message' => ['mid' => $mid, 'text' => 'Hola, ¿hacen delivery a Surco?']],
            ['sender' => ['id' => self::PAGINA], 'recipient' => ['id' => '7788990011223344'], 'timestamp' => now()->getTimestampMs(), 'message' => ['mid' => 'm_eco', 'text' => 'Eco', 'is_echo' => true]],
        ]]]];
        $this->assertStringContainsString('1 mensaje(s) recibido(s)', $this->enEmpresa(fn () => Recepcion::webhookMeta($aviso, $conector, (object) [])));
        $cv = $this->enEmpresa(fn () => DB::table('conversation_messages')->where('external_id', $mid)->value('conversation_id'));
        $this->assertNotNull($cv, 'El mid largo de Messenger cabe');

        $m = $this->como(self::A)->postJson("/api/v1/crm/conversaciones/{$cv}/mensajes", ['texto' => 'Sí, llegamos a Surco de 10 a 6.'])->assertCreated();
        $this->assertSame('QUEUED', $m->json('mensaje.estado'));
        $this->enEmpresa(fn () => Salientes::procesar(true));
        Http::assertSent(fn (Pedido $p) => $p->url() === 'https://graph.facebook.com/v23.0/me/messages' && $p->hasHeader('Authorization', 'Bearer '.self::TOKEN)
            && $p['recipient'] === ['id' => '7788990011223344'] && $p['messaging_type'] === 'RESPONSE' && $p['message'] === ['text' => 'Sí, llegamos a Surco de 10 a 6.']);
        $ref = $this->enEmpresa(fn () => DB::table('outbox_messages')->where('ref', $m->json('mensaje.id'))->value('provider_ref'));
        $this->assertStringStartsWith('m_'.str_repeat('Ab9', 30), $ref);

        $entrega = ['object' => 'page', 'entry' => [['id' => self::PAGINA, 'messaging' => [
            ['sender' => ['id' => '7788990011223344'], 'recipient' => ['id' => self::PAGINA], 'timestamp' => now()->getTimestampMs(), 'delivery' => ['mids' => [$ref], 'watermark' => now()->getTimestampMs()]],
        ]]]];
        $this->assertStringContainsString('1 estado(s)', $this->enEmpresa(fn () => Recepcion::webhookMeta($entrega, $conector, (object) [])));
        $this->assertTrue($this->enEmpresa(fn () => DB::table('message_status_events')->where('message_id', $m->json('mensaje.id'))->where('status', 'DELIVERED')->exists()));

        // Un aviso de Instagram sin cuenta de Instagram enlazada al conector no se pierde en silencio.
        $this->expectExceptionMessage('no atiende ninguna cuenta de Instagram');
        $this->enEmpresa(fn () => Recepcion::webhookMeta(['object' => 'instagram', 'entry' => [['id' => '17841400000000000', 'messaging' => []]]], $conector, (object) []));
    }
}
