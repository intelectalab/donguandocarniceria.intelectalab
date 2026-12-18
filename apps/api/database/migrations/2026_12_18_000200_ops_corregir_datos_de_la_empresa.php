<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * OPS-03 «Editar datos» de la empresa desde la consola: corrige lo que se escribió mal al darla de alta (razón social,
 * nombre comercial, RUC, rubro) y guarda cómo ubicarla (dirección, teléfono, correo y web).
 *
 * tenants es de solo lectura para la aplicación: el cambio lo hace platform_update_tenant(), que solo acepta a un
 * administrador de plataforma activo y no deja repetir el RUC de otra empresa (RN-ONB-02). Como las demás funciones de
 * la consola, es del rol de mantenimiento (BYPASSRLS) para ver las razones sociales de todas las empresas.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            ALTER TABLE tenants
                ADD COLUMN address varchar(250) NULL,
                ADD COLUMN phone varchar(20) NULL,
                ADD COLUMN email varchar(120) NULL,
                ADD COLUMN website varchar(200) NULL;
            COMMENT ON COLUMN tenants.address IS 'Dirección de la empresa (la corrige la consola en OPS-03)';
            COMMENT ON COLUMN tenants.phone IS 'Teléfono de la empresa';
            COMMENT ON COLUMN tenants.email IS 'Correo de la empresa';
            COMMENT ON COLUMN tenants.website IS 'Sitio web de la empresa';

            -- ¿El RUC ya es de OTRA empresa? (tenants o una razón social de otra empresa). Solo responde sí o no.
            CREATE OR REPLACE FUNCTION platform_ruc_in_use_by_other(p_ruc text, p_tenant uuid) RETURNS boolean
            LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
                SELECT EXISTS (SELECT 1 FROM tenants WHERE ruc = p_ruc AND id <> p_tenant)
                    OR EXISTS (SELECT 1 FROM companies WHERE ruc = p_ruc AND tenant_id <> p_tenant)
            $$;
            REVOKE ALL ON FUNCTION platform_ruc_in_use_by_other(text, uuid) FROM PUBLIC;
            GRANT EXECUTE ON FUNCTION platform_ruc_in_use_by_other(text, uuid) TO aycha_app;

            CREATE OR REPLACE FUNCTION platform_update_tenant(p_tenant uuid, p_name text, p_short text, p_ruc text, p_business_type text,
                p_address text, p_phone text, p_email text, p_website text, p_actor uuid) RETURNS void
            LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
            BEGIN
                IF NOT platform_actor_ok(p_actor, ARRAY['PLATFORM_ADMIN']) THEN
                    RAISE EXCEPTION 'Solo un administrador de plataforma activo corrige los datos de una empresa' USING ERRCODE = '42501';
                END IF;
                IF platform_ruc_in_use_by_other(p_ruc, p_tenant) THEN
                    RAISE EXCEPTION 'Ese RUC ya es de otra empresa' USING ERRCODE = '23505';
                END IF;
                UPDATE tenants SET name = p_name, short = p_short, ruc = p_ruc, business_type = p_business_type, address = p_address,
                    phone = p_phone, email = p_email, website = p_website, updated_at = now()
                WHERE id = p_tenant;
            END $$;
            REVOKE ALL ON FUNCTION platform_update_tenant(uuid, text, text, text, text, text, text, text, text, uuid) FROM PUBLIC;
            GRANT EXECUTE ON FUNCTION platform_update_tenant(uuid, text, text, text, text, text, text, text, text, uuid) TO aycha_app;

            -- «Corregir datos» del administrador: el contacto del alta sigue al administrador corregido.
            CREATE OR REPLACE FUNCTION platform_update_tenant_contact(p_tenant uuid, p_name text, p_email text, p_phone text, p_actor uuid) RETURNS void
            LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
            BEGIN
                IF NOT platform_actor_ok(p_actor, ARRAY['PLATFORM_ADMIN']) THEN
                    RAISE EXCEPTION 'Solo un administrador de plataforma activo corrige los datos de una empresa' USING ERRCODE = '42501';
                END IF;
                UPDATE tenants SET contact_name = p_name, contact_email = p_email, contact_phone = p_phone, updated_at = now() WHERE id = p_tenant;
            END $$;
            REVOKE ALL ON FUNCTION platform_update_tenant_contact(uuid, text, text, text, uuid) FROM PUBLIC;
            GRANT EXECUTE ON FUNCTION platform_update_tenant_contact(uuid, text, text, text, uuid) TO aycha_app;
            SQL);

        // Como las demás funciones SECURITY DEFINER (ver 2026_12_15_000200): del rol de mantenimiento, que se salta RLS.
        if (DB::selectOne("SELECT 1 AS si FROM pg_roles WHERE rolname = 'aycha_mantenimiento'")) {
            DB::statement('ALTER FUNCTION platform_ruc_in_use_by_other(text, uuid) OWNER TO aycha_mantenimiento');
            DB::statement('ALTER FUNCTION platform_update_tenant(uuid, text, text, text, text, text, text, text, text, uuid) OWNER TO aycha_mantenimiento');
            DB::statement('ALTER FUNCTION platform_update_tenant_contact(uuid, text, text, text, uuid) OWNER TO aycha_mantenimiento');
        }
    }

    public function down(): void
    {
        DB::unprepared(<<<'SQL'
            DROP FUNCTION IF EXISTS platform_update_tenant_contact(uuid, text, text, text, uuid);
            DROP FUNCTION IF EXISTS platform_update_tenant(uuid, text, text, text, text, text, text, text, text, uuid);
            DROP FUNCTION IF EXISTS platform_ruc_in_use_by_other(text, uuid);
            ALTER TABLE tenants DROP COLUMN IF EXISTS address, DROP COLUMN IF EXISTS phone, DROP COLUMN IF EXISTS email, DROP COLUMN IF EXISTS website;
            SQL);
    }
};
