<?php

namespace App\Modulos\Rsp\Jobs;

use App\Modulos\Rsp\Services\RespaldosPlataforma;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/** Hace un respaldo de la plataforma pedido desde la consola (RSP-03). Un intento: si falla, queda «Falló» y se pide otro. */
class GenerarRespaldoPlataforma implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public int $timeout = 3600;

    public function __construct(public string $respaldo) {}

    public function handle(): void
    {
        try {
            RespaldosPlataforma::generar($this->respaldo);
        } catch (\Throwable $e) {
            // Ya quedó registrado en el respaldo y en la bitácora de la consola.
            report($e);
        }
    }
}
