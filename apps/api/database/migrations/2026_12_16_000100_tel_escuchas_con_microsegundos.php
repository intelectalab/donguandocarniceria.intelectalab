<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * TEL-10/12: la hora de cada escucha o descarga se guardaba redondeada al segundo; dos accesos del mismo segundo
 * salían en cualquier orden en la bitácora de la grabación y en el panel de escuchas (el id es aleatorio y no
 * sirve para desempatar). Con microsegundos, como en CRM, el orden es el de los hechos. No se pierde ningún dato.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE tel_recording_access_log ALTER COLUMN accessed_at TYPE timestamp(6) with time zone');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE tel_recording_access_log ALTER COLUMN accessed_at TYPE timestamp(0) with time zone');
    }
};
