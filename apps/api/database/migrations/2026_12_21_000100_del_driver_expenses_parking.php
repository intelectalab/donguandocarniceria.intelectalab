<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE driver_expenses DROP CONSTRAINT IF EXISTS driver_expenses_category_check');
        DB::statement("ALTER TABLE driver_expenses ADD CONSTRAINT driver_expenses_category_check CHECK (category IN ('FUEL', 'MEAL', 'TOLL', 'PARKING', 'EXT_COURIER', 'OTHER'))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE driver_expenses DROP CONSTRAINT IF EXISTS driver_expenses_category_check');
        DB::statement("ALTER TABLE driver_expenses ADD CONSTRAINT driver_expenses_category_check CHECK (category IN ('FUEL', 'MEAL', 'TOLL', 'EXT_COURIER', 'OTHER'))");
    }
};
