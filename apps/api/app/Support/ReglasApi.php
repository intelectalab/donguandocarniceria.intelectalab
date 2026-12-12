<?php

namespace App\Support;

use Illuminate\Support\Facades\Route;

/**
 * Lo que exige cada acción de la API de las empresas (POST, PUT, PATCH y DELETE de /api/v1): el módulo con su letra
 * (modulo:CAL,C) y los permisos especiales (permiso:cal.inspection.record, basta uno). La web lo lee de
 * apps/web/src/lib/reglas-api.json para no mostrar un botón que la API va a rechazar: la regla es una sola.
 * Se regenera con «php artisan permisos:mapa»; ReglasApiTest avisa si quedó desactualizado.
 */
final class ReglasApi
{
    public const ARCHIVO = '/../web/src/lib/reglas-api.json';

    /** @return array<string, array{0: ?string, 1: ?string, 2: list<string>}> «POST /v1/cal/inspecciones» => [módulo, letra, permisos] */
    public static function mapa(): array
    {
        $out = [];
        foreach (Route::getRoutes() as $r) {
            $uri = $r->uri();
            if (! str_starts_with($uri, 'api/v1/') || str_starts_with($uri, 'api/v1/consola')) {
                continue;
            }
            $modulo = null;
            $letra = null;
            $permisos = [];
            foreach ($r->gatherMiddleware() as $m) {
                if (! is_string($m)) {
                    continue;
                }
                if (str_starts_with($m, 'modulo:')) {
                    $p = explode(',', substr($m, 7));
                    $modulo = $p[0];
                    $letra = $p[1] ?? 'L';
                } elseif (str_starts_with($m, 'permiso:')) {
                    $permisos = explode('|', substr($m, 8));
                }
            }
            if ($modulo === null && ! $permisos) {
                continue;
            }
            foreach ($r->methods() as $metodo) {
                if (in_array($metodo, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
                    $out[$metodo.' '.substr($uri, 3)] = [$modulo, $letra, $permisos];
                }
            }
        }
        ksort($out);

        return $out;
    }

    public static function json(): string
    {
        // Una acción por línea: liviano para la web y fácil de revisar en un diff.
        $lineas = [];
        foreach (self::mapa() as $k => $v) {
            $lineas[] = json_encode($k, JSON_UNESCAPED_SLASHES).':'.json_encode($v, JSON_UNESCAPED_SLASHES);
        }

        return "{\n".implode(",\n", $lineas)."\n}\n";
    }
}
