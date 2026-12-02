<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\Accesos;
use App\Support\Access;
use Illuminate\Http\Request;

/** OPS-14 Accesos de soporte: la empresa aprueba o rechaza los pedidos del soporte, revoca los vigentes y ve lo que hizo. */
class AccesoEmpresaController extends Controller
{
    public function index(Request $request)
    {
        $f = $request->validate([
            'grupo' => ['nullable', 'in:PENDING,ACTIVE,HISTORIAL'], 'search' => ['nullable', 'string', 'max:80'],
            'page' => ['nullable', 'integer', 'min:1'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        return response()->json(Accesos::deLaEmpresa($request->user(), $f));
    }

    /** OPS-14 «Lo que hizo el soporte» (ops.support_access.view_log). */
    public function bitacora(Request $request)
    {
        $f = $request->validate([
            'kind' => ['nullable', 'in:'.implode(',', Accesos::ACCIONES_SOPORTE)], 'search' => ['nullable', 'string', 'max:80'], 'sort' => ['nullable', 'string', 'max:30'],
            'page' => ['nullable', 'integer', 'min:1'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        return response()->json(Accesos::bitacoraDeLaEmpresa($f));
    }

    public function show(Request $request, string $id)
    {
        return response()->json(Accesos::verDeLaEmpresa($id, Access::can($request->user(), 'ops.support_access.view_log')));
    }

    public function aprobar(Request $request, string $id)
    {
        $d = $request->validate(['hours' => ['nullable', 'integer', 'min:1', 'max:999']], [], ['hours' => 'horas']);

        return response()->json(Accesos::aprobar($request->user(), $id, $d['hours'] ?? null));
    }

    public function rechazar(Request $request, string $id)
    {
        $d = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:300']], [], ['reason' => 'motivo']);

        return response()->json(Accesos::rechazar($request->user(), $id, $d['reason']));
    }

    public function revocar(Request $request, string $id)
    {
        $d = $request->validate(['reason' => ['nullable', 'string', 'max:300']], [], ['reason' => 'motivo']);

        return response()->json(Accesos::revocar($request->user(), $id, $d['reason'] ?? null));
    }
}
