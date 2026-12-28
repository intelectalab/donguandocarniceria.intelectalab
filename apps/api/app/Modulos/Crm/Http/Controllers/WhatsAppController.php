<?php

namespace App\Modulos\Crm\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Crm\Services\ConexionWhatsApp;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** «Conectar WhatsApp»: los datos de Meta en un solo formulario (las claves nunca vuelven a la pantalla). */
class WhatsAppController extends Controller
{
    public function show(Request $request)
    {
        return response()->json(ConexionWhatsApp::ver($request->user()));
    }

    public function probar(Request $request, string $id)
    {
        return response()->json(ConexionWhatsApp::probar($id, $request->user()));
    }

    public function store(Request $request)
    {
        $d = $request->validate([
            'channel_id' => ['nullable', 'uuid'],
            'connector_id' => ['nullable', 'uuid'],
            // Usar las claves de otro número ya conectado: entonces no se escriben.
            'copiar_de' => ['nullable', 'uuid', 'prohibits:access_token,app_secret'],
            'number' => ['required_without:channel_id', 'nullable', 'string', 'max:30'],
            'display_name' => ['required', 'string', 'min:3', 'max:80'],
            'brand_id' => ['required', 'uuid'],
            'connection_mode' => ['required', Rule::in(array_keys(ConexionWhatsApp::MODOS))],
            'external_id' => ['required', 'string', 'regex:/^\d{5,40}$/', 'different:waba_id'],
            'waba_id' => ['nullable', 'string', 'regex:/^\d{5,40}$/'],
            'recording_notice_text' => ['required', 'string', 'min:10', 'max:1000'],
            // Sin espacios: un token cortado o pegado con saltos de línea no sirve.
            'access_token' => ['nullable', 'string', 'min:20', 'max:4000', 'regex:/^\S+$/'],
            'app_secret' => ['nullable', 'string', 'regex:/^[0-9a-fA-F]{32}$/'],
            'verify_token' => ['nullable', 'string', 'min:8', 'max:100', 'regex:/^[A-Za-z0-9._-]+$/'],
        ], [
            'number.required_without' => 'Escribe el número de WhatsApp de la empresa.',
            'copiar_de.prohibits' => 'Elige una de las dos: usar las claves de otro número o escribirlas.',
            'external_id.regex' => 'El Identificador del número son solo dígitos (en Meta, «Phone number ID»). No es el teléfono.',
            'external_id.different' => 'El Identificador del número y el de la cuenta son distintos: copia cada uno de su lugar en Meta.',
            'waba_id.regex' => 'El Identificador de la cuenta son solo dígitos (en Meta, «WhatsApp Business Account ID»).',
            'access_token.regex' => 'La clave de acceso no lleva espacios: vuelve a copiarla completa.',
            'app_secret.regex' => 'La clave secreta tiene 32 letras y números. No es la clave de acceso (la larga): está en tu app de Meta › Configuración › Básica.',
            'verify_token.regex' => 'La frase va sin espacios ni tildes: letras, números, puntos o guiones.',
        ], ['display_name' => 'nombre', 'brand_id' => 'marca', 'connection_mode' => 'dónde se atiende', 'external_id' => 'Identificador del número',
            'recording_notice_text' => 'aviso de registro', 'access_token' => 'clave de acceso', 'app_secret' => 'clave secreta de la aplicación', 'verify_token' => 'frase de verificación']);

        return response()->json(ConexionWhatsApp::conectar($d, $request->user()));
    }
}
