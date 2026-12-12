<?php

namespace App\Modulos\Ops\Services;

use App\Support\RuleError;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Términos del servicio y política de privacidad de GestionCarnica (de la plataforma). Cada cambio es una versión
 * nueva: la consola prepara un borrador (copia de la publicada), lo publica y la anterior queda reemplazada. Lo
 * publicado no se modifica (lo cuida la base); solo se marca como revisado por el abogado. La página muestra la
 * versión publicada, y el registro guarda cuál aceptó cada empresa, con fecha, IP y navegador.
 */
final class DocumentosLegales
{
    /** Dirección de la página => tipo. */
    public const TIPOS = ['terminos' => 'TERMS', 'privacidad' => 'PRIVACY'];

    public const NOMBRES = ['TERMS' => 'Términos del servicio', 'PRIVACY' => 'Política de privacidad'];

    public const ESTADOS = ['DRAFT' => 'Borrador', 'PUBLISHED' => 'Publicada', 'REPLACED' => 'Reemplazada'];

    /* ------------------------------------------------------------------ página pública y registro */

    /** La versión publicada de la página (terminos o privacidad), o null si no hay. */
    public static function publico(string $pagina): ?array
    {
        $tipo = self::TIPOS[$pagina] ?? null;
        $d = $tipo ? self::vigente($tipo) : null;

        return $d ? [
            'tipo' => $pagina, 'titulo' => $d->title, 'version' => (int) $d->version, 'body_html' => $d->body_html,
            'publicado' => $d->published_at, 'revisado' => (bool) $d->legal_reviewed,
        ] : null;
    }

    /**
     * Registro desde la página: guarda que se aceptaron los términos y la privacidad publicados en este momento.
     * Va dentro de la transacción del registro: si falta alguno publicado, no se registra.
     */
    public static function aceptarEnRegistro(string $signupId, string $email, ?string $ip, ?string $agente): void
    {
        $ahora = now();
        foreach (self::TIPOS as $tipo) {
            $d = self::vigente($tipo);
            if (! $d) {
                RuleError::fail('RN-OPS-LEG-01', 'El registro no está disponible en este momento. Escríbenos por WhatsApp y te ayudamos.');
            }
            DB::table('legal_acceptances')->insert([
                'document_id' => $d->id, 'kind' => $tipo, 'version' => $d->version, 'signup_id' => $signupId, 'email' => $email,
                'ip' => $ip ? mb_substr($ip, 0, 45) : null, 'user_agent' => $agente ? mb_substr($agente, 0, 200) : null,
                'context' => 'SIGNUP', 'accepted_at' => $ahora,
            ]);
        }
    }

    /* ------------------------------------------------------------------ consola */

    /** Las versiones de un tipo (la publicada, el borrador y las reemplazadas), con cuántas aceptaciones tuvo cada una. */
    public static function lista(string $tipo, array $quien): array
    {
        $tipo = self::tipo($tipo);
        $aceptaciones = DB::table('legal_acceptances')->where('kind', $tipo)->selectRaw('document_id, count(*) AS n')->groupBy('document_id')->pluck('n', 'document_id');
        $filas = DB::table('legal_documents as d')->leftJoin('platform_users as p', 'p.id', '=', 'd.published_by')->leftJoin('platform_users as r', 'r.id', '=', 'd.reviewed_by')
            ->where('d.kind', $tipo)->orderByDesc('d.version')
            ->get(['d.id', 'd.version', 'd.title', 'd.change_summary', 'd.status', 'd.legal_reviewed', 'd.reviewed_at', 'r.full_name as reviewed_by_name',
                'd.published_at', 'p.full_name as published_by_name', 'd.replaced_at', 'd.updated_at'])
            ->map(fn ($d) => [...(array) $d, 'version' => (int) $d->version, 'legal_reviewed' => (bool) $d->legal_reviewed,
                'estado' => self::ESTADOS[$d->status], 'aceptaciones' => (int) ($aceptaciones[$d->id] ?? 0)])->values();
        $vigente = $filas->firstWhere('status', 'PUBLISHED');

        return [
            'tipo' => $tipo, 'nombre' => self::NOMBRES[$tipo], 'pagina' => array_search($tipo, self::TIPOS, true),
            'data' => $filas,
            'vigente' => $vigente, 'borrador' => $filas->firstWhere('status', 'DRAFT'),
            'cifras' => ['versiones' => $filas->where('status', '<>', 'DRAFT')->count(), 'aceptaciones' => (int) $aceptaciones->sum(),
                'aceptaciones_vigente' => $vigente['aceptaciones'] ?? 0],
            'puede' => Consola::puede($quien, 'legal.manage'),
        ];
    }

    public static function ver(string $id): array
    {
        $d = self::buscar($id);

        return [
            'id' => $d->id, 'kind' => $d->kind, 'nombre' => self::NOMBRES[$d->kind], 'pagina' => array_search($d->kind, self::TIPOS, true),
            'version' => (int) $d->version, 'title' => $d->title, 'body_html' => $d->body_html, 'change_summary' => $d->change_summary,
            'status' => $d->status, 'estado' => self::ESTADOS[$d->status], 'legal_reviewed' => (bool) $d->legal_reviewed, 'reviewed_at' => $d->reviewed_at,
            'published_at' => $d->published_at, 'replaced_at' => $d->replaced_at, 'updated_at' => $d->updated_at, 'lock_version' => (int) $d->lock_version,
        ];
    }

    /** Nueva versión: un borrador con el texto de la publicada, para cambiarlo. Uno solo por tipo. */
    public static function nuevaVersion(string $tipo, array $quien): array
    {
        Consola::exigir($quien, 'legal.manage');
        $tipo = self::tipo($tipo);

        return DB::transaction(function () use ($tipo, $quien) {
            // Una a la vez por tipo (el número de versión sale del último).
            DB::select('SELECT pg_advisory_xact_lock(hashtext(?))', ["legal:{$tipo}"]);
            if ($b = DB::table('legal_documents')->where('kind', $tipo)->where('status', 'DRAFT')->value('id')) {
                return self::ver($b);
            }
            $base = self::vigente($tipo);
            $id = DB::table('legal_documents')->insertGetId([
                'kind' => $tipo, 'version' => (int) DB::table('legal_documents')->where('kind', $tipo)->max('version') + 1,
                'title' => $base->title ?? self::NOMBRES[$tipo], 'body_html' => $base->body_html ?? '', 'status' => 'DRAFT',
                'created_by' => $quien['id'], 'updated_by' => $quien['id'], 'created_at' => now(), 'updated_at' => now(),
            ], 'id');
            Consola::bitacora('LEGAL_DRAFT_CREATED', $quien, ['entity' => 'legal_documents', 'entity_id' => $id, 'detail' => ['documento' => self::NOMBRES[$tipo]]]);

            return self::ver($id);
        });
    }

    public static function editar(string $id, array $d, array $quien): array
    {
        Consola::exigir($quien, 'legal.manage');
        $doc = self::borrador($id);
        if (isset($d['lock_version']) && (int) $d['lock_version'] !== (int) $doc->lock_version) {
            abort(response()->json(['message' => 'Otra persona guardó este borrador mientras lo editabas. Recarga para ver su versión.', 'code' => 'STALE_VERSION'], 409));
        }
        DB::table('legal_documents')->where('id', $doc->id)->update([
            'title' => trim($d['title']), 'body_html' => Blog::limpiar((string) ($d['body_html'] ?? '')),
            'change_summary' => filled($d['change_summary'] ?? null) ? trim($d['change_summary']) : null,
            'lock_version' => $doc->lock_version + 1, 'updated_by' => $quien['id'], 'updated_at' => now(),
        ]);
        Consola::bitacora('LEGAL_DRAFT_UPDATED', $quien, ['entity' => 'legal_documents', 'entity_id' => $doc->id, 'detail' => ['documento' => self::NOMBRES[$doc->kind], 'version' => (int) $doc->version]]);

        return self::ver($doc->id);
    }

    /** Publica el borrador: pasa a ser la versión vigente y la anterior queda reemplazada. Su texto ya no cambia. */
    public static function publicar(string $id, bool $revisado, array $quien): array
    {
        Consola::exigir($quien, 'legal.manage');

        return DB::transaction(function () use ($id, $revisado, $quien) {
            $doc = self::borrador($id, true);
            DB::select('SELECT pg_advisory_xact_lock(hashtext(?))', ["legal:{$doc->kind}"]);
            $falta = array_filter([
                'body_html' => trim(strip_tags((string) $doc->body_html)) === '' ? 'Escribe el texto antes de publicar.' : null,
                'change_summary' => mb_strlen(trim((string) $doc->change_summary)) < 5 ? 'Escribe qué cambió en esta versión (al menos 5 caracteres) y guarda.' : null,
            ]);
            if ($falta) {
                throw ValidationException::withMessages(array_map(fn ($m) => [$m], $falta));
            }
            $ahora = now();
            $anterior = DB::table('legal_documents')->where('kind', $doc->kind)->where('status', 'PUBLISHED')->lockForUpdate()->first(['id', 'version']);
            if ($anterior) {
                DB::table('legal_documents')->where('id', $anterior->id)->update(['status' => 'REPLACED', 'replaced_at' => $ahora, 'updated_at' => $ahora]);
            }
            DB::table('legal_documents')->where('id', $doc->id)->update([
                'status' => 'PUBLISHED', 'published_at' => $ahora, 'published_by' => $quien['id'],
                'legal_reviewed' => $revisado, 'reviewed_at' => $revisado ? $ahora : null, 'reviewed_by' => $revisado ? $quien['id'] : null,
                'lock_version' => $doc->lock_version + 1, 'updated_by' => $quien['id'], 'updated_at' => $ahora,
            ]);
            Consola::bitacora('LEGAL_PUBLISHED', $quien, ['entity' => 'legal_documents', 'entity_id' => $doc->id, 'detail' => [
                'documento' => self::NOMBRES[$doc->kind], 'version' => (int) $doc->version, 'reemplaza' => $anterior ? (int) $anterior->version : null,
                'revisado' => $revisado, 'cambios' => $doc->change_summary]]);

            return self::ver($doc->id);
        });
    }

    /** El abogado ya revisó la versión publicada: la página deja de mostrar el aviso de borrador. No se deshace. */
    public static function marcarRevisado(string $id, array $quien): array
    {
        Consola::exigir($quien, 'legal.manage');
        $doc = self::buscar($id);
        if ($doc->status !== 'PUBLISHED') {
            RuleError::fail('RN-OPS-LEG-02', 'Solo se marca como revisada la versión publicada.');
        }
        if (! $doc->legal_reviewed) {
            DB::table('legal_documents')->where('id', $doc->id)->update(['legal_reviewed' => true, 'reviewed_at' => now(), 'reviewed_by' => $quien['id'], 'updated_at' => now()]);
            Consola::bitacora('LEGAL_REVIEWED', $quien, ['entity' => 'legal_documents', 'entity_id' => $doc->id, 'detail' => ['documento' => self::NOMBRES[$doc->kind], 'version' => (int) $doc->version]]);
        }

        return self::ver($doc->id);
    }

    public static function borrar(string $id, array $quien): void
    {
        Consola::exigir($quien, 'legal.manage');
        $doc = self::borrador($id);
        DB::table('legal_documents')->where('id', $doc->id)->delete();
        Consola::bitacora('LEGAL_DRAFT_DELETED', $quien, ['entity' => 'legal_documents', 'entity_id' => $doc->id, 'detail' => ['documento' => self::NOMBRES[$doc->kind], 'version' => (int) $doc->version]]);
    }

    /** Quién aceptó qué versión: correo, empresa, fecha, IP y navegador. Con buscador y por páginas (datos personales: solo quien administra los documentos). */
    public static function aceptaciones(string $tipo, array $f, array $quien): array
    {
        Consola::exigir($quien, 'legal.manage');
        $tipo = self::tipo($tipo);
        $q = trim((string) ($f['q'] ?? ''));
        $r = DB::table('legal_acceptances as a')->leftJoin('tenant_signups as s', 's.id', '=', 'a.signup_id')->leftJoin('tenants as t', 't.id', '=', 's.tenant_id')
            ->where('a.kind', $tipo)
            ->when(isset($f['version']), fn ($w) => $w->where('a.version', (int) $f['version']))
            ->when(mb_strlen($q) >= 2, function ($w) use ($q) {
                $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_strtolower($q)).'%';
                $w->where(fn ($x) => $x->whereRaw('lower(a.email) LIKE ?', [$like])->orWhereRaw('lower(s.trade_name) LIKE ?', [$like])->orWhereRaw('s.ruc LIKE ?', [$like]));
            })
            ->orderByDesc('a.accepted_at')
            ->select(['a.id', 'a.version', 'a.email', 'a.ip', 'a.user_agent', 'a.accepted_at', 's.trade_name', 's.ruc', 's.status as signup_status', 't.short as tenant_short'])
            ->paginate(min(100, max(10, (int) ($f['per_page'] ?? 15))), ['*'], 'page', max(1, (int) ($f['page'] ?? 1)));

        return ['data' => collect($r->items())->map(fn ($a) => [...(array) $a, 'version' => (int) $a->version])->values(),
            'meta' => ['current_page' => $r->currentPage(), 'last_page' => $r->lastPage(), 'total' => $r->total(), 'per_page' => $r->perPage()]];
    }

    /* ------------------------------------------------------------------ ayudas */

    private static function tipo(string $tipo): string
    {
        $t = self::TIPOS[$tipo] ?? (isset(self::NOMBRES[$tipo]) ? $tipo : null);
        if (! $t) {
            abort(404);
        }

        return $t;
    }

    private static function vigente(string $tipo): ?object
    {
        return DB::table('legal_documents')->where('kind', $tipo)->where('status', 'PUBLISHED')
            ->first(['id', 'kind', 'version', 'title', 'body_html', 'published_at', 'legal_reviewed']);
    }

    private static function buscar(string $id, bool $bloquear = false): object
    {
        $q = DB::table('legal_documents')->where('id', $id);

        return ($bloquear ? $q->lockForUpdate() : $q)->first() ?? abort(404);
    }

    private static function borrador(string $id, bool $bloquear = false): object
    {
        $d = self::buscar($id, $bloquear);
        if ($d->status !== 'DRAFT') {
            RuleError::fail('RN-OPS-LEG-03', 'Esta versión ya está publicada: su texto no se cambia. Crea una versión nueva.');
        }

        return $d;
    }
}
