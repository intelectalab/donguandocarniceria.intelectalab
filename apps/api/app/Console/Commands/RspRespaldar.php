<?php

namespace App\Console\Commands;

use App\Modulos\Rsp\Services\RespaldosPlataforma;
use Illuminate\Console\Command;

/**
 * RSP-03 · Respaldo diario de la plataforma: la base completa (pg_dump) y los archivos subidos, en el servidor, con
 * huellas; se conservan los últimos rsp_platform_backup_keep. Programado en routes/console.php (madrugada de Lima).
 */
class RspRespaldar extends Command
{
    protected $signature = 'rsp:respaldar';

    protected $description = 'Respaldo diario de la plataforma (base de datos y archivos subidos)';

    public function handle(): int
    {
        RespaldosPlataforma::trabados();
        try {
            $r = RespaldosPlataforma::diario();
            $this->info("Respaldo {$r['number']}: {$r['status']}");

            return $r['status'] === 'OK' ? self::SUCCESS : self::FAILURE;
        } catch (\Throwable $e) {
            $this->error('El respaldo falló: '.$e->getMessage());

            return self::FAILURE;
        }
    }
}
