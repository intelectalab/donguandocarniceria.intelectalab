<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\Reclamaciones;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Libro de Reclamaciones: la página registra la hoja (sin sesión) y la consola la lee y responde. */
class ReclamacionController extends Controller
{
    /** «sitio_web» es una trampa para robots (las personas no la ven): si viene llena, no se guarda nada. */
    public function registrar(Request $request)
    {
        if (filled($request->input('sitio_web'))) {
            return response()->json(['message' => 'No pudimos registrar tu hoja.'], 422);
        }
        $documento = match ($request->input('doc_type')) {
            'DNI' => 'regex:/^[0-9]{8}$/', 'RUC' => 'regex:/^[0-9]{11}$/', default => 'regex:/^[A-Za-z0-9\-]{6,15}$/',
        };
        $d = $request->validate([
            'kind' => ['required', Rule::in(array_keys(Reclamaciones::TIPOS))],
            'full_name' => ['required', 'string', 'min:3', 'max:120'],
            'doc_type' => ['required', Rule::in(array_keys(Reclamaciones::DOCUMENTOS))],
            'doc_number' => ['required', 'string', $documento],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9 ()\-]{6,20}$/'],
            'email' => ['required', 'string', 'email:rfc', 'max:120'],
            'address' => ['required', 'string', 'min:5', 'max:200'],
            'is_minor' => ['required', 'boolean'],
            'guardian_name' => ['nullable', 'required_if_accepted:is_minor', 'string', 'min:3', 'max:120'],
            'service' => ['required', Rule::in(array_keys(Reclamaciones::SERVICIOS))],
            'service_detail' => ['required', 'string', 'min:5', 'max:500'],
            'amount_pen' => ['nullable', 'numeric', 'min:0', 'max:9999999.99'],
            'detail' => ['required', 'string', 'min:10', 'max:3000'],
            'request' => ['required', 'string', 'min:5', 'max:1500'],
            'declared' => ['accepted'],
        ], [
            'full_name.*' => 'Escribe tus nombres y apellidos.',
            'doc_number.*' => 'Revisa el número de documento (DNI: 8 dígitos; RUC: 11).',
            'phone.*' => 'Escribe un teléfono válido.',
            'email.*' => 'Escribe un correo válido: ahí te llega la respuesta.',
            'address.*' => 'Escribe tu domicilio.',
            'guardian_name.*' => 'Escribe el nombre de tu madre, padre o apoderado.',
            'service.*' => 'Elige qué contrataste.',
            'service_detail.*' => 'Describe el servicio (5 letras o más).',
            'amount_pen.*' => 'Escribe solo el monto, por ejemplo 149.00.',
            'detail.*' => 'Cuéntanos qué pasó (10 letras o más).',
            'request.*' => 'Escribe qué solución pides.',
            'declared.accepted' => 'Marca la declaración para enviar la hoja.',
        ]);
        unset($d['declared']);
        // Sin caracteres de control; los saltos de línea del relato se conservan.
        $d = array_map(fn ($v) => is_string($v) ? trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v)) : $v, $d);
        $d['is_minor'] = (bool) $d['is_minor'];
        $d['guardian_name'] = $d['is_minor'] ? $d['guardian_name'] : null;
        $d['amount_pen'] ??= null;

        return response()->json(Reclamaciones::registrar($d, mb_substr((string) $request->ip(), 0, 45) ?: null, mb_substr((string) $request->userAgent(), 0, 200) ?: null), 201);
    }

    public function index(Request $request)
    {
        return response()->json(Reclamaciones::lista($request->attributes->get('consola_usuario')));
    }

    public function responder(Request $request, string $id)
    {
        $d = $request->validate(['answer' => ['required', 'string', 'min:20', 'max:5000']], [], ['answer' => 'respuesta']);

        return response()->json(Reclamaciones::responder($id, $d['answer'], $request->attributes->get('consola_usuario')));
    }
}
