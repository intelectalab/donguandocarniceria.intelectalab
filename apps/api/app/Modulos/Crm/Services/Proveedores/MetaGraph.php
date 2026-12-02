<?php

namespace App\Modulos\Crm\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Lo común de la Graph API de Meta (WhatsApp Cloud API, Messenger e Instagram).
 *
 *  - El token sale cifrado de INT-03 (credencial «access_token»); nunca va en la configuración ni en la pantalla.
 *  - La versión de la API se cambia sin tocar código con «graph_version» en la configuración del conector.
 *  - Sin seguir redirecciones: la consulta (con el token) no puede terminar en otra dirección.
 */
abstract class MetaGraph
{
    public const API = 'https://graph.facebook.com';

    public const VERSION = 'v23.0';

    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    /** Nombres con que se carga el token en Integraciones (Meta lo llama «token de usuario del sistema»). */
    public const TOKENS = ['access_token', 'system_user_token'];

    /** ¿Tiene lo mínimo para salir a Meta? El token cargado (y cifrado) en Integraciones. */
    public static function listo(object $c): bool
    {
        return DB::table('integration_credentials')->where('connector_id', $c->id)->whereIn('name', self::TOKENS)->where('status', 'ACTIVE')
            ->where('secret_enc', 'like', 'enc:v2:%')->exists();
    }

    /** Configuración del conector (no secreta). */
    protected static function config(object $c): array
    {
        return json_decode((string) ($c->config ?? '{}'), true) ?: [];
    }

    protected static function url(object $c, string $ruta): string
    {
        $v = (string) (self::config($c)['graph_version'] ?? self::VERSION);
        $v = preg_match('/^v\d{1,2}\.\d$/', $v) ? $v : self::VERSION;

        return self::API.'/'.$v.'/'.ltrim($ruta, '/');
    }

    protected static function http(object $c): PendingRequest
    {
        $token = Credenciales::secreto($c->id, self::TOKENS[0]) ?? Credenciales::secreto($c->id, self::TOKENS[1]);
        if (! $token) {
            throw new \RuntimeException('Falta la credencial access_token del conector: cárgala en Integraciones › Credenciales');
        }

        return Http::withToken($token)->acceptJson()->asJson()->timeout(15)->connectTimeout(5)->withOptions(['allow_redirects' => false]);
    }

    /** «Meta 131047: Re-engagement message» a partir de la respuesta de error de la Graph API. */
    protected static function error(Response $r): string
    {
        $e = $r->json('error') ?? [];
        $detalle = $e['error_data']['details'] ?? $e['error_user_msg'] ?? null;
        $texto = trim(($e['message'] ?? 'HTTP '.$r->status()).($detalle ? ' · '.$detalle : ''));

        return mb_substr('Meta'.(isset($e['code']) ? ' '.$e['code'] : '').': '.$texto, 0, 250);
    }

    /** El número o la cuenta de CRM que atiende este conector (WhatsApp: uno solo por conector). */
    protected static function canal(object $c, ?string $red = null): ?object
    {
        return DB::table('messaging_channels')->where('connector_id', $c->id)->when($red, fn ($q) => $q->where('kind', $red))
            ->orderByRaw("CASE status WHEN 'ACTIVE' THEN 0 ELSE 1 END")->first();
    }

    protected static function contenido(object $m): array
    {
        return json_decode((string) $m->payload, true) ?: [];
    }
}
