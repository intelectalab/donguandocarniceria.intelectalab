<?php

namespace App\Modulos\Alm\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Alm\Services\StockLocalService;
use App\Support\Paginas;
use Illuminate\Http\Request;

/** Registrar stock sencillo por local y elegir si el local vende con control de stock. */
class StockLocalController extends Controller
{
    public function index(Request $r)
    {
        $f = $r->validate(['establishment_id' => 'nullable|uuid', 'q' => 'nullable|string|max:80',
            'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $locales = StockLocalService::locales($r->user());
        $local = $f['establishment_id'] ?? (count($locales) === 1 ? $locales[0]['id'] : null);
        $filas = $local ? StockLocalService::productos($r->user(), $local, $f['q'] ?? null) : [];

        return response()->json(Paginas::deLista($filas, $f) + ['locales' => $locales, 'establishment_id' => $local]);
    }

    public function registrar(Request $r)
    {
        $d = $r->validate([
            'establishment_id' => 'required|uuid',
            'lines' => 'required|array|min:1|max:200',
            'lines.*.variant_id' => 'required|uuid|distinct',
            'lines.*.qty' => 'required|numeric|min:0|max:1000000',
        ]);

        return response()->json(StockLocalService::registrar($r->user(), $d['establishment_id'], $d['lines']));
    }

    public function control(Request $r)
    {
        $d = $r->validate(['establishment_id' => 'required|uuid', 'stock_control' => 'required|boolean']);
        StockLocalService::fijarControl($r->user(), $d['establishment_id'], (bool) $d['stock_control']);

        return response()->json(['ok' => true]);
    }
}
