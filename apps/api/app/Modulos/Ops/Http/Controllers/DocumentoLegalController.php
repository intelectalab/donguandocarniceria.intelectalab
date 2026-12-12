<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\DocumentosLegales;

/** Términos del servicio y política de privacidad: la página pública lee la versión publicada (sin sesión). */
class DocumentoLegalController extends Controller
{
    public function publico(string $pagina)
    {
        $d = DocumentosLegales::publico($pagina);

        return $d ? response()->json($d) : response()->json(['message' => 'Documento no encontrado.'], 404);
    }
}
