<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;

/**
 * Dónde viven los archivos adjuntos: el disco privado del servidor («local://…») o un bucket privado compatible con S3
 * («s3://…»). Los nuevos van a S3 cuando ADJUNTOS_ALMACEN=s3 y las variables AWS_* están completas; los que ya
 * estaban en el disco se siguen leyendo de ahí.
 */
final class Almacen
{
    private const DISCO = 'local';

    /** Segundos que vale el enlace directo al bucket (después de pasar por el enlace firmado del sistema). */
    private const SEGUNDOS_S3 = 60;

    public static function usaS3(): bool
    {
        return config('filesystems.adjuntos') === 's3' && S3::desdeConfig() !== null;
    }

    /** Guarda el archivo y devuelve su clave de almacenamiento. */
    public static function guardar(string $ruta, string $rutaLocal, string $tipo): string
    {
        self::rutaValida($ruta);
        if (self::usaS3()) {
            S3::desdeConfig()->subir($ruta, $rutaLocal, $tipo);

            return 's3://'.$ruta;
        }
        if (! Storage::disk(self::DISCO)->putFileAs(dirname($ruta), new \Illuminate\Http\File($rutaLocal), basename($ruta))) {
            throw new \RuntimeException('No se pudo guardar el archivo en el disco del servidor.');
        }

        return 'local://'.$ruta;
    }

    /** ¿La clave es de un archivo guardado de verdad (no de los datos de demostración)? */
    public static function guardado(?string $clave): bool
    {
        return str_starts_with((string) $clave, 'local://') || str_starts_with((string) $clave, 's3://');
    }

    public static function existe(?string $clave): bool
    {
        [$donde, $ruta] = self::partes($clave);

        return match ($donde) {
            'local' => Storage::disk(self::DISCO)->exists($ruta),
            's3' => ($s3 = S3::desdeConfig()) !== null && $s3->existe($ruta),
            default => false,
        };
    }

    /** La descarga: del disco la manda el servidor; de S3, un enlace de un minuto directo al bucket privado. */
    public static function descargar(?string $clave, string $nombre, ?string $tipo)
    {
        [$donde, $ruta] = self::partes($clave);
        $tipo = $tipo ?: 'application/octet-stream';
        if ($donde === 'local' && Storage::disk(self::DISCO)->exists($ruta)) {
            return Storage::disk(self::DISCO)->download($ruta, $nombre, ['Content-Type' => $tipo, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store']);
        }
        if ($donde === 's3' && ($s3 = S3::desdeConfig())) {
            return redirect()->away($s3->url($ruta, self::SEGUNDOS_S3, $nombre, $tipo))->header('Cache-Control', 'private, no-store')->header('Referrer-Policy', 'no-referrer');
        }
        abort(404);
    }

    /** Para mostrar en la página o en un correo (imágenes): sin «descargar como», con su tipo y caché pública de un día. */
    public static function mostrar(?string $clave, string $tipo)
    {
        [$donde, $ruta] = self::partes($clave);
        $cab = ['Content-Type' => $tipo, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=86400',
            'Content-Security-Policy' => "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy' => 'cross-origin'];
        if ($donde === 'local' && Storage::disk(self::DISCO)->exists($ruta)) {
            return Storage::disk(self::DISCO)->response($ruta, null, $cab);
        }
        if ($donde === 's3' && ($s3 = S3::desdeConfig())) {
            return redirect()->away($s3->url($ruta, 3600, null, $tipo))->header('Cache-Control', 'public, max-age=1800')->header('Referrer-Policy', 'no-referrer');
        }
        abort(404);
    }

    public static function borrar(?string $clave): void
    {
        [$donde, $ruta] = self::partes($clave);
        if ($donde === 'local') {
            Storage::disk(self::DISCO)->delete($ruta);
        } elseif ($donde === 's3' && ($s3 = S3::desdeConfig())) {
            $s3->borrar($ruta);
        }
    }

    /** [local|s3|null, ruta]. Una clave sin prefijo es del disco (así se guardaban antes). */
    private static function partes(?string $clave): array
    {
        $clave = (string) $clave;
        foreach (['local://' => 'local', 's3://' => 's3'] as $prefijo => $donde) {
            if (str_starts_with($clave, $prefijo)) {
                $ruta = substr($clave, strlen($prefijo));

                return self::seguro($ruta) ? [$donde, $ruta] : [null, ''];
            }
        }

        return [null, ''];
    }

    private static function seguro(string $ruta): bool
    {
        return $ruta !== '' && ! str_contains($ruta, '..') && ! str_starts_with($ruta, '/') && ! str_contains($ruta, "\0");
    }

    private static function rutaValida(string $ruta): void
    {
        if (! self::seguro($ruta)) {
            throw new \InvalidArgumentException('Ruta de archivo no válida.');
        }
    }
}
