<?php

namespace App\Modulos\Csg\Services\Facturas;

use App\Modulos\Canales\Soporte as S;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * Respaldo sin FAC: la contadora registra la serie y el número de la factura (o de la nota de crédito)
 * emitida fuera del sistema. Si ese comprobante ya existe en sales_documents para el cliente, se enlaza;
 * si no, queda el número y el enlace se completa cuando FAC lo registre.
 */
final class FacturaLiquidacionManual implements FacturadorLiquidacion
{
    public function facturar(object $liquidacion, array $lineas, array $datos = []): array
    {
        $numero = $this->numero($datos['invoice_number'] ?? '', 'F', 'la factura, por ejemplo F001-00001234');
        $doc = DB::table('sales_documents')->where('customer_id', $liquidacion->customer_id)->where('full_number', $numero)->where('doc_type', 'INVOICE')->first();
        if ($doc && abs((float) $doc->total - (float) $liquidacion->net_amount) > 0.01) {
            RuleError::fail('RN-CSG-19', "La factura {$numero} es por ".S::soles($doc->total).' y la liquidación por '.S::soles($liquidacion->net_amount).'.');
        }

        return ['sales_document_id' => $doc->id ?? null, 'number' => $numero, 'issued_on' => S::fecha($datos['issued_on'] ?? ($doc->issue_date ?? null))];
    }

    public function notaDeCredito(object $liquidacion, string $motivo, array $datos = []): array
    {
        $numero = $this->numero($datos['credit_note_number'] ?? '', 'F', 'la nota de crédito, por ejemplo FC01-00000012');
        $doc = DB::table('sales_documents')->where('customer_id', $liquidacion->customer_id)->where('full_number', $numero)->where('doc_type', 'CREDIT_NOTE')->first();

        return ['credit_note_id' => $doc->id ?? null, 'number' => $numero];
    }

    private function numero(string $v, string $letra, string $ejemplo): string
    {
        $v = strtoupper(trim($v));
        if (! preg_match('/^([A-Z0-9]{4})-(\d{1,8})$/', $v, $m) || $m[1][0] !== $letra) {
            RuleError::fail('RN-CSG-19', "Registra la serie y el número de {$ejemplo}.");
        }

        return $m[1].'-'.str_pad($m[2], 8, '0', STR_PAD_LEFT);
    }
}
