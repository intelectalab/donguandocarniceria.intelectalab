<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\Blog;
use Illuminate\Http\Request;

/** Blog de la página: la consola escribe y publica; la página (sin sesión) lee lo publicado y recibe suscripciones. */
class BlogController extends Controller
{
    /* ------------------------------------------------------------------ consola */

    public function index(Request $request)
    {
        return response()->json(Blog::lista($this->quien($request)));
    }

    public function show(string $id)
    {
        return response()->json(Blog::ver($id));
    }

    public function store(Request $request)
    {
        return response()->json(Blog::crear($this->validar($request), $this->quien($request)), 201);
    }

    public function update(Request $request, string $id)
    {
        return response()->json(Blog::editar($id, $this->validar($request), $this->quien($request)));
    }

    public function publicar(Request $request, string $id)
    {
        $d = $request->validate(['published_at' => ['nullable', 'date']]);

        return response()->json(Blog::publicar($id, $d['published_at'] ?? null, $this->quien($request)));
    }

    public function despublicar(Request $request, string $id)
    {
        return response()->json(Blog::despublicar($id, $this->quien($request)));
    }

    public function destroy(Request $request, string $id)
    {
        Blog::borrar($id, $this->quien($request));

        return response()->json(['deleted' => true]);
    }

    public function imagen(Request $request)
    {
        $request->validate(['image' => ['required', 'file', 'max:8192']], ['image.required' => 'Elige la imagen.', 'image.max' => 'La imagen supera los 8 MB.']);

        return response()->json(Blog::subirImagen($request->file('image'), $this->quien($request)), 201);
    }

    public function suscriptores(Request $request)
    {
        return response()->json(Blog::suscriptores($this->quien($request)));
    }

    /* ------------------------------------------------------------------ página pública */

    public function publicados(Request $request)
    {
        $f = $request->validate(['q' => ['nullable', 'string', 'max:80'], 'categoria' => ['nullable', 'string', 'max:40'], 'pagina' => ['nullable', 'integer', 'min:1', 'max:1000']]);

        return response()->json(Blog::publicados($f));
    }

    public function articulo(string $slug)
    {
        return response()->json(Blog::articulo($slug));
    }

    public function verImagen(string $nombre)
    {
        $ruta = Blog::rutaImagen($nombre) ?? abort(404);

        return response()->file($ruta, ['Content-Type' => 'image/webp', 'Cache-Control' => 'public, max-age=31536000, immutable', 'X-Content-Type-Options' => 'nosniff']);
    }

    public function suscribir(Request $request)
    {
        // Trampa para robots: un campo oculto que una persona no llena.
        if (filled($request->input('website'))) {
            return response()->json(['ok' => true]);
        }
        $d = $request->validate(['email' => ['required', 'email:rfc', 'max:255'], 'acepto' => ['accepted'], 'origen' => ['nullable', 'string', 'max:40']], [
            'email.required' => 'Escribe tu correo.', 'email.email' => 'Escribe un correo válido.', 'acepto.accepted' => 'Acepta recibir el boletín para suscribirte.',
        ]);
        Blog::suscribir($d['email'], $d['origen'] ?? 'blog');

        return response()->json(['ok' => true]);
    }

    public function baja(Request $request)
    {
        $d = $request->validate(['token' => ['required', 'string', 'size:48', 'alpha_num']]);
        Blog::darDeBaja($d['token']);

        return response()->json(['ok' => true]); // igual si ya estaba de baja: no se revela nada
    }

    private function quien(Request $request): array
    {
        return $request->attributes->get('consola_usuario');
    }

    private function validar(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'slug' => ['nullable', 'string', 'max:120', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/'],
            'excerpt' => ['nullable', 'string', 'max:300'],
            'category' => ['nullable', 'string', 'max:40'],
            'cover_image' => ['nullable', 'string', 'regex:/^[0-9a-f-]{36}\.(webp|jpg|png)$/'],
            'cover_alt' => ['nullable', 'string', 'max:200'],
            'body_html' => ['nullable', 'string', 'max:300000'],
            'author_name' => ['nullable', 'string', 'max:120'],
            'author_role' => ['nullable', 'string', 'max:120'],
            'faqs' => ['nullable', 'array', 'max:12'], 'faqs.*.q' => ['nullable', 'string', 'max:200'], 'faqs.*.a' => ['nullable', 'string', 'max:1000'],
            'seo_title' => ['nullable', 'string', 'max:70'],
            'seo_description' => ['nullable', 'string', 'max:170'],
            'featured' => ['nullable', 'boolean'],
            'lock_version' => ['nullable', 'integer'],
        ], [
            'title.required' => 'El título es obligatorio.',
            'slug.regex' => 'El enlace lleva solo minúsculas, números y guiones (p. ej. mermas-de-la-carniceria).',
            'excerpt.max' => 'El resumen tiene como máximo 300 caracteres.',
            'seo_title.max' => 'El título para buscadores tiene como máximo 70 caracteres.',
            'seo_description.max' => 'La descripción para buscadores tiene como máximo 170 caracteres.',
        ]);
    }
}
