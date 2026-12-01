<?php

namespace App\Modulos\Csg\Services\Guias;

use App\Support\RuleError;

/**
 * Respaldo sin FAC: se registra la serie y el número de la GRE emitida fuera del sistema (portal de
 * SUNAT) con motivo 05. No toma números de las series T001/T002 para no chocar con las guías que
 * emitirá FAC, y no crea filas en dispatch_guides.
 */
final class GreConsignacionManual implements EmisorGreConsignacion
{
    public function emitir(object $entrega, array $lineas, string $motivo, array $datos = []): array
    {
        $numero = strtoupper(trim((string) ($datos['guide_number'] ?? '')));
        if (! preg_match('/^([A-Z0-9]{4})-(\d{1,8})$/', $numero, $m)) {
            RuleError::fail('RN-CSG-07', 'Registra la serie y el número de la guía de remisión emitida, por ejemplo T001-00000031.');
        }
        $dado = strtoupper(trim((string) ($datos['transfer_reason'] ?? $motivo)));
        if ($dado !== $motivo) {
            RuleError::fail('RN-CSG-07', "La guía de una consignación lleva el motivo de traslado {$motivo}.");
        }

        return ['series' => $m[1], 'number' => (int) $m[2], 'transfer_reason' => $motivo, 'dispatch_guide_id' => null];
    }
}
