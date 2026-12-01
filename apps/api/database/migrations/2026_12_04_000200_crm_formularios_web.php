<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * CRM-19 Formularios y popups de la web (GestionCarnica 2.5): cada popup o formulario de las tiendas WordPress manda
 * sus datos a una dirección propia (/api/formularios/{token}) y entra como lead en CRM-05.
 *  - crm_lead_forms: el formulario, su marca, su token y cuántos envíos recibió. Con RLS y auditoría.
 *  - crm_lead_form_tenant(token): el receptor público no tiene sesión y crm_lead_forms tiene RLS. Esta función (del
 *    dueño, SECURITY DEFINER) devuelve solo el id de la empresa de un formulario activo, y nada más.
 *  - leads: correo, formulario, página, campaña (utm) y cuántos envíos sumó el lead (el mismo contacto en 24 h se suma).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('crm_lead_forms', function (Blueprint $table) {
            $table->uuid('id')->default(DB::raw('gen_random_uuid()'))->primary();
            $table->uuid('tenant_id')->default(DB::raw('app_tenant_id()'));
            $table->string('name', 80);
            $table->uuid('brand_id');
            $table->string('token', 40)->unique();
            $table->string('status', 20)->default('ACTIVE');
            $table->integer('received')->default(0);
            $table->timestampTz('last_at')->nullable();
            $table->uuid('created_by')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->timestampTz('updated_at')->nullable();
            $table->index('tenant_id');
            $table->foreign('tenant_id')->references('id')->on('tenants')->restrictOnDelete();
            $table->foreign('brand_id')->references('id')->on('brands')->restrictOnDelete();
        });
        DB::statement("ALTER TABLE crm_lead_forms ADD CONSTRAINT crm_lead_forms_estado CHECK (status IN ('ACTIVE','PAUSED'))");
        DB::statement("ALTER TABLE crm_lead_forms ADD CONSTRAINT crm_lead_forms_token CHECK (token ~ '^[A-Za-z0-9]{32,40}$')");
        DB::statement("SELECT enable_tenant_rls('crm_lead_forms')");
        DB::statement("SELECT audit.track('crm_lead_forms')");

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION crm_lead_form_tenant(p_token text) RETURNS uuid
                LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
                AS $$
                    SELECT f.tenant_id FROM crm_lead_forms f JOIN tenants t ON t.id = f.tenant_id
                     WHERE t.status = 'ACTIVE' AND f.status = 'ACTIVE' AND f.token = p_token
                     LIMIT 1
                $$;
            REVOKE ALL ON FUNCTION crm_lead_form_tenant(text) FROM PUBLIC;
            GRANT EXECUTE ON FUNCTION crm_lead_form_tenant(text) TO aycha_app;
            SQL);

        DB::statement('ALTER TABLE leads ADD COLUMN IF NOT EXISTS email varchar(160)');
        DB::statement('ALTER TABLE leads ADD COLUMN IF NOT EXISTS form_id uuid REFERENCES crm_lead_forms(id) ON DELETE SET NULL');
        DB::statement('ALTER TABLE leads ADD COLUMN IF NOT EXISTS form_name varchar(80)');
        DB::statement('ALTER TABLE leads ADD COLUMN IF NOT EXISTS page_url varchar(500)');
        DB::statement("ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm jsonb NOT NULL DEFAULT '{}'::jsonb");
        DB::statement('ALTER TABLE leads ADD COLUMN IF NOT EXISTS forms_count integer NOT NULL DEFAULT 1');
        DB::statement('ALTER TABLE leads ALTER COLUMN full_name TYPE varchar(120)');
        DB::statement('CREATE INDEX IF NOT EXISTS leads_correo ON leads (lower(email)) WHERE email IS NOT NULL');
        DB::statement("CREATE INDEX IF NOT EXISTS leads_web ON leads (first_contact_at DESC) WHERE source = 'WEB_FORM'");
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS leads_web');
        DB::statement('DROP INDEX IF EXISTS leads_correo');
        foreach (['forms_count', 'utm', 'page_url', 'form_name', 'form_id', 'email'] as $c) {
            DB::statement("ALTER TABLE leads DROP COLUMN IF EXISTS {$c}");
        }
        DB::statement('DROP FUNCTION IF EXISTS crm_lead_form_tenant(text)');
        Schema::dropIfExists('crm_lead_forms');
    }
};
