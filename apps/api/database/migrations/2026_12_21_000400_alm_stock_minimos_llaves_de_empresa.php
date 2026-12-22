<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * RN-PLT-01/02: las llaves de stock_minimums (local, producto y quien lo fijó) pasan a compuestas (tenant_id, x_id),
 * como el resto de las tablas (2026_12_15_000300): la base exige que el mínimo y lo que apunta sean de la misma
 * empresa. Lo pidió la revisión de aislamiento del despliegue (plt:verificar-aislamiento).
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::select("SELECT enable_tenant_fks('stock_minimums'::regclass)");
    }

    public function down(): void
    {
        foreach (DB::select("SELECT conname FROM pg_constraint WHERE conrelid = 'stock_minimums'::regclass AND contype = 'f'
            AND obj_description(oid, 'pg_constraint') LIKE 'tenant_fk:%'") as $c) {
            DB::statement('ALTER TABLE stock_minimums DROP CONSTRAINT "'.$c->conname.'"');
        }
    }
};
