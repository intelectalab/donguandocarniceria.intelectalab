<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Modulos\Del\Services\Base as Reparto;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Adaptador de una empresa de delivery tercera (DeliveryCompanyAdapter).
 *
 * La empresa manda el estado de cada envío como aviso firmado a la URL del endpoint de Integraciones › Webhooks
 * (HMAC-SHA256 del cuerpo con el secreto del endpoint, en la cabecera x-signature). El aviso se guarda como evento de la
 * ruta de tercero del pedido (de solo inserción) y, si es entregado, no entregado o devuelto, avisa a coordinación de
 * delivery. La parada no se cierra sola: la cierra la persona en Delivery.
 *
 * Forma del aviso: {"event_id": "..", "order_number": "P-000123", "status": "DELIVERED"|"FAILED"|"RETURNED"|"PICKED_UP"|"IN_TRANSIT",
 *   "tracking_code": "..", "occurred_at": "..", "reason": "Cliente ausente", "receiver_name": "..", "lat": .., "lng": ..}
 * En la configuración del conector, «RUC de la empresa» limita los avisos a las rutas de esa empresa.
 */
final class EmpresaDelivery
{
    /** Estado de la empresa => evento de la ruta. */
    private const EVENTOS = ['PICKED_UP' => 'DEPARTED', 'IN_TRANSIT' => 'POSITION', 'DELIVERED' => 'DELIVERED', 'FAILED' => 'FAILED', 'RETURNED' => 'RETURNED'];

    private const NOMBRES = ['PICKED_UP' => 'recogido', 'IN_TRANSIT' => 'en camino', 'DELIVERED' => 'entregado', 'FAILED' => 'no entregado', 'RETURNED' => 'devuelto'];

    public function probar(object $c): array
    {
        if ($c->environment === 'SANDBOX' || $c->adapter === 'FAKE') {
            return $c->simulate_down ? ['ok' => false, 'error' => 'La empresa de delivery no respondió'] : ['ok' => true];
        }

        return Avisos::endpointListo($c, 'la empresa de delivery');
    }

    /** Procesador del aviso firmado (Webhooks::$procesadores['DELIVERY_COMPANY']). */
    public static function webhook(array $b, object $c, object $evento): string
    {
        $estado = strtoupper(is_string($b['status'] ?? null) ? $b['status'] : '');
        if (! isset(self::EVENTOS[$estado])) {
            throw new \InvalidArgumentException('Estado del envío no reconocido: debe ser '.implode(', ', array_keys(self::EVENTOS)).'.');
        }
        $pedido = is_scalar($b['order_number'] ?? null) ? trim((string) $b['order_number']) : '';
        if (! preg_match('/^[A-Za-z0-9\-_.\/]{1,40}$/', $pedido)) {
            throw new \InvalidArgumentException('El aviso llegó sin un número de pedido válido.');
        }
        $lat = $b['lat'] ?? null;
        $lng = $b['lng'] ?? null;
        $conLugar = is_numeric($lat) && is_numeric($lng) && abs((float) $lat) <= 90 && abs((float) $lng) <= 180;
        if ($estado === 'IN_TRANSIT' && ! $conLugar) {
            return "Pedido {$pedido} en camino (sin posición: no se guarda).";
        }
        try {
            $at = isset($b['occurred_at']) && is_scalar($b['occurred_at']) ? Carbon::parse((string) $b['occurred_at']) : now();
        } catch (\Throwable) {
            throw new \InvalidArgumentException('La hora del aviso no es válida.');
        }
        $at = $at->gt(now()->addMinutes(5)) ? now() : $at;

        $parada = self::parada($pedido, $c);
        if (! $parada) {
            throw new \RuntimeException("El pedido {$pedido} no está en una ruta de esta empresa de delivery.");
        }
        $clave = 'dlv-'.substr(hash('sha256', $c->id.'|'.$pedido.'|'.$estado.'|'.$at->toIso8601String()), 0, 40);
        if (Reparto::repetido($clave)) {
            return "Pedido {$pedido} {$estado}: repetido.";
        }
        $limpio = fn (mixed $v, int $max) => is_scalar($v) && trim((string) $v) !== '' ? mb_substr(preg_replace('/[\x00-\x1F<>]/', '', trim((string) $v)), 0, $max) : null;
        $motivo = $limpio($b['reason'] ?? null, 200);
        $guia = $limpio($b['tracking_code'] ?? null, 40);
        Reparto::evento(['route_id' => $parada->route_id, 'stop_id' => $parada->id, 'event_type' => self::EVENTOS[$estado], 'occurred_at' => $at,
            'lat' => $conLugar ? round((float) $lat, 7) : null, 'lng' => $conLugar ? round((float) $lng, 7) : null, 'client_event_id' => $clave,
            'receiver_name' => $estado === 'DELIVERED' ? $limpio($b['receiver_name'] ?? null, 120) : null,
            'notes' => trim('Aviso de '.$c->name.': '.self::NOMBRES[$estado].($guia ? " · guía {$guia}" : '').($motivo ? " · {$motivo}" : ''))]);
        if (in_array($estado, ['DELIVERED', 'FAILED', 'RETURNED'], true)) {
            Reparto::avisar(['role' => 'COORDINADOR_DELIVERY'], ucfirst(self::NOMBRES[$estado])." · {$pedido}",
                "{$c->name} avisa que el pedido de la ruta {$parada->code} está ".self::NOMBRES[$estado].($motivo ? " ({$motivo})" : '').'. Ciérralo en Delivery.',
                'DEL-07', $parada->id, $estado === 'DELIVERED' ? 'ok' : 'warn');
        }

        return "Pedido {$pedido} ".self::NOMBRES[$estado]." en la ruta {$parada->code}.";
    }

    /** La parada del pedido en la ruta de tercero más reciente (de la empresa del RUC configurado, si lo hay). */
    private static function parada(string $pedido, object $c): ?object
    {
        $ruc = (json_decode((string) ($c->config ?? '{}'), true) ?: [])['ruc'] ?? null;
        $q = DB::table('delivery_stops as s')->join('delivery_routes as r', 'r.id', '=', 's.route_id')->join('sales_orders as o', 'o.id', '=', 's.order_id')
            ->where('o.number', $pedido)->where('r.mode', 'THIRD_PARTY');
        if ($ruc) {
            $q->join('suppliers as su', 'su.id', '=', 'r.carrier_supplier_id')->where('su.doc_number', $ruc);
        }

        return $q->orderByDesc('r.route_date')->orderByDesc('s.created_at')->first(['s.id', 's.route_id', 'r.code']);
    }
}
