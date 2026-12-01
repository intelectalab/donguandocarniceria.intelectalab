<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * CAT-13 Categorías (GestionCarnica 2.5): cada empresa arma sus categorías de productos con orden, color, si se
 * muestran en la caja y en la tienda web, estado y descripción. product_categories ya tiene RLS y auditoría.
 * Las existentes quedan ordenadas como en el prototipo (cuy, conejo, aves… combos) y con un color de la paleta.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE product_categories ADD COLUMN IF NOT EXISTS sort_order integer');
        DB::statement('ALTER TABLE product_categories ADD COLUMN IF NOT EXISTS color varchar(9)');
        DB::statement('ALTER TABLE product_categories ADD COLUMN IF NOT EXISTS show_pos boolean NOT NULL DEFAULT true');
        DB::statement('ALTER TABLE product_categories ADD COLUMN IF NOT EXISTS show_web boolean NOT NULL DEFAULT true');
        DB::statement("ALTER TABLE product_categories ADD COLUMN IF NOT EXISTS status varchar(20) NOT NULL DEFAULT 'ACTIVE'");
        DB::statement('ALTER TABLE product_categories ADD COLUMN IF NOT EXISTS description text');
        DB::statement("ALTER TABLE product_categories DROP CONSTRAINT IF EXISTS product_categories_status_check");
        DB::statement("ALTER TABLE product_categories ADD CONSTRAINT product_categories_status_check CHECK (status IN ('ACTIVE','INACTIVE'))");
        DB::statement("ALTER TABLE product_categories DROP CONSTRAINT IF EXISTS product_categories_color_check");
        DB::statement("ALTER TABLE product_categories ADD CONSTRAINT product_categories_color_check CHECK (color IS NULL OR color ~ '^#[0-9a-fA-F]{6}$')");

        // Orden y color iniciales, por empresa (lo mismo corre tras sembrar la demostración).
        DB::statement(\App\Modulos\Cat\Services\Categorias::ORDEN_INICIAL);
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE product_categories DROP CONSTRAINT IF EXISTS product_categories_status_check');
        DB::statement('ALTER TABLE product_categories DROP CONSTRAINT IF EXISTS product_categories_color_check');
        foreach (['sort_order', 'color', 'show_pos', 'show_web', 'status', 'description'] as $c) {
            DB::statement("ALTER TABLE product_categories DROP COLUMN IF EXISTS {$c}");
        }
    }
};
