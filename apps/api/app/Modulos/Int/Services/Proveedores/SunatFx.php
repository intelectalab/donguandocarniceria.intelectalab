<?php

namespace App\Modulos\Int\Services\Proveedores;

/**
 * Adaptador del conector «Tipo de cambio SUNAT» (SunatFxAdapter). La consulta la hace Decolecta con el token de la
 * plataforma; la carga diaria la hace MAE (RN-MAE-14) con su fuente. Aquí solo «Probar conexión».
 */
final class SunatFx
{
    public function probar(object $c): array
    {
        if (! Decolecta::configurado()) {
            return ['ok' => false, 'error' => 'Falta el token de Decolecta (DECOLECTA_TOKEN) en el servidor de la plataforma'];
        }
        try {
            // El último día hábil: hoy puede no estar publicado todavía.
            $dia = now('America/Lima')->subDay();
            while ($dia->isWeekend()) {
                $dia->subDay();
            }
            Decolecta::tipoCambio($dia->toDateString());

            return ['ok' => true];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }
}
