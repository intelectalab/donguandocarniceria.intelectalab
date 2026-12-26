<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\DatosEmpresa;
use App\Modulos\Ops\Services\Empresas;
use App\Modulos\Ops\Services\SaludEmpresas;
use App\Modulos\Plt\Http\Controllers\EmpresaController as EmpresaPlt;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** OPS-02 Empresas, OPS-03 Ficha de la empresa y el alta de una empresa desde la consola. */
class EmpresaController extends Controller
{
    public function index()
    {
        return response()->json(['data' => Empresas::lista(), 'salud_cortes' => SaludEmpresas::cortes()]);
    }

    /** «Recalcular salud»: guarda la foto del día de todas las empresas. */
    public function recalcularSalud(Request $request)
    {
        return response()->json(['empresas' => SaludEmpresas::guardarFotos($request->attributes->get('consola_usuario'))]);
    }

    public function show(string $id)
    {
        return response()->json(Empresas::ficha($id));
    }

    public function opciones()
    {
        return response()->json(Empresas::opcionesAlta());
    }

    public function store(Request $request)
    {
        $d = $request->validate([
            'ruc' => ['required', 'string', 'size:11'],
            'legal_name' => ['required', 'string', 'min:3', 'max:200'],
            'trade_name' => ['required', 'string', 'min:2', 'max:80'],
            'tax_regime' => ['required', Rule::in(EmpresaPlt::REGIMENES)],
            'fiscal_address' => ['required', 'string', 'min:5', 'max:250'],
            'business_type' => ['required', Rule::in(array_keys(Empresas::RUBROS))],
            'plan_code' => ['required', 'string', 'max:20'],
            'trial_days' => ['nullable', 'integer', 'min:1', 'max:60'],
            'admin_name' => ['required', 'string', 'min:3', 'max:120'],
            'admin_email' => ['required', 'email', 'max:80'],
            'admin_phone' => ['nullable', 'string', 'regex:/^\+?\d{9,15}$/'],
            'hostname' => ['nullable', 'string', 'max:120', 'regex:/^(?=.{3,120}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i'],
            'subdomain' => ['nullable', 'string', 'max:63'],
        ], [], [
            'legal_name' => 'razón social', 'trade_name' => 'nombre comercial', 'tax_regime' => 'régimen tributario', 'fiscal_address' => 'domicilio fiscal',
            'business_type' => 'rubro', 'plan_code' => 'plan', 'trial_days' => 'días de prueba', 'admin_name' => 'nombre del administrador',
            'admin_email' => 'correo del administrador', 'admin_phone' => 'celular del administrador', 'hostname' => 'dominio', 'subdomain' => 'dirección en GestionCarnica',
        ]);

        return response()->json(Empresas::alta($d, $request->attributes->get('consola_usuario')), 201);
    }

    /** OPS-03 «Editar datos»: corrige los datos de la empresa (RUC con su dígito verificador; RN-ONB-01 y 02 en el servicio). */
    public function editar(Request $request, string $id)
    {
        $d = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:200'],
            'short' => ['required', 'string', 'min:2', 'max:80'],
            'ruc' => ['required', 'string', 'size:11', 'regex:/^\d{11}$/'],
            'business_type' => ['nullable', Rule::in(array_keys(Empresas::RUBROS))],
            'address' => ['nullable', 'string', 'max:250'],
            'phone' => ['nullable', 'string', 'regex:/^\+?[0-9 ()-]{6,20}$/'],
            'email' => ['nullable', 'email:rfc,strict', 'max:120'],
            'website' => ['nullable', 'string', 'max:200'],
        ], ['ruc.regex' => 'El RUC tiene 11 dígitos.', 'phone.regex' => 'Escribe solo números (puede empezar con +).'], [
            'name' => 'razón social', 'short' => 'nombre comercial', 'business_type' => 'rubro', 'address' => 'dirección',
            'phone' => 'teléfono', 'email' => 'correo', 'website' => 'sitio web',
        ]);

        return response()->json(DatosEmpresa::editar($id, $d, $request->attributes->get('consola_usuario')));
    }

    /** «Corregir datos» de uno de sus administradores: nombre, correo (que no use otro usuario de la empresa) y celular. */
    public function corregirAdministrador(Request $request, string $id, string $usuario)
    {
        $d = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'email' => ['required', 'email:rfc,strict', 'max:80'],
            'phone' => ['nullable', 'string', 'regex:/^\+?\d{9,15}$/'],
        ], ['phone.regex' => 'El celular tiene de 9 a 15 dígitos (puede empezar con +).'], ['name' => 'nombre', 'email' => 'correo', 'phone' => 'celular']);

        return response()->json(DatosEmpresa::corregirAdmin($id, $usuario, $d, $request->attributes->get('consola_usuario')));
    }

    /** Deshabilitar (con motivo) o habilitar el acceso de uno de sus administradores. */
    public function accesoAdministrador(Request $request, string $id, string $usuario)
    {
        $d = $request->validate([
            'habilitar' => ['required', 'boolean'],
            'reason' => ['required_if:habilitar,false', 'nullable', 'string', 'min:5', 'max:250'],
        ], ['reason.required_if' => 'Escribe el motivo para deshabilitar el acceso.'], ['reason' => 'motivo']);

        return response()->json(DatosEmpresa::accesoAdmin($id, $usuario, (bool) $d['habilitar'], $d['reason'] ?? null, $request->attributes->get('consola_usuario')));
    }

    /** «Reenviar acceso»: código nuevo para que cree su contraseña. */
    public function reenviarAcceso(Request $request, string $id, string $usuario)
    {
        return response()->json(DatosEmpresa::reenviarAcceso($id, $usuario, $request->attributes->get('consola_usuario')));
    }
}
