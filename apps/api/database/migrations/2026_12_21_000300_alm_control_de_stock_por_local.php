<?php

use App\Modulos\Alm\Permisos;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Cada local elige si vende con control de stock (por defecto sí) o sin inventario, como el que sacrifica y vende
 * ahí mismo. Permisos nuevos: registrar stock de un local y elegir el modo. Ver Alm\Services\ControlStock.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE establishments ADD COLUMN IF NOT EXISTS stock_control boolean NOT NULL DEFAULT true');
        Permisos::asegurar();
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE establishments DROP COLUMN IF EXISTS stock_control');
        foreach (DB::table('tenants')->pluck('id') as $tenant) {
            DB::select("SELECT set_config('app.tenant_id', ?, false)", [$tenant]);
            DB::table('role_permissions')->whereIn('permission_id', DB::table('permissions')->whereIn('code', ['alm.stock.initial', 'alm.stock.control'])->pluck('id'))->delete();
            DB::table('permissions')->whereIn('code', ['alm.stock.initial', 'alm.stock.control'])->delete();
        }
        DB::select("SELECT set_config('app.tenant_id', '', false)");
    }
};
