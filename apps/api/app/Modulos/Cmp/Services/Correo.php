<?php

namespace App\Modulos\Cmp\Services;

use App\Modulos\Canales\Soporte as S;
use App\Modulos\Int\Services\Salientes;
use App\Modulos\Plt\Services\Dominios;
use App\Support\Events;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * CMP · campañas por correo (paquete de gerencia del 19/12/2026, documento 01, cambios 1 y 3).
 *  - RN-CMP-20: el correo sale por el conector de Elastic Email de la marca (o el de toda la empresa); cada destinatario
 *    pasa por la cola de salientes (reintentos y cola muerta como cualquier envío externo).
 *  - RN-CMP-21: lista de supresión por marca. Rebote duro, queja y baja suprimen al instante; el rebote blando suma y
 *    suprime al llegar a cmp_soft_bounce_limit (3). Las fallas que no son del destinatario (filtro SPF propio, envío
 *    cancelado, error del proveedor) no cuentan.
 *  - RN-CMP-22: cada correo lleva su baja con un clic (enlace y cabecera List-Unsubscribe). La baja del correo no toca la
 *    de WhatsApp: cada canal tiene la suya, y el registro queda en contact_consents con su evidencia.
 */
final class Correo
{
    /** Categorías de Elastic Email que significan que la dirección no existe: suprimen al primer rebote. */
    public const DUROS = ['NoMailbox', 'DNSProblem'];

    /** Fallas que no son del destinatario: no cuentan como rebote. */
    public const NO_CUENTAN = ['Ignore', 'ManualCancel', 'CodeError', 'SPFProblem', 'WhitelistingProblem', 'BlackListed'];

    public const MOTIVOS = ['HARD_BOUNCE' => 'Rebote duro', 'SOFT_BOUNCE' => 'Rebotes blandos', 'COMPLAINT' => 'Queja de correo no deseado',
        'UNSUBSCRIBE' => 'Baja', 'MANUAL' => 'Agregado a mano'];

    /** Donde el constructor (Plantillas::renderizar) deja el pie con la baja; las plantillas antiguas lo llevan al final. */
    public const MARCA_PIE = '<!--pie-->';

    /** Costo por correo enviado (Elastic Email, unos US$ 0,38 el millar). */
    public static function tarifa(): float
    {
        return S::num('cmp_email_rate', 0.0015);
    }

    public static function limiteBlandos(): int
    {
        return max(1, (int) S::num('cmp_soft_bounce_limit', 3));
    }

    public static function normalizar(?string $e): ?string
    {
        $e = mb_strtolower(trim((string) $e));

        return $e !== '' && strlen($e) <= 254 && filter_var($e, FILTER_VALIDATE_EMAIL) ? $e : null;
    }

    /** El conector de correo de campañas de la marca (o el de toda la empresa), activo. Producción antes que prueba. */
    public static function conector(string $brandId): ?object
    {
        return DB::table('integration_connectors')->where('provider', 'ELASTIC_EMAIL')->whereIn('status', ['ACTIVE', 'ERROR'])
            ->where(fn ($q) => $q->where('brand_id', $brandId)->orWhereNull('brand_id'))
            ->orderByRaw('brand_id IS NULL')->orderByRaw("environment <> 'PRODUCTION'")->orderBy('created_at')->first();
    }

    /** @return array<string, true> correos suprimidos de la marca */
    public static function suprimidos(string $brandId, array $correos): array
    {
        $correos = array_values(array_unique(array_filter($correos)));
        if (! $correos) {
            return [];
        }

        return DB::table('email_suppressions')->where('brand_id', $brandId)->where('active', true)->whereIn('email', $correos)
            ->pluck('email')->mapWithKeys(fn ($e) => [$e => true])->all();
    }

    /** Plantilla de correo usable en una campaña de la marca. */
    public static function plantillaValida(?object $t, string $brandId): bool
    {
        return $t && $t->brand_id === $brandId && $t->status === 'ACTIVE' && trim((string) $t->subject) !== '' && trim((string) $t->html) !== '';
    }

    /** Cuerpo del correo para un cliente, con su nombre, el cupón y la baja (si la plantilla no la trae, va al pie). */
    public static function armar(object $t, object $marca, ?string $nombre, string $cupon, string $urlBaja): array
    {
        $e = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $vars = ['{{nombre}}' => $nombre ?: 'hola', '{{cupon}}' => $cupon, '{{marca}}' => $marca->name, '{{baja_url}}' => $urlBaja];
        $html = strtr((string) $t->html, array_map($e, $vars));
        $texto = strtr((string) $t->text_body, $vars);
        $pie = '';
        if (! str_contains((string) $t->html, '{{baja_url}}')) {
            $pie = '<p style="margin:24px 0 0;font:12px/1.5 Arial,sans-serif;color:#6b6b6b">Recibes este correo porque aceptaste promociones de '
                .$e($marca->name).'. <a href="'.$e($urlBaja).'" style="color:#6b6b6b">Darte de baja</a></p>';
            $texto .= "\n\n—\nRecibes este correo porque aceptaste promociones de {$marca->name}. Para darte de baja: {$urlBaja}";
        }
        if (str_contains($html, self::MARCA_PIE)) {
            // Hecha con el constructor: el pie va dentro del cuerpo y el preencabezado ya está al inicio.
            return ['subject' => strtr((string) $t->subject, $vars), 'html' => str_replace(self::MARCA_PIE, $pie, $html), 'text' => $texto];
        }
        $html .= $pie;
        if ($t->preheader) {
            $html = '<div style="display:none;max-height:0;overflow:hidden">'.$e(strtr($t->preheader, $vars)).'</div>'.$html;
        }

        return ['subject' => strtr((string) $t->subject, $vars), 'html' => $html, 'text' => $texto];
    }

    /**
     * Encola el correo de un destinatario (dentro de la transacción del envío de la campaña). La clave de idempotencia es la
     * del destinatario: un reintento del proveedor no manda dos correos.
     */
    public static function encolar(object $c, object $t, object $conector, object $marca, string $recipientId, string $correo, ?string $nombre, string $cupon, string $token): ?string
    {
        $base = Dominios::base();
        $urlBaja = "{$base}/baja/{$token}";
        $cuerpo = self::armar($t, $marca, $nombre, $cupon, $urlBaja);

        return Salientes::encolar($conector->id, 'CMP', 'MESSAGE', 'campaign.email', $cuerpo + [
            'to' => $correo, 'recipient_id' => $recipientId, 'campaign' => $c->code,
            'headers' => ['List-Unsubscribe' => "<{$base}/api/v1/publico/correo/baja/{$token}>", 'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click'],
        ], $c->code, 'cmp-'.$recipientId);
    }

    /** El proveedor aceptó el correo (Salientes::$alEnviar['CMP']): guarda su id para cruzar los avisos. */
    public static function aceptado(object $m): void
    {
        $p = json_decode((string) $m->payload, true) ?: [];
        if (! empty($p['recipient_id']) && Str::isUuid($p['recipient_id'])) {
            $cambio = ['provider_message_id' => $m->provider_ref ? mb_substr($m->provider_ref, 0, 255) : null, 'sent_at' => now(), 'updated_at' => now()];
            DB::table('campaign_recipients')->where('id', $p['recipient_id'])->update($cambio)
                || DB::table('automation_actions')->where('id', $p['recipient_id'])->where('channel', 'EMAIL')->update($cambio);
        }
    }

    /** Agrega o actualiza a alguien en la lista de supresión de la marca. */
    public static function suprimir(string $brandId, string $correo, string $motivo, ?string $detalle = null, ?string $clienteId = null, ?string $campanaId = null): object
    {
        $correo = self::normalizar($correo) ?? RuleError::fail('RN-CMP-21', 'Escribe un correo válido.');
        isset(self::MOTIVOS[$motivo]) || RuleError::fail('RN-CMP-21', 'Motivo de supresión no válido.');
        $ya = DB::table('email_suppressions')->where('brand_id', $brandId)->where('email', $correo)->lockForUpdate()->first();
        $fila = ['reason' => $motivo, 'active' => true, 'detail' => $detalle ? mb_substr($detalle, 0, 255) : null, 'updated_at' => now()];
        if ($ya) {
            DB::table('email_suppressions')->where('id', $ya->id)->update($fila + ['customer_id' => $ya->customer_id ?? $clienteId, 'campaign_id' => $ya->campaign_id ?? $campanaId]);
            $id = $ya->id;
        } else {
            $id = DB::table('email_suppressions')->insertGetId($fila + ['brand_id' => $brandId, 'email' => $correo, 'soft_bounces' => 0,
                'customer_id' => $clienteId, 'campaign_id' => $campanaId, 'created_at' => now()], 'id');
        }
        Events::emit('email.suppressed', 'email_suppressions', $id, ['brand_id' => $brandId, 'reason' => $motivo]);

        return DB::table('email_suppressions')->where('id', $id)->first();
    }

    /** Rebote blando: suma, y al llegar al límite suprime. */
    public static function reboteBlando(string $brandId, string $correo, string $detalle, ?string $clienteId, ?string $campanaId): object
    {
        $correo = self::normalizar($correo) ?? RuleError::fail('RN-CMP-21', 'Correo no válido.');
        $ya = DB::table('email_suppressions')->where('brand_id', $brandId)->where('email', $correo)->lockForUpdate()->first();
        if ($ya && $ya->active) {
            return $ya;
        }
        $n = (int) ($ya->soft_bounces ?? 0) + 1;
        if ($ya) {
            DB::table('email_suppressions')->where('id', $ya->id)->update(['soft_bounces' => $n, 'detail' => mb_substr($detalle, 0, 255), 'updated_at' => now()]);
            $id = $ya->id;
        } else {
            $id = DB::table('email_suppressions')->insertGetId(['brand_id' => $brandId, 'email' => $correo, 'reason' => 'SOFT_BOUNCE', 'active' => false, 'soft_bounces' => $n,
                'detail' => mb_substr($detalle, 0, 255), 'customer_id' => $clienteId, 'campaign_id' => $campanaId, 'created_at' => now(), 'updated_at' => now()], 'id');
        }
        if ($n >= self::limiteBlandos()) {
            return self::suprimir($brandId, $correo, 'SOFT_BOUNCE', "{$n} rebotes blandos · último: {$detalle}", $clienteId, $campanaId);
        }

        return DB::table('email_suppressions')->where('id', $id)->first();
    }

    /** Registra que el cliente no acepta más correos de la marca (solo el canal de correo). */
    private static function revocar(object $r, object $c, string $origen, string $evidencia): void
    {
        $tabla = $r->_tabla ?? 'campaign_recipients';
        if (! $r->opted_out) {
            DB::table('contact_consents')->insert(['customer_id' => $r->customer_id, 'purpose' => 'MARKETING', 'granted' => false, 'channel' => 'EMAIL',
                'brand_id' => $c->brand_id, 'evidence_text' => mb_substr($evidencia, 0, 500), 'recorded_at' => now(), 'source' => $origen, 'created_at' => now(), 'updated_at' => now()]);
            DB::table($tabla)->where('id', $r->id)->update(['opted_out' => true, 'updated_at' => now()]);
            Events::emit('consent.opted_out', $tabla, $r->id, ['customer_id' => $r->customer_id, 'brand_id' => $c->brand_id, 'source' => 'CMP', 'channel' => 'EMAIL']);
            Audiencia::olvidar();
        }
    }

    /* ------------------------------------------------------------ baja con un clic (pública) */

    /** Abre la empresa del enlace de baja. Sin token válido: 404, sin decir nada más. */
    private static function porToken(string $token): array
    {
        preg_match('/^[A-Za-z0-9]{40}$/', $token) || abort(404);
        $t = DB::selectOne('SELECT cmp_baja_tenant(?) AS t', [$token])?->t ?? abort(404);
        TenantContext::set(TenantContext::find($t));
        $r = DB::table('campaign_recipients')->where('unsubscribe_token', $token)->first();
        if (! $r) {
            return self::deAutomatizacion(DB::table('automation_actions')->where('unsubscribe_token', $token)->first()) ?? abort(404);
        }
        $c = DB::table('campaigns')->where('id', $r->campaign_id)->first() ?? abort(404);

        return [$r, $c];
    }

    /**
     * Un correo de una automatización, con la forma de un destinatario de campaña: el «código» es el del flujo y no hay
     * campaña (la supresión queda sin campaign_id).
     */
    private static function deAutomatizacion(?object $x): ?array
    {
        if (! $x) {
            return null;
        }
        $a = DB::table('automations')->where('id', $x->automation_id)->first(['code', 'brand_id']);
        $x->_tabla = 'automation_actions';

        return $a ? [$x, (object) ['id' => null, 'code' => $a->code, 'brand_id' => $a->brand_id]] : null;
    }

    public static function datosBaja(string $token): array
    {
        [$r, $c] = self::porToken($token);
        $correo = (string) $r->email;
        [$u, $d] = array_pad(explode('@', $correo, 2), 2, '');

        return ['marca' => DB::table('brands')->where('id', $c->brand_id)->value('name'), 'correo' => mb_substr($u, 0, 2).str_repeat('•', max(1, mb_strlen($u) - 2)).'@'.$d,
            'dado_de_baja' => (bool) $r->opted_out];
    }

    /** RN-CMP-22: la baja con un clic (desde el enlace o la cabecera List-Unsubscribe). Repetirla no hace nada nuevo. */
    public static function darDeBaja(string $token): array
    {
        return DB::transaction(function () use ($token) {
            [$r, $c] = self::porToken($token);
            $tabla = $r->_tabla ?? 'campaign_recipients';
            $r = DB::table($tabla)->where('id', $r->id)->lockForUpdate()->first();
            $r->_tabla = $tabla;
            $marca = DB::table('brands')->where('id', $c->brand_id)->value('name');
            self::revocar($r, $c, 'MESSAGE', 'Baja con un clic desde el correo '.$c->code.' ('.now('America/Lima')->format('d/m/Y H:i').').');
            if ($r->email) {
                self::suprimir($c->brand_id, $r->email, 'UNSUBSCRIBE', "Baja desde {$c->code}", $r->customer_id, $c->id);
            }

            return ['marca' => $marca, 'dado_de_baja' => true];
        });
    }

    /* ------------------------------------------------------------ avisos de Elastic Email */

    /**
     * Procesador del webhook del conector (Webhooks::$procesadores['ELASTIC_EMAIL']). Un aviso trae status (Sent, Opened,
     * Clicked, Error, AbuseReport, Unsubscribed), category (el motivo del rebote), messageid y el postback (el destinatario).
     */
    public static function webhook(array $b, object $conector, object $ev): string
    {
        $estado = (string) ($b['status'] ?? $b['Status'] ?? '');
        $post = (string) ($b['postback'] ?? $b['Postback'] ?? '');
        $msg = (string) ($b['messageid'] ?? $b['MessageID'] ?? '');
        $tx = (string) ($b['transaction'] ?? $b['TransactionID'] ?? '');
        $r = Str::isUuid($post) ? DB::table('campaign_recipients')->where('id', $post)->first() : null;
        $r ??= $msg !== '' ? DB::table('campaign_recipients')->where('provider_message_id', $msg)->first() : null;
        $r ??= $tx !== '' ? DB::table('campaign_recipients')->where('provider_message_id', $tx)->first() : null;
        if ($r) {
            $c = DB::table('campaigns')->where('id', $r->campaign_id)->first();
        } else {
            $q = DB::table('automation_actions')->where('channel', 'EMAIL');
            $x = (Str::isUuid($post) ? (clone $q)->where('id', $post)->first() : null)
                ?? ($msg !== '' ? (clone $q)->where('provider_message_id', $msg)->first() : null) ?? ($tx !== '' ? (clone $q)->where('provider_message_id', $tx)->first() : null);
            [$r, $c] = self::deAutomatizacion($x) ?? [null, null];
        }
        if (! $r) {
            return "Aviso {$estado}: no corresponde a ningún correo de campaña ni de automatización.";
        }
        $tabla = $r->_tabla ?? 'campaign_recipients';
        $correo = self::normalizar($b['to'] ?? null) ?? $r->email;
        $categoria = (string) ($b['category'] ?? $b['Category'] ?? '');
        $orden = ['QUEUED' => 0, 'SENT' => 1, 'FAILED' => 1, 'DELIVERED' => 2, 'READ' => 3, 'REPLIED' => 4];
        $subir = fn (string $a, array $extra = []) => DB::table($tabla)->where('id', $r->id)
            ->update(($orden[$a] > ($orden[$r->status] ?? 0) ? ['status' => $a] : []) + $extra + ['updated_at' => now()]);

        return DB::transaction(function () use ($estado, $r, $c, $correo, $categoria, $subir, $tabla) {
            switch ($estado) {
                case 'Sent':
                    $subir('DELIVERED', ['delivered_at' => $r->delivered_at ?? now()]);

                    return "Entregado a {$correo} ({$c->code}).";
                case 'Opened':
                    $subir('READ', ['read_at' => $r->read_at ?? now()]);

                    return "Abierto por {$correo} ({$c->code}).";
                case 'Clicked':
                    $subir('READ', ['read_at' => $r->read_at ?? now(), 'clicked_at' => $r->clicked_at ?? now()]);

                    return "Clic de {$correo} ({$c->code}).";
                case 'Unsubscribed':
                    self::revocar($r, $c, 'MESSAGE', "Baja desde el enlace del proveedor de correo, campaña {$c->code}.");
                    $correo && self::suprimir($c->brand_id, $correo, 'UNSUBSCRIBE', "Baja desde {$c->code}", $r->customer_id, $c->id);

                    return "Baja de {$correo} ({$c->code}).";
                case 'AbuseReport':
                    self::revocar($r, $c, 'MESSAGE', "Marcó como correo no deseado {$c->code}.");
                    $correo && self::suprimir($c->brand_id, $correo, 'COMPLAINT', "Queja en {$c->code}", $r->customer_id, $c->id);

                    return "Queja de {$correo} ({$c->code}): suprimido.";
                case 'Error':
                    $motivo = mb_substr($categoria !== '' ? $categoria : 'Unknown', 0, 60);
                    if ($r->status !== 'DELIVERED' && $r->status !== 'READ') {
                        DB::table($tabla)->where('id', $r->id)->update(['status' => 'FAILED', 'failure_reason' => $motivo, 'updated_at' => now()]);
                    }
                    if (! $correo || in_array($categoria, self::NO_CUENTAN, true)) {
                        return "Falla {$motivo} de {$correo} ({$c->code}): no es del destinatario, no cuenta como rebote.";
                    }
                    if (in_array($categoria, self::DUROS, true)) {
                        self::suprimir($c->brand_id, $correo, 'HARD_BOUNCE', "Rebote duro ({$motivo}) en {$c->code}", $r->customer_id, $c->id);

                        return "Rebote duro de {$correo} ({$motivo}): suprimido.";
                    }
                    $s = self::reboteBlando($c->brand_id, $correo, "{$motivo} en {$c->code}", $r->customer_id, $c->id);

                    return "Rebote blando de {$correo} ({$motivo}): {$s->soft_bounces} de ".self::limiteBlandos().($s->active ? ', suprimido.' : '.');
                default:
                    return 'Aviso «'.mb_substr($estado, 0, 30)."» de {$correo}: sin cambios.";
            }
        });
    }

    /* ------------------------------------------------------------ CMP-11 lista de supresión */

    public static function supresiones(array $f): array
    {
        $q = DB::table('email_suppressions as s')->join('brands as b', 'b.id', '=', 's.brand_id')->leftJoin('customers as c', 'c.id', '=', 's.customer_id')
            ->leftJoin('campaigns as k', 'k.id', '=', 's.campaign_id')
            ->when($f['brand_id'] ?? null, fn ($q, $v) => $q->where('s.brand_id', $v))
            ->when($f['reason'] ?? null, fn ($q, $v) => $q->where('s.reason', $v))
            ->when(($f['active'] ?? '') !== '', fn ($q) => $q->where('s.active', filter_var($f['active'], FILTER_VALIDATE_BOOLEAN)))
            ->when($f['q'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w->where('s.email', 'ilike', '%'.addcslashes($v, '%_\\').'%')->orWhere('c.full_name', 'ilike', '%'.addcslashes($v, '%_\\').'%')));
        $resumen = DB::table('email_suppressions')->where('active', true)->groupBy('reason')->selectRaw('reason, count(*) AS n')->pluck('n', 'reason');

        return ['data' => $q->orderByDesc('s.updated_at')->limit(300)->get(['s.id', 's.email', 's.reason', 's.active', 's.soft_bounces', 's.detail', 's.updated_at', 's.created_at',
            'b.name as brand_name', 's.brand_id', 'c.full_name as customer_name', 'k.code as campaign_code']),
            'summary' => collect(self::MOTIVOS)->map(fn ($l, $k) => (int) ($resumen[$k] ?? 0)), 'reasons' => self::MOTIVOS, 'soft_limit' => self::limiteBlandos()];
    }

    /** Quita a alguien de la lista (por ejemplo, un rebote por un buzón lleno que ya se arregló). La baja y la queja no se quitan. */
    public static function reactivar(string $id, string $motivo): object
    {
        $motivo = S::motivo($motivo, 'RN-CMP-21', 'Indica por qué vuelve a recibir correos.');
        $s = DB::table('email_suppressions')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
        in_array($s->reason, ['UNSUBSCRIBE', 'COMPLAINT'], true) && RuleError::fail('RN-CMP-21', 'Una baja o una queja no se quita desde aquí: el cliente vuelve a aceptar promociones con su consentimiento.');
        DB::table('email_suppressions')->where('id', $id)->update(['active' => false, 'soft_bounces' => 0, 'detail' => mb_substr("Reactivado: {$motivo}", 0, 255), 'updated_at' => now()]);

        return DB::table('email_suppressions')->where('id', $id)->first();
    }
}
