<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Los datos del negocio de la página pública pasan del .env de la web a la consola. Lo que no se conoce (RUC,
 * dirección, teléfono, WhatsApp) nace vacío y no se muestra: antes salía un dato de ejemplo.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('platform_parameters')->insertOrIgnore(['key' => 'negocio_datos', 'description' => 'Datos del negocio que salen en la página pública', 'updated_at' => now(),
            'value' => json_encode(['razon_social' => 'INTELECTALAB SAC', 'horario' => 'Lunes a sábado, de 8:00 a 18:00',
                'correo_soporte' => 'soporte@gestioncarnica.com', 'correo_privacidad' => 'privacidad@gestioncarnica.com'], JSON_UNESCAPED_UNICODE)]);
    }

    public function down(): void
    {
        DB::table('platform_parameters')->where('key', 'negocio_datos')->delete();
    }
};
