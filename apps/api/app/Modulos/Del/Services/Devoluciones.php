<?php

namespace App\Modulos\Del\Services;

use App\Models\User;
use App\Modulos\Alm\Services\InventarioService;
use App\Modulos\Fac\Services\Notas;
use App\Support\Access;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

/**
 * DEL-24 Devoluciones del reparto (RN-DEL-24): en la entrega, el cliente se queda con parte del pedido. El repartidor
 * marca qué devolvió, cuánto y por qué; el cobro contra entrega baja en lo devuelto y la mercadería vuelve con la ruta.
 * Al recibirla en el local entra al almacén de devoluciones y, si el pedido ya tiene comprobante, sale la nota de crédito
 * (motivo 07, devolución por ítem) que reingresa lo devuelto.
 */
final class Devoluciones
{
    public const MOTIVOS = ['QUALITY' => 'Calidad (color, olor, textura)', 'WEIGHT' => 'Peso distinto al pedido', 'WRONG_ITEM' => 'Producto equivocado',
        'DAMAGED' => 'Empaque dañado o roto', 'TEMPERATURE' => 'Llegó sin frío', 'NOT_ORDERED' => 'No lo pidió / ya no lo quiere', 'OTHER' => 'Otro'];

    public const ESTADOS = ['IN_TRANSIT' => 'En tránsito', 'RECEIVED' => 'Recibida'];

    /**
     * Entrega con rechazo parcial. $d: rejects [{line_id, qty, reason, note?}], comment, el cobro de lo que se queda el
     * cliente si es contra entrega (method, reference, card_last4) y la prueba de la entrega (code o firma, foto, lat, lng,
     * client_event_id) igual que «Entregar».
     */
    public static function entregarConRechazo(string $stopId, array $d, UploadedFile|string|null $foto, UploadedFile|string|null $firma, User $u): array
    {
        return DB::transaction(function () use ($stopId, $d, $foto, $firma, $u) {
            if (Base::repetido($d['client_event_id'] ?? null)) {
                return ['duplicate' => true];
            }
            $s = DB::table('delivery_stops')->where('id', $stopId)->lockForUpdate()->first() ?? abort(404, 'No se encontró la parada.');
            $r = Base::rutaVisible($s->route_id, $u, true);
            if ($r->status !== 'IN_ROUTE') {
                RuleError::fail('RN-DEL-05', "La ruta {$r->code} está ".Base::ruta($r->status).'.');
            }
            if (! in_array($s->status, Base::ABIERTAS, true)) {
                RuleError::fail('RN-DEL-24', 'La parada ya está cerrada.');
            }
            $o = DB::table('sales_orders')->where('id', $s->order_id)->first();
            $lineas = DB::table('sales_order_lines')->where('sales_order_id', $o->id)->get()->keyBy('id');
            $nombres = DB::table('product_variants')->whereIn('id', $lineas->pluck('variant_id'))->pluck('name', 'id');
            $lista = array_values(array_filter($d['rejects'] ?? [], fn ($x) => (float) ($x['qty'] ?? 0) > 0));
            if (! $lista) {
                RuleError::fail('RN-DEL-24', 'Indica al menos un producto rechazado y cuánto.');
            }
            $out = [];
            $vistos = [];
            $monto = 0.0;
            foreach ($lista as $x) {
                $l = $lineas[$x['line_id'] ?? ''] ?? RuleError::fail('RN-DEL-24', 'Una línea no es de este pedido.');
                $nombre = $nombres[$l->variant_id] ?? 'Producto';
                if (isset($vistos[$l->id])) {
                    RuleError::fail('RN-DEL-24', "{$nombre} está repetido en el rechazo: indícalo una sola vez.");
                }
                $vistos[$l->id] = true;
                if (! isset(self::MOTIVOS[$x['reason'] ?? ''])) {
                    RuleError::fail('RN-DEL-24', "Elige el motivo del rechazo de {$nombre}.");
                }
                $porKg = $l->price_basis === 'KG';
                $base = round($porKg ? (float) ($l->weighed_kg ?? $l->est_weight_kg ?? 0) : (float) $l->qty, 3);
                $q = round((float) $x['qty'], 3);
                if ($q > $base + 0.0005) {
                    RuleError::fail('RN-DEL-24', "{$nombre}: rechaza como máximo ".number_format($base, $porKg ? 3 : 0, ',', ' ').($porKg ? ' kg.' : ' u.'));
                }
                if (! $porKg && abs($q - round($q)) > 0.0001) {
                    RuleError::fail('RN-DEL-24', "{$nombre} se rechaza en unidades enteras.");
                }
                $importeLinea = (float) ($l->final_amount ?? $l->est_amount);
                $unit = $base > 0 ? $importeLinea / $base : 0;
                $importe = round($q * $unit, 2);
                $out[] = ['line_id' => $l->id, 'variant_id' => $l->variant_id, 'name' => $nombre, 'lot_id' => $l->lot_id, 'price_basis' => $l->price_basis,
                    'qty' => $q, 'uom' => $porKg ? 'kg' : 'u', 'unit_price' => round($unit, 4), 'amount' => $importe, 'reason' => $x['reason'],
                    'note' => isset($x['note']) ? (mb_substr(trim((string) $x['note']), 0, 160) ?: null) : null, 'full' => $q >= $base - 0.0005];
                $monto += $importe;
            }
            $monto = round($monto, 2);
            $total = (float) ($o->final_total ?? $o->estimated_total);
            if ($monto >= $total - 0.05) {
                RuleError::fail('RN-DEL-24', 'Si el cliente rechaza todo, marca «No entregado» con el motivo.');
            }

            // El cobro contra entrega baja en lo devuelto (si ya pagó todo, la nota de crédito le deja saldo a favor).
            $cod = max((float) $s->collected_amount, round((float) $s->cod_amount - $monto, 2));
            DB::table('delivery_stops')->where('id', $s->id)->update(['cod_amount' => $cod, 'updated_at' => now()]);
            $comentario = isset($d['comment']) ? (mb_substr(trim((string) $d['comment']), 0, 500) ?: null) : null;
            // Lo que el cliente se queda se cobra en el mismo paso (medio y operación como en «Cobrar»).
            $queda = round($cod - (float) $s->collected_amount, 2);
            if ($queda > Base::EPS) {
                if (empty($d['method'])) {
                    RuleError::fail('RN-DEL-09', 'Cobra '.Base::soles($queda).' (lo que se queda el cliente) antes de entregar: elige el medio de cobro.');
                }
                App::cobrar($s->id, ['amount' => $queda, 'method' => $d['method'], 'reference' => $d['reference'] ?? null, 'card_last4' => $d['card_last4'] ?? null,
                    'lat' => $d['lat'] ?? null, 'lng' => $d['lng'] ?? null], $u);
            }
            $entrega = App::entregar($s->id, $d, $foto, $firma, $u);

            // Sin comprobante aún: el pedido queda con lo realmente entregado, para que la boleta o factura salga correcta.
            $doc = self::comprobante($o->id);
            if (! $doc) {
                foreach ($out as $x) {
                    $l = $lineas[$x['line_id']];
                    $q = $x['qty'];
                    if ($l->price_basis === 'KG') {
                        $campo = $l->weighed_kg !== null ? 'weighed_kg' : 'est_weight_kg';
                        $fila = [$campo => max(0, round((float) $l->{$campo} - $q, 3))];
                    } else {
                        $fila = ['qty' => max(0, round((float) $l->qty - $q, 3))];
                        if ($l->est_weight_kg !== null && (float) $l->qty > 0) {
                            $fila['est_weight_kg'] = round((float) $l->est_weight_kg * $fila['qty'] / (float) $l->qty, 3);
                        }
                    }
                    $fila['est_amount'] = max(0, round((float) $l->est_amount - $x['amount'], 2));
                    if ($l->final_amount !== null) {
                        $fila['final_amount'] = max(0, round((float) $l->final_amount - $x['amount'], 2));
                    }
                    DB::table('sales_order_lines')->where('id', $l->id)->update($fila);
                }
                \App\Modulos\Ped\Services\Pedidos::recalcular($o->id);
            }

            $id = DB::table('delivery_returns')->insertGetId([
                'number' => Base::numero('delivery_returns', 'DV-'), 'route_id' => $r->id, 'stop_id' => $s->id, 'order_id' => $o->id, 'customer_id' => $o->customer_id,
                'brand_id' => $o->brand_id, 'establishment_id' => $r->establishment_id ?? $o->establishment_id, 'document_id' => $doc,
                'lines' => json_encode($out, JSON_UNESCAPED_UNICODE), 'amount' => $monto, 'comment' => $comentario, 'status' => 'IN_TRANSIT',
                'reported_at' => now(), 'reported_by' => $u->id, 'created_at' => now(), 'updated_at' => now(),
            ], 'id');
            Base::evento(['route_id' => $r->id, 'stop_id' => $s->id, 'event_type' => 'PARTIAL_REJECT', 'amount' => $monto,
                'notes' => mb_substr(implode('; ', array_map(fn ($x) => $x['name'].' '.number_format($x['qty'], $x['uom'] === 'kg' ? 3 : 0, ',', ' ').' '.$x['uom'].' · '.self::MOTIVOS[$x['reason']], $out))
                    .($comentario ? ' · '.$comentario : ''), 0, 500)], $u);
            $msg = "{$o->number}: el cliente devolvió ".Base::soles($monto).' ('.implode(', ', array_column($out, 'name')).').';
            Base::avisar(['role' => 'COORDINADOR_DELIVERY'], "Entrega con rechazo parcial · {$o->number}", $msg.' Recíbelo en Devoluciones del reparto cuando vuelva la ruta.', 'DEL-24', $id);
            if ($o->seller_id) {
                Base::avisar(['user_id' => $o->seller_id], "Tu cliente devolvió parte del pedido {$o->number}", $msg, 'DEL-24', $id);
            }
            Events::emit('delivery.partial_reject', 'delivery_returns', $id, ['order' => $o->number, 'amount' => $monto, 'by' => $u->id]);

            return $entrega + ['return_id' => $id, 'amount' => $monto];
        });
    }

    /** Las líneas del pedido de una parada en curso, para marcar el rechazo en la app (lo entregado y su precio). */
    public static function lineas(string $stopId, User $u): array
    {
        $s = DB::table('delivery_stops')->where('id', $stopId)->first() ?? abort(404, 'No se encontró la parada.');
        Base::rutaVisible($s->route_id, $u);
        $nombres = fn ($ids) => DB::table('product_variants')->whereIn('id', $ids)->pluck('name', 'id');
        $lineas = DB::table('sales_order_lines')->where('sales_order_id', $s->order_id)->orderBy('line_no')->get();
        $n = $nombres($lineas->pluck('variant_id'));

        return [
            'cobrar' => round((float) $s->cod_amount, 2), 'cobrado' => round((float) $s->collected_amount, 2),
            'lineas' => $lineas->map(function ($l) use ($n) {
                $porKg = $l->price_basis === 'KG';
                $base = round($porKg ? (float) ($l->weighed_kg ?? $l->est_weight_kg ?? 0) : (float) $l->qty, 3);
                $importe = (float) ($l->final_amount ?? $l->est_amount);

                return ['id' => $l->id, 'name' => $n[$l->variant_id] ?? 'Producto', 'uom' => $porKg ? 'kg' : 'u', 'base' => $base,
                    'unit_price' => $base > 0 ? round($importe / $base, 4) : 0, 'amount' => round($importe, 2)];
            })->values(),
            'motivos' => collect(self::MOTIVOS)->map(fn ($l, $v) => ['value' => $v, 'label' => $l])->values(),
        ];
    }

    public static function lista(User $u): array
    {
        $a = Access::for($u);
        $q = DB::table('delivery_returns as x')->join('sales_orders as o', 'o.id', '=', 'x.order_id')->join('delivery_routes as r', 'r.id', '=', 'x.route_id')
            ->leftJoin('customers as c', 'c.id', '=', 'x.customer_id')
            ->leftJoin('sales_documents as d', 'd.id', '=', 'x.document_id')->leftJoin('sales_documents as n', 'n.id', '=', 'x.credit_note_id')
            ->leftJoin('warehouses as w', 'w.id', '=', 'x.warehouse_id')
            ->when($a['brands'], fn ($w) => $w->whereIn('x.brand_id', $a['brands']))
            ->when(Base::locales($u), fn ($w, $l) => $w->whereIn('x.establishment_id', $l));
        $filas = (clone $q)->orderByDesc('x.reported_at')->limit(500)
            ->get(['x.*', 'o.number as pedido', 'r.code as ruta', 'c.full_name as cliente', 'd.full_number as comprobante', 'n.full_number as nota', 'w.name as almacen'])
            ->map(function ($x) {
                $lineas = json_decode((string) $x->lines, true) ?: [];

                return [
                    'id' => $x->id, 'number' => $x->number, 'reported_at' => $x->reported_at, 'pedido' => $x->pedido, 'ruta' => $x->ruta, 'cliente' => $x->cliente ?? '—',
                    'lineas' => array_map(fn ($l) => ['name' => $l['name'], 'qty' => $l['qty'], 'uom' => $l['uom'], 'amount' => $l['amount'],
                        'motivo' => self::MOTIVOS[$l['reason']] ?? $l['reason'], 'note' => $l['note'] ?? null], $lineas),
                    'amount' => (float) $x->amount, 'comment' => $x->comment, 'status' => $x->status, 'estado' => self::ESTADOS[$x->status] ?? $x->status,
                    'con_comprobante' => (bool) ($x->document_id ?: self::comprobante($x->order_id)), 'comprobante' => $x->comprobante, 'nota' => $x->nota,
                    'received_at' => $x->received_at, 'almacen' => $x->almacen, 'receive_note' => $x->receive_note,
                ];
            })->values();

        $mes = now('America/Lima')->startOfMonth()->utc();
        $porMotivo = [];
        foreach ((clone $q)->get(['x.lines']) as $x) {
            foreach (json_decode((string) $x->lines, true) ?: [] as $l) {
                $porMotivo[$l['reason']] = ($porMotivo[$l['reason']] ?? 0) + (float) $l['amount'];
            }
        }
        arsort($porMotivo);
        $top = array_key_first($porMotivo);

        return [
            'devoluciones' => $filas,
            'cifras' => [
                'en_transito' => (clone $q)->where('x.status', 'IN_TRANSIT')->count(),
                'monto_transito' => round((float) (clone $q)->where('x.status', 'IN_TRANSIT')->sum('x.amount'), 2),
                'mes' => round((float) (clone $q)->where('x.reported_at', '>=', $mes)->sum('x.amount'), 2),
                'motivo' => $top ? self::MOTIVOS[$top] ?? $top : null,
                'recibidas' => (clone $q)->where('x.status', 'RECEIVED')->count(),
            ],
            'motivos' => collect(self::MOTIVOS)->map(fn ($l, $v) => ['value' => $v, 'label' => $l])->values(),
            'puede_recibir' => Access::can($u, 'del.route.plan'),
        ];
    }

    /** Recibe la devolución en el local: entra al almacén de devoluciones y, con comprobante, sale la nota de crédito (07). */
    public static function recibir(string $id, ?string $nota, User $u): array
    {
        return DB::transaction(function () use ($id, $nota, $u) {
            $x = DB::table('delivery_returns')->where('id', $id)->lockForUpdate()->first() ?? abort(404, 'No se encontró la devolución.');
            $a = Access::for($u);
            if (($a['brands'] && ! in_array($x->brand_id, $a['brands'], true)) || ! Base::veLocal($u, $x->establishment_id)) {
                abort(404, 'No se encontró la devolución.');
            }
            if ($x->status !== 'IN_TRANSIT') {
                RuleError::fail('RN-DEL-24', "La devolución {$x->number} ya fue recibida.");
            }
            $o = DB::table('sales_orders')->where('id', $x->order_id)->first();
            $lineas = json_decode((string) $x->lines, true) ?: [];
            $almacen = self::almacenDevoluciones($x->establishment_id ?? $o->establishment_id);
            if (! $almacen) {
                RuleError::fail('RN-DEL-24', 'El local no tiene almacén para recibir devoluciones (Almacenes).');
            }
            $motivos = implode(', ', array_unique(array_map(fn ($l) => self::MOTIVOS[$l['reason']] ?? $l['reason'], $lineas)));
            $doc = $x->document_id ?: self::comprobante($o->id);
            $nc = null;
            if ($doc) {
                // Cada línea devuelta contra la línea del comprobante con la misma variante (lo que quede por acreditar).
                $origen = DB::table('sales_document_lines')->where('sales_document_id', $doc)->whereNotNull('variant_id')->orderBy('line_no')->get();
                $ya = Notas::acreditadoPorLinea(DB::table('sales_documents')->where('id', $doc)->first());
                $porLinea = [];
                foreach ($lineas as $l) {
                    $falta = (float) $l['qty'];
                    foreach ($origen->where('variant_id', $l['variant_id']) as $dl) {
                        $queda = round((float) $dl->qty - (float) ($ya[$dl->id] ?? 0) - (float) ($porLinea[$dl->id] ?? 0), 3);
                        $q = min($falta, max(0, $queda));
                        if ($q > 0.0005) {
                            $porLinea[$dl->id] = round(($porLinea[$dl->id] ?? 0) + $q, 3);
                            $falta = round($falta - $q, 3);
                        }
                        if ($falta <= 0.0005) {
                            break;
                        }
                    }
                }
                if (! $porLinea) {
                    RuleError::fail('RN-DEL-24', 'Lo devuelto ya está acreditado en el comprobante: revisa las notas de crédito en Facturación.');
                }
                $nc = Notas::emitir('CREDIT_NOTE', $doc, [
                    'reason_code' => '07', 'reason' => mb_substr("Devolución por ítem en la entrega ({$x->number}): {$motivos}", 0, 250),
                    'lines' => array_map(fn ($k, $q) => ['line_id' => $k, 'qty' => $q], array_keys($porLinea), $porLinea), 'restock' => true, 'warehouse_id' => $almacen,
                ], $u);
            } elseif (DB::table('stock_movements')->where('source_type', 'SALES_ORDER')->where('source_id', $o->id)->where('movement_type', 'SALE')->exists()) {
                $salidas = DB::table('stock_movements')->where('source_type', 'SALES_ORDER')->where('source_id', $o->id)->where('movement_type', 'SALE')->get();
                $pedido = [];
                foreach ($lineas as $l) {
                    $m = $salidas->firstWhere('variant_id', $l['variant_id']);
                    if ($m) {
                        $unidades = $l['uom'] === 'kg' && $m->weight_kg ? max(1, round(abs((float) $m->qty) * (float) $l['qty'] / abs((float) $m->weight_kg))) : (float) $l['qty'];
                        $pedido[] = ['movement_id' => $m->id, 'qty' => min(abs((float) $m->qty), $unidades), 'weight_kg' => $l['uom'] === 'kg' ? (float) $l['qty'] : null];
                    }
                }
                if ($pedido) {
                    InventarioService::devolver('SALES_ORDER', $o->id, mb_substr("Rechazo en la entrega {$o->number} ({$x->number}): {$motivos}", 0, 255), $u, $almacen, $pedido);
                }
            }
            DB::table('delivery_returns')->where('id', $x->id)->update([
                'status' => 'RECEIVED', 'received_at' => now(), 'received_by' => $u->id, 'warehouse_id' => $almacen, 'document_id' => $doc,
                'credit_note_id' => $nc?->id, 'receive_note' => $nota ? mb_substr(trim($nota), 0, 255) : null, 'updated_at' => now(),
            ]);
            Events::emit('delivery.return_received', 'delivery_returns', $x->id, ['number' => $x->number, 'credit_note' => $nc?->full_number, 'by' => $u->id]);

            return ['ok' => true, 'credit_note' => $nc?->full_number, 'almacen' => DB::table('warehouses')->where('id', $almacen)->value('name')];
        });
    }

    /** Comprobante vigente del pedido (boleta o factura emitida). */
    private static function comprobante(string $orderId): ?string
    {
        return DB::table('sales_documents')->where('order_id', $orderId)->whereIn('doc_type', ['INVOICE', 'RECEIPT'])->where('status', 'ISSUED')
            ->whereRaw("coalesce(sunat_status, '') <> 'REJECTED'")->orderByDesc('created_at')->value('id');
    }

    /** Almacén de devoluciones del local; sin él, su cámara de frío o el principal. */
    private static function almacenDevoluciones(?string $local): ?string
    {
        foreach (['RETURNS', 'COLD_ROOM', 'MAIN'] as $tipo) {
            $id = DB::table('warehouses')->where('establishment_id', $local)->where('wh_type', $tipo)->where('status', 'ACTIVE')->orderBy('pick_priority')->value('id');
            if ($id) {
                return $id;
            }
        }

        return DB::table('warehouses')->where('establishment_id', $local)->where('status', 'ACTIVE')->value('id');
    }
}
