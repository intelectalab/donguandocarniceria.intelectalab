<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Conexión real con Meta (WhatsApp Cloud API, Messenger e Instagram):
//  - Los id que da Meta no caben en 40 caracteres (wamid ~60, mid de Messenger ~100): se amplían el id del proveedor del
//    mensaje del chat y la referencia del proveedor del mensaje saliente.
//  - Los conectores de Messenger/Instagram y de TikTok venían con el adaptador de WhatsApp: cada uno lleva el suyo.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE conversation_messages ALTER COLUMN external_id TYPE varchar(255)');
        DB::statement('ALTER TABLE outbox_messages ALTER COLUMN provider_ref TYPE varchar(255)');
        DB::statement("UPDATE integration_connectors SET adapter = 'MetaMessagingAdapter' WHERE provider = 'META_MESSAGING' AND adapter = 'WhatsAppCloudAdapter'");
        DB::statement("UPDATE integration_connectors SET adapter = 'TikTokMessagingAdapter' WHERE provider = 'TIKTOK' AND adapter = 'WhatsAppCloudAdapter'");
    }

    public function down(): void
    {
        DB::statement("UPDATE integration_connectors SET adapter = 'WhatsAppCloudAdapter' WHERE adapter IN ('MetaMessagingAdapter', 'TikTokMessagingAdapter')");
        // Los largos no se reducen: podría haber id de Meta que ya no cabrían.
    }
};
