<?php

namespace App\Modulos\Csg\Services;

use App\Models\User;
use App\Modulos\Canales\Soporte as S;
use App\Support\Access;
use App\Support\RuleError;
use App\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * CSG · lo que comparten los servicios de consignación: puntos visibles (RN-CSG-24), contrato vigente,
 * días hábiles (RN-CSG-16), semáforo de plazo (RN-CSG-20), comisión con escala (RN-CSG-21) y deuda vencida (RN-CSG-22).
 */
final class Base
{
    public const ETIQUETA_TIPO = ['DELIVERY' => 'Entrega', 'SALE' => 'Venta informada', 'RETURN' => 'Devolución', 'WITHDRAWAL' => 'Retiro por vencer', 'SURPLUS' => 'Sobrante', 'REVERSAL' => 'Reverso'];

    /** Feriados nacionales por empresa (la tarea diaria recorre varias en el mismo proceso). */
    private static array $feriados = [];

    /** Puntos con el nombre del cliente. */
    public static function puntos(): Builder
    {
        return DB::table('consignment_points as p')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->leftJoin('users as u', 'u.id', '=', 'p.visitor_user_id')
            ->select(['p.*', DB::raw('coalesce(c.trade_name, c.full_name) as point_name'), 'c.full_name as legal_name', 'c.doc_number as ruc', 'c.phone', 'u.name as visitor_name']);
    }

    /** RN-CSG-24: el visitador solo ve sus puntos; csg.visit.view_all ve todos. */
    public static function soloSuyos(User $u): bool
    {
        return in_array('VISITADOR_CONSIGNACION', Access::for($u)['roles'], true) && ! Access::can($u, 'csg.visit.view_all');
    }

    public static function alcance(Builder $q, User $u, string $columna = 'p.visitor_user_id'): Builder
    {
        return $q->when(self::soloSuyos($u), fn ($x) => $x->where($columna, $u->id));
    }

    public static function punto(string $id, ?User $u = null): object
    {
        $p = self::puntos()->where('p.id', $id)->first();
        if (! $p || ($u && self::soloSuyos($u) && $p->visitor_user_id !== $u->id)) {
            abort(404);
        }

        return $p;
    }

    public static function contratoVigente(string $pointId, ?string $fecha = null): ?object
    {
        $f = S::fecha($fecha);

        return DB::table('consignment_contracts')->where('point_id', $pointId)->where('status', 'ACTIVE')
            ->where('valid_from', '<=', $f)->where(fn ($q) => $q->whereNull('valid_to')->orWhere('valid_to', '>=', $f))->first();
    }

    /** Contrato que rige una fecha de venta, aunque ya haya vencido o terminado. */
    public static function contratoDeFecha(string $pointId, string $fecha): ?object
    {
        return DB::table('consignment_contracts')->where('point_id', $pointId)->whereIn('status', ['ACTIVE', 'EXPIRED', 'TERMINATED'])
            ->where('valid_from', '<=', $fecha)->where(fn ($q) => $q->whereNull('valid_to')->orWhere('valid_to', '>=', $fecha))
            ->orderByDesc('valid_from')->first() ?? self::contratoVigente($pointId);
    }

    public static function productoDelContrato(string $contractId, string $variantId): ?object
    {
        return DB::table('consignment_contract_products')->where('contract_id', $contractId)->where('variant_id', $variantId)->where('active', true)->first();
    }

    public static function costoVisita(object $p): float
    {
        return $p->visit_cost !== null ? (float) $p->visit_cost : S::num('csg_default_visit_cost', 15);
    }

    /* ------------------------------------------------------------ días hábiles (RN-CSG-16) */

    public static function olvidarFeriados(): void
    {
        self::$feriados = [];
    }

    private static function feriados(): array
    {
        return self::$feriados[TenantContext::id() ?? ''] ??= array_flip(DB::table('calendar_holidays')->whereNull('establishment_id')->pluck('holiday_date')->map(fn ($d) => substr($d, 0, 10))->all());
    }

    public static function esHabil(string $fecha): bool
    {
        $d = CarbonImmutable::parse($fecha);

        return $d->dayOfWeekIso < 6 && ! isset(self::feriados()[$d->toDateString()]);
    }

    public static function sumarHabiles(string $fecha, int $n): string
    {
        $d = CarbonImmutable::parse(substr($fecha, 0, 10));
        for ($c = 0; $c < $n;) {
            $d = $d->addDay();
            if (self::esHabil($d->toDateString())) {
                $c++;
            }
        }

        return $d->toDateString();
    }

    /** Días hábiles en (a, b]; negativo si b es anterior a a. */
    public static function habilesEntre(string $a, string $b): int
    {
        $a = substr($a, 0, 10);
        $b = substr($b, 0, 10);
        if ($a === $b) {
            return 0;
        }
        $signo = $b > $a ? 1 : -1;
        [$x, $hasta] = $signo > 0 ? [$a, $b] : [$b, $a];
        $d = CarbonImmutable::parse($x);
        $n = 0;
        while ($d->toDateString() < $hasta) {
            $d = $d->addDay();
            if (self::esHabil($d->toDateString())) {
                $n++;
            }
        }

        return $n * $signo;
    }

    /** RN-CSG-16: día límite de facturación = fecha de venta + 9 días hábiles. */
    public static function diaLimite(string $venta): string
    {
        return self::sumarHabiles($venta, (int) S::num('csg_invoice_business_days', 9));
    }

    /** RN-CSG-16: fecha de venta de lo vendido entre dos conteos. */
    public static function fechaDeVenta(?string $conteoAnterior, string $visita, ?string $informada = null): string
    {
        if ($informada) {
            return S::fecha($informada);
        }
        if (S::texto('csg_sale_date_basis', 'PREVIOUS_VISIT_NEXT_DAY') === 'VISIT_DATE' || ! $conteoAnterior) {
            return S::fecha($visita);
        }

        return S::masDias($conteoAnterior, 1);
    }

    /** RN-CSG-20: semáforo de plazo de una liquidación. */
    public static function semaforo(object $s, ?string $hoy = null): array
    {
        $hoy = S::fecha($hoy);
        if ($s->status === 'VOIDED') {
            return ['code' => 'VOID', 'tone' => 'neutral', 'label' => 'Anulada', 'left' => null];
        }
        if ($s->status === 'INVOICED') {
            $tarde = $s->invoiced_on && substr($s->invoiced_on, 0, 10) > substr($s->due_date, 0, 10);

            return ['code' => $tarde ? 'LATE' : 'ON_TIME', 'tone' => $tarde ? 'danger' : 'success', 'label' => $tarde ? 'Facturada fuera de plazo' : 'Facturada a tiempo', 'left' => null];
        }
        $faltan = self::habilesEntre($hoy, $s->due_date);
        if ($faltan < 0) {
            return ['code' => 'RED', 'tone' => 'danger', 'label' => 'Vencida hace '.(-$faltan).' día(s) hábil(es)', 'left' => $faltan];
        }
        if ($faltan <= (int) S::num('csg_invoice_alert_business_days', 2)) {
            return ['code' => 'AMBER', 'tone' => 'warning', 'label' => $faltan === 0 ? 'Vence hoy' : "Faltan {$faltan} día(s) hábil(es)", 'left' => $faltan];
        }

        return ['code' => 'GREEN', 'tone' => 'success', 'label' => "Faltan {$faltan} días hábiles", 'left' => $faltan];
    }

    /* ------------------------------------------------------------ cálculos */

    /**
     * RN-CSG-12: vendido = teórico − contado − devuelto − vencido; si el conteo supera lo que queda, la
     * diferencia es sobrante y el vendido es 0, nunca negativo.
     *
     * @return array{theo: float, sold: float, surplus: float}
     */
    public static function calcularConteo(float $anterior, float $entregado, mixed $contado, float $devuelto = 0, float $vencido = 0): array
    {
        if ($contado === null || $contado === '' || ! is_numeric($contado) || (float) $contado < 0) {
            RuleError::fail('RN-CSG-12', 'El conteo debe ser un número igual o mayor que cero.');
        }
        if ($devuelto < 0 || $vencido < 0) {
            RuleError::fail('RN-CSG-12', 'Lo devuelto y lo retirado no pueden ser negativos.');
        }
        $teo = S::r($anterior + $entregado, 3);
        $resto = S::r($teo - $devuelto - $vencido, 3);
        if ($resto < -0.0005) {
            RuleError::fail('RN-CSG-12', 'Lo devuelto y retirado ('.S::t($devuelto + $vencido, 0).') supera el stock teórico ('.S::t($teo, 0).').');
        }
        $c = (float) $contado;

        return ['theo' => $teo, 'sold' => S::r(max(0, $resto - $c), 3), 'surplus' => $c > $resto ? S::r($c - $resto, 3) : 0.0];
    }

    /**
     * RN-CSG-21: comisión del contrato o de su escala. Con WHOLE el tramo alcanzado por la venta del mes se
     * aplica a toda esa venta; con MARGINAL, cada tramo a su parte.
     *
     * @return array{pct: float, amount: float, tier: ?object}
     */
    public static function comision(?object $contrato, float $monto): array
    {
        if (! $contrato) {
            return ['pct' => 0.0, 'amount' => 0.0, 'tier' => null];
        }
        $tramos = DB::table('consignment_margin_tiers')->where('contract_id', $contrato->id)->orderBy('from_amount')->get()->all();
        if (! $tramos) {
            $pct = $contrato->compensation_type === 'COMMISSION' ? (float) $contrato->commission_pct : 0.0;

            return ['pct' => $pct, 'amount' => S::r($monto * $pct / 100), 'tier' => null];
        }
        if (S::texto('csg_tier_mode', 'WHOLE') === 'MARGINAL') {
            $total = 0.0;
            foreach ($tramos as $i => $t) {
                $hasta = isset($tramos[$i + 1]) ? (float) $tramos[$i + 1]->from_amount : INF;
                $total += max(0, min($monto, $hasta) - (float) $t->from_amount) * (float) $t->pct / 100;
            }
            $alcanzado = array_values(array_filter($tramos, fn ($t) => (float) $t->from_amount <= $monto + 1e-9));

            return ['pct' => $monto ? S::r($total / $monto * 100) : 0.0, 'amount' => S::r($total), 'tier' => end($alcanzado) ?: $tramos[0]];
        }
        $alcanzado = array_values(array_filter($tramos, fn ($t) => (float) $t->from_amount <= $monto + 1e-9));
        $t = end($alcanzado) ?: $tramos[0];

        return ['pct' => (float) $t->pct, 'amount' => S::r($monto * (float) $t->pct / 100), 'tier' => $t];
    }

    /**
     * RN-CSG-15: máx(0, ⌈venta diaria × (días a la próxima visita + seguridad)⌉ − contado), con tope en el máximo.
     *
     * @return array{daily: float, qty: float}
     */
    public static function reposicion(float $vendidoVentana, int $diasVentana, int $diasAProxima, int $seguridad, float $contado, ?float $maximo): array
    {
        $diaria = $diasVentana ? $vendidoVentana / $diasVentana : 0.0;
        $q = max(0, (int) ceil(round($diaria * ($diasAProxima + $seguridad), 6)) - $contado);
        if ($maximo !== null) {
            $q = max(0, min($q, $maximo - $contado));
        }

        return ['daily' => S::r($diaria, 3), 'qty' => (float) $q];
    }

    /** KPI-CSG-05 / RN-CSG-25: venta − comisión − visitas × costo − vencidos y retirados a costo. */
    public static function margenNeto(float $venta, float $comision, int $visitas, float $costoVisita, float $vencidosACosto): float
    {
        return S::r($venta - $comision - $visitas * $costoVisita - $vencidosACosto);
    }

    /** RN-CSG-22: días de la deuda vencida más antigua del cliente (saldo de B2B). */
    public static function diasDeMora(string $customerId, ?string $hoy = null): int
    {
        return (int) DB::selectOne('SELECT customer_overdue_days(?, ?::date) AS d', [$customerId, S::fecha($hoy)])->d;
    }

    /** Stock del punto por producto y lote con su precio al punto. */
    public static function stock(object $p, ?string $hoy = null): array
    {
        $hoy = S::fecha($hoy);
        $c = self::contratoVigente($p->id, $hoy);
        $precios = $c ? DB::table('consignment_contract_products')->where('contract_id', $c->id)->pluck('consignor_price', 'variant_id')->all() : [];

        return DB::table('stock_balances as b')->leftJoin('lots as l', 'l.id', '=', 'b.lot_id')->join('product_variants as v', 'v.id', '=', 'b.variant_id')
            ->where('b.warehouse_id', $p->warehouse_id)->where('b.qty', '>', 0.0005)
            ->orderByRaw('l.expiry_date NULLS LAST')->orderBy('v.name')
            ->get(['b.variant_id', 'b.lot_id', 'b.qty', 'b.avg_cost', 'v.name as variant_name', 'v.sku', 'l.code as lot_code', 'l.expiry_date', 'l.qc_status', 'l.unit_cost'])
            ->map(function ($b) use ($precios, $hoy) {
                $precio = (float) ($precios[$b->variant_id] ?? 0);
                $b->key = $b->variant_id.'|'.($b->lot_id ?? '');
                $b->qty = (float) $b->qty;
                $b->price = $precio;
                $b->value = S::r($b->qty * $precio);
                $b->cost = S::r($b->qty * (float) $b->avg_cost);
                $b->days_left = $b->expiry_date ? S::dias($hoy, $b->expiry_date) : null;
                $b->recalled = $b->qc_status === 'RECALLED';

                return $b;
            })->all();
    }

    public static function estadoDe(string $s): string
    {
        return ['PROSPECT' => 'prospecto', 'ACTIVE' => 'activo', 'SUSPENDED' => 'suspendido', 'CLOSED' => 'cerrado', 'DRAFT' => 'en borrador',
            'DISPATCHED' => 'despachada', 'VOIDED' => 'anulada', 'APPROVED' => 'aprobada', 'INVOICED' => 'facturada', 'PLANNED' => 'planificada',
            'IN_PROGRESS' => 'en curso', 'DONE' => 'cerrada', 'MISSED' => 'no cumplida', 'EXPIRED' => 'vencido', 'TERMINATED' => 'terminado'][$s] ?? strtolower($s);
    }
}
