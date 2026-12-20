<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Registro centralizado de errores de la plataforma (web Next.js y API Laravel).
 * - Es de plataforma (sin RLS de empresa), consultable desde Consola → Errores.
 * - Agrupa errores abiertos por huella (origen + ruta + mensaje normalizado) para evitar duplicados.
 * - Agrega los parámetros de alertas por correo (vacío por defecto: no envía correos hasta configurarlo).
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TABLE IF NOT EXISTS platform_errors (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                fingerprint varchar(64) NOT NULL,
                source varchar(10) NOT NULL,
                status varchar(12) NOT NULL DEFAULT 'OPEN',
                request_id uuid NOT NULL,
                message varchar(500) NOT NULL,
                exception_class varchar(160),
                route varchar(300),
                host varchar(160),
                tenant_id uuid REFERENCES tenants(id) ON DELETE SET NULL,
                http_status integer,
                user_agent varchar(300),
                stack text,
                context jsonb NOT NULL DEFAULT '{}'::jsonb,
                occurrences integer NOT NULL DEFAULT 1,
                first_seen_at timestamptz NOT NULL DEFAULT now(),
                last_seen_at timestamptz NOT NULL DEFAULT now(),
                last_notified_at timestamptz,
                resolved_at timestamptz,
                resolved_by uuid REFERENCES platform_users(id) ON DELETE SET NULL,
                resolution_note varchar(400),
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz NOT NULL DEFAULT now(),
                CONSTRAINT platform_errors_source_check CHECK (source IN ('WEB', 'API')),
                CONSTRAINT platform_errors_status_check CHECK (status IN ('OPEN', 'RESOLVED', 'IGNORED')),
                CONSTRAINT platform_errors_occurrences_check CHECK (occurrences >= 1)
            );

            CREATE UNIQUE INDEX IF NOT EXISTS platform_errors_open_fingerprint
                ON platform_errors (fingerprint) WHERE status = 'OPEN';
            CREATE INDEX IF NOT EXISTS platform_errors_status_last_seen
                ON platform_errors (status, last_seen_at DESC);
            CREATE INDEX IF NOT EXISTS platform_errors_request_id
                ON platform_errors (request_id);
            CREATE INDEX IF NOT EXISTS platform_errors_tenant_id
                ON platform_errors (tenant_id) WHERE tenant_id IS NOT NULL;
        SQL);

        DB::table('platform_parameters')->insertOrIgnore([
            [
                'key' => 'ops_error_alert_emails',
                'value' => json_encode([]),
                'description' => 'Correos que reciben alertas de errores de la web y la API. Vacía: solo se guardan en Consola → Errores sin enviar correo.',
                'updated_at' => now(),
            ],
            [
                'key' => 'ops_error_alert_cooldown_minutes',
                'value' => json_encode(15),
                'description' => 'Minutos mínimos entre alertas por correo repetidas del mismo error.',
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        DB::table('platform_parameters')->whereIn('key', ['ops_error_alert_emails', 'ops_error_alert_cooldown_minutes'])->delete();
        DB::unprepared('DROP TABLE IF EXISTS platform_errors');
    }
};
