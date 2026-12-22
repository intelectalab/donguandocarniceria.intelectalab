<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * CMP · automatizaciones, tanda 4c (paquete de gerencia del 19/12/2026, documento 01, cambio 4.3).
 *  - customer_tags: etiquetas del cliente («Pidió por la web», «Encuesta baja»…). Las pone un flujo o una persona; sirven
 *    para condiciones de otros flujos y para armar segmentos. Una sola vez por cliente (sin distinguir mayúsculas).
 *  - automation_actions.step_type: los pasos nuevos que dejan rastro, poner etiqueta y agregar a un segmento.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS customer_tags (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                customer_id uuid NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
                tag varchar(40) NOT NULL CONSTRAINT customer_tags_texto CHECK (length(btrim(tag)) > 0),
                source varchar(12) NOT NULL DEFAULT 'MANUAL' CONSTRAINT customer_tags_origen CHECK (source IN ('AUTOMATION', 'MANUAL')),
                automation_id uuid REFERENCES automations (id) ON DELETE SET NULL,
                created_by uuid REFERENCES users (id) ON DELETE SET NULL,
                created_at timestamptz NOT NULL DEFAULT now()
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS customer_tags_unica ON customer_tags (tenant_id, customer_id, lower(tag))');
        DB::statement('CREATE INDEX IF NOT EXISTS customer_tags_por_etiqueta ON customer_tags (tenant_id, lower(tag))');
        DB::statement("SELECT enable_tenant_rls('customer_tags')");
        DB::select("SELECT enable_tenant_fks('customer_tags'::regclass)");

        DB::statement('ALTER TABLE automation_actions DROP CONSTRAINT IF EXISTS automation_actions_tipo');
        DB::statement("ALTER TABLE automation_actions ADD CONSTRAINT automation_actions_tipo CHECK (step_type IN ('condicion', 'enviar', 'tarea', 'etiqueta', 'segmento'))");
    }

    public function down(): void
    {
        // NOT VALID: las filas de los pasos nuevos que ya existan quedan (el RLS forzado no deja borrarlas desde aquí).
        DB::statement('ALTER TABLE automation_actions DROP CONSTRAINT IF EXISTS automation_actions_tipo');
        DB::statement("ALTER TABLE automation_actions ADD CONSTRAINT automation_actions_tipo CHECK (step_type IN ('condicion', 'enviar', 'tarea')) NOT VALID");
        DB::statement('DROP TABLE IF EXISTS customer_tags');
    }
};
