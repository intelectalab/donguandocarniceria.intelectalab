<?php

namespace App\Modulos\Crm\Services;

use App\Support\Events;
use App\Support\Params;
use App\Support\RuleError;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Mensajes que llegan (RN-CRM-02, 10, 11, 12 y 21).
 *
 *  - Un número desconocido se busca como cliente por su celular (E.164); si no existe, se crea un lead (no un cliente).
 *  - Los mensajes de grupos no se sincronizan con la coexistencia: se descartan y se cuentan en el número.
 *  - Si el primer mensaje trae el «referral» de un anuncio de clic a WhatsApp, la conversación queda «por anuncio» y abre
 *    la ventana gratuita de 72 h. Un código de anuncio en el texto (DG-A12) también se reconoce.
 *  - El primer mensaje de un contacto nuevo recibe el aviso de registro del número (Ley 29733) y queda en sus
 *    consentimientos; si no, una conversación nueva recibe el saludo automático. «BAJA» registra la baja de marketing.
 *  - El chat sin asignar va a la vendedora que corresponde (Equipos::elegir); si nadie cumple, queda en cola.
 */
class Recepcion
{
    /** Tipos que la coexistencia no entrega: se guardan como «mensaje no disponible». */
    private const NO_DISPONIBLES = ['VIEW_ONCE', 'LIVE_LOCATION', 'EPHEMERAL'];

    private const TIPOS = ['TEXT', 'IMAGE', 'AUDIO', 'DOCUMENT', 'LOCATION', 'STICKER', 'VIDEO'];

    /**
     * @param  array{channel_id: string, from: string, name?: ?string, text?: ?string, type?: string, external_id?: ?string, referral?: ?array, at?: ?Carbon, media?: ?array, group?: bool, transcript?: ?string}  $o
     * @return array{conversation_id: ?string, message_id: ?string, discarded?: bool, duplicate?: bool, lead_id?: ?string, assigned?: ?string}
     */
    public static function recibir(array $o): array
    {
        $ch = DB::table('messaging_channels')->where('id', $o['channel_id'])->first() ?? RuleError::fail('RN-CRM-01', 'Número o cuenta no conectado.');
        if ($ch->connection_mode === 'NOT_AVAILABLE') {
            RuleError::fail('RN-CRM-06', "{$ch->display_name} no está disponible para la cuenta peruana: los anuncios de TikTok llevan a WhatsApp con código.");
        }
        if ($ch->connection_mode === 'APP_ONLY') {
            RuleError::fail('RN-CRM-01', "{$ch->display_name} está en «solo app»: no está integrado y los pedidos se registran a mano.");
        }
        if (! empty($o['group'])) {
            DB::table('messaging_channels')->where('id', $ch->id)->increment('group_msgs_discarded');

            return ['conversation_id' => null, 'message_id' => null, 'discarded' => true];
        }
        if (! empty($o['external_id']) && ($ya = DB::table('conversation_messages')->where('external_id', $o['external_id'])->first(['id', 'conversation_id']))) {
            return ['conversation_id' => $ya->conversation_id, 'message_id' => $ya->id, 'duplicate' => true];
        }
        $de = trim((string) $o['from']);
        if ($ch->kind === 'WHATSAPP') {
            $de = '+'.ltrim(preg_replace('/[^\d+]/', '', $de), '+');
            if (! preg_match('/^\+[1-9]\d{7,14}$/', $de)) {
                RuleError::fail('RN-CRM-10', 'El número del cliente no es válido.');
            }
        }
        $at = $o['at'] ?? now();
        $tipo = strtoupper((string) ($o['type'] ?? 'TEXT'));
        $texto = isset($o['text']) ? mb_substr(trim((string) $o['text']), 0, 4096) : null;

        $r = DB::transaction(function () use ($ch, $o, $de, $at, $tipo, $texto) {
            // Contacto: cliente por celular o lead (RN-CRM-10).
            $contacto = DB::table('channel_contacts')->where('provider', $ch->kind)->where('external_user_id', $de)->lockForUpdate()->first();
            $nuevo = ! $contacto;
            $lead = null;
            if ($nuevo) {
                $cliente = $ch->kind === 'WHATSAPP' ? DB::table('customers')->where('phone', $de)->first(['id', 'full_name']) : null;
                if (! $cliente) {
                    $lead = DB::table('leads')->insertGetId(['brand_id' => $ch->brand_id, 'channel_id' => $ch->id, 'full_name' => self::nombre($o['name'] ?? null) ?? $de,
                        'phone' => $ch->kind === 'WHATSAPP' ? $de : null, 'source' => $ch->kind, 'status' => 'NEW', 'first_contact_at' => $at, 'created_at' => now(), 'updated_at' => now()], 'id');
                    Events::emit('lead.created', 'leads', $lead, ['channel' => $ch->id]);
                }
                $cid = DB::table('channel_contacts')->insertGetId(['provider' => $ch->kind, 'external_user_id' => $de, 'display_name' => self::nombre($o['name'] ?? null) ?? $cliente?->full_name ?? $de,
                    'phone' => $ch->kind === 'WHATSAPP' ? $de : null, 'customer_id' => $cliente?->id, 'lead_id' => $lead, 'blocked' => false, 'created_at' => now(), 'updated_at' => now()], 'id');
                $contacto = DB::table('channel_contacts')->where('id', $cid)->first();
            } elseif ($contacto->lead_id) {
                $lead = $contacto->lead_id;
            }

            // Conversación abierta del contacto en este número, o una nueva.
            $cv = DB::table('conversations')->where('channel_id', $ch->id)->where('contact_id', $contacto->id)->where('status', '<>', 'CLOSED')->lockForUpdate()->first();
            $referral = $o['referral'] ?? null;
            $codigo = $referral['ad_code'] ?? self::codigoEnTexto($texto);
            $anuncio = $codigo ? DB::table('ad_ads')->where(fn ($q) => $q->whereRaw('upper(code) = ?', [strtoupper($codigo)])->orWhereRaw('upper(tracking_code) = ?', [strtoupper($codigo)]))->value('id') : null;
            $creada = ! $cv;
            if ($creada) {
                $entrada = $referral ? 'CTWA_AD' : ($ch->kind === 'TIKTOK' ? 'TIKTOK_DM' : ($codigo ? 'TRACKING_CODE' : 'ORGANIC'));
                $id = DB::table('conversations')->insertGetId([
                    'channel_id' => $ch->id, 'contact_id' => $contacto->id, 'brand_id' => $ch->brand_id, 'customer_id' => $contacto->customer_id, 'lead_id' => $contacto->lead_id,
                    'status' => 'OPEN', 'entry_point' => $entrada, 'ad_id' => $anuncio, 'ad_code' => $codigo ? mb_substr(strtoupper($codigo), 0, 40) : null, 'opened_at' => $at,
                    'outbound_since_inbound' => 0, 'tags' => '[]', 'internal_notes' => '[]', 'last_inbound_at' => $at,
                    'service_window_expires_at' => $at->copy()->addHours(Mensajes::horasVentana($ch->kind)),
                    'free_entry_expires_at' => $entrada === 'CTWA_AD' ? $at->copy()->addHours((int) (Params::get('crm_wa_ctwa_free_hours') ?? 72)) : null,
                    'created_at' => now(), 'updated_at' => now(),
                ], 'id');
                if ($lead && $codigo) {
                    DB::table('leads')->where('id', $lead)->whereNull('ad_code')->update(['ad_code' => mb_substr(strtoupper($codigo), 0, 40), 'ad_id' => $anuncio, 'updated_at' => now()]);
                }
                $cv = DB::table('conversations')->where('id', $id)->first();
            } elseif ($referral && $cv->entry_point !== 'CTWA_AD') {
                // El referral de un anuncio gana a cualquier otra entrada (RN-CRM-12).
                DB::table('conversations')->where('id', $cv->id)->update(['entry_point' => 'CTWA_AD', 'ad_code' => $codigo ? mb_substr(strtoupper($codigo), 0, 40) : $cv->ad_code, 'ad_id' => $anuncio ?? $cv->ad_id,
                    'free_entry_expires_at' => $at->copy()->addHours((int) (Params::get('crm_wa_ctwa_free_hours') ?? 72)), 'updated_at' => now()]);
            }

            $noDisponible = in_array($tipo, self::NO_DISPONIBLES, true);
            $mid = DB::table('conversation_messages')->insertGetId([
                'conversation_id' => $cv->id, 'channel_id' => $ch->id, 'brand_id' => $cv->brand_id, 'direction' => 'IN', 'origin' => 'API',
                'msg_type' => $noDisponible ? 'UNSUPPORTED' : (in_array($tipo, self::TIPOS, true) ? $tipo : 'TEXT'), 'body' => $noDisponible ? null : $texto,
                'media' => isset($o['media']) ? json_encode($o['media'], JSON_UNESCAPED_UNICODE) : null, 'referral' => $referral ? json_encode($referral, JSON_UNESCAPED_UNICODE) : null,
                'unsupported_kind' => $noDisponible ? $tipo : null, 'sent_at' => isset($o['at']) ? $at : DB::raw('clock_timestamp()'), 'cost' => 0,
                'external_id' => $o['external_id'] ?? 'crm-in-'.bin2hex(random_bytes(10)), 'created_at' => now(),
            ], 'id');
            if (! empty($o['transcript'])) {
                DB::table('message_transcripts')->insert(['message_id' => $mid, 'provider' => 'PROVEEDOR', 'language' => 'es', 'transcript' => mb_substr((string) $o['transcript'], 0, 4000), 'created_at' => now()]);
            }
            DB::table('conversations')->where('id', $cv->id)->update([
                'last_inbound_at' => $at, 'outbound_since_inbound' => 0, 'status' => 'OPEN', 'updated_at' => now(),
                'service_window_expires_at' => $at->copy()->addHours(Mensajes::horasVentana($ch->kind)),
            ]);

            return ['cv' => $cv->id, 'mid' => $mid, 'nuevo' => $nuevo, 'creada' => $creada, 'contacto' => $contacto, 'lead' => $lead];
        });

        $cv = Conversaciones::fila($r['cv']);
        // Aviso de registro (contacto nuevo) o saludo (conversación nueva).
        if ($r['nuevo'] && $ch->recording_notice_text) {
            $aviso = Mensajes::salir($cv, $ch, ['body' => $ch->recording_notice_text, 'msg_type' => 'TEXT', 'category' => 'SERVICE', 'origin' => 'SYSTEM']);
            DB::table('contact_consents')->insert(['contact_id' => $r['contacto']->id, 'customer_id' => $r['contacto']->customer_id, 'purpose' => 'RECORDING_NOTICE', 'granted' => true,
                'channel' => $ch->kind, 'evidence_message_id' => $aviso['id'], 'evidence_text' => 'Aviso automático al primer mensaje', 'recorded_at' => DB::raw('clock_timestamp()'), 'brand_id' => $ch->brand_id,
                'recorded_by' => 'Sistema', 'source' => 'AUTO', 'created_at' => now()]);
        } elseif ($r['creada'] && $ch->auto_greeting) {
            Mensajes::salir($cv, $ch, ['body' => $ch->auto_greeting, 'msg_type' => 'TEXT', 'category' => 'SERVICE', 'origin' => 'SYSTEM']);
        }
        if ($texto !== null && preg_match('/^\s*baja\s*[.!]?\s*$/iu', $texto)) {
            DB::table('contact_consents')->insert(['contact_id' => $r['contacto']->id, 'customer_id' => $r['contacto']->customer_id, 'purpose' => 'MARKETING', 'granted' => false,
                'channel' => $ch->kind, 'evidence_message_id' => $r['mid'], 'evidence_text' => 'Respondió BAJA', 'recorded_at' => DB::raw('clock_timestamp()'), 'brand_id' => $ch->brand_id,
                'recorded_by' => 'Cliente', 'source' => 'MESSAGE', 'created_at' => now()]);
        }
        $asignada = Conversaciones::fila($r['cv'])->assigned_user_id;
        if (! $asignada) {
            $asignada = Conversaciones::asignarAutomatico($r['cv']);
        }
        Events::emit('message.received', 'conversation_messages', $r['mid'], ['conversation' => $r['cv']]);

        return ['conversation_id' => $r['cv'], 'message_id' => $r['mid'], 'lead_id' => $r['lead'], 'assigned' => $asignada];
    }

    /** El cliente borró su mensaje: el original se conserva y queda el estado (RN-CRM-04). */
    public static function borradoPorCliente(string $externalId, ?Carbon $cuando = null): bool
    {
        $id = DB::table('conversation_messages')->where('external_id', $externalId)->where('direction', 'IN')->value('id');
        if (! $id || DB::table('message_status_events')->where('message_id', $id)->where('status', 'DELETED_BY_CUSTOMER')->exists()) {
            return false;
        }
        DB::table('message_status_events')->insert(['message_id' => $id, 'status' => 'DELETED_BY_CUSTOMER', 'occurred_at' => $cuando ?? now(), 'created_at' => now()]);

        return true;
    }

    /**
     * Alguien borró desde la app del celular de la empresa (coexistencia) un mensaje enviado: el original se conserva,
     * queda el estado y se levanta la alerta de control (RN-CRM-04 y 17). Lo llamará el adaptador del proveedor oficial.
     */
    public static function borradoEnApp(string $externalId, ?Carbon $cuando = null): ?string
    {
        $m = DB::table('conversation_messages')->where('external_id', $externalId)->where('direction', 'OUT')->first(['id', 'conversation_id', 'sender_user_id', 'body']);
        if (! $m || DB::table('message_status_events')->where('message_id', $m->id)->where('status', 'DELETED_IN_APP')->exists()) {
            return null;
        }
        DB::table('message_status_events')->insert(['message_id' => $m->id, 'status' => 'DELETED_IN_APP', 'occurred_at' => $cuando ?? now(), 'created_at' => now()]);
        $cv = Conversaciones::fila($m->conversation_id);

        return Control::senal('APP_DELETION', 'Mensaje borrado desde la app del celular', $m->sender_user_id ?? $cv->assigned_user_id, $m->body, $cv, $m->id);
    }

    /**
     * El número de la empresa al que va el aviso. Meta manda los avisos de todos los números de una app a una sola dirección,
     * así que manda el identificador del número (o el teléfono) y no el conector del webhook. Solo entre números del mismo
     * entorno: un webhook de prueba nunca escribe en un número real. null si es de un número que no está en el sistema.
     */
    private static function numeroDelAviso(object $conector, array $v): ?object
    {
        $propio = DB::table('messaging_channels')->where('connector_id', $conector->id)->where('kind', 'WHATSAPP')->first();
        $numeros = fn () => DB::table('messaging_channels as m')->join('integration_connectors as i', 'i.id', '=', 'm.connector_id')
            ->where('m.kind', 'WHATSAPP')->where('i.environment', $conector->environment)->select('m.*');
        $id = (string) ($v['metadata']['phone_number_id'] ?? '');
        if ($id !== '' && ($ch = $numeros()->where('m.external_id', $id)->first())) {
            return $ch;
        }
        $tel = preg_replace('/\D/', '', (string) ($v['metadata']['display_phone_number'] ?? $v['display_phone_number'] ?? ''));
        if ($tel !== '' && ($ch = $numeros()->where('m.number', '+'.$tel)->first())) {
            return $ch;
        }
        if (! $propio) {
            throw new \RuntimeException("El conector {$conector->code} no atiende ningún número de WhatsApp en CRM: enlázalo en Números y cuentas.");
        }
        // Es de otro número de la misma app que no está conectado aquí: no se le achaca a este.
        $real = fn (?string $x) => (bool) preg_match('/^\d{5,40}$/', (string) $x);

        return $real($id) && $real($propio->external_id) && $id !== $propio->external_id ? null : $propio;
    }

    /** Procesador del webhook de WhatsApp Cloud (lo instala CRM en INT). Lee mensajes y estados de cada cambio. */
    public static function webhookWhatsApp(array $cuerpo, object $conector, object $evento): string
    {
        $recibidos = 0;
        $estados = 0;
        $grupos = 0;
        $plantillas = 0;
        $ajenos = 0;
        foreach ($cuerpo['entry'] ?? [] as $entrada) {
            foreach ($entrada['changes'] ?? [] as $cambio) {
                $v = $cambio['value'] ?? [];
                $ch = self::numeroDelAviso($conector, $v);
                if (! $ch) {
                    $ajenos++;

                    continue;
                }
                // Aviso de Meta sobre una plantilla (aprobada, rechazada, pausada…).
                if (($cambio['field'] ?? '') === 'message_template_status_update') {
                    if (Plantillas::estadoDeMeta($ch, isset($v['message_template_id']) ? (string) $v['message_template_id'] : null, $v['message_template_name'] ?? null,
                        (string) ($v['event'] ?? ''), $v['reason'] ?? null)) {
                        $plantillas++;
                    }

                    continue;
                }
                // Calidad del número según Meta.
                if (($cambio['field'] ?? '') === 'phone_number_quality_update') {
                    $calidad = ['GREEN' => 'HIGH', 'YELLOW' => 'MEDIUM', 'RED' => 'LOW'][$v['current_limit'] ?? ''] ?? ['FLAGGED' => 'LOW', 'UNFLAGGED' => 'HIGH'][$v['event'] ?? ''] ?? null;
                    if ($calidad) {
                        DB::table('messaging_channels')->where('id', $ch->id)->update(['quality_rating' => $calidad, 'updated_at' => now()]);
                    }

                    continue;
                }
                $nombres = collect($v['contacts'] ?? [])->mapWithKeys(fn ($c) => [(string) ($c['wa_id'] ?? '') => $c['profile']['name'] ?? null])->all();
                foreach ($v['messages'] ?? [] as $m) {
                    $tipo = strtoupper((string) ($m['type'] ?? 'text'));
                    if (isset($m['group_id']) || str_contains((string) ($m['from'] ?? ''), '@g.us')) {
                        self::recibir(['channel_id' => $ch->id, 'from' => (string) $m['from'], 'group' => true]);
                        $grupos++;

                        continue;
                    }
                    if ($tipo === 'REACTION' || ($tipo === 'UNSUPPORTED' && ($m['errors'][0]['code'] ?? null) === 131051)) {
                        continue;
                    }
                    if (isset($m['type']) && $m['type'] === 'revoke' && isset($m['context']['id'])) {
                        self::borradoPorCliente((string) $m['context']['id']);

                        continue;
                    }
                    $texto = $m['text']['body'] ?? $m['image']['caption'] ?? $m['document']['caption'] ?? $m['button']['text'] ?? $m['interactive']['button_reply']['title'] ?? null;
                    $ref = isset($m['referral']) ? ['ad_code' => $m['referral']['source_id'] ?? null, 'headline' => $m['referral']['headline'] ?? null, 'source_url' => $m['referral']['source_url'] ?? null] : null;
                    $media = $tipo === 'LOCATION' ? ['lat' => $m['location']['latitude'] ?? null, 'lng' => $m['location']['longitude'] ?? null, 'label' => $m['location']['name'] ?? null] : null;
                    self::recibir([
                        'channel_id' => $ch->id, 'from' => (string) $m['from'], 'name' => $nombres[(string) $m['from']] ?? null, 'text' => $texto,
                        'type' => ($m['is_view_once'] ?? false) ? 'VIEW_ONCE' : $tipo, 'external_id' => (string) ($m['id'] ?? ''), 'referral' => $ref, 'media' => $media,
                        'at' => isset($m['timestamp']) ? Carbon::createFromTimestamp((int) $m['timestamp']) : now(),
                    ]);
                    $recibidos++;
                }
                foreach ($v['statuses'] ?? [] as $s) {
                    if (Mensajes::estadoDelProveedor((string) ($s['id'] ?? ''), (string) ($s['status'] ?? ''), isset($s['timestamp']) ? Carbon::createFromTimestamp((int) $s['timestamp']) : now())) {
                        $estados++;
                    }
                }
            }
        }

        return "CRM: {$recibidos} mensaje(s) recibido(s), {$estados} estado(s)".($grupos ? ", {$grupos} de grupo descartado(s)" : '')
            .($plantillas ? ", {$plantillas} plantilla(s) actualizada(s)" : '').($ajenos ? ", {$ajenos} aviso(s) de un número que no está conectado" : '').'.';
    }

    /**
     * Webhook de Messenger e Instagram (object «page» o «instagram»): entry[].messaging[] con el remitente, el texto o
     * los adjuntos, y los avisos de entrega y lectura. Los ecos (lo que la propia página envió) no se registran de nuevo.
     */
    public static function webhookMeta(array $cuerpo, object $conector, object $evento): string
    {
        $red = ['page' => 'MESSENGER', 'instagram' => 'INSTAGRAM'][$cuerpo['object'] ?? ''] ?? null;
        if (! $red) {
            throw new \RuntimeException('El aviso no es de Messenger ni de Instagram.');
        }
        $recibidos = 0;
        $estados = 0;
        $tipos = ['image' => 'IMAGE', 'audio' => 'AUDIO', 'video' => 'VIDEO', 'file' => 'DOCUMENT', 'location' => 'LOCATION', 'sticker' => 'STICKER'];
        foreach ($cuerpo['entry'] ?? [] as $entrada) {
            $cuenta = (string) ($entrada['id'] ?? '');
            $ch = DB::table('messaging_channels')->where('connector_id', $conector->id)->where('kind', $red)->where('external_id', $cuenta)->first()
                ?? DB::table('messaging_channels')->where('connector_id', $conector->id)->where('kind', $red)->first();
            if (! $ch) {
                throw new \RuntimeException("El conector {$conector->code} no atiende ninguna cuenta de ".($red === 'MESSENGER' ? 'Messenger' : 'Instagram').' en CRM: enlázala en Números y cuentas.');
            }
            foreach ($entrada['messaging'] ?? [] as $x) {
                $cuando = isset($x['timestamp']) ? Carbon::createFromTimestampMs((int) $x['timestamp']) : now();
                foreach ($x['delivery']['mids'] ?? [] as $mid) {
                    $estados += Mensajes::estadoDelProveedor((string) $mid, 'delivered', $cuando) ? 1 : 0;
                }
                if (isset($x['read']['mid'])) {
                    $estados += Mensajes::estadoDelProveedor((string) $x['read']['mid'], 'read', $cuando) ? 1 : 0;
                }
                $m = $x['message'] ?? null;
                if (! $m || ! empty($m['is_echo']) || empty($x['sender']['id'])) {
                    continue;
                }
                if (! empty($m['is_deleted']) && isset($m['mid'])) {
                    self::borradoPorCliente((string) $m['mid']);

                    continue;
                }
                $adjunto = $m['attachments'][0] ?? null;
                $tipo = $adjunto ? ($tipos[$adjunto['type'] ?? ''] ?? 'DOCUMENT') : 'TEXT';
                $media = $adjunto ? array_filter(['url' => $adjunto['payload']['url'] ?? null, 'lat' => $adjunto['payload']['coordinates']['lat'] ?? null,
                    'lng' => $adjunto['payload']['coordinates']['long'] ?? null]) : null;
                $ref = isset($x['referral']) || isset($m['referral']) ? (fn ($r) => ['ad_code' => $r['ad_id'] ?? null, 'headline' => $r['ads_context_data']['ad_title'] ?? null,
                    'source_url' => $r['source'] ?? null])($x['referral'] ?? $m['referral']) : null;
                self::recibir([
                    'channel_id' => $ch->id, 'from' => (string) $x['sender']['id'], 'text' => $m['text'] ?? null, 'type' => $tipo,
                    'external_id' => isset($m['mid']) ? mb_substr((string) $m['mid'], 0, 255) : null, 'referral' => $ref, 'media' => $media ?: null, 'at' => $cuando,
                ]);
                $recibidos++;
            }
        }

        return "CRM: {$recibidos} mensaje(s) recibido(s), {$estados} estado(s).";
    }

    /**
     * Webhook de mensajes directos de TikTok (TikTok Business Messaging). El aviso trae el evento y su contenido (a veces
     * como texto JSON): la cuenta de empresa, la conversación, el mensaje y quién lo mandó. Se responde a la
     * conversación, así que la conversación es el «cliente» en la red. Los mensajes que manda la propia cuenta se saltan.
     */
    public static function webhookTikTok(array $cuerpo, object $conector, object $evento): string
    {
        $evento = (string) ($cuerpo['event'] ?? '');
        $c = $cuerpo['content'] ?? $cuerpo;
        $c = is_string($c) ? (json_decode($c, true) ?: []) : (array) $c;
        if (! in_array($evento, ['im_receive_msg', 'direct_message', 'message', 'im_receive_message'], true) && ! isset($c['conversation_id'])) {
            return 'TikTok: aviso «'.mb_substr($evento ?: 'sin evento', 0, 40).'» sin mensaje: no hace nada.';
        }
        $m = isset($c['message']) && is_array($c['message']) ? $c['message'] + $c : $c;
        $cuenta = (string) ($c['business_id'] ?? $cuerpo['user_openid'] ?? '');
        $conversacion = (string) ($m['conversation_id'] ?? '');
        if (! preg_match('/^[A-Za-z0-9_.:\-]{3,128}$/', $conversacion)) {
            throw new \RuntimeException('El aviso de TikTok no trae una conversación válida.');
        }
        $de = (string) ($m['from_user']['id'] ?? $m['sender']['id'] ?? $m['from'] ?? '');
        $rol = strtoupper((string) ($m['from_user']['role'] ?? $m['sender']['role'] ?? ''));
        if (($cuenta !== '' && $de === $cuenta) || $rol === 'BUSINESS') {
            return 'TikTok: mensaje de la propia cuenta: no se registra.';
        }
        $ch = ($cuenta !== '' ? DB::table('messaging_channels')->where('connector_id', $conector->id)->where('kind', 'TIKTOK')->where('external_id', $cuenta)->first() : null)
            ?? DB::table('messaging_channels')->where('connector_id', $conector->id)->where('kind', 'TIKTOK')->first();
        if (! $ch) {
            throw new \RuntimeException("El conector {$conector->code} no atiende ninguna cuenta de TikTok en CRM: enlázala en Números y cuentas.");
        }
        $tipos = ['text' => 'TEXT', 'image' => 'IMAGE', 'video' => 'VIDEO', 'audio' => 'AUDIO', 'sticker' => 'STICKER', 'emoji' => 'TEXT'];
        $tipo = $tipos[strtolower((string) ($m['type'] ?? $m['message_type'] ?? 'text'))] ?? 'DOCUMENT';
        $texto = $m['text']['body'] ?? (is_string($m['text'] ?? null) ? $m['text'] : null);
        $url = $m['image']['url'] ?? $m['video']['url'] ?? $m['media']['url'] ?? null;
        $ts = (int) ($m['timestamp'] ?? $m['create_time'] ?? $cuerpo['create_time'] ?? 0);
        $cuando = $ts > 0 ? ($ts > 9999999999 ? Carbon::createFromTimestampMs($ts) : Carbon::createFromTimestamp($ts)) : now();
        $mid = $m['message_id'] ?? null;
        $r = self::recibir([
            'channel_id' => $ch->id, 'from' => $conversacion, 'text' => $texto, 'type' => $tipo, 'at' => $cuando,
            'external_id' => $mid ? mb_substr((string) $mid, 0, 255) : null,
            'media' => is_string($url) && str_starts_with($url, 'https://') ? ['url' => $url] : null,
        ]);

        return ! empty($r['duplicate']) ? 'TikTok: mensaje repetido.' : 'CRM: 1 mensaje recibido de TikTok.';
    }

    /** Un código de anuncio en el texto: «DG-A12», «M2-B3» o el código de un anuncio cargado. */
    public static function codigoEnTexto(?string $texto): ?string
    {
        $t = (string) $texto;
        if ($t === '') {
            return null;
        }
        foreach (DB::table('ad_ads')->whereNotNull('tracking_code')->pluck('tracking_code') as $c) {
            if (mb_strlen($c) >= 5 && preg_match('/(^|[^A-Za-z0-9])'.preg_quote($c, '/').'($|[^A-Za-z0-9])/i', $t)) {
                return strtoupper($c);
            }
        }

        return preg_match('/\b([A-Z]{2}\d?)-([A-Z]\d{1,3})\b/i', $t, $m) ? strtoupper($m[0]) : null;
    }

    private static function nombre(?string $n): ?string
    {
        $n = trim((string) $n);

        return $n === '' ? null : mb_substr($n, 0, 80);
    }
}
