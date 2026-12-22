<?php

use App\Modulos\Alm\Permisos;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * ALM · stock mínimo por producto y local (decisión del 21/12/2026: «los dos»).
 *  - stock_minimums: el mínimo que fija la persona para un producto en un local. Por empresa (RLS).
 *  - Sin mínimo fijado, «bajo mínimo» se calcula solo con la venta: lo disponible no alcanza para
 *    alm_min_cover_days (2) días de la venta promedio de los últimos 28 (MinimosService).
 *  - Permiso propio alm.min.manage para administración y almacenero (el gerente lo tiene sin asignarlo).
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS stock_minimums (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                establishment_id uuid NOT NULL REFERENCES establishments (id) ON DELETE CASCADE,
                variant_id uuid NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
                min_qty numeric(14,3) NOT NULL CHECK (min_qty > 0 AND min_qty <= 1000000),
                updated_by uuid REFERENCES users (id) ON DELETE SET NULL,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS stock_minimums_unico ON stock_minimums (tenant_id, establishment_id, variant_id)');
        DB::statement("SELECT enable_tenant_rls('stock_minimums')");
        Permisos::asegurar($this->getConnection());
    }

    public function down(): void
    {
        Permisos::quitar($this->getConnection());
        DB::statement('DROP TABLE IF EXISTS stock_minimums');
    }
};
