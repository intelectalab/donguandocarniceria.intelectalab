<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Adaptador de Google Maps (GoogleMapsAdapter): geocodificación de direcciones (texto → pin con su confianza).
 * La clave es de la plataforma (GOOGLE_MAPS_GEOCODING_KEY en el .env del servidor, una sola para todas las empresas,
 * con el costo dentro del plan): una empresa recién registrada ubica sus direcciones sin configurar nada.
 * Una empresa que prefiera usar su propia cuenta la carga en Integraciones («api_key» del conector) y esa va primero.
 * La clave se queda en el servidor: el navegador nunca la ve. Las calles del mapa son de otro proveedor (Stadia Maps).
 */
final class GoogleMaps
{
    public const API = 'https://maps.googleapis.com/maps/api/geocode/json';

    /** Qué tan preciso es el punto según Google. */
    private const CONFIANZA = ['ROOFTOP' => 0.95, 'RANGE_INTERPOLATED' => 0.85, 'GEOMETRIC_CENTER' => 0.6, 'APPROXIMATE' => 0.4];

    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'Google Maps no respondió'] : ['ok' => true];
        }
        try {
            self::geocodificar($c, 'Plaza de Armas, Lima');

            return ['ok' => true];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /** El conector de mapas de la empresa listo para usar (producción, activo y con su clave), o null. */
    public static function delaEmpresa(): ?object
    {
        $c = DB::table('integration_connectors')->where('kind', 'MAPS')->where('adapter', 'GoogleMapsAdapter')->where('environment', 'PRODUCTION')
            ->whereIn('status', ['ACTIVE', 'ERROR'])->orderBy('created_at')->first();

        return $c && DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'api_key')->where('status', 'ACTIVE')
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))->where('secret_enc', 'like', 'enc:v2:%')->exists() ? $c : null;
    }

    /**
     * Pin para una dirección en Perú, o null si Google no la encuentra.
     *
     * @return array{lat: float, lng: float, confidence: float, district: ?string, formatted: ?string}|null
     */
    public static function geocodificar(object $c, string $texto): ?array
    {
        $clave = Credenciales::secreto($c->id, 'api_key');
        if (! $clave) {
            throw new \RuntimeException('Falta la credencial api_key de Google Maps: cárgala en Integraciones › Credenciales');
        }

        return self::conClave($clave, $texto);
    }

    /** La clave de Google de la plataforma, o null si el servidor no la tiene. */
    public static function clavePlataforma(): ?string
    {
        $k = trim((string) config('services.google_maps.geocoding_key'));

        return $k !== '' ? $k : null;
    }

    /**
     * Pin con una clave dada (la de la plataforma o la de la empresa).
     *
     * @return array{lat: float, lng: float, confidence: float, district: ?string, formatted: ?string}|null
     */
    public static function conClave(string $clave, string $texto): ?array
    {
        $j = self::consultar($clave, $texto);
        $r = $j['results'][0] ?? null;
        if (! $r || ! isset($r['geometry']['location']['lat'], $r['geometry']['location']['lng'])) {
            return null;
        }
        $distrito = null;
        foreach ($r['address_components'] ?? [] as $p) {
            $tipos = $p['types'] ?? [];
            if (array_intersect($tipos, ['locality', 'sublocality', 'administrative_area_level_3'])) {
                $distrito = $p['long_name'] ?? null;
                if (in_array('locality', $tipos, true)) {
                    break;
                }
            }
        }
        $confianza = self::CONFIANZA[$r['geometry']['location_type'] ?? ''] ?? 0.5;
        if (! empty($r['partial_match'])) {
            $confianza = min($confianza, 0.6);   // Google adivinó parte de la dirección: se confirma a mano (RN-CLI-05)
        }

        return ['lat' => round((float) $r['geometry']['location']['lat'], 6), 'lng' => round((float) $r['geometry']['location']['lng'], 6),
            'confidence' => $confianza, 'district' => $distrito, 'formatted' => $r['formatted_address'] ?? null];
    }

    private static function consultar(string $clave, string $texto): array
    {
        $r = Http::acceptJson()->timeout(8)->connectTimeout(4)->withOptions(['allow_redirects' => false])
            ->get(self::API, ['address' => mb_substr($texto, 0, 255), 'components' => 'country:PE', 'region' => 'pe', 'language' => 'es', 'key' => $clave]);
        $estado = $r->json('status');
        if (! $r->successful() || ! in_array($estado, ['OK', 'ZERO_RESULTS'], true)) {
            // El mensaje de Google nunca trae la clave; igual se quita por si acaso.
            $msg = str_replace($clave, '••••', (string) ($r->json('error_message') ?? ''));
            throw new \RuntimeException('Google Maps: '.($estado ?: 'HTTP '.$r->status()).($msg ? ' · '.$msg : ''));
        }

        return $r->json();
    }
}
