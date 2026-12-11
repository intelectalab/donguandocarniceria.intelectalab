<?php

/*
| Ayudante (botón redondo abajo a la derecha, Alt+K): responde preguntas con el manual de la persona y, más adelante,
| con consultas de solo lectura. Ver docs/cambios/2026-12-11_ayudante.md.
*/
return [
    /*
    | Quién entiende las preguntas.
    |  reglas: palabras clave, sin costo y sin mandar nada fuera del sistema (lo normal).
    |  Otra clase: el nombre completo de una clase que cumpla App\Modulos\Ayu\Services\Asistente\Motor, por ejemplo
    |  un motor con IA. Solo elige cuál consulta corresponde: nunca toca la base; la consulta la corre el sistema con
    |  la sesión, los permisos y el alcance de la persona. Si la clase no existe o falla, se usan las reglas.
    */
    'motor' => env('ASISTENTE_MOTOR', 'reglas'),

    /*
    | Para cuando se conecte una IA (hoy no se usa: el motor de reglas no lee nada de esto). Quedan aquí para que el
    | motor nuevo los tome sin cambiar el resto:
    |  proveedor y modelo: con quién y con cuál se habla.
    |  clave: se pone solo en el .env del servidor (ASISTENTE_IA_CLAVE), nunca en el repositorio.
    |  limite_diario: preguntas por empresa y por día que pueden ir a la IA; al pasarlo, contestan las reglas.
    |  espera: segundos máximos de espera; si tarda más, contestan las reglas.
    |  enviar_datos: false = a la IA solo va la pregunta (sin números) y la lista de consultas; nunca cifras ni
    |  nombres de clientes. Cambiarlo a true exige avisar a las empresas (Ley 29733) y decidirlo con gerencia.
    */
    'ia' => [
        'proveedor' => env('ASISTENTE_IA_PROVEEDOR'),
        'modelo' => env('ASISTENTE_IA_MODELO'),
        'clave' => env('ASISTENTE_IA_CLAVE'),
        'limite_diario' => (int) env('ASISTENTE_IA_LIMITE_DIARIO', 200),
        'espera' => (int) env('ASISTENTE_IA_ESPERA', 8),
        'enviar_datos' => false,
    ],

    /* Días que se guardan las preguntas (las no entendidas llevan el texto, sin números). */
    'dias_registro' => 90,
];
