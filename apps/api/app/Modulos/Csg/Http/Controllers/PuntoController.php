<?php

namespace App\Modulos\Csg\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Csg\Services\Base;
use App\Modulos\Csg\Services\IndicadoresService as Ind;
use App\Modulos\Csg\Services\PuntosService as Puntos;
use App\Modulos\Csg\Services\VisitasService;
use App\Support\Access;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** CSG-01 a CSG-05 y CSG-15 (escalas y metas): puntos, contratos, productos, equipos, feriados y opciones. */
class PuntoController extends Controller
{
    public function opciones(Request $r)
    {
        $u = $r->user();

        return response()->json([
            'visitors' => DB::table('users as u')->join('user_roles as ur', 'ur.user_id', '=', 'u.id')->join('roles as ro', 'ro.id', '=', 'ur.role_id')
                ->where('ro.code', 'VISITADOR_CONSIGNACION')->where('u.status', 'ACTIVE')->orderBy('u.name')->distinct()->get(['u.id', 'u.name']),
            'establishments' => DB::table('establishments')->where('status', 'ACTIVE')->orderBy('code')->get(['id', 'code', 'name', 'short']),
            'zones' => DB::table('delivery_zones')->where('status', 'ACTIVE')->orderBy('name')->get(['id', 'name', 'establishment_id']),
            'candidates' => DB::table('customers as c')->leftJoin('consignment_points as p', 'p.customer_id', '=', 'c.id')->whereNull('p.id')
                ->where('c.customer_type', 'CONSIGNMENT_POINT')->orderBy('c.full_name')->get(['c.id', 'c.full_name', 'c.trade_name', 'c.doc_type', 'c.doc_number']),
            'points' => Base::alcance(Base::puntos(), $u)->orderBy('point_name')->get(['p.id', DB::raw('coalesce(c.trade_name, c.full_name) as point_name'), 'p.status', 'p.visitor_user_id']),
            'variants' => DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')->where('v.status', 'ACTIVE')
                ->orderBy('v.name')->get(['v.id', 'v.name', 'v.sku', 'v.std_cost', 'p.storage', 'v.brand_id']),
            'holidays' => DB::table('calendar_holidays')->whereNull('establishment_id')->orderBy('holiday_date')->get(['id', 'holiday_date', 'name']),
            'params' => [
                'min_shelf_days' => (int) S::num('csg_min_shelf_days_on_delivery', 10), 'gre_reason' => S::texto('csg_gre_transfer_reason_code', '05'),
                'radius_m' => (int) S::num('csg_visit_checkin_radius_m', 150), 'withdraw_days' => (int) S::num('csg_withdraw_days_before_expiry', 3),
                'min_photos' => (int) S::num('csg_min_exhibition_photos', 1), 'max_visit_interval' => (int) S::num('csg_max_visit_interval_days', 7),
                'invoice_days' => (int) S::num('csg_invoice_business_days', 9), 'alert_days' => (int) S::num('csg_invoice_alert_business_days', 2),
                'max_commission' => S::num('csg_max_commission_pct', 40), 'default_visit_cost' => S::num('csg_default_visit_cost', 15),
                'block_overdue_days' => (int) S::num('csg_block_overdue_days', 15),
            ],
            'can' => collect(['csg.point.manage', 'csg.contract.approve', 'csg.delivery.dispatch', 'csg.delivery.override_max', 'csg.visit.perform', 'csg.visit.view_all',
                'csg.settlement.approve', 'csg.settlement.invoice', 'csg.register.export', 'csg.equipment.manage'])->mapWithKeys(fn ($p) => [$p => Access::can($u, $p)]),
            'today' => S::fecha(),
        ]);
    }

    /** CSG-01 */
    public function index(Request $r)
    {
        $filas = Ind::lista($r->user(), $r->only(['status', 'visitor_user_id', 'q', 'month']));
        $resumen = [
            'points' => count($filas), 'active' => count(array_filter($filas, fn ($p) => $p->status === 'ACTIVE')),
            'stock_value' => S::r(array_sum(array_map(fn ($p) => $p->stock_value, $filas))), 'month_sales' => S::r(array_sum(array_map(fn ($p) => $p->month_sales, $filas))),
            'red' => count(array_filter($filas, fn ($p) => ($p->light['code'] ?? null) === 'RED')), 'amber' => count(array_filter($filas, fn ($p) => ($p->light['code'] ?? null) === 'AMBER')),
        ];

        return response()->json(['data' => $filas, 'total' => count($filas), 'summary' => $resumen]);
    }

    /** CSG-02: ficha del punto. */
    public function show(Request $r, string $id)
    {
        $p = Base::punto($id, $r->user());
        $hoy = S::fecha();
        [$desde, $hasta] = Ind::mes();
        $p->visit_weekdays = json_decode($p->visit_weekdays ?? '[]');
        $p->warehouse = DB::table('warehouses')->where('id', $p->warehouse_id)->first(['id', 'code', 'name', 'wh_type']);
        $p->supply_establishment = DB::table('establishments')->where('id', $p->supply_establishment_id)->value('name');
        $p->zone_name = $p->zone_id ? DB::table('delivery_zones')->where('id', $p->zone_id)->value('name') : null;
        $p->address = $p->address_id ? DB::table('customer_addresses')->where('id', $p->address_id)->first(['address_line', 'reference', 'contact_name', 'contact_phone']) : null;
        $p->contract = Base::contratoVigente($id, $hoy);
        $p->contracts = DB::table('consignment_contracts')->where('point_id', $id)->orderByDesc('valid_from')->get();
        $p->equipment = DB::table('consignment_equipment_loans')->where('point_id', $id)->orderBy('status')->orderBy('asset_code')->get();
        $p->stock = Base::stock($p);
        $p->month = Ind::delMes($p, $desde, $hasta);
        $p->visits = DB::table('consignment_visits')->where('point_id', $id)->orderByDesc('planned_date')->limit(8)->get(['id', 'planned_date', 'status', 'visitor_user_id', 'checkin_distance_m', 'miss_reason']);
        $p->next_visit = DB::table('consignment_visits')->where('point_id', $id)->where('status', 'PLANNED')->where('planned_date', '>=', $hoy)->orderBy('planned_date')->value('planned_date');
        $ultima = VisitasService::ultimaCerrada($id);
        $p->days_since_visit = $ultima ? S::dias($ultima->planned_date, $hoy) : null;
        $p->overdue_days = Base::diasDeMora($p->customer_id);
        $p->visit_cost_effective = Base::costoVisita($p);

        return response()->json($p);
    }

    public function store(Request $r)
    {
        return response()->json(Puntos::guardarPunto($this->validarPunto($r), null, $r->user()), 201);
    }

    public function update(Request $r, string $id)
    {
        return response()->json(Puntos::guardarPunto($this->validarPunto($r, true), $id, $r->user()));
    }

    public function estado(Request $r, string $id)
    {
        $d = $r->validate(['status' => 'required|in:ACTIVE,SUSPENDED,CLOSED', 'reason' => 'nullable|string|max:255']);

        return response()->json(Puntos::cambiarEstado($id, $d['status'], $d['reason'] ?? null, $r->user()));
    }

    private function validarPunto(Request $r, bool $editar = false): array
    {
        return $r->validate([
            'customer_id' => ($editar ? 'sometimes' : 'required').'|uuid', 'supply_establishment_id' => 'required|uuid', 'zone_id' => 'nullable|uuid',
            'visitor_user_id' => 'nullable|uuid', 'visit_frequency_days' => 'required|integer|min:1|max:31', 'visit_weekdays' => 'nullable|array',
            'visit_weekdays.*' => 'integer|between:1,7', 'visit_cost' => 'nullable|numeric|min:0', 'lat' => 'nullable|numeric', 'lng' => 'nullable|numeric',
        ]);
    }

    /* ------------------------------------------------------------ CSG-03 contratos */

    public function contratos(Request $r)
    {
        $q = DB::table('consignment_contracts as k')->join('consignment_points as p', 'p.id', '=', 'k.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->when($r->query('point_id'), fn ($x, $v) => $x->where('k.point_id', $v))
            ->orderByDesc('k.valid_from')->select(['k.*', DB::raw('coalesce(c.trade_name, c.full_name) as point_name')]);
        Base::alcance($q, $r->user());
        $filas = $q->get()->map(function ($k) {
            $k->approved_by_name = S::nombre($k->approved_by);
            $k->products = DB::table('consignment_contract_products')->where('contract_id', $k->id)->count();
            $k->tiers = DB::table('consignment_margin_tiers')->where('contract_id', $k->id)->orderBy('from_amount')->get(['id', 'from_amount', 'pct']);

            return $k;
        });

        return response()->json(['data' => $filas]);
    }

    public function guardarContrato(Request $r, ?string $id = null)
    {
        $d = $r->validate([
            'point_id' => ($id ? 'sometimes' : 'required').'|uuid', 'valid_from' => 'required|date', 'valid_to' => 'nullable|date',
            'compensation_type' => 'required|in:COMMISSION,MARGIN', 'commission_pct' => 'nullable|numeric', 'settlement_frequency_days' => 'nullable|integer|min:1|max:31',
            'withdraw_days_before_expiry' => 'nullable|integer|min:0|max:60', 'signed_file_url' => 'nullable|string|max:500',
        ]);

        return response()->json(Puntos::guardarContrato($d, $id, $r->user()), $id ? 200 : 201);
    }

    public function aprobarContrato(Request $r, string $id)
    {
        return response()->json(Puntos::aprobarContrato($id, $r->user()));
    }

    public function terminarContrato(Request $r, string $id)
    {
        $d = $r->validate(['valid_to' => 'nullable|date', 'reason' => 'nullable|string|max:255']);

        return response()->json(Puntos::terminarContrato($id, $d['valid_to'] ?? null, $d['reason'] ?? null, $r->user()));
    }

    /* ------------------------------------------------------------ CSG-04 productos permitidos */

    public function productos(Request $r, string $id)
    {
        $k = DB::table('consignment_contracts')->where('id', $id)->first() ?? abort(404);
        $p = Base::punto($k->point_id, $r->user());
        $stock = collect(Base::stock($p))->groupBy('variant_id')->map(fn ($g) => $g->sum('qty'));
        $filas = DB::table('consignment_contract_products as cp')->join('product_variants as v', 'v.id', '=', 'cp.variant_id')
            ->where('cp.contract_id', $id)->orderBy('v.name')->get(['cp.*', 'v.name as variant_name', 'v.sku', 'v.std_cost'])
            ->map(function ($x) use ($stock, $k) {
                $sug = $x->suggested_retail_price !== null ? (float) $x->suggested_retail_price : null;
                $x->point_margin = $sug !== null ? S::r($sug - (float) $x->consignor_price) : null;
                $x->point_margin_pct = $sug ? S::r(($sug - (float) $x->consignor_price) / $sug * 100, 1) : null;
                $x->our_margin_pct = (float) $x->consignor_price > 0 ? S::r(((float) $x->consignor_price * (1 - (float) ($k->commission_pct ?? 0) / 100) - (float) $x->std_cost) / (float) $x->consignor_price * 100, 1) : null;
                $x->stock_qty = S::r($stock[$x->variant_id] ?? 0, 3);

                return $x;
            });

        return response()->json(['contract' => $k, 'point_name' => $p->point_name, 'data' => $filas]);
    }

    public function guardarProducto(Request $r, ?string $id = null)
    {
        $d = $r->validate([
            'contract_id' => ($id ? 'sometimes' : 'required').'|uuid', 'variant_id' => ($id ? 'sometimes' : 'required').'|uuid', 'consignor_price' => 'required|numeric',
            'suggested_retail_price' => 'nullable|numeric', 'min_qty' => 'nullable|numeric|min:0', 'max_qty' => 'required|numeric|min:0', 'active' => 'sometimes|boolean',
        ]);

        return response()->json(Puntos::guardarProducto($d, $id, $r->user()), $id ? 200 : 201);
    }

    /* ------------------------------------------------------------ CSG-15 escalas y metas */

    public function tramo(Request $r, string $id)
    {
        $d = $r->validate(['from_amount' => 'required|numeric|min:0', 'pct' => 'required|numeric|min:0|max:100']);

        return response()->json(Puntos::guardarTramo($id, (float) $d['from_amount'], (float) $d['pct'], $r->user()), 201);
    }

    public function quitarTramo(string $id)
    {
        Puntos::quitarTramo($id, request()->user());

        return response()->json(['ok' => true]);
    }

    public function meta(Request $r)
    {
        $d = $r->validate(['point_id' => 'required|uuid', 'period' => 'required|string|max:10', 'target_amount' => 'required|numeric|min:0']);

        return response()->json(Puntos::guardarMeta($d['point_id'], $d['period'], (float) $d['target_amount'], $r->user()));
    }

    public function incentivos(Request $r)
    {
        $mes = $r->query('month');
        [$desde] = Ind::mes($mes);
        $u = $r->user();
        $contratos = DB::table('consignment_contracts as k')->join('consignment_points as p', 'p.id', '=', 'k.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->where('k.status', 'ACTIVE')->orderBy('c.full_name')->select(['k.id', 'k.number', 'k.compensation_type', 'k.commission_pct', 'k.point_id', DB::raw('coalesce(c.trade_name, c.full_name) as point_name')]);
        Base::alcance($contratos, $u);

        return response()->json([
            'month' => substr($desde, 0, 7),
            'contracts' => $contratos->get()->map(function ($k) {
                $k->tiers = DB::table('consignment_margin_tiers')->where('contract_id', $k->id)->orderBy('from_amount')->get(['id', 'from_amount', 'pct']);

                return $k;
            }),
            'ranking' => Ind::ranking($u, $mes),
            'tier_mode' => S::texto('csg_tier_mode', 'WHOLE'),
        ]);
    }

    /* ------------------------------------------------------------ CSG-05 equipos */

    public function equipos(Request $r)
    {
        $q = DB::table('consignment_equipment_loans as e')->join('consignment_points as p', 'p.id', '=', 'e.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->when($r->query('point_id'), fn ($x, $v) => $x->where('e.point_id', $v))->when($r->query('status'), fn ($x, $v) => $x->where('e.status', $v))
            ->orderBy('e.status')->orderBy('e.asset_code')->select(['e.*', DB::raw('coalesce(c.trade_name, c.full_name) as point_name')]);
        Base::alcance($q, $r->user());
        $hoy = S::fecha();
        $filas = $q->get()->map(function ($e) use ($hoy) {
            $e->last_photo = DB::table('consignment_visit_photos')->where('equipment_loan_id', $e->id)->orderByDesc('taken_at')->first(['photo_url', 'temp_c', 'taken_at']);
            $e->days_since_check = $e->last_check_on ? S::dias($e->last_check_on, $hoy) : null;

            return $e;
        });

        return response()->json(['data' => $filas]);
    }

    public function prestar(Request $r)
    {
        $d = $r->validate([
            'point_id' => 'required|uuid', 'equipment_type' => 'required|in:FREEZER,COOLER,DISPLAY,SHELF,OTHER', 'asset_code' => 'required|string|max:40',
            'serial_number' => 'nullable|string|max:100', 'description' => 'nullable|string|max:255', 'asset_value' => 'nullable|numeric|min:0',
            'loan_agreement_url' => 'nullable|string|max:500', 'delivered_on' => 'nullable|date',
        ]);

        return response()->json(Puntos::prestarEquipo($d, $r->user()), 201);
    }

    public function cerrarPrestamo(Request $r, string $id)
    {
        $d = $r->validate(['status' => 'required|in:RETURNED,WRITTEN_OFF', 'reason' => 'nullable|string|max:255']);

        return response()->json(Puntos::cerrarPrestamo($id, $d['status'], $d['reason'] ?? null, $r->user()));
    }

    /* ------------------------------------------------------------ feriados (D-CSG-06) */

    public function feriado(Request $r)
    {
        $d = $r->validate(['holiday_date' => 'required|date', 'name' => 'required|string|max:255']);

        return response()->json(Puntos::guardarFeriado($d['holiday_date'], $d['name']), 201);
    }

    public function quitarFeriado(string $id)
    {
        Puntos::quitarFeriado($id);

        return response()->json(['ok' => true]);
    }
}
