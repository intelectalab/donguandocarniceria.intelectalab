<?php

namespace App\Modulos\Alm\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Alm\Services\MinimosService;
use App\Support\Access;
use App\Support\Paginas;
use Illuminate\Http\Request;

/** ALM-11 · Stock bajo mínimo: productos por local con su mínimo (fijado o por venta) y lo disponible. */
class MinimoController extends Controller
{
    public function index(Request $r)
    {
        $f = $r->validate([
            'establishment_id' => 'nullable|uuid', 'q' => 'nullable|string|max:80', 'ver' => 'nullable|in:bajos,todos',
            'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $a = Access::for($r->user());
        $filas = MinimosService::filas([
            'establishments' => $a['establishments'] ?: null, 'brands' => $a['brands'] ?: null,
            'establishment_id' => $f['establishment_id'] ?? null, 'q' => $f['q'] ?? null, 'solo_bajos' => ($f['ver'] ?? 'bajos') === 'bajos',
        ]);
        $todas = MinimosService::filas(['establishments' => $a['establishments'] ?: null, 'brands' => $a['brands'] ?: null, 'establishment_id' => $f['establishment_id'] ?? null]);

        return response()->json(Paginas::deLista($filas, $f) + [
            'resumen' => [
                'bajos' => count(array_filter($todas, fn ($x) => $x['bajo'])),
                'evaluados' => count($todas),
                'manuales' => count(array_filter($todas, fn ($x) => $x['fuente'] === 'MANUAL')),
                'dias_cobertura' => MinimosService::diasCobertura(),
                'dias_venta' => MinimosService::DIAS_VENTA,
                'lleva_inventario' => MinimosService::llevaInventario($a['establishments'] ?: null),
            ],
        ]);
    }

    public function guardar(Request $r)
    {
        $d = $r->validate(['establishment_id' => 'required|uuid', 'variant_id' => 'required|uuid', 'min_qty' => 'nullable|numeric|gt:0|max:1000000']);
        MinimosService::guardar($r->user(), $d['establishment_id'], $d['variant_id'], isset($d['min_qty']) ? (float) $d['min_qty'] : null);

        return response()->json(['ok' => true]);
    }
}
