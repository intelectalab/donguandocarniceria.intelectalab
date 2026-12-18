<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * CAJ-09 «Conciliar con el banco»: un cobro por transferencia ya está en el banco, así que no tiene abono que lo cruce.
 * Se concilia con la línea del estado de cuenta: su fecha y su número de operación, y quién lo hizo.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->date('bank_date')->nullable()->comment('Fecha de la operación en el estado de cuenta del banco');
            $table->string('bank_operation', 40)->nullable()->comment('Número de operación en el estado de cuenta del banco');
            $table->string('matched_by', 40)->nullable()->comment('Quién lo concilió con el banco');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['bank_date', 'bank_operation', 'matched_by']);
        });
    }
};
