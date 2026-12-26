<?php

namespace App\Modulos\Ads\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Gasto de Google Ads con la API de Google Ads (GAQL sobre ad_group_ad, por día).
 *
 * Qué necesita, en Credenciales del conector: «client_id» y «client_secret» (cliente OAuth del proyecto de Google
 * Cloud que tiene aprobado el acceso a la API) y «refresh_token» (de quien autorizó el acceso a las cuentas). Desde el
 * 09/09/2026 Google ya no usa el developer token: el acceso va por el proyecto de Google Cloud, y Google anunció que
 * rechazará la cabecera en una versión futura, así que no se envía. En la configuración: «login_customer_id» si se entra por una cuenta administradora (MCC) y la versión de la
 * API. En ADS › Cuentas publicitarias, el identificador de cada cuenta es su ID de cliente (10 dígitos).
 */
final class GoogleAds
{
    public const API = 'https://googleads.googleapis.com';

    public const VERSION = 'v26';   // vigente hasta noviembre de 2027 (developers.google.com/google-ads/api/docs/sunset-dates)

    private const TOKEN = 'https://oauth2.googleapis.com/token';

    public const CREDENCIALES = ['client_id', 'client_secret', 'refresh_token'];

    public static function listo(object $c): bool
    {
        return DB::table('integration_credentials')->where('connector_id', $c->id)->whereIn('name', self::CREDENCIALES)->where('status', 'ACTIVE')
            ->where('secret_enc', 'like', 'enc:v2:%')->distinct()->count('name') === count(self::CREDENCIALES);
    }

    public static function probar(object $c): array
    {
        $r = self::http($c)->get(self::url($c, 'customers:listAccessibleCustomers'));

        return $r->successful() ? ['ok' => true] : ['ok' => false, 'error' => self::error($r)];
    }

    public static function gasto(object $c, object $cuenta, string $fecha): array
    {
        $cliente = preg_replace('/\D/', '', (string) $cuenta->external_id);
        if (strlen($cliente) !== 10) {
            throw new \RuntimeException("La cuenta {$cuenta->name} debe tener como identificador su ID de cliente de Google Ads (10 dígitos).");
        }
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
            throw new \RuntimeException('Fecha no válida.');
        }
        $consulta = 'SELECT campaign.id, ad_group_ad.ad.id, metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions '
            ."FROM ad_group_ad WHERE segments.date = '{$fecha}'";
        $http = self::http($c);
        $filas = [];
        $pagina = null;
        for ($i = 0; $i < 40; $i++) {
            $r = $http->post(self::url($c, "customers/{$cliente}/googleAds:search"), array_filter(['query' => $consulta, 'pageToken' => $pagina]));
            if (! $r->successful()) {
                throw new \RuntimeException(self::error($r));
            }
            foreach ((array) $r->json('results', []) as $x) {
                $filas[] = ['campaign' => (string) ($x['campaign']['id'] ?? ''), 'ad' => (string) ($x['adGroupAd']['ad']['id'] ?? ''),
                    'spend' => round(((int) ($x['metrics']['costMicros'] ?? 0)) / 1_000_000, 2), 'impressions' => (int) ($x['metrics']['impressions'] ?? 0),
                    'clicks' => (int) ($x['metrics']['clicks'] ?? 0), 'leads' => 0.0, 'conversions' => (float) ($x['metrics']['conversions'] ?? 0)];
            }
            $pagina = $r->json('nextPageToken');
            if (! $pagina) {
                break;
            }
        }

        return $filas;
    }

    private static function config(object $c): array
    {
        return json_decode((string) ($c->config ?? '{}'), true) ?: [];
    }

    private static function url(object $c, string $ruta): string
    {
        $v = (string) (self::config($c)['api_version'] ?? self::VERSION);

        return self::API.'/'.(preg_match('/^v\d{2}$/', $v) ? $v : self::VERSION).'/'.$ruta;
    }

    /** Pide a Google un token de acceso de una hora con el refresh token; con él, la consulta. */
    private static function http(object $c): PendingRequest
    {
        $s = [];
        foreach (self::CREDENCIALES as $k) {
            $s[$k] = Credenciales::secreto($c->id, $k) ?? throw new \RuntimeException('Falta «'.\App\Modulos\Int\Services\Adaptadores::nombreCredencial($k)."» de Google Ads: cárgala en Integraciones › Credenciales");
        }
        $t = Http::asForm()->acceptJson()->timeout(10)->connectTimeout(5)->withOptions(['allow_redirects' => false])->post(self::TOKEN, [
            'grant_type' => 'refresh_token', 'client_id' => $s['client_id'], 'client_secret' => $s['client_secret'], 'refresh_token' => $s['refresh_token'],
        ]);
        $acceso = $t->json('access_token');
        if (! $t->successful() || ! is_string($acceso)) {
            throw new \RuntimeException('Google no dio el acceso: '.mb_substr((string) ($t->json('error_description') ?? $t->json('error') ?? 'HTTP '.$t->status()), 0, 150));
        }
        $mcc = preg_replace('/\D/', '', (string) (self::config($c)['login_customer_id'] ?? ''));

        return Http::withToken($acceso)->withHeaders(array_filter(['login-customer-id' => strlen($mcc) === 10 ? $mcc : null]))
            ->acceptJson()->asJson()->timeout(20)->connectTimeout(5)->withOptions(['allow_redirects' => false]);
    }

    /** «Google Ads: … (CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION)»: el proyecto solo tiene acceso de prueba. */
    private static function error(Response $r): string
    {
        $j = $r->json();
        $j = is_array($j) && array_is_list($j) ? ($j[0] ?? []) : $j;
        $e = $j['error'] ?? [];
        $detalle = $e['details'][0]['errors'][0] ?? null;
        $codigo = $detalle ? implode(',', array_values((array) ($detalle['errorCode'] ?? []))) : ($e['status'] ?? null);
        $msg = $detalle['message'] ?? $e['message'] ?? 'HTTP '.$r->status();

        if ($codigo && str_contains($codigo, 'NOT_APPROVED_FOR_PRODUCTION')) {
            $msg = 'Tu proyecto de Google Cloud solo tiene acceso de prueba: pide el nivel Explorer o Basic en console.cloud.google.com › Google Ads API.';
        }

        return mb_substr('Google Ads: '.$msg.($codigo ? " ({$codigo})" : ''), 0, 250);
    }
}
