<?php

namespace App\Modulos\Csg\Services;

use App\Models\User;
use App\Modulos\Canales\Soporte as S;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * CSG-01, CSG-15, CSG-16 y CSG-17: cifras por punto y mes (KPI-CSG-01 a 09), ranking, rentabilidad con
 * recomendación y stock en puntos con vencimientos.
 */
final class IndicadoresService
{
    /** [desde, hasta] del mes AAAA-MM (el actual si viene vacío). */
    public static function mes(?string $mes = null): array
    {
        $d = $mes ? CarbonImmutable::parse(substr($mes, 0, 7).'-01') : S::hoy()->startOfMonth();

        return [$d->toDateString(), $d->endOfMonth()->toDateString()];
    }

    /** Cifras de un punto en un rango de fechas (normalmente un mes). */
    public static function delMes(object $p, string $desde, string $hasta): array
    {
        $hoy = S::fecha();
        $conteos = DB::table('consignment_visit_counts')->where('point_id', $p->id)->whereBetween('sale_date', [$desde, $hasta])->get();
        $venta = S::r($conteos->sum(fn ($c) => (float) $c->sold_qty * (float) $c->unit_price));
        $vendidas = S::r($conteos->sum('sold_qty'), 3);
        $reg = DB::table('consignment_register as r')->leftJoin('consignment_register as o', 'o.id', '=', 'r.reversal_of')
            ->where('r.point_id', $p->id)->whereBetween('r.entry_date', [$desde, $hasta])->get(['r.entry_type', 'r.qty', 'o.entry_type as original_type']);
        $entregadas = S::r($reg->filter(fn ($e) => $e->entry_type === 'DELIVERY' || ($e->entry_type === 'REVERSAL' && $e->original_type === 'DELIVERY'))->sum('qty'), 3);
        $devueltas = S::r(-$reg->where('entry_type', 'RETURN')->sum('qty'), 3);
        $vencidas = S::r(-$reg->where('entry_type', 'WITHDRAWAL')->sum('qty'), 3);
        $aCosto = (float) DB::table('consignment_visit_counts as c')->join('consignment_visits as v', 'v.id', '=', 'c.visit_id')
            ->leftJoin('lots as l', 'l.id', '=', 'c.lot_id')->join('product_variants as pv', 'pv.id', '=', 'c.variant_id')
            ->where('c.point_id', $p->id)->whereBetween('v.planned_date', [$desde, $hasta])
            ->sum(DB::raw('(c.expired_qty + c.returned_qty) * coalesce(l.unit_cost, pv.std_cost, 0)'));
        $visitas = DB::table('consignment_visits')->where('point_id', $p->id)->where('status', 'DONE')->whereBetween('planned_date', [$desde, $hasta])->get();
        $planificadas = DB::table('consignment_visits')->where('point_id', $p->id)->whereBetween('planned_date', [$desde, $hasta])
            ->where(fn ($q) => $q->whereIn('status', ['DONE', 'MISSED', 'IN_PROGRESS'])->orWhere(fn ($x) => $x->where('status', 'PLANNED')->where('planned_date', '<', $hoy)))->count();
        $c = Base::contratoVigente($p->id, min($hasta, $hoy)) ?? DB::table('consignment_contracts')->where('point_id', $p->id)->orderByDesc('valid_from')->first();
        $cm = Base::comision($c, $venta);
        $costoVisitas = S::r($visitas->sum(fn ($v) => $v->visit_cost !== null ? (float) $v->visit_cost : Base::costoVisita($p)));
        $neto = S::r($venta - $cm['amount'] - $costoVisitas - $aCosto);
        $meta = DB::table('consignment_targets')->where('point_id', $p->id)->where('period', substr($desde, 0, 8).'01')->value('target_amount');
        $stock = Base::stock($p);
        $diaria = $vendidas / max(1, S::dias($desde, min($hasta, $hoy)) + 1);

        return [
            'sales' => $venta, 'sold_units' => $vendidas, 'delivered_units' => $entregadas, 'returned_units' => $devueltas, 'expired_units' => $vencidas,
            'expired_cost' => S::r($aCosto), 'visits' => $visitas->count(), 'planned_visits' => $planificadas, 'visit_cost' => $costoVisitas,
            'commission' => $cm['amount'], 'commission_pct' => $cm['pct'], 'tier_from' => $cm['tier']?->from_amount, 'net_margin' => $neto,
            'target' => $meta !== null ? (float) $meta : null, 'target_pct' => $meta ? S::r($venta / (float) $meta * 100, 1) : null,
            'sold_pct' => $entregadas > 0 ? S::r($vendidas / $entregadas * 100, 1) : null,
            'returned_pct' => $entregadas > 0 ? S::r(($devueltas + $vencidas) / $entregadas * 100, 1) : null,
            'visits_pct' => $planificadas ? S::r($visitas->count() / $planificadas * 100, 1) : null,
            'rotation_days' => $diaria > 0 ? S::r(array_sum(array_column($stock, 'qty')) / $diaria, 1) : null,
            'net_margin_pct' => $venta > 0 ? S::r($neto / $venta * 100, 1) : null,
        ];
    }

    /** CSG-16: mantener, renegociar o cerrar según el margen neto sobre la venta. */
    public static function recomendacion(array $st): array
    {
        if (! $st['sales']) {
            return ['code' => 'NO_SALES', 'label' => 'Sin venta', 'tone' => 'warning'];
        }
        $m = $st['net_margin'] / $st['sales'] * 100;

        return $m >= 45 ? ['code' => 'KEEP', 'label' => 'Mantener', 'tone' => 'success']
            : ($m >= 25 ? ['code' => 'RENEGOTIATE', 'label' => 'Renegociar', 'tone' => 'warning'] : ['code' => 'CLOSE', 'label' => 'Cerrar o cambiar surtido', 'tone' => 'danger']);
    }

    /** CSG-01: lista de puntos con stock valorizado, vendido del mes, días desde la última visita y peor semáforo. */
    public static function lista(User $u, array $f = []): array
    {
        [$desde, $hasta] = self::mes($f['month'] ?? null);
        $hoy = S::fecha();
        $q = Base::alcance(Base::puntos(), $u)->orderBy('point_name')
            ->when($f['status'] ?? null, fn ($x, $s) => $x->where('p.status', $s))
            ->when($f['visitor_user_id'] ?? null, fn ($x, $v) => $x->where('p.visitor_user_id', $v));
        $txt = mb_strtolower(trim((string) ($f['q'] ?? '')));
        $out = [];
        foreach ($q->get() as $p) {
            if ($txt !== '' && ! str_contains(mb_strtolower("{$p->point_name} {$p->legal_name} {$p->ruc}"), $txt)) {
                continue;
            }
            $stock = Base::stock($p);
            $ultima = VisitasService::ultimaCerrada($p->id);
            $peor = null;
            foreach (DB::table('consignment_settlements')->where('point_id', $p->id)->whereIn('status', ['DRAFT', 'APPROVED'])->get() as $s) {
                $l = Base::semaforo($s, $hoy);
                $peor = ! $peor || ($l['left'] ?? 99) < ($peor['left'] ?? 99) ? $l + ['number' => $s->number] : $peor;
            }
            $pend = LiquidacionesService::porLiquidar($p->id);
            if (! $peor && $pend) {
                $s = (object) ['status' => 'DRAFT', 'due_date' => Base::diaLimite(min(array_map(fn ($c) => $c->sale_date, $pend)))];
                $peor = Base::semaforo($s, $hoy) + ['number' => null];
            }
            $c = Base::contratoVigente($p->id, $hoy);
            $p->stock_value = S::r(array_sum(array_column($stock, 'value')));
            $p->stock_units = S::r(array_sum(array_column($stock, 'qty')), 3);
            $p->month_sales = S::r((float) DB::table('consignment_visit_counts')->where('point_id', $p->id)->whereBetween('sale_date', [$desde, $hasta])->sum(DB::raw('sold_qty * unit_price')));
            $p->last_visit = $ultima->planned_date ?? null;
            $p->days_since_visit = $ultima ? S::dias($ultima->planned_date, $hoy) : null;
            $p->light = $peor;
            $p->contract = $c ? ['id' => $c->id, 'number' => $c->number, 'compensation_type' => $c->compensation_type, 'commission_pct' => $c->commission_pct, 'valid_to' => $c->valid_to] : null;
            $p->loans = DB::table('consignment_equipment_loans')->where('point_id', $p->id)->where('status', 'LOANED')->count();
            $p->expiring = count(array_filter($stock, fn ($s) => $s->days_left !== null && $s->days_left <= (int) S::num('csg_withdraw_days_before_expiry', 3)));
            $out[] = $p;
        }

        return $out;
    }

    /** CSG-15: ranking del mes por venta, % vendido y margen neto. */
    public static function ranking(User $u, ?string $mes = null): array
    {
        [$desde, $hasta] = self::mes($mes);
        $filas = [];
        foreach (Base::alcance(Base::puntos(), $u)->where('p.status', '<>', 'PROSPECT')->get() as $p) {
            $filas[] = ['point_id' => $p->id, 'point_name' => $p->point_name] + self::delMes($p, $desde, $hasta);
        }
        usort($filas, fn ($a, $b) => $b['sales'] <=> $a['sales']);

        return $filas;
    }

    /** CSG-16: rentabilidad por punto en los últimos meses (hasta el mes dado). */
    public static function rentabilidad(User $u, ?string $mes = null, int $meses = 3): array
    {
        [$desde] = self::mes($mes);
        $base = CarbonImmutable::parse($desde);
        $out = [];
        foreach (Base::alcance(Base::puntos(), $u)->where('p.status', '<>', 'PROSPECT')->orderBy('point_name')->get() as $p) {
            $porMes = [];
            for ($i = $meses - 1; $i >= 0; $i--) {
                $m = $base->subMonths($i);
                $st = self::delMes($p, $m->toDateString(), $m->endOfMonth()->toDateString());
                $porMes[] = ['month' => $m->format('Y-m')] + $st;
            }
            $ultimo = end($porMes);
            $out[] = ['point_id' => $p->id, 'point_name' => $p->point_name, 'months' => $porMes, 'recommendation' => self::recomendacion($ultimo)];
        }

        return $out;
    }

    /** CSG-17: stock por punto, producto y lote con días para vencer; lotes retirados del mercado en puntos. */
    public static function stockEnPuntos(User $u): array
    {
        $out = [];
        foreach (Base::alcance(Base::puntos(), $u)->where('p.status', '<>', 'CLOSED')->orderBy('point_name')->get() as $p) {
            foreach (Base::stock($p) as $s) {
                $s->point_id = $p->id;
                $s->point_name = $p->point_name;
                $out[] = $s;
            }
        }
        usort($out, fn ($a, $b) => [(int) ! $a->recalled, $a->days_left ?? 9999] <=> [(int) ! $b->recalled, $b->days_left ?? 9999]);

        return $out;
    }

    /** KPI-CSG-07 y 08: plazo de facturación en días hábiles y % fuera de plazo del mes. */
    public static function plazos(?string $mes = null): array
    {
        [$desde, $hasta] = self::mes($mes);
        $fact = DB::table('consignment_settlements')->where('status', 'INVOICED')->whereBetween('invoiced_on', [$desde, $hasta])->get();
        $dias = $fact->map(fn ($s) => Base::habilesEntre($s->first_sale_date, $s->invoiced_on));
        $tarde = $fact->filter(fn ($s) => $s->invoiced_on > $s->due_date)->count();

        return ['invoiced' => $fact->count(), 'avg_business_days' => $fact->count() ? S::r($dias->avg(), 1) : null, 'late_pct' => $fact->count() ? S::r($tarde / $fact->count() * 100, 1) : null];
    }
}
