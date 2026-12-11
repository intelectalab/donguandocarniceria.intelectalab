<?php

namespace Tests\Feature;

use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/**
 * Cada límite por minuto lleva su propio prefijo: sin él, Laravel arma la misma clave (usuario o IP) para todas las rutas
 * y una ruta de 10 por minuto falla con 429 después de navegar un poco por otras.
 */
class LimitesPorRutaTest extends TestCase
{
    public function test_navegar_por_un_modulo_no_gasta_el_limite_de_otra_ruta(): void
    {
        $token = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $this->withMiddleware(ThrottleRequests::class);

        // 12 consultas a Auditoría (60 por minuto, su propia cuenta).
        for ($i = 0; $i < 12; $i++) {
            $this->desde(self::DG, $token)->getJson('/api/v1/aud/cambios')->assertOk();
        }

        // Preparar el segundo factor admite 10 por minuto: las consultas de antes no cuentan aquí.
        $clave = fn () => $this->desde(self::DG, $token)->postJson('/api/v1/seg/mi-cuenta/segundo-factor/preparar');
        $clave()->assertOk();

        // Y su propio límite sigue valiendo: al pasar las 10, responde 429.
        for ($i = 0; $i < 9; $i++) {
            $this->assertNotSame(429, $clave()->status());
        }
        $clave()->assertStatus(429);
    }

    public function test_ninguna_ruta_tiene_un_limite_por_minuto_sin_prefijo(): void
    {
        $sinPrefijo = [];
        foreach (Route::getRoutes() as $ruta) {
            foreach ($ruta->gatherMiddleware() as $m) {
                if (! is_string($m) || ! str_starts_with($m, 'throttle:')) {
                    continue;
                }
                $partes = explode(',', substr($m, 9));
                // Límite del grupo de la consola (120 por minuto para todo lo de la consola): es compartido a propósito.
                $deGrupo = $m === 'throttle:120,1' && str_starts_with($ruta->uri(), 'api/v1/consola/');
                if (count($partes) === 2 && ! $deGrupo) {
                    $sinPrefijo[] = implode('|', $ruta->methods()).' '.$ruta->uri().' '.$m;
                }
            }
        }
        $this->assertSame([], $sinPrefijo);
    }
}
