<?php

namespace App\Modulos\Del\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Del\Services\Pagos;
use Illuminate\Http\Request;

/** DEL-23 Pagos por validar. Quién valida lo decide el servicio (vendedor del pedido o supervisión). */
class PagoController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Pagos::pantalla($request->user()));
    }

    public function validar(Request $request, string $id)
    {
        $d = $request->validate([
            'reference' => ['required', 'string', 'min:4', 'max:40'],
            'amount' => ['required', 'numeric', 'gt:0', 'max:9999999'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [
            'reference.required' => 'Escribe el número de operación que aparece en el voucher o en la app del banco.',
            'reference.min' => 'Escribe el número de operación completo (al menos 4 caracteres).',
            'amount.required' => 'Escribe el monto recibido.', 'amount.gt' => 'El monto debe ser mayor que cero.',
        ]);

        return response()->json(Pagos::validar($id, $d, $request->user()));
    }

    public function rechazar(Request $request, string $id)
    {
        $d = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:255']], [
            'reason.required' => 'Escribe por qué no se valida el pago (no llegó, monto distinto, voucher dudoso…).',
            'reason.min' => 'Escribe por qué no se valida el pago (al menos 5 letras).',
        ]);
        Pagos::rechazar($id, $d['reason'], $request->user());

        return response()->json(['ok' => true]);
    }

    public function revisar(Request $request, string $id)
    {
        $d = $request->validate(['llego' => ['required', 'boolean'], 'reason' => ['nullable', 'string', 'max:255']]);
        Pagos::revisar($id, (bool) $d['llego'], $d['reason'] ?? null, $request->user());

        return response()->json(['ok' => true]);
    }
}
