<?php

namespace App\Modulos\Ayu\Services;

use App\Modulos\Ops\Services\Consola;
use App\Support\RuleError;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

/**
 * AYU-04 · Contenido del manual editado en la consola. El texto del sistema vive en el repositorio (web); lo que se guarda
 * aquí manda sobre él para esa pantalla, ese módulo o las preguntas generales. Solo texto plano: la web y el PDF lo
 * muestran como texto, nunca como HTML.
 */
class Manual
{
    private const CACHE = 'ayu:ediciones';

    /** Clave → tipo: PED-02 / B2B-01 (pantalla), MOD-PED (módulo), GENERAL (preguntas del sistema). */
    public static function tipoDe(string $clave): ?string
    {
        return match (true) {
            (bool) preg_match('/^[A-Z0-9]{3}-\d{2}$/', $clave) => 'SCREEN',
            (bool) preg_match('/^MOD-[A-Z0-9]{3}$/', $clave) => 'MODULE',
            $clave === 'GENERAL' => 'GENERAL',
            default => null,
        };
    }

    /** Lo editado, para armar el manual en la web de cada empresa (lo mismo para todas). */
    public static function ediciones(): array
    {
        return Cache::rememberForever(self::CACHE, fn () => DB::table('help_contents')->orderBy('key')->get(['key', 'content'])
            ->mapWithKeys(fn ($r) => [$r->key => json_decode($r->content, true)])->all());
    }

    /** Consola: qué está editado, por quién y cuándo (el catálogo de pantallas lo pone la web). */
    public static function lista(): array
    {
        return DB::table('help_contents')->orderBy('key')
            ->get(['key', 'kind', 'version', 'base_hash', 'updated_by_name', 'reason', 'updated_at'])
            ->map(fn ($r) => ['clave' => $r->key, 'tipo' => $r->kind, 'version' => $r->version, 'base_hash' => $r->base_hash,
                'por' => $r->updated_by_name, 'motivo' => $r->reason, 'actualizado' => self::iso($r->updated_at)])->all();
    }

    public static function ver(string $clave): array
    {
        self::tipoDe($clave) ?? abort(404);
        $r = DB::table('help_contents')->where('key', $clave)->first();
        $historial = DB::table('help_content_versions')->where('key', $clave)->orderByDesc('created_at')->limit(30)
            ->get(['id', 'version', 'action', 'content', 'reason', 'created_by_name', 'created_at'])
            ->map(fn ($v) => ['id' => $v->id, 'version' => $v->version, 'accion' => $v->action, 'contenido' => $v->content ? json_decode($v->content, true) : null,
                'motivo' => $v->reason, 'por' => $v->created_by_name, 'fecha' => self::iso($v->created_at)])->all();

        return [
            'clave' => $clave,
            'editada' => (bool) $r,
            'contenido' => $r ? json_decode($r->content, true) : null,
            'base_hash' => $r?->base_hash,
            'version' => $r?->version,
            'por' => $r?->updated_by_name,
            'actualizado' => $r ? self::iso($r->updated_at) : null,
            'historial' => $historial,
        ];
    }

    /** Guarda el texto de una pantalla, un módulo o las preguntas generales; queda en el historial y en la bitácora. */
    public static function guardar(array $quien, string $clave, mixed $contenido, ?string $baseHash, string $motivo): array
    {
        Consola::exigir($quien, 'help.manage');
        $tipo = self::tipoDe($clave) ?? RuleError::fail('RN-AYU-01', 'Esa pantalla o módulo no existe en el manual.');
        $limpio = self::validar($tipo, is_array($contenido) ? $contenido : []);

        DB::transaction(function () use ($quien, $clave, $tipo, $limpio, $baseHash, $motivo) {
            $actual = DB::table('help_contents')->where('key', $clave)->lockForUpdate()->first();
            $version = (int) DB::table('help_content_versions')->where('key', $clave)->max('version') + 1;
            $fila = ['kind' => $tipo, 'content' => json_encode($limpio, JSON_UNESCAPED_UNICODE), 'base_hash' => $baseHash, 'version' => $version,
                'updated_by' => $quien['id'], 'updated_by_name' => $quien['full_name'], 'reason' => $motivo, 'updated_at' => now()];
            $actual
                ? DB::table('help_contents')->where('id', $actual->id)->update($fila)
                : DB::table('help_contents')->insert($fila + ['key' => $clave]);
            DB::table('help_content_versions')->insert(['key' => $clave, 'version' => $version, 'action' => 'EDIT', 'content' => $fila['content'],
                'reason' => $motivo, 'created_by' => $quien['id'], 'created_by_name' => $quien['full_name']]);
            Consola::bitacora('HELP_EDITED', $quien, ['entity' => 'help_content', 'entity_id' => $clave, 'reason' => $motivo, 'detail' => ['version' => $version]]);
        });
        Cache::forget(self::CACHE);

        return self::ver($clave);
    }

    /** Vuelve al texto del sistema (borra lo editado; el historial lo conserva). */
    public static function quitar(array $quien, string $clave, string $motivo): array
    {
        Consola::exigir($quien, 'help.manage');
        self::tipoDe($clave) ?? abort(404);

        DB::transaction(function () use ($quien, $clave, $motivo) {
            $actual = DB::table('help_contents')->where('key', $clave)->lockForUpdate()->first()
                ?? RuleError::fail('RN-AYU-02', 'Esta ayuda ya usa el texto del sistema.');
            $version = (int) DB::table('help_content_versions')->where('key', $clave)->max('version') + 1;
            DB::table('help_contents')->where('id', $actual->id)->delete();
            DB::table('help_content_versions')->insert(['key' => $clave, 'version' => $version, 'action' => 'REVERT', 'content' => null,
                'reason' => $motivo, 'created_by' => $quien['id'], 'created_by_name' => $quien['full_name']]);
            Consola::bitacora('HELP_REVERTED', $quien, ['entity' => 'help_content', 'entity_id' => $clave, 'reason' => $motivo, 'detail' => ['version' => $version]]);
        });
        Cache::forget(self::CACHE);

        return self::ver($clave);
    }

    /** Revisa la forma y los largos, y deja solo texto limpio (sin caracteres de control ni campos de más). */
    public static function validar(string $tipo, array $c): array
    {
        $dudas = fn (string $campo, int $max) => [
            $campo => ['present', 'array', "max:{$max}"],
            "{$campo}.*.pregunta" => ['required', 'string', 'max:300'],
            "{$campo}.*.respuesta" => ['required', 'string', 'max:2500'],
        ];
        $reglas = match ($tipo) {
            'SCREEN' => [
                'queHaces' => ['required', 'string', 'max:3000'],
                'acciones' => ['present', 'array', 'max:30'],
                'acciones.*.boton' => ['required', 'string', 'max:200'],
                'acciones.*.hace' => ['required', 'string', 'max:1500'],
                'pasos' => ['present', 'array', 'max:30'],
                'pasos.*' => ['required', 'string', 'max:800'],
                'claves' => ['nullable', 'array', 'max:40'],
                'claves.*' => ['required', 'string', 'max:60'],
            ] + $dudas('dudas', 30),
            'MODULE' => ['resumen' => ['required', 'string', 'max:600']] + $dudas('preguntas', 50),
            'GENERAL' => $dudas('preguntas', 80),
        };
        $nombres = ['queHaces' => '«¿Qué estás haciendo?»', 'acciones' => 'acciones', 'acciones.*.boton' => 'nombre del botón', 'acciones.*.hace' => 'qué hace',
            'pasos' => 'pasos', 'pasos.*' => 'paso', 'dudas' => 'dudas', 'dudas.*.pregunta' => 'pregunta', 'dudas.*.respuesta' => 'respuesta',
            'preguntas' => 'preguntas', 'preguntas.*.pregunta' => 'pregunta', 'preguntas.*.respuesta' => 'respuesta', 'resumen' => 'resumen',
            'claves' => 'palabras para el buscador', 'claves.*' => 'palabra para el buscador'];
        $c = self::texto($c);
        $v = Validator::make($c, $reglas, [], $nombres)->validate();

        $preguntas = fn (array $l) => array_values(array_map(fn ($d) => ['pregunta' => $d['pregunta'], 'respuesta' => $d['respuesta']], $l));

        return match ($tipo) {
            'SCREEN' => array_filter([
                'queHaces' => $v['queHaces'],
                'acciones' => array_values(array_map(fn ($a) => ['boton' => $a['boton'], 'hace' => $a['hace']], $v['acciones'])),
                'pasos' => array_values($v['pasos']),
                'dudas' => $preguntas($v['dudas']),
                'claves' => array_values($v['claves'] ?? []),
            ], fn ($x, $k) => ! in_array($k, ['claves'], true) || $x !== [], ARRAY_FILTER_USE_BOTH),
            'MODULE' => ['resumen' => $v['resumen'], 'preguntas' => $preguntas($v['preguntas'])],
            'GENERAL' => ['preguntas' => $preguntas($v['preguntas'])],
        };
    }

    /** Recorta espacios y quita caracteres de control de todos los textos (los saltos de línea se dejan). */
    private static function texto(mixed $x): mixed
    {
        if (is_array($x)) {
            return array_map(fn ($y) => self::texto($y), $x);
        }

        return is_string($x) ? trim(preg_replace('/[^\P{C}\n]/u', '', $x) ?? '') : $x;
    }

    private static function iso(?string $t): ?string
    {
        return $t ? \Carbon\Carbon::parse($t)->toIso8601String() : null;
    }
}
