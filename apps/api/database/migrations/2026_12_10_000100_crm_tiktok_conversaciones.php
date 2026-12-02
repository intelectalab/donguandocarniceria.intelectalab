<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Mensajes directos de TikTok: se responde a la conversación, y su id puede pasar de 40 caracteres. Se amplía el id del
// cliente en la red (channel_contacts.external_user_id) a 128.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE channel_contacts ALTER COLUMN external_user_id TYPE varchar(128)');
    }

    public function down(): void
    {
        // No se reduce: podría haber conversaciones de TikTok que ya no cabrían.
    }
};
