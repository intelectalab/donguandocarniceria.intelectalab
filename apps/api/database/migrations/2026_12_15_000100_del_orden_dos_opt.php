<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// DEL · Orden de las paradas: el orden sugerido pasa de «vecino más cercano» a «vecino más cercano + 2-opt»
// (TWO_OPT). Las rutas ya ordenadas conservan su valor; el manual sigue igual.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE delivery_routes DROP CONSTRAINT IF EXISTS delivery_routes_sequence_check');
        DB::statement("ALTER TABLE delivery_routes ADD CONSTRAINT delivery_routes_sequence_check CHECK (sequence_method IN ('NEAREST_NEIGHBOR','TWO_OPT','MANUAL'))");
        DB::statement("ALTER TABLE delivery_routes ALTER COLUMN sequence_method SET DEFAULT 'TWO_OPT'");
    }

    public function down(): void
    {
        DB::statement("UPDATE delivery_routes SET sequence_method = 'NEAREST_NEIGHBOR' WHERE sequence_method = 'TWO_OPT'");
        DB::statement('ALTER TABLE delivery_routes DROP CONSTRAINT IF EXISTS delivery_routes_sequence_check');
        DB::statement("ALTER TABLE delivery_routes ADD CONSTRAINT delivery_routes_sequence_check CHECK (sequence_method IN ('NEAREST_NEIGHBOR','MANUAL'))");
        DB::statement("ALTER TABLE delivery_routes ALTER COLUMN sequence_method SET DEFAULT 'NEAREST_NEIGHBOR'");
    }
};
