<?php

namespace App\Console\Commands;

use App\Support\Traspaso\DumpMysql;
use App\Support\Traspaso\Rmd;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Pasa a una empresa de GestionCarnica los datos del sistema de RMD, desde su respaldo MySQL.
 *   php artisan traspaso:rmd ruta/al/respaldo.sql --empresa=<id> --base=aycha_test --vaciar
 * --base debe ser el nombre de la base a la que se está conectado: así nunca se escribe en otra por error.
 * --vaciar borra antes los datos de demostración de esa empresa (se conserva su configuración).
 */
class TraspasoRmd extends Command
{
    protected $signature = 'traspaso:rmd {archivo : Respaldo MySQL de RMD (.sql)} {--empresa= : Id de la empresa (tenant)}
        {--base= : Nombre de la base de destino, para confirmar} {--vaciar : Borrar antes los datos de demostración}
        {--ventana : Con --vaciar en producción: confirma que es una ventana de mantenimiento (bloquea las tablas de todas las empresas mientras dura)}
        {--solo=catalogo,clientes,usuarios,pedidos,caja,recetas,limpieza : Partes a pasar, separadas por coma (también «archivos» y «locales»)}
        {--archivos= : Carpeta con los archivos bajados de RMD (vouchers/ y productos/); agrega la parte «archivos»}';

    protected $description = 'Traspasa los datos del sistema de RMD (respaldo MySQL) a una empresa';

    public function handle(): int
    {
        $base = DB::connection('pgsql_owner')->getDatabaseName();
        if (! $this->option('base') || $this->option('base') !== $base || DB::connection()->getDatabaseName() !== $base) {
            $this->error("Conectado a la base «{$base}». Repite con --base={$base} si es la correcta.");

            return self::FAILURE;
        }
        $empresa = DB::connection('pgsql_owner')->table('tenants')->where('id', (string) $this->option('empresa'))->first(['id', 'name']);
        if (! $empresa) {
            $this->error('No existe la empresa indicada en --empresa.');

            return self::FAILURE;
        }
        // GC-10 #152: vaciar apaga disparadores (ALTER TABLE) y bloquea esas tablas para todas las empresas hasta terminar.
        $otras = DB::connection('pgsql_owner')->table('tenants')->where('id', '<>', $empresa->id)->where('status', 'ACTIVE')->count();
        if ($this->option('vaciar') && $otras > 0) {
            if (app()->environment('production') && ! $this->option('ventana')) {
                $this->error("Hay {$otras} empresa(s) activas más en esta base: --vaciar bloquea sus tablas mientras dura. Hazlo en una ventana de mantenimiento y repite con --ventana.");

                return self::FAILURE;
            }
            $this->warn("Mientras dure el vaciado, las otras {$otras} empresa(s) no podrán usar esas tablas.");
        }
        $partes = array_values(array_intersect(array_map('trim', explode(',', (string) $this->option('solo'))), ['catalogo', 'clientes', 'usuarios', 'pedidos', 'caja', 'recetas', 'archivos', 'limpieza']));
        if ($this->option('archivos') && ! in_array('archivos', $partes, true)) {
            $partes[] = 'archivos';
        }

        $this->info("Base: {$base} · Empresa: {$empresa->name}".($this->option('vaciar') ? ' · se borran antes sus datos de demostración' : ''));
        $inicio = microtime(true);
        $traspaso = new Rmd(new DumpMysql($this->argument('archivo')), $empresa->id);
        $traspaso->carpetaArchivos = $this->option('archivos') ?: null;
        try {
            $traspaso->ejecutar($partes, (bool) $this->option('vaciar'));
        } catch (\Throwable $e) {
            $this->error('No se hizo ningún cambio: '.$e->getMessage());

            return self::FAILURE;
        }
        $borrado = array_filter($traspaso->conteo, fn ($k) => str_starts_with($k, 'borrado '), ARRAY_FILTER_USE_KEY);
        if ($borrado) {
            $this->line('Borrado de la demostración: '.array_sum($borrado).' filas en '.count($borrado).' tablas.');
        }
        $this->table(['Qué', 'Cantidad'], collect($traspaso->conteo)->reject(fn ($v, $k) => str_starts_with($k, 'borrado '))
            ->map(fn ($v, $k) => [$k, number_format($v, 0, ',', '.')])->values()->all());
        $this->info('Listo en '.round(microtime(true) - $inicio, 1).' s.');

        return self::SUCCESS;
    }
}
