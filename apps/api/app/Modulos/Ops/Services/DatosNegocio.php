<?php

namespace App\Modulos\Ops\Services;

use App\Modulos\Plt\Services\Ruc;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * «Datos del negocio»: los datos de GestionCarnica que salen en la página pública (pie, contacto, botón de WhatsApp,
 * Libro de Reclamaciones y documentos legales). Se guardan en una sola fila de platform_parameters, así comparten su
 * historial de solo inserción, pero se cambian en su propia pantalla y no en «Parámetros de plataforma».
 */
final class DatosNegocio
{
    public const CLAVE = 'negocio_datos';

    /** Todos los campos. «correo_reclamos» es interno: a dónde llega el aviso de una hoja nueva; nunca sale en la página. */
    public const CAMPOS = ['razon_social', 'ruc', 'direccion', 'telefono', 'whatsapp', 'horario', 'correo_soporte', 'correo_privacidad', 'correo_reclamos',
        'facebook', 'instagram', 'tiktok', 'youtube'];

    private const PRIVADOS = ['correo_reclamos'];

    /** Cada red solo acepta direcciones de su propio sitio. */
    public const REDES = ['facebook' => ['facebook.com', 'fb.com'], 'instagram' => ['instagram.com'], 'tiktok' => ['tiktok.com'], 'youtube' => ['youtube.com', 'youtu.be']];

    /** @return array<string, string|null> */
    public static function valores(): array
    {
        $v = (array) Consola::param(self::CLAVE, []);

        return array_combine(self::CAMPOS, array_map(fn ($c) => ($v[$c] ?? null) ?: null, self::CAMPOS));
    }

    public static function publicos(): array
    {
        return array_diff_key(self::valores(), array_flip(self::PRIVADOS));
    }

    /** A dónde llega el aviso de una hoja nueva del Libro de Reclamaciones. */
    public static function correoReclamos(): ?string
    {
        return self::valores()['correo_reclamos'] ?? (config('services.libro_reclamaciones.correo') ?: null);
    }

    public static function ver(): array
    {
        $fila = DB::table('platform_parameters')->where('key', self::CLAVE)->first();
        $ultimo = DB::table('platform_parameter_history')->where('key', self::CLAVE)->orderByDesc('changed_at')->first(['changed_by_name', 'changed_at']);

        return ['data' => self::valores(), 'cambiado_por' => $ultimo?->changed_by_name, 'cambiado_el' => $fila && $ultimo ? $ultimo->changed_at : null];
    }

    public static function guardar(array $d, array $quien): array
    {
        Consola::exigir($quien, 'params.manage');
        $nuevo = self::limpiar($d);

        DB::transaction(function () use ($nuevo, $quien) {
            $fila = DB::table('platform_parameters')->where('key', self::CLAVE)->lockForUpdate()->first();
            $antes = self::valores();
            $cambios = array_filter(self::CAMPOS, fn ($c) => $antes[$c] !== $nuevo[$c]);
            if (! $cambios) {
                RuleError::fail('RN-OPS-05', 'No cambiaste ningún dato.');
            }
            $solo = fn (array $v) => array_intersect_key($v, array_flip($cambios));
            DB::table('platform_parameters')->where('key', self::CLAVE)->update(['value' => json_encode($nuevo, JSON_UNESCAPED_UNICODE), 'updated_by' => $quien['id'], 'updated_at' => now()]);
            DB::table('platform_parameter_history')->insert(['key' => self::CLAVE, 'old_value' => $fila->value, 'new_value' => json_encode($nuevo, JSON_UNESCAPED_UNICODE),
                'reason' => 'Datos del negocio', 'changed_by' => $quien['id'], 'changed_by_name' => $quien['full_name'], 'changed_at' => now()]);
            Consola::bitacora('BUSINESS_DATA_CHANGED', $quien, ['entity' => 'platform_parameters', 'entity_id' => self::CLAVE,
                'detail' => ['antes' => $solo($antes), 'despues' => $solo($nuevo)]]);
        });

        return self::ver();
    }

    /** Reglas por campo: el RUC con su dígito verificador, el WhatsApp con código de país y cada red en su propio sitio. */
    private static function limpiar(array $d): array
    {
        $v = [];
        foreach (self::CAMPOS as $c) {
            $v[$c] = trim((string) preg_replace('/\s+/u', ' ', (string) ($d[$c] ?? ''))) ?: null;
        }
        $errores = [];
        if ($v['ruc'] && $problema = Ruc::problema($v['ruc'])) {
            $errores['ruc'] = [$problema];
        }
        if ($v['whatsapp']) {
            $n = preg_replace('/[\s()+-]/', '', $v['whatsapp']);
            $n = preg_match('/^9\d{8}$/', $n) ? "51{$n}" : $n;
            if (! preg_match('/^[1-9]\d{9,14}$/', $n) || (str_starts_with($n, '51') && ! preg_match('/^519\d{8}$/', $n))) {
                $errores['whatsapp'] = ['Escribe un celular de 9 dígitos que empiece en 9, o el número completo con su código de país.'];
            }
            $v['whatsapp'] = $n;
        }
        foreach (['correo_soporte', 'correo_privacidad', 'correo_reclamos'] as $c) {
            $v[$c] = $v[$c] ? mb_strtolower($v[$c]) : null;
        }
        foreach (self::REDES as $red => $sitios) {
            if (! $v[$red]) {
                continue;
            }
            $url = preg_match('~^[a-z][a-z0-9+.-]*:~i', $v[$red]) ? $v[$red] : "https://{$v[$red]}";
            $p = parse_url($url) ?: [];
            $host = preg_replace('/^(www|m|web)\./', '', mb_strtolower($p['host'] ?? ''));
            if (! filter_var($url, FILTER_VALIDATE_URL) || ($p['scheme'] ?? '') !== 'https' || isset($p['user']) || isset($p['port']) || ! in_array($host, $sitios, true) || strlen(trim($p['path'] ?? '', '/')) < 1) {
                $errores[$red] = ["Pega la dirección completa de tu página, como https://www.{$sitios[0]}/tunegocio."];
            }
            $v[$red] = $url;
        }
        if ($errores) {
            throw ValidationException::withMessages($errores);
        }

        return $v;
    }
}
