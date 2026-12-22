<?php

namespace App\Modulos\Alm\Services;

use App\Models\User;
use App\Modulos\Alm\Services\Soporte as S;
use App\Support\Access;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Registrar stock sencillo (21/12/2026): se elige el local y se escribe cuánto hay de cada producto. El sistema deja
 * el almacén de venta del local en esa cantidad con un ajuste (ADJUSTMENT), al costo estándar. Sirve como stock
 * inicial y para corregir después. Un producto con lote recibe un lote de apertura liberado que vence según su vida
 * útil. Si el local no tiene almacén de venta, se crea uno y se le asigna a las cajas del local que no tienen almacén.
 */
final class StockLocalService
{
    /** Locales del alcance de la persona con su modo y si ya tienen stock. */
    public static function locales(User $u): array
    {
        $a = Access::for($u);

        return DB::table('establishments as e')->when($a['establishments'], fn ($q) => $q->whereIn('e.id', $a['establishments']))
            ->orderBy('e.name')->get(['e.id', 'e.name', 'e.short', 'e.stock_control'])
            ->map(function ($e) {
                $almacen = self::almacenDeVenta($e->id);

                return [
                    'id' => $e->id, 'nombre' => $e->short ?: $e->name, 'stock_control' => (bool) $e->stock_control,
                    'almacen' => $almacen ? ['id' => $almacen->id, 'name' => $almacen->name] : null,
                    'tiene_stock' => DB::table('stock_movements as m')->join('warehouses as w', 'w.id', '=', 'm.warehouse_id')->where('w.establishment_id', $e->id)->exists(),
                ];
            })->all();
    }

    /** Locales que todavía no empiezan: controlan stock y no registran ningún movimiento. */
    public static function pendientes(User $u): array
    {
        return array_values(array_filter(self::locales($u), fn ($l) => $l['stock_control'] && ! $l['tiene_stock']));
    }

    public static function almacenDeVenta(string $local): ?object
    {
        return DB::table('warehouses')->where('establishment_id', $local)->where('status', 'ACTIVE')->where('allows_sale', true)
            ->orderBy('pick_priority')->orderBy('code')->first(['id', 'name', 'code']);
    }

    /** Productos vendibles de las marcas de la persona con lo que hay hoy en el almacén de venta del local. */
    public static function productos(User $u, string $local, ?string $q = null): array
    {
        self::validarLocal($u, $local);
        $a = Access::for($u);
        $almacen = self::almacenDeVenta($local);
        $t = '%'.addcslashes(mb_strtolower(trim((string) $q)), '%_\\').'%';
        $vs = DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')->leftJoin('brands as b', 'b.id', '=', 'v.brand_id')
            ->where('v.status', 'ACTIVE')->where('v.sellable', true)
            ->when($a['brands'], fn ($x) => $x->whereIn('v.brand_id', $a['brands']))
            ->when(trim((string) $q) !== '', fn ($x) => $x->where(fn ($y) => $y->whereRaw('lower(v.name) like ?', [$t])->orWhereRaw('lower(v.sku) like ?', [$t])->orWhere('v.barcode', trim((string) $q))))
            ->orderBy('v.name')->get(['v.id', 'v.sku', 'v.name', 'v.sale_mode', 'v.std_cost', 'p.requires_lot', 'b.name as brand_name']);
        $hay = $almacen ? DB::table('stock_balances')->where('warehouse_id', $almacen->id)->whereIn('variant_id', $vs->pluck('id'))
            ->groupBy('variant_id')->selectRaw('variant_id, sum(qty) q')->pluck('q', 'variant_id') : collect();

        return $vs->map(fn ($v) => [
            'id' => $v->id, 'variant_id' => $v->id, 'sku' => $v->sku, 'name' => $v->name, 'sale_mode' => $v->sale_mode, 'brand_name' => $v->brand_name,
            'requires_lot' => (bool) $v->requires_lot, 'actual' => S::t((float) ($hay[$v->id] ?? 0)),
        ])->all();
    }

    /**
     * Deja cada producto en la cantidad contada. Devuelve cuántos cambiaron.
     *
     * @param  list<array{variant_id: string, qty: mixed}>  $lineas
     */
    public static function registrar(User $u, string $local, array $lineas): array
    {
        self::validarLocal($u, $local);
        $marcas = Access::for($u)['brands'];

        return DB::transaction(function () use ($u, $local, $lineas, $marcas) {
            $almacen = self::almacenDeVenta($local) ?? self::crearAlmacen($local);
            $cambios = 0;
            foreach ($lineas as $l) {
                $v = DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')->where('v.id', $l['variant_id'])
                    ->first(['v.id', 'v.product_id', 'v.sku', 'v.name', 'v.std_cost', 'v.brand_id', 'p.requires_lot', 'p.shelf_life_days']);
                if (! $v || ($marcas && ! in_array($v->brand_id, $marcas, true))) {
                    abort(404, 'Producto no encontrado.');
                }
                $nueva = S::q($l['qty']);
                $actual = (float) DB::table('stock_balances')->where('warehouse_id', $almacen->id)->where('variant_id', $v->id)->sum('qty');
                $dif = S::q($nueva - $actual);
                if (abs($dif) < S::EPS) {
                    continue;
                }
                $motivo = $actual < S::EPS ? 'Stock inicial registrado en el local' : 'Corrección del stock del local';
                $base = ['type' => 'ADJUSTMENT', 'warehouse_id' => $almacen->id, 'variant_id' => $v->id, 'unit_cost' => (float) $v->std_cost,
                    'source_type' => 'ALM_STOCK_LOCAL', 'reason' => $motivo, 'allow_unreleased' => true];
                if ($dif > 0) {
                    InventarioService::mover($base + ['qty' => $dif, 'lot_id' => $v->requires_lot ? self::loteApertura($v) : null], $u);
                } else {
                    // Baja: de los saldos del almacén, primero lo que vence después (se conserva lo más fresco al final).
                    $falta = abs($dif);
                    $saldos = DB::table('stock_balances as b')->leftJoin('lots as l', 'l.id', '=', 'b.lot_id')
                        ->where('b.warehouse_id', $almacen->id)->where('b.variant_id', $v->id)->where('b.qty', '>', S::EPS)
                        ->orderByRaw('l.expiry_date asc nulls first')->get(['b.lot_id', 'b.qty', 'b.reserved_qty']);
                    foreach ($saldos as $b) {
                        $toma = S::q(min($falta, (float) $b->qty - (float) $b->reserved_qty));
                        if ($toma < S::EPS) {
                            continue;
                        }
                        InventarioService::mover($base + ['qty' => -$toma, 'lot_id' => $b->lot_id], $u);
                        $falta = S::q($falta - $toma);
                        if ($falta < S::EPS) {
                            break;
                        }
                    }
                    if ($falta > S::EPS) {
                        RuleError::fail('RN-ALM-09', "{$v->name}: hay ".S::t($falta).' reservado para pedidos; no se puede bajar de lo reservado.');
                    }
                }
                $cambios++;
            }

            return ['cambios' => $cambios, 'almacen' => ['id' => $almacen->id, 'name' => $almacen->name]];
        });
    }

    /** Vender con o sin control de stock en un local. */
    public static function fijarControl(User $u, string $local, bool $controla): void
    {
        self::validarLocal($u, $local);
        DB::table('establishments')->where('id', $local)->update(['stock_control' => $controla, 'updated_at' => now()]);
    }

    private static function validarLocal(User $u, string $local): void
    {
        $a = Access::for($u);
        if (! DB::table('establishments')->where('id', $local)->exists() || ($a['establishments'] && ! in_array($local, $a['establishments'], true))) {
            abort(404, 'Local no encontrado.');
        }
    }

    private static function crearAlmacen(string $local): object
    {
        $e = DB::table('establishments')->where('id', $local)->first(['id', 'name', 'short']);
        $base = 'VTA-'.strtoupper(Str::limit(preg_replace('/[^A-Za-z0-9]/', '', Str::ascii($e->short ?: $e->name)) ?: 'LOCAL', 8, ''));
        $codigo = $base;
        for ($i = 2; DB::table('warehouses')->where('code', $codigo)->exists(); $i++) {
            $codigo = $base.'-'.$i;
        }
        $w = AlmacenesService::guardar(['code' => $codigo, 'name' => 'Almacén de venta · '.($e->short ?: $e->name), 'wh_type' => 'STORE',
            'establishment_id' => $local, 'allows_sale' => true], null);
        DB::table('pos_terminals')->where('establishment_id', $local)->whereNull('warehouse_id')->update(['warehouse_id' => $w->id, 'updated_at' => now()]);

        return (object) ['id' => $w->id, 'name' => $w->name, 'code' => $codigo];
    }

    private static function loteApertura(object $v): string
    {
        $hoy = S::hoy();
        $codigo = 'INI-'.now('America/Lima')->format('ymd').'-'.strtoupper(Str::random(4));

        return DB::table('lots')->insertGetId([
            'product_id' => $v->product_id, 'variant_id' => $v->id, 'code' => $codigo, 'origin' => 'OPENING',
            'production_date' => $hoy->toDateString(), 'expiry_date' => $hoy->addDays(max(1, (int) ($v->shelf_life_days ?: 7)))->toDateString(),
            'qc_status' => 'RELEASED', 'unit_cost' => (float) $v->std_cost, 'released_at' => now(), 'created_at' => now(), 'updated_at' => now(),
        ], 'id');
    }
}
