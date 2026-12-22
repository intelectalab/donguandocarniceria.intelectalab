<?php

namespace App\Console\Commands;

use App\Modulos\Cmp\Services\Automatizaciones;
use App\Support\TenantContext;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * CMP · motor de automatizaciones: cada minuto mete a los clientes de los eventos nuevos en los flujos activos y avanza
 * a los que ya les toca el siguiente paso. Programada en routes/console.php. Solo las empresas con CMP encendido.
 */
class CmpAutomatizaciones extends Command
{
    protected $signature = 'cmp:automatizaciones';

    protected $description = 'Flujos de automatización de campañas: entradas por evento y pasos pendientes';

    public function handle(): int
    {
        foreach (DB::select("SELECT id FROM tenants WHERE status = 'ACTIVE' ORDER BY name") as $t) {
            $tenant = TenantContext::find($t->id);
            TenantContext::set($tenant);
            if (! DB::table('tenant_modules')->where('module_code', 'CMP')->where('enabled', true)->exists()) {
                continue;
            }
            try {
                [$entraron, $pasos] = Automatizaciones::correr();
                if ($entraron || $pasos) {
                    $this->info(sprintf('%s: %d cliente(s) entraron a un flujo, %d paso(s) hechos', $tenant['name'], $entraron, $pasos));
                }
            } catch (\Throwable $e) {
                // Una empresa con un problema no frena a las demás.
                report($e);
                $this->error($tenant['name'].': '.$e->getMessage());
            }
        }
        TenantContext::set(null);

        return self::SUCCESS;
    }
}
