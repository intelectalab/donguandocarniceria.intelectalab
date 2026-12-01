<?php

namespace App\Modulos\Csg\Services\Guias;

/**
 * Emisor de la GRE remitente de una entrega en consignación (RN-CSG-07, motivo de traslado
 * csg_gre_transfer_reason_code, «05»). FAC, cuando exista, registra su implementación:
 *   $this->app->bind(EmisorGreConsignacion::class, GuiaElectronicaFac::class);
 * Mientras tanto CSG usa GreConsignacionManual. Contrato en docs/contratos.md (sección CSG).
 */
interface EmisorGreConsignacion
{
    /**
     * @param  object  $entrega  fila de consignment_deliveries con el punto (point_name, customer_id)
     * @param  array<int, object>  $lineas  filas de consignment_delivery_lines
     * @param  array<string, mixed>  $datos  lo que pide el emisor (con el respaldo, el número de la guía)
     * @return array{series: string, number: int, transfer_reason: string, dispatch_guide_id: ?string}
     */
    public function emitir(object $entrega, array $lineas, string $motivo, array $datos = []): array;
}
