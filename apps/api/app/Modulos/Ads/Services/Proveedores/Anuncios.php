<?php

namespace App\Modulos\Ads\Services\Proveedores;

use Illuminate\Support\Facades\DB;

/**
 * Adaptador de las APIs de anuncios (AdsApiAdapter): un conector por plataforma (Meta, Google o TikTok, según su
 * proveedor) y una clase por API. Trae el gasto de un día por anuncio para la importación de ADS (RN-ADS-01/02).
 *
 * Cada plataforma devuelve filas en la moneda de la cuenta publicitaria:
 * [campaign (id en la plataforma), ad (id en la plataforma), spend, impressions, clicks, leads, conversions].
 */
final class Anuncios
{
    /** Proveedor del conector => [plataforma en ADS, clase]. */
    public const PLATAFORMAS = [
        'META_ADS' => ['META', MetaAds::class], 'GOOGLE_ADS' => ['GOOGLE', GoogleAds::class], 'TIKTOK_ADS' => ['TIKTOK', TikTokAds::class],
    ];

    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    /** La clase de la API del conector, o null si el proveedor no es de anuncios. */
    private static function api(object $c): ?string
    {
        return self::PLATAFORMAS[$c->provider][1] ?? null;
    }

    public static function listo(object $c): bool
    {
        $api = self::api($c);

        return $api !== null && $api::listo($c);
    }

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'HTTP 503 Service Unavailable: la plataforma de anuncios no respondió'] : ['ok' => true];
        }
        $api = self::api($c);
        if (! $api) {
            return ['ok' => false, 'error' => 'El proveedor del conector debe ser META_ADS, GOOGLE_ADS o TIKTOK_ADS.'];
        }
        try {
            return $api::probar($c);
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /**
     * El conector real que trae el gasto de una cuenta publicitaria: el que tiene enlazado o, si no, el de su plataforma
     * en producción (activo o en error) con sus credenciales cargadas. Null = la cuenta sigue con el gasto simulado.
     */
    public static function conectorDe(object $cuenta): ?object
    {
        $q = DB::table('integration_connectors')->where('kind', 'ADS')->where('adapter', 'AdsApiAdapter')->where('environment', 'PRODUCTION')
            ->whereIn('status', ['ACTIVE', 'ERROR']);
        $c = $cuenta->connector_id ? (clone $q)->where('id', $cuenta->connector_id)->first() : null;
        if (! $c) {
            $proveedor = array_search($cuenta->platform, array_map(fn ($p) => $p[0], self::PLATAFORMAS), true);
            $c = $proveedor ? (clone $q)->where('provider', $proveedor)->orderBy('created_at')->first() : null;
        }

        return $c && self::listo($c) ? $c : null;
    }

    /** Gasto de un día (fecha en la zona de la cuenta) por anuncio. */
    public static function gasto(object $c, object $cuenta, string $fecha): array
    {
        $api = self::api($c) ?? throw new \RuntimeException('El conector no es de una plataforma de anuncios.');

        return $api::gasto($c, $cuenta, $fecha);
    }
}
