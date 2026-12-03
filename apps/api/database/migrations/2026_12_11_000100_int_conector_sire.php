<?php

use App\Modulos\Int\Services\Proveedores\SunatSire;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// INT · conector del SIRE de SUNAT (SunatSireAdapter) para cada empresa, pendiente hasta que se carguen el client_id, el
// RUC, el usuario SOL y sus credenciales. Descarga las propuestas de compras y ventas para Contabilidad.
return new class extends Migration
{
    public function up(): void
    {
        SunatSire::asegurarConectores();
    }

    public function down(): void
    {
        DB::statement("DELETE FROM integration_connectors c WHERE c.adapter = 'SunatSireAdapter'
            AND NOT EXISTS (SELECT 1 FROM integration_runs r WHERE r.connector_id = c.id)
            AND NOT EXISTS (SELECT 1 FROM integration_credentials k WHERE k.connector_id = c.id)");
    }
};
