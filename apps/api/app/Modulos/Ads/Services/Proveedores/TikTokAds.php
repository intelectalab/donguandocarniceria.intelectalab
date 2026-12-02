<?php

namespace App\Modulos\Ads\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Gasto de TikTok Ads con la TikTok API for Business: reporte integrado (BASIC, por anuncio y día).
 *
 * Qué necesita: en Credenciales del conector, «access_token» (token de la app de TikTok for Business con permiso de
 * reportes sobre los anunciantes). En ADS › Cuentas publicitarias, el identificador de cada cuenta es su ID de
 * anunciante (advertiser_id). La versión de la API se cambia con «api_version».
 */
final class TikTokAds
{
    public const API = 'https://business-api.tiktok.com/open_api';

    public const VERSION = 'v1.3';

    public static function listo(object $c): bool
    {
        return DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'access_token')->where('status', 'ACTIVE')
            ->where('secret_enc', 'like', 'enc:v2:%')->exists();
    }

    public static function probar(object $c): array
    {
        $r = self::http($c)->get(self::url($c, 'user/info/'));

        return self::bien($r) ? ['ok' => true] : ['ok' => false, 'error' => self::error($r)];
    }

    public static function gasto(object $c, object $cuenta, string $fecha): array
    {
        $anunciante = preg_replace('/\D/', '', (string) $cuenta->external_id);
        if (strlen($anunciante) < 10 || strlen($anunciante) > 25) {
            throw new \RuntimeException("La cuenta {$cuenta->name} debe tener como identificador su ID de anunciante de TikTok (advertiser_id).");
        }
        $filas = [];
        $http = self::http($c);
        for ($pagina = 1, $total = 1; $pagina <= $total && $pagina <= 40; $pagina++) {
            $r = $http->get(self::url($c, 'report/integrated/get/'), [
                'advertiser_id' => $anunciante, 'report_type' => 'BASIC', 'data_level' => 'AUCTION_AD', 'dimensions' => json_encode(['ad_id']),
                'metrics' => json_encode(['campaign_id', 'spend', 'impressions', 'clicks', 'conversion']), 'start_date' => $fecha, 'end_date' => $fecha,
                'page' => $pagina, 'page_size' => 1000,
            ]);
            if (! self::bien($r)) {
                throw new \RuntimeException(self::error($r));
            }
            foreach ((array) $r->json('data.list', []) as $x) {
                $m = $x['metrics'] ?? [];
                $filas[] = ['campaign' => (string) ($m['campaign_id'] ?? ''), 'ad' => (string) ($x['dimensions']['ad_id'] ?? ''), 'spend' => (float) ($m['spend'] ?? 0),
                    'impressions' => (int) ($m['impressions'] ?? 0), 'clicks' => (int) ($m['clicks'] ?? 0), 'leads' => 0.0, 'conversions' => (float) ($m['conversion'] ?? 0)];
            }
            $total = max(1, (int) $r->json('data.page_info.total_page', 1));
        }

        return $filas;
    }

    private static function url(object $c, string $ruta): string
    {
        $v = (string) ((json_decode((string) ($c->config ?? '{}'), true) ?: [])['api_version'] ?? self::VERSION);

        return self::API.'/'.(preg_match('/^v\d\.\d$/', $v) ? $v : self::VERSION).'/'.$ruta;
    }

    private static function http(object $c): PendingRequest
    {
        $token = Credenciales::secreto($c->id, 'access_token') ?? throw new \RuntimeException('Falta la credencial access_token de TikTok Ads: cárgala en Integraciones › Credenciales');

        return Http::withHeaders(['Access-Token' => $token])->acceptJson()->timeout(20)->connectTimeout(5)->withOptions(['allow_redirects' => false]);
    }

    private static function bien(Response $r): bool
    {
        return $r->successful() && (int) $r->json('code', -1) === 0;
    }

    private static function error(Response $r): string
    {
        $codigo = $r->json('code');

        return mb_substr('TikTok Ads'.($codigo !== null ? " {$codigo}" : '').': '.($r->json('message') ?: 'HTTP '.$r->status()), 0, 250);
    }
}
