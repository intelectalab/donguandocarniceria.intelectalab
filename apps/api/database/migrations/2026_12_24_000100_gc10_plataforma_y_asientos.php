<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Análisis GC-10, tanda 4 (defensa en profundidad en la base):
//  - #160 y #170: las funciones de plataforma que reciben el actor (p_actor) ya no confían solo en ese uuid: además
//    exigen la sesión de la consola (app.platform = on, que solo fija el middleware de la consola tras validar a su
//    usuario). Se hace en platform_actor_ok, que todas usan, y en platform_create_tenant, que tenía su propia guarda.
//  - #161: platform_demo_requests (nombre, celular y correo de prospectos) solo responde en la sesión de la consola.
//  - #164: un asiento no se inserta ya APPROVED sin pasar por la validación de cuadre (RN-CNT-01); la aplicación
//    siempre inserta en borrador o por aprobar y aprueba con UPDATE, que sí se valida.
// No cambia datos; solo funciones.
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION platform_actor_ok(p_actor uuid, p_roles text[]) RETURNS boolean
            LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
                SELECT app_is_platform()
                   AND EXISTS (SELECT 1 FROM platform_users WHERE id = p_actor AND status = 'ACTIVE' AND role = ANY (p_roles))
            $$;
            REVOKE ALL ON FUNCTION platform_actor_ok(uuid, text[]) FROM PUBLIC;

            CREATE OR REPLACE FUNCTION platform_create_tenant(p_id uuid, p_name text, p_short text, p_plan text, p_hostname text, p_ruc text,
                p_business_type text, p_contact_name text, p_contact_email text, p_contact_phone text, p_created_by uuid) RETURNS void
            LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
            BEGIN
                IF NOT app_is_platform()
                   OR NOT EXISTS (SELECT 1 FROM platform_users WHERE id = p_created_by AND role = 'PLATFORM_ADMIN' AND status = 'ACTIVE') THEN
                    RAISE EXCEPTION 'Solo un administrador de plataforma activo da de alta empresas' USING ERRCODE = '42501';
                END IF;
                INSERT INTO tenants (id, name, short, plan, status, hostname, product, ruc, business_type, contact_name, contact_email,
                                     contact_phone, created_by_platform_user, created_at, updated_at)
                VALUES (p_id, p_name, p_short, p_plan, 'ACTIVE', p_hostname, 'COMERCIAL', p_ruc, p_business_type, p_contact_name, p_contact_email,
                        p_contact_phone, p_created_by, now(), now());
            END
            $$;
            REVOKE ALL ON FUNCTION platform_create_tenant(uuid, text, text, text, text, text, text, text, text, text, uuid) FROM PUBLIC;
            GRANT EXECUTE ON FUNCTION platform_create_tenant(uuid, text, text, text, text, text, text, text, text, text, uuid) TO aycha_app;

            CREATE OR REPLACE FUNCTION platform_demo_requests()
            RETURNS TABLE (id uuid, name varchar, phone varchar, email varchar, business_type varchar, interests jsonb, plan_code varchar,
                           source varchar, created_at timestamptz, attended_at timestamptz, attended_by_name varchar, attended_note varchar)
            LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
            BEGIN
                IF NOT app_is_platform() THEN
                    RAISE EXCEPTION 'Los pedidos de demo solo se leen desde la consola' USING ERRCODE = '42501';
                END IF;
                RETURN QUERY
                SELECT d.id, d.name, d.phone, d.email, d.business_type, d.interests, d.plan_code, d.source, d.created_at,
                       d.attended_at, u.full_name, d.attended_note
                  FROM demo_requests d LEFT JOIN platform_users u ON u.id = d.attended_by
                 ORDER BY d.attended_at IS NOT NULL, d.created_at DESC;
            END
            $$;
            REVOKE ALL ON FUNCTION platform_demo_requests() FROM PUBLIC;
            GRANT EXECUTE ON FUNCTION platform_demo_requests() TO aycha_app;

            CREATE OR REPLACE FUNCTION cnt_entries_guard() RETURNS trigger LANGUAGE plpgsql AS $$
            DECLARE d numeric; c numeric;
            BEGIN
              IF TG_OP = 'DELETE' THEN
                IF OLD.status = 'APPROVED' THEN
                  RAISE EXCEPTION 'RN-CNT-03: un asiento aprobado no se borra: se corrige con un asiento de reverso.';
                END IF;
                RETURN OLD;
              END IF;
              IF TG_OP = 'UPDATE' AND OLD.status = 'APPROVED' THEN
                -- Solo puede cambiar el enlace a su reverso y a la línea del extracto que lo concilia.
                IF (to_jsonb(NEW) - ARRAY['reversed_by_id', 'bank_line_id', 'history', 'updated_at'])
                   IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['reversed_by_id', 'bank_line_id', 'history', 'updated_at']) THEN
                  RAISE EXCEPTION 'RN-CNT-03: un asiento aprobado no se modifica: se corrige con un asiento de reverso.';
                END IF;
                RETURN NEW;
              END IF;
              IF NEW.status IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED') AND (TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status OR NEW.entry_date IS DISTINCT FROM OLD.entry_date)
                 AND cnt_periodo_cerrado(NEW.company_id, NEW.entry_date) THEN
                RAISE EXCEPTION 'RN-CNT-06: el período de % está cerrado: no se registran ni aprueban asientos con esa fecha.', to_char(NEW.entry_date, 'DD/MM/YYYY');
              END IF;
              -- GC-10 #164: al insertarse todavía no tiene líneas, así que no puede nacer aprobado.
              IF TG_OP = 'INSERT' AND NEW.status = 'APPROVED' THEN
                RAISE EXCEPTION 'RN-CNT-01: un asiento se registra en borrador o por aprobar y se aprueba cuando sus líneas cuadran.';
              END IF;
              IF NEW.status = 'APPROVED' AND TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM 'APPROVED' THEN
                SELECT coalesce(sum(debit), 0), coalesce(sum(credit), 0) INTO d, c FROM journal_lines WHERE entry_id = NEW.id;
                IF d <= 0 OR abs(d - c) > 0.004 THEN
                  RAISE EXCEPTION 'RN-CNT-01: el asiento no cuadra: debe % y haber %.', d, c;
                END IF;
              END IF;
              RETURN NEW;
            END $$;
            SQL);
    }

    public function down(): void
    {
        // Las versiones anteriores siguen en sus migraciones de origen; volver atrás no quita una guarda de seguridad.
    }
};
