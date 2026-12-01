<?php

namespace App\Modulos\Del\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Del\Services\Devoluciones;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** DEL-24 Devoluciones del reparto y la entrega con rechazo parcial de la app del repartidor (DEL-05). */
class DevolucionController extends Controller
{
    use Entrada;

    public function entregarConRechazo(Request $request, string $id)
    {
        $d = $request->validate([
            'client_event_id' => ['nullable', 'string', 'max:80'], 'lat' => ['nullable', 'numeric', 'between:-90,90'], 'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'device_id' => ['nullable', 'string', 'max:80'], 'occurred_at' => ['nullable', 'date'],
            'code' => ['nullable', 'string', 'max:10'], 'receiver' => ['nullable', 'string', 'max:120'], 'comment' => ['nullable', 'string', 'max:500'],
            'photo' => ['nullable', 'file', 'max:8192'], 'photo_data' => ['nullable', 'string', 'max:12000000'],
            'signature' => ['nullable', 'file', 'max:4096'], 'signature_data' => ['nullable', 'string', 'max:4000000'],
            'rejects' => ['required', 'array', 'min:1', 'max:60'], 'rejects.*.line_id' => ['required', 'uuid'],
            'rejects.*.qty' => ['required', 'numeric', 'min:0', 'max:99999'], 'rejects.*.reason' => ['nullable', Rule::in(array_keys(Devoluciones::MOTIVOS))],
            'rejects.*.note' => ['nullable', 'string', 'max:160'],
            'method' => ['nullable', Rule::in(array_keys(\App\Modulos\Del\Services\Base::MEDIOS_COBRO))], 'reference' => ['nullable', 'string', 'max:60'],
            'card_last4' => ['nullable', 'digits:4'],
        ], ['rejects.required' => 'Indica al menos un producto rechazado y cuánto.']);

        return response()->json(Devoluciones::entregarConRechazo($id, $d, $this->imagen($request, 'photo'), $this->imagen($request, 'signature'), $request->user()));
    }

    public function lineas(Request $request, string $id)
    {
        return response()->json(Devoluciones::lineas($id, $request->user()));
    }

    public function index(Request $request)
    {
        return response()->json(Devoluciones::lista($request->user()));
    }

    public function recibir(Request $request, string $id)
    {
        $d = $request->validate(['note' => ['nullable', 'string', 'max:255']]);

        return response()->json(Devoluciones::recibir($id, $d['note'] ?? null, $request->user()));
    }
}
