<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ads\Services\Publicidad;
use App\Modulos\Int\Services\Salientes;
use App\Modulos\Int\Services\Webhooks;
use App\Modulos\Tel\Services\Proveedores\Twilio;
use App\Support\TenantContext;
use Illuminate\Http\Client\Request as Pedido;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Proveedores de la tanda 4: Twilio (llamadas, grabaciones y sus avisos firmados), mensajes directos de TikTok y el gasto
 * de anuncios de Meta, Google y TikTok. Los proveedores se reemplazan con Http::fake y respuestas con su forma documentada.
 */
class ProveedoresTanda4Test extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';

    private const GERENTE = 'rquispe@donguando.pe';

    private const A = 'ana.torres@donguando.pe';

    private const E = 'evargas@donguando.pe';

    private const SUPERVISORA = 'pleon@donguando.pe';

    private const SID = 'AC'.'0123456789abcdef0123456789abcdef';

    private const AUTH = 'auth_token_de_prueba_twilio_0123456789';

    private array $tokens = [];

    private bool $falla = false;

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

    private function conector(string $codigo): object
    {
        return $this->enEmpresa(fn () => DB::table('integration_connectors')->where('code', $codigo)->first());
    }

    /** Carga la credencial o, si la demo ya trae una con ese nombre, la rota. */
    private function credencial(string $conector, string $nombre, string $valor): void
    {
        $ya = $this->enEmpresa(fn () => DB::table('integration_credentials')->where('connector_id', $conector)->where('name', $nombre)->where('status', 'ACTIVE')->value('id'));
        $ya ? $this->como(self::ADMIN)->postJson("/api/v1/int/credenciales/{$ya}/rotar", ['secret' => $valor])->assertSuccessful()
            : $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $conector, 'name' => $nombre, 'secret' => $valor])->assertCreated();
    }

    /** Proveedores falsos: Twilio, TikTok (mensajes y reportes), Meta, Google (OAuth y Google Ads). */
    private function proveedores(): void
    {
        Http::fake(function (Pedido $p) {
            $u = parse_url($p->url());
            $ruta = $u['path'] ?? '';
            if ($this->falla) {
                return Http::response(['error' => ['message' => '(#200) Ad account owner has NOT grant ads_management or ads_read permission', 'code' => 200]], 400);
            }

            return match (true) {
                $ruta === '/2010-04-01/Accounts/'.self::SID.'.json' => Http::response(['sid' => self::SID, 'status' => 'active']),
                str_starts_with($ruta, '/2010-04-01/Accounts/'.self::SID.'/Recordings/RE') => Http::response('ID3-audio-de-prueba', 200, ['Content-Type' => 'audio/mpeg']),
                $ruta === '/2010-04-01/Accounts/'.self::SID.'/Calls.json' => Http::response(['sid' => 'CA'.bin2hex(random_bytes(16)), 'status' => 'queued'], 201),
                $ruta === '/open_api/v1.3/business/message/send/' => Http::response(['code' => 0, 'message' => 'OK', 'data' => ['message_id' => 'msg.'.bin2hex(random_bytes(12))]]),
                $ruta === '/open_api/v1.3/report/integrated/get/' => Http::response(['code' => 0, 'message' => 'OK', 'data' => [
                    'list' => [['dimensions' => ['ad_id' => '1790000000000001'], 'metrics' => ['campaign_id' => '1780000000000001', 'spend' => '7.50', 'impressions' => '900', 'clicks' => '15', 'conversion' => '2']]],
                    'page_info' => ['page' => 1, 'total_page' => 1, 'total_number' => 1]]]),
                $ruta === '/v23.0/act_1234567890123/insights' => Http::response(['data' => [
                    ['campaign_id' => '23850000000001', 'ad_id' => '120210000000001', 'spend' => '12.34', 'impressions' => '1000', 'clicks' => '20',
                        'actions' => [['action_type' => 'lead', 'value' => '3'], ['action_type' => 'purchase', 'value' => '1']]],
                    ['campaign_id' => '23850000000001', 'ad_id' => '120219999999999', 'spend' => '5.00', 'impressions' => '400', 'clicks' => '6'],
                ]]),
                $ruta === '/token' => Http::response(['access_token' => 'ya29.acceso-de-prueba', 'expires_in' => 3599, 'token_type' => 'Bearer']),
                $ruta === '/v22/customers/1234567890/googleAds:search' => Http::response(['results' => [
                    ['campaign' => ['id' => '20000000001'], 'adGroupAd' => ['ad' => ['id' => '700000000001']], 'metrics' => ['costMicros' => '25500000', 'impressions' => '3000', 'clicks' => '45', 'conversions' => 4.0]],
                ]]),
                default => Http::response(['message' => 'No encontrado'], 404),
            };
        });
    }

    /** Telefonía encendida y en vivo con Twilio: conector activo, Account SID, Auth Token y la URL de avisos. */
    private function prepararTwilio(): array
    {
        foreach (['CARRIER_FORWARDING', 'SIGNED_POLICY'] as $p) {
            $this->como(self::GERENTE)->postJson("/api/v1/plt/modulos/tel/pasos/{$p}", ['notes' => 'Constancia archivada en la carpeta de Telefonía'])->assertOk();
        }
        $this->como(self::GERENTE)->putJson('/api/v1/plt/modulos/TEL', ['enabled' => true, 'reason' => 'Central lista para las vendedoras'])->assertOk();
        $this->tokens = [];
        $c = $this->conector('TEL-TWILIO');
        $this->enEmpresa(fn () => DB::table('integration_connectors')->where('id', $c->id)->update(['status' => 'ACTIVE']));
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$c->id}/configuracion", ['config' => ['account_sid' => 'AC123']])->assertStatus(422);
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$c->id}/configuracion", ['config' => ['account_sid' => self::SID]])->assertOk();
        $this->credencial($c->id, 'auth_token', self::AUTH);
        $base = collect($this->como(self::ADMIN)->getJson('/api/v1/tel/ajustes')->json())->only(['provider', 'connector_id', 'recording_enabled', 'recording_notice_text', 'ring_strategy',
            'retention_days', 'callback_due_minutes', 'ring_timeout_s', 'transcription_enabled', 'outbound_registered_only', 'tarifas'])->all();
        $this->como(self::ADMIN)->putJson('/api/v1/tel/ajustes', ['provider' => 'TWILIO', 'connector_id' => $c->id] + $base)->assertOk();
        $this->como(self::ADMIN)->postJson('/api/v1/tel/activacion/en-vivo')->assertOk();
        $token = $this->enEmpresa(fn () => DB::table('webhook_endpoints')->where('connector_id', $c->id)->where('status', 'ACTIVE')->value('token'));

        return [$c, $token];
    }

    /** Aviso de Twilio firmado (o con otra firma) a /api/hooks/{token}/twilio/{evento}. */
    private function twilio(string $token, string $evento, array $params, array $query = [], ?string $clave = self::AUTH): \Illuminate\Testing\TestResponse
    {
        $q = $query ? '?'.http_build_query($query) : '';
        $firma = $clave ? Twilio::firma(Webhooks::url($token).'/twilio/'.$evento.$q, $params, $clave) : null;

        return $this->call('POST', "/api/hooks/{$token}/twilio/{$evento}{$q}", $params, [], [], array_filter(['HTTP_X_TWILIO_SIGNATURE' => $firma]));
    }

    public function test_twilio_entrante_menu_suena_el_grupo_se_atiende_y_se_guarda_la_grabacion(): void
    {
        $this->travelTo(Carbon::parse('2026-11-23 10:00', 'America/Lima'));   // lunes, en horario
        $this->proveedores();
        [$c, $token] = $this->prepararTwilio();
        $this->assertTrue($this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$c->id}/probar")->assertOk()->json('resultado.ok'));
        $sid = 'CA'.str_repeat('a1', 16);
        $p = ['CallSid' => $sid, 'AccountSid' => self::SID, 'From' => '+51911222333', 'To' => '+5117085500', 'CallStatus' => 'ringing', 'Direction' => 'inbound'];

        // Sin firma o con otra clave: rechazado, sin tocar Telefonía.
        $this->twilio($token, 'voz', $p, [], null)->assertStatus(401);
        $this->twilio($token, 'voz', $p, [], 'otra_clave_cualquiera')->assertStatus(401);
        $this->twilio('NoExisteEsteToken1234567', 'voz', $p)->assertNotFound();

        // El menú: saludo con las opciones; el dígito vuelve al mismo aviso.
        $r = $this->twilio($token, 'voz', $p)->assertOk();
        $this->assertStringStartsWith('text/xml', $r->headers->get('Content-Type'));
        $this->assertStringContainsString('<Gather numDigits="1"', $r->getContent());
        $this->assertStringContainsString('Para Don Guando marca 1', $r->getContent());

        // Marca 1: aviso de grabación y suena el grupo de Don Guando en el celular de cada vendedora.
        $x = $this->twilio($token, 'voz', $p + ['Digits' => '1'])->assertOk()->getContent();
        $this->assertStringContainsString('Gracias por llamar. Esta llamada puede ser grabada', $x);
        $this->assertStringContainsString('record="record-from-answer"', $x);
        $this->assertStringContainsString('<Number', $x);
        $this->assertStringContainsString('+51991214844', $x, 'Suena el celular de Ana');
        $llamada = $this->enEmpresa(fn () => DB::table('tel_calls')->where('provider_call_id', $sid)->first());
        $this->assertSame(['RINGING', 'INBOUND', 1, true], [$llamada->status, $llamada->direction, $llamada->menu_option, (bool) $llamada->notice_played]);
        $this->assertNotNull($llamada->lead_id, 'Número desconocido: lead nuevo con origen teléfono');
        // Twilio reintenta el mismo aviso: no se registra otra llamada.
        $this->twilio($token, 'voz', $p + ['Digits' => '1'])->assertOk();
        $this->assertSame(1, $this->enEmpresa(fn () => DB::table('tel_calls')->where('provider_call_id', $sid)->count()));

        // Contesta Ana, termina a los 95 segundos y llega la grabación.
        $this->twilio($token, 'contesto', ['CallSid' => 'CA'.str_repeat('b2', 16), 'CallStatus' => 'in-progress'], ['call' => $llamada->id, 'agente' => $this->id(self::A)])->assertOk();
        $this->twilio($token, 'estado', $p + ['DialCallStatus' => 'completed', 'DialCallDuration' => '95'], ['call' => $llamada->id])->assertOk();
        $this->twilio($token, 'grabacion', ['CallSid' => $sid, 'RecordingSid' => 'RE'.str_repeat('c3', 16), 'RecordingStatus' => 'completed', 'RecordingDuration' => '95'],
            ['call' => $llamada->id])->assertOk();
        $this->enEmpresa(function () use ($llamada) {
            $l = DB::table('tel_calls')->where('id', $llamada->id)->first();
            $this->assertSame(['COMPLETED', 95, $this->id_sin(self::A)], [$l->status, (int) $l->duration_seconds, $l->user_id]);
            $this->assertGreaterThan(0, (float) $l->cost_usd);
            $g = DB::table('tel_recordings')->where('call_id', $llamada->id)->first();
            $this->assertSame(['RE'.str_repeat('c3', 16), 95, 'AVAILABLE'], [$g->provider_recording_id, (int) $g->duration_seconds, $g->status]);
            $this->assertGreaterThanOrEqual(5, DB::table('webhook_events as w')->join('integration_connectors as i', 'i.id', '=', 'w.connector_id')
                ->where('i.code', 'TEL-TWILIO')->where('w.status', 'PROCESSED')->count(), 'Cada aviso queda en la bitácora de webhooks');
            $this->assertSame(2, DB::table('webhook_events as w')->join('integration_connectors as i', 'i.id', '=', 'w.connector_id')
                ->where('i.code', 'TEL-TWILIO')->where('w.status', 'REJECTED')->count());
        });

        // Escuchar: enlace firmado y temporal que trae el audio de Twilio; queda en la bitácora de escuchas.
        $gid = $this->enEmpresa(fn () => DB::table('tel_recordings')->where('call_id', $llamada->id)->value('id'));
        $e = $this->como(self::SUPERVISORA)->postJson("/api/v1/tel/grabaciones/{$gid}/acceso", ['accion' => 'PLAY'])->assertOk();
        $this->assertStringStartsWith('/api/v1/tel/audio/'.$gid, $e->json('url'));
        $this->assertFalse($e->json('prueba'));
        $audio = $this->get($e->json('url'))->assertOk();
        $this->assertSame(['audio/mpeg', 'ID3-audio-de-prueba'], [$audio->headers->get('Content-Type'), $audio->getContent()]);
        $this->assertStringContainsString('private', (string) $audio->headers->get('Cache-Control'));
        $this->get('/api/v1/tel/audio/'.$gid.'?e=x&d=0')->assertForbidden();   // sin firma válida
        $this->assertTrue($this->enEmpresa(fn () => DB::table('tel_recording_access_log')->where('recording_id', $gid)->where('action', 'PLAY')->exists()));
    }

    public function test_twilio_perdida_deja_tarea_de_devolver_y_fuera_de_horario_cuelga_con_aviso(): void
    {
        $this->travelTo(Carbon::parse('2026-11-23 11:00', 'America/Lima'));
        $this->proveedores();
        [, $token] = $this->prepararTwilio();
        $sid = 'CA'.str_repeat('d4', 16);
        $p = ['CallSid' => $sid, 'AccountSid' => self::SID, 'From' => '+51922333444', 'To' => '+5117085500'];
        $this->twilio($token, 'voz', $p + ['Digits' => '5'])->assertOk();
        $id = $this->enEmpresa(fn () => DB::table('tel_calls')->where('provider_call_id', $sid)->value('id'));
        $x = $this->twilio($token, 'estado', $p + ['DialCallStatus' => 'no-answer', 'DialCallDuration' => '0'], ['call' => $id])->assertOk()->getContent();
        $this->assertStringContainsString('Te devolveremos la llamada', $x);
        $this->enEmpresa(function () use ($id) {
            $this->assertSame('NO_ANSWER', DB::table('tel_calls')->where('id', $id)->value('status'));
            $this->assertTrue(DB::table('crm_tasks')->where('call_id', $id)->where('task_type', 'CALLBACK')->where('status', 'OPEN')->exists());
        });

        // Domingo en la noche: fuera de horario, tarea de devolver y se cuelga con el aviso.
        $this->travelTo(Carbon::parse('2026-11-22 22:00', 'America/Lima'));
        $sid2 = 'CA'.str_repeat('e5', 16);
        $x = $this->twilio($token, 'voz', ['CallSid' => $sid2, 'AccountSid' => self::SID, 'From' => '+51922333555', 'To' => '+5117085500'])->assertOk()->getContent();
        $this->assertStringContainsString('fuera de horario', $x);
        $this->assertStringContainsString('<Hangup/>', $x);
        $this->enEmpresa(function () use ($sid2) {
            $l = DB::table('tel_calls')->where('provider_call_id', $sid2)->first();
            $this->assertSame('MISSED', $l->status);
            $this->assertTrue(DB::table('crm_tasks')->where('call_id', $l->id)->where('status', 'OPEN')->exists());
        });
    }

    public function test_twilio_saliente_llama_primero_a_la_vendedora_y_marca_al_cliente_con_el_numero_de_la_marca(): void
    {
        $this->travelTo(Carbon::parse('2026-11-23 10:00', 'America/Lima'));
        $this->proveedores();
        [, $token] = $this->prepararTwilio();
        $o = $this->enEmpresa(function () {
            $m5 = DB::table('brands')->where('name', 'like', 'Marca 5%')->value('id');

            return DB::table('sales_orders as o')->join('customers as c', 'c.id', '=', 'o.customer_id')->where('o.brand_id', $m5)->where('c.phone', 'like', '+519%')
                ->orderByDesc('o.created_at')->first(['o.id', 'o.customer_id', 'o.contact_phone', 'c.phone']);
        });
        $l = $this->como(self::E)->postJson('/api/v1/tel/llamadas', ['order_id' => $o->id])->assertCreated();
        $this->assertSame(['RINGING', false], [$l->json('status'), $l->json('simulador')]);
        $this->assertMatchesRegularExpression('/^CA[0-9a-f]{32}$/', $l->json('provider_call_id'));
        Http::assertSent(fn (Pedido $p) => $p->url() === 'https://api.twilio.com/2010-04-01/Accounts/'.self::SID.'/Calls.json'
            && $p->hasHeader('Authorization', 'Basic '.base64_encode(self::SID.':'.self::AUTH))
            && $p['To'] === '+51991229688' && $p['From'] === '+51987650950' && str_contains($p['Url'], '/twilio/saliente?call='.$l->json('id')));

        // Elena contesta: se marca al cliente con el número de la marca y el cliente oye el aviso antes de conectarse.
        $x = $this->twilio($token, 'saliente', ['CallSid' => $l->json('provider_call_id'), 'CallStatus' => 'in-progress'], ['call' => $l->json('id')])->assertOk()->getContent();
        $this->assertStringContainsString('callerId="+51987650950"', $x);
        $this->assertStringContainsString('/twilio/aviso?call='.$l->json('id'), $x);
        $this->assertStringContainsString('>'.$l->json('to_e164').'</Number>', $x);
        $aviso = $this->twilio($token, 'aviso', ['CallSid' => 'CA'.str_repeat('f6', 16)], ['call' => $l->json('id')])->assertOk()->getContent();
        $this->assertStringContainsString('puede ser grabada', $aviso);
        $this->twilio($token, 'estado', ['CallSid' => $l->json('provider_call_id'), 'DialCallStatus' => 'completed', 'DialCallDuration' => '60'], ['call' => $l->json('id')])->assertOk();
        $v = $this->como(self::E)->getJson('/api/v1/tel/llamadas/'.$l->json('id'))->assertOk();
        $this->assertSame(['COMPLETED', 60], [$v->json('status'), $v->json('duration_seconds')]);

        // Sin celular en su ficha, Twilio no tiene a quién llamar primero.
        $this->enEmpresa(fn () => DB::table('employees')->where('id', DB::table('users')->where('email', self::E)->value('employee_id'))->update(['phone' => null]));
        $this->como(self::E)->postJson('/api/v1/tel/llamadas', ['order_id' => $o->id])->assertStatus(422)->assertJsonPath('code', 'RN-TEL-05');
    }

    public function test_tiktok_recibe_con_firma_y_responde_a_la_conversacion(): void
    {
        $this->proveedores();
        $c = $this->enEmpresa(function () {
            $id = DB::table('integration_connectors')->insertGetId(['code' => 'TT-REAL', 'name' => 'TikTok real', 'kind' => 'MESSAGING', 'interface' => 'MessagingProvider',
                'provider' => 'TIKTOK', 'adapter' => 'TikTokMessagingAdapter', 'environment' => 'PRODUCTION', 'owner_module' => 'CRM', 'status' => 'ACTIVE', 'config' => '{}',
                'consecutive_failures' => 0, 'errors' => '[]', 'latency_ms' => 0, 'created_at' => now(), 'updated_at' => now()], 'id');

            return DB::table('integration_connectors')->where('id', $id)->first();
        });
        $this->credencial($c->id, 'access_token', 'act.tiktok-de-prueba-0123456789');
        $marca = $this->enEmpresa(fn () => DB::table('brands')->where('name', 'Don Guando')->value('id'));
        $canal = $this->como(self::ADMIN)->postJson('/api/v1/crm/canales', ['kind' => 'TIKTOK', 'number' => '@dg.prueba', 'display_name' => 'TikTok Don Guando', 'connection_mode' => 'DM_API',
            'external_id' => 'biz-7123456789', 'brand_id' => $marca, 'connector_id' => $c->id, 'assignment_mode' => 'SHIFT_ROUND_ROBIN', 'status' => 'ACTIVE',
            'recording_notice_text' => 'Esta conversación queda registrada (Ley 29733).'])->assertCreated()->json('id');
        $m = $this->como(self::ADMIN)->postJson("/api/v1/crm/canales/{$canal}/miembros", ['user_id' => $this->id(self::A)])->assertCreated()->json('id');
        $this->como(self::ADMIN)->putJson("/api/v1/crm/miembros/{$m}/turnos", ['turnos' => array_map(fn ($d) => ['weekday' => $d, 'from' => '00:00', 'to' => '23:59'], range(1, 7))])->assertOk();
        $this->como(self::A)->postJson('/api/v1/crm/mi-estado', ['estado' => 'ONLINE'])->assertOk();

        $token = 'TikTokPrueba'.bin2hex(random_bytes(10));
        $secreto = 'tiktok_app_secret_0123456789';
        $this->enEmpresa(fn () => DB::table('webhook_endpoints')->insert(['connector_id' => $c->id, 'name' => 'TikTok real', 'owner_module' => 'CRM', 'token' => $token,
            'url' => "/api/hooks/{$token}", 'signature_scheme' => 'HMAC_SHA256', 'secret_enc' => 'enc:v2:'.Crypt::encryptString($secreto), 'status' => 'ACTIVE', 'received_count' => 0,
            'created_at' => now(), 'updated_at' => now()]));
        $conversacion = 'conv_'.str_repeat('9a', 30);   // más de 40 caracteres
        $cuerpo = json_encode(['client_key' => 'aw123', 'event' => 'im_receive_msg', 'create_time' => now()->timestamp, 'user_openid' => 'biz-7123456789',
            'content' => json_encode(['business_id' => 'biz-7123456789', 'conversation_id' => $conversacion, 'message_id' => 'tt-msg-0001', 'type' => 'text',
                'text' => ['body' => 'Hola, vi su video del asado, ¿precio de la tira?'], 'from_user' => ['id' => 'user-555', 'role' => 'PERSONAL_ACCOUNT'], 'timestamp' => now()->getTimestampMs()])]);
        $t = (string) now()->timestamp;
        $this->call('POST', "/api/hooks/{$token}", [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_TIKTOK_SIGNATURE' => "t={$t},s=".hash_hmac('sha256', "{$t}.{$cuerpo}", $secreto)], $cuerpo)
            ->assertOk()->assertJsonPath('status', 'PROCESSED');
        $this->call('POST', "/api/hooks/{$token}", [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_TIKTOK_SIGNATURE' => "t={$t},s=".hash_hmac('sha256', "{$t}.{$cuerpo}", 'otro')], $cuerpo)
            ->assertStatus(401);
        $cv = $this->enEmpresa(fn () => DB::table('conversation_messages')->where('external_id', 'tt-msg-0001')->value('conversation_id'));
        $this->assertNotNull($cv);

        $r = $this->como(self::A)->postJson("/api/v1/crm/conversaciones/{$cv}/mensajes", ['texto' => 'La tira de asado está a S/ 42 el kilo.'])->assertCreated();
        $this->assertSame('QUEUED', $r->json('mensaje.estado'));
        $this->enEmpresa(fn () => Salientes::procesar(true));
        Http::assertSent(fn (Pedido $p) => $p->url() === 'https://business-api.tiktok.com/open_api/v1.3/business/message/send/'
            && $p->hasHeader('Access-Token', 'act.tiktok-de-prueba-0123456789') && $p['business_id'] === 'biz-7123456789' && $p['recipient'] === $conversacion
            && $p['message_type'] === 'TEXT' && $p['text'] === ['body' => 'La tira de asado está a S/ 42 el kilo.']);
        $this->assertStringStartsWith('msg.', (string) $this->enEmpresa(fn () => DB::table('outbox_messages')->where('ref', $r->json('mensaje.id'))->value('provider_ref')));
    }

    public function test_gasto_de_anuncios_de_meta_google_y_tiktok_por_sus_apis(): void
    {
        $this->travelTo(Carbon::parse('2026-11-23 09:00', 'America/Lima'));
        $this->proveedores();
        $meta = $this->conector('META-ADS');
        $google = $this->conector('GADS');
        $tiktok = $this->conector('TT-ADS');
        $this->credencial($meta->id, 'access_token', 'EAAG-token-meta-ads');
        foreach (['developer_token' => 'dev-token-google', 'client_id' => 'cliente.apps.googleusercontent.com', 'client_secret' => 'secreto-oauth', 'refresh_token' => '1//refresh-de-prueba'] as $k => $v) {
            $this->credencial($google->id, $k, $v);
        }
        $this->credencial($tiktok->id, 'access_token', 'tiktok-ads-token');

        // La ficha dice qué pide cada plataforma, y la configuración se valida y normaliza.
        $f = $this->como(self::ADMIN)->getJson("/api/v1/int/conectores/{$google->id}")->assertOk();
        $this->assertSame(['developer_token', 'client_id', 'client_secret', 'refresh_token'], array_column($f->json('requisitos.credenciales'), 'name'));
        $this->assertSame([true, true, true, true], array_column($f->json('requisitos.credenciales'), 'cargada'));
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$google->id}/configuracion", ['config' => ['login_customer_id' => '12-34']])->assertStatus(422);
        $g = $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$google->id}/configuracion", ['config' => ['login_customer_id' => '111-222-3333']])->assertOk();
        $this->assertSame('1112223333', $g->json('config.login_customer_id'));

        // Cada cuenta con su identificador real y un anuncio con su id de la plataforma.
        [$cm, $cg, $ct, $am, $ag, $at] = $this->enEmpresa(function () {
            $cuenta = fn ($ext) => DB::table('ad_accounts')->where('external_id', $ext)->first();
            $cm = $cuenta('ME-DG-100271');
            $cg = $cuenta('GO-DG-100271');
            $ct = $cuenta('TI-DG-100271');
            DB::table('ad_accounts')->where('id', $cm->id)->update(['external_id' => 'act_1234567890123']);
            DB::table('ad_accounts')->where('id', $cg->id)->update(['external_id' => '123-456-7890']);
            DB::table('ad_accounts')->where('id', $ct->id)->update(['external_id' => '7012345678901234567']);
            $anuncio = fn ($acc, $ext) => tap(DB::table('ad_ads as a')->join('ad_campaigns as c', 'c.id', '=', 'a.campaign_id')->where('c.account_id', $acc)->orderBy('a.code')->value('a.id'),
                fn ($id) => DB::table('ad_ads')->where('id', $id)->update(['external_id' => $ext]));

            return [$cm, $cg, $ct, $anuncio($cm->id, '120210000000001'), $anuncio($cg->id, '700000000001'), $anuncio($ct->id, '1790000000000001')];
        });

        $dia = '2026-11-20';
        $this->enEmpresa(function () use ($cm, $cg, $ct, $am, $ag, $at, $dia) {
            $rm = Publicidad::importarRango($cm->id, $dia, $dia);
            $this->assertSame('PARTIAL', $rm->status, 'Un anuncio con gasto en Meta no está cargado');
            $this->assertStringContainsString('120219999999999', $rm->error);
            $sm = DB::table('ad_spend_daily')->where('ad_id', $am)->where('spend_date', $dia)->first();
            $this->assertSame([12.34, 1000, 20, 3.0, 1.0], [(float) $sm->spend, (int) $sm->impressions, (int) $sm->clicks, (float) $sm->platform_leads, (float) $sm->platform_conversions]);

            $this->assertSame('OK', Publicidad::importarRango($cg->id, $dia, $dia)->status);
            $this->assertSame(25.5, (float) DB::table('ad_spend_daily')->where('ad_id', $ag)->where('spend_date', $dia)->value('spend'));
            $this->assertSame('OK', Publicidad::importarRango($ct->id, $dia, $dia)->status);
            $this->assertSame(7.5, (float) DB::table('ad_spend_daily')->where('ad_id', $at)->where('spend_date', $dia)->value('spend'));
        });
        Http::assertSent(fn (Pedido $p) => str_starts_with($p->url(), 'https://googleads.googleapis.com/v22/customers/1234567890/googleAds:search')
            && $p->hasHeader('developer-token', 'dev-token-google') && $p->hasHeader('login-customer-id', '1112223333') && $p->hasHeader('Authorization', 'Bearer ya29.acceso-de-prueba')
            && str_contains($p['query'], "segments.date = '2026-11-20'"));
        Http::assertSent(fn (Pedido $p) => str_starts_with($p->url(), 'https://business-api.tiktok.com/open_api/v1.3/report/integrated/get/')
            && $p->hasHeader('Access-Token', 'tiktok-ads-token') && str_contains($p->url(), 'advertiser_id=7012345678901234567'));

        // Meta rechaza la consulta: la corrida queda fallida con el error en palabras y el conector lo cuenta.
        $this->falla = true;
        $this->enEmpresa(function () use ($cm, $meta) {
            $r = Publicidad::importarRango($cm->id, '2026-11-21', '2026-11-21');
            $this->assertSame('FAILED', $r->status);
            $this->assertStringContainsString('Meta 200', $r->error);
            $this->assertGreaterThanOrEqual(1, (int) DB::table('integration_connectors')->where('id', $meta->id)->value('consecutive_failures'));
        });
        $this->falla = false;

        // Corrida programada desde Integraciones (INT-08) con el conector de TikTok: la cuenta con su id real se importa;
        // las de la demo, con identificadores que no son de TikTok, fallan diciendo por qué.
        $c = $this->como(self::ADMIN)->postJson('/api/v1/int/corridas', ['job' => 'ADS_SPEND_IMPORT', 'connector_id' => $tiktok->id])->assertCreated();
        $this->assertSame(['PARTIAL', 1], [$c->json('status'), $c->json('items_ok')]);
        $this->assertStringContainsString('ID de anunciante', $c->json('detail'));
    }

    /** Dentro de un enEmpresa ya abierto. */
    private function id_sin(string $email): string
    {
        return (string) DB::table('users')->where('email', $email)->value('id');
    }
}
