<?php

namespace App\Modulos\Ayu\Services\Asistente;

use Throwable;

/**
 * Responde una pregunta del ayudante: el motor elige la consulta, aquí se comprueba que la persona pueda usarla y se
 * ejecuta. Tipos de respuesta:
 * - respuesta: la tarjeta con los datos; sin_permiso: la consulta existe, pero no está en su rol o en el plan;
 * - manual: no es una consulta de datos (o no se entendió): la web la busca en el manual de la persona;
 * - saludo y capacidades.
 */
final class Asistente
{
    private const SALUDO = '/^(hola|holi|hey|buenas|buenos dias|buenas tardes|buenas noches|saludos|que tal|gracias|muchas gracias|ok|listo)( [a-z]+)?$/';

    /** «¿Cómo registro…?», «¿Dónde veo…?», «explícame…», «el video de…»: los responde el manual, no los datos («¿cómo va…?» sí son datos). */
    private const COMO_HAGO = '/^(como|donde|que pasos|pasos para|puedo|que hago|para que sirve|que significa|que es|explica|explicame|ensename|.*\b(video|videos|tutorial))\b(?! (va|van|vamos|esta|estan|anda|andan)\b)/';

    private const CAPACIDADES = '/\b(ayuda|ayudame|que puedes hacer|que sabes hacer|que haces|como funcionas|que te puedo preguntar|opciones)\b/';

    /** El motor configurado (config/asistente.php); si no existe o no cumple Motor, las reglas. */
    public static function motor(): Motor
    {
        $motor = (string) config('asistente.motor', 'reglas');

        return $motor !== 'reglas' && class_exists($motor) && is_subclass_of($motor, Motor::class) ? app($motor) : new MotorDeReglas;
    }

    /**
     * @param  Consulta[]  $consultas
     * @param  array<string, string>  $sinonimos
     * @return array{tipo: string, consulta: ?string, tarjeta?: array, bloqueo?: string, sugerencias?: string[], como_hago?: bool}
     */
    public static function responder(string $pregunta, array $consultas, array $sinonimos = []): array
    {
        $texto = MotorDeReglas::normalizar($pregunta);
        if ($texto === '' || preg_match(self::SALUDO, $texto)) {
            return ['tipo' => 'saludo', 'consulta' => null, 'sugerencias' => self::sugerencias($consultas)];
        }
        if (preg_match(self::CAPACIDADES, $texto)) {
            return ['tipo' => 'capacidades', 'consulta' => null, 'tarjeta' => self::capacidades($consultas)];
        }
        if (preg_match(self::COMO_HAGO, $texto) && ! MotorDeReglas::codigo($pregunta)) {
            return ['tipo' => 'manual', 'consulta' => null, 'como_hago' => true, 'sugerencias' => self::sugerencias($consultas)];
        }

        $elegida = null;
        if ($consultas) {
            try {
                $r = self::motor()->interpretar($pregunta, $consultas, $sinonimos);
            } catch (Throwable $e) {
                report($e);
                $r = null;
            }
            $elegida = $r ? collect($consultas)->firstWhere('clave', $r['consulta']) : null;
        }
        if (! $elegida) {
            return ['tipo' => 'manual', 'consulta' => null, 'sugerencias' => self::sugerencias($consultas)];
        }
        if (! $elegida->permitida()) {
            return ['tipo' => 'sin_permiso', 'consulta' => $elegida->clave, 'bloqueo' => $elegida->bloqueo, 'tarjeta' => self::tarjeta($elegida->titulo,
                $elegida->bloqueo === 'plan' ? 'Ese módulo no está activo en tu empresa.' : 'Eso no está en tu rol. Si lo necesitas, pídeselo a quien administra los usuarios de tu empresa.')];
        }

        return ['tipo' => 'respuesta', 'consulta' => $elegida->clave, 'tarjeta' => ($elegida->responder)(['codigo' => $r['codigo'], 'nombre' => $r['nombre']])];
    }

    /** Preguntas de ejemplo de las consultas que la persona puede usar, en el orden del catálogo. */
    public static function sugerencias(array $consultas, int $limite = 4): array
    {
        return collect($consultas)->filter(fn (Consulta $c) => $c->permitida() && ! $c->prefijo)
            ->flatMap(fn (Consulta $c) => $c->ejemplos)->take($limite)->values()->all();
    }

    /** Tarjeta de respuesta: título, texto, filas (con enlace opcional) y un enlace al módulo. */
    public static function tarjeta(string $titulo, ?string $texto = null, array $filas = [], ?string $enlace = null, ?string $enlaceTexto = null): array
    {
        return ['titulo' => $titulo, 'texto' => $texto, 'filas' => $filas, 'enlace' => $enlace, 'enlace_texto' => $enlaceTexto];
    }

    /** Una fila: lo principal, un detalle, una cifra con su tono (info, ok, alerta, peligro) y su enlace. */
    public static function fila(string $texto, ?string $detalle = null, ?string $valor = null, ?string $tono = null, ?string $enlace = null): array
    {
        return ['texto' => $texto, 'detalle' => $detalle, 'valor' => $valor, 'tono' => $tono, 'enlace' => $enlace];
    }

    private static function capacidades(array $consultas): array
    {
        $mias = collect($consultas)->filter(fn (Consulta $c) => $c->permitida());

        return self::tarjeta('Lo que puedo responderte',
            'Pregúntame con tus palabras cómo hacer algo en el sistema: busco la respuesta en el manual de las pantallas que usas.'
            .($mias->isNotEmpty() ? ' También puedo consultar estos datos:' : ''),
            $mias->map(fn (Consulta $c) => self::fila($c->titulo, 'Ej.: '.($c->ejemplos[0] ?? '')))->values()->all());
    }
}
