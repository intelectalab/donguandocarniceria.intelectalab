<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Producción y despiece en un local sin inventario (Alm\Services\ControlStock): el consumo se registra con su costo
 * estándar pero no descuenta stock, así que no tiene movimiento de stock.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE production_order_consumptions ALTER COLUMN stock_movement_id DROP NOT NULL');
    }

    public function down(): void
    {
        // Solo si no quedaron consumos sin movimiento (los de locales sin inventario).
        if (! DB::table('production_order_consumptions')->whereNull('stock_movement_id')->exists()) {
            DB::statement('ALTER TABLE production_order_consumptions ALTER COLUMN stock_movement_id SET NOT NULL');
        }
    }
};
