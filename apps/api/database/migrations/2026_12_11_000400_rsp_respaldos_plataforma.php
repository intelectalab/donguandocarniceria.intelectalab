<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * RSP-03 · Respaldos de la plataforma: los que hace la propia aplicación (cada día y a pedido desde la consola), con la
 * base completa (pg_dump) y los archivos subidos. Tabla global de la plataforma, sin empresa: la ve solo la consola
 * (la empresa solo recibe la fecha del último respaldo correcto).
 */
return new class extends Migration
{
    private const PARAMETROS = [
        'rsp_platform_backup_keep' => [14, 'Respaldos correctos de la plataforma que se conservan en el servidor (los más antiguos se borran)'],
        'rsp_platform_backup_link_minutes' => [10, 'Minutos que vale el enlace para descargar un respaldo de la plataforma'],
    ];

    public function up(): void
    {
        Schema::create('platform_backups', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('gen_random_uuid()'));
            $table->string('number', 20)->unique();
            $table->string('origin', 12);                       // DAILY | MANUAL
            $table->string('status', 12);                       // QUEUED | RUNNING | OK | FAILED | DELETED
            $table->string('reason', 300)->nullable();
            $table->uuid('requested_by')->nullable();
            $table->string('requested_by_name', 120)->nullable();
            $table->string('folder', 200)->nullable();          // relativa al disco local, sin datos de nadie
            $table->bigInteger('db_bytes')->nullable();
            $table->bigInteger('files_bytes')->nullable();
            $table->bigInteger('database_size_bytes')->nullable();
            $table->integer('tables_count')->nullable();
            $table->jsonb('files')->default(DB::raw("'[]'::jsonb"));   // [{parte, archivo, bytes, sha256}]
            $table->string('app_commit', 40)->nullable();
            $table->string('error', 500)->nullable();
            $table->string('verify_status', 12)->nullable();    // RUNNING | OK | FAILED
            $table->jsonb('verification')->nullable();
            $table->timestampTz('verified_at')->nullable();
            $table->jsonb('downloads')->default(DB::raw("'[]'::jsonb"));
            $table->timestampTz('started_at')->nullable();
            $table->timestampTz('finished_at')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->timestampTz('updated_at')->useCurrent();
            $table->foreign('requested_by')->references('id')->on('platform_users')->nullOnDelete();
            $table->index(['status', 'finished_at']);
        });
        DB::statement("ALTER TABLE platform_backups ADD CONSTRAINT platform_backups_estado CHECK (status IN ('QUEUED','RUNNING','OK','FAILED','DELETED'))");
        DB::statement("ALTER TABLE platform_backups ADD CONSTRAINT platform_backups_origen CHECK (origin IN ('DAILY','MANUAL'))");
        DB::statement("COMMENT ON TABLE platform_backups IS 'global: de la plataforma (consola de Intelectalab), sin empresa'");
        DB::statement('REVOKE TRUNCATE ON platform_backups FROM aycha_app');

        foreach (self::PARAMETROS as $key => [$valor, $descripcion]) {
            DB::table('platform_parameters')->insertOrIgnore(['key' => $key, 'value' => json_encode($valor), 'description' => $descripcion, 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        DB::table('platform_parameter_history')->whereIn('key', array_keys(self::PARAMETROS))->delete();
        DB::table('platform_parameters')->whereIn('key', array_keys(self::PARAMETROS))->delete();
        Schema::dropIfExists('platform_backups');
    }
};
