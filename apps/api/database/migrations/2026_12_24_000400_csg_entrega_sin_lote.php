<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Consignación de productos que no se controlan por lote (el catálogo de Don Guando): la línea de la entrega puede ir
// sin lote, como el registro, el conteo y la liquidación, que ya lo aceptaban. Solo relaja una restricción: no toca datos.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE consignment_delivery_lines ALTER COLUMN lot_id DROP NOT NULL, ALTER COLUMN expiry_date DROP NOT NULL');
    }

    public function down(): void
    {
        // Volver a exigirlo fallaría si ya hay entregas sin lote: se deja como está.
    }
};
