<?php

namespace App\Modulos\Rsp\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Rsp\Services\CopiaCompleta;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** RSP-01 Respaldos y exportaciones y RSP-02 Copias descargadas (la copia completa de los datos de la empresa). */
class RespaldoController extends Controller
{
    public function resumen(Request $request)
    {
        return response()->json(CopiaCompleta::resumen($request->user()));
    }

    public function copias(Request $request)
    {
        $f = $request->validate([
            'estado' => ['nullable', Rule::in(array_keys(CopiaCompleta::estados()))],
            'desde' => ['nullable', 'date_format:Y-m-d'], 'hasta' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:desde'],
            'search' => ['nullable', 'string', 'max:100'], 'sort' => ['nullable', 'string', 'max:40'],
            'page' => ['nullable', 'integer', 'min:1'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ], [], ['desde' => 'desde', 'hasta' => 'hasta']);

        return response()->json(CopiaCompleta::lista($f, $request->user()));
    }

    public function copia(Request $request, string $id)
    {
        return response()->json(CopiaCompleta::ver($id, $request->user()));
    }

    public function pedir(Request $request)
    {
        $d = $request->validate([
            'motivo' => ['required', 'string', 'min:10', 'max:300'],
            'password' => ['required', 'string', 'max:200'],
            'codigo' => ['nullable', 'string', 'max:20'],
        ], [], ['motivo' => 'motivo', 'password' => 'contraseña', 'codigo' => 'código']);

        return response()->json(CopiaCompleta::solicitar($d['motivo'], $d['password'], $d['codigo'] ?? null, $request->user()), 201);
    }

    public function aprobar(Request $request, string $id)
    {
        return response()->json(CopiaCompleta::aprobar($id, $request->user()));
    }

    public function rechazar(Request $request, string $id)
    {
        $d = $request->validate(['motivo' => ['required', 'string', 'min:10', 'max:300']], [], ['motivo' => 'motivo']);

        return response()->json(CopiaCompleta::rechazar($id, $d['motivo'], $request->user()));
    }

    public function enlace(Request $request, string $id)
    {
        return response()->json(CopiaCompleta::enlace($id, $request->user()));
    }

    public function restauracion(Request $request)
    {
        $d = $request->validate([
            'fecha' => ['required', 'date_format:Y-m-d\TH:i'],
            'alcance' => ['required', 'string', 'min:5', 'max:500'],
            'motivo' => ['required', 'string', 'min:10', 'max:1000'],
        ], [], ['fecha' => 'fecha y hora', 'alcance' => 'qué recuperar', 'motivo' => 'motivo']);

        return response()->json(CopiaCompleta::pedirRestauracion($d, $request->user()), 201);
    }
}
