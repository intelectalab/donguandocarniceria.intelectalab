<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * AYU-04 · Contenido del manual: lo que el equipo de plataforma escribe en la consola. El texto del sistema sigue en el
 * repositorio (apps/web/src/modulos/ayu/contenido); lo editado aquí manda sobre él. Tablas globales, sin empresa: el
 * manual es el mismo para todas. El historial es solo de inserción.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('help_contents', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('gen_random_uuid()'));
            $table->string('key', 20)->unique();                // PED-02 (pantalla) · MOD-PED (módulo) · GENERAL
            $table->string('kind', 10);                         // SCREEN | MODULE | GENERAL
            $table->jsonb('content');
            $table->string('base_hash', 64)->nullable();        // huella del texto del sistema al editar
            $table->integer('version')->default(1);
            $table->uuid('updated_by')->nullable();
            $table->string('updated_by_name', 120)->nullable();
            $table->string('reason', 300)->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->timestampTz('updated_at')->useCurrent();
            $table->foreign('updated_by')->references('id')->on('platform_users')->nullOnDelete();
        });
        DB::statement("ALTER TABLE help_contents ADD CONSTRAINT help_contents_tipo CHECK (kind IN ('SCREEN','MODULE','GENERAL'))");
        DB::statement("COMMENT ON TABLE help_contents IS 'global: contenido del manual editado en la consola, el mismo para todas las empresas'");
        DB::statement('REVOKE TRUNCATE ON help_contents FROM aycha_app');

        Schema::create('help_content_versions', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('gen_random_uuid()'));
            $table->string('key', 20);
            $table->integer('version');
            $table->string('action', 10);                       // EDIT | REVERT
            $table->jsonb('content')->nullable();               // null: volvió al texto del sistema
            $table->string('reason', 300)->nullable();
            $table->uuid('created_by')->nullable();
            $table->string('created_by_name', 120)->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->foreign('created_by')->references('id')->on('platform_users')->nullOnDelete();
            $table->index(['key', 'created_at']);
        });
        DB::statement("ALTER TABLE help_content_versions ADD CONSTRAINT help_content_versions_accion CHECK (action IN ('EDIT','REVERT'))");
        DB::statement("COMMENT ON TABLE help_content_versions IS 'global: historial del contenido del manual, solo inserción'");
        DB::statement('REVOKE UPDATE, DELETE, TRUNCATE ON help_content_versions FROM aycha_app');
    }

    public function down(): void
    {
        Schema::dropIfExists('help_content_versions');
        Schema::dropIfExists('help_contents');
    }
};
