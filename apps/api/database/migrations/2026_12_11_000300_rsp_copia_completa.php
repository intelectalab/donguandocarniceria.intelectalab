<?php

use App\Modulos\Rsp\Permisos;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * RSP · Respaldos y mantenimiento (tanda 2): la copia completa de los datos de la empresa usa las exportaciones de AUD.
 *  - Dos estados más: GENERATING (aprobada, el archivo se arma en la cola) y FAILED (no se pudo armar).
 *  - El tamaño del archivo cabe aunque pase de 2 GB.
 *  - Permiso propio para pedirla (plt.full_copy.request), para el administrador del sistema.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE data_exports DROP CONSTRAINT IF EXISTS data_exports_estado');
        DB::statement("ALTER TABLE data_exports ADD CONSTRAINT data_exports_estado CHECK (status IN ('PENDING_APPROVAL','GENERATING','READY','REJECTED','EXPIRED','FAILED'))");
        DB::statement('ALTER TABLE data_exports ALTER COLUMN size_bytes TYPE bigint');
        DB::statement('CREATE INDEX IF NOT EXISTS data_exports_origen_idx ON data_exports (tenant_id, source_module, requested_at)');
        Permisos::asegurar($this->getConnection());
    }

    public function down(): void
    {
        Permisos::quitar($this->getConnection());
        DB::statement('DROP INDEX IF EXISTS data_exports_origen_idx');
        DB::statement("UPDATE data_exports SET status = 'EXPIRED' WHERE status IN ('GENERATING', 'FAILED')");
        DB::statement('ALTER TABLE data_exports DROP CONSTRAINT IF EXISTS data_exports_estado');
        DB::statement("ALTER TABLE data_exports ADD CONSTRAINT data_exports_estado CHECK (status IN ('PENDING_APPROVAL','READY','REJECTED','EXPIRED'))");
        DB::statement('ALTER TABLE data_exports ALTER COLUMN size_bytes TYPE integer');
    }
};
