<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Avisos por correo (INT-10): notifications.email_sent_at guarda cuándo el barrido de cada minuto mandó el correo de un
// aviso, para no mandarlo dos veces (igual que push_sent_at con el push).
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE notifications ADD COLUMN IF NOT EXISTS email_sent_at timestamptz');
        // Los avisos que ya existen no se mandan por correo al desplegar: el correo vale desde hoy en adelante.
        DB::statement('UPDATE notifications SET email_sent_at = now() WHERE email_sent_at IS NULL');
        DB::statement('CREATE INDEX IF NOT EXISTS notifications_correo_pendiente ON notifications (at) WHERE email_sent_at IS NULL');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS notifications_correo_pendiente');
        DB::statement('ALTER TABLE notifications DROP COLUMN IF EXISTS email_sent_at');
    }
};
