<?php

namespace App\Modulos\Csg\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Csg\Services\Base;
use App\Modulos\Csg\Services\EntregasService as Entregas;
use App\Support\Listado;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** CSG-06 Nueva entrega y CSG-07 Registro de consignaciones. */
class EntregaController extends Controller
{
    public function index(Request $r)
    {
        $q = DB::table('consignment_deliveries as d')->join('consignment_points as p', 'p.id', '=', 'd.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->when($r->query('point_id'), fn ($x, $v) => $x->where('d.point_id', $v))->when($r->query('status'), fn ($x, $v) => $x->where('d.status', $v))
            ->select(['d.*', DB::raw('coalesce(c.trade_name, c.full_name) as point_name'),
                DB::raw('(SELECT coalesce(sum(qty * unit_price), 0) FROM consignment_delivery_lines l WHERE l.delivery_id = d.id) as total'),
                DB::raw('(SELECT coalesce(sum(qty), 0) FROM consignment_delivery_lines l WHERE l.delivery_id = d.id) as units')]);
        Base::alcance($q, $r->user());

        return response()->json(Listado::de($q, $r, buscar: ['d.number', 'c.full_name', 'c.trade_name'], ordenar: ['number', 'delivery_date', 'status'], porDefecto: '-number'));
    }

    public function show(Request $r, string $id)
    {
        return response()->json(Entregas::detalle($id, $r->user()));
    }

    /** Lotes FEFO del origen para un producto, con su elegibilidad (vida útil mínima). */
    public function lotes(Request $r)
    {
        $d = $r->validate(['point_id' => 'required|uuid', 'variant_id' => 'required|uuid', 'delivery_date' => 'nullable|date', 'warehouse_id' => 'nullable|uuid']);
        $p = Base::punto($d['point_id'], $r->user());
        $c = Base::contratoVigente($p->id, $d['delivery_date'] ?? null);
        $cp = $c ? Base::productoDelContrato($c->id, $d['variant_id']) : null;
        $wh = $d['warehouse_id'] ?? Entregas::almacenOrigen($d['variant_id'], $p->supply_establishment_id);

        return response()->json([
            'warehouse_id' => $wh, 'warehouse_name' => DB::table('warehouses')->where('id', $wh)->value('name'),
            'allowed' => (bool) $cp, 'unit_price' => $cp->consignor_price ?? null, 'max_qty' => $cp->max_qty ?? null,
            'at_point' => S::r(DB::table('stock_balances')->where('warehouse_id', $p->warehouse_id)->where('variant_id', $d['variant_id'])->sum('qty'), 3),
            'lots' => Entregas::lotes($p, $d['variant_id'], $d['delivery_date'] ?? null, $wh),
            'requires_lot' => Entregas::requiereLote($d['variant_id']),
            'free_without_lot' => Entregas::libreSinLote($wh, $d['variant_id']),
        ]);
    }

    public function store(Request $r)
    {
        $d = $r->validate([
            'point_id' => 'required|uuid', 'delivery_date' => 'nullable|date', 'override_max_reason' => 'nullable|string|max:255', 'visit_id' => 'nullable|uuid',
            'lines' => 'required|array|min:1', 'lines.*.variant_id' => 'required|uuid', 'lines.*.lot_id' => 'nullable|uuid',
            'lines.*.qty' => 'required|numeric|min:0', 'lines.*.warehouse_id' => 'nullable|uuid',
        ]);

        return response()->json(Entregas::crear($d, $r->user()), 201);
    }

    public function guia(Request $r, string $id)
    {
        $d = $r->validate(['guide_number' => 'nullable|string|max:20', 'transfer_reason' => 'nullable|string|max:4']);

        return response()->json(Entregas::solicitarGuia($id, $d, $r->user()));
    }

    public function despachar(Request $r, string $id)
    {
        $d = $r->validate(['received_by_name' => 'nullable|string|max:255']);

        return response()->json(Entregas::despachar($id, $d, $r->user()));
    }

    public function anular(Request $r, string $id)
    {
        return response()->json(Entregas::anular($id, $r->input('reason'), $r->user()));
    }

    /* ------------------------------------------------------------ CSG-07 registro */

    private function registro(Request $r)
    {
        $q = DB::table('consignment_register as e')->join('consignment_points as p', 'p.id', '=', 'e.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->join('product_variants as v', 'v.id', '=', 'e.variant_id')->leftJoin('lots as l', 'l.id', '=', 'e.lot_id')
            ->leftJoin('consignment_settlement_lines as sl', function ($j) {
                $j->on('sl.visit_count_id', '=', 'e.source_id')->where('e.entry_type', '=', 'SALE');
            })
            ->leftJoin('consignment_settlements as s', fn ($j) => $j->on('s.id', '=', 'sl.settlement_id')->where('s.status', '<>', 'VOIDED'))
            ->when($r->query('point_id'), fn ($x, $v) => $x->where('e.point_id', $v))
            ->when($r->query('entry_type'), fn ($x, $v) => $x->where('e.entry_type', $v))
            ->when($r->query('from'), fn ($x, $v) => $x->where('e.entry_date', '>=', $v))
            ->when($r->query('to'), fn ($x, $v) => $x->where('e.entry_date', '<=', $v))
            ->select(['e.*', DB::raw('coalesce(c.trade_name, c.full_name) as point_name'), 'c.doc_number as ruc', 'v.name as variant_name', 'v.sku', 'l.code as lot_code', 'l.expiry_date',
                's.number as settlement_number', 's.invoice_number',
                DB::raw("(SELECT 1 FROM consignment_register x WHERE x.reversal_of = e.id LIMIT 1) IS NOT NULL as reversed")]);
        Base::alcance($q, $r->user());

        return $q;
    }

    public function libro(Request $r)
    {
        $lista = Listado::de($this->registro($r), $r, buscar: ['c.full_name', 'v.name', 'l.code', 'e.reason'], ordenar: ['entry_date', 'created_at', 'amount'], porDefecto: '-entry_date');
        $lista->getCollection()->transform(function ($e) {
            $e->entry_label = Base::ETIQUETA_TIPO[$e->entry_type] ?? $e->entry_type;
            $e->gre = $e->gre_series ? $e->gre_series.'-'.str_pad((string) $e->gre_number, 8, '0', STR_PAD_LEFT) : null;

            return $e;
        });

        return response()->json($lista);
    }

    /** Exporta el registro filtrado a CSV (se abre en Excel). */
    public function exportar(Request $r): StreamedResponse
    {
        $filas = $this->registro($r)->orderBy('e.entry_date')->orderBy('e.created_at')->get();

        return response()->streamDownload(function () use ($filas) {
            $f = fopen('php://output', 'w');
            fwrite($f, "\xEF\xBB\xBF");
            fputcsv($f, ['Fecha', 'Punto', 'RUC', 'Tipo', 'Producto', 'Lote', 'Vence', 'Cantidad', 'Precio al punto', 'Importe', 'GRE', 'Liquidación', 'Factura', 'Motivo'], ';');
            foreach ($filas as $e) {
                fputcsv($f, [
                    S::dmy($e->entry_date), $e->point_name, $e->ruc, Base::ETIQUETA_TIPO[$e->entry_type] ?? $e->entry_type, $e->variant_name, $e->lot_code, S::dmy($e->expiry_date),
                    number_format((float) $e->qty, 0, ',', ''), number_format((float) $e->unit_price, 2, ',', ''), number_format((float) $e->amount, 2, ',', ''),
                    $e->gre_series ? $e->gre_series.'-'.str_pad((string) $e->gre_number, 8, '0', STR_PAD_LEFT) : '', $e->settlement_number, $e->invoice_number, $e->reason,
                ], ';');
            }
            fclose($f);
        }, 'registro-consignaciones-'.S::fecha().'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function reversar(Request $r, string $id)
    {
        return response()->json(Entregas::reversar($id, $r->input('reason'), $r->user()), 201);
    }
}
