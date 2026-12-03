<?php

namespace App\Console\Commands;

use App\Modulos\Int\Services\Push;
use App\Support\TenantContext;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/** INT-09 · RN-INT-15: manda por push (Firebase) los avisos recientes, empresa por empresa. Corre cada minuto. */
class IntEnviarPush extends Command
{
    protected $signature = 'int:enviar-push';

    protected $description = 'Envía las notificaciones push pendientes a los dispositivos registrados';

    public function handle(): int
    {
        $total = 0;
        foreach (DB::select("SELECT id FROM tenants WHERE status = 'ACTIVE' ORDER BY name") as $t) {
            TenantContext::set(TenantContext::find($t->id));
            try {
                $total += Push::barrer();
            } catch (\Throwable $e) {
                // Una empresa con problemas no frena el envío de las demás.
                $this->error("{$t->id}: {$e->getMessage()}");
            }
        }
        TenantContext::set(null);
        if ($total) {
            $this->info("Listo: {$total} push enviados.");
        }

        return self::SUCCESS;
    }
}
