<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\DocumentosLegales;
use Illuminate\Http\Request;

/**
 * Términos del servicio y política de privacidad. La página pública lee la versión publicada (sin sesión); la consola
 * prepara versiones nuevas, las publica y marca la revisión del abogado (administración de la plataforma; lo valida
 * el servicio).
 */
class DocumentoLegalController extends Controller
{
    /* ------------------------------------------------------------------ página pública */

    public function publico(string $pagina)
    {
        $d = DocumentosLegales::publico($pagina);

        return $d ? response()->json($d) : response()->json(['message' => 'Documento no encontrado.'], 404);
    }

    /* ------------------------------------------------------------------ consola */

    public function index(Request $request, string $tipo)
    {
        return response()->json(DocumentosLegales::lista($tipo, $this->quien($request)));
    }

    public function show(string $id)
    {
        return response()->json(DocumentosLegales::ver($id));
    }

    public function nuevaVersion(Request $request, string $tipo)
    {
        return response()->json(DocumentosLegales::nuevaVersion($tipo, $this->quien($request)), 201);
    }

    public function update(Request $request, string $id)
    {
        $d = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:160'],
            'body_html' => ['nullable', 'string', 'max:200000'],
            'change_summary' => ['nullable', 'string', 'max:300'],
            'lock_version' => ['nullable', 'integer'],
        ], [], ['title' => 'título', 'body_html' => 'texto', 'change_summary' => 'qué cambió']);

        return response()->json(DocumentosLegales::editar($id, $d, $this->quien($request)));
    }

    public function publicar(Request $request, string $id)
    {
        $d = $request->validate(['revisado' => ['nullable', 'boolean']]);

        return response()->json(DocumentosLegales::publicar($id, (bool) ($d['revisado'] ?? false), $this->quien($request)));
    }

    public function revisado(Request $request, string $id)
    {
        return response()->json(DocumentosLegales::marcarRevisado($id, $this->quien($request)));
    }

    public function destroy(Request $request, string $id)
    {
        DocumentosLegales::borrar($id, $this->quien($request));

        return response()->json(['deleted' => true]);
    }

    public function aceptaciones(Request $request, string $tipo)
    {
        $f = $request->validate(['q' => ['nullable', 'string', 'max:80'], 'version' => ['nullable', 'integer', 'min:1'], 'page' => ['nullable', 'integer', 'min:1', 'max:10000'], 'per_page' => ['nullable', 'integer', 'min:10', 'max:100']]);

        return response()->json(DocumentosLegales::aceptaciones($tipo, $f, $this->quien($request)));
    }

    private function quien(Request $request): array
    {
        return $request->attributes->get('consola_usuario');
    }
}
