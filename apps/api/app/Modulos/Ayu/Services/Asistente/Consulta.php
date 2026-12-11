<?php

namespace App\Modulos\Ayu\Services\Asistente;

use Closure;

/**
 * Una consulta de solo lectura que el ayudante sabe responder.
 *
 * - claves: palabras o frases que la reconocen; con «~» delante cuentan poco (palabras comunes).
 * - prefijo: si la pregunta trae un código con ese prefijo, es esta consulta.
 * - necesita: «codigo» o «nombre» cuando la respuesta necesita un código o el nombre de un cliente.
 * - bloqueo: null si la persona puede usarla; «rol» sin el permiso; «plan» sin el módulo encendido.
 * - responder: recibe ['codigo' => ?, 'nombre' => ?] y devuelve la tarjeta (Asistente::tarjeta).
 */
final class Consulta
{
    /**
     * @param  string[]  $claves
     * @param  string[]  $ejemplos
     */
    public function __construct(
        public readonly string $clave,
        public readonly string $titulo,
        public readonly array $claves,
        public readonly array $ejemplos,
        public readonly ?string $bloqueo,
        public readonly Closure $responder,
        public readonly ?string $prefijo = null,
        public readonly ?string $necesita = null,
    ) {}

    public function permitida(): bool
    {
        return $this->bloqueo === null;
    }
}
