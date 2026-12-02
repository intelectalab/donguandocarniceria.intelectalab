<?php

namespace App\Modulos\Csg\Services\Facturas;

/**
 * Emisión de la factura de una liquidación de consignación y de su nota de crédito (RN-CSG-19).
 * D-CSG-04: la factura va por el precio al punto ya neto de comisión. FAC, cuando exista, registra:
 *   $this->app->bind(FacturadorLiquidacion::class, FacturaElectronicaFac::class);
 * Mientras tanto CSG usa FacturaLiquidacionManual. Contrato en docs/contratos.md (sección CSG).
 */
interface FacturadorLiquidacion
{
    /**
     * @param  object  $liquidacion  fila de consignment_settlements con el punto (customer_id)
     * @param  array<int, array{variant_id: string, description: string, qty: float, unit_price: float, total: float}>  $lineas  ya netas de comisión
     * @return array{sales_document_id: ?string, number: string, issued_on: string}
     */
    public function facturar(object $liquidacion, array $lineas, array $datos = []): array;

    /** @return array{credit_note_id: ?string, number: string} */
    public function notaDeCredito(object $liquidacion, string $motivo, array $datos = []): array;
}
