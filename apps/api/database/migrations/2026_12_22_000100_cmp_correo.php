<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * CMP · el correo como canal de campaña (paquete de gerencia del 19/12/2026, documento 01, cambios 1 y 3; decisión D1 vía A).
 *  - campaigns: channel WHATSAPP o EMAIL. El número y la plantilla de Meta se exigen solo por WhatsApp; el correo usa
 *    email_template_id (plantilla de correo, sin aprobación externa).
 *  - email_templates: asunto, preencabezado, bloques, HTML y versión de solo texto. El constructor llega en la tanda 3.
 *  - campaign_recipients: correo del destinatario, enlace de baja (token), apertura, clic y motivo de rebote.
 *    Nuevos estados: SKIPPED_NO_EMAIL (sin correo válido) y SKIPPED_SUPPRESSED (en la lista de supresión).
 *  - email_suppressions: a quién no se le vuelve a escribir por correo, por marca. Rebote duro, queja y baja suprimen
 *    al instante; el rebote blando suma y suprime al tercero (cmp_soft_bounce_limit).
 *  - contact_consents: acepta el canal EMAIL (Ley 29733: el consentimiento del correo vive en la plataforma).
 *  - cmp_baja_tenant(token): el enlace de baja es público y sin sesión; devuelve solo la empresa del token (como
 *    int_webhook_tenant).
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS email_templates (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                brand_id uuid NOT NULL REFERENCES brands (id) ON DELETE RESTRICT,
                code varchar(20) NOT NULL,
                name varchar(120) NOT NULL,
                subject varchar(150) NOT NULL,
                preheader varchar(150),
                blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
                html text NOT NULL,
                text_body text NOT NULL,
                status varchar(12) NOT NULL DEFAULT 'DRAFT' CONSTRAINT email_templates_estado CHECK (status IN ('DRAFT', 'ACTIVE', 'ARCHIVED')),
                created_by uuid REFERENCES users (id) ON DELETE SET NULL,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS email_templates_codigo ON email_templates (tenant_id, code)');
        DB::statement("SELECT enable_tenant_rls('email_templates')");
        DB::select("SELECT enable_tenant_fks('email_templates'::regclass)");

        DB::statement("
            CREATE TABLE IF NOT EXISTS email_suppressions (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                brand_id uuid NOT NULL REFERENCES brands (id) ON DELETE CASCADE,
                email varchar(254) NOT NULL CONSTRAINT email_suppressions_minusculas CHECK (email = lower(email)),
                reason varchar(20) NOT NULL CONSTRAINT email_suppressions_motivo CHECK (reason IN ('HARD_BOUNCE', 'SOFT_BOUNCE', 'COMPLAINT', 'UNSUBSCRIBE', 'MANUAL')),
                active boolean NOT NULL DEFAULT true,
                soft_bounces integer NOT NULL DEFAULT 0 CHECK (soft_bounces >= 0),
                detail varchar(255),
                customer_id uuid REFERENCES customers (id) ON DELETE SET NULL,
                campaign_id uuid REFERENCES campaigns (id) ON DELETE SET NULL,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS email_suppressions_unico ON email_suppressions (tenant_id, brand_id, email)');
        DB::statement("SELECT enable_tenant_rls('email_suppressions')");
        DB::select("SELECT enable_tenant_fks('email_suppressions'::regclass)");

        DB::statement('ALTER TABLE campaigns DROP CONSTRAINT IF EXISTS campaigns_channel_valido');
        DB::statement("ALTER TABLE campaigns ADD CONSTRAINT campaigns_channel_valido CHECK (channel IN ('WHATSAPP', 'EMAIL'))");
        DB::statement('ALTER TABLE campaigns ALTER COLUMN channel_id DROP NOT NULL');
        DB::statement('ALTER TABLE campaigns ALTER COLUMN template_id DROP NOT NULL');
        DB::statement('ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS email_template_id uuid');
        DB::statement('ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS connector_id uuid');
        DB::statement("ALTER TABLE campaigns ADD CONSTRAINT campaigns_contenido_por_canal CHECK (
            (channel = 'WHATSAPP' AND channel_id IS NOT NULL AND template_id IS NOT NULL)
            OR (channel = 'EMAIL' AND email_template_id IS NOT NULL))");
        DB::statement('ALTER TABLE campaigns ADD CONSTRAINT campaigns_email_template_fk FOREIGN KEY (email_template_id) REFERENCES email_templates (id) ON DELETE RESTRICT');
        DB::statement('ALTER TABLE campaigns ADD CONSTRAINT campaigns_connector_fk FOREIGN KEY (connector_id) REFERENCES integration_connectors (id) ON DELETE SET NULL');
        // Las dos llaves nuevas pasan a compuestas (tenant_id, x_id), como el resto (RN-PLT-01/02).
        DB::select("SELECT enable_tenant_fks('campaigns'::regclass)");

        DB::statement('ALTER TABLE campaign_recipients ADD COLUMN IF NOT EXISTS email varchar(254)');
        DB::statement('ALTER TABLE campaign_recipients ADD COLUMN IF NOT EXISTS unsubscribe_token varchar(64)');
        DB::statement('ALTER TABLE campaign_recipients ADD COLUMN IF NOT EXISTS clicked_at timestamptz');
        DB::statement('ALTER TABLE campaign_recipients ADD COLUMN IF NOT EXISTS failure_reason varchar(120)');
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS campaign_recipients_baja ON campaign_recipients (unsubscribe_token) WHERE unsubscribe_token IS NOT NULL');
        DB::statement('CREATE INDEX IF NOT EXISTS campaign_recipients_proveedor ON campaign_recipients (provider_message_id) WHERE provider_message_id IS NOT NULL');
        DB::statement('ALTER TABLE campaign_recipients DROP CONSTRAINT IF EXISTS campaign_recipients_status_valido');
        DB::statement("ALTER TABLE campaign_recipients ADD CONSTRAINT campaign_recipients_status_valido CHECK (status IN ('QUEUED', 'CONTROL', 'SKIPPED_CONSENT',
            'SKIPPED_FREQUENCY', 'SKIPPED_NO_EMAIL', 'SKIPPED_SUPPRESSED', 'SENT', 'DELIVERED', 'READ', 'REPLIED', 'FAILED'))");

        DB::statement('ALTER TABLE contact_consents DROP CONSTRAINT IF EXISTS contact_consents_canal');
        DB::statement("ALTER TABLE contact_consents ADD CONSTRAINT contact_consents_canal CHECK (channel IN ('WHATSAPP', 'MESSENGER', 'INSTAGRAM', 'TIKTOK',
            'FACEBOOK', 'PHONE', 'WEB', 'POS', 'COUNTER', 'EMAIL'))");

        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION cmp_baja_tenant(p_token text) RETURNS uuid
                LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
                AS $$
                    SELECT r.tenant_id FROM campaign_recipients r JOIN tenants t ON t.id = r.tenant_id
                     WHERE t.status = 'ACTIVE' AND r.unsubscribe_token = p_token
                     LIMIT 1
                $$
        SQL);
        DB::statement('REVOKE ALL ON FUNCTION cmp_baja_tenant(text) FROM PUBLIC');
        DB::statement('GRANT EXECUTE ON FUNCTION cmp_baja_tenant(text) TO aycha_app');
        // Como las demás funciones SECURITY DEFINER (2026_12_15_000200): del rol de mantenimiento, que se salta RLS.
        if (DB::selectOne("SELECT 1 AS si FROM pg_roles WHERE rolname = 'aycha_mantenimiento'")) {
            DB::statement('ALTER FUNCTION cmp_baja_tenant(text) OWNER TO aycha_mantenimiento');
        }
    }

    public function down(): void
    {
        DB::statement('DROP FUNCTION IF EXISTS cmp_baja_tenant(text)');
        DB::statement("DELETE FROM contact_consents WHERE channel = 'EMAIL'");
        DB::statement('ALTER TABLE contact_consents DROP CONSTRAINT IF EXISTS contact_consents_canal');
        DB::statement("ALTER TABLE contact_consents ADD CONSTRAINT contact_consents_canal CHECK (channel IN ('WHATSAPP', 'MESSENGER', 'INSTAGRAM', 'TIKTOK',
            'FACEBOOK', 'PHONE', 'WEB', 'POS', 'COUNTER'))");
        DB::statement("DELETE FROM campaign_recipients WHERE campaign_id IN (SELECT id FROM campaigns WHERE channel = 'EMAIL')");
        DB::statement("DELETE FROM campaigns WHERE channel = 'EMAIL'");
        DB::statement('ALTER TABLE campaign_recipients DROP CONSTRAINT IF EXISTS campaign_recipients_status_valido');
        DB::statement("ALTER TABLE campaign_recipients ADD CONSTRAINT campaign_recipients_status_valido CHECK (status IN ('QUEUED', 'CONTROL', 'SKIPPED_CONSENT',
            'SKIPPED_FREQUENCY', 'SENT', 'DELIVERED', 'READ', 'REPLIED', 'FAILED'))");
        DB::statement('DROP INDEX IF EXISTS campaign_recipients_baja');
        DB::statement('DROP INDEX IF EXISTS campaign_recipients_proveedor');
        foreach (['email', 'unsubscribe_token', 'clicked_at', 'failure_reason'] as $c) {
            DB::statement("ALTER TABLE campaign_recipients DROP COLUMN IF EXISTS {$c}");
        }
        DB::statement('ALTER TABLE campaigns DROP CONSTRAINT IF EXISTS campaigns_contenido_por_canal');
        DB::statement('ALTER TABLE campaigns DROP CONSTRAINT IF EXISTS campaigns_email_template_fk');
        DB::statement('ALTER TABLE campaigns DROP CONSTRAINT IF EXISTS campaigns_connector_fk');
        DB::statement('ALTER TABLE campaigns DROP COLUMN IF EXISTS email_template_id');
        DB::statement('ALTER TABLE campaigns DROP COLUMN IF EXISTS connector_id');
        DB::statement('ALTER TABLE campaigns ALTER COLUMN channel_id SET NOT NULL');
        DB::statement('ALTER TABLE campaigns ALTER COLUMN template_id SET NOT NULL');
        DB::statement('ALTER TABLE campaigns DROP CONSTRAINT IF EXISTS campaigns_channel_valido');
        DB::statement("ALTER TABLE campaigns ADD CONSTRAINT campaigns_channel_valido CHECK (channel = 'WHATSAPP')");
        DB::statement('DROP TABLE IF EXISTS email_suppressions');
        DB::statement('DROP TABLE IF EXISTS email_templates');
    }
};
