<?php

namespace App\Modulos\Cat\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Cat\Services\Categorias;
use App\Support\Access;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** CAT-13 Categorías: lista con ventas, crear y editar, ordenar, y mover productos de una a otra. */
class CategoriaController extends Controller
{
    public function lista(Request $request)
    {
        $dias = (int) $request->query('dias', 30);

        return response()->json(Categorias::lista(in_array($dias, [7, 30, 90], true) ? $dias : 30, $this->marcas($request)));
    }

    public function productos(Request $request, string $id)
    {
        return response()->json(Categorias::productos($id, $this->marcas($request)));
    }

    public function crear(Request $request)
    {
        $c = Categorias::guardar(null, $this->validar($request));

        return response()->json(['id' => $c->id], 201);
    }

    public function editar(Request $request, string $id)
    {
        return response()->json(['id' => Categorias::guardar($id, $this->validar($request))->id]);
    }

    public function mover(Request $request, string $id)
    {
        $d = $request->validate([
            'destino' => ['required', 'uuid'],
            'productos' => ['nullable', 'array', 'max:2000'],
            'productos.*' => ['uuid', 'distinct'],
        ], ['destino.required' => 'Elige la categoría de destino.']);

        return response()->json(['movidos' => Categorias::mover($id, $d['destino'], $d['productos'] ?? null, $this->marcas($request))]);
    }

    public function reordenar(Request $request, string $id)
    {
        $d = $request->validate(['dir' => ['required', Rule::in([-1, 1])]]);
        Categorias::reordenar($id, (int) $d['dir']);

        return response()->json(['ok' => true]);
    }

    public function plantilla()
    {
        return response()->json(['creadas' => Categorias::aplicarPlantilla()]);
    }

    private function marcas(Request $request): array
    {
        return Access::for($request->user())['brands'] ?? [];
    }

    private function validar(Request $request): array
    {
        $request->merge(['code' => mb_strtoupper(trim((string) $request->input('code')))]);

        return $request->validate([
            'code' => ['required', 'regex:/^[A-Z0-9_ ]{2,40}$/'],
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'line' => ['required', Rule::in(ProductoController::LINEAS)],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:99999'],
            'color' => ['nullable', Rule::in(array_keys(Categorias::COLORES))],
            'show_pos' => ['boolean'],
            'show_web' => ['boolean'],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE'])],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'code.required' => 'Escribe el código de la categoría (por ejemplo, RES).',
            'code.regex' => 'El código tiene de 2 a 40 letras, números o guiones bajos. Ej.: MENUDENCIA.',
            'name.required' => 'Escribe el nombre de la categoría.',
            'name.min' => 'Escribe el nombre de la categoría.',
        ]);
    }
}
