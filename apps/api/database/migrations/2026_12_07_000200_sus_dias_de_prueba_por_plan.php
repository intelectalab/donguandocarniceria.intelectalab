<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * SUS-09 (prototipo 2.5): cada versión de plan tiene sus días de prueba (por defecto 14). El alta desde la consola y el
 * registro desde la página los usan si no se indica otro valor. El candado RN-SUS-02 también los protege.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE saas_plan_versions ADD COLUMN IF NOT EXISTS trial_days smallint NOT NULL DEFAULT 14');
        DB::statement('ALTER TABLE saas_plan_versions ADD CONSTRAINT saas_plan_versions_prueba CHECK (trial_days BETWEEN 0 AND 90)');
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
                    OR NEW.limit_enforcement IS DISTINCT FROM OLD.limit_enforcement OR NEW.trial_days IS DISTINCT FROM OLD.trial_days) THEN
                    RAISE EXCEPTION 'RN-SUS-02: un plan publicado no cambia; crea una versión nueva' USING ERRCODE = '23514';
                END IF;
                IF OLD.status = 'DRAFT' AND NEW.status = 'RETIRED' THEN RAISE EXCEPTION 'RN-SUS-02: un borrador no se retira, se borra' USING ERRCODE = '23514'; END IF;
                RETURN NEW;
            END $$;
            SQL);
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE saas_plan_versions DROP CONSTRAINT IF EXISTS saas_plan_versions_prueba');
        DB::statement('ALTER TABLE saas_plan_versions DROP COLUMN IF EXISTS trial_days');
    }
};
