<?php

namespace App\Modulos\Ops\Services;

use App\Support\RuleError;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Blog de la página de GestionCarnica (como en erp-saas): la consola escribe, publica (o programa) y despublica; la página
 * lee solo lo publicado. El HTML del editor se limpia en el servidor (solo etiquetas de texto, enlaces http(s) y las
 * imágenes subidas al blog). Toda acción queda en la bitácora de la consola.
 */
final class Blog
{
    public const DISK = 'local';

    public const DIR = 'blog';

    public const ESTADOS = ['DRAFT' => 'Borrador', 'SCHEDULED' => 'Programado', 'PUBLISHED' => 'Publicado'];

    private const ETIQUETAS = [
        'p' => [], 'h2' => [], 'h3' => [], 'strong' => [], 'em' => [], 'u' => [], 's' => [], 'code' => [], 'pre' => [],
        'blockquote' => [], 'ul' => [], 'ol' => [], 'li' => [], 'br' => [], 'hr' => [], 'a' => ['href'], 'img' => ['src', 'alt'],
    ];

    private const CAMPOS = ['id', 'slug', 'title', 'excerpt', 'category', 'cover_image', 'cover_alt', 'body_html', 'author_name', 'author_role', 'faqs', 'seo_title',
        'seo_description', 'featured', 'reading_minutes', 'status', 'published_at', 'lock_version', 'created_at', 'updated_at'];

    /* ------------------------------------------------------------------ consola */

    public static function lista(array $quien): array
    {
        $posts = DB::table('blog_posts')->orderByRaw("CASE WHEN status = 'DRAFT' THEN 0 ELSE 1 END")->orderByDesc('published_at')->orderByDesc('updated_at')
            ->get(['id', 'slug', 'title', 'excerpt', 'category', 'cover_image', 'author_name', 'featured', 'reading_minutes', 'status', 'published_at', 'updated_at']);
        $filas = $posts->map(fn ($p) => self::fila($p))->values();

        return [
            'data' => $filas,
            'categorias' => $posts->pluck('category')->filter()->unique()->sort()->values(),
            'cifras' => ['total' => $filas->count(), 'publicados' => $filas->where('status', 'PUBLISHED')->count(), 'programados' => $filas->where('status', 'SCHEDULED')->count(),
                'borradores' => $filas->where('status', 'DRAFT')->count(), 'suscriptores' => DB::table('newsletter_subscribers')->whereNull('unsubscribed_at')->count()],
            'estados' => self::ESTADOS,
            'puede' => Consola::puede($quien, 'blog.manage'),
        ];
    }

    public static function ver(string $id): array
    {
        return self::fila(self::buscar($id), true);
    }

    public static function crear(array $d, array $quien): array
    {
        Consola::exigir($quien, 'blog.manage');
        self::slugLibre($d['slug'] ?? null);
        $id = (string) Str::uuid();
        DB::table('blog_posts')->insert(['id' => $id, 'slug' => $d['slug'] ?? self::slug($d['title']), ...self::datos($d),
            'status' => 'DRAFT', 'created_by' => $quien['id'], 'updated_by' => $quien['id'], 'created_at' => now(), 'updated_at' => now()]);
        Consola::bitacora('BLOG_POST_CREATED', $quien, ['entity' => 'blog_posts', 'entity_id' => $id, 'detail' => ['title' => $d['title']]]);

        return self::ver($id);
    }

    public static function editar(string $id, array $d, array $quien): array
    {
        Consola::exigir($quien, 'blog.manage');
        $p = self::buscar($id);
        self::slugLibre($d['slug'] ?? null, $p->id);
        // Otra persona lo guardó mientras se editaba: no se pisan sus cambios.
        if (isset($d['lock_version']) && (int) $d['lock_version'] !== (int) $p->lock_version) {
            abort(response()->json(['message' => 'Otra persona guardó este artículo mientras lo editabas. Recarga para ver su versión.', 'code' => 'STALE_VERSION'], 409));
        }
        DB::table('blog_posts')->where('id', $p->id)->update(['slug' => $d['slug'] ?? $p->slug, ...self::datos($d),
            'lock_version' => $p->lock_version + 1, 'updated_by' => $quien['id'], 'updated_at' => now()]);
        Consola::bitacora('BLOG_POST_UPDATED', $quien, ['entity' => 'blog_posts', 'entity_id' => $p->id, 'detail' => ['title' => $d['title']]]);

        return self::ver($p->id);
    }

    /** Publicar ahora o programar para una fecha (aparece en la página desde esa fecha). */
    public static function publicar(string $id, ?string $fecha, array $quien): array
    {
        Consola::exigir($quien, 'blog.manage');
        $p = self::buscar($id);
        $falta = array_keys(array_filter(['excerpt' => trim((string) $p->excerpt) === '', 'body_html' => trim(strip_tags((string) $p->body_html)) === '']));
        if ($falta) {
            throw ValidationException::withMessages(array_fill_keys($falta, ['Completa el resumen y el texto antes de publicar.']));
        }
        $at = $fecha ? Carbon::parse($fecha) : now();
        DB::table('blog_posts')->where('id', $p->id)->update(['status' => 'PUBLISHED', 'published_at' => $at, 'lock_version' => $p->lock_version + 1,
            'updated_by' => $quien['id'], 'updated_at' => now()]);
        Consola::bitacora('BLOG_POST_PUBLISHED', $quien, ['entity' => 'blog_posts', 'entity_id' => $p->id, 'detail' => ['title' => $p->title, 'published_at' => $at->toIso8601String()]]);

        return self::ver($p->id);
    }

    public static function despublicar(string $id, array $quien): array
    {
        Consola::exigir($quien, 'blog.manage');
        $p = self::buscar($id);
        DB::table('blog_posts')->where('id', $p->id)->update(['status' => 'DRAFT', 'lock_version' => $p->lock_version + 1, 'updated_by' => $quien['id'], 'updated_at' => now()]);
        Consola::bitacora('BLOG_POST_UNPUBLISHED', $quien, ['entity' => 'blog_posts', 'entity_id' => $p->id, 'detail' => ['title' => $p->title]]);

        return self::ver($p->id);
    }

    /** Solo se borran borradores: un artículo publicado se despublica primero. */
    public static function borrar(string $id, array $quien): void
    {
        Consola::exigir($quien, 'blog.manage');
        $p = self::buscar($id);
        if ($p->status !== 'DRAFT') {
            RuleError::fail('RN-OPS-20', 'Despublica el artículo antes de borrarlo.');
        }
        DB::table('blog_posts')->where('id', $p->id)->delete();
        Consola::bitacora('BLOG_POST_DELETED', $quien, ['entity' => 'blog_posts', 'entity_id' => $p->id, 'detail' => ['title' => $p->title]]);
    }

    public static function subirImagen(UploadedFile $f, array $quien): array
    {
        Consola::exigir($quien, 'blog.manage');
        $nombre = self::guardarImagen($f);
        Consola::bitacora('BLOG_IMAGE_UPLOADED', $quien, ['entity' => 'blog_posts', 'detail' => ['file' => $nombre]]);

        return ['name' => $nombre, 'url' => self::urlImagen($nombre)];
    }

    public static function suscriptores(array $quien): array
    {
        // Los correos del boletín son datos personales: solo los ve quien administra el blog.
        Consola::exigir($quien, 'blog.manage');
        $filas = DB::table('newsletter_subscribers')->orderByDesc('created_at')->get(['email', 'consent_at', 'unsubscribed_at', 'source', 'created_at']);

        return ['data' => $filas, 'activos' => $filas->whereNull('unsubscribed_at')->count(), 'bajas' => $filas->whereNotNull('unsubscribed_at')->count()];
    }

    /* ------------------------------------------------------------------ página pública */

    /** Publicados (con fecha ya cumplida), con búsqueda y filtro por categoría, paginados. */
    public static function publicados(array $f): array
    {
        $q = DB::table('blog_posts')->where('status', 'PUBLISHED')->where('published_at', '<=', now())
            ->when($f['categoria'] ?? null, fn ($w, $c) => $w->where('category', $c))
            ->when(mb_strlen(trim((string) ($f['q'] ?? ''))) >= 2, function ($w) use ($f) {
                $t = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower(trim($f['q']))).'%';
                $w->where(fn ($x) => $x->whereRaw('lower(title) LIKE ?', [$t])->orWhereRaw('lower(excerpt) LIKE ?', [$t]));
            });
        $porPagina = 9;
        $total = (clone $q)->count();
        $pagina = max(1, min((int) ($f['pagina'] ?? 1), max(1, (int) ceil($total / $porPagina))));
        $destacado = DB::table('blog_posts')->where('status', 'PUBLISHED')->where('published_at', '<=', now())->orderByDesc('featured')->orderByDesc('published_at')->first();

        return [
            'data' => (clone $q)->orderByDesc('published_at')->offset(($pagina - 1) * $porPagina)->limit($porPagina)->get()->map(fn ($p) => self::publico($p))->values(),
            'pagina' => $pagina, 'paginas' => max(1, (int) ceil($total / $porPagina)), 'total' => $total,
            'destacado' => $destacado ? self::publico($destacado) : null,
            'categorias' => DB::table('blog_posts')->where('status', 'PUBLISHED')->where('published_at', '<=', now())->whereNotNull('category')
                ->distinct()->orderBy('category')->pluck('category'),
        ];
    }

    public static function articulo(string $slug): array
    {
        $p = DB::table('blog_posts')->where('slug', $slug)->where('status', 'PUBLISHED')->where('published_at', '<=', now())->first() ?? abort(404, 'Artículo no encontrado.');
        $relacionados = DB::table('blog_posts')->where('status', 'PUBLISHED')->where('published_at', '<=', now())->where('id', '<>', $p->id)
            ->orderByRaw('category IS NOT DISTINCT FROM ? DESC', [$p->category])->orderByDesc('published_at')->limit(3)->get();

        return self::publico($p, true) + ['relacionados' => $relacionados->map(fn ($r) => self::publico($r))->values()];
    }

    public static function suscribir(string $email, string $origen): void
    {
        $email = mb_strtolower(trim($email));
        $x = DB::table('newsletter_subscribers')->where('email', $email)->first();
        $texto = 'Acepto recibir el boletín de GestionCarnica por correo. Puedo darme de baja cuando quiera con el enlace de cada correo.';
        if ($x) {
            if ($x->unsubscribed_at) {
                DB::table('newsletter_subscribers')->where('id', $x->id)->update(['unsubscribed_at' => null, 'consent_text' => $texto, 'consent_at' => now(), 'source' => mb_substr($origen, 0, 40)]);
            }

            return; // ya suscrito: no se dice nada más (no se revela quién está suscrito)
        }
        DB::table('newsletter_subscribers')->insert(['email' => $email, 'consent_text' => $texto, 'consent_at' => now(), 'unsubscribe_token' => Str::random(48),
            'source' => mb_substr($origen, 0, 40), 'created_at' => now()]);
    }

    public static function darDeBaja(string $token): bool
    {
        return DB::table('newsletter_subscribers')->where('unsubscribe_token', $token)->whereNull('unsubscribed_at')->update(['unsubscribed_at' => now()]) > 0;
    }

    public static function rutaImagen(string $nombre): ?string
    {
        $ruta = self::DIR.'/'.$nombre;

        return preg_match('/^[0-9a-f-]{36}\.(webp|jpg|png)$/', $nombre) && Storage::disk(self::DISK)->exists($ruta) ? Storage::disk(self::DISK)->path($ruta) : null;
    }

    /* ------------------------------------------------------------------ ayudas */

    /** HTML seguro: solo las etiquetas del editor, enlaces http(s)/mailto/relativos e imágenes del propio blog. */
    public static function limpiar(string $html): string
    {
        $html = trim($html);
        if ($html === '') {
            return '';
        }
        $doc = new \DOMDocument('1.0', 'UTF-8');
        libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="UTF-8"><div id="blog-root">'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
        libxml_clear_errors();
        $raiz = $doc->getElementById('blog-root');
        if (! $raiz) {
            return '';
        }
        self::recorrer($raiz);
        $out = '';
        foreach ($raiz->childNodes as $n) {
            $out .= $doc->saveHTML($n);
        }

        return trim($out);
    }

    private static function recorrer(\DOMNode $nodo): void
    {
        foreach (iterator_to_array($nodo->childNodes) as $h) {
            if ($h instanceof \DOMComment || $h instanceof \DOMProcessingInstruction) {
                $nodo->removeChild($h);

                continue;
            }
            if (! $h instanceof \DOMElement) {
                continue;
            }
            $tag = strtolower($h->tagName);
            if (in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'math', 'template', 'link', 'meta'], true)) {
                $nodo->removeChild($h);

                continue;
            }
            if (in_array($tag, ['h1', 'h4', 'h5', 'h6'], true)) {
                $h = self::renombrar($h, $tag === 'h1' ? 'h2' : 'h3');
                $tag = $h->tagName;
            }
            if (! isset(self::ETIQUETAS[$tag])) {
                self::recorrer($h);
                while ($h->firstChild) {
                    $nodo->insertBefore($h->firstChild, $h);
                }
                $nodo->removeChild($h);

                continue;
            }
            foreach (iterator_to_array($h->attributes) as $a) {
                if (! in_array($a->name, self::ETIQUETAS[$tag], true)) {
                    $h->removeAttribute($a->name);
                }
            }
            if ($tag === 'a') {
                $href = trim($h->getAttribute('href'));
                if (! preg_match('#^(https?://|mailto:|/)#i', $href) || str_starts_with($href, '//')) {
                    $h->removeAttribute('href');
                } elseif (preg_match('#^https?://#i', $href)) {
                    $h->setAttribute('target', '_blank');
                    $h->setAttribute('rel', 'noopener noreferrer nofollow');
                }
            }
            if ($tag === 'img') {
                if (! preg_match('#^/api/v1/publico/blog/imagenes/[0-9a-f-]{36}\.(webp|jpg|png)$#', trim($h->getAttribute('src')))) {
                    $nodo->removeChild($h);

                    continue;
                }
                $h->setAttribute('alt', Str::limit(trim($h->getAttribute('alt')), 200, ''));
                $h->setAttribute('loading', 'lazy');
            }
            self::recorrer($h);
        }
    }

    private static function renombrar(\DOMElement $el, string $tag): \DOMElement
    {
        $n = $el->ownerDocument->createElement($tag);
        while ($el->firstChild) {
            $n->appendChild($el->firstChild);
        }
        $el->parentNode->replaceChild($n, $el);

        return $n;
    }

    /** Minutos de lectura: unas 200 palabras por minuto. */
    public static function minutos(string $html): int
    {
        $palabras = str_word_count(strip_tags(str_replace('<', ' <', $html)), 0, 'áéíóúÁÉÍÓÚñÑüÜ0123456789');

        return max(1, min(240, (int) ceil($palabras / 200)));
    }

    /** Enlace del artículo a partir del título, único (agrega -2, -3… si ya existe). */
    public static function slug(string $titulo, ?string $salvo = null): string
    {
        $base = trim(Str::limit(Str::slug($titulo), 100, ''), '-') ?: 'articulo';
        $slug = $base;
        for ($n = 2; DB::table('blog_posts')->where('slug', $slug)->when($salvo, fn ($q) => $q->where('id', '<>', $salvo))->exists(); $n++) {
            $slug = "{$base}-{$n}";
        }

        return $slug;
    }

    /** Imagen reducida a tamaño web (máximo 1600 px de ancho) en WebP. */
    private static function guardarImagen(UploadedFile $f): string
    {
        $info = @getimagesize($f->getRealPath());
        if (! $info || ! in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
            throw ValidationException::withMessages(['image' => ['Sube una imagen JPG, PNG o WebP.']]);
        }
        $src = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($f->getRealPath()),
            IMAGETYPE_PNG => @imagecreatefrompng($f->getRealPath()),
            default => @imagecreatefromwebp($f->getRealPath()),
        };
        if (! $src) {
            throw ValidationException::withMessages(['image' => ['La imagen no se pudo leer.']]);
        }
        [$w, $h] = [imagesx($src), imagesy($src)];
        $k = min(1, 1600 / max(1, $w));
        $nw = max(1, (int) round($w * $k));
        $nh = max(1, (int) round($h * $k));
        $dst = imagecreatetruecolor($nw, $nh);
        imagealphablending($dst, false);
        imagesavealpha($dst, true);
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
        ob_start();
        imagewebp($dst, null, 82);
        $bytes = (string) ob_get_clean();
        imagedestroy($src);
        imagedestroy($dst);
        $nombre = Str::uuid().'.webp';
        Storage::disk(self::DISK)->put(self::DIR.'/'.$nombre, $bytes);

        return $nombre;
    }

    public static function urlImagen(?string $nombre): ?string
    {
        return $nombre ? '/api/v1/publico/blog/imagenes/'.$nombre : null;
    }

    private static function slugLibre(?string $slug, ?string $salvo = null): void
    {
        if ($slug && DB::table('blog_posts')->where('slug', $slug)->when($salvo, fn ($q) => $q->where('id', '<>', $salvo))->exists()) {
            throw ValidationException::withMessages(['slug' => ['Ya hay un artículo con ese enlace.']]);
        }
    }

    private static function datos(array $d): array
    {
        $html = self::limpiar((string) ($d['body_html'] ?? ''));
        $faqs = collect($d['faqs'] ?? [])->map(fn ($x) => ['q' => mb_substr(trim((string) ($x['q'] ?? '')), 0, 200), 'a' => mb_substr(trim((string) ($x['a'] ?? '')), 0, 1000)])
            ->filter(fn ($x) => $x['q'] !== '' && $x['a'] !== '')->take(12)->values()->all();

        return [
            'title' => trim($d['title']), 'excerpt' => trim((string) ($d['excerpt'] ?? '')), 'category' => trim((string) ($d['category'] ?? '')) ?: null,
            'cover_image' => $d['cover_image'] ?? null, 'cover_alt' => trim((string) ($d['cover_alt'] ?? '')) ?: null, 'body_html' => $html,
            'author_name' => trim((string) ($d['author_name'] ?? '')) ?: null, 'author_role' => trim((string) ($d['author_role'] ?? '')) ?: null,
            'faqs' => json_encode($faqs, JSON_UNESCAPED_UNICODE), 'seo_title' => trim((string) ($d['seo_title'] ?? '')) ?: null,
            'seo_description' => trim((string) ($d['seo_description'] ?? '')) ?: null, 'featured' => (bool) ($d['featured'] ?? false),
            'reading_minutes' => self::minutos($html),
        ];
    }

    private static function buscar(string $id): object
    {
        abort_unless(Str::isUuid($id), 404);

        return DB::table('blog_posts')->where('id', $id)->first(self::CAMPOS) ?? abort(404, 'Artículo no encontrado.');
    }

    private static function fila(object $p, bool $completo = false): array
    {
        $programado = $p->status === 'PUBLISHED' && $p->published_at && now()->lt($p->published_at);
        $estado = $programado ? 'SCHEDULED' : $p->status;

        return [
            'id' => $p->id, 'slug' => $p->slug, 'title' => $p->title, 'excerpt' => $p->excerpt, 'category' => $p->category,
            'cover_image' => $p->cover_image, 'cover' => self::urlImagen($p->cover_image), 'author_name' => $p->author_name, 'featured' => (bool) $p->featured,
            'reading_minutes' => (int) $p->reading_minutes, 'status' => $estado, 'estado' => self::ESTADOS[$estado], 'published_at' => $p->published_at, 'updated_at' => $p->updated_at,
            ...($completo ? ['body_html' => $p->body_html, 'cover_alt' => $p->cover_alt, 'author_role' => $p->author_role, 'faqs' => json_decode((string) $p->faqs, true) ?: [],
                'seo_title' => $p->seo_title, 'seo_description' => $p->seo_description, 'lock_version' => (int) $p->lock_version] : []),
        ];
    }

    private static function publico(object $p, bool $conTexto = false): array
    {
        return [
            'slug' => $p->slug, 'title' => $p->title, 'excerpt' => $p->excerpt, 'category' => $p->category, 'cover' => self::urlImagen($p->cover_image),
            'cover_alt' => $p->cover_alt, 'author' => $p->author_name, 'author_role' => $p->author_role, 'reading_minutes' => (int) $p->reading_minutes,
            'published_at' => $p->published_at, 'featured' => (bool) $p->featured,
            ...($conTexto ? ['body_html' => $p->body_html, 'faqs' => json_decode((string) $p->faqs, true) ?: [], 'seo_title' => $p->seo_title ?: $p->title,
                'seo_description' => $p->seo_description ?: $p->excerpt] : []),
        ];
    }
}
