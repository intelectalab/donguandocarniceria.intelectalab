<?php

namespace App\Console\Commands;

use App\Modulos\Rsp\Services\CopiaCompleta;
use App\Support\TenantContext;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * RSP · Cada hora borra del servidor las copias completas vencidas (el registro queda en AUD-05 y en Copias descargadas)
 * y da por fallidas las que llevan horas preparándose. Todas las empresas, también las suspendidas. Programada en
 * routes/console.php.
 */
class RspVencerCopias extends Command
{
    protected $signature = 'rsp:vencer-copias';

    protected $description = 'Borra las copias completas vencidas y marca las trabadas como fallidas';

    public function handle(): int
    {
        // Respaldos de la plataforma que quedaron a medias (el proceso murió): fallidos, para poder pedir otro.
        \App\Modulos\Rsp\Services\RespaldosPlataforma::trabados();
        foreach (DB::select('SELECT id FROM tenants ORDER BY name') as $t) {
            $tenant = TenantContext::find($t->id);
            TenantContext::set($tenant);
            [$vencidas, $trabadas] = CopiaCompleta::vencer();
            if ($vencidas || $trabadas) {
                $this->info(sprintf('%s: %d copia(s) vencida(s) borrada(s), %d trabada(s) marcada(s) como fallida(s)', $tenant['name'], $vencidas, $trabadas));
            }
        }
        TenantContext::set(null);

        return self::SUCCESS;
    }
}
