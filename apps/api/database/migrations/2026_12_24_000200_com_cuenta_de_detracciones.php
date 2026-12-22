<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Análisis GC-10 #48: la cuenta de detracciones del proveedor en el Banco de la Nación queda registrada en su ficha
// (con la misma aprobación que la cuenta bancaria, RN-COM-13) y el depósito de detracción solo va a ella.
// Solo agrega una columna vacía: no toca datos.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('suppliers', function (Blueprint $table) {
            $table->string('detraction_account', 20)->nullable()->comment('Cuenta de detracciones del Banco de la Nación (11 dígitos, empieza en 00)');
        });
    }

    public function down(): void
    {
        Schema::table('suppliers', function (Blueprint $table) {
            $table->dropColumn('detraction_account');
        });
    }
};
