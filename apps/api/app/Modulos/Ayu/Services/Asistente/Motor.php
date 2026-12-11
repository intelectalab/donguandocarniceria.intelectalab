<?php

namespace App\Modulos\Ayu\Services\Asistente;

/**
 * Quien entiende la pregunta del ayudante. Recibe el texto y las consultas posibles (solo su descripción, sin datos de
 * la empresa) y devuelve cuál corresponde y con qué código o nombre, o null si no entendió.
 *
 * No consulta la base ni ejecuta nada: la consulta elegida la corre el sistema con la sesión de la persona. Así una
 * pieza nueva (por ejemplo una IA, ver config/asistente.php) nunca ve más de lo que esa persona ve.
 */
interface Motor
{
    /**
     * @param  Consulta[]  $consultas  Todas, con o sin permiso (la elección se valida después).
     * @param  array<string, string>  $sinonimos  Palabras propias de la empresa: término => significado.
     * @return array{consulta: string, codigo: ?string, nombre: ?string, puntaje: int}|null
     */
    public function interpretar(string $pregunta, array $consultas, array $sinonimos = []): ?array;
}
