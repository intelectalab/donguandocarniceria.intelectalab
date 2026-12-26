<?php

namespace App\Modulos\Int\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Int\Services\Conectores;
use App\Modulos\Int\Services\Credenciales;
use Illuminate\Http\Request;

/** INT-01 Conectores, INT-02 Ficha del conector e INT-03 Credenciales. Reglas en Services\Conectores y Services\Credenciales. */
class ConectorController extends Controller
{
    public function index()
    {
        return response()->json(Conectores::lista());
    }

    /** INT-01 «Nuevo conector»: nace «Por configurar»; luego se cargan sus credenciales y se activa en su ficha. */
    public function store(Request $request)
    {
        $d = $request->validate(self::REGLAS_NUEVO, [], self::NOMBRES_NUEVO);

        return response()->json(Conectores::crear($d, $request->user()->name, ['by' => $request->user()->id]), 201);
    }

    /** Lo que pide «Nuevo conector». */
    public const NOMBRES_NUEVO = ['provider' => 'proveedor', 'name' => 'nombre', 'environment' => 'entorno', 'brand_id' => 'marca', 'establishment_id' => 'local'];

    public const REGLAS_NUEVO = [
        'provider' => ['required', 'string', 'max:40'],
        'name' => ['required', 'string', 'min:3', 'max:120', 'regex:/^[^\x00-\x1F<>]+$/u'],
        'environment' => ['required', 'in:PRODUCTION,SANDBOX'],
        'brand_id' => ['nullable', 'uuid'],
        'establishment_id' => ['nullable', 'uuid'],
    ];

    public function show(string $id)
    {
        return response()->json(Conectores::ficha($id));
    }

    public function probar(Request $request, string $id)
    {
        return response()->json(Conectores::probar($id, $request->user()));
    }

    public function estado(Request $request, string $id)
    {
        $d = $request->validate(['active' => ['required', 'boolean'], 'reason' => ['required', 'string', 'min:10', 'max:300']], [], ['reason' => 'motivo']);

        return response()->json(Conectores::cambiarEstado($id, (bool) $d['active'], $d['reason'], $request->user()));
    }

    public function configuracion(Request $request, string $id)
    {
        $d = $request->validate(['config' => ['required', 'array', 'max:20'], 'config.*' => ['nullable', 'max:255']], [], ['config' => 'configuración']);

        return response()->json(Conectores::guardarConfig($id, $d['config'], $request->user()));
    }

    public function simularCaida(Request $request, string $id)
    {
        $d = $request->validate(['down' => ['required', 'boolean']]);

        return response()->json(Conectores::simularCaida($id, (bool) $d['down'], $request->user()));
    }

    public function credenciales(Request $request)
    {
        $d = $request->validate(['connector' => ['nullable', 'uuid']]);

        return response()->json(Credenciales::lista($d['connector'] ?? null));
    }

    public function cargarCredencial(Request $request)
    {
        $d = $request->validate([
            'connector_id' => ['required', 'uuid'], 'name' => ['required', 'string', 'regex:/^[a-z][a-z0-9_]{1,79}$/'],
            'secret' => ['required', 'string', 'min:8', 'max:4000'], 'expires_at' => ['nullable', 'date', 'after:today'],
        ], ['name.regex' => 'El nombre va en minúsculas, sin espacios (por ejemplo access_token).'], ['name' => 'nombre', 'secret' => 'secreto', 'expires_at' => 'vencimiento']);

        return response()->json(Credenciales::cargar($d, $request->user()), 201);
    }

    /** INT-03: las credenciales que pide el conector, en un solo guardado. */
    public function cargarCredenciales(Request $request)
    {
        $d = $request->validate([
            'connector_id' => ['required', 'uuid'], 'secretos' => ['required', 'array', 'min:1', 'max:10'], 'secretos.*' => ['required', 'string', 'min:8', 'max:4000'],
            'vencen' => ['nullable', 'array', 'max:10'], 'vencen.*' => ['nullable', 'date', 'after:today'],
        ], ['secretos.required' => 'Pega al menos una clave.'], ['connector_id' => 'conector', 'secretos.*' => 'la clave', 'vencen.*' => 'el vencimiento']);

        return response()->json(['data' => Credenciales::cargarVarias($d['connector_id'], $d['secretos'], $d['vencen'] ?? [], $request->user())], 201);
    }

    public function rotarCredencial(Request $request, string $id)
    {
        $d = $request->validate(['secret' => ['required', 'string', 'min:8', 'max:4000'], 'expires_at' => ['nullable', 'date', 'after:today']], [],
            ['secret' => 'secreto nuevo', 'expires_at' => 'vencimiento']);

        return response()->json(Credenciales::rotar($id, $d, $request->user()));
    }

    public function revocarCredencial(Request $request, string $id)
    {
        $d = $request->validate(['reason' => ['required', 'string', 'min:10', 'max:300']], [], ['reason' => 'motivo']);

        return response()->json(Credenciales::revocar($id, $d['reason'], $request->user()));
    }
}
