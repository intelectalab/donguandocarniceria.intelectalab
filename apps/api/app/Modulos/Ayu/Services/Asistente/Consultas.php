<?php

namespace App\Modulos\Ayu\Services\Asistente;

use App\Models\User;

/**
 * Catálogo de consultas con datos que el ayudante puede responder, ya marcadas con el bloqueo de la persona (rol o
 * plan). Todas son de solo lectura y corren con su sesión: sus permisos, su alcance (marcas y locales) y su empresa.
 *
 * Primera tanda: todavía no hay consultas con datos; el ayudante responde con el manual. La segunda tanda las agrega
 * aquí (pedidos, cobranzas, stock…), sin cambiar el motor ni la pantalla.
 */
final class Consultas
{
    /** @return Consulta[] */
    public static function de(User $user): array
    {
        return [];
    }
}
