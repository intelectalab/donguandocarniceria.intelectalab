<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Los motivos de retención que traía cada empresa tenían notas de trabajo («a confirmar por la contadora»). */
return new class extends Migration
{
    public function up(): void
    {
        $cambios = [
            '5 años (a confirmar por la contadora)' => '5 años',
            '12 meses, validar con abogado de datos personales' => '12 meses',
        ];
        foreach (DB::table('tenants')->pluck('id') as $tenant) {
            DB::select("SELECT set_config('app.tenant_id', ?, false)", [$tenant]);
            foreach ($cambios as $antes => $ahora) {
                DB::table('audit_retention_policies')->where('reason', $antes)->update(['reason' => $ahora]);
            }
        }
        DB::select("SELECT set_config('app.tenant_id', '', false)");
    }

    public function down(): void {}
};
