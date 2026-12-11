<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * El acceso de supervisor (solo lectura sin exportar, que no espera a la empresa) dura 30 minutos, como en erp-saas.
 * Se cambia en la consola › Parámetros.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('platform_parameters')->insertOrIgnore(['key' => 'ops_support_supervisor_minutes', 'value' => json_encode(30),
            'description' => 'Minutos que dura el acceso de supervisor (solo lectura sin exportar, sin esperar a la empresa)', 'updated_at' => now()]);
    }

    public function down(): void
    {
        DB::table('platform_parameters')->where('key', 'ops_support_supervisor_minutes')->delete();
    }
};
