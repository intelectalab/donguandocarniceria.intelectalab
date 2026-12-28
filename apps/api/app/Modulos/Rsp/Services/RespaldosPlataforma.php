<?php

namespace App\Modulos\Rsp\Services;

use App\Modulos\Ops\Services\Consola;
use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Modulos\Rsp\Jobs\GenerarRespaldoPlataforma;
use App\Modulos\Rsp\Jobs\ProbarRespaldoPlataforma;
use App\Support\Paginas;
use App\Support\RuleError;
use App\Support\Totp;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * RSP-03 · Respaldos de la plataforma (consola). La aplicación respalda sola cada madrugada (rsp:respaldar) y a pedido
 * de ingeniería o administración: la base completa con pg_dump (formato propio, se restaura con pg_restore) y los
 * archivos subidos (storage/app). Quedan en el servidor, en storage/app/private/respaldos-plataforma, con la huella
 * SHA-256 de cada parte; se conservan los últimos rsp_platform_backup_keep.
 *  - Descargar trae los datos de TODAS las empresas: solo administración de plataforma, con el código de su app cada
 *    vez, y un enlace firmado de pocos minutos. Cada descarga queda en la bitácora.
 *  - «Probar restauración» revisa las huellas y el contenido; si hay una base aparte configurada (RSP_BASE_PRUEBA),
 *    restaura ahí y cuenta filas. Restaurar la base de producción nunca se ofrece en pantalla.
 * Los respaldos del despliegue (backup.sh, como root) siguen aparte en el servidor.
 */
final class RespaldosPlataforma
{
    public const ESTADOS = ['QUEUED' => 'En cola', 'RUNNING' => 'Respaldando', 'OK' => 'Correcto', 'FAILED' => 'Falló', 'DELETED' => 'Borrado'];

    public const ORIGENES = ['DAILY' => 'Diario', 'MANUAL' => 'A pedido'];

    public const PARTES = ['base' => 'Base de datos', 'archivos' => 'Archivos subidos'];

    private const DISCO = 'local';

    private const CARPETA = 'respaldos-plataforma';

    public static function conservar(): int
    {
        return max(1, min(90, (int) Consola::param('rsp_platform_backup_keep', 14)));
    }

    /* ------------------------------------------------------------------ pantalla */

    public static function tablero(array $quien): array
    {
        $ultimo = DB::table('platform_backups')->where('status', 'OK')->orderByDesc('finished_at')->first();
        $enCurso = DB::table('platform_backups')->whereIn('status', ['QUEUED', 'RUNNING'])->orderByDesc('created_at')->first();
        $raiz = Storage::disk(self::DISCO)->path('');
        $base = DB::selectOne("SELECT pg_database_size(current_database()) AS bytes,
            (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS tablas");

        return [
            'ultimo' => $ultimo ? self::presentar($ultimo, $quien) : null,
            'en_curso' => $enCurso ? self::presentar($enCurso, $quien) : null,
            'base' => ['bytes' => (int) $base->bytes, 'tablas' => (int) $base->tablas],
            'disco' => ['libre' => (int) (@disk_free_space($raiz) ?: 0), 'total' => (int) (@disk_total_space($raiz) ?: 0)],
            'en_servidor' => ['cantidad' => DB::table('platform_backups')->where('status', 'OK')->count(),
                'bytes' => (int) DB::table('platform_backups')->where('status', 'OK')->sum(DB::raw('coalesce(db_bytes, 0) + coalesce(files_bytes, 0)'))],
            'conservar' => self::conservar(),
            'base_prueba' => (bool) self::basePrueba(),
            'fallidos_7d' => DB::table('platform_backups')->where('status', 'FAILED')->where('created_at', '>=', now()->subDays(7))->count(),
            'puede' => ['respaldar' => Consola::puede($quien, 'backup.manage'), 'descargar' => Consola::puede($quien, 'backup.download'),
                'pide_codigo' => UsuariosPlataforma::tieneSegundoFactor($quien)],
        ];
    }

    public static function lista(array $f, array $quien): array
    {
        $q = DB::table('platform_backups');
        if (! empty($f['estado'])) {
            $q->where('status', $f['estado']);
        }
        if (! empty($f['origen'])) {
            $q->where('origin', $f['origen']);
        }
        if (! empty($f['desde'])) {
            $q->whereRaw("(created_at AT TIME ZONE 'America/Lima')::date >= ?", [$f['desde']]);
        }
        if (! empty($f['hasta'])) {
            $q->whereRaw("(created_at AT TIME ZONE 'America/Lima')::date <= ?", [$f['hasta']]);
        }
        $t = trim((string) ($f['search'] ?? ''));
        if (mb_strlen($t) >= 2) {
            $p = '%'.addcslashes($t, '%_\\').'%';
            $q->where(fn ($w) => $w->where('number', 'ilike', $p)->orWhere('reason', 'ilike', $p)->orWhere('requested_by_name', 'ilike', $p));
        }
        $q->orderByDesc('created_at');
        Paginas::ordenar($q, ['number' => 'number', 'created_at' => 'created_at', 'status' => 'status', 'total' => 'coalesce(db_bytes,0)+coalesce(files_bytes,0)'], 'id', $f);

        return Paginas::de($q, fn ($x) => self::presentar($x, $quien), $f) + ['estados' => self::ESTADOS, 'origenes' => self::ORIGENES];
    }

    public static function ver(string $id, array $quien): array
    {
        $x = self::fila($id);

        return self::presentar($x, $quien) + [
            'files' => json_decode($x->files ?? '[]', true) ?: [],
            'verification' => json_decode($x->verification ?? 'null', true),
            'descargas_detalle' => json_decode($x->downloads ?? '[]', true) ?: [],
            'error' => $x->error,
        ];
    }

    /** Fecha del último respaldo correcto: lo único que ve una empresa (RSP-01). */
    public static function ultimoCorrecto(): ?string
    {
        $v = DB::table('platform_backups')->where('status', 'OK')->max('finished_at');

        return $v ? \Illuminate\Support\Carbon::parse($v)->toIso8601String() : null;
    }

    /* ------------------------------------------------------------------ acciones */

    public static function pedir(array $quien, string $motivo): array
    {
        Consola::exigir($quien, 'backup.manage');
        $id = self::crear('MANUAL', $motivo, $quien);
        GenerarRespaldoPlataforma::dispatch($id)->afterCommit();
        Consola::bitacora('BACKUP_REQUESTED', $quien, ['entity' => 'platform_backups', 'entity_id' => $id, 'reason' => $motivo]);

        return self::ver($id, $quien);
    }

    /** El de cada madrugada (rsp:respaldar): se hace en el momento, en el proceso del programador. */
    public static function diario(): array
    {
        $id = self::crear('DAILY', 'Respaldo diario automático', null);
        self::generar($id);

        return (array) DB::table('platform_backups')->where('id', $id)->first(['number', 'status', 'db_bytes', 'files_bytes', 'error']);
    }

    public static function probar(array $quien, string $id): array
    {
        Consola::exigir($quien, 'backup.manage');
        $x = self::fila($id);
        if ($x->status !== 'OK') {
            RuleError::fail('RN-RSP-05', "El respaldo {$x->number} no está disponible para probar ({$x->status}).");
        }
        if ($x->verify_status === 'RUNNING') {
            RuleError::fail('RN-RSP-05', "Ya se está probando el respaldo {$x->number}.");
        }
        DB::table('platform_backups')->where('id', $id)->update(['verify_status' => 'RUNNING', 'updated_at' => now()]);
        ProbarRespaldoPlataforma::dispatch($id)->afterCommit();
        Consola::bitacora('BACKUP_RESTORE_TEST', $quien, ['entity' => 'platform_backups', 'entity_id' => $id, 'reason' => "Probar la restauración de {$x->number}"]);

        return self::ver($id, $quien);
    }

    /** Enlace para descargar una parte: solo administración, con el código de su app, y vale pocos minutos. */
    public static function enlace(array $quien, string $id, string $parte, string $codigo): array
    {
        Consola::exigir($quien, 'backup.download');
        $x = self::fila($id);
        if ($x->status !== 'OK' || ! self::archivo($x, $parte)) {
            RuleError::fail('RN-RSP-06', "El respaldo {$x->number} ya no tiene esa parte en el servidor.");
        }
        self::confirmarCodigo($quien, $codigo);
        $minutos = max(1, min(60, (int) Consola::param('rsp_platform_backup_link_minutes', 10)));
        $vence = now()->addMinutes($minutos);
        Consola::bitacora('BACKUP_LINK', $quien, ['entity' => 'platform_backups', 'entity_id' => $id, 'reason' => "Enlace para descargar {$x->number} · ".self::PARTES[$parte]]);

        return ['url' => URL::temporarySignedRoute('consola.respaldo', $vence, ['id' => $id, 'parte' => $parte, 'u' => $quien['id']], absolute: false),
            'expires_at' => $vence->toIso8601String()];
    }

    /** La descarga con el enlace firmado (sin sesión): la firma lleva el respaldo, la parte y quién lo pidió. */
    public static function descargar(string $id, string $parte, string $usuario)
    {
        $x = self::fila($id);
        $f = self::archivo($x, $parte);
        $u = DB::table('platform_users')->where('id', $usuario)->first(['id', 'full_name', 'role', 'status']);
        if (! $f || ! $u || ! Consola::puede((array) $u, 'backup.download') || ! Storage::disk(self::DISCO)->exists($f['ruta'])) {
            abort(response()->json(['message' => 'El enlace ya no sirve. Pide otro desde la consola.', 'code' => 'NOT_FOUND'], 404));
        }
        $descargas = [...(json_decode($x->downloads ?? '[]', true) ?: []), ['at' => now()->toIso8601String(), 'by' => $u->full_name, 'parte' => $parte]];
        DB::table('platform_backups')->where('id', $id)->update(['downloads' => json_encode(array_slice($descargas, -50), JSON_UNESCAPED_UNICODE), 'updated_at' => now()]);
        Consola::bitacora('BACKUP_DOWNLOADED', (array) $u, ['entity' => 'platform_backups', 'entity_id' => $id, 'reason' => "Descargó {$x->number} · ".self::PARTES[$parte]]);

        return Storage::disk(self::DISCO)->download($f['ruta'], $f['archivo'], [
            'Content-Type' => 'application/octet-stream', 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store',
        ]);
    }

    /* ------------------------------------------------------------------ la cola */

    /** Hace el respaldo: pg_dump de la base y un tar.gz de storage/app (sin los respaldos ni lo temporal). */
    public static function generar(string $id): void
    {
        $x = DB::table('platform_backups')->where('id', $id)->first();
        if (! $x || ! in_array($x->status, ['QUEUED', 'RUNNING'], true)) {
            return;
        }
        $carpeta = now('America/Lima')->format('Ymd_His').'_'.strtolower($x->origin === 'DAILY' ? 'diario' : 'manual').'_'.$x->number;
        $rel = self::CARPETA.'/'.$carpeta;
        $disco = Storage::disk(self::DISCO);
        $disco->makeDirectory($rel);
        $dir = $disco->path($rel);
        DB::table('platform_backups')->where('id', $id)->update(['status' => 'RUNNING', 'folder' => $rel, 'started_at' => now(), 'updated_at' => now()]);
        try {
            $c = config('database.connections.pgsql_owner');
            $base = "{$dir}/base_{$c['database']}.dump";
            // Las tablas están en FORCE: el dueño solo vería «ninguna empresa». pg_dump entra con el rol de
            // mantenimiento, el único que se salta el aislamiento, para llevarse los datos de todas.
            $r = Process::timeout(3600)->env(['PGPASSWORD' => (string) $c['password']])
                ->run([config('aycha.pg_dump'), '-Fc', '--no-password', '-h', (string) $c['host'], '-p', (string) $c['port'], '-U', (string) $c['username'],
                    '--role='.\App\Support\Mantenimiento::ROL, '-d', (string) $c['database'], '-f', $base]);
            if (! $r->successful() || ! is_file($base) || filesize($base) === 0) {
                throw new \RuntimeException('pg_dump no terminó bien: '.self::limpiarError($r->errorOutput()));
            }
            $archivos = "{$dir}/archivos_subidos.tar.gz";
            // El paquete se nombra relativo a la raíz del disco (una ruta con «C:» confunde a tar en Windows) y se arma
            // desde storage/app, sin los respaldos ni lo temporal.
            $t = Process::timeout(3600)->path($disco->path(''))
                ->run(['tar', '--exclude=./private/'.self::CARPETA, '--exclude=./private/tmp', '--exclude=./tmp', '-czf', "{$rel}/archivos_subidos.tar.gz", '-C', storage_path('app'), '.']);
            if (! $t->successful() || ! is_file($archivos)) {
                throw new \RuntimeException('No se pudieron empaquetar los archivos: '.self::limpiarError($t->errorOutput()));
            }
            $partes = [];
            foreach (['base' => $base, 'archivos' => $archivos] as $parte => $ruta) {
                $partes[] = ['parte' => $parte, 'archivo' => basename($ruta), 'bytes' => (int) filesize($ruta), 'sha256' => hash_file('sha256', $ruta)];
            }
            $info = DB::selectOne("SELECT pg_database_size(current_database()) AS bytes,
                (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS tablas");
            DB::table('platform_backups')->where('id', $id)->update([
                'status' => 'OK', 'files' => json_encode($partes), 'db_bytes' => $partes[0]['bytes'], 'files_bytes' => $partes[1]['bytes'],
                'database_size_bytes' => (int) $info->bytes, 'tables_count' => (int) $info->tablas, 'app_commit' => self::commit(),
                'finished_at' => now(), 'updated_at' => now(),
            ]);
            Consola::bitacora('BACKUP_DONE', null, ['actor' => 'Sistema', 'entity' => 'platform_backups', 'entity_id' => $id,
                'reason' => "Respaldo {$x->number} correcto", 'detail' => ['bytes' => $partes[0]['bytes'] + $partes[1]['bytes']]]);
            self::podar();
        } catch (\Throwable $e) {
            $disco->deleteDirectory($rel);
            DB::table('platform_backups')->where('id', $id)->update(['status' => 'FAILED', 'error' => mb_substr($e->getMessage(), 0, 500), 'folder' => null,
                'finished_at' => now(), 'updated_at' => now()]);
            Consola::bitacora('BACKUP_FAILED', null, ['actor' => 'Sistema', 'entity' => 'platform_backups', 'entity_id' => $id, 'reason' => mb_substr($e->getMessage(), 0, 300)]);
            throw $e;
        }
    }

    /** Prueba de restauración: huellas, contenido de la base y de los archivos y, si hay base aparte, restaurar y contar. */
    public static function verificar(string $id): void
    {
        $x = self::fila($id);
        $pasos = [];
        $bien = true;
        $anotar = function (string $paso, bool $ok, string $detalle) use (&$pasos, &$bien) {
            $pasos[] = ['paso' => $paso, 'ok' => $ok, 'detalle' => $detalle];
            $bien = $bien && $ok;
        };
        try {
            foreach (array_keys(self::PARTES) as $parte) {
                $f = self::archivo($x, $parte);
                $existe = $f && Storage::disk(self::DISCO)->exists($f['ruta']);
                $igual = $existe && hash_file('sha256', Storage::disk(self::DISCO)->path($f['ruta'])) === $f['sha256'];
                $anotar('Huella · '.self::PARTES[$parte], $igual, ! $existe ? 'El archivo ya no está en el servidor.' : ($igual ? 'Coincide con la registrada al respaldar.' : 'No coincide: el archivo cambió.'));
            }
            $base = self::archivo($x, 'base');
            if ($base && Storage::disk(self::DISCO)->exists($base['ruta'])) {
                $ruta = Storage::disk(self::DISCO)->path($base['ruta']);
                $l = Process::timeout(600)->run([config('aycha.pg_restore'), '--list', $ruta]);
                $datos = $l->successful() ? preg_match_all('/ TABLE DATA public /', $l->output()) : 0;
                $anotar('Contenido de la base', $l->successful() && $datos > 0, $l->successful() ? "Trae los datos de {$datos} tablas." : 'pg_restore no pudo leerlo: '.self::limpiarError($l->errorOutput()));

                $prueba = self::basePrueba();
                if ($prueba && ! $l->successful()) {
                    $anotar('Restaurar en la base de prueba', false, 'No se restauró: pg_restore no pudo leer el respaldo.');
                } elseif ($prueba) {
                    $c = config('database.connections.pgsql_owner');
                    // Sin las extensiones (pgcrypto, citext, btree_gist): son del superusuario y ya están creadas en la base de
                    // prueba; con --clean, pg_restore intentaría borrarlas y terminaría con error aunque los datos queden bien.
                    $lista = Storage::disk(self::DISCO)->path('tmp/restaurar-'.$x->id.'.list');
                    @mkdir(dirname($lista), 0750, true);
                    file_put_contents($lista, implode("\n", array_filter(explode("\n", $l->output()), fn ($s) => ! preg_match('/ (EXTENSION|COMMENT - EXTENSION) /', $s)))."\n");
                    try {
                        $r = Process::timeout(3600)->env(['PGPASSWORD' => (string) $c['password']])->run([config('aycha.pg_restore'), '--clean', '--if-exists', '--no-owner',
                            '--no-privileges', '--no-password', '-L', $lista, '-h', (string) $c['host'], '-p', (string) $c['port'], '-U', (string) $c['username'], '-d', $prueba, $ruta]);
                    } finally {
                        @unlink($lista);
                    }
                    $anotar('Restaurar en la base de prueba', $r->successful(), $r->successful() ? "Se restauró completa en «{$prueba}»." : 'pg_restore falló: '.self::limpiarError($r->errorOutput()));
                    if ($r->successful()) {
                        $anotar('Datos restaurados', true, self::contarEnPrueba($prueba, $c));
                    }
                } else {
                    $anotar('Restaurar en la base de prueba', true, 'No hay base de prueba configurada: solo se revisaron las huellas y el contenido.');
                }
            }
            $arch = self::archivo($x, 'archivos');
            if ($arch && Storage::disk(self::DISCO)->exists($arch['ruta'])) {
                $t = Process::timeout(600)->path(Storage::disk(self::DISCO)->path(''))->run(['tar', '-tzf', $arch['ruta']]);
                $n = $t->successful() ? count(array_filter(explode("\n", $t->output()), fn ($s) => $s !== '' && ! str_ends_with($s, '/'))) : 0;
                $anotar('Contenido de los archivos', $t->successful(), $t->successful() ? "Trae {$n} archivos." : 'No se pudo leer el paquete: '.self::limpiarError($t->errorOutput()));
            }
        } catch (\Throwable $e) {
            $anotar('Prueba', false, mb_substr($e->getMessage(), 0, 300));
        }
        DB::table('platform_backups')->where('id', $id)->update(['verify_status' => $bien ? 'OK' : 'FAILED',
            'verification' => json_encode(['pasos' => $pasos, 'base_prueba' => (bool) self::basePrueba()], JSON_UNESCAPED_UNICODE),
            'verified_at' => now(), 'updated_at' => now()]);
        Consola::bitacora($bien ? 'BACKUP_TEST_OK' : 'BACKUP_TEST_FAILED', null, ['actor' => 'Sistema', 'entity' => 'platform_backups', 'entity_id' => $id,
            'reason' => "Prueba de restauración de {$x->number}: ".($bien ? 'correcta' : 'con fallas')]);
    }

    /** Los correctos más antiguos que el tope se borran del servidor (el registro queda como «Borrado»). */
    public static function podar(): int
    {
        $sobran = DB::table('platform_backups')->where('status', 'OK')->orderByDesc('finished_at')->skip(self::conservar())->take(1000)->get(['id', 'folder']);
        foreach ($sobran as $x) {
            if ($x->folder && str_starts_with($x->folder, self::CARPETA.'/')) {
                Storage::disk(self::DISCO)->deleteDirectory($x->folder);
            }
            DB::table('platform_backups')->where('id', $x->id)->update(['status' => 'DELETED', 'folder' => null, 'updated_at' => now()]);
        }

        return $sobran->count();
    }

    /** Los que quedaron a medias (el proceso murió): fallidos, para que se pueda pedir otro. */
    public static function trabados(): int
    {
        $ids = DB::table('platform_backups')->whereIn('status', ['QUEUED', 'RUNNING'])->where('updated_at', '<', now()->subHours(3))->pluck('id');
        foreach ($ids as $id) {
            DB::table('platform_backups')->where('id', $id)->update(['status' => 'FAILED', 'error' => 'Pasaron 3 horas sin terminar.', 'finished_at' => now(), 'updated_at' => now()]);
        }
        DB::table('platform_backups')->where('verify_status', 'RUNNING')->where('updated_at', '<', now()->subHours(3))
            ->update(['verify_status' => 'FAILED', 'verification' => json_encode(['pasos' => [['paso' => 'Prueba', 'ok' => false, 'detalle' => 'Pasaron 3 horas sin terminar.']]]), 'updated_at' => now()]);

        return $ids->count();
    }

    /* ------------------------------------------------------------------ apoyo */

    private static function crear(string $origen, string $motivo, ?array $quien): string
    {
        return DB::transaction(function () use ($origen, $motivo, $quien) {
            DB::select("SELECT pg_advisory_xact_lock(hashtext('platform_backups'))");
            if (DB::table('platform_backups')->whereIn('status', ['QUEUED', 'RUNNING'])->where('updated_at', '>=', now()->subHours(3))->exists()) {
                RuleError::fail('RN-RSP-05', 'Ya hay un respaldo de la plataforma en curso: espera a que termine.');
            }
            $ultimo = DB::table('platform_backups')->orderByRaw('length(number) DESC, number DESC')->value('number');
            $numero = 'RES-'.str_pad((string) ((int) substr((string) $ultimo, 4) + 1), 4, '0', STR_PAD_LEFT);

            return DB::table('platform_backups')->insertGetId([
                'number' => $numero, 'origin' => $origen, 'status' => 'QUEUED', 'reason' => mb_substr(trim($motivo), 0, 300),
                'requested_by' => $quien['id'] ?? null, 'requested_by_name' => isset($quien['full_name']) ? mb_substr($quien['full_name'], 0, 120) : 'Sistema',
                'created_at' => now(), 'updated_at' => now(),
            ], 'id');
        });
    }

    private static function fila(string $id): object
    {
        $x = Str::isUuid($id) ? DB::table('platform_backups')->where('id', $id)->first() : null;

        return $x ?? abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
    }

    /** La parte pedida, solo si su ruta está dentro de la carpeta de respaldos (nunca otra ruta del disco). */
    private static function archivo(object $x, string $parte): ?array
    {
        if (! $x->folder || ! str_starts_with($x->folder, self::CARPETA.'/') || str_contains($x->folder, '..')) {
            return null;
        }
        foreach (json_decode($x->files ?? '[]', true) ?: [] as $f) {
            if (($f['parte'] ?? null) === $parte && preg_match('/^[A-Za-z0-9._-]+$/', (string) $f['archivo'])) {
                return $f + ['ruta' => $x->folder.'/'.$f['archivo']];
            }
        }

        return null;
    }

    private static function presentar(object $x, array $quien): array
    {
        $total = $x->db_bytes !== null ? (int) $x->db_bytes + (int) $x->files_bytes : null;

        return [
            'id' => $x->id, 'number' => $x->number, 'origin' => $x->origin, 'origin_name' => self::ORIGENES[$x->origin] ?? $x->origin,
            'status' => $x->status, 'status_name' => self::ESTADOS[$x->status] ?? $x->status, 'reason' => $x->reason, 'requested_by' => $x->requested_by_name,
            'created_at' => $x->created_at, 'started_at' => $x->started_at, 'finished_at' => $x->finished_at,
            'duracion_s' => $x->started_at && $x->finished_at ? max(0, \Illuminate\Support\Carbon::parse($x->started_at)->diffInSeconds($x->finished_at, true)) : null,
            'db_bytes' => $x->db_bytes !== null ? (int) $x->db_bytes : null, 'files_bytes' => $x->files_bytes !== null ? (int) $x->files_bytes : null, 'total_bytes' => $total,
            'database_size_bytes' => $x->database_size_bytes !== null ? (int) $x->database_size_bytes : null, 'tables_count' => $x->tables_count,
            'app_commit' => $x->app_commit ? substr($x->app_commit, 0, 7) : null,
            'verify_status' => $x->verify_status, 'verified_at' => $x->verified_at, 'descargas' => count(json_decode($x->downloads ?? '[]', true) ?: []),
            'puede_descargar' => $x->status === 'OK' && Consola::puede($quien, 'backup.download'),
            'puede_probar' => $x->status === 'OK' && $x->verify_status !== 'RUNNING' && Consola::puede($quien, 'backup.manage'),
        ];
    }

    /** El código de la app, como al ingresar (nunca el mismo paso dos veces). A quien desactivó su segundo factor no se le pide. */
    private static function confirmarCodigo(array $quien, string $codigo): void
    {
        $u = DB::table('platform_users')->where('id', $quien['id'])->first(['id', 'totp_secret', 'totp_last_step', 'twofa_enabled_at', 'twofa_disabled_at']);
        if ($u && $u->twofa_disabled_at && ! UsuariosPlataforma::tieneSegundoFactor((array) $u)) {
            return;
        }
        $digitos = preg_replace('/\D+/', '', $codigo);
        $paso = $u && $u->totp_secret && strlen($digitos) === 6
            ? Totp::verificar(Crypt::decryptString($u->totp_secret), $digitos, $u->totp_last_step !== null ? (int) $u->totp_last_step : null) : null;
        if ($paso === null) {
            Consola::bitacora('BACKUP_CODE_FAILED', $quien, ['entity' => 'platform_backups', 'reason' => 'Código de la app incorrecto al pedir una descarga']);
            throw ValidationException::withMessages(['codigo' => ['El código no es correcto o ya se usó. Escribe el que se ve ahora en tu app.']]);
        }
        DB::table('platform_users')->where('id', $u->id)->update(['totp_last_step' => $paso, 'updated_at' => now()]);
    }

    private static function basePrueba(): ?string
    {
        $b = trim((string) config('aycha.rsp_base_prueba'));
        $principal = (string) config('database.connections.pgsql_owner.database');

        return $b !== '' && $b !== $principal && preg_match('/^[a-z0-9_]{3,63}$/', $b) ? $b : null;
    }

    private static function contarEnPrueba(string $base, array $c): string
    {
        config(['database.connections.rsp_prueba' => array_merge($c, ['database' => $base])]);
        try {
            $db = DB::connection('rsp_prueba');
            // La copia restaurada conserva el FORCE: el dueño cuenta empresa por empresa, con su app.tenant_id.
            $empresas = array_map(fn ($x) => (string) $x->id, $db->select('SELECT id FROM tenants'));
            $n = function (string $t) use ($db, $empresas): int {
                $total = 0;
                foreach ($empresas as $id) {
                    $total += (int) $db->transaction(function () use ($db, $t, $id) {
                        $db->select("SELECT set_config('app.tenant_id', ?, true)", [$id]);

                        return $db->selectOne("SELECT count(*) AS n FROM {$t}")->n;
                    });
                }

                return $total;
            };

            return sprintf('%d empresas, %d usuarios, %d pedidos y %d comprobantes.', count($empresas), $n('users'), $n('sales_orders'), $n('sales_documents'));
        } catch (\Throwable $e) {
            return 'Se restauró, pero no se pudieron contar las filas: '.mb_substr($e->getMessage(), 0, 150);
        } finally {
            DB::purge('rsp_prueba');
        }
    }

    private static function commit(): ?string
    {
        try {
            $r = Process::timeout(10)->path(base_path())->run(['git', 'rev-parse', 'HEAD']);

            return $r->successful() && preg_match('/^[0-9a-f]{40}$/', trim($r->output())) ? trim($r->output()) : null;
        } catch (\Throwable) {
            return null;
        }
    }

    /** El error de un programa sin la contraseña ni rutas largas, corto. */
    private static function limpiarError(string $s): string
    {
        $pw = (string) config('database.connections.pgsql_owner.password');
        if ($pw !== '') {
            $s = str_replace($pw, '***', $s);
        }

        return mb_substr(trim(preg_replace('/\s+/', ' ', $s)), 0, 250) ?: 'sin detalle';
    }
}
