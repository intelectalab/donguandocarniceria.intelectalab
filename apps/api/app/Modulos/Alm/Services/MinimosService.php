<?php

namespace App\Modulos\Alm\Services;

use App\Models\User;
use App\Modulos\Alm\Services\Soporte as S;
use App\Support\Access;
use App\Support\Params;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * Stock bajo mínimo por producto y local (decisión del 21/12/2026: «los dos»).
 *
 *  Mínimo = el que fijó la persona en stock_minimums (fuente MANUAL); si no hay, la venta diaria promedio de los
 *  últimos 28 días × alm_min_cover_days (2) (fuente VENTA). La venta son las salidas SALE del kardex, que cubren
 *  los pedidos y el mostrador, en la unidad del stock (kg o unidades).
 *  Disponible = saldo − reservado en los almacenes del local (sin tránsito ni lotes rechazados o retirados).
 *  Bajo mínimo = disponible < mínimo. Un producto sin venta y sin mínimo fijado no se evalúa.
 */
final class MinimosService
{
    public const DIAS_VENTA = 28;

    public static function diasCobertura(): float
    {
        return max(0.5, (float) (Params::get('alm_min_cover_days') ?? 2));
    }

    /** ¿Hay inventario en estos locales? Mientras la empresa no lleve stock aquí, «bajo mínimo» no dice nada. */
    public static function llevaInventario(?array $locales): bool
    {
        return DB::table('stock_movements as m')->join('warehouses as w', 'w.id', '=', 'm.warehouse_id')
            ->when($locales, fn ($q) => $q->whereIn('w.establishment_id', $locales))->exists();
    }

    /**
     * Filas evaluadas (producto × local), las bajo mínimo primero y luego por días de cobertura.
     *
     * @param  array{establishments?: ?array, brands?: ?array, establishment_id?: ?string, q?: ?string, solo_bajos?: bool}  $f
     */
    public static function filas(array $f = []): array
    {
        $locales = $f['establishments'] ?? null;
        $local = $f['establishment_id'] ?? null;
        $marcas = $f['brands'] ?? null;
        $dias = self::diasCobertura();
        $desde = now('America/Lima')->subDays(self::DIAS_VENTA)->startOfDay();

        $enAlcance = fn ($q, string $col) => $q->when($locales, fn ($x) => $x->whereIn($col, $locales))->when($local, fn ($x) => $x->where($col, $local));

        $venta = $enAlcance(DB::table('stock_movements as m')->join('warehouses as w', 'w.id', '=', 'm.warehouse_id')
            ->where('m.movement_type', 'SALE')->where('m.moved_at', '>=', $desde), 'w.establishment_id')
            ->groupBy('w.establishment_id', 'm.variant_id')
            ->selectRaw('w.establishment_id, m.variant_id, abs(sum(m.qty)) as vendido')->get()
            ->keyBy(fn ($r) => $r->establishment_id.'|'.$r->variant_id);

        $manual = $enAlcance(DB::table('stock_minimums as s'), 's.establishment_id')
            ->get(['s.establishment_id', 's.variant_id', 's.min_qty', 's.updated_at'])
            ->keyBy(fn ($r) => $r->establishment_id.'|'.$r->variant_id);

        $disponible = $enAlcance(DB::table('stock_balances as b')->join('warehouses as w', 'w.id', '=', 'b.warehouse_id')
            ->leftJoin('lots as l', 'l.id', '=', 'b.lot_id')
            ->where('w.wh_type', '<>', 'TRANSIT')
            ->where(fn ($q) => $q->whereNull('b.lot_id')->orWhereNotIn('l.qc_status', ['REJECTED', 'RECALLED'])), 'w.establishment_id')
            ->groupBy('w.establishment_id', 'b.variant_id')
            ->selectRaw('w.establishment_id, b.variant_id, sum(b.qty - b.reserved_qty) as disp')->get()
            ->keyBy(fn ($r) => $r->establishment_id.'|'.$r->variant_id);

        $claves = $manual->keys()->merge($venta->filter(fn ($v) => (float) $v->vendido > S::EPS)->keys())->unique()->values();
        if ($claves->isEmpty()) {
            return [];
        }
        $variantes = DB::table('product_variants as v')->leftJoin('brands as b', 'b.id', '=', 'v.brand_id')
            ->whereIn('v.id', $claves->map(fn ($k) => explode('|', $k)[1])->unique()->all())
            ->when($marcas, fn ($q) => $q->whereIn('v.brand_id', $marcas))
            ->get(['v.id', 'v.sku', 'v.name', 'v.sale_mode', 'v.brand_id', 'b.name as brand_name'])->keyBy('id');
        $nombresLocal = DB::table('establishments')->get(['id', DB::raw('coalesce(short, name) as nombre')])->pluck('nombre', 'id');

        $texto = mb_strtolower(trim((string) ($f['q'] ?? '')));
        $filas = [];
        foreach ($claves as $k) {
            [$est, $var] = explode('|', $k);
            $v = $variantes[$var] ?? null;
            if (! $v) {
                continue; // fuera de las marcas de la persona
            }
            if ($texto !== '' && ! str_contains(mb_strtolower($v->sku.' '.$v->name), $texto)) {
                continue;
            }
            $diaria = (float) ($venta[$k]->vendido ?? 0) / self::DIAS_VENTA;
            $esManual = isset($manual[$k]);
            $minimo = $esManual ? (float) $manual[$k]->min_qty : round($diaria * $dias, 3);
            $disp = (float) ($disponible[$k]->disp ?? 0);
            $bajo = $minimo > S::EPS && $disp < $minimo - S::EPS;
            if (($f['solo_bajos'] ?? false) && ! $bajo) {
                continue;
            }
            $filas[] = [
                'id' => $k, 'establishment_id' => $est, 'establishment_name' => $nombresLocal[$est] ?? '—',
                'variant_id' => $var, 'sku' => $v->sku, 'variant_name' => $v->name, 'sale_mode' => $v->sale_mode,
                'brand_id' => $v->brand_id, 'brand_name' => $v->brand_name,
                'disponible' => S::t($disp), 'minimo' => S::t($minimo), 'fuente' => $esManual ? 'MANUAL' : 'VENTA',
                'minimo_manual' => $esManual ? S::t($manual[$k]->min_qty) : null,
                'venta_diaria' => S::t($diaria), 'cobertura_dias' => $diaria > S::EPS ? round(max(0, $disp) / $diaria, 1) : null,
                'bajo' => $bajo, 'falta' => $bajo ? S::t($minimo - max(0, $disp)) : '0',
            ];
        }
        usort($filas, fn ($a, $b) => [$b['bajo'], $a['cobertura_dias'] ?? INF, $a['variant_name']] <=> [$a['bajo'], $b['cobertura_dias'] ?? INF, $b['variant_name']]);

        return $filas;
    }

    /** Fija (o quita, con null) el mínimo de un producto en un local del alcance de la persona. */
    public static function guardar(User $u, string $local, string $variante, ?float $minimo): void
    {
        $a = Access::for($u);
        if (! DB::table('establishments')->where('id', $local)->exists() || ($a['establishments'] && ! in_array($local, $a['establishments'], true))) {
            abort(404, 'Local no encontrado.');
        }
        $marca = DB::table('product_variants')->where('id', $variante)->value('brand_id');
        if (! DB::table('product_variants')->where('id', $variante)->exists() || ($a['brands'] && ! in_array($marca, $a['brands'], true))) {
            abort(404, 'Producto no encontrado.');
        }
        if ($minimo === null) {
            DB::table('stock_minimums')->where('establishment_id', $local)->where('variant_id', $variante)->delete();

            return;
        }
        if ($minimo <= 0 || $minimo > 1000000) {
            throw new RuleError('RN-ALM-MIN', 'El mínimo debe ser mayor que 0 (para quitarlo, déjalo vacío).');
        }
        DB::table('stock_minimums')->upsert(
            [['establishment_id' => $local, 'variant_id' => $variante, 'min_qty' => round($minimo, 3), 'updated_by' => $u->id, 'updated_at' => now()]],
            ['tenant_id', 'establishment_id', 'variant_id'], ['min_qty', 'updated_by', 'updated_at']);
    }
}
