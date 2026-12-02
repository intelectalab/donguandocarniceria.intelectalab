<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\Planes;
use App\Modulos\Ops\Services\Suscripciones;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** SUS-09 Catálogo de planes, SUS-11 Suscripciones de clientes y OPS-04 Suspender o reactivar. */
class PlanController extends Controller
{
    private const MOTIVO = ['required', 'string', 'min:5', 'max:300'];

    public function catalogo()
    {
        return response()->json(Planes::catalogo());
    }

    public function nuevoBorrador(Request $request)
    {
        $d = $request->validate([
            'plan_code' => ['required', 'string', 'regex:/^[A-Za-z][A-Za-z0-9_]{1,19}$/'],
            'name' => ['nullable', 'string', 'min:2', 'max:40'],
            'nuevo' => ['sometimes', 'boolean'],
        ], [], ['plan_code' => 'código del plan', 'name' => 'nombre']);

        return response()->json(Planes::nuevoBorrador($d, $this->quien($request)), 201);
    }

    public function editarBorrador(Request $request, string $id)
    {
        $d = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:40'],
            'description' => ['required', 'string', 'min:5', 'max:300'],
            'price_pen' => ['required', 'numeric', 'min:0', 'max:99999'],
            'users_max' => ['required', 'integer', 'min:1', 'max:9999'],
            'brands_max' => ['required', 'integer', 'min:1', 'max:999'],
            'sites_max' => ['required', 'integer', 'min:1', 'max:999'],
            'all_modules' => ['required', 'boolean'],
            'modules' => ['array', 'max:60'],
            'modules.*' => ['string', 'max:10'],
            'highlights' => ['array', 'max:12'],
            'highlights.*' => ['nullable', 'string', 'max:120'],
            'includes_previous' => ['nullable', 'string', 'max:80'],
            'is_featured' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:99'],
            'trial_days' => ['sometimes', 'integer', 'min:0', 'max:90'],
            'limites' => ['sometimes', 'array', 'max:9'],
            'limites.*.clave' => ['required', 'string', 'in:'.implode(',', array_keys(\App\Modulos\Sus\Services\Suscripcion::LIMITES))],
            'limites.*.valor' => ['nullable', 'integer', 'min:0', 'max:9999999'],
            'limites.*.tipo' => ['required', 'in:HARD,SOFT'],
        ], [], ['name' => 'nombre', 'description' => 'descripción', 'price_pen' => 'precio', 'users_max' => 'usuarios', 'brands_max' => 'marcas',
            'sites_max' => 'locales', 'highlights' => 'lo que incluye', 'includes_previous' => 'texto de lo que incluye del plan anterior']);

        return response()->json(Planes::editarBorrador($id, $d, $this->quien($request)));
    }

    public function borrarBorrador(Request $request, string $id)
    {
        Planes::borrarBorrador($id, $this->quien($request));

        return response()->noContent();
    }

    public function publicar(Request $request, string $id)
    {
        Planes::publicar($id, $this->quien($request));

        return response()->json(Planes::catalogo());
    }

    public function retirar(Request $request, string $codigo)
    {
        $d = $request->validate(['reason' => self::MOTIVO], [], ['reason' => 'motivo']);
        Planes::retirar($codigo, trim($d['reason']), $this->quien($request));

        return response()->json(Planes::catalogo());
    }

    public function suscripciones()
    {
        return response()->json(['data' => Suscripciones::lista()]);
    }

    public function crearSuscripcion(Request $request)
    {
        $d = $request->validate([
            'tenant_id' => ['required', 'uuid'],
            'plan_code' => ['required', 'string', 'max:20'],
            'trial_days' => ['nullable', 'integer', 'min:0', 'max:90'],
            'reason' => self::MOTIVO,
        ], [], ['tenant_id' => 'empresa', 'plan_code' => 'plan', 'trial_days' => 'días de prueba', 'reason' => 'motivo']);

        return response()->json(Suscripciones::crear($d, $this->quien($request)), 201);
    }

    public function suscripcion(string $id)
    {
        return response()->json(Suscripciones::detalle($id));
    }

    public function estado(Request $request, string $id)
    {
        $d = $request->validate([
            'status' => ['required', Rule::in(array_keys(Suscripciones::TRANSICIONES))],
            'reason' => self::MOTIVO,
            'category' => ['nullable', Rule::in(array_keys(Suscripciones::CATEGORIAS_MOTIVO))],
        ], [], ['status' => 'estado', 'reason' => 'motivo', 'category' => 'tipo de motivo']);

        return response()->json(Suscripciones::cambiarEstado($id, $d['status'], trim($d['reason']), $this->quien($request), $d['category'] ?? null));
    }

    /** OPS-04: cambios de estado de todas las empresas. */
    public function cambiosEstado(Request $request)
    {
        $f = $request->validate([
            'tenant' => ['nullable', 'uuid'], 'to_status' => ['nullable', Rule::in(array_keys(Suscripciones::TRANSICIONES))],
            'category' => ['nullable', Rule::in(array_keys(Suscripciones::CATEGORIAS_MOTIVO))], 'search' => ['nullable', 'string', 'max:80'],
            'sort' => ['nullable', 'string', 'max:30'], 'page' => ['nullable', 'integer', 'min:1'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        return response()->json(Suscripciones::cambiosDeEstado($f));
    }

    public function extender(Request $request, string $id)
    {
        $d = $request->validate(['days' => ['required', 'integer', 'min:1', 'max:30'], 'reason' => self::MOTIVO], [], ['days' => 'días', 'reason' => 'motivo']);

        return response()->json(Suscripciones::extenderPrueba($id, (int) $d['days'], trim($d['reason']), $this->quien($request)));
    }

    public function descuento(Request $request, string $id)
    {
        $d = $request->validate(['pct' => ['required', 'numeric', 'min:0', 'max:100'], 'reason' => self::MOTIVO], [], ['pct' => 'descuento', 'reason' => 'motivo']);

        return response()->json(Suscripciones::descuento($id, (float) $d['pct'], trim($d['reason']), $this->quien($request)));
    }

    private function quien(Request $request): array
    {
        return $request->attributes->get('consola_usuario');
    }
}
