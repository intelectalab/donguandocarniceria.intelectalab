<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * App de campo (PWA) · 03-app-de-campo-pwa:
 * Agrega soporte de PIN de 4 dígitos por dispositivo en user_devices (nunca en texto plano: Argon2id en pin_hash
 * y SHA-256 en pin_token_hash), con contador de intentos fallidos para exigir contraseña completa tras 5 errores.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            ALTER TABLE user_devices
                ADD COLUMN IF NOT EXISTS pin_token_hash varchar(64),
                ADD COLUMN IF NOT EXISTS pin_hash varchar(255),
                ADD COLUMN IF NOT EXISTS pin_failed_attempts integer NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS pin_updated_at timestamptz;

            CREATE UNIQUE INDEX IF NOT EXISTS user_devices_pin_token_hash_unique
                ON user_devices (pin_token_hash) WHERE pin_token_hash IS NOT NULL;
        SQL);
    }

    public function down(): void
    {
        DB::unprepared(<<<'SQL'
            DROP INDEX IF EXISTS user_devices_pin_token_hash_unique;
            ALTER TABLE user_devices
                DROP COLUMN IF EXISTS pin_updated_at,
                DROP COLUMN IF EXISTS pin_failed_attempts,
                DROP COLUMN IF EXISTS pin_hash,
                DROP COLUMN IF EXISTS pin_token_hash;
        SQL);
    }
};
