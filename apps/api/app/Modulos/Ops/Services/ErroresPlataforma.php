<?php

namespace App\Modulos\Ops\Services;

use App\Modulos\Plt\Services\Dominios;
use App\Support\Paginas;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

/**
 * Registro centralizado de errores de la plataforma (web Next.js y API Laravel) y alertas por correo.
 * - Agrupa errores abiertos por huella (origen + ruta + mensaje normalizado) para evitar duplicados.
 * - Si «ops_error_alert_emails» está vacío, solo guarda en Consola → Errores sin enviar ningún correo.
 * - Cuando tiene destinatarios, respeta un enfriamiento por error («ops_error_alert_cooldown_minutes»).
 */
final class ErroresPlataforma
{
    /** Errores nuevos del navegador que se guardan por hora como máximo (el aviso de la web es público). */
    public const TOPE_WEB_NUEVOS = 200;

    /** Correos de alerta por hora para toda la plataforma. */
    public const TOPE_CORREOS_HORA = 20;

    public const ESTADOS = [
        'OPEN' => 'Abierto',
        'RESOLVED' => 'Resuelto',
        'IGNORED' => 'Ignorado',
    ];

    public const ORIGENES = [
        'WEB' => 'Web',
        'API' => 'API',
    ];

    /** Registra una excepción no controlada de la API (500). Nunca lanza otra excepción. */
    public static function registrarExcepcion(\Throwable $e, ?Request $request = null): ?string
    {
        if (! self::debeRegistrarExcepcion($e, $request)) {
            return null;
        }

        try {
            $requestId = self::resolverRequestId($request);
            $ruta = $request ? trim($request->method().' /'.ltrim($request->path(), '/')) : 'CLI';
            $host = $request ? self::limpiarHost($request->getHost()) : null;
            $tenantId = TenantContext::id() ?? self::resolverTenantPorHost($host);
            $mensaje = trim($e->getMessage()) !== '' ? $e->getMessage() : class_basename($e);
            $stack = $e->getFile().':'.$e->getLine()."\n".$e->getTraceAsString();

            $res = self::registrar([
                'source' => 'API',
                'request_id' => $requestId,
                'message' => $mensaje,
                'exception_class' => get_class($e),
                'route' => $ruta,
                'host' => $host,
                'tenant_id' => $tenantId,
                'http_status' => $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 500,
                'user_agent' => $request?->userAgent(),
                'stack' => $stack,
                'context' => [
                    'method' => $request?->method(),
                    'ip' => $request?->ip(),
                ],
            ]);

            return $res['request_id'];
        } catch (\Throwable $interno) {
            Log::warning('No se pudo registrar el error de plataforma: '.$interno->getMessage());

            return null;
        }
    }

    /** Registra un error reportado por el navegador (Next.js) o la API y dispara alerta si corresponde. */
    public static function registrar(array $datos): array
    {
        $source = in_array($datos['source'] ?? 'WEB', ['WEB', 'API'], true) ? $datos['source'] : 'WEB';
        $requestId = isset($datos['request_id']) && Str::isUuid((string) $datos['request_id'])
            ? (string) $datos['request_id']
            : (string) Str::uuid();

        $mensaje = self::sanitizarTexto((string) ($datos['message'] ?? 'Error inesperado'), 500);
        if ($mensaje === '') {
            $mensaje = 'Error inesperado';
        }
        $ruta = self::limpiarRuta($datos['route'] ?? '/');
        $host = self::limpiarHost($datos['host'] ?? null);
        $tenantId = isset($datos['tenant_id']) && Str::isUuid((string) $datos['tenant_id'])
            ? (string) $datos['tenant_id']
            : self::resolverTenantPorHost($host);
        $excepcion = isset($datos['exception_class']) ? self::sanitizarTexto((string) $datos['exception_class'], 160) : null;
        $userAgent = isset($datos['user_agent']) ? self::sanitizarTexto((string) $datos['user_agent'], 300) : null;
        $stack = isset($datos['stack']) && trim((string) $datos['stack']) !== ''
            ? self::sanitizarTexto((string) $datos['stack'], 8000)
            : null;
        $httpStatus = isset($datos['http_status']) && is_numeric($datos['http_status'])
            ? (int) $datos['http_status']
            : null;
        $contexto = self::sanitizarContexto(is_array($datos['context'] ?? null) ? $datos['context'] : []);

        $huella = hash('sha256', $source.'|'.$ruta.'|'.self::normalizarMensaje($mensaje));
        $ahora = now();

        // El aviso del navegador es público: un error nuevo de la web solo se guarda si no se llegó al tope
        // (TOPE_WEB_NUEVOS por hora); los que ya existen siguen sumando ocurrencias sin crear filas.
        if ($source === 'WEB'
            && ! DB::table('platform_errors')->where('fingerprint', $huella)->where('status', 'OPEN')->exists()
            && DB::table('platform_errors')->where('source', 'WEB')->where('created_at', '>=', $ahora->copy()->subHour())->count() >= self::TOPE_WEB_NUEVOS) {
            return ['id' => null, 'request_id' => $requestId, 'occurrences' => 0];
        }

        // Agrupación atómica: si ya existe un error abierto con la misma huella, incrementa ocurrencias.
        $fila = DB::selectOne(<<<'SQL'
            INSERT INTO platform_errors (
                fingerprint, source, status, request_id, message, exception_class,
                route, host, target_tenant_id, http_status, user_agent, stack, context,
                occurrences, first_seen_at, last_seen_at, created_at, updated_at
            )
            VALUES (?, ?, 'OPEN', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, 1, ?, ?, ?, ?)
            ON CONFLICT (fingerprint) WHERE status = 'OPEN'
            DO UPDATE SET
                request_id = EXCLUDED.request_id,
                message = EXCLUDED.message,
                exception_class = COALESCE(EXCLUDED.exception_class, platform_errors.exception_class),
                host = COALESCE(EXCLUDED.host, platform_errors.host),
                target_tenant_id = COALESCE(EXCLUDED.target_tenant_id, platform_errors.target_tenant_id),
                http_status = COALESCE(EXCLUDED.http_status, platform_errors.http_status),
                user_agent = COALESCE(EXCLUDED.user_agent, platform_errors.user_agent),
                stack = COALESCE(EXCLUDED.stack, platform_errors.stack),
                context = EXCLUDED.context,
                occurrences = platform_errors.occurrences + 1,
                last_seen_at = EXCLUDED.last_seen_at,
                updated_at = EXCLUDED.updated_at
            RETURNING id, request_id, occurrences, last_notified_at
        SQL, [
            $huella, $source, $requestId, $mensaje, $excepcion,
            $ruta, $host, $tenantId, $httpStatus, $userAgent, $stack, json_encode($contexto, JSON_UNESCAPED_UNICODE),
            $ahora, $ahora, $ahora, $ahora,
        ]);

        self::notificarSiCorresponde($fila->id, [
            'source' => $source,
            'request_id' => $fila->request_id,
            'message' => $mensaje,
            'route' => $ruta,
            'host' => $host,
            'occurrences' => (int) $fila->occurrences,
            'last_notified_at' => $fila->last_notified_at,
        ]);

        return [
            'id' => $fila->id,
            'request_id' => $fila->request_id,
            'occurrences' => (int) $fila->occurrences,
        ];
    }

    /** Lista paginada de errores para Consola → Errores. */
    public static function lista(array $f): array
    {
        $q = DB::table('platform_errors as e')
            ->leftJoin('tenants as t', 't.id', '=', 'e.target_tenant_id')
            ->leftJoin('platform_users as u', 'u.id', '=', 'e.resolved_by')
            ->select(
                'e.id', 'e.source', 'e.status', 'e.request_id', 'e.message', 'e.exception_class',
                'e.route', 'e.host', 'e.target_tenant_id as tenant_id', 't.short as tenant_short', 'e.http_status',
                'e.occurrences', 'e.first_seen_at', 'e.last_seen_at', 'e.last_notified_at',
                'e.resolved_at', 'u.full_name as resolved_by_name', 'e.resolution_note'
            );

        if (! empty($f['status']) && $f['status'] !== 'TODOS') {
            $q->where('e.status', $f['status']);
        }
        if (! empty($f['source'])) {
            $q->where('e.source', $f['source']);
        }
        if (! empty($f['tenant'])) {
            $q->where('e.target_tenant_id', $f['tenant']);
        }
        if (! empty($f['search'])) {
            $texto = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower(trim($f['search']))).'%';
            $q->where(fn ($w) => $w
                ->whereRaw('lower(e.message) LIKE ?', [$texto])
                ->orWhereRaw('lower(coalesce(e.route, \'\')) LIKE ?', [$texto])
                ->orWhereRaw('lower(coalesce(e.host, \'\')) LIKE ?', [$texto])
                ->orWhereRaw('CAST(e.request_id AS text) LIKE ?', [$texto])
                ->orWhereRaw('lower(coalesce(t.short, \'\')) LIKE ?', [$texto])
            );
        }

        $q->orderByDesc('e.last_seen_at')->orderBy('e.id');
        Paginas::ordenar($q, [
            'last_seen_at' => 'e.last_seen_at',
            'first_seen_at' => 'e.first_seen_at',
            'occurrences' => 'e.occurrences',
            'source' => 'e.source',
            'status' => 'e.status',
            'message' => 'e.message',
        ], 'e.id', $f);

        $pagina = $q->paginate(min(100, max(10, (int) ($f['per_page'] ?? 25))));
        $pagina->getCollection()->transform(fn ($r) => array_merge((array) $r, [
            'source_name' => self::ORIGENES[$r->source] ?? $r->source,
            'status_name' => self::ESTADOS[$r->status] ?? $r->status,
        ]));

        return $pagina->toArray() + [
            'cifras' => self::cifras(),
            'alertas' => self::configuracionAlertas(),
            'estados' => self::ESTADOS,
            'origenes' => self::ORIGENES,
        ];
    }

    /** Detalle completo de un error (incluye stack trace y contexto). */
    public static function detalle(string $id): array
    {
        $r = DB::table('platform_errors as e')
            ->leftJoin('tenants as t', 't.id', '=', 'e.target_tenant_id')
            ->leftJoin('platform_users as u', 'u.id', '=', 'e.resolved_by')
            ->where('e.id', $id)
            ->first([
                'e.*',
                'e.target_tenant_id as tenant_id',
                't.short as tenant_short',
                'u.full_name as resolved_by_name',
            ]);

        if (! $r) {
            abort(response()->json(['message' => 'Error no encontrado.', 'code' => 'NOT_FOUND'], 404));
        }

        return array_merge((array) $r, [
            'source_name' => self::ORIGENES[$r->source] ?? $r->source,
            'status_name' => self::ESTADOS[$r->status] ?? $r->status,
            'context' => json_decode($r->context ?? '{}', true) ?: [],
        ]);
    }

    /** Cambia el estado de un error (OPEN, RESOLVED, IGNORED). */
    public static function cambiarEstado(string $id, string $estado, ?string $nota, array $quien): array
    {
        Consola::exigir($quien, 'incident.manage');
        if (! isset(self::ESTADOS[$estado])) {
            RuleError::fail('RN-OPS-05', 'Estado de error no válido.');
        }

        $actual = DB::table('platform_errors')->where('id', $id)->first();
        if (! $actual) {
            abort(response()->json(['message' => 'Error no encontrado.', 'code' => 'NOT_FOUND'], 404));
        }

        // Si se reabre y ya existe otro error OPEN con la misma huella, evita conflicto de índice único.
        if ($estado === 'OPEN' && $actual->status !== 'OPEN') {
            $otroAbierto = DB::table('platform_errors')
                ->where('fingerprint', $actual->fingerprint)
                ->where('status', 'OPEN')
                ->where('id', '!=', $id)
                ->exists();
            if ($otroAbierto) {
                RuleError::fail('RN-OPS-05', 'Ya existe un registro abierto para este mismo error.');
            }
        }

        $notaLimpia = $nota !== null && trim($nota) !== '' ? mb_substr(trim($nota), 0, 400) : null;
        $ahora = now();

        DB::transaction(function () use ($id, $estado, $notaLimpia, $quien, $actual, $ahora) {
            DB::table('platform_errors')->where('id', $id)->update([
                'status' => $estado,
                'resolved_at' => $estado === 'OPEN' ? null : $ahora,
                'resolved_by' => $estado === 'OPEN' ? null : $quien['id'],
                'resolution_note' => $estado === 'OPEN' ? null : $notaLimpia,
                'updated_at' => $ahora,
            ]);

            Consola::bitacora('ERROR_STATUS_CHANGED', $quien, [
                'entity' => 'platform_errors',
                'entity_id' => $id,
                'reason' => $notaLimpia ?? 'Estado cambiado a '.self::ESTADOS[$estado],
                'detail' => ['antes' => $actual->status, 'despues' => $estado, 'request_id' => $actual->request_id],
            ]);
        });

        return self::detalle($id);
    }

    /** Lee los destinatarios y enfriamiento actuales de alertas por correo. */
    public static function configuracionAlertas(): array
    {
        $correos = Consola::param('ops_error_alert_emails', []);
        if (! is_array($correos)) {
            $correos = [];
        }
        $correos = array_values(array_filter($correos, fn ($c) => is_string($c) && filter_var($c, FILTER_VALIDATE_EMAIL)));
        $cooldown = max(1, (int) Consola::param('ops_error_alert_cooldown_minutes', 15));

        return [
            'correos' => $correos,
            'activo' => count($correos) > 0,
            'cooldown_minutos' => $cooldown,
        ];
    }

    private static function cifras(): array
    {
        $hoy = Carbon::now('America/Lima')->startOfDay();
        $r = DB::table('platform_errors')->selectRaw(
            "count(*) FILTER (WHERE status = 'OPEN') AS abiertos,
             count(*) FILTER (WHERE status = 'OPEN' AND source = 'WEB') AS web_abiertos,
             count(*) FILTER (WHERE status = 'OPEN' AND source = 'API') AS api_abiertos,
             coalesce(sum(occurrences) FILTER (WHERE last_seen_at >= ?), 0) AS ocurrencias_hoy",
            [$hoy]
        )->first();

        return [
            'abiertos' => (int) ($r->abiertos ?? 0),
            'web_abiertos' => (int) ($r->web_abiertos ?? 0),
            'api_abiertos' => (int) ($r->api_abiertos ?? 0),
            'ocurrencias_hoy' => (int) ($r->ocurrencias_hoy ?? 0),
        ];
    }

    private static function notificarSiCorresponde(string $errorId, array $info): void
    {
        $cfg = self::configuracionAlertas();
        if (! $cfg['activo']) {
            return;
        }

        // Tope de correos para toda la plataforma (además del enfriamiento por error): una avalancha de
        // errores distintos no se convierte en una avalancha de correos.
        if (! RateLimiter::attempt('errores-plataforma-alertas', self::TOPE_CORREOS_HORA, fn () => true, 3600)) {
            return;
        }

        $limite = now()->subMinutes($cfg['cooldown_minutos']);
        // Actualización atómica del sello de aviso para evitar correos duplicados en concurrencia.
        $actualizado = DB::table('platform_errors')
            ->where('id', $errorId)
            ->where(fn ($w) => $w->whereNull('last_notified_at')->orWhere('last_notified_at', '<=', $limite))
            ->update(['last_notified_at' => now()]);

        if ($actualizado === 0) {
            return;
        }

        $esWeb = $info['source'] === 'WEB';
        $prefijo = $esWeb ? 'Error en la web' : 'Error en la API';
        $resumen = Str::limit($info['message'], 75, '...');
        $asunto = "{$prefijo}: {$resumen}";

        $sitioBase = rtrim((string) config('app.url', 'https://gestioncarnica.com'), '/');
        $parrafos = [
            $info['message'],
            'Ruta: '.$info['route'].($info['host'] ? ' ('.$info['host'].')' : ''),
            'Identificador de la solicitud: '.$info['request_id'],
        ];
        if (($info['occurrences'] ?? 1) > 1) {
            $parrafos[] = 'Ocurrencias acumuladas: '.$info['occurrences'];
        }
        $parrafos[] = 'Míralo en la consola de la plataforma → Errores.';

        $datos = [
            'titulo' => $esWeb ? 'Hay un error en la web' : 'Hay un error en la API',
            'saludo' => null,
            'parrafos' => $parrafos,
            'codigo' => null,
            'vence' => null,
            'pasos' => [],
            'boton' => [
                'texto' => 'Abrir Consola → Errores',
                'url' => $sitioBase.'/consola/errores?error='.$errorId,
            ],
            'nota' => 'Alerta automática de GestionCarnica. Puedes cambiar o vaciar los destinatarios en Consola → Parámetros de plataforma.',
            'sitio' => $sitioBase.'/',
        ];

        $vistas = ['html' => 'correos.base', 'text' => 'correos.base-texto'];

        foreach ($cfg['correos'] as $para) {
            try {
                Mail::send($vistas, $datos, fn ($m) => $m->to($para)->subject($asunto));
            } catch (\Throwable $e) {
                Log::warning("No se pudo enviar alerta de error a {$para}: ".$e->getMessage());
            }
        }
    }

    private static function debeRegistrarExcepcion(\Throwable $e, ?Request $request): bool
    {
        if (app()->runningUnitTests() || app()->runningInConsole()) {
            return false;
        }
        if ($request && ! $request->is('api/*')) {
            return false;
        }
        if (
            $e instanceof RuleError
            || $e instanceof \Illuminate\Validation\ValidationException
            || $e instanceof \Illuminate\Auth\AuthenticationException
            || $e instanceof \Illuminate\Auth\Access\AuthorizationException
            || $e instanceof \Illuminate\Database\Eloquent\ModelNotFoundException
            || $e instanceof \Illuminate\Http\Exceptions\ThrottleRequestsException
            || $e instanceof \Illuminate\Database\UniqueConstraintViolationException
        ) {
            return false;
        }
        if ($e instanceof HttpExceptionInterface && $e->getStatusCode() < 500) {
            return false;
        }
        if ($e instanceof \Illuminate\Database\QueryException && in_array($e->getCode(), ['22P02', '42501'], true)) {
            return false;
        }

        return true;
    }

    public static function resolverRequestId(?Request $request): string
    {
        if (! $request) {
            return (string) Str::uuid();
        }
        $existente = $request->attributes->get('request_id');
        if (is_string($existente) && Str::isUuid($existente)) {
            return $existente;
        }
        $header = $request->header('X-Request-Id');
        $id = is_string($header) && Str::isUuid($header) ? $header : (string) Str::uuid();
        $request->attributes->set('request_id', $id);

        return $id;
    }

    private static function resolverTenantPorHost(?string $host): ?string
    {
        if (! $host || ! Dominios::esHostDeEmpresa($host)) {
            return null;
        }

        try {
            $id = DB::table('tenant_hostnames')
                ->whereRaw('lower(hostname) = ?', [$host])
                ->where('status', 'ACTIVE')
                ->value('tenant_id');

            return is_string($id) ? $id : null;
        } catch (\Throwable) {
            return null;
        }
    }

    private static function limpiarHost(?string $host): ?string
    {
        if (! $host) {
            return null;
        }
        $limpio = mb_strtolower(trim(explode(':', $host)[0]));

        return $limpio !== '' ? mb_substr($limpio, 0, 160) : null;
    }

    private static function limpiarRuta(?string $ruta): string
    {
        $limpia = trim((string) $ruta);
        // Quita query strings para no guardar posibles tokens o parámetros sensibles en la URL.
        $limpia = explode('?', $limpia, 2)[0];
        $limpia = explode('#', $limpia, 2)[0];
        // Enlaces con clave en la ruta (/u/<token> del cliente, enlaces firmados): se guarda la forma, no la clave.
        $limpia = preg_replace('#/(?![0-9a-f]{8}-[0-9a-f]{4}-)[A-Za-z0-9_-]{24,}#', '/:clave', $limpia) ?? $limpia;

        return $limpia !== '' ? mb_substr($limpia, 0, 300) : '/';
    }

    private static function normalizarMensaje(string $mensaje): string
    {
        $m = mb_strtolower(trim($mensaje));
        // Normaliza UUIDs y números largos para agrupar el mismo error bajo una sola huella.
        $m = preg_replace('/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i', '<uuid>', $m) ?? $m;

        return mb_substr($m, 0, 300);
    }

    private static function sanitizarTexto(string $texto, int $max): string
    {
        $limpio = preg_replace('/Bearer\s+[A-Za-z0-9._~+\/-]+=*/i', 'Bearer [REDACTED]', $texto) ?? $texto;
        $limpio = preg_replace('/\bgcc_[A-Za-z0-9_-]{12,}/', 'gcc_[REDACTED]', $limpio) ?? $limpio;
        $limpio = preg_replace('/\bEAA[A-Za-z0-9]{20,}/', '[REDACTED_TOKEN]', $limpio) ?? $limpio;
        // Un error de base trae la consulta con sus valores (correos, teléfonos, documentos): se guarda sin ellos.
        $limpio = preg_replace('/\(Connection: [^,]*, (?:Host: [^,]*, )?(?:Port: [^,]*, )?(?:Database: [^,]*, )?SQL: .*?\)(?=\s|$)/s', '(SQL oculto)', $limpio) ?? $limpio;
        $limpio = preg_replace('/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/', '[correo]', $limpio) ?? $limpio;
        $limpio = preg_replace('/(?<![\d:.])\+?\d{9,15}(?![\d:.])/', '[número]', $limpio) ?? $limpio;

        return mb_substr(trim($limpio), 0, $max);
    }

    private static function sanitizarContexto(array $contexto): array
    {
        $out = [];
        foreach (array_slice($contexto, 0, 15, true) as $k => $v) {
            $clave = mb_substr((string) $k, 0, 50);
            if (is_string($v)) {
                $out[$clave] = self::sanitizarTexto($v, 2000);
            } elseif (is_int($v) || is_float($v) || is_bool($v) || $v === null) {
                $out[$clave] = $v;
            }
        }

        return $out;
    }
}
