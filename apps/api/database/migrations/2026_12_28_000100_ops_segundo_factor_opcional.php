<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// OPS-12: el segundo factor de la consola se puede desactivar por persona. Una cuenta activa lleva segundo factor o
// la fecha en que se desactivó a propósito: nunca queda sin él por descuido.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE platform_users ADD COLUMN twofa_disabled_at timestamptz, ADD COLUMN totp_pending text, ADD COLUMN totp_pending_at timestamptz');
        DB::statement('ALTER TABLE platform_users DROP CONSTRAINT platform_users_activo_con_2fa');
        DB::statement("ALTER TABLE platform_users ADD CONSTRAINT platform_users_activo_con_2fa CHECK (status <> 'ACTIVE' OR (password IS NOT NULL
            AND ((twofa_enabled_at IS NOT NULL AND totp_secret IS NOT NULL) OR twofa_disabled_at IS NOT NULL)))");
    }

    public function down(): void
    {
        // La regla anterior no admite cuentas activas sin segundo factor: esas quedan bloqueadas.
        DB::statement("UPDATE platform_users SET status = 'LOCKED', disabled_reason = 'Sin segundo factor' WHERE status = 'ACTIVE' AND twofa_enabled_at IS NULL");
        DB::statement('ALTER TABLE platform_users DROP CONSTRAINT platform_users_activo_con_2fa');
        DB::statement("ALTER TABLE platform_users ADD CONSTRAINT platform_users_activo_con_2fa CHECK (status <> 'ACTIVE' OR (twofa_enabled_at IS NOT NULL AND totp_secret IS NOT NULL AND password IS NOT NULL))");
        DB::statement('ALTER TABLE platform_users DROP COLUMN totp_pending_at, DROP COLUMN totp_pending, DROP COLUMN twofa_disabled_at');
    }
};
