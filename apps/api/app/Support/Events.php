<?php

namespace App\Support;

use App\Modulos\Api\Services\Webhooks;
use Illuminate\Support\Facades\DB;

/**
 * Eventos entre módulos (nombres del mapa de módulos de la spec:
 * order.confirmed, document.issued, stock.moved…). Quedan en domain_events, de solo inserción,
 * con la empresa y el usuario del contexto. Se escriben en la misma transacción que el cambio:
 * si el cambio se deshace, el evento también.
 *   Events::emit('order.confirmed', 'sales_orders', $pedido->id, ['number' => $pedido->number]);
 *
 * Los del catálogo de webhooks (Webhooks::DESDE_LA_APP: pedidos, comprobantes y cobros) quedan además en la cola de los
 * destinos de webhooks suscritos, en la misma transacción; si eso falla, el cambio sigue igual.
 * Pendiente (INT): despachar a los suscriptores y al outbox. Mientras tanto, quien necesite
 * reaccionar lee domain_events.
 */
final class Events
{
    public static function emit(string $name, ?string $aggregateType = null, ?string $aggregateId = null, array $payload = []): void
    {
        DB::table('domain_events')->insert([
            'event_name' => $name,
            'aggregate_type' => $aggregateType,
            'aggregate_id' => $aggregateId,
            'payload' => json_encode($payload, JSON_UNESCAPED_UNICODE),
        ]);
        if (isset(Webhooks::DESDE_LA_APP[$name])) {
            Webhooks::desdeEvento($name, $aggregateType, $aggregateId, $payload);
        }
    }
}
