<?php

namespace App\Support;

/**
 * Proveedores de prueba (FAKE): el OSE simulado de Facturación, la pasarela simulada de Suscripciones y la prueba de
 * credenciales del alta. Responden «aceptado» o «pagado» sin llamar a nadie, así que en un servidor de producción no
 * corren salvo que se encienda AYCHA_PROVEEDORES_DE_PRUEBA (por ejemplo, en un servidor de demostración). Mientras el
 * OSE y la pasarela reales están en trámite, en producción los comprobantes quedan pendientes en la cola y no se
 * registran tarjetas de prueba (GC-10 #77, #97, #138).
 */
final class Simulado
{
    public static function permitido(): bool
    {
        return (bool) config('aycha.proveedores_de_prueba');
    }

    /** Corta la acción con un mensaje claro si el proveedor de prueba no está permitido en este servidor. */
    public static function exigir(string $regla, string $que): void
    {
        if (! self::permitido()) {
            RuleError::fail($regla, "{$que} todavía no está conectado con el proveedor real; en este servidor no se usan respuestas de prueba.");
        }
    }
}
