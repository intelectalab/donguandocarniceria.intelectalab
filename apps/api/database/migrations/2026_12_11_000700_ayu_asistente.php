<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * AYU · Ayudante (Alt+K): qué se preguntó, si se encontró respuesta y si sirvió, para mejorar el manual y las reglas.
 * Por empresa (RLS). El texto solo se guarda cuando no se encontró nada, con los números cambiados por «#», y todo se
 * borra a los 90 días. La app solo puede cambiar después la marca «¿Te sirvió?».
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS assistant_questions (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE CASCADE,
                user_id uuid REFERENCES users (id) ON DELETE SET NULL,
                intent varchar(60),
                outcome varchar(10) NOT NULL CHECK (outcome IN ('ANSWERED', 'MANUAL', 'DENIED', 'UNKNOWN')),
                question varchar(200),
                helpful boolean,
                created_at timestamptz NOT NULL DEFAULT now(),
                CONSTRAINT assistant_questions_texto CHECK (outcome = 'UNKNOWN' OR question IS NULL),
                CONSTRAINT assistant_questions_sin_numeros CHECK (question IS NULL OR question !~ '[0-9]')
            )");
        DB::statement('CREATE INDEX IF NOT EXISTS assistant_questions_fecha ON assistant_questions (tenant_id, created_at DESC)');
        DB::statement("SELECT enable_tenant_rls('assistant_questions')");
        DB::statement('REVOKE UPDATE, TRUNCATE ON assistant_questions FROM aycha_app');
        // De una pregunta solo se marca después si sirvió.
        DB::statement('GRANT UPDATE (helpful) ON assistant_questions TO aycha_app');
    }

    public function down(): void
    {
        DB::statement('DROP TABLE IF EXISTS assistant_questions');
    }
};
