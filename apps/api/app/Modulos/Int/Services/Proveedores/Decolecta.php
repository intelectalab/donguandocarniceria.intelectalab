<?php

namespace App\Modulos\Int\Services\Proveedores;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

/**
 * Consulta de RUC (SUNAT), DNI (RENIEC) y tipo de cambio SUNAT con Decolecta (api.decolecta.com, antes apis.net.pe).
 *
 * La contrata la plataforma: el token va en el .env del servidor (DECOLECTA_TOKEN), nunca en la base ni en pantalla.
 * Sin token, configurado() es false y cada módulo sigue con sus datos de prueba.
 *
 *   GET /v1/sunat/ruc?numero=…         → razon_social, estado, condicion, direccion, ubigeo, distrito, provincia, departamento
 *   GET /v1/reniec/dni?numero=…        → first_name, first_last_name, second_last_name, full_name
 *   GET /v1/tipo-cambio/sunat?date=…   → buy_price, sell_price, date (los precios llegan como texto)
 *
 * Un número que el proveedor no tiene devuelve null; una caída, un token inválido o el límite de consultas lanzan
 * \RuntimeException con el motivo, para que la pantalla diga que se valide a mano.
 */
final class Decolecta
{
    public static function configurado(): bool
    {
        return (string) config('services.decolecta.token') !== '';
    }

    /** @return array{legal_name: string, status: ?string, condition: ?string, fiscal_address: ?string, ubigeo: ?string}|null */
    public static function ruc(string $ruc): ?array
    {
        if (! preg_match('/^\d{11}$/', $ruc)) {
            return null;
        }
        $j = self::consultar('sunat/ruc', ['numero' => $ruc]);
        if (! $j || empty($j['razon_social'])) {
            return null;
        }
        $direccion = trim(preg_replace('/\s+/', ' ', (string) ($j['direccion'] ?? '')));
        $lugar = implode(', ', array_filter([$j['distrito'] ?? null, $j['provincia'] ?? null, $j['departamento'] ?? null], fn ($x) => $x && $x !== '-'));

        return [
            'legal_name' => trim((string) $j['razon_social']),
            'status' => isset($j['estado']) ? strtoupper(trim((string) $j['estado'])) : null,
            'condition' => isset($j['condicion']) ? strtoupper(trim((string) $j['condicion'])) : null,
            'fiscal_address' => $direccion !== '' && $direccion !== '-' ? trim($direccion.($lugar ? ', '.$lugar : '')) : null,
            'ubigeo' => isset($j['ubigeo']) && preg_match('/^\d{6}$/', (string) $j['ubigeo']) ? (string) $j['ubigeo'] : null,
        ];
    }

    /** @return array{name: string, first_name: ?string, last_names: ?string}|null */
    public static function dni(string $dni): ?array
    {
        if (! preg_match('/^\d{8}$/', $dni)) {
            return null;
        }
        $j = self::consultar('reniec/dni', ['numero' => $dni]);
        if (! $j || (empty($j['first_name']) && empty($j['full_name']))) {
            return null;
        }
        $apellidos = trim(($j['first_last_name'] ?? '').' '.($j['second_last_name'] ?? ''));
        $nombre = ! empty($j['first_name']) ? trim($j['first_name'].' '.$apellidos) : trim((string) $j['full_name']);

        return ['name' => self::titulo($nombre), 'first_name' => isset($j['first_name']) ? self::titulo($j['first_name']) : null, 'last_names' => $apellidos ? self::titulo($apellidos) : null];
    }

    /** @return array{buy: float, sell: float, published_on: string}|null */
    public static function tipoCambio(string $fecha): ?array
    {
        $j = self::consultar('tipo-cambio/sunat', ['date' => $fecha]);
        if (! $j || ! is_numeric($j['buy_price'] ?? null) || ! is_numeric($j['sell_price'] ?? null)) {
            return null;
        }
        if (($j['base_currency'] ?? 'USD') !== 'USD') {
            throw new \RuntimeException('El proveedor devolvió el tipo de cambio de otra moneda.');
        }

        return ['buy' => round((float) $j['buy_price'], 3), 'sell' => round((float) $j['sell_price'], 3), 'published_on' => (string) ($j['date'] ?? $fecha)];
    }

    /** GET al proveedor. null = no lo tiene (404, 422 o 400 de dato inválido); excepción = no se pudo consultar. */
    private static function consultar(string $ruta, array $q): ?array
    {
        if (! self::configurado()) {
            throw new \RuntimeException('Falta el token de Decolecta (DECOLECTA_TOKEN) en el servidor.');
        }
        try {
            $r = self::http()->get(rtrim((string) config('services.decolecta.url'), '/').'/'.$ruta, $q);
        } catch (\Throwable $e) {
            throw new \RuntimeException('SUNAT/RENIEC no respondió a tiempo.');
        }
        if (in_array($r->status(), [400, 404, 422], true)) {
            return null;
        }
        if (in_array($r->status(), [401, 403], true)) {
            throw new \RuntimeException('El token de Decolecta no es válido o venció.');
        }
        if ($r->status() === 429) {
            throw new \RuntimeException('Se llegó al límite de consultas del plan de Decolecta.');
        }
        if (! $r->successful() || ! is_array($r->json())) {
            throw new \RuntimeException('El proveedor de consultas respondió con error (HTTP '.$r->status().').');
        }

        return $r->json();
    }

    private static function http(): PendingRequest
    {
        return Http::withToken((string) config('services.decolecta.token'))->acceptJson()->timeout(8)->connectTimeout(4)->withOptions(['allow_redirects' => false]);
    }

    /** «DELGADO HUAMANI» → «Delgado Huamani». */
    private static function titulo(string $s): string
    {
        return mb_convert_case(mb_strtolower(trim($s)), MB_CASE_TITLE, 'UTF-8');
    }
}
