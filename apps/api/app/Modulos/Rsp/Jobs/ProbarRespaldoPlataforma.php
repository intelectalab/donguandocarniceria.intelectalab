<?php

namespace App\Modulos\Rsp\Jobs;

use App\Modulos\Rsp\Services\RespaldosPlataforma;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/** Prueba la restauración de un respaldo de la plataforma (RSP-03): huellas, contenido y, si hay base aparte, restaurar ahí. */
class ProbarRespaldoPlataforma implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public int $timeout = 3600;

    public function __construct(public string $respaldo) {}

    public function handle(): void
    {
        try {
            RespaldosPlataforma::verificar($this->respaldo);
        } catch (\Throwable $e) {
            // Ya quedó registrado en el respaldo y en la bitácora de la consola.
            report($e);
        }
    }
}
