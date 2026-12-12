<?php

namespace App\Console\Commands;

use App\Support\ReglasApi;
use Illuminate\Console\Command;

/** Escribe apps/web/src/lib/reglas-api.json: lo que exige cada acción de la API, para que la web oculte lo que el rol no puede usar. */
class PermisosMapa extends Command
{
    protected $signature = 'permisos:mapa';

    protected $description = 'Genera el mapa de reglas de la API que usa la web para ocultar botones';

    public function handle(): int
    {
        file_put_contents(base_path().ReglasApi::ARCHIVO, ReglasApi::json());
        $this->info(count(ReglasApi::mapa()).' acciones en apps/web/src/lib/reglas-api.json');

        return self::SUCCESS;
    }
}
