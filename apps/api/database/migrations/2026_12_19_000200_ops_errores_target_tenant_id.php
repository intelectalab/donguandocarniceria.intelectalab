<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Renombra platform_errors.tenant_id → target_tenant_id, igual que platform_audit_log:
 * es una tabla global de la consola de plataforma (sin RLS de empresa), y plt_rls_gaps()
 * exige RLS en cualquier tabla que tenga una columna llamada «tenant_id».
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            DROP INDEX IF EXISTS platform_errors_tenant_id;
            ALTER TABLE platform_errors RENAME COLUMN tenant_id TO target_tenant_id;
            CREATE INDEX IF NOT EXISTS platform_errors_target_tenant_id
                ON platform_errors (target_tenant_id) WHERE target_tenant_id IS NOT NULL;
        SQL);
    }

    public function down(): void
    {
        DB::unprepared(<<<'SQL'
            DROP INDEX IF EXISTS platform_errors_target_tenant_id;
            ALTER TABLE platform_errors RENAME COLUMN target_tenant_id TO tenant_id;
            CREATE INDEX IF NOT EXISTS platform_errors_tenant_id
                ON platform_errors (tenant_id) WHERE tenant_id IS NOT NULL;
        SQL);
    }
};
