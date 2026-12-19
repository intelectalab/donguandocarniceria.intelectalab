<?php

namespace App\Modulos\Crm\Services\Proveedores;

use Illuminate\Support\Facades\DB;

/**
 * Adaptador de WhatsApp Cloud API (la API oficial de Meta).
 *
 * Qué necesita para conectar (todo se carga en el sistema, sin tocar código):
 *  - En Integraciones › Credenciales del conector: «access_token» (token permanente de un usuario del sistema de Meta) y
 *    «verify_token» (la frase que se pone en Meta al registrar la URL del webhook).
 *  - En Integraciones › Webhooks: el secreto de firma = el «App Secret» de la app de Meta (firma X-Hub-Signature-256).
 *  - En CRM › Números y cuentas: el «ID del número» (Phone Number ID) y el «ID de la cuenta de WhatsApp Business» (WABA ID).
 *
 * Mensajes: texto, plantillas aprobadas (con variables por nombre) y archivos por enlace. La respuesta de Meta trae el
 * wamid, que queda como referencia del proveedor: con él llegan después los estados entregado, leído y fallido.
 * Meta no admite clave de idempotencia en /messages: el despacho de INT ya toma cada mensaje con bloqueo (RN-INT-11).
 */
final class WhatsAppCloud extends MetaGraph
{
    private const CALIDAD = ['GREEN' => 'HIGH', 'YELLOW' => 'MEDIUM', 'RED' => 'LOW'];

    private const LIMITES = ['TIER_50' => 50, 'TIER_250' => 250, 'TIER_1K' => 1000, 'TIER_10K' => 10000, 'TIER_100K' => 100000];

    private const ARCHIVOS = ['IMAGE' => 'image', 'DOCUMENT' => 'document', 'AUDIO' => 'audio', 'VIDEO' => 'video', 'STICKER' => 'sticker'];

    /** Consulta el número en Meta; de paso trae su calidad y su límite de mensajería al número de CRM. */
    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'HTTP 503 Service Unavailable: Meta no respondió'] : ['ok' => true];
        }
        try {
            $numero = self::numeroId($c);
            $r = self::http($c)->get(self::url($c, rawurlencode($numero)), ['fields' => 'display_phone_number,verified_name,quality_rating,messaging_limit_tier']);
            if (! $r->successful()) {
                return ['ok' => false, 'error' => self::error($r)];
            }
            $ch = self::canal($c, 'WHATSAPP');
            if ($ch) {
                $cambio = array_filter(['quality_rating' => self::CALIDAD[$r->json('quality_rating')] ?? null,
                    'messaging_limit' => self::LIMITES[$r->json('messaging_limit_tier')] ?? null], fn ($v) => $v !== null);
                if ($cambio) {
                    DB::table('messaging_channels')->where('id', $ch->id)->update($cambio + ['updated_at' => now()]);
                }
            }

            return ['ok' => true];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /** Un mensaje del outbox de INT: POST /{phone-number-id}/messages. */
    public function enviar(object $c, object $m): array
    {
        try {
            $p = self::contenido($m);
            $r = self::http($c)->post(self::url($c, rawurlencode(self::numeroId($c, $p)).'/messages'), self::cuerpo($p));
            if (! $r->successful()) {
                return ['ok' => false, 'error' => self::error($r)];
            }
            $wamid = $r->json('messages.0.id');

            return $wamid ? ['ok' => true, 'ref' => (string) $wamid] : ['ok' => false, 'error' => 'Meta aceptó la llamada pero no devolvió el id del mensaje.'];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /**
     * El cuerpo que pide Meta según el tipo de mensaje del CRM.
     *
     * @param  array{to: string, type?: string, text?: string, template?: array{name: string, language?: string, params?: array<string, string>}, media?: array{url: string, kind?: string, caption?: ?string, filename?: ?string}}  $p
     */
    public static function cuerpo(array $p): array
    {
        $para = preg_replace('/\D/', '', (string) ($p['to'] ?? ''));
        if (! preg_match('/^[1-9]\d{7,14}$/', $para)) {
            throw new \RuntimeException('El número del cliente no es válido para WhatsApp.');
        }
        $base = ['messaging_product' => 'whatsapp', 'recipient_type' => 'individual', 'to' => $para];
        $tipo = strtoupper((string) ($p['type'] ?? 'TEXT'));

        if ($tipo === 'TEMPLATE') {
            $t = $p['template'] ?? null;
            if (! $t || empty($t['name'])) {
                throw new \RuntimeException('Falta el nombre de la plantilla aprobada por Meta.');
            }
            $parametros = collect($t['params'] ?? [])->map(fn ($v, $k) => ['type' => 'text', 'parameter_name' => (string) $k, 'text' => mb_substr((string) $v, 0, 1024)])->values()->all();

            return $base + ['type' => 'template', 'template' => array_filter([
                'name' => $t['name'], 'language' => ['code' => $t['language'] ?? 'es'],
                'components' => $parametros ? [['type' => 'body', 'parameters' => $parametros]] : null,
            ])];
        }
        if (isset($p['media']['url'])) {
            $clase = self::ARCHIVOS[strtoupper((string) ($p['media']['kind'] ?? $tipo))] ?? 'document';
            if (! str_starts_with((string) $p['media']['url'], 'https://')) {
                throw new \RuntimeException('El archivo se envía por un enlace https.');
            }
            $archivo = ['link' => $p['media']['url']];
            if (in_array($clase, ['image', 'document', 'video'], true) && ! empty($p['media']['caption'] ?? $p['text'] ?? null)) {
                $archivo['caption'] = mb_substr((string) ($p['media']['caption'] ?? $p['text']), 0, 1024);
            }
            if ($clase === 'document' && ! empty($p['media']['filename'])) {
                $archivo['filename'] = mb_substr((string) $p['media']['filename'], 0, 240);
            }

            return $base + ['type' => $clase, $clase => $archivo];
        }
        $texto = trim((string) ($p['text'] ?? ''));
        if ($texto === '') {
            throw new \RuntimeException('El mensaje está vacío.');
        }

        return $base + ['type' => 'text', 'text' => ['preview_url' => true, 'body' => mb_substr($texto, 0, 4096)]];
    }

    /**
     * Manda una plantilla a revisión de Meta: POST /{waba-id}/message_templates, con variables por nombre.
     *
     * @param  array<string, string>  $ejemplos  un valor de ejemplo por variable (Meta lo exige para revisar)
     * @return array{id: string, status: string}
     */
    public static function enviarPlantilla(object $c, object $t, array $ejemplos, ?string $pie = null): array
    {
        $variables = json_decode((string) $t->variables, true) ?: [];
        $cuerpo = ['type' => 'BODY', 'text' => $t->body];
        if ($variables) {
            $cuerpo['example'] = ['body_text_named_params' => array_map(fn ($v) => ['param_name' => $v, 'example' => (string) ($ejemplos[$v] ?? $v)], $variables)];
        }
        $componentes = [$cuerpo];
        if ($pie) {
            $componentes[] = ['type' => 'FOOTER', 'text' => mb_substr(trim($pie), 0, 60)];
        }
        $r = self::http($c)->post(self::url($c, rawurlencode(self::wabaId($c)).'/message_templates'), [
            'name' => $t->name, 'language' => $t->language ?: 'es', 'category' => $t->category, 'parameter_format' => 'NAMED', 'components' => $componentes,
        ]);
        if (! $r->successful() || ! $r->json('id')) {
            throw new \RuntimeException(self::error($r));
        }

        return ['id' => (string) $r->json('id'), 'status' => strtoupper((string) ($r->json('status') ?? 'PENDING'))];
    }

    /**
     * Estado de las plantillas en Meta (para sincronizar si se perdió algún aviso): GET /{waba-id}/message_templates.
     *
     * @return list<array{id: string, name: string, language: ?string, status: string, reason: ?string}>
     */
    public static function plantillas(object $c): array
    {
        $r = self::http($c)->get(self::url($c, rawurlencode(self::wabaId($c)).'/message_templates'), ['fields' => 'id,name,language,status,rejected_reason', 'limit' => 200]);
        if (! $r->successful()) {
            throw new \RuntimeException(self::error($r));
        }

        return collect($r->json('data') ?? [])->map(fn ($x) => ['id' => (string) ($x['id'] ?? ''), 'name' => (string) ($x['name'] ?? ''), 'language' => $x['language'] ?? null,
            'status' => strtoupper((string) ($x['status'] ?? '')), 'reason' => ($x['rejected_reason'] ?? 'NONE') === 'NONE' ? null : $x['rejected_reason']])->all();
    }

    /** Phone Number ID: el del mensaje, el del número de CRM o el de la configuración del conector. */
    public static function numeroId(object $c, array $p = []): string
    {
        $id = $p['from_id'] ?? self::canal($c, 'WHATSAPP')?->external_id ?? self::config($c)['phone_number_id'] ?? null;
        if (! $id || ! preg_match('/^\d{5,40}$/', (string) $id)) {
            throw new \RuntimeException('Falta el ID del número de Meta (Phone Number ID, solo números): cárgalo en CRM › Números y cuentas');
        }

        return (string) $id;
    }

    /** ¿La clave secreta es la de esta app? Meta la comprueba con la firma del token (nunca se le envía la clave). */
    public static function claveSecretaValida(object $c, string $numeroId, string $token, string $secreto): bool
    {
        $r = self::http($c)->get(self::url($c, rawurlencode($numeroId)), ['fields' => 'id', 'appsecret_proof' => hash_hmac('sha256', $token, $secreto)]);
        if (! $r->successful() && ! str_contains((string) $r->json('error.message'), 'appsecret_proof')) {
            throw new \RuntimeException(self::error($r));
        }

        return $r->successful();
    }

    /**
     * La cuenta de WhatsApp Business (WABA) que tiene este número: la escrita o, si no es, la que Meta le dio a la clave de
     * acceso. null si ninguna lo tiene.
     */
    public static function cuentaDelNumero(object $c, string $numeroId, ?string $escrita, string $token): ?string
    {
        $tiene = fn (string $waba) => collect(self::http($c)->get(self::url($c, rawurlencode($waba).'/phone_numbers'), ['fields' => 'id', 'limit' => 100])->json('data') ?? [])
            ->contains(fn ($x) => (string) ($x['id'] ?? '') === $numeroId);
        if ($escrita && $tiene($escrita)) {
            return $escrita;
        }
        $permisos = self::http($c)->get(self::url($c, 'debug_token'), ['input_token' => $token])->json('data.granular_scopes') ?? [];
        $cuentas = collect($permisos)->filter(fn ($s) => str_starts_with((string) ($s['scope'] ?? ''), 'whatsapp_business_'))
            ->flatMap(fn ($s) => $s['target_ids'] ?? [])->map(fn ($x) => (string) $x)->filter(fn ($x) => preg_match('/^\d{5,40}$/', $x))->unique()->take(10);

        return $cuentas->first(fn ($x) => $x !== $escrita && $tiene($x));
    }

    /** Enlaza la cuenta con la app de la clave: sin esto Meta no manda los mensajes, aunque la dirección esté verificada. Repetirlo no hace daño. */
    public static function enlazarCuenta(object $c, string $waba): void
    {
        $r = self::http($c)->post(self::url($c, rawurlencode($waba).'/subscribed_apps'));
        if (! $r->successful() || $r->json('success') !== true) {
            throw new \RuntimeException(self::error($r));
        }
    }

    /** ¿La cuenta está enlazada con alguna app? */
    public static function cuentaEnlazada(object $c, string $waba): bool
    {
        $r = self::http($c)->get(self::url($c, rawurlencode($waba).'/subscribed_apps'));
        if (! $r->successful()) {
            throw new \RuntimeException(self::error($r));
        }

        return ($r->json('data') ?? []) !== [];
    }

    /** WABA ID: el del número de CRM o el de la configuración del conector. */
    public static function wabaId(object $c): string
    {
        $id = self::canal($c, 'WHATSAPP')?->waba_id ?? self::config($c)['waba_id'] ?? null;
        if (! $id || ! preg_match('/^\d{5,40}$/', (string) $id)) {
            throw new \RuntimeException('Falta el ID de la cuenta de WhatsApp Business (WABA ID, solo números): cárgalo en CRM › Números y cuentas');
        }

        return (string) $id;
    }
}
