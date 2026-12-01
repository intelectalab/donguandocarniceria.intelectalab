<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * SUS · los 9 límites del plan (prototipo 2.5): a usuarios, marcas y locales se suman empresas (RUC), pedidos del mes,
 * números de WhatsApp, minutos de telefonía del mes, llamadas de API del día y almacenamiento (GB). Cada límite
 * «bloquea» (HARD) o «solo avisa» (SOFT); por defecto avisan los pedidos del mes y el almacenamiento.
 *  - saas_plan_versions: una columna por límite nuevo (null = sin límite) y limit_enforcement (clave => HARD/SOFT).
 *  - usage_counters: uso medido por empresa, mes y límite, con los avisos al 80 y 100 % ya enviados (uno por mes y límite).
 *  - Parámetros: sus_usage_alert_pcts, sus_soft_limit_tolerance_pct y sus_orders_overage_policy (D-SUS-05).
 */
return new class extends Migration
{
    /** Valores del prototipo para los planes publicados: empresas, pedidos/mes, WhatsApp, minutos, API/día, GB. */
    private const VALORES = [
        'INICIAL' => [1, 300, 1, 0, 0, 5],
        'CRECIMIENTO' => [1, 1500, 3, 0, 1000, 20],
        'MULTIMARCA' => [2, 5000, 8, 0, 10000, 50],
    ];

    private const COLUMNAS = ['companies_max', 'orders_month_max', 'whatsapp_max', 'tel_minutes_max', 'api_calls_day_max', 'storage_gb_max'];

    public function up(): void
    {
        foreach (self::COLUMNAS as $c) {
            DB::statement("ALTER TABLE saas_plan_versions ADD COLUMN IF NOT EXISTS {$c} integer CHECK ({$c} IS NULL OR {$c} >= 0)");
        }
        DB::statement("ALTER TABLE saas_plan_versions ADD COLUMN IF NOT EXISTS limit_enforcement jsonb NOT NULL DEFAULT '{\"orders_month\":\"SOFT\",\"storage_gb\":\"SOFT\"}'::jsonb");
        // Los valores del prototipo en las versiones ya publicadas: es la definición del plan, no un cambio de precio ni de
        // límite vendido (antes no se medían). Se apaga el candado de RN-SUS-02 solo para esta carga.
        DB::statement('ALTER TABLE saas_plan_versions DISABLE TRIGGER saas_plan_versions_inmutable');
        foreach (self::VALORES as $plan => $v) {
            DB::table('saas_plan_versions')->where('plan_code', $plan)->update(array_combine(self::COLUMNAS, $v));
        }
        DB::statement('ALTER TABLE saas_plan_versions ENABLE TRIGGER saas_plan_versions_inmutable');

        // RN-SUS-02: el candado protege también los límites nuevos y su tipo.
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION saas_plan_versions_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                IF TG_OP = 'DELETE' THEN
                    IF OLD.status <> 'DRAFT' THEN RAISE EXCEPTION 'RN-SUS-02: solo se borra un borrador' USING ERRCODE = '23514'; END IF;
                    RETURN OLD;
                END IF;
                IF OLD.status = 'RETIRED' THEN RAISE EXCEPTION 'RN-SUS-02: un plan retirado no cambia' USING ERRCODE = '23514'; END IF;
                IF OLD.status = 'PUBLISHED' AND (NEW.status <> 'RETIRED' OR NEW.price_pen <> OLD.price_pen OR NEW.modules <> OLD.modules
                    OR NEW.all_modules <> OLD.all_modules OR NEW.users_max <> OLD.users_max OR NEW.brands_max <> OLD.brands_max
                    OR NEW.sites_max <> OLD.sites_max OR NEW.plan_code <> OLD.plan_code OR NEW.version <> OLD.version
                    OR NEW.companies_max IS DISTINCT FROM OLD.companies_max OR NEW.orders_month_max IS DISTINCT FROM OLD.orders_month_max
                    OR NEW.whatsapp_max IS DISTINCT FROM OLD.whatsapp_max OR NEW.tel_minutes_max IS DISTINCT FROM OLD.tel_minutes_max
                    OR NEW.api_calls_day_max IS DISTINCT FROM OLD.api_calls_day_max OR NEW.storage_gb_max IS DISTINCT FROM OLD.storage_gb_max
                    OR NEW.limit_enforcement IS DISTINCT FROM OLD.limit_enforcement) THEN
                    RAISE EXCEPTION 'RN-SUS-02: un plan publicado no cambia; crea una versión nueva' USING ERRCODE = '23514';
                END IF;
                IF OLD.status = 'DRAFT' AND NEW.status = 'RETIRED' THEN RAISE EXCEPTION 'RN-SUS-02: un borrador no se retira, se borra' USING ERRCODE = '23514'; END IF;
                RETURN NEW;
            END $$;
            SQL);

        Schema::create('usage_counters', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('gen_random_uuid()'));
            $table->uuid('tenant_id');
            $table->string('period', 7);
            $table->string('limit_key', 20);
            $table->decimal('used', 14, 2)->default(0);
            $table->integer('limit_value')->nullable();
            $table->jsonb('alerted_pcts')->default('[]');
            $table->timestampTz('measured_at');
            $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
            $table->unique(['tenant_id', 'period', 'limit_key']);
        });
        // Como tenant_usage_snapshots: la empresa lee lo suyo; lo escribe la plataforma o la propia empresa al medirse.
        DB::statement('ALTER TABLE usage_counters ENABLE ROW LEVEL SECURITY');
        DB::statement('CREATE POLICY tenant_isolation ON usage_counters USING (tenant_id = app_tenant_id() OR app_is_platform()) WITH CHECK (tenant_id = app_tenant_id() OR app_is_platform())');
        DB::statement('GRANT SELECT, INSERT, UPDATE ON usage_counters TO aycha_app');
        DB::statement('REVOKE DELETE, TRUNCATE ON usage_counters FROM aycha_app');

        foreach ([
            ['sus_usage_alert_pcts', [80, 100], 'Porcentajes del límite en los que se avisa a la empresa (una vez por mes y límite)'],
            ['sus_soft_limit_tolerance_pct', 20, 'Cuánto se puede pasar un límite que solo avisa antes de aplicar la política de exceso (D-SUS-05)'],
            ['sus_orders_overage_policy', 'UPGRADE_NEXT_CYCLE', 'Exceso de pedidos: UPGRADE_NEXT_CYCLE (plan siguiente) o CHARGE_OVERAGE (cobro del excedente)'],
        ] as [$k, $v, $d]) {
            DB::table('platform_parameters')->insertOrIgnore(['key' => $k, 'value' => json_encode($v), 'description' => $d, 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        DB::table('platform_parameters')->whereIn('key', ['sus_usage_alert_pcts', 'sus_soft_limit_tolerance_pct', 'sus_orders_overage_policy'])->delete();
        Schema::dropIfExists('usage_counters');
        DB::statement('ALTER TABLE saas_plan_versions DROP COLUMN IF EXISTS limit_enforcement');
        foreach (self::COLUMNAS as $c) {
            DB::statement("ALTER TABLE saas_plan_versions DROP COLUMN IF EXISTS {$c}");
        }
    }
};
