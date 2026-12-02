<?php

namespace App\Modulos\Onb\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Onb\Services\Registro;
use App\Modulos\Plt\Services\Padron;
use Illuminate\Support\Facades\DB;
use App\Modulos\Ops\Services\Empresas;
use App\Modulos\Plt\Http\Controllers\EmpresaController as EmpresaPlt;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** ONB-01 Registro desde la página pública y ONB-16 Registros y altas (consola), con los pedidos de demo. */
class RegistroController extends Controller
{
    /* ------------------------------------------------------------------ página pública */

    public function registrar(Request $request)
    {
        // «sitio_web» es una trampa para robots: si viene llena se responde igual y no se guarda nada.
        if (filled($request->input('sitio_web'))) {
            return response()->json(['email' => mb_strtolower((string) $request->input('email')), 'message' => 'Te enviamos un código a tu correo.'], 201);
        }
        $d = $request->validate([
            'ruc' => ['required', 'string', 'size:11'],
            'legal_name' => ['required', 'string', 'min:3', 'max:200'],
            'trade_name' => ['required', 'string', 'min:2', 'max:80'],
            'business_type' => ['required', Rule::in(array_keys(Empresas::RUBROS))],
            'tax_regime' => ['required', Rule::in(EmpresaPlt::REGIMENES)],
            'fiscal_address' => ['required', 'string', 'min:5', 'max:250'],
            'plan_code' => ['required', 'string', 'max:20'],
            'contact_name' => ['required', 'string', 'min:3', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^\+?\d{9,15}$/'],
            'password' => ['required', 'string', 'max:200', 'confirmed'],
            'source' => ['nullable', 'string', 'max:200'],
            'how_found' => ['nullable', Rule::in(array_keys(Registro::ORIGENES))],
            'terms' => ['accepted'],
        ], [
            'terms.accepted' => 'Acepta los términos y la política de privacidad para crear tu cuenta.',
            'phone.regex' => 'Escribe tu celular con 9 dígitos (solo números).',
        ], [
            'legal_name' => 'razón social', 'trade_name' => 'nombre comercial', 'business_type' => 'rubro', 'tax_regime' => 'régimen tributario',
            'fiscal_address' => 'domicilio fiscal', 'plan_code' => 'plan', 'contact_name' => 'tu nombre', 'email' => 'correo', 'phone' => 'celular',
            'how_found' => 'cómo nos conociste',
        ]);
        $r = Registro::registrar($d, $request->ip(), $request->userAgent());

        return response()->json($r + ['message' => 'Te enviamos un código a tu correo.'], 201);
    }

    /** ONB-01: consulta del RUC en el padrón de SUNAT (razón social, estado, condición y domicilio fiscal). */
    public function consultarRuc(string $ruc)
    {
        $r = Padron::consultar($ruc);
        if (! $r['ok']) {
            return response()->json(['message' => $r['error'], 'code' => 'RN-ONB-01', 'errors' => ['ruc' => [$r['error']]]], 422);
        }
        // Un RUC que ya es cliente no muestra sus datos: solo que ya tiene cuenta.
        if (DB::selectOne('SELECT platform_ruc_in_use(?) AS si', [$r['ruc']])->si) {
            return response()->json(['ok' => true, 'encontrado' => false, 'ruc' => $r['ruc'], 'puede_registrarse' => false,
                'motivo' => 'Ese RUC ya tiene una cuenta en GestionCarnica. Si trabajas en esa empresa, pide tu acceso a su administrador.']);
        }

        return response()->json($r);
    }

    public function verificar(Request $request)
    {
        $d = $request->validate(['email' => ['required', 'email', 'max:120'], 'codigo' => ['required', 'string', 'max:10']], [], ['codigo' => 'código']);

        return response()->json(Registro::verificar($d['email'], $d['codigo']));
    }

    /* ------------------------------------------------------------------ consola */

    public function lista()
    {
        return response()->json(['data' => Registro::lista()]);
    }

    public function altas()
    {
        return response()->json(Registro::altas());
    }

    public function recordar(Request $request, string $tenant)
    {
        return response()->json(Registro::recordarPasos($tenant, $request->attributes->get('consola_usuario')));
    }

    public function rechazar(Request $request, string $id)
    {
        $d = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:300']], [], ['reason' => 'motivo']);
        Registro::rechazar($id, trim($d['reason']), $request->attributes->get('consola_usuario'));

        return response()->noContent();
    }

    public function demos()
    {
        return response()->json(['data' => Registro::pedidosDemo()]);
    }

    public function atenderDemo(Request $request, string $id)
    {
        $d = $request->validate(['attended' => ['required', 'boolean'], 'note' => ['nullable', 'string', 'max:300']], [], ['note' => 'nota']);
        Registro::atenderDemo($id, (bool) $d['attended'], $d['note'] ?? null, $request->attributes->get('consola_usuario'));

        return response()->noContent();
    }
}
