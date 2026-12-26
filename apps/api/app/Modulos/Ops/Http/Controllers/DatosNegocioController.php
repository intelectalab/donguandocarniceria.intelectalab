<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\DatosNegocio;
use Illuminate\Http\Request;

/** «Datos del negocio»: los lee la página pública y los cambia un administrador de plataforma. */
class DatosNegocioController extends Controller
{
    public function publico()
    {
        return response()->json(DatosNegocio::publicos());
    }

    public function ver()
    {
        return response()->json(DatosNegocio::ver());
    }

    public function guardar(Request $request)
    {
        $correo = ['nullable', 'string', 'email:rfc', 'max:120'];
        $red = ['nullable', 'string', 'max:200'];
        $d = $request->validate([
            'razon_social' => ['required', 'string', 'max:150'], 'ruc' => ['nullable', 'string', 'max:11'], 'direccion' => ['nullable', 'string', 'max:200'],
            'telefono' => ['nullable', 'string', 'regex:/^[+(]?[0-9][0-9 ()-]{5,19}$/'], 'whatsapp' => ['nullable', 'string', 'max:25'], 'horario' => ['nullable', 'string', 'max:100'],
            'correo_soporte' => $correo, 'correo_privacidad' => $correo, 'correo_reclamos' => $correo,
            'facebook' => $red, 'instagram' => $red, 'tiktok' => $red, 'youtube' => $red,
        ], ['telefono.regex' => 'Escribe solo números, espacios y, si quieres, el código de país con +.'], [
            'razon_social' => 'razón social', 'ruc' => 'RUC', 'direccion' => 'dirección', 'telefono' => 'teléfono', 'whatsapp' => 'WhatsApp',
            'correo_soporte' => 'correo de soporte', 'correo_privacidad' => 'correo de privacidad', 'correo_reclamos' => 'correo de reclamos',
        ]);

        return response()->json(DatosNegocio::guardar($d, $request->attributes->get('consola_usuario')));
    }
}
