<?php

namespace App\Modulos\Ayu\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ayu\Services\Manual;
use Illuminate\Http\Request;

/** AYU-04 · Contenido del manual (consola): editar el texto de cada pantalla, de cada módulo y las preguntas generales. */
class ConsolaManualController extends Controller
{
    public function lista()
    {
        return response()->json(['ediciones' => Manual::lista()]);
    }

    public function ver(string $clave)
    {
        return response()->json(Manual::ver($clave));
    }

    public function guardar(Request $request, string $clave)
    {
        $d = $request->validate([
            'contenido' => ['required', 'array'],
            'base_hash' => ['nullable', 'string', 'regex:/^[0-9a-f]{8,64}$/'],
            'motivo' => ['required', 'string', 'min:5', 'max:300'],
        ], [], ['contenido' => 'contenido', 'motivo' => 'motivo']);

        return response()->json(Manual::guardar($request->attributes->get('consola_usuario'), $clave, $d['contenido'], $d['base_hash'] ?? null, trim($d['motivo'])));
    }

    public function quitar(Request $request, string $clave)
    {
        $d = $request->validate(['motivo' => ['required', 'string', 'min:5', 'max:300']], [], ['motivo' => 'motivo']);

        return response()->json(Manual::quitar($request->attributes->get('consola_usuario'), $clave, trim($d['motivo'])));
    }
}
