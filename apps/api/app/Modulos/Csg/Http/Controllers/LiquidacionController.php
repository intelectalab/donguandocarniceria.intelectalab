<?php

namespace App\Modulos\Csg\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Csg\Services\Base;
use App\Modulos\Csg\Services\IndicadoresService as Ind;
use App\Modulos\Csg\Services\LiquidacionesService as Liq;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** CSG-13 y CSG-14 liquidaciones; CSG-16 rentabilidad; CSG-17 stock en puntos. */
class LiquidacionController extends Controller
{
    public function index(Request $r)
    {
        $q = DB::table('consignment_settlements as s')->join('consignment_points as p', 'p.id', '=', 's.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->when($r->query('point_id'), fn ($x, $v) => $x->where('s.point_id', $v))
            ->when($r->query('status'), fn ($x, $v) => $x->where('s.status', $v), fn ($x) => $x->where('s.status', '<>', 'VOIDED'))
            ->orderByRaw("CASE s.status WHEN 'DRAFT' THEN 0 WHEN 'APPROVED' THEN 1 ELSE 2 END")->orderBy('s.due_date')->orderByDesc('s.number')
            ->select(['s.*', DB::raw('coalesce(c.trade_name, c.full_name) as point_name')]);
        Base::alcance($q, $r->user());
        $hoy = S::fecha();
        $filas = $q->get()->map(function ($s) use ($hoy) {
            $s->light = Base::semaforo($s, $hoy);

            return $s;
        })->when($r->query('light'), fn ($c, $l) => $c->filter(fn ($s) => $s->light['code'] === $l))->values();

        // Puntos con conteos por liquidar (aún sin liquidación).
        $pendientes = [];
        foreach (Base::alcance(Base::puntos(), $r->user())->get() as $p) {
            $cs = Liq::porLiquidar($p->id);
            if ($cs) {
                $primera = min(array_map(fn ($c) => $c->sale_date, $cs));
                $due = Base::diaLimite($primera);
                $pendientes[] = ['point_id' => $p->id, 'point_name' => $p->point_name, 'counts' => count($cs), 'first_sale_date' => $primera, 'due_date' => $due,
                    'gross_amount' => S::r(array_sum(array_map(fn ($c) => (float) $c->sold_qty * (float) $c->unit_price, $cs))),
                    'light' => Base::semaforo((object) ['status' => 'DRAFT', 'due_date' => $due], $hoy)];
            }
        }

        return response()->json(['data' => $filas, 'pending' => $pendientes, 'deadlines' => Ind::plazos($r->query('month'))]);
    }

    public function show(Request $r, string $id)
    {
        $s = Liq::detalle($id, $r->user());
        $s->invoice_lines = Liq::lineasFactura($s);

        return response()->json($s);
    }

    public function store(Request $r)
    {
        $d = $r->validate(['point_id' => 'required|uuid']);

        return response()->json(Liq::crear($d['point_id'], $r->user()), 201);
    }

    public function aprobar(Request $r, string $id)
    {
        return response()->json(Liq::aprobar($id, $r->user()));
    }

    public function facturar(Request $r, string $id)
    {
        $d = $r->validate(['invoice_number' => 'nullable|string|max:20', 'issued_on' => 'nullable|date']);

        return response()->json(Liq::facturar($id, $d, $r->user()));
    }

    public function anular(Request $r, string $id)
    {
        $d = $r->validate(['reason' => 'nullable|string|max:255', 'credit_note_number' => 'nullable|string|max:20']);

        return response()->json(Liq::anular($id, $d['reason'] ?? null, $d, $r->user()));
    }

    public function rentabilidad(Request $r)
    {
        return response()->json(['data' => Ind::rentabilidad($r->user(), $r->query('month'), (int) $r->query('months', 3)), 'default_visit_cost' => S::num('csg_default_visit_cost', 15)]);
    }

    public function stock(Request $r)
    {
        $filas = Ind::stockEnPuntos($r->user());

        return response()->json([
            'data' => $filas,
            'summary' => ['lots' => count($filas), 'value' => S::r(array_sum(array_map(fn ($s) => $s->value, $filas))),
                'expiring' => count(array_filter($filas, fn ($s) => $s->days_left !== null && $s->days_left <= (int) S::num('csg_withdraw_days_before_expiry', 3))),
                'recalled' => count(array_filter($filas, fn ($s) => $s->recalled))],
        ]);
    }
}
