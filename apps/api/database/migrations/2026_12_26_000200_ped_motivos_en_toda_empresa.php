<?php

use App\Modulos\Ped\Services\MotivosBase;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Las empresas dadas de alta nacían sin motivos: no podían marcar «no entregado» ni cancelar pedidos. Se crean donde no hay ninguno. */
return new class extends Migration
{
    public function up(): void
    {
        foreach (DB::table('tenants')->pluck('id') as $tenant) {
            DB::select("SELECT set_config('app.tenant_id', ?, false)", [$tenant]);
            MotivosBase::sembrar($tenant);
        }
        DB::select("SELECT set_config('app.tenant_id', '', false)");
    }

    public function down(): void {}
};
