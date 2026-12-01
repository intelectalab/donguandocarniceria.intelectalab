<?php

namespace App\Modulos\Crm\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Crm\Services\FormulariosWeb;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** CRM-19 Formularios y popups de la web: el receptor público de los envíos y la administración de los formularios. */
class FormularioController extends Controller
{
    /**
     * /api/formularios/{token}, sin sesión: lo llama el formulario de la web (JSON o form-urlencoded). A un formulario HTML
     * propio (Accept: text/html) le responde una página de gracias, y si trae _redirect con https, lleva a esa página.
     */
    public function recibir(Request $request, string $token)
    {
        if (strlen((string) $request->getContent()) > 200_000) {
            return response()->json(['error' => 'El envío es demasiado grande.'], 413);
        }
        $cuerpo = $request->isJson() ? (array) $request->json()->all() : $request->request->all();
        [$http, $respuesta] = FormulariosWeb::recibir($token, $cuerpo, $request->headers->get('referer'));

        if (str_contains((string) $request->headers->get('accept'), 'text/html') && ! $request->isJson()) {
            $ir = $request->input('_redirect');
            $ir = is_string($ir) && preg_match('#^https://[^\s"<>]+$#i', $ir) ? $ir : null;
            $texto = $http < 300 ? '¡Gracias! Te contactaremos pronto.' : 'No se pudo enviar el formulario.';
            $html = '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
                .($ir && $http < 300 ? '<meta http-equiv="refresh" content="0;url='.e($ir).'">' : '')
                .'<title>Gracias</title><body style="font:16px system-ui;display:grid;place-items:center;min-height:90vh;margin:0">'
                .'<p>'.e($texto).($ir && $http < 300 ? ' <a href="'.e($ir).'">Continuar</a>' : '').'</p></body></html>';

            return response($html, $http)->header('Content-Type', 'text/html; charset=utf-8')
                ->header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")->header('X-Content-Type-Options', 'nosniff');
        }

        return response()->json($respuesta, $http);
    }

    public function pantalla(Request $request)
    {
        return response()->json(FormulariosWeb::pantalla($request->user()));
    }

    public function crear(Request $request)
    {
        $d = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:80'],
            'brand_id' => ['required', 'uuid'],
        ], [
            'name.required' => 'Ponle un nombre al formulario (por ejemplo «Popup 10 % primera compra»).',
            'name.min' => 'Ponle un nombre al formulario (por ejemplo «Popup 10 % primera compra»).',
            'brand_id.required' => 'Elige la marca: el lead entra con ella.',
        ]);

        return response()->json(FormulariosWeb::crear($d, $request->user()), 201);
    }

    public function editar(Request $request, string $id)
    {
        $d = $request->validate([
            'name' => ['sometimes', 'string', 'min:3', 'max:80'],
            'brand_id' => ['sometimes', 'uuid'],
            'status' => ['sometimes', Rule::in(['ACTIVE', 'PAUSED'])],
        ]);
        FormulariosWeb::editar($id, $d, $request->user());

        return response()->json(['ok' => true]);
    }

    public function quitar(Request $request, string $id)
    {
        FormulariosWeb::quitar($id, $request->user());

        return response()->json(['ok' => true]);
    }
}
