<?php

namespace App\Console\Commands;

use App\Modulos\Plt\Services\Dominios;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * PLT-13: lista, uno por línea, los dominios propios verificados y activos de las empresas activas.
 * Lo lee infrastructure/deploy/dominios.sh (como root) para sacar su certificado y publicarlos en Nginx,
 * y para retirar los que se desactivaron. Los de la plataforma no salen.
 */
class PltDominiosActivos extends Command
{
    protected $signature = 'plt:dominios-activos';

    protected $description = 'Lista los dominios propios verificados que el servidor debe publicar';

    public function handle(): int
    {
        $hosts = DB::table('tenant_hostnames as h')->join('tenants as t', 't.id', '=', 'h.tenant_id')
            ->where('h.status', 'ACTIVE')->where('t.status', 'ACTIVE')->orderBy('h.hostname')->pluck('h.hostname');
        foreach ($hosts as $h) {
            // Solo nombres de dominio válidos: el script los usa en rutas de archivos y en la configuración.
            if (! Dominios::esDeLaPlataforma($h) && preg_match('/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/', $h)) {
                $this->line($h);
            }
        }

        return self::SUCCESS;
    }
}
