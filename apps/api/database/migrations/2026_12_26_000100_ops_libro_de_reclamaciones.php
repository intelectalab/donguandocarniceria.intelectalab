<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Libro de Reclamaciones virtual de GestionCarnica (Código de Protección y Defensa del Consumidor, D.S. 011-2011-PCM):
 * las hojas que registra una persona desde la página pública, sobre el servicio de GestionCarnica (no sobre las
 * empresas que lo usan: por eso es global, sin tenant_id).
 *  - La página solo inserta; leer y responder, solo desde la consola (contexto de plataforma).
 *  - La hoja no cambia ni se borra: la app solo puede escribir la respuesta.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE SEQUENCE IF NOT EXISTS complaint_sheets_number_seq;

            CREATE TABLE IF NOT EXISTS complaint_sheets (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                number varchar(16) NOT NULL UNIQUE,
                kind varchar(10) NOT NULL,
                full_name varchar(120) NOT NULL,
                doc_type varchar(10) NOT NULL,
                doc_number varchar(15) NOT NULL,
                phone varchar(20) NOT NULL,
                email varchar(120) NOT NULL,
                address varchar(200) NOT NULL,
                is_minor boolean NOT NULL DEFAULT false,
                guardian_name varchar(120),
                service varchar(20) NOT NULL,
                service_detail varchar(500) NOT NULL,
                amount_pen numeric(12,2),
                detail text NOT NULL,
                request text NOT NULL,
                due_date date NOT NULL,
                ip varchar(45),
                user_agent varchar(200),
                created_at timestamptz NOT NULL DEFAULT now(),
                answer text,
                answered_at timestamptz,
                answered_by uuid REFERENCES platform_users (id) ON DELETE SET NULL,
                CONSTRAINT complaint_sheets_kind_check CHECK (kind IN ('RECLAMO', 'QUEJA')),
                CONSTRAINT complaint_sheets_doc_check CHECK (doc_type IN ('DNI', 'CE', 'PASSPORT', 'RUC')),
                CONSTRAINT complaint_sheets_service_check CHECK (service IN ('INICIAL', 'CRECIMIENTO', 'MULTIMARCA', 'OTRO')),
                CONSTRAINT complaint_sheets_amount_check CHECK (amount_pen IS NULL OR amount_pen >= 0),
                CONSTRAINT complaint_sheets_minor_check CHECK (NOT is_minor OR guardian_name IS NOT NULL),
                CONSTRAINT complaint_sheets_answer_check CHECK ((answer IS NULL) = (answered_at IS NULL))
            );
            CREATE INDEX IF NOT EXISTS complaint_sheets_pendientes ON complaint_sheets (due_date) WHERE answered_at IS NULL;
            COMMENT ON TABLE complaint_sheets IS 'global: de la plataforma, sin empresa';

            ALTER TABLE complaint_sheets ENABLE ROW LEVEL SECURITY;
            ALTER TABLE complaint_sheets FORCE ROW LEVEL SECURITY;
            DROP POLICY IF EXISTS registrar_desde_la_pagina ON complaint_sheets;
            CREATE POLICY registrar_desde_la_pagina ON complaint_sheets FOR INSERT WITH CHECK (answer IS NULL AND answered_at IS NULL AND answered_by IS NULL);
            DROP POLICY IF EXISTS leer_en_la_consola ON complaint_sheets;
            CREATE POLICY leer_en_la_consola ON complaint_sheets FOR SELECT USING (app_is_platform());
            DROP POLICY IF EXISTS responder_en_la_consola ON complaint_sheets;
            CREATE POLICY responder_en_la_consola ON complaint_sheets FOR UPDATE USING (app_is_platform()) WITH CHECK (app_is_platform());

            GRANT USAGE ON SEQUENCE complaint_sheets_number_seq TO aycha_app;
            GRANT SELECT, INSERT ON complaint_sheets TO aycha_app;
            REVOKE UPDATE, DELETE, TRUNCATE ON complaint_sheets FROM aycha_app;
            GRANT UPDATE (answer, answered_at, answered_by) ON complaint_sheets TO aycha_app;
            SQL);
    }

    public function down(): void
    {
        DB::unprepared('DROP TABLE IF EXISTS complaint_sheets; DROP SEQUENCE IF EXISTS complaint_sheets_number_seq;');
    }
};
