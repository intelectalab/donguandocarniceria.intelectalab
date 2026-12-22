<?php

namespace App\Modulos\Csg\Services;

use App\Models\User;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Csg\Services\Facturas\FacturadorLiquidacion;
use App\Modulos\Csg\Services\Facturas\FacturaLiquidacionManual;
use App\Support\Access;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * CSG-13 y CSG-14: liquidaciones (RN-CSG-18), aprobación y factura (RN-CSG-19), semáforo de 9 días hábiles
 * con aviso en rojo (RN-CSG-20) y comisión del mes con escala (RN-CSG-21).
 */
final class LiquidacionesService
{
    /** Conteos cerrados y no liquidados con venta. */
    public static function porLiquidar(string $pointId): array
    {
        return DB::table('consignment_visit_counts as c')->join('consignment_visits as v', 'v.id', '=', 'c.visit_id')
            ->where('c.point_id', $pointId)->where('c.settled', false)->where('c.sold_qty', '>', 0.0005)->where('v.status', 'DONE')
            ->orderBy('c.sale_date')->get(['c.*', 'v.planned_date'])->all();
    }

    /**
     * ¿Toca liquidar el punto en esa fecha? Cada contrato dice cada cuántos días (settlement_frequency_days): se cuenta
     * desde el cierre de la última liquidación no anulada o, si nunca se liquidó, desde la primera entrega.
     *
     * @return array{due: bool, next: ?string, every: int}
     */
    public static function toca(string $pointId, string $fecha): array
    {
        $c = Base::contratoDeFecha($pointId, $fecha);
        $cada = max(1, (int) ($c->settlement_frequency_days ?? 7));
        $desde = DB::table('consignment_settlements')->where('point_id', $pointId)->where('status', '<>', 'VOIDED')->max('period_to')
            ?? DB::table('consignment_register')->where('point_id', $pointId)->where('entry_type', 'DELIVERY')->min('entry_date');
        if (! $desde) {
            return ['due' => false, 'next' => null, 'every' => $cada];
        }
        $proxima = S::masDias($desde, $cada);

        return ['due' => $fecha >= $proxima, 'next' => $proxima, 'every' => $cada];
    }

    /** Venta ya liquidada del mes de la fecha (sin anuladas), para el tramo de la escala. */
    private static function ventaDelMes(string $pointId, string $fecha, ?string $excepto = null): float
    {
        $mes = substr($fecha, 0, 7);

        return (float) DB::table('consignment_settlements')->where('point_id', $pointId)->where('status', '<>', 'VOIDED')
            ->when($excepto, fn ($q) => $q->where('id', '<>', $excepto))
            ->whereRaw("to_char(first_sale_date, 'YYYY-MM') = ?", [$mes])->sum('gross_amount');
    }

    /** RN-CSG-18: agrupa los conteos por liquidar; importe = Σ vendido × precio al punto; neto = importe − comisión. */
    public static function crear(string $pointId, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($pointId, $quien) {
            $p = Base::punto($pointId);
            DB::select('SELECT pg_advisory_xact_lock(hashtext(?))', ['con:lq:'.$pointId]);
            $conteos = self::porLiquidar($pointId);
            $conteos || RuleError::fail('RN-CSG-18', "{$p->point_name} no tiene conteos cerrados por liquidar.");
            $primera = min(array_map(fn ($c) => $c->sale_date, $conteos));
            $hasta = max(array_map(fn ($c) => $c->planned_date, $conteos));
            $c = Base::contratoDeFecha($pointId, $primera) ?? RuleError::fail('RN-CSG-03', 'No hay contrato para la fecha de venta.');
            $bruto = S::r(array_sum(array_map(fn ($x) => (float) $x->sold_qty * (float) $x->unit_price, $conteos)));
            $cm = Base::comision($c, self::ventaDelMes($pointId, $primera) + $bruto);
            $comision = S::r($bruto * $cm['pct'] / 100);
            $id = DB::table('consignment_settlements')->insertGetId([
                'number' => S::numero('consignment_settlements', 'LQ-'), 'point_id' => $pointId, 'contract_id' => $c->id, 'period_from' => $primera, 'period_to' => $hasta,
                'first_sale_date' => $primera, 'due_date' => Base::diaLimite($primera), 'gross_amount' => $bruto, 'commission_pct' => $cm['pct'],
                'commission_amount' => $comision, 'net_amount' => S::r($bruto - $comision), 'status' => 'DRAFT',
            ], 'id');
            foreach ($conteos as $x) {
                DB::table('consignment_settlement_lines')->insert([
                    'settlement_id' => $id, 'visit_count_id' => $x->id, 'variant_id' => $x->variant_id, 'lot_id' => $x->lot_id, 'sale_date' => $x->sale_date,
                    'qty' => $x->sold_qty, 'unit_price' => $x->unit_price, 'amount' => S::r((float) $x->sold_qty * (float) $x->unit_price),
                ]);
            }
            DB::table('consignment_visit_counts')->whereIn('id', array_map(fn ($x) => $x->id, $conteos))->update(['settled' => true, 'updated_at' => now()]);

            return self::detalle($id);
        }));
    }

    public static function detalle(string $id, ?User $quien = null): object
    {
        $s = DB::table('consignment_settlements')->where('id', $id)->first() ?? abort(404);
        $p = Base::punto($s->point_id, $quien);
        $s->point_name = $p->point_name;
        $s->customer_id = $p->customer_id;
        $s->ruc = $p->ruc;
        $s->contract_number = DB::table('consignment_contracts')->where('id', $s->contract_id)->value('number');
        $s->light = Base::semaforo($s);
        $s->approved_by_name = S::nombre($s->approved_by);
        $doc = $s->sales_document_id ? DB::table('sales_documents')->where('id', $s->sales_document_id)->first(['full_number', 'sunat_status', 'total', 'issue_date']) : null;
        $s->invoice = $doc ? ['number' => $doc->full_number, 'sunat_status' => $doc->sunat_status, 'total' => $doc->total, 'issue_date' => $doc->issue_date]
            : ($s->invoice_number ? ['number' => $s->invoice_number, 'sunat_status' => null, 'total' => $s->net_amount, 'issue_date' => $s->invoiced_on] : null);
        $nc = $s->credit_note_id ? DB::table('sales_documents')->where('id', $s->credit_note_id)->value('full_number') : $s->credit_note_number;
        $s->credit_note = $nc;
        $s->lines = DB::table('consignment_settlement_lines as l')->join('product_variants as v', 'v.id', '=', 'l.variant_id')->leftJoin('lots as lo', 'lo.id', '=', 'l.lot_id')
            ->leftJoin('consignment_visit_counts as c', 'c.id', '=', 'l.visit_count_id')->leftJoin('consignment_visits as vi', 'vi.id', '=', 'c.visit_id')
            ->where('l.settlement_id', $id)->orderBy('l.sale_date')->orderBy('v.name')
            ->get(['l.*', 'v.name as variant_name', 'lo.code as lot_code', 'vi.planned_date as visit_date', 'c.opening_qty', 'c.delivered_qty', 'c.counted_qty', 'c.returned_qty', 'c.expired_qty'])->all();

        return $s;
    }

    public static function aprobar(string $id, User $quien): object
    {
        return DB::transaction(function () use ($id, $quien) {
            $s = DB::table('consignment_settlements')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $s->status === 'DRAFT' || RuleError::fail('RN-CSG-19', 'Solo se aprueban liquidaciones en borrador.');
            DB::table('consignment_settlements')->where('id', $id)->update(['status' => 'APPROVED', 'approved_by' => $quien->id, 'approved_at' => now(), 'updated_at' => now()]);
            Events::emit('consignment.settled', 'consignment_settlements', $id, ['number' => $s->number, 'point_id' => $s->point_id, 'net_amount' => S::t($s->net_amount)]);

            return self::detalle($id);
        });
    }

    /** Líneas de la factura por producto, al precio al punto neto de comisión (D-CSG-04); cuadran con el neto. */
    public static function lineasFactura(object $s): array
    {
        $k = 1 - (float) $s->commission_pct / 100;
        $out = [];
        foreach (collect($s->lines)->groupBy('variant_id') as $vid => $ls) {
            $q = S::r($ls->sum(fn ($l) => (float) $l->qty), 3);
            $pu = S::r((float) $ls->first()->unit_price * $k, 4);
            $out[] = ['variant_id' => $vid, 'description' => $ls->first()->variant_name." (consignación {$s->number})", 'qty' => $q, 'unit_price' => $pu, 'total' => S::r($q * $pu)];
        }
        $dif = S::r((float) $s->net_amount - array_sum(array_column($out, 'total')));
        if ($out && abs($dif) > 0) {
            $out[count($out) - 1]['total'] = S::r($out[count($out) - 1]['total'] + $dif);
        }

        return $out;
    }

    /** RN-CSG-19: pasa a facturada solo con el comprobante enlazado (o su número, mientras FAC no exista). */
    public static function facturar(string $id, array $datos, User $quien): object
    {
        return DB::transaction(function () use ($id, $datos, $quien) {
            DB::table('consignment_settlements')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $s = self::detalle($id);
            $s->status === 'APPROVED' || RuleError::fail('RN-CSG-19', 'Aprueba la liquidación antes de facturar.');
            $f = app()->bound(FacturadorLiquidacion::class) ? app(FacturadorLiquidacion::class) : new FacturaLiquidacionManual;
            $r = $f->facturar($s, self::lineasFactura($s), $datos);
            DB::table('consignment_settlements')->where('id', $id)->update([
                'status' => 'INVOICED', 'sales_document_id' => $r['sales_document_id'], 'invoice_number' => $r['number'], 'invoiced_on' => $r['issued_on'], 'updated_at' => now(),
            ]);

            return self::detalle($id);
        });
    }

    /** Anular: una facturada exige su nota de crédito (RN-CSG-19); los conteos vuelven a quedar por liquidar. */
    public static function anular(string $id, ?string $motivo, array $datos, User $quien): object
    {
        return DB::transaction(function () use ($id, $motivo, $datos, $quien) {
            DB::table('consignment_settlements')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $s = self::detalle($id);
            $motivo = S::motivo($motivo, 'RN-CSG-19', 'Anular exige motivo.');
            $s->status !== 'VOIDED' || RuleError::fail('RN-CSG-19', 'Ya está anulada.');
            $nc = null;
            if ($s->status === 'INVOICED') {
                Access::can($quien, 'csg.settlement.invoice') || RuleError::fail('RN-CSG-19', 'Anular una liquidación facturada exige emitir su nota de crédito.');
                $f = app()->bound(FacturadorLiquidacion::class) ? app(FacturadorLiquidacion::class) : new FacturaLiquidacionManual;
                $nc = $f->notaDeCredito($s, $motivo, $datos);
            }
            DB::table('consignment_visit_counts')->whereIn('id', array_map(fn ($l) => $l->visit_count_id, $s->lines))->update(['settled' => false, 'updated_at' => now()]);
            DB::table('consignment_settlements')->where('id', $id)->update([
                'status' => 'VOIDED', 'void_reason' => $motivo, 'voided_at' => now(), 'credit_note_id' => $nc['credit_note_id'] ?? null, 'credit_note_number' => $nc['number'] ?? null, 'updated_at' => now(),
            ]);

            return self::detalle($id);
        });
    }

    /** RN-CSG-20: avisa a ADMINISTRACION y CONTADORA cada liquidación en rojo (una vez por liquidación). */
    public static function avisarVencidas(?string $hoy = null): int
    {
        $n = 0;
        foreach (DB::table('consignment_settlements')->whereIn('status', ['DRAFT', 'APPROVED'])->get() as $s) {
            $l = Base::semaforo($s, $hoy);
            if ($l['code'] !== 'RED') {
                continue;
            }
            $punto = Base::punto($s->point_id)->point_name;
            foreach (['ADMINISTRACION', 'CONTADORA'] as $rol) {
                $n += (int) S::avisar('CSG', ['role' => $rol], "Liquidación {$s->number} fuera de plazo", "{$punto}: el día límite para facturar era el ".S::dmy($s->due_date).' ('.S::soles($s->net_amount).').', 'CSG-14', $s->id, 'danger', 'red:'.$s->id);
            }
        }

        return $n;
    }
}
