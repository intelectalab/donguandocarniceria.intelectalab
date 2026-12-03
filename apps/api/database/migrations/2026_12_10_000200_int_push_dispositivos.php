<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Notificaciones push con Firebase (FcmAdapter):
//  - push_devices: los navegadores o celulares donde cada persona activó los avisos (token de FCM). Por empresa (RLS); el
//    token se guarda con su huella para no repetirlo y se da de baja cuando Firebase dice que ya no existe.
//  - notifications.push_sent_at: cuándo se mandó el push de un aviso (el barrido de cada minuto no lo manda dos veces).
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS push_devices (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
                platform varchar(20) NOT NULL DEFAULT 'WEB' CHECK (platform IN ('WEB', 'ANDROID', 'IOS')),
                token text NOT NULL CHECK (length(token) BETWEEN 20 AND 4096),
                token_hash char(64) NOT NULL,
                user_agent varchar(255),
                last_seen_at timestamptz NOT NULL DEFAULT now(),
                last_error varchar(255),
                revoked_at timestamptz,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS push_devices_token ON push_devices (tenant_id, token_hash)');
        DB::statement('CREATE INDEX IF NOT EXISTS push_devices_persona ON push_devices (user_id) WHERE revoked_at IS NULL');
        DB::statement("SELECT enable_tenant_rls('push_devices')");
        DB::statement('REVOKE DELETE, TRUNCATE ON push_devices FROM aycha_app');   // se dan de baja, no se borran

        DB::statement('ALTER TABLE notifications ADD COLUMN IF NOT EXISTS push_sent_at timestamptz');
        DB::statement('CREATE INDEX IF NOT EXISTS notifications_push_pendiente ON notifications (at) WHERE push_sent_at IS NULL');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS notifications_push_pendiente');
        DB::statement('ALTER TABLE notifications DROP COLUMN IF EXISTS push_sent_at');
        DB::statement('DROP TABLE IF EXISTS push_devices');
    }
};
