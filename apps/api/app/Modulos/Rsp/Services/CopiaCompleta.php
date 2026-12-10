<?php

namespace App\Modulos\Rsp\Services;

use App\Models\User;
use App\Modulos\Aud\Services\Cambios;
use App\Modulos\Aud\Services\Exportaciones;
use App\Modulos\Ops\Services\Tickets;
use App\Modulos\Rsp\Jobs\GenerarCopiaCompleta;
use App\Modulos\Seg\Services\SegundoFactor;
use App\Support\Access;
use App\Support\Events;
use App\Support\Exportar;
use App\Support\Paginas;
use App\Support\Params;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * RSP-01 y RSP-02 · La copia completa de los datos de la empresa (respaldo a su propio equipo).
 *  - Se pide con motivo y confirmando la identidad: contraseña y, si la persona tiene segundo factor, un código de la app.
 *  - Trae todos los datos personales de la empresa: siempre la aprueba otra persona con el permiso de aprobar
 *    exportaciones (las mismas reglas de AUD-05). Solo hay una copia en curso a la vez.
 *  - Al aprobarla se arma en la cola: un ZIP con un CSV por tabla (solo las filas de la empresa, sin contraseñas,
 *    claves ni tokens), los archivos adjuntos guardados en el servidor, un resumen en Excel y un manifiesto con la
 *    huella SHA-256 de cada archivo.
 *  - Se descarga con el enlace firmado de AUD (solo quien la pidió, o gerencia y administración), que vence en
 *    rsp_full_copy_link_hours (24 h). Al vencer, el archivo se borra del servidor (rsp:vencer-copias).
 * La empresa nunca restaura por su cuenta: pide la restauración a soporte con un ticket.
 */
final class CopiaCompleta
{
    public const ORIGEN = 'RSP';

    public const REPORTE = 'full_copy';

    private const DISCO = 'local';

    /** Tablas que nunca salen: credenciales, sesiones, colas y cachés. */
    private const TABLAS_FUERA = '/(token|session|secret|recovery|password|cache|jobs|job_batches|migrations)/i';

    /** Columnas que nunca salen: contraseñas, secretos, claves cifradas, huellas de códigos y rutas internas. */
    private const COLUMNAS_FUERA = '/(password|secret|token|totp|_enc$|_hash$|api_key|recovery|storage_key|signing_key|private_key)/i';

    /** Cifras de la cabecera: lo que la persona reconoce de sus datos. */
    private const AREAS = [
        'customers' => 'Clientes', 'sales_orders' => 'Pedidos', 'sales_documents' => 'Comprobantes', 'payments' => 'Cobros',
        'products' => 'Productos', 'employees' => 'Trabajadores', 'file_attachments' => 'Archivos adjuntos',
    ];

    public static function horasEnlace(): int
    {
        return max(1, min(168, (int) (Params::get('rsp_full_copy_link_hours') ?? 24)));
    }

    /** Tope de los archivos adjuntos dentro de la copia; los que no caben quedan listados en el manifiesto. */
    public static function topeArchivosMb(): int
    {
        return max(0, (int) (Params::get('rsp_full_copy_files_max_mb') ?? 1024));
    }

    /* ------------------------------------------------------------------ RSP-01 */

    public static function resumen(User $quien): array
    {
        $areas = [];
        foreach (self::AREAS as $tabla => $nombre) {
            $q = DB::table($tabla);
            if ($tabla === 'file_attachments') {
                $q->where('status', 'ACTIVE');
            }
            $areas[] = ['nombre' => $nombre, 'registros' => (int) $q->count()];
        }
        $copias = DB::table('data_exports')->where('source_module', self::ORIGEN);
        $enCurso = (clone $copias)->whereIn('status', ['PENDING_APPROVAL', 'GENERATING'])->orderByDesc('requested_at')->first();
        $ultimaDescargada = (clone $copias)->whereRaw("jsonb_array_length(downloads) > 0")->orderByDesc('updated_at')->first();
        $lista = (clone $copias)->where('status', 'READY')->where('link_expires_at', '>', now())->orderByDesc('requested_at')->first();

        return [
            'areas' => $areas,
            'en_curso' => $enCurso ? self::presentar($enCurso, $quien) : null,
            'lista' => $lista ? self::presentar($lista, $quien) : null,
            'ultima_descarga' => $ultimaDescargada ? (collect(json_decode($ultimaDescargada->downloads, true) ?: [])->last()['at'] ?? null) : null,
            'horas_enlace' => self::horasEnlace(),
            // Solo la fecha del último respaldo correcto de la plataforma (nunca tamaños ni archivos de la base compartida).
            'respaldo_plataforma' => RespaldosPlataforma::ultimoCorrecto(),
            'segundo_factor' => SegundoFactor::tiene($quien),
            'puede' => [
                'pedir' => Access::can($quien, 'plt.full_copy.request'),
                'aprobar' => Access::can($quien, 'aud.export.approve'),
                'restauracion' => Access::can($quien, 'plt.full_copy.request') && Access::can($quien, 'ops.ticket.create'),
            ],
        ];
    }

    /** Pide la copia: motivo, contraseña y (si lo tiene) código del segundo factor. Queda por aprobar. */
    public static function solicitar(string $motivo, string $clave, ?string $codigo, User $quien): array
    {
        if (mb_strlen(trim($motivo)) < 10) {
            RuleError::fail('RN-RSP-01', 'Indica para qué necesitas la copia (al menos 10 caracteres).');
        }
        if (! $quien->password || ! Hash::check($clave, $quien->password)) {
            throw ValidationException::withMessages(['password' => ['La contraseña no es correcta.']]);
        }
        if (SegundoFactor::tiene($quien)) {
            if (! $codigo) {
                throw ValidationException::withMessages(['codigo' => ['Escribe el código de tu app autenticadora.']]);
            }
            SegundoFactor::confirmar($quien, $codigo);
        }

        return DB::transaction(function () use ($motivo, $quien) {
            // Una sola copia en curso por empresa, aunque dos personas la pidan a la vez.
            DB::select("SELECT pg_advisory_xact_lock(hashtext('rsp_full_copy:' || coalesce(app_tenant_id()::text, '')))");
            if (DB::table('data_exports')->where('source_module', self::ORIGEN)->whereIn('status', ['PENDING_APPROVAL', 'GENERATING'])->exists()) {
                RuleError::fail('RN-RSP-02', 'Ya hay una copia completa en curso: espera a que se apruebe o se rechace antes de pedir otra.');
            }
            $numero = self::siguienteNumero();
            $ahora = now();
            $id = DB::table('data_exports')->insertGetId([
                'number' => $numero, 'format' => 'ZIP', 'downloads' => '[]', 'file_name' => "{$numero}-copia-completa.zip",
                'watermark' => mb_substr("{$quien->name} · ".$ahora->copy()->setTimezone('America/Lima')->format('d/m/Y H:i')." · {$numero}", 0, 255),
                'source_module' => self::ORIGEN, 'report' => self::REPORTE, 'report_name' => 'Copia completa de los datos de la empresa',
                'filters' => '{}', 'rows_count' => 0, 'contains_personal_data' => true, 'reason' => mb_substr(trim($motivo), 0, 300),
                'status' => 'PENDING_APPROVAL', 'requested_by_id' => $quien->id, 'requested_by' => mb_substr($quien->name, 0, 120),
                'requested_role' => mb_substr((string) (Access::for($quien)['roles'][0] ?? $quien->role ?? ''), 0, 40),
                'requested_at' => $ahora, 'created_at' => $ahora, 'updated_at' => $ahora,
            ], 'id');
            Events::emit('export.requested', 'data_exports', $id, ['number' => $numero, 'personal' => true, 'full_copy' => true, 'by' => $quien->id]);
            self::avisar($id, $quien, "Copia completa {$numero} por aprobar", "{$quien->name} pidió la copia completa de los datos de la empresa: ".trim($motivo), 'APPROVALS', 'info', '/respaldos/copias?estado=PENDING_APPROVAL');

            return self::ver($id, $quien);
        });
    }

    /** Aprobar la copia: las reglas de AUD-05 (otra persona, con el permiso) y el archivo se arma en la cola. */
    public static function aprobar(string $id, User $quien): array
    {
        self::fila($id);
        Exportaciones::aprobar($id, $quien);

        return self::ver($id, $quien);
    }

    public static function rechazar(string $id, string $motivo, User $quien): array
    {
        self::fila($id);
        Exportaciones::rechazar($id, $motivo, $quien);

        return self::ver($id, $quien);
    }

    /** Lo llama Exportaciones al aprobar una copia completa: queda preparándose y la cola la arma. */
    public static function encolar(string $id): void
    {
        DB::table('data_exports')->where('id', $id)->update(['status' => 'GENERATING', 'updated_at' => now()]);
        GenerarCopiaCompleta::dispatch(TenantContext::id(), $id)->afterCommit();
    }

    public static function enlace(string $id, User $quien): array
    {
        $x = self::fila($id);
        match ($x->status) {
            'PENDING_APPROVAL' => RuleError::fail('RN-RSP-03', "La copia {$x->number} todavía espera la aprobación de otra persona."),
            'GENERATING' => RuleError::fail('RN-RSP-03', "La copia {$x->number} se está preparando: te avisamos cuando esté lista."),
            'FAILED' => RuleError::fail('RN-RSP-03', "La copia {$x->number} no se pudo preparar: pídela de nuevo."),
            default => null,
        };

        return Exportaciones::enlace($id, $quien);
    }

    /** Pedir una restauración: un ticket a soporte con la fecha y lo que hay que recuperar. */
    public static function pedirRestauracion(array $d, User $quien): array
    {
        if (! Access::can($quien, 'ops.ticket.create')) {
            RuleError::fail('RN-RSP-04', 'Tu rol no abre tickets de soporte: pide a quien administra el sistema que solicite la restauración.');
        }
        $fecha = Carbon::parse($d['fecha'], 'America/Lima');
        if ($fecha->isFuture()) {
            RuleError::fail('RN-RSP-04', 'La fecha a la que quieres volver no puede ser futura.');
        }
        $detalle = "Pedido de restauración de datos.\n\n"
            ."Fecha y hora a la que se quiere volver: {$fecha->format('d/m/Y H:i')}\n"
            .'Qué recuperar: '.trim($d['alcance'])."\n\n"
            .'Motivo: '.trim($d['motivo'])."\n\n"
            ."Pedido por {$quien->name} desde Respaldos y mantenimiento.";
        $ticket = Tickets::abrir($quien, ['subject' => 'Restaurar datos al '.$fecha->format('d/m/Y H:i'), 'description' => mb_substr($detalle, 0, 5000),
            'category' => 'OTHER', 'priority' => 'HIGH']);
        Events::emit('restore.requested', 'support_tickets', $ticket['id'] ?? null, ['by' => $quien->id, 'date' => $fecha->toIso8601String()]);

        return $ticket;
    }

    /* ------------------------------------------------------------------ RSP-02 */

    public static function lista(array $f, User $quien): array
    {
        $q = DB::table('data_exports')->where('source_module', self::ORIGEN);
        if (! self::veTodas($quien)) {
            $q->where(fn ($w) => $w->where('requested_by_id', $quien->id)
                ->when(Access::can($quien, 'aud.export.approve'), fn ($x) => $x->orWhere('status', 'PENDING_APPROVAL')));
        }
        if (! empty($f['estado'])) {
            match ($f['estado']) {
                'EXPIRED' => $q->where(fn ($w) => $w->where('status', 'EXPIRED')->orWhere(fn ($x) => $x->where('status', 'READY')->where('link_expires_at', '<', now()))),
                'READY' => $q->where('status', 'READY')->where('link_expires_at', '>=', now()),
                default => $q->where('status', $f['estado']),
            };
        }
        if (! empty($f['desde'])) {
            $q->whereRaw("(requested_at AT TIME ZONE 'America/Lima')::date >= ?", [$f['desde']]);
        }
        if (! empty($f['hasta'])) {
            $q->whereRaw("(requested_at AT TIME ZONE 'America/Lima')::date <= ?", [$f['hasta']]);
        }
        $t = trim((string) ($f['search'] ?? ''));
        if (mb_strlen($t) >= 2) {
            $p = '%'.addcslashes($t, '%_\\').'%';
            $q->where(fn ($w) => $w->where('number', 'ilike', $p)->orWhere('requested_by', 'ilike', $p)->orWhere('approved_by', 'ilike', $p)->orWhere('reason', 'ilike', $p));
        }
        $q->orderByDesc('requested_at');
        Paginas::ordenar($q, ['number' => 'number', 'requested_at' => 'requested_at', 'requested_by' => 'requested_by', 'status' => 'status', 'size_bytes' => 'size_bytes'], 'id', $f);

        $c = DB::table('data_exports')->where('source_module', self::ORIGEN)->selectRaw("
            count(*) FILTER (WHERE status = 'PENDING_APPROVAL') AS por_aprobar,
            count(*) FILTER (WHERE status = 'GENERATING') AS preparando,
            count(*) FILTER (WHERE status = 'READY' AND link_expires_at >= now()) AS listas,
            count(*) FILTER (WHERE jsonb_array_length(downloads) > 0) AS descargadas")->first();

        return Paginas::de($q, fn ($x) => self::presentar($x, $quien), $f) + [
            'cifras' => ['por_aprobar' => (int) $c->por_aprobar, 'preparando' => (int) $c->preparando, 'listas' => (int) $c->listas, 'descargadas' => (int) $c->descargadas],
            'estados' => self::estados(), 'horas_enlace' => self::horasEnlace(),
        ];
    }

    public static function ver(string $id, User $quien): array
    {
        $x = self::fila($id);
        if ($x->requested_by_id !== $quien->id && ! self::veTodas($quien) && ! ($x->status === 'PENDING_APPROVAL' && Access::can($quien, 'aud.export.approve'))) {
            abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        }
        $manifiesto = json_decode($x->filters ?? '{}', true) ?: [];

        return self::presentar($x, $quien) + [
            'descargas_detalle' => json_decode($x->downloads ?? '[]', true) ?: [],
            'tablas' => (int) ($manifiesto['tablas'] ?? 0), 'archivos' => (int) ($manifiesto['archivos'] ?? 0),
            'archivos_fuera' => (int) ($manifiesto['archivos_fuera'] ?? 0), 'reject_reason' => $x->reject_reason, 'rejected_by' => $x->rejected_by,
        ];
    }

    public static function estados(): array
    {
        return ['PENDING_APPROVAL' => 'Por aprobar', 'GENERATING' => 'Preparando', 'READY' => 'Lista para descargar', 'REJECTED' => 'Rechazada',
            'EXPIRED' => 'Vencida', 'FAILED' => 'No se pudo preparar'];
    }

    /* ------------------------------------------------------------------ la cola */

    /**
     * Arma el ZIP (lo llama la cola, con la empresa ya puesta). Solo lee las filas de la empresa: el RLS las filtra y
     * además se pide tenant_id de la empresa en cada consulta. Devuelve lo que guardó.
     */
    public static function generar(string $id): array
    {
        $x = self::fila($id);
        if ($x->status !== 'GENERATING') {
            return ['omitida' => $x->status];
        }
        $empresa = TenantContext::id();
        $quien = User::find($x->requested_by_id);
        $dir = storage_path('app/tmp/rsp-'.Str::uuid());
        @mkdir($dir, 0700, true);
        $zipRuta = "{$dir}/copia.zip";
        $zip = new \ZipArchive;
        if ($zip->open($zipRuta, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException('No se pudo crear el archivo de la copia.');
        }
        try {
            $tablas = [];
            $usados = [];
            foreach (self::tablasDeLaEmpresa() as $tabla => $columnas) {
                $nombre = self::nombreArchivo($tabla, $usados);
                $csv = "{$dir}/{$nombre}.csv";
                $filas = self::volcar($tabla, $columnas, $empresa, $csv);
                $zip->addFile($csv, "datos/{$nombre}.csv");
                $tablas[] = ['tabla' => $tabla, 'nombre' => Cambios::nombreTabla($tabla), 'archivo' => "datos/{$nombre}.csv", 'filas' => $filas,
                    'columnas' => count($columnas), 'sha256' => hash_file('sha256', $csv)];
            }
            [$archivos, $fuera] = self::adjuntos($zip);
            $totalFilas = array_sum(array_column($tablas, 'filas'));

            $resumen = "{$dir}/resumen.xlsx";
            $libro = Exportar::libro('Copia completa de los datos', $quien)
                ->hoja('Tablas', columnas: [['titulo' => 'Datos', 'ancho' => 34], ['titulo' => 'Archivo', 'ancho' => 40], ['titulo' => 'Filas', 'ancho' => 12, 'tipo' => 'numero'],
                    ['titulo' => 'Huella SHA-256', 'ancho' => 66]],
                    filas: array_map(fn ($t) => [$t['nombre'], $t['archivo'], $t['filas'], $t['sha256']], $tablas),
                    descripcion: "Copia {$x->number} · motivo: {$x->reason}", resumen: ['Tablas' => count($tablas), 'Filas' => $totalFilas, 'Archivos adjuntos' => count($archivos)],
                    notas: 'Contiene datos personales: uso interno de la empresa, Ley 29733 de Protección de Datos Personales. Los CSV están en UTF-8; las contraseñas, claves y tokens no se incluyen.');
            $tmpDisco = 'tmp/rsp-'.basename($dir).'-resumen.xlsx';
            $libro->guardar(self::DISCO, $tmpDisco);
            copy(Storage::disk(self::DISCO)->path($tmpDisco), $resumen);
            Storage::disk(self::DISCO)->delete($tmpDisco);
            $zip->addFile($resumen, 'resumen.xlsx');

            $manifiesto = [
                'aplicacion' => 'GestionCarnica', 'copia' => $x->number, 'empresa' => TenantContext::tenant()['name'] ?? null,
                'generada' => now('America/Lima')->toIso8601String(), 'pedida_por' => $x->requested_by, 'aprobada_por' => $x->approved_by, 'motivo' => $x->reason,
                'tablas' => $tablas, 'archivos' => $archivos, 'archivos_no_incluidos' => $fuera,
                'nota' => 'Cada CSV trae solo los datos de la empresa. No incluye contraseñas, claves, tokens ni sesiones.',
            ];
            $zip->addFromString('manifiesto.json', json_encode($manifiesto, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR));
            $zip->addFromString('LEEME.txt', self::leeme($x->number, count($tablas), count($archivos), count($fuera)));
            if (! $zip->close()) {
                throw new \RuntimeException('No se pudo cerrar el archivo de la copia.');
            }

            $ruta = 'exportaciones/'.$empresa.'/'.$x->number.'.zip';
            Storage::disk(self::DISCO)->putFileAs(dirname($ruta), new \Illuminate\Http\File($zipRuta), basename($ruta));
            $sha = hash_file('sha256', $zipRuta);
            $bytes = (int) filesize($zipRuta);
            $vence = now()->addHours(self::horasEnlace());
            DB::table('data_exports')->where('id', $id)->update([
                'status' => 'READY', 'storage_key' => $ruta, 'sha256' => $sha, 'size_bytes' => $bytes, 'rows_count' => min($totalFilas, 2147483647),
                'filters' => json_encode(['tablas' => count($tablas), 'archivos' => count($archivos), 'archivos_fuera' => count($fuera)]),
                'link_expires_at' => $vence, 'updated_at' => now(),
            ]);
            Events::emit('export.ready', 'data_exports', $id, ['number' => $x->number, 'full_copy' => true]);
            self::notificar($x->requested_by_id, "Copia completa {$x->number} lista", 'Descárgala antes del '.$vence->copy()->setTimezone('America/Lima')->format('d/m/Y H:i').'.', 'ok');

            return ['tablas' => count($tablas), 'filas' => $totalFilas, 'archivos' => count($archivos), 'bytes' => $bytes];
        } finally {
            self::borrarDirectorio($dir);
        }
    }

    /** Si la cola no pudo armarla: queda como fallida y se avisa a quien la pidió. */
    public static function fallo(string $id, string $error): void
    {
        $x = DB::table('data_exports')->where('id', $id)->first();
        if (! $x || $x->status !== 'GENERATING') {
            return;
        }
        DB::table('data_exports')->where('id', $id)->update(['status' => 'FAILED', 'updated_at' => now()]);
        Events::emit('export.failed', 'data_exports', $id, ['number' => $x->number, 'error' => mb_substr($error, 0, 300)]);
        self::notificar($x->requested_by_id, "No se pudo preparar la copia {$x->number}", 'Vuelve a pedirla. Si se repite, avisa a soporte.', 'warn');
    }

    /** rsp:vencer-copias: las copias vencidas se borran del servidor; las que llevan horas preparándose, fallan. */
    public static function vencer(): array
    {
        $vencidas = 0;
        foreach (DB::table('data_exports')->where('source_module', self::ORIGEN)->whereIn('status', ['READY', 'EXPIRED'])
            ->whereNotNull('storage_key')->where('link_expires_at', '<', now())->get(['id', 'storage_key']) as $x) {
            Storage::disk(self::DISCO)->delete($x->storage_key);
            DB::table('data_exports')->where('id', $x->id)->update(['status' => 'EXPIRED', 'storage_key' => null, 'updated_at' => now()]);
            $vencidas++;
        }
        $trabadas = 0;
        foreach (DB::table('data_exports')->where('source_module', self::ORIGEN)->where('status', 'GENERATING')
            ->where('updated_at', '<', now()->subHours(6))->pluck('id') as $id) {
            self::fallo($id, 'Pasaron 6 horas sin terminar.');
            $trabadas++;
        }

        return [$vencidas, $trabadas];
    }

    /* ------------------------------------------------------------------ apoyo */

    private static function fila(string $id): object
    {
        $x = Str::isUuid($id) ? DB::table('data_exports')->where('id', $id)->where('source_module', self::ORIGEN)->first() : null;

        return $x ?? abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
    }

    private static function veTodas(User $quien): bool
    {
        return (bool) array_intersect(Access::for($quien)['roles'], Exportaciones::VEN_TODAS);
    }

    private static function presentar(object $x, User $quien): array
    {
        $vencida = $x->status === 'EXPIRED' || ($x->status === 'READY' && $x->link_expires_at && now()->gt($x->link_expires_at));
        $estado = $vencida ? 'EXPIRED' : $x->status;
        $descargas = json_decode($x->downloads ?? '[]', true) ?: [];
        $descargaOtras = (bool) array_intersect(Access::for($quien)['roles'], Exportaciones::DESCARGAN_OTRAS);

        return [
            'id' => $x->id, 'number' => $x->number, 'requested_at' => $x->requested_at, 'requested_by' => $x->requested_by, 'reason' => $x->reason,
            'status' => $estado, 'status_name' => self::estados()[$estado] ?? $estado, 'approved_by' => $x->approved_by, 'approved_at' => $x->approved_at,
            'link_expires_at' => $x->link_expires_at, 'size_bytes' => $x->size_bytes !== null ? (int) $x->size_bytes : null, 'sha256' => $x->sha256,
            'filas' => (int) $x->rows_count, 'descargas' => count($descargas), 'ultima_descarga' => end($descargas)['at'] ?? null, 'mia' => $x->requested_by_id === $quien->id,
            'puede_aprobar' => $estado === 'PENDING_APPROVAL' && $x->requested_by_id !== $quien->id && Access::can($quien, 'aud.export.approve'),
            'puede_descargar' => $estado === 'READY' && (bool) $x->storage_key && ($x->requested_by_id === $quien->id || $descargaOtras),
        ];
    }

    /** Tablas con datos de empresas (columna tenant_id) y sus columnas que sí salen, en orden. */
    private static function tablasDeLaEmpresa(): array
    {
        $filas = DB::select("
            SELECT c.table_name, c.column_name
            FROM information_schema.columns c
            JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
            WHERE c.table_schema = 'public'
              AND EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = c.table_schema AND k.table_name = c.table_name AND k.column_name = 'tenant_id')
            ORDER BY c.table_name, c.ordinal_position");
        $out = [];
        foreach ($filas as $f) {
            if (preg_match(self::TABLAS_FUERA, $f->table_name) || preg_match(self::COLUMNAS_FUERA, $f->column_name) || $f->column_name === 'tenant_id') {
                continue;
            }
            $out[$f->table_name][] = $f->column_name;
        }

        return $out;
    }

    /** Escribe la tabla en un CSV (UTF-8 con BOM) por partes, para no cargarla entera en memoria. Devuelve las filas. */
    private static function volcar(string $tabla, array $columnas, string $empresa, string $destino): int
    {
        $h = fopen($destino, 'wb');
        fwrite($h, "\xEF\xBB\xBF");
        fputcsv($h, $columnas, ',', '"', '');
        $sel = implode(', ', array_map(fn ($c) => '"'.str_replace('"', '""', $c).'"', $columnas));
        $tablaSql = '"'.str_replace('"', '""', $tabla).'"';
        $orden = in_array('id', $columnas, true) ? '"id"' : '1';
        $n = 0;
        $desde = 0;
        do {
            $lote = DB::select("SELECT {$sel} FROM {$tablaSql} WHERE tenant_id = ? ORDER BY {$orden} LIMIT 2000 OFFSET {$desde}", [$empresa]);
            foreach ($lote as $r) {
                fputcsv($h, array_map(self::celda(...), array_values((array) $r)), ',', '"', '');
                $n++;
            }
            $desde += 2000;
        } while (count($lote) === 2000);
        fclose($h);

        return $n;
    }

    /** Valor de una celda: texto plano; lo que empieza como fórmula lleva un apóstrofo para que Excel no lo ejecute. */
    private static function celda(mixed $v): string
    {
        if ($v === null) {
            return '';
        }
        if (is_bool($v)) {
            return $v ? 'true' : 'false';
        }
        $s = (string) $v;

        return preg_match('/^[=+@\t\r]|^-[^0-9.]/', $s) ? "'".$s : $s;
    }

    /** Los adjuntos vigentes guardados en el servidor, hasta el tope. Los del bucket externo o los que no caben, se listan. */
    private static function adjuntos(\ZipArchive $zip): array
    {
        $tope = self::topeArchivosMb() * 1024 * 1024;
        $usado = 0;
        $dentro = [];
        $fuera = [];
        foreach (DB::table('file_attachments')->where('status', 'ACTIVE')->orderBy('uploaded_at')->get(['id', 'entity', 'file_name', 'size_bytes', 'sha256', 'storage_key']) as $a) {
            $ruta = str_starts_with((string) $a->storage_key, 'local://') ? substr($a->storage_key, 8) : null;
            $nombre = Str::limit(preg_replace('/[^\pL\pN._ -]+/u', '_', (string) $a->file_name), 80, '');
            if (! $ruta || ! Storage::disk(self::DISCO)->exists($ruta)) {
                $fuera[] = ['archivo' => $a->file_name, 'motivo' => 'No está guardado en este servidor'];
                continue;
            }
            $bytes = (int) $a->size_bytes;
            if ($usado + $bytes > $tope) {
                $fuera[] = ['archivo' => $a->file_name, 'motivo' => 'Pasa el tope de archivos de la copia'];
                continue;
            }
            $enZip = 'archivos/'.($a->entity ?: 'sueltos').'/'.substr($a->id, 0, 8).'-'.$nombre;
            $zip->addFile(Storage::disk(self::DISCO)->path($ruta), $enZip);
            $usado += $bytes;
            $dentro[] = ['archivo' => $enZip, 'nombre' => $a->file_name, 'bytes' => $bytes, 'sha256' => $a->sha256];
        }

        return [$dentro, $fuera];
    }

    /** Nombre legible del CSV (clientes, pedidos…), sin repetir. */
    private static function nombreArchivo(string $tabla, array &$usados): string
    {
        $base = Str::slug(Cambios::nombreTabla($tabla), '-') ?: $tabla;
        $nombre = $base;
        for ($i = 2; isset($usados[$nombre]); $i++) {
            $nombre = "{$base}-{$i}";
        }
        $usados[$nombre] = true;

        return $nombre;
    }

    private static function leeme(string $numero, int $tablas, int $archivos, int $fuera): string
    {
        return "Copia completa de los datos de la empresa · {$numero}\r\n\r\n"
            ."- datos/: un archivo CSV (UTF-8) por cada tabla ({$tablas}). Se abren con Excel o cualquier hoja de cálculo.\r\n"
            ."- archivos/: los archivos adjuntos ({$archivos})".($fuera ? "; {$fuera} no se incluyeron (ver manifiesto.json)" : '').".\r\n"
            ."- resumen.xlsx: la lista de tablas con sus filas y la huella de cada archivo.\r\n"
            ."- manifiesto.json: el mismo detalle para sistemas.\r\n\r\n"
            ."No incluye contraseñas, claves, tokens ni sesiones. Contiene datos personales: guárdala en un lugar seguro (Ley 29733).\r\n";
    }

    private static function avisar(string $id, User $quien, string $titulo, string $cuerpo, string $tipo, string $tono, string $href): void
    {
        $roles = DB::table('role_permissions as rp')->join('permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('p.code', 'aud.export.approve')->pluck('rp.role_id')->merge(DB::table('roles')->where('code', 'GERENTE')->pluck('id'))->unique()->all();
        $personas = DB::table('users as u')->join('user_roles as ur', 'ur.user_id', '=', 'u.id')->whereIn('ur.role_id', $roles)->where('u.status', 'ACTIVE')
            ->where('u.id', '<>', $quien->id)->distinct()->pluck('u.id');
        foreach ($personas as $p) {
            DB::table('notifications')->insert(['user_id' => $p, 'module' => 'AUD', 'tone' => $tono, 'severity' => 'INFO', 'type' => $tipo, 'at' => now(),
                'title' => $titulo, 'body' => mb_substr($cuerpo, 0, 1000), 'ref' => json_encode(['href' => $href])]);
        }
    }

    private static function notificar(string $usuario, string $titulo, string $cuerpo, string $tono): void
    {
        DB::table('notifications')->insert(['user_id' => $usuario, 'module' => 'AUD', 'tone' => $tono, 'severity' => $tono === 'ok' ? 'OK' : 'WARNING',
            'type' => 'EXPORTS', 'at' => now(), 'title' => $titulo, 'body' => $cuerpo, 'ref' => json_encode(['href' => '/respaldos/copias'])]);
    }

    /** CPC-0001: numeración propia de las copias, con bloqueo hasta el fin de la transacción. */
    private static function siguienteNumero(): string
    {
        DB::select("SELECT pg_advisory_xact_lock(hashtext('data_exports:' || coalesce(app_tenant_id()::text, '')))");
        $ultimo = DB::table('data_exports')->where('number', '~', '^CPC-[0-9]+$')->orderByRaw('length(number) DESC, number DESC')->value('number');

        return 'CPC-'.str_pad((string) ((int) substr((string) $ultimo, 4) + 1), 4, '0', STR_PAD_LEFT);
    }

    private static function borrarDirectorio(string $dir): void
    {
        if (! is_dir($dir)) {
            return;
        }
        foreach (scandir($dir) ?: [] as $f) {
            if ($f !== '.' && $f !== '..') {
                @unlink("{$dir}/{$f}");
            }
        }
        @rmdir($dir);
    }
}
