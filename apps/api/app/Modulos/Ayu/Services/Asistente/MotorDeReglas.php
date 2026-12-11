<?php

namespace App\Modulos\Ayu\Services\Asistente;

/**
 * El ayudante sin IA: reconoce la pregunta por palabras clave, códigos y los sinónimos de la empresa. Cada consulta
 * suma puntos por sus palabras: una frase completa 4, una palabra completa 3, una palabra parecida (sin la última
 * letra: «vencid» en «vencidas») 1. Gana la que más suma, con un mínimo de 3 (al menos una palabra completa).
 */
final class MotorDeReglas implements Motor
{
    private const MINIMO = 3;

    /** Palabras que no ayudan a reconocer la consulta ni forman parte de un nombre. */
    private const VACIAS = [
        'a', 'al', 'algo', 'cual', 'cuales', 'cuanto', 'cuanta', 'cuantos', 'cuantas', 'como', 'con', 'de', 'del', 'dame', 'dime', 'el', 'en',
        'es', 'esta', 'este', 'estan', 'hay', 'la', 'las', 'lo', 'los', 'me', 'mi', 'mis', 'muestrame', 'muestra', 'nos', 'para', 'por',
        'que', 'quiero', 'saber', 'se', 'su', 'sus', 'tengo', 'tiene', 'tienen', 'un', 'una', 'unos', 'va', 'van', 'ver', 'y', 'cliente',
        'clientes', 'empresa', 'proveedor', 'proveedores', 'datos', 'debe', 'deben', 'busca', 'buscar', 'favor', 'porfa',
    ];

    public function interpretar(string $pregunta, array $consultas, array $sinonimos = []): ?array
    {
        $codigo = self::codigo($pregunta);
        $texto = self::conSinonimos(self::normalizar($pregunta), $sinonimos);

        // Un código conocido decide la consulta.
        if ($codigo) {
            foreach ($consultas as $c) {
                if ($c->prefijo && str_starts_with($codigo, $c->prefijo.'-')) {
                    return ['consulta' => $c->clave, 'codigo' => $codigo, 'nombre' => null, 'puntaje' => 10];
                }
            }
        }

        [$mejor, $puntaje, $usadas] = [null, 0, []];
        foreach ($consultas as $c) {
            [$p, $palabras] = self::puntaje($texto, $c->claves);
            if ($p > $puntaje) {
                [$mejor, $puntaje, $usadas] = [$c, $p, $palabras];
            }
        }
        if (! $mejor || $puntaje < self::MINIMO) {
            return null;
        }

        return [
            'consulta' => $mejor->clave,
            'codigo' => $mejor->necesita === 'codigo' ? $codigo : null,
            'nombre' => $mejor->necesita === 'nombre' ? self::resto($texto, $usadas) : null,
            'puntaje' => $puntaje,
        ];
    }

    /** Minúsculas, sin tildes ni signos. */
    public static function normalizar(string $texto): string
    {
        $texto = mb_strtolower($texto);
        $texto = strtr($texto, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n']);
        $texto = preg_replace('/[^a-z0-9\- ]+/', ' ', $texto) ?? '';

        return trim(preg_replace('/\s+/', ' ', $texto) ?? '');
    }

    /** El primer código de documento de la pregunta, en mayúsculas («ped-000123» → «PED-000123»). */
    public static function codigo(string $texto): ?string
    {
        return preg_match('/\b([A-Za-z]{1,4})-(\d+(?:-\d+)*)\b/', $texto, $m) ? strtoupper($m[1]).'-'.$m[2] : null;
    }

    /** Cambia los términos propios de la empresa por lo que significan (palabra completa). */
    private static function conSinonimos(string $texto, array $sinonimos): string
    {
        foreach ($sinonimos as $termino => $significa) {
            $termino = self::normalizar((string) $termino);
            if ($termino !== '') {
                $texto = preg_replace('/(?<![a-z0-9])'.preg_quote($termino, '/').'(?![a-z0-9])/', self::normalizar((string) $significa), $texto) ?? $texto;
            }
        }

        return $texto;
    }

    /** @return array{0: int, 1: string[]} Puntaje y palabras de la pregunta que reconoció. */
    private static function puntaje(string $texto, array $claves): array
    {
        $rodeado = " {$texto} ";
        $palabras = explode(' ', $texto);
        [$puntaje, $usadas] = [0, []];
        foreach ($claves as $clave) {
            $debil = str_starts_with($clave, '~');
            $clave = self::normalizar($debil ? substr($clave, 1) : $clave);
            if ($clave === '') {
                continue;
            }
            if (str_contains($rodeado, " {$clave} ")) {
                $puntaje += $debil ? 1 : (str_contains($clave, ' ') ? 4 : 3);
                $usadas[] = $clave;

                continue;
            }
            if ($debil || str_contains($clave, ' ') || strlen($clave) < 5) {
                continue;
            }
            $raiz = substr($clave, 0, -1);
            foreach ($palabras as $palabra) {
                if (str_starts_with($palabra, $raiz)) {
                    $puntaje += 1;
                    $usadas[] = $palabra;
                    break;
                }
            }
        }

        return [$puntaje, $usadas];
    }

    /**
     * El nombre buscado: la pregunta sin las frases reconocidas y sin palabras comunes al principio ni al final
     * («Carnes Los Andes» conserva su «Los»; «de Carnes Prueba» pierde el «de»).
     */
    private static function resto(string $texto, array $usadas): ?string
    {
        $rodeado = " {$texto} ";
        usort($usadas, fn (string $a, string $b) => strlen($b) <=> strlen($a));
        foreach ($usadas as $frase) {
            $rodeado = str_replace(" {$frase} ", ' | ', $rodeado);
        }
        $partes = array_values(array_filter(array_map('trim', explode('|', $rodeado)), fn (string $p) => $p !== ''));
        $vacias = array_flip(self::VACIAS);
        foreach (array_reverse($partes) as $parte) {
            $ps = explode(' ', $parte);
            while ($ps && isset($vacias[$ps[0]])) {
                array_shift($ps);
            }
            while ($ps && isset($vacias[end($ps)])) {
                array_pop($ps);
            }
            $nombre = trim(implode(' ', $ps));
            if (mb_strlen($nombre) >= 2) {
                return $nombre;
            }
        }

        return null;
    }
}
