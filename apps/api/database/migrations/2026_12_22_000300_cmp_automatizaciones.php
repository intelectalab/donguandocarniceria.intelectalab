<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * CMP · motor de automatizaciones (paquete de gerencia del 19/12/2026, documento 01, cambio 4).
 *  - automations: el flujo de una marca. «Cuando pasa esto (un evento de domain_events), espera tanto, si se cumple
 *    aquello, haz esto»: los pasos van en steps (jsonb, en orden). cursor_event_id es el último evento ya leído: al activar
 *    se pone en el último que hay, así un flujo nuevo no se dispara con lo que pasó antes.
 *  - automation_runs: cada cliente que entró a un flujo, en qué paso va y cuándo le toca el siguiente. Un mismo evento
 *    no mete dos veces al cliente (único por flujo y evento).
 *  - automation_actions: lo que hizo cada paso con cada cliente (mensaje enviado, tarea creada, frenado por
 *    consentimiento o por el tope de la semana…), con su costo. Los correos guardan aquí su enlace de baja y lo que
 *    avisa el proveedor (entregado, abierto, clic, rebote), como campaign_recipients.
 *  - cmp_baja_tenant(token): ahora busca el enlace de baja también en los correos de las automatizaciones.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS automations (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                brand_id uuid NOT NULL REFERENCES brands (id) ON DELETE RESTRICT,
                code varchar(20) NOT NULL,
                name varchar(120) NOT NULL,
                trigger_event varchar(60) NOT NULL,
                steps jsonb NOT NULL DEFAULT '[]'::jsonb,
                status varchar(12) NOT NULL DEFAULT 'DRAFT' CONSTRAINT automations_estado CHECK (status IN ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED')),
                reentry_days integer NOT NULL DEFAULT 30 CONSTRAINT automations_reingreso CHECK (reentry_days BETWEEN 0 AND 365),
                cursor_event_id bigint,
                activated_at timestamptz,
                history jsonb NOT NULL DEFAULT '[]'::jsonb,
                created_by uuid REFERENCES users (id) ON DELETE SET NULL,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS automations_codigo ON automations (tenant_id, code)');
        DB::statement("SELECT enable_tenant_rls('automations')");
        DB::select("SELECT enable_tenant_fks('automations'::regclass)");

        DB::statement("
            CREATE TABLE IF NOT EXISTS automation_runs (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                automation_id uuid NOT NULL REFERENCES automations (id) ON DELETE CASCADE,
                customer_id uuid NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
                brand_id uuid NOT NULL REFERENCES brands (id) ON DELETE RESTRICT,
                event_id bigint NOT NULL,
                event_name varchar(60) NOT NULL,
                source_type varchar(60),
                source_id uuid,
                conversation_id uuid REFERENCES conversations (id) ON DELETE SET NULL,
                order_id uuid REFERENCES sales_orders (id) ON DELETE SET NULL,
                step_index integer NOT NULL DEFAULT 0 CHECK (step_index >= 0),
                status varchar(10) NOT NULL DEFAULT 'WAITING' CONSTRAINT automation_runs_estado CHECK (status IN ('WAITING', 'DONE', 'STOPPED')),
                next_at timestamptz,
                stop_reason varchar(40),
                entered_at timestamptz NOT NULL DEFAULT now(),
                finished_at timestamptz,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz,
                CONSTRAINT automation_runs_espera CHECK (status <> 'WAITING' OR next_at IS NOT NULL)
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS automation_runs_evento ON automation_runs (automation_id, event_id)');
        DB::statement("CREATE INDEX IF NOT EXISTS automation_runs_pendientes ON automation_runs (tenant_id, next_at) WHERE status = 'WAITING'");
        DB::statement('CREATE INDEX IF NOT EXISTS automation_runs_cliente ON automation_runs (automation_id, customer_id, entered_at DESC)');
        DB::statement("SELECT enable_tenant_rls('automation_runs')");
        DB::select("SELECT enable_tenant_fks('automation_runs'::regclass)");

        DB::statement("
            CREATE TABLE IF NOT EXISTS automation_actions (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                run_id uuid NOT NULL REFERENCES automation_runs (id) ON DELETE CASCADE,
                automation_id uuid NOT NULL REFERENCES automations (id) ON DELETE CASCADE,
                customer_id uuid NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
                step_index integer NOT NULL CHECK (step_index >= 0),
                step_type varchar(12) NOT NULL CONSTRAINT automation_actions_tipo CHECK (step_type IN ('condicion', 'enviar', 'tarea')),
                channel varchar(10) CONSTRAINT automation_actions_canal CHECK (channel IS NULL OR channel IN ('WHATSAPP', 'EMAIL')),
                status varchar(20) NOT NULL CONSTRAINT automation_actions_estado CHECK (status IN ('MET', 'NOT_MET', 'DONE', 'SENT', 'DELIVERED', 'READ', 'FAILED',
                    'SKIPPED_CONSENT', 'SKIPPED_FREQUENCY', 'SKIPPED_NO_CHANNEL', 'SKIPPED_NO_EMAIL', 'SKIPPED_SUPPRESSED')),
                detail varchar(255),
                cost numeric(12, 4) NOT NULL DEFAULT 0 CHECK (cost >= 0),
                email varchar(255),
                unsubscribe_token varchar(40) CONSTRAINT automation_actions_token CHECK (unsubscribe_token IS NULL OR unsubscribe_token ~ '^[A-Za-z0-9]{40}$'),
                provider_message_id varchar(255),
                conversation_message_id uuid,
                task_id uuid,
                opted_out boolean NOT NULL DEFAULT false,
                failure_reason varchar(60),
                sent_at timestamptz,
                delivered_at timestamptz,
                read_at timestamptz,
                clicked_at timestamptz,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS automation_actions_token_unico ON automation_actions (unsubscribe_token) WHERE unsubscribe_token IS NOT NULL');
        DB::statement('CREATE INDEX IF NOT EXISTS automation_actions_corrida ON automation_actions (run_id, step_index)');
        DB::statement('CREATE INDEX IF NOT EXISTS automation_actions_flujo ON automation_actions (automation_id, step_index, status)');
        DB::statement('CREATE INDEX IF NOT EXISTS automation_actions_semana ON automation_actions (tenant_id, customer_id, sent_at) WHERE channel IS NOT NULL');
        DB::statement('CREATE INDEX IF NOT EXISTS automation_actions_proveedor ON automation_actions (provider_message_id) WHERE provider_message_id IS NOT NULL');
        DB::statement("SELECT enable_tenant_rls('automation_actions')");
        DB::select("SELECT enable_tenant_fks('automation_actions'::regclass)");

        $this->funcionBaja(true);
    }

    public function down(): void
    {
        $this->funcionBaja(false);
        DB::statement('DROP TABLE IF EXISTS automation_actions');
        DB::statement('DROP TABLE IF EXISTS automation_runs');
        DB::statement('DROP TABLE IF EXISTS automations');
    }

    private function funcionBaja(bool $conAutomatizaciones): void
    {
        $extra = $conAutomatizaciones ? "
                    UNION ALL
                    SELECT a.tenant_id FROM automation_actions a JOIN tenants t ON t.id = a.tenant_id
                     WHERE t.status = 'ACTIVE' AND a.unsubscribe_token = p_token" : '';
        DB::statement("
            CREATE OR REPLACE FUNCTION cmp_baja_tenant(p_token text) RETURNS uuid
                LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
                AS \$\$
                    SELECT x.tenant_id FROM (
                    SELECT r.tenant_id FROM campaign_recipients r JOIN tenants t ON t.id = r.tenant_id
                     WHERE t.status = 'ACTIVE' AND r.unsubscribe_token = p_token{$extra}
                    ) x LIMIT 1
                \$\$");
        DB::statement('REVOKE ALL ON FUNCTION cmp_baja_tenant(text) FROM PUBLIC');
        DB::statement('GRANT EXECUTE ON FUNCTION cmp_baja_tenant(text) TO aycha_app');
        if (DB::selectOne("SELECT 1 AS si FROM pg_roles WHERE rolname = 'aycha_mantenimiento'")) {
            DB::statement('ALTER FUNCTION cmp_baja_tenant(text) OWNER TO aycha_mantenimiento');
        }
    }
};
