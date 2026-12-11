<?php

namespace App\Console\Commands;

use App\Modulos\Int\Services\CorreoAvisos;
use App\Modulos\Int\Services\Push;
use App\Support\TenantContext;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/** INT-09 · RN-INT-15: manda por push (Firebase) y por correo los avisos recientes, empresa por empresa. Corre cada minuto. */
class IntEnviarPush extends Command
{
    protected $signature = 'int:enviar-push';

    protected $description = 'Envía las notificaciones pendientes por push a los dispositivos registrados y por correo a quien lo pidió';

    public function handle(): int
    {
        $total = 0;
        $correos = 0;
        foreach (DB::select("SELECT id FROM tenants WHERE status = 'ACTIVE' ORDER BY name") as $t) {
            TenantContext::set(TenantContext::find($t->id));
            try {
                $total += Push::barrer();
            } catch (\Throwable $e) {
                // Una empresa con problemas no frena el envío de las demás.
                $this->error("{$t->id}: {$e->getMessage()}");
            }
            try {
                $correos += CorreoAvisos::barrer();
            } catch (\Throwable $e) {
                $this->error("{$t->id} (correo): {$e->getMessage()}");
            }
        }
        TenantContext::set(null);
        if ($total) {
            $this->info("Listo: {$total} push enviados.");
        }
        if ($correos) {
            $this->info("Listo: {$correos} avisos por correo enviados.");
        }

        return self::SUCCESS;
    }
}
