<?php

namespace App\Console\Commands;

use App\Modulos\Plt\Services\Subdominios;
use Illuminate\Console\Command;

/** Lo llama infrastructure/deploy/dominios.sh cuando el subdominio de una empresa nueva ya abre con su certificado. */
class PltDominioPublicado extends Command
{
    protected $signature = 'plt:dominio-publicado {hostname}';

    protected $description = 'Activa el subdominio de una empresa que estaba en preparación';

    public function handle(): int
    {
        $h = strtolower((string) $this->argument('hostname'));
        $this->line(Subdominios::publicado($h) ? "{$h} activo" : "{$h} no estaba en preparación");

        return self::SUCCESS;
    }
}
