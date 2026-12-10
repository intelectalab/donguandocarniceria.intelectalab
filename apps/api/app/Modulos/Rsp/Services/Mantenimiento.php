<?php

namespace App\Modulos\Rsp\Services;

use App\Modulos\Ops\Services\Consola;
use App\Support\Paginas;
use App\Support\RuleError;
use Cron\CronExpression;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * RSP-04 · Mantenimiento de la plataforma (consola): cómo está la aplicación (entorno, cachés, disco), la cola de
 * trabajos y los que fallaron (reintentar o descartar), las tareas programadas y limpiar la caché. Todo afecta a la
 * plataforma entera: solo ingeniería y administración, con motivo, y queda en la bitácora de la consola.
 */
final class Mantenimiento
{
    public const CACHES = [
        'datos' => 'Caché de datos',
        'aplicacion' => 'Caché de la aplicación',
    ];

    public static function estado(array $quien): array
    {
        $raiz = Storage::disk('local')->path('');
        $conexion = (string) config('queue.default');
        $cola = null;
        if ($conexion === 'database') {
            $tabla = (string) config('queue.connections.database.table', 'jobs');
            $filas = DB::table($tabla)->selectRaw('queue, count(*) AS n, min(available_at) AS desde, count(*) FILTER (WHERE reserved_at IS NOT NULL) AS en_proceso')
                ->groupBy('queue')->orderBy('queue')->get();
            $cola = ['por_cola' => $filas->map(fn ($f) => ['cola' => $f->queue, 'pendientes' => (int) $f->n, 'en_proceso' => (int) $f->en_proceso,
                'mas_antiguo' => $f->desde ? Carbon::createFromTimestamp((int) $f->desde)->toIso8601String() : null])->all(),
                'pendientes' => (int) $filas->sum('n')];
        }

        return [
            'aplicacion' => [
                'entorno' => app()->environment(), 'depuracion' => (bool) config('app.debug'), 'php' => PHP_VERSION, 'laravel' => app()->version(),
                'zona' => config('app.timezone'), 'cache' => config('cache.default'), 'cola' => $conexion,
                'config_en_cache' => app()->configurationIsCached(), 'rutas_en_cache' => app()->routesAreCached(), 'eventos_en_cache' => app()->eventsAreCached(),
            ],
            'disco' => ['libre' => (int) (@disk_free_space($raiz) ?: 0), 'total' => (int) (@disk_total_space($raiz) ?: 0)],
            'cola' => $cola,
            'fallidos' => (int) DB::table('failed_jobs')->count(),
            'fallidos_24h' => (int) DB::table('failed_jobs')->where('failed_at', '>=', now()->subDay())->count(),
            'tareas' => self::tareas(),
            'ultima_limpieza' => DB::table('platform_audit_log')->where('action', 'CACHE_CLEARED')->orderByDesc('occurred_at')->first(['actor_name', 'occurred_at', 'reason']),
            'caches' => self::CACHES,
            'puede' => Consola::puede($quien, 'maintenance.manage'),
        ];
    }

    /** Trabajos que fallaron: buscar por trabajo o error, filtrar por cola y fechas, paginado. */
    public static function fallidos(array $f): array
    {
        $q = DB::table('failed_jobs');
        if (! empty($f['cola'])) {
            $q->where('queue', $f['cola']);
        }
        if (! empty($f['desde'])) {
            $q->whereRaw('failed_at::date >= ?', [$f['desde']]);   // sin zona: se guarda en hora de Lima
        }
        if (! empty($f['hasta'])) {
            $q->whereRaw('failed_at::date <= ?', [$f['hasta']]);
        }
        $t = trim((string) ($f['search'] ?? ''));
        if (mb_strlen($t) >= 2) {
            $p = '%'.addcslashes($t, '%_\\').'%';
            $q->where(fn ($w) => $w->where('payload', 'ilike', $p)->orWhere('exception', 'ilike', $p));
        }
        $q->orderByDesc('failed_at');
        Paginas::ordenar($q, ['failed_at' => 'failed_at', 'queue' => 'queue'], 'id', $f);

        return Paginas::de($q, fn ($x) => [
            'uuid' => $x->uuid, 'cola' => $x->queue, 'trabajo' => self::nombreTrabajo($x->payload), 'failed_at' => Carbon::parse($x->failed_at, config('app.timezone'))->toIso8601String(),
            'error' => self::resumenError($x->exception),
        ], $f) + ['colas' => DB::table('failed_jobs')->distinct()->orderBy('queue')->pluck('queue')];
    }

    public static function fallido(string $uuid): array
    {
        $x = Str::isUuid($uuid) ? DB::table('failed_jobs')->where('uuid', $uuid)->first() : null;
        if (! $x) {
            abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        }
        $p = json_decode($x->payload, true) ?: [];

        return ['uuid' => $x->uuid, 'cola' => $x->queue, 'conexion' => $x->connection, 'trabajo' => self::nombreTrabajo($x->payload), 'failed_at' => Carbon::parse($x->failed_at, config('app.timezone'))->toIso8601String(),
            'intentos' => $p['attempts'] ?? null, 'error' => mb_substr((string) $x->exception, 0, 4000)];
    }

    public static function limpiarCache(array $quien, string $tipo, string $motivo): array
    {
        Consola::exigir($quien, 'maintenance.manage');
        if (! isset(self::CACHES[$tipo])) {
            RuleError::fail('RN-RSP-07', 'Esa caché no existe.');
        }
        $hecho = [];
        if ($tipo === 'datos') {
            Cache::flush();
            $hecho[] = 'Se vació la caché de datos (parámetros, menús y contadores).';
        } else {
            Artisan::call('optimize:clear');
            $hecho[] = 'Se borraron las cachés de configuración, rutas, eventos, vistas y datos.';
            // En producción se vuelven a armar al momento (como en el despliegue); en desarrollo se dejan sin caché.
            if (app()->environment('production')) {
                Artisan::call('optimize');
                $hecho[] = 'Se volvieron a armar las de configuración, rutas, eventos y vistas.';
            }
        }
        Consola::bitacora('CACHE_CLEARED', $quien, ['entity' => 'cache', 'entity_id' => $tipo, 'reason' => $motivo, 'detail' => ['cache' => self::CACHES[$tipo]]]);

        return ['hecho' => $hecho];
    }

    /** Reintentar uno o todos los que fallaron: vuelven a la cola. */
    public static function reintentar(array $quien, ?string $uuid): array
    {
        Consola::exigir($quien, 'maintenance.manage');
        $n = $uuid ? DB::table('failed_jobs')->where('uuid', $uuid)->count() : DB::table('failed_jobs')->count();
        if (! $n) {
            RuleError::fail('RN-RSP-07', $uuid ? 'Ese trabajo ya no está entre los fallidos.' : 'No hay trabajos fallidos.');
        }
        Artisan::call('queue:retry', ['id' => [$uuid ?? 'all']]);
        Consola::bitacora('QUEUE_RETRY', $quien, ['entity' => 'failed_jobs', 'entity_id' => $uuid, 'reason' => $uuid ? 'Reintentar un trabajo fallido' : "Reintentar los {$n} trabajos fallidos"]);

        return ['reintentados' => $n];
    }

    public static function descartar(array $quien, string $uuid, string $motivo): array
    {
        Consola::exigir($quien, 'maintenance.manage');
        $x = DB::table('failed_jobs')->where('uuid', $uuid)->first(['uuid', 'payload']);
        if (! $x) {
            RuleError::fail('RN-RSP-07', 'Ese trabajo ya no está entre los fallidos.');
        }
        DB::table('failed_jobs')->where('uuid', $uuid)->delete();
        Consola::bitacora('QUEUE_FORGET', $quien, ['entity' => 'failed_jobs', 'entity_id' => $uuid, 'reason' => $motivo, 'detail' => ['trabajo' => self::nombreTrabajo($x->payload)]]);

        return ['descartado' => $uuid];
    }

    /** Las tareas programadas de routes/console.php, con su próxima corrida (hora de Lima). */
    public static function tareas(): array
    {
        // En una petición web el programador no está cargado: se cargan los comandos de la consola, que lo definen.
        Artisan::all();
        $zona = 'America/Lima';
        $out = [];
        foreach (app(Schedule::class)->events() as $e) {
            $cmd = preg_replace('/^.*?artisan[\'"]?\s+/', '', (string) $e->command) ?: ($e->description ?: 'Tarea');
            try {
                $proxima = Carbon::instance((new CronExpression($e->expression))->getNextRunDate(now($e->timezone ?: config('app.timezone'))))->setTimezone($zona)->toIso8601String();
            } catch (\Throwable) {
                $proxima = null;
            }
            $out[] = ['comando' => trim($cmd, " '\""), 'expresion' => $e->expression, 'descripcion' => $e->description, 'proxima' => $proxima,
                'sin_solapar' => (bool) $e->withoutOverlapping];
        }
        usort($out, fn ($a, $b) => strcmp((string) $a['proxima'], (string) $b['proxima']));

        return $out;
    }

    private static function nombreTrabajo(string $payload): string
    {
        $p = json_decode($payload, true) ?: [];

        return Str::afterLast((string) ($p['displayName'] ?? 'Trabajo'), '\\');
    }

    /** La primera línea del error, corta (el detalle completo está en la ficha). */
    private static function resumenError(?string $e): string
    {
        return mb_substr(trim(strtok((string) $e, "\n") ?: ''), 0, 200);
    }
}
