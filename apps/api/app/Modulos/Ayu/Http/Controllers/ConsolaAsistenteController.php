<?php

namespace App\Modulos\Ayu\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ayu\Services\Asistente\Asistente;
use App\Modulos\Ayu\Services\Asistente\ConsultasConsola;
use Illuminate\Http\Request;

/**
 * AYU · Ayudante de la consola (Alt+K): datos de control de la plataforma y, lo demás, el manual de la consola (en la
 * web). Solo consulta y no guarda las preguntas.
 */
class ConsolaAsistenteController extends Controller
{
    public function inicio()
    {
        return response()->json(['sugerencias' => Asistente::sugerencias(ConsultasConsola::todas()), 'puede_ensenar' => false]);
    }

    public function preguntar(Request $request)
    {
        $d = $request->validate(['pregunta' => ['required', 'string', 'max:200'], 'en_manual' => ['nullable', 'integer', 'min:0', 'max:20']]);

        return response()->json(['id' => null, ...Asistente::responder($d['pregunta'], ConsultasConsola::todas())]);
    }
}
