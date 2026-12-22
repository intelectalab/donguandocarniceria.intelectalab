<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Análisis GC-10 #64: interruptor por empresa para exigir, además de la foto, el código de entrega del cliente o su
// firma al cerrar una parada (RN-DEL-06). Apagado por defecto: nada cambia hasta que la empresa lo encienda.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
            INSERT INTO parameter_definitions (key, module_code, value_type, default_value, allowed_scopes, description)
            VALUES ('del_pod_requires_code_or_signature', 'DEL', 'BOOL', 'false', '["TENANT"]'::jsonb,
                    'Exigir el código de entrega del cliente o su firma, además de la foto, para cerrar una parada')
            ON CONFLICT (key) DO NOTHING
            SQL);
    }

    public function down(): void
    {
        DB::statement("DELETE FROM parameter_definitions WHERE key = 'del_pod_requires_code_or_signature'");
    }
};
