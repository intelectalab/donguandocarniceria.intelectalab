<?php

namespace App\Modulos\Csg\Services;

use App\Models\User;
use App\Modulos\Alm\Services\InventarioService;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Csg\Services\Guias\EmisorGreConsignacion;
use App\Modulos\Csg\Services\Guias\GreConsignacionManual;
use App\Support\Access;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * CSG-06 y CSG-07: entregas al punto con lotes FEFO (RN-CSG-05, 06, 10, 22), GRE con motivo 05 (RN-CSG-07),
 * despacho por la acción única de inventario (RN-CSG-08) y el Registro de consignaciones (RN-CSG-09).
 */
final class EntregasService
{
    /** RN-CSG-03 y RN-CSG-22: punto activo, con contrato vigente y sin deuda vencida de más de 15 días. */
    public static function puedeRecibir(object $p, string $fecha): object
    {
        $p->status === 'ACTIVE' || RuleError::fail('RN-CSG-03', "El punto {$p->point_name} no está activo: no recibe entregas.");
        $c = Base::contratoVigente($p->id, $fecha) ?? RuleError::fail('RN-CSG-03', "{$p->point_name} no tiene contrato vigente al ".S::dmy($fecha).': sin contrato no se despachan entregas.');
        $mora = Base::diasDeMora($p->customer_id, $fecha);
        $lim = (int) S::num('csg_block_overdue_days', 15);
        if ($mora > $lim) {
            RuleError::fail('RN-CSG-22', "{$p->point_name} tiene deuda vencida hace {$mora} días (máximo {$lim}): no recibe entregas nuevas hasta pagar.");
        }

        return $c;
    }

    /** Almacén de origen por conservación del producto en el local que abastece al punto. */
    public static function almacenOrigen(string $variantId, string $establecimiento): string
    {
        $conserva = DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')->where('v.id', $variantId)->value('p.storage');
        $tipos = match ($conserva) { 'FROZEN' => ['FREEZER', 'COLD_ROOM', 'MAIN'], 'CHILLED' => ['COLD_ROOM', 'MAIN'], default => ['MAIN', 'STORE'] };
        foreach ($tipos as $t) {
            $id = DB::table('warehouses')->where('establishment_id', $establecimiento)->where('wh_type', $t)->where('status', 'ACTIVE')->orderBy('pick_priority')->value('id');
            if ($id) {
                return $id;
            }
        }
        RuleError::fail('RN-CSG-06', 'El local que abastece al punto no tiene almacén de origen para ese producto.');
    }

    /** Lotes candidatos (FEFO) con vida útil suficiente para consignar. */
    public static function lotes(object $p, string $variantId, ?string $fecha = null, ?string $warehouseId = null): array
    {
        $fecha = S::fecha($fecha);
        $wh = $warehouseId ?: self::almacenOrigen($variantId, $p->supply_establishment_id);
        $min = (int) S::num('csg_min_shelf_days_on_delivery', 10);

        return DB::table('stock_balances as b')->join('lots as l', 'l.id', '=', 'b.lot_id')
            ->where('b.warehouse_id', $wh)->where('b.variant_id', $variantId)->where('b.qty', '>', 0.0005)
            ->orderBy('l.expiry_date')->get(['b.lot_id', 'b.qty', 'b.reserved_qty', 'l.code', 'l.expiry_date', 'l.qc_status'])
            ->map(function ($l) use ($fecha, $min, $wh) {
                $l->warehouse_id = $wh;
                $l->free = S::r((float) $l->qty - (float) $l->reserved_qty, 3);
                $l->days_left = S::dias($fecha, $l->expiry_date);
                $l->eligible = $l->qc_status === 'RELEASED' && $l->days_left >= $min && $l->free > 0;

                return $l;
            })->all();
    }

    /** ¿El producto se controla por lote? Si no, la entrega puede tomar el stock que no tiene lote. */
    public static function requiereLote(string $variantId): bool
    {
        return (bool) DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')->where('v.id', $variantId)->value('p.requires_lot');
    }

    /** Stock libre sin lote en el almacén de origen (productos que no se controlan por lote). */
    public static function libreSinLote(string $warehouseId, string $variantId): float
    {
        $b = DB::table('stock_balances')->where('warehouse_id', $warehouseId)->where('variant_id', $variantId)->whereNull('lot_id')
            ->selectRaw('coalesce(sum(qty), 0) q, coalesce(sum(reserved_qty), 0) r')->first();

        return max(0, S::r((float) $b->q - (float) $b->r, 3));
    }

    /** Stock teórico del punto para un producto (lo que hay en su almacén). */
    private static function enPunto(object $p, string $variantId): float
    {
        return (float) DB::table('stock_balances')->where('warehouse_id', $p->warehouse_id)->where('variant_id', $variantId)->sum('qty');
    }

    /** RN-CSG-05, 06 y 10 para una línea. */
    private static function revisarLinea(object $p, object $c, string $variantId, ?object $lote, float $q, string $fecha, float $yaAgregado, ?string $motivoMax, User $quien): object
    {
        $nombre = DB::table('product_variants')->where('id', $variantId)->value('name') ?? 'El producto';
        $cp = Base::productoDelContrato($c->id, $variantId) ?? RuleError::fail('RN-CSG-05', "{$nombre} no está permitido en el contrato {$c->number} del punto.");
        if ($lote) {
            $lote->qc_status === 'RELEASED' || RuleError::fail('RN-CSG-06', "El lote {$lote->code} no está liberado: no se consigna.");
            $min = (int) S::num('csg_min_shelf_days_on_delivery', 10);
            $vida = S::dias($fecha, $lote->expiry_date);
            if ($vida < $min) {
                RuleError::fail('RN-CSG-06', "El lote {$lote->code} de {$nombre} vence el ".S::dmy($lote->expiry_date).": le quedan {$vida} días de vida útil y el mínimo para consignar es {$min}.");
            }
        }
        $despues = S::r(self::enPunto($p, $variantId) + $yaAgregado + $q, 3);
        if ($despues > (float) $cp->max_qty + 1e-9) {
            if (trim((string) $motivoMax) === '') {
                RuleError::fail('RN-CSG-10', "Con esta entrega el punto tendría ".S::t($despues, 0)." de {$nombre} y el máximo del contrato es ".S::t($cp->max_qty, 0).'. Superarlo exige autorización y motivo.');
            }
            Access::can($quien, 'csg.delivery.override_max') || RuleError::fail('RN-CSG-10', 'Superar el stock máximo del contrato exige la autorización de gerencia.');
        }

        return $cp;
    }

    /**
     * Arma una entrega en borrador. Una línea con lote se valida tal cual; sin lote, se reparte por FEFO
     * entre lotes liberados con la vida útil mínima.
     *
     * @param  array{point_id: string, delivery_date?: ?string, lines: array, override_max_reason?: ?string, visit_id?: ?string}  $d
     */
    public static function crear(array $d, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($d, $quien) {
            $p = Base::punto($d['point_id'], $quien);
            $fecha = S::fecha($d['delivery_date'] ?? null);
            $c = self::puedeRecibir($p, $fecha);
            $lineas = array_values(array_filter($d['lines'] ?? [], fn ($l) => (float) ($l['qty'] ?? 0) > 0));
            $lineas || RuleError::fail('RN-CSG-05', 'Agrega al menos un producto con cantidad.');
            $motivoMax = trim((string) ($d['override_max_reason'] ?? '')) ?: null;
            $min = (int) S::num('csg_min_shelf_days_on_delivery', 10);
            $salida = [];
            $agregado = [];
            foreach ($lineas as $ln) {
                $vid = $ln['variant_id'];
                $q = S::r($ln['qty'], 3);
                $wh = $ln['warehouse_id'] ?? self::almacenOrigen($vid, $p->supply_establishment_id);
                if (! empty($ln['lot_id'])) {
                    $lote = DB::table('lots')->where('id', $ln['lot_id'])->where('variant_id', $vid)->first() ?? RuleError::fail('RN-CSG-06', 'Ese lote no es del producto.');
                    $cp = self::revisarLinea($p, $c, $vid, $lote, $q, $fecha, $agregado[$vid] ?? 0, $motivoMax, $quien);
                    $salida[] = [$vid, $lote, $q, $wh, $cp];
                    $agregado[$vid] = ($agregado[$vid] ?? 0) + $q;

                    continue;
                }
                self::revisarLinea($p, $c, $vid, null, $q, $fecha, $agregado[$vid] ?? 0, $motivoMax, $quien);
                $falta = $q;
                foreach (self::lotes($p, $vid, $fecha, $wh) as $l) {
                    if ($falta < 0.0005) {
                        break;
                    }
                    if (! $l->eligible) {
                        continue;
                    }
                    $toma = min($falta, $l->free);
                    $lote = DB::table('lots')->where('id', $l->lot_id)->first();
                    $cp = self::revisarLinea($p, $c, $vid, $lote, $toma, $fecha, $agregado[$vid] ?? 0, $motivoMax, $quien);
                    $salida[] = [$vid, $lote, $toma, $wh, $cp];
                    $agregado[$vid] = ($agregado[$vid] ?? 0) + $toma;
                    $falta = S::r($falta - $toma, 3);
                }
                // Producto sin control de lote: lo que falta sale del stock sin lote (sin revisión de vencimiento).
                if ($falta > 0.0005 && ! self::requiereLote($vid)) {
                    $toma = min($falta, self::libreSinLote($wh, $vid));
                    if ($toma > 0.0005) {
                        $cp = self::revisarLinea($p, $c, $vid, null, $toma, $fecha, $agregado[$vid] ?? 0, $motivoMax, $quien);
                        $salida[] = [$vid, null, $toma, $wh, $cp];
                        $agregado[$vid] = ($agregado[$vid] ?? 0) + $toma;
                        $falta = S::r($falta - $toma, 3);
                    }
                }
                if ($falta > 0.0005) {
                    $nombre = DB::table('product_variants')->where('id', $vid)->value('name');
                    RuleError::fail('RN-CSG-06', "No hay stock suficiente de {$nombre} con al menos {$min} días de vida útil: faltan ".S::t($falta, 0).'.');
                }
            }
            $id = DB::table('consignment_deliveries')->insertGetId([
                'number' => S::numero('consignment_deliveries', 'EC-'), 'point_id' => $p->id, 'contract_id' => $c->id, 'delivery_date' => $fecha,
                'from_warehouse_id' => $salida[0][3], 'visit_id' => $d['visit_id'] ?? null, 'status' => 'DRAFT', 'override_max_reason' => $motivoMax, 'created_by' => $quien->id,
            ], 'id');
            foreach ($salida as [$vid, $lote, $q, $wh, $cp]) {
                DB::table('consignment_delivery_lines')->insert([
                    'delivery_id' => $id, 'variant_id' => $vid, 'lot_id' => $lote?->id, 'warehouse_id' => $wh, 'qty' => $q,
                    'unit_price' => $cp->consignor_price, 'expiry_date' => $lote?->expiry_date,
                ]);
            }

            return self::detalle($id, $quien);
        }));
    }

    public static function detalle(string $id, ?User $quien = null): object
    {
        $e = DB::table('consignment_deliveries')->where('id', $id)->first() ?? abort(404);
        $p = Base::punto($e->point_id, $quien);
        $e->point_name = $p->point_name;
        $e->customer_id = $p->customer_id;
        $e->contract_number = DB::table('consignment_contracts')->where('id', $e->contract_id)->value('number');
        $e->from_warehouse_name = DB::table('warehouses')->where('id', $e->from_warehouse_id)->value('name');
        $e->created_by_name = S::nombre($e->created_by);
        $e->gre = $e->gre_series ? $e->gre_series.'-'.str_pad((string) $e->gre_number, 8, '0', STR_PAD_LEFT) : null;
        $e->lines = DB::table('consignment_delivery_lines as l')->join('product_variants as v', 'v.id', '=', 'l.variant_id')->leftJoin('lots as lo', 'lo.id', '=', 'l.lot_id')
            ->where('l.delivery_id', $id)->orderBy('v.name')->get(['l.*', 'v.name as variant_name', 'v.sku', 'lo.code as lot_code'])
            ->map(function ($l) {
                $l->amount = S::t((float) $l->qty * (float) $l->unit_price);

                return $l;
            })->all();
        $e->total = S::t(array_sum(array_map(fn ($l) => (float) $l->amount, $e->lines)));

        return $e;
    }

    /** RN-CSG-07: solicita la GRE remitente con motivo 05 (FAC o, sin FAC, el número emitido fuera). */
    public static function solicitarGuia(string $id, array $datos, User $quien): object
    {
        return DB::transaction(function () use ($id, $datos, $quien) {
            $e = self::detalle($id, $quien);
            $e->status === 'DRAFT' || RuleError::fail('RN-CSG-07', 'La guía se solicita para entregas en borrador.');
            $motivo = S::texto('csg_gre_transfer_reason_code', '05');
            $emisor = app()->bound(EmisorGreConsignacion::class) ? app(EmisorGreConsignacion::class) : new GreConsignacionManual;
            $g = $emisor->emitir($e, $e->lines, $motivo, $datos);
            DB::table('consignment_deliveries')->where('id', $id)->update([
                'gre_series' => $g['series'], 'gre_number' => $g['number'], 'gre_transfer_reason' => $g['transfer_reason'],
                'dispatch_guide_id' => $g['dispatch_guide_id'], 'updated_at' => now(),
            ]);
            Events::emit('guide.issued', 'consignment_deliveries', $id, ['series' => $g['series'], 'number' => $g['number'], 'transfer_reason_code' => $motivo, 'source' => 'CSG']);

            return self::detalle($id, $quien);
        });
    }

    /** RN-CSG-07 y RN-CSG-08: despacho con GRE; salida del origen, entrada al punto y asiento DELIVERY, todo o nada. */
    public static function despachar(string $id, array $datos, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($id, $datos, $quien) {
            DB::table('consignment_deliveries')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $e = self::detalle($id, $quien);
            $e->status === 'DRAFT' || RuleError::fail('RN-CSG-07', "La entrega {$e->number} ya está ".Base::estadoDe($e->status).'.');
            $motivo = S::texto('csg_gre_transfer_reason_code', '05');
            if (! $e->gre_series || ! $e->gre_number) {
                RuleError::fail('RN-CSG-07', "La entrega {$e->number} no tiene serie y número de guía de remisión: solicita la guía (motivo {$motivo}, consignación) antes de despachar.");
            }
            $e->gre_transfer_reason === $motivo || RuleError::fail('RN-CSG-07', "La guía debe tener motivo de traslado {$motivo} (consignación).");
            $p = Base::punto($e->point_id);
            self::puedeRecibir($p, $e->delivery_date);
            $cuando = S::ahora();
            $cuandoMov = $e->delivery_date < $cuando->toDateString() ? $e->delivery_date.' 10:00' : $cuando->toIso8601String();
            foreach ($e->lines as $l) {
                $out = InventarioService::mover([
                    'type' => 'CONSIGNMENT_OUT', 'warehouse_id' => $l->warehouse_id, 'variant_id' => $l->variant_id, 'lot_id' => $l->lot_id, 'qty' => $l->qty,
                    'source_type' => 'CONSIGNMENT_DELIVERY', 'source_id' => $e->id, 'moved_at' => $cuandoMov, 'reason' => "Consignación {$e->number} · GRE {$e->gre}",
                ], $quien);
                InventarioService::mover([
                    'type' => 'TRANSFER_IN', 'warehouse_id' => $p->warehouse_id, 'variant_id' => $l->variant_id, 'lot_id' => $l->lot_id, 'qty' => $l->qty,
                    'unit_cost' => $out['unit_cost'], 'source_type' => 'CONSIGNMENT_DELIVERY', 'source_id' => $e->id, 'moved_at' => $cuandoMov,
                    'reason' => 'Entrada al punto en consignación', 'allow_unreleased' => true,
                ], $quien);
                self::asiento([
                    'point_id' => $p->id, 'entry_type' => 'DELIVERY', 'entry_date' => $e->delivery_date, 'variant_id' => $l->variant_id, 'lot_id' => $l->lot_id,
                    'qty' => $l->qty, 'unit_price' => $l->unit_price, 'amount' => S::r((float) $l->qty * (float) $l->unit_price),
                    'gre_series' => $e->gre_series, 'gre_number' => $e->gre_number, 'source_type' => 'CONSIGNMENT_DELIVERY', 'source_id' => $e->id,
                    'reason' => $e->override_max_reason ? 'Sobre el máximo: '.$e->override_max_reason : null,
                ], $quien);
            }
            DB::table('consignment_deliveries')->where('id', $id)->update([
                'status' => 'DISPATCHED', 'dispatched_at' => $cuando, 'dispatched_by' => $quien->id,
                'received_by_name' => isset($datos['received_by_name']) ? mb_substr(trim($datos['received_by_name']), 0, 255) : null, 'updated_at' => now(),
            ]);
            Events::emit('consignment.delivered', 'consignment_deliveries', $id, ['number' => $e->number, 'point_id' => $p->id, 'gre' => $e->gre]);

            return self::detalle($id, $quien);
        }));
    }

    public static function anular(string $id, ?string $motivo, User $quien): object
    {
        $e = self::detalle($id, $quien);
        $e->status === 'DRAFT' || RuleError::fail('RN-CSG-09', 'Una entrega despachada no se anula: se corrige con un reverso en el Registro de consignaciones y una devolución en la visita.');
        DB::table('consignment_deliveries')->where('id', $id)->update(['status' => 'VOIDED', 'void_reason' => S::motivo($motivo, 'RN-CSG-09', 'Anular exige motivo.'), 'updated_at' => now()]);

        return self::detalle($id, $quien);
    }

    /* ------------------------------------------------------------ Registro de consignaciones (RN-CSG-09) */

    public static function asiento(array $fila, ?User $quien = null): string
    {
        return DB::table('consignment_register')->insertGetId($fila + ['created_by' => $quien?->id], 'id');
    }

    /** Un error del registro se corrige con un asiento REVERSAL que referencia al original. */
    public static function reversar(string $id, ?string $motivo, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($id, $motivo, $quien) {
            $e = DB::table('consignment_register')->where('id', $id)->first() ?? abort(404);
            $motivo = S::motivo($motivo, 'RN-CSG-09', 'El reverso exige motivo.');
            $e->entry_type !== 'REVERSAL' || RuleError::fail('RN-CSG-09', 'Un reverso no se reversa: registra un asiento nuevo.');
            DB::table('consignment_register')->where('reversal_of', $id)->exists() && RuleError::fail('RN-CSG-09', 'Este asiento ya tiene su reverso.');
            $nuevo = self::asiento([
                'point_id' => $e->point_id, 'entry_type' => 'REVERSAL', 'entry_date' => S::fecha(), 'variant_id' => $e->variant_id, 'lot_id' => $e->lot_id,
                'qty' => -(float) $e->qty, 'unit_price' => $e->unit_price, 'amount' => -(float) $e->amount, 'gre_series' => $e->gre_series, 'gre_number' => $e->gre_number,
                'source_type' => 'REVERSAL', 'source_id' => $e->id, 'reversal_of' => $e->id, 'reason' => $motivo,
            ], $quien);

            return DB::table('consignment_register')->where('id', $nuevo)->first();
        }));
    }
}
