<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * AYU · Ayudante: palabras propias de cada empresa («guía» = «pedido»), que enseña quien administra usuarios o roles.
 * Por empresa (RLS) y con bitácora de cambios (AUD). Se dan de alta y se quitan; no se editan.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS assistant_aliases (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE CASCADE,
                term varchar(60) NOT NULL CHECK (length(btrim(term)) BETWEEN 2 AND 60),
                meaning varchar(80) NOT NULL CHECK (length(btrim(meaning)) BETWEEN 2 AND 80),
                created_by uuid REFERENCES users (id) ON DELETE SET NULL,
                created_at timestamptz NOT NULL DEFAULT now()
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS assistant_aliases_termino ON assistant_aliases (tenant_id, lower(term))');
        DB::statement("SELECT enable_tenant_rls('assistant_aliases')");
        DB::statement('REVOKE UPDATE, TRUNCATE ON assistant_aliases FROM aycha_app');
        DB::statement("SELECT audit.track('assistant_aliases')");
    }

    public function down(): void
    {
        DB::statement('DROP TABLE IF EXISTS assistant_aliases');
    }
};
