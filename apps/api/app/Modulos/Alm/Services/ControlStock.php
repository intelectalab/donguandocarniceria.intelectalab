<?php

namespace App\Modulos\Alm\Services;

use Illuminate\Support\Facades\DB;

/**
 * ¿El local vende con control de stock? (decisión del 21/12/2026). Un local que sacrifica y vende ahí mismo puede
 * trabajar sin inventario: sus ventas (mostrador, recojos, pedidos y preparación) no revisan ni descuentan stock,
 * no reservan y no piden lote. Lo elige gerencia o administración (alm.stock.control); el cambio queda en la
 * auditoría de establishments.
 */
final class ControlStock
{
    /** true si el local controla stock (por defecto sí; sin local, también). */
    public static function delLocal(?string $establishmentId): bool
    {
        if (! $establishmentId) {
            return true;
        }

        return (bool) (DB::table('establishments')->where('id', $establishmentId)->value('stock_control') ?? true);
    }

    public static function delAlmacen(?string $warehouseId): bool
    {
        return self::delLocal($warehouseId ? DB::table('warehouses')->where('id', $warehouseId)->value('establishment_id') : null);
    }
}
