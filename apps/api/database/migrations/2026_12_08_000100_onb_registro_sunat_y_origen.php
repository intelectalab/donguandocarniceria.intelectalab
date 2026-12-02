<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// ONB-01 como el prototipo:
//  - how_found: «¿Cómo nos conociste?» (google, meta, tiktok, referido, directo).
//  - sunat_status y sunat_condition: lo que respondió el padrón de SUNAT al registrarse (RN-ONB-01).
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tenant_signups', function (Blueprint $table) {
            $table->string('how_found', 20)->nullable();
            $table->string('sunat_status', 30)->nullable();
            $table->string('sunat_condition', 30)->nullable();
        });
        DB::statement("ALTER TABLE tenant_signups ADD CONSTRAINT tenant_signups_como_conocio CHECK (how_found IS NULL OR how_found IN ('google','meta','tiktok','referido','directo'))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE tenant_signups DROP CONSTRAINT IF EXISTS tenant_signups_como_conocio');
        Schema::table('tenant_signups', function (Blueprint $table) {
            $table->dropColumn(['how_found', 'sunat_status', 'sunat_condition']);
        });
    }
};
