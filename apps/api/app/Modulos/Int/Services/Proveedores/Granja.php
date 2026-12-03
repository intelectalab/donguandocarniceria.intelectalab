<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Modulos\Api\Services\Webhooks as Destinos;
use App\Modulos\Grj\Services\GranjaService;
use App\Modulos\Int\Services\Credenciales;
use Illuminate\Support\Facades\Http;

/**
 * Adaptador de la granja relacionada (GranjaApiAdapter).
 *
 * Cómo se conecta:
 *  - La granja manda cada envío (NTI o factura) como aviso firmado a la URL del endpoint de Integraciones › Webhooks
 *    (HMAC-SHA256 del cuerpo con el secreto del endpoint, en la cabecera x-signature). Aquí se valida su forma y se
 *    entrega a GRJ (GranjaService::ingresar), que lo deja idempotente por documento y crea los lotes.
 *  - «Probar conexión» llama a la API de la granja ({base_url}/health) con la credencial «api_key»; solo si su dominio
 *    está en internet (nunca a una dirección privada).
 *
 * Forma del aviso (o la misma dentro de {"event": "dispatch.created", "data": {...}}):
 *   {"farm_tenant": "GRANJA-01", "document_type": "NTI"|"INVOICE", "document_number": "NTI-000123",
 *    "dispatched_at": "2026-12-02T06:30:00-05:00", "order_ref": "OC-55",
 *    "lines": [{"item_code": "POLLO-ENT", "item_name": "Pollo entero", "lot_code": "G-0912", "qty": 40,
 *               "weight_kg": 92.4, "unit_price": 7.8, "origin": {"galpon": "3"}}]}
 */
final class Granja
{
    private const MAX_LINEAS = 500;

    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'La API de la granja no respondió'] : ['ok' => true];
        }
        try {
            $base = rtrim((string) (json_decode((string) ($c->config ?? '{}'), true)['base_url'] ?? ''), '/');
            if (! str_starts_with($base, 'https://')) {
                return ['ok' => false, 'error' => 'Falta la dirección de la API de la granja (https) en la configuración del conector.'];
            }
            self::hostPublico($base);
            $clave = Credenciales::secreto($c->id, 'api_key') ?? throw new \RuntimeException('Falta la credencial api_key de la granja: cárgala en Integraciones › Credenciales');
            $r = Http::withToken($clave)->acceptJson()->timeout(10)->connectTimeout(5)->withOptions(['allow_redirects' => false])->get($base.'/health');

            return $r->successful() ? ['ok' => true] : ['ok' => false, 'error' => 'La API de la granja respondió HTTP '.$r->status()];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /** Procesador del aviso firmado (Webhooks::$procesadores['GRANJA_API']). */
    public static function webhook(array $cuerpo, object $c, object $evento): string
    {
        $p = isset($cuerpo['data']) && is_array($cuerpo['data']) ? $cuerpo['data'] : $cuerpo;
        $envio = self::envio($p);
        $r = GranjaService::ingresar($envio, null, 'WEBHOOK');
        $d = $r['dispatch'];

        return $r['duplicate']
            ? "Envío {$envio['document_number']} repetido: ya estaba recibido."
            : "Envío {$envio['document_number']} recibido en Granja (".($d->status ?? 'registrado').').';
    }

    /** Valida y limpia el envío: solo los campos conocidos, con sus tipos y largos. */
    private static function envio(array $p): array
    {
        $texto = function (mixed $v, int $max, string $campo, bool $requerido = true): ?string {
            if ($v === null || $v === '') {
                if ($requerido) {
                    throw new \InvalidArgumentException("El envío de la granja llegó sin «{$campo}».");
                }

                return null;
            }
            if (! is_scalar($v) || mb_strlen((string) $v) > $max || preg_match('/[\x00-\x1F]/', (string) $v)) {
                throw new \InvalidArgumentException("«{$campo}» del envío de la granja no es válido.");
            }

            return trim((string) $v);
        };
        $numero = function (mixed $v, string $campo, bool $requerido = true): ?float {
            if ($v === null || $v === '') {
                if ($requerido) {
                    throw new \InvalidArgumentException("Una línea del envío llegó sin «{$campo}».");
                }

                return null;
            }
            if (! is_numeric($v) || (float) $v < 0 || (float) $v > 1e7) {
                throw new \InvalidArgumentException("«{$campo}» de una línea del envío no es un número válido.");
            }

            return (float) $v;
        };
        $tipo = strtoupper((string) ($p['document_type'] ?? ''));
        if (! in_array($tipo, ['NTI', 'INVOICE'], true)) {
            throw new \InvalidArgumentException('El tipo de documento del envío debe ser NTI o INVOICE.');
        }
        $fecha = $texto($p['dispatched_at'] ?? null, 40, 'dispatched_at', false);
        if ($fecha !== null && strtotime($fecha) === false) {
            throw new \InvalidArgumentException('La fecha del envío de la granja no es válida.');
        }
        $lineas = $p['lines'] ?? [];
        if (! is_array($lineas) || ! array_is_list($lineas) || count($lineas) > self::MAX_LINEAS) {
            throw new \InvalidArgumentException('Las líneas del envío deben ser una lista de hasta '.self::MAX_LINEAS.'.');
        }

        return array_filter([
            'farm_tenant' => $texto($p['farm_tenant'] ?? null, 60, 'farm_tenant'),
            'document_type' => $tipo,
            'document_number' => $texto($p['document_number'] ?? null, 40, 'document_number'),
            'dispatched_at' => $fecha,
            'order_ref' => $texto($p['order_ref'] ?? null, 40, 'order_ref', false),
            'lines' => array_map(fn ($l) => is_array($l) ? array_filter([
                'item_code' => $texto($l['item_code'] ?? null, 60, 'item_code'),
                'item_name' => $texto($l['item_name'] ?? null, 160, 'item_name', false),
                'lot_code' => $texto($l['lot_code'] ?? null, 60, 'lot_code', false),
                'qty' => $numero($l['qty'] ?? null, 'qty', false),
                'weight_kg' => $numero($l['weight_kg'] ?? null, 'weight_kg'),
                'unit_price' => $numero($l['unit_price'] ?? null, 'unit_price', false),
                'origin' => is_array($l['origin'] ?? null) ? array_slice(array_map(fn ($v) => is_scalar($v) ? mb_substr((string) $v, 0, 120) : null, $l['origin']), 0, 20, true) : null,
            ], fn ($v) => $v !== null) : throw new \InvalidArgumentException('Una línea del envío no es válida.'), $lineas),
        ], fn ($v) => $v !== null);
    }

    /** La API de la granja debe estar en internet: a una dirección privada no se le manda la clave. */
    private static function hostPublico(string $url): void
    {
        $host = Destinos::hostDe($url);
        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : (@gethostbynamel($host) ?: []);
        if (! $ips) {
            throw new \RuntimeException("No se encontró el dominio {$host}.");
        }
        foreach ($ips as $ip) {
            if (Destinos::esIpPrivada($ip)) {
                throw new \RuntimeException("{$host} apunta a una dirección privada: la API de la granja debe estar en internet.");
            }
        }
    }
}
