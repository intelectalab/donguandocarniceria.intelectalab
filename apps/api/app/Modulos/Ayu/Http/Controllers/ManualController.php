<?php

namespace App\Modulos\Ayu\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ayu\Services\Manual;
use App\Modulos\Ayu\Services\ManualPdf;
use App\Modulos\Seg\Services\Roles;
use App\Support\Access;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** AYU · Manual para quien usa el sistema: lo editado en la consola (AYU-04) y el manual en PDF (AYU-03). */
class ManualController extends Controller
{
    public function ediciones()
    {
        return response()->json(['ediciones' => (object) Manual::ediciones()]);
    }

    /**
     * Perfiles del centro de ayuda: quien administra usuarios o roles ve el manual entero y lo filtra por rol
     * («Aplica a» y los chips de perfil). Al resto no se le devuelve nada: ve solo lo que puede usar.
     */
    public function perfiles(Request $request)
    {
        $user = $request->user();
        if (! Access::can($user, 'seg.user.manage') && ! Access::can($user, 'seg.role.manage')) {
            return response()->json(['completo' => false, 'encendidos' => [], 'roles' => []]);
        }
        $encendidos = Access::for($user)['enabled_modules'];
        $roles = DB::table('roles')->where('status', '<>', 'INACTIVE')->orderByDesc('is_system')->orderBy('name')->get(['id', 'code', 'name']);
        $accesos = Roles::accesos($roles);
        $filas = $roles->map(fn ($r) => [
            'code' => $r->code, 'name' => $r->name,
            'modulos' => array_values(array_keys(array_filter($accesos[$r->id], fn ($letras) => $letras !== ''))),
        ])->filter(fn ($r) => $r['modulos'] !== [])->values();

        return response()->json(['completo' => true, 'encendidos' => array_values($encendidos), 'roles' => $filas]);
    }

    public function pdf(Request $request)
    {
        $user = $request->user();
        // El manual completo (40 módulos, ~480 pantallas) tarda más que el límite normal de PHP. Solo se amplía un límite
        // que ya existe: en consola (pruebas, colas) no hay límite y set_time_limit le pondría uno a todo el proceso.
        if ((int) ini_get('max_execution_time') > 0) {
            @set_time_limit(180);
        }
        $pdf = ManualPdf::generar(ManualPdf::datos($request->all(), $user), $user);

        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="manual-de-uso-'.now('America/Lima')->format('Y-m-d').'.pdf"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store',
        ]);
    }
}
