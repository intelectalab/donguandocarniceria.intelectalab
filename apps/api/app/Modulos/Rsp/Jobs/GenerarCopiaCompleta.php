<?php

namespace App\Modulos\Rsp\Jobs;

use App\Modulos\Rsp\Services\CopiaCompleta;
use App\Support\TenantContext;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/**
 * Arma la copia completa de una empresa en la cola (puede tardar). Pone la empresa antes de leer: el RLS solo deja ver
 * sus filas. Un solo intento: si falla, la copia queda «No se pudo preparar» y se pide otra.
 */
class GenerarCopiaCompleta implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public int $timeout = 3600;

    public function __construct(public string $empresa, public string $exportacion) {}

    public function handle(): void
    {
        // En la cola se pone la empresa y se quita al terminar; si ya es la misma (cola síncrona), no se toca.
        $propia = TenantContext::id() !== $this->empresa;
        if ($propia) {
            TenantContext::set(TenantContext::find($this->empresa) ?? throw new \RuntimeException('La empresa ya no existe.'));
        }
        try {
            CopiaCompleta::generar($this->exportacion);
        } catch (\Throwable $e) {
            CopiaCompleta::fallo($this->exportacion, $e->getMessage());
            report($e);
        } finally {
            if ($propia) {
                TenantContext::set(null);
            }
        }
    }
}
