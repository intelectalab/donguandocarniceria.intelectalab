<?php

namespace App\Modulos\Plt\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Plt\Services\Escaneo;
use Illuminate\Http\Request;

/** Escanear desde la barra de arriba: GET /v1/plt/escanear?codigo=texto. */
class EscaneoController extends Controller
{
    public function __invoke(Request $request)
    {
        $datos = $request->validate(['codigo' => ['required', 'string', 'max:100']]);

        return response()->json(Escaneo::resolver($datos['codigo'], $request->user()));
    }
}
