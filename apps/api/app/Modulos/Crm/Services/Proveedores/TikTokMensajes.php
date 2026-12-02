<?php

namespace App\Modulos\Crm\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Adaptador de mensajes directos de TikTok (TikTokMessagingAdapter, TikTok Business Messaging API).
 *
 * Qué necesita para conectar:
 *  - En Integraciones › Credenciales del conector: «access_token» (token de TikTok for Business de la cuenta de empresa,
 *    con el permiso de mensajes directos aprobado).
 *  - En Integraciones › Webhooks: el secreto de firma = el «App secret» de la app de TikTok (TikTok-Signature).
 *  - En CRM › Números y cuentas: el «ID de la cuenta» de empresa de TikTok (business_id) en la cuenta de TikTok.
 *
 * Se responde a la conversación (TikTok no deja escribir primero: la ventana de 48 h y el tope de 10 mensajes seguidos
 * los controla CRM antes de encolar). TikTok responde HTTP 200 con «code» distinto de 0 cuando algo falla.
 */
final class TikTokMensajes
{
    public const API = 'https://business-api.tiktok.com/open_api';

    public const VERSION = 'v1.3';

    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    public static function listo(object $c): bool
    {
        return DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'access_token')->where('status', 'ACTIVE')
            ->where('secret_enc', 'like', 'enc:v2:%')->exists();
    }

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'HTTP 503 Service Unavailable: TikTok no respondió'] : ['ok' => true];
        }
        $cuenta = DB::table('messaging_channels')->where('connector_id', $c->id)->where('kind', 'TIKTOK')->whereNotNull('external_id')->value('external_id');
        if (! $cuenta) {
            return ['ok' => false, 'error' => 'Falta el ID de la cuenta de empresa de TikTok: cárgalo en CRM › Números y cuentas.'];
        }
        try {
            $r = self::http($c)->get(self::url($c, 'business/get/'), ['business_id' => $cuenta, 'fields' => json_encode(['username', 'display_name'])]);

            return self::bien($r) ? ['ok' => true] : ['ok' => false, 'error' => self::error($r)];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    public function enviar(object $c, object $m): array
    {
        try {
            $r = self::http($c)->post(self::url($c, 'business/message/send/'), self::cuerpo(json_decode((string) $m->payload, true) ?: []));
            if (! self::bien($r)) {
                return ['ok' => false, 'error' => self::error($r)];
            }
            $ref = $r->json('data.message_id') ?? $r->json('data.message.message_id');

            return $ref ? ['ok' => true, 'ref' => mb_substr((string) $ref, 0, 255)] : ['ok' => false, 'error' => 'TikTok aceptó la llamada pero no devolvió el id del mensaje.'];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /**
     * Respuesta a la conversación: texto. Los archivos van como enlace dentro del texto (TikTok pide subirlos antes a su
     * propia biblioteca de medios, y un enlace https funciona igual para el cliente).
     */
    public static function cuerpo(array $p): array
    {
        $cuenta = trim((string) ($p['from_id'] ?? ''));
        $conversacion = trim((string) ($p['to'] ?? ''));
        if (! preg_match('/^[A-Za-z0-9_.:\-]{3,128}$/', $cuenta)) {
            throw new \RuntimeException('Falta el ID de la cuenta de empresa de TikTok en CRM › Números y cuentas.');
        }
        if (! preg_match('/^[A-Za-z0-9_.:\-]{3,128}$/', $conversacion)) {
            throw new \RuntimeException('La conversación de TikTok no es válida.');
        }
        $texto = trim((string) ($p['text'] ?? ''));
        if (isset($p['media']['url'])) {
            if (! str_starts_with((string) $p['media']['url'], 'https://')) {
                throw new \RuntimeException('El archivo se envía por un enlace https.');
            }
            $texto = trim($texto."\n".$p['media']['url']);
        }
        if ($texto === '') {
            throw new \RuntimeException('El mensaje está vacío.');
        }

        return ['business_id' => $cuenta, 'recipient_type' => 'CONVERSATION', 'recipient' => $conversacion, 'message_type' => 'TEXT',
            'text' => ['body' => mb_substr($texto, 0, 1000)]];
    }

    private static function url(object $c, string $ruta): string
    {
        $v = (string) ((json_decode((string) ($c->config ?? '{}'), true) ?: [])['api_version'] ?? self::VERSION);
        $v = preg_match('/^v\d\.\d$/', $v) ? $v : self::VERSION;

        return self::API.'/'.$v.'/'.ltrim($ruta, '/');
    }

    private static function http(object $c): PendingRequest
    {
        $token = Credenciales::secreto($c->id, 'access_token');
        if (! $token) {
            throw new \RuntimeException('Falta la credencial access_token de TikTok: cárgala en Integraciones › Credenciales');
        }

        return Http::withHeaders(['Access-Token' => $token])->acceptJson()->asJson()->timeout(15)->connectTimeout(5)->withOptions(['allow_redirects' => false]);
    }

    private static function bien(Response $r): bool
    {
        return $r->successful() && (int) $r->json('code', -1) === 0;
    }

    /** «TikTok 40001: Invalid access token» */
    private static function error(Response $r): string
    {
        $codigo = $r->json('code');

        return mb_substr('TikTok'.($codigo !== null ? " {$codigo}" : '').': '.($r->json('message') ?: 'HTTP '.$r->status()), 0, 250);
    }
}
