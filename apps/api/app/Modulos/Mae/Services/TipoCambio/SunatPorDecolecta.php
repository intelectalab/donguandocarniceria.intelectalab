<?php

namespace App\Modulos\Mae\Services\TipoCambio;

use App\Modulos\Int\Services\Proveedores\Decolecta;

/** RN-MAE-14: el tipo de cambio publicado por SUNAT, consultado con el proveedor que contrata la plataforma. */
final class SunatPorDecolecta implements FuenteTipoCambio
{
    public function del(string $fecha, string $moneda): ?array
    {
        if ($moneda !== 'USD') {
            throw new \RuntimeException('SUNAT solo publica por esta vía el tipo de cambio del dólar.');
        }
        $r = Decolecta::tipoCambio($fecha);

        // Los días sin publicación el proveedor puede devolver el último publicado: ese no es el de la fecha pedida.
        return $r && $r['published_on'] === $fecha ? $r : null;
    }

    public function nombre(): string
    {
        return 'SUNAT';
    }
}
