<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * PLT · RN-PLT-01 y RN-PLT-02: termina con error si el aislamiento por empresa tiene algún hueco
 * (plt_rls_gaps(): tablas sin RLS o sin FORCE, funciones SECURITY DEFINER que quedarían filtradas, la app con
 * un rol que se salta RLS). Lo corre deploy.sh después de migrar, y se puede correr a mano:
 *   php artisan plt:verificar-aislamiento
 */
class PltVerificarAislamiento extends Command
{
    protected $signature = 'plt:verificar-aislamiento';

    protected $description = 'Revisa el aislamiento por empresa (RLS en FORCE) y falla si queda algún hueco';

    public function handle(): int
    {
        $huecos = DB::connection('pgsql_owner')->select('SELECT objeto, problema FROM plt_rls_gaps() ORDER BY 2, 1');
        if ($huecos) {
            $this->error(count($huecos).' hueco(s) en el aislamiento por empresa:');
            $this->table(['Objeto', 'Problema'], array_map(fn ($h) => [$h->objeto, $h->problema], $huecos));

            return self::FAILURE;
        }
        $this->info('Aislamiento por empresa en orden: todas las tablas con RLS en FORCE y sin huecos.');

        return self::SUCCESS;
    }
}
