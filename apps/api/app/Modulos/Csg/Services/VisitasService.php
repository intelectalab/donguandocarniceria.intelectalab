<?php

namespace App\Modulos\Csg\Services;

use App\Models\User;
use App\Modulos\Alm\Services\InventarioService;
use App\Modulos\Canales\Soporte as S;
use App\Support\Access;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * CSG-08 a CSG-12: plan de visitas (RN-CSG-17), llegada con GPS (RN-CSG-11), conteo y vendido (RN-CSG-12),
 * retiros por vencer (RN-CSG-13), fotos (RN-CSG-14), reposición sugerida (RN-CSG-15) y cierre (RN-CSG-16).
 * El borrador del conteo vive en consignment_visits.draft: la app lo guarda mientras cuenta.
 */
final class VisitasService
{
    public static function visita(string $id, ?User $quien = null): object
    {
        $v = DB::table('consignment_visits')->where('id', $id)->first() ?? abort(404);
        if ($quien && Base::soloSuyos($quien)) {
            $p = Base::punto($v->point_id);
            $v->visitor_user_id === $quien->id || $p->visitor_user_id === $quien->id || abort(404);
        }

        return $v;
    }

    private static function borrador(object $v): array
    {
        $d = is_array($v->draft) ? $v->draft : ($v->draft ? json_decode($v->draft, true) : []);

        return ($d ?: []) + ['counts' => [], 'sugg' => [], 'reported_sale_date' => null];
    }

    /** Última visita cerrada del punto antes de una fecha (o la última, si no se da). */
    public static function ultimaCerrada(string $pointId, ?string $antes = null, ?string $excepto = null): ?object
    {
        return DB::table('consignment_visits')->where('point_id', $pointId)->where('status', 'DONE')
            ->when($antes, fn ($q) => $q->where('planned_date', '<=', $antes))->when($excepto, fn ($q) => $q->where('id', '<>', $excepto))
            ->orderByDesc('planned_date')->orderByDesc('finished_at')->first();
    }

    /* ------------------------------------------------------------ plan (CSG-08) */

    /** Genera la agenda desde la frecuencia de cada punto activo, sin duplicar (±1 día). */
    public static function planificar(?string $desde = null, int $dias = 7): array
    {
        $desde = S::fecha($desde);
        $hasta = S::masDias($desde, $dias - 1);
        $creadas = 0;
        foreach (DB::table('consignment_points')->where('status', 'ACTIVE')->get() as $p) {
            $ultima = self::ultimaCerrada($p->id);
            $sig = $ultima ? S::masDias($ultima->planned_date, $p->visit_frequency_days) : ($p->opened_on ?? $desde);
            while ($sig <= $hasta) {
                if ($sig >= $desde) {
                    $existe = DB::table('consignment_visits')->where('point_id', $p->id)->whereIn('status', ['PLANNED', 'IN_PROGRESS', 'DONE'])
                        ->whereBetween('planned_date', [S::masDias($sig, -1), S::masDias($sig, 1)])->exists();
                    if (! $existe) {
                        DB::table('consignment_visits')->insert(['point_id' => $p->id, 'visitor_user_id' => $p->visitor_user_id, 'planned_date' => $sig, 'status' => 'PLANNED', 'notes' => 'Generada por frecuencia']);
                        $creadas++;
                    }
                }
                $sig = S::masDias($sig, $p->visit_frequency_days);
            }
        }

        return ['created' => $creadas, 'from' => $desde, 'to' => $hasta];
    }

    public static function reprogramar(string $id, string $fecha, ?string $motivo, User $quien): object
    {
        return S::base(function () use ($id, $fecha, $motivo, $quien) {
            $v = self::visita($id, $quien);
            $v->status === 'PLANNED' || RuleError::fail('RN-CSG-17', 'Solo se reprograman visitas planificadas.');
            $motivo = S::motivo($motivo, 'RN-CSG-17', 'Reprogramar exige motivo.');
            $fecha = S::fecha($fecha);
            $p = Base::punto($v->point_id);
            $ultima = self::ultimaCerrada($p->id);
            $max = (int) S::num('csg_max_visit_interval_days', 7);
            if ($ultima && S::dias($ultima->planned_date, $fecha) > $max) {
                RuleError::fail('RN-CSG-17', "Con la nueva fecha pasarían más de {$max} días desde la última visita: no quedaría margen para facturar dentro del plazo.");
            }
            DB::table('consignment_visits')->where('id', $id)->update([
                'planned_date' => $fecha, 'rescheduled_from' => $v->rescheduled_from ?? $v->planned_date, 'reschedule_reason' => $motivo,
                'notes' => 'Reprogramada del '.S::dmy($v->planned_date).': '.$motivo, 'updated_at' => now(),
            ]);

            return self::visita($id);
        });
    }

    public static function noCumplida(string $id, ?string $motivo, User $quien): object
    {
        $v = self::visita($id, $quien);
        in_array($v->status, ['PLANNED', 'IN_PROGRESS'], true) || RuleError::fail('RN-CSG-17', 'La visita ya está cerrada.');
        DB::table('consignment_visits')->where('id', $id)->update(['status' => 'MISSED', 'miss_reason' => S::motivo($motivo, 'RN-CSG-17', 'Indica el motivo de la visita no cumplida.'), 'updated_at' => now()]);

        return self::visita($id);
    }

    /** Visita urgente cuando se retira del mercado un lote que está en un punto (lot.recalled). */
    public static function urgentePorRetiro(string $lotId): int
    {
        $n = 0;
        $codigo = DB::table('lots')->where('id', $lotId)->value('code');
        foreach (DB::table('consignment_points as p')->join('stock_balances as b', 'b.warehouse_id', '=', 'p.warehouse_id')
            ->where('b.lot_id', $lotId)->where('b.qty', '>', 0.0005)->where('p.status', '<>', 'CLOSED')->get(['p.*', 'b.qty']) as $p) {
            $hoy = S::fecha();
            $hay = DB::table('consignment_visits')->where('point_id', $p->id)->where('planned_date', $hoy)->whereIn('status', ['PLANNED', 'IN_PROGRESS'])->first();
            if ($hay) {
                DB::table('consignment_visits')->where('id', $hay->id)->update(['urgent' => true, 'notes' => "Retirar el lote {$codigo}"]);
            } else {
                DB::table('consignment_visits')->insert(['point_id' => $p->id, 'visitor_user_id' => $p->visitor_user_id, 'planned_date' => $hoy, 'status' => 'PLANNED', 'urgent' => true, 'notes' => "Visita urgente: retirar el lote {$codigo}"]);
            }
            $nombre = DB::table('customers')->where('id', $p->customer_id)->value('full_name');
            if ($p->visitor_user_id) {
                S::avisar('CSG', ['user_id' => $p->visitor_user_id], 'Retiro de lote en consignación', "{$nombre} tiene ".S::t($p->qty, 0)." u del lote {$codigo}: visita urgente hoy.", 'CSG-17', $p->id, 'danger', "recall:{$lotId}:{$p->id}");
            }
            S::avisar('CSG', ['role' => 'ADMINISTRACION'], 'Lote retirado en un punto de consignación', "{$nombre}: ".S::t($p->qty, 0)." u del lote {$codigo}.", 'CSG-17', $p->id, 'danger', "recall:{$lotId}:{$p->id}");
            $n++;
        }

        return $n;
    }

    /* ------------------------------------------------------------ app del visitador (CSG-09 a CSG-12) */

    /** RN-CSG-11: llegada con GPS; fuera del radio exige motivo. */
    public static function llegar(string $id, array $d, User $quien): object
    {
        return DB::transaction(function () use ($id, $d, $quien) {
            $v = self::visita($id, $quien);
            if ($v->status === 'IN_PROGRESS') {
                return self::app($id, $quien);
            }
            $v->status === 'PLANNED' || RuleError::fail('RN-CSG-11', 'La visita no está planificada.');
            $p = Base::punto($v->point_id);
            $lat = isset($d['lat']) ? (float) $d['lat'] : null;
            $lng = isset($d['lng']) ? (float) $d['lng'] : null;
            ($lat !== null && $lng !== null) || RuleError::fail('RN-CSG-11', 'La llegada se marca con la ubicación del celular.');
            $dist = $p->lat !== null ? S::r(self::metros($lat, $lng, (float) $p->lat, (float) $p->lng), 1) : null;
            $radio = (int) S::num('csg_visit_checkin_radius_m', 150);
            $motivo = trim((string) ($d['reason'] ?? ''));
            if ($dist !== null && $dist > $radio && $motivo === '') {
                RuleError::fail('RN-CSG-11', 'Estás a '.S::t($dist, 0)." m del pin del punto (radio {$radio} m): indica el motivo para registrar la llegada.");
            }
            DB::table('consignment_visits')->where('id', $id)->update([
                'status' => 'IN_PROGRESS', 'started_at' => now(), 'checkin_lat' => $lat, 'checkin_lng' => $lng, 'checkin_distance_m' => $dist,
                'checkin_reason' => $dist !== null && $dist > $radio ? mb_substr($motivo, 0, 255) : null, 'visitor_user_id' => $quien->id,
                'offline_uuid' => $v->offline_uuid ?? ($d['offline_uuid'] ?? null), 'draft' => $v->draft ?? json_encode(['counts' => (object) [], 'sugg' => (object) []]), 'updated_at' => now(),
            ]);

            return self::app($id, $quien);
        });
    }

    public static function metros(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $r = 6371000;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return 2 * $r * asin(min(1, sqrt($a)));
    }

    /** Líneas de conteo: stock teórico por producto y lote = anterior (último conteo) + entregado desde entonces. */
    public static function lineas(object $v): array
    {
        $p = Base::punto($v->point_id);
        $previa = self::ultimaCerrada($p->id, $v->status === 'DONE' ? $v->planned_date : null, $v->id);
        $ultimo = [];
        if ($previa) {
            foreach (DB::table('consignment_visit_counts')->where('visit_id', $previa->id)->get() as $c) {
                $ultimo[$c->variant_id.'|'.($c->lot_id ?? '')] = (float) $c->counted_qty;
            }
        }

        return array_map(function ($s) use ($ultimo) {
            $anterior = $ultimo[$s->key] ?? 0.0;
            $entregado = max(0, S::r($s->qty - $anterior, 3));
            $s->opening = S::r($s->qty - $entregado, 3);
            $s->delivered = $entregado;
            $s->theo = $s->qty;

            return $s;
        }, Base::stock($p, $v->planned_date));
    }

    /** RN-CSG-13: lotes que vencen dentro de N días (los del contrato o el parámetro) o retirados del mercado. */
    public static function propuestas(object $v): array
    {
        $p = Base::punto($v->point_id);
        $c = Base::contratoVigente($p->id, $v->planned_date);
        $n = (int) ($c->withdraw_days_before_expiry ?? S::num('csg_withdraw_days_before_expiry', 3));
        $out = [];
        foreach (Base::stock($p, $v->planned_date) as $s) {
            $dias = $s->expiry_date ? S::dias($v->planned_date, $s->expiry_date) : null;
            if ($s->recalled || ($dias !== null && $dias <= $n)) {
                $s->propose = $s->qty;
                $s->reason = $s->recalled ? 'Lote retirado del mercado' : 'Vence el '.S::dmy($s->expiry_date)." ({$dias} días)";
                $out[] = $s;
            }
        }

        return $out;
    }

    /** RN-CSG-15: reposición sugerida por producto del contrato, con el conteo del borrador. */
    public static function sugerencias(object $v): array
    {
        $p = Base::punto($v->point_id);
        $c = Base::contratoVigente($p->id, $v->planned_date);
        if (! $c) {
            return [];
        }
        $dr = self::borrador($v);
        $lineas = self::lineas($v);
        $ventana = (int) S::num('csg_rotation_window_days', 28);
        $seguridad = (int) S::num('csg_safety_days', 2);
        $proxima = DB::table('consignment_visits')->where('point_id', $p->id)->where('status', 'PLANNED')->where('planned_date', '>', $v->planned_date)->orderBy('planned_date')->value('planned_date');
        $aProxima = $proxima ? S::dias($v->planned_date, $proxima) : (int) $p->visit_frequency_days;
        $desde = S::masDias($v->planned_date, -$ventana);
        $out = [];
        foreach (DB::table('consignment_contract_products as cp')->join('product_variants as pv', 'pv.id', '=', 'cp.variant_id')->where('cp.contract_id', $c->id)->where('cp.active', true)->orderBy('pv.name')->get(['cp.*', 'pv.name as variant_name']) as $cp) {
            $contado = 0.0;
            $vendeAhora = 0.0;
            foreach ($lineas as $l) {
                if ($l->variant_id !== $cp->variant_id) {
                    continue;
                }
                $x = $dr['counts'][$l->key] ?? [];
                $cc = isset($x['counted']) && $x['counted'] !== '' && $x['counted'] !== null ? (float) $x['counted'] : $l->theo;
                $contado += $cc;
                try {
                    $vendeAhora += Base::calcularConteo($l->opening, $l->delivered, $cc, (float) ($x['returned'] ?? 0), (float) ($x['expired'] ?? 0))['sold'];
                } catch (\Throwable) {
                }
            }
            $vendido = -(float) DB::table('consignment_register')->where('point_id', $p->id)->where('variant_id', $cp->variant_id)->where('entry_type', 'SALE')
                ->where('entry_date', '>', $desde)->where('entry_date', '<=', $v->planned_date)->sum('qty');
            $vendido = S::r($vendido + ($v->status === 'DONE' ? 0 : $vendeAhora), 3);
            $r = Base::reposicion($vendido, $ventana, $aProxima, $seguridad, $contado, (float) $cp->max_qty);
            $edit = $dr['sugg'][$cp->variant_id] ?? null;
            $out[] = (object) [
                'variant_id' => $cp->variant_id, 'variant_name' => $cp->variant_name, 'counted' => S::r($contado, 3), 'sold_window' => $vendido, 'daily' => $r['daily'],
                'days_to_next' => $aProxima, 'max_qty' => (float) $cp->max_qty, 'suggested' => $r['qty'], 'qty' => $edit ? (float) $edit['qty'] : $r['qty'],
                'reason' => $edit['reason'] ?? '', 'unit_price' => (float) $cp->consignor_price,
            ];
        }

        return $out;
    }

    /** Lo que ve la app: punto, líneas de conteo con el borrador, propuestas, sugerencias, fotos y equipos. */
    public static function app(string $id, User $quien): object
    {
        $v = self::visita($id, $quien);
        $p = Base::punto($v->point_id);
        $dr = self::borrador($v);
        $v->point = $p;
        $v->draft = $dr;
        $v->lines = array_map(function ($l) use ($dr) {
            $l->entry = $dr['counts'][$l->key] ?? null;

            return $l;
        }, $v->status === 'DONE' ? [] : self::lineas($v));
        $v->counts = DB::table('consignment_visit_counts as c')->join('product_variants as pv', 'pv.id', '=', 'c.variant_id')->leftJoin('lots as l', 'l.id', '=', 'c.lot_id')
            ->where('c.visit_id', $id)->orderBy('pv.name')->get(['c.*', 'pv.name as variant_name', 'l.code as lot_code', 'l.expiry_date'])->all();
        $v->proposals = $v->status === 'DONE' ? [] : self::propuestas($v);
        $v->suggestions = self::sugerencias($v);
        $v->photos = DB::table('consignment_visit_photos')->where('visit_id', $id)->orderBy('taken_at')->get()->all();
        $v->equipment = DB::table('consignment_equipment_loans')->where('point_id', $p->id)->where('status', 'LOANED')->orderBy('asset_code')->get()->all();
        $v->min_photos = (int) S::num('csg_min_exhibition_photos', 1);
        $v->radius_m = (int) S::num('csg_visit_checkin_radius_m', 150);
        $v->deliveries = DB::table('consignment_deliveries')->where('visit_id', $id)->orderBy('number')->get(['id', 'number', 'status', 'gre_series', 'gre_number'])->all();
        $v->visitor_name = S::nombre($v->visitor_user_id);
        // «Por liquidar»: venta de visitas ya cerradas que aún no entra en una liquidación (la de esta visita la suma la app al contar).
        $v->unsettled_amount = S::r(array_sum(array_map(fn ($c) => (float) $c->sold_qty * (float) $c->unit_price,
            array_filter(LiquidacionesService::porLiquidar($p->id), fn ($c) => $c->visit_id !== $v->id))));
        $v->settle = LiquidacionesService::toca($p->id, $v->planned_date);
        $v->settlement = DB::table('consignment_settlements as s')->join('consignment_settlement_lines as l', 'l.settlement_id', '=', 's.id')
            ->join('consignment_visit_counts as c', 'c.id', '=', 'l.visit_count_id')->where('c.visit_id', $id)->where('s.status', '<>', 'VOIDED')
            ->first(['s.id', 's.number', 's.status', 's.gross_amount', 's.commission_amount', 's.net_amount', 's.due_date']);

        return $v;
    }

    /** Guarda el conteo en curso (la app lo manda mientras cuenta, también sin conexión). */
    public static function guardarBorrador(string $id, array $cambios, User $quien): object
    {
        $v = self::visita($id, $quien);
        $v->status === 'IN_PROGRESS' || RuleError::fail('RN-CSG-11', 'Registra la llegada antes de contar.');
        $dr = self::borrador($v);
        foreach ($cambios['counts'] ?? [] as $k => $val) {
            $dr['counts'][$k] = array_merge($dr['counts'][$k] ?? [], array_intersect_key((array) $val, array_flip(['counted', 'returned', 'expired', 'surplus_reason', 'return_reason', 'expire_reason'])));
        }
        foreach ($cambios['sugg'] ?? [] as $k => $val) {
            $dr['sugg'][$k] = ['qty' => (float) ($val['qty'] ?? 0), 'reason' => mb_substr(trim((string) ($val['reason'] ?? '')), 0, 255)];
        }
        if (array_key_exists('reported_sale_date', $cambios)) {
            $dr['reported_sale_date'] = $cambios['reported_sale_date'] ?: null;
        }
        DB::table('consignment_visits')->where('id', $id)->update(['draft' => json_encode($dr, JSON_UNESCAPED_UNICODE), 'updated_at' => now()]);

        return self::app($id, $quien);
    }

    /** RN-CSG-14: foto de exhibición o del equipo prestado con su temperatura. */
    public static function foto(string $id, array $d, User $quien): object
    {
        return S::base(function () use ($id, $d, $quien) {
            $v = self::visita($id, $quien);
            $v->status === 'IN_PROGRESS' || RuleError::fail('RN-CSG-14', 'Registra la llegada antes de tomar fotos.');
            $tipo = $d['kind'] ?? 'EXHIBITION';
            if ($tipo === 'EQUIPMENT') {
                isset($d['temp_c']) && is_numeric($d['temp_c']) || RuleError::fail('RN-CSG-14', 'La foto del equipo lleva la lectura del termómetro (°C).');
                DB::table('consignment_equipment_loans')->where('id', $d['equipment_loan_id'] ?? null)->where('point_id', $v->point_id)->where('status', 'LOANED')->exists()
                    || RuleError::fail('RN-CSG-14', 'Elige el equipo prestado del punto.');
            }
            $n = DB::table('consignment_visit_photos')->where('visit_id', $id)->count() + 1;
            DB::table('consignment_visit_photos')->insert([
                'visit_id' => $id, 'kind' => $tipo, 'equipment_loan_id' => $tipo === 'EQUIPMENT' ? $d['equipment_loan_id'] : null,
                'photo_url' => $d['photo_url'] ?? "fotos/visitas/{$id}/".strtolower($tipo)."-{$n}.jpg",
                'temp_c' => $tipo === 'EQUIPMENT' ? (float) $d['temp_c'] : null, 'taken_at' => now(), 'lat' => $v->checkin_lat, 'lng' => $v->checkin_lng,
            ]);

            return self::app($id, $quien);
        });
    }

    /**
     * Cierra la visita: líneas de conteo con el vendido, sobrante, devuelto y retirado; movimientos de stock
     * por ALM y asientos del registro, en una transacción. Reenviar el cierre (app sin conexión) no duplica.
     */
    public static function cerrar(string $id, array $opc, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($id, $opc, $quien) {
            DB::table('consignment_visits')->where('id', $id)->lockForUpdate()->first();
            $v = self::visita($id, $quien);
            if ($v->status === 'DONE') {
                return self::app($id, $quien);
            }
            $v->status === 'IN_PROGRESS' || RuleError::fail('RN-CSG-11', 'Marca la llegada con GPS antes de cerrar la visita.');
            $p = Base::punto($v->point_id);
            $c = Base::contratoDeFecha($p->id, $v->planned_date);
            $fotos = DB::table('consignment_visit_photos')->where('visit_id', $id)->get();
            $min = (int) S::num('csg_min_exhibition_photos', 1);
            $fotos->where('kind', 'EXHIBITION')->count() >= $min || RuleError::fail('RN-CSG-14', "Faltan fotos de exhibición: mínimo {$min}.");
            foreach (DB::table('consignment_equipment_loans')->where('point_id', $p->id)->where('status', 'LOANED')->get() as $e) {
                $fotos->where('kind', 'EQUIPMENT')->where('equipment_loan_id', $e->id)->isNotEmpty()
                    || RuleError::fail('RN-CSG-14', "Falta la foto del equipo {$e->asset_code} con su temperatura.");
            }
            $dr = self::borrador($v);
            $lineas = self::lineas($v);
            $previa = self::ultimaCerrada($p->id, $v->planned_date, $v->id);
            $primera = DB::table('consignment_register')->where('point_id', $p->id)->where('entry_type', 'DELIVERY')->min('entry_date');
            $venta = Base::fechaDeVenta($previa->planned_date ?? $primera, $v->planned_date, $opc['reported_sale_date'] ?? $dr['reported_sale_date'] ?? null);
            $calc = [];
            foreach ($lineas as $l) {
                $x = $dr['counts'][$l->key] ?? [];
                $nombre = $l->variant_name.($l->lot_code ? ' · lote '.$l->lot_code : '');
                if (! isset($x['counted']) || $x['counted'] === '' || $x['counted'] === null) {
                    RuleError::fail('RN-CSG-12', "Falta contar {$nombre}.");
                }
                $r = Base::calcularConteo($l->opening, $l->delivered, $x['counted'], (float) ($x['returned'] ?? 0), (float) ($x['expired'] ?? 0));
                if ($r['surplus'] > 0 && trim((string) ($x['surplus_reason'] ?? '')) === '') {
                    RuleError::fail('RN-CSG-12', 'Se contaron '.S::t($x['counted'], 0)." de {$nombre} y el teórico era ".S::t($r['theo'], 0).': registra el motivo del sobrante ('.S::t($r['surplus'], 0).').');
                }
                if ((float) ($x['returned'] ?? 0) > 0 && trim((string) ($x['return_reason'] ?? '')) === '') {
                    RuleError::fail('RN-CSG-13', "Indica el motivo de la devolución de {$nombre}.");
                }
                $calc[] = [$l, $x, $r];
            }
            $sug = [];
            foreach (self::sugerencias($v) as $s) {
                $sug[$s->variant_id] = $s;
            }
            $devoluciones = InventarioService::almacenDevoluciones($p->warehouse_id);
            $cuando = $v->planned_date < S::fecha() ? $v->planned_date.' 11:00' : S::ahora()->toIso8601String();
            $vistos = [];
            foreach ($calc as [$l, $x, $r]) {
                $precio = $c ? (float) (Base::productoDelContrato($c->id, $l->variant_id)->consignor_price ?? $l->price) : $l->price;
                $sg = ! isset($vistos[$l->variant_id]) ? ($sug[$l->variant_id] ?? null) : null;
                $vistos[$l->variant_id] = true;
                $devuelto = (float) ($x['returned'] ?? 0);
                $vencido = (float) ($x['expired'] ?? 0);
                $fila = DB::table('consignment_visit_counts')->insertGetId([
                    'visit_id' => $id, 'point_id' => $p->id, 'variant_id' => $l->variant_id, 'lot_id' => $l->lot_id, 'opening_qty' => $l->opening,
                    'delivered_qty' => $l->delivered, 'counted_qty' => (float) $x['counted'], 'returned_qty' => $devuelto, 'expired_qty' => $vencido,
                    'surplus_qty' => $r['surplus'], 'surplus_reason' => $x['surplus_reason'] ?? null, 'return_reason' => $x['return_reason'] ?? null,
                    'sold_qty' => $r['sold'], 'sale_date' => $venta, 'unit_price' => $precio,
                    'suggested_qty' => $sg?->suggested, 'restock_qty' => $sg?->qty, 'suggested_override_reason' => $sg && $sg->reason !== '' ? $sg->reason : null,
                ], 'id');
                $mov = fn (string $tipo, string $wh, float $q, string $motivo, array $extra = []) => $q > 0.0005 ? InventarioService::mover($extra + [
                    'type' => $tipo, 'warehouse_id' => $wh, 'variant_id' => $l->variant_id, 'lot_id' => $l->lot_id, 'qty' => $q,
                    'source_type' => 'CONSIGNMENT_VISIT', 'source_id' => $id, 'moved_at' => $cuando, 'reason' => $motivo, 'allow_unreleased' => true,
                ], $quien) : null;
                $asiento = fn (string $tipo, string $fecha, float $q, ?string $motivo) => EntregasService::asiento([
                    'point_id' => $p->id, 'entry_type' => $tipo, 'entry_date' => $fecha, 'variant_id' => $l->variant_id, 'lot_id' => $l->lot_id,
                    'qty' => $q, 'unit_price' => $precio, 'amount' => S::r(abs($q) * $precio), 'source_type' => 'CONSIGNMENT_VISIT_COUNT', 'source_id' => $fila, 'reason' => $motivo,
                ], $quien);
                if ($r['surplus'] > 0) {
                    $mov('ADJUSTMENT', $p->warehouse_id, $r['surplus'], 'Sobrante en conteo: '.$x['surplus_reason']);
                    $asiento('SURPLUS', $v->planned_date, $r['surplus'], $x['surplus_reason']);
                }
                if ($r['sold'] > 0) {
                    $mov('SALE', $p->warehouse_id, $r['sold'], 'Vendido por el punto (conteo)');
                    $asiento('SALE', $venta, -$r['sold'], null);
                }
                foreach ([[$devuelto, 'RETURN', $x['return_reason'] ?? 'Devuelto en buen estado'], [$vencido, 'WITHDRAWAL', $x['expire_reason'] ?? 'Retiro por vencer']] as [$q, $tipo, $motivo]) {
                    if ($q <= 0) {
                        continue;
                    }
                    $out = $mov('TRANSFER_OUT', $p->warehouse_id, $q, $motivo);
                    $mov('CONSIGNMENT_RETURN', $devoluciones, $q, ($tipo === 'RETURN' ? 'Devolución' : 'Retiro').' de '.$p->point_name.': '.$motivo, ['unit_cost' => $out['unit_cost'] ?? null]);
                    $asiento($tipo, $v->planned_date, -$q, $motivo);
                }
            }
            foreach ($fotos->where('kind', 'EQUIPMENT') as $f) {
                DB::table('consignment_equipment_loans')->where('id', $f->equipment_loan_id)->update(['last_check_on' => $v->planned_date, 'last_temp_c' => $f->temp_c, 'updated_at' => now()]);
            }
            DB::table('consignment_visits')->where('id', $id)->update(['status' => 'DONE', 'finished_at' => now(), 'visit_cost' => Base::costoVisita($p), 'sale_date' => $venta, 'updated_at' => now()]);
            Events::emit('consignment.visit_closed', 'consignment_visits', $id, ['point_id' => $p->id, 'sold' => S::t(array_sum(array_map(fn ($x) => $x[2]['sold'], $calc)), 3)]);
            // «Cerrar visita y liquidar»: si ya toca según el contrato, arma la liquidación en borrador con lo vendido
            // y lo pendiente de visitas anteriores. Gerencia la aprueba y factura como siempre.
            if (LiquidacionesService::toca($p->id, $v->planned_date)['due'] && LiquidacionesService::porLiquidar($p->id)) {
                LiquidacionesService::crear($p->id, $quien);
            }

            return self::app($id, $quien);
        }));
    }

    /** CSG-12: entrega del mismo día con la reposición sugerida (o editada con motivo), si el vehículo trae stock. */
    public static function reponer(string $id, array $d, User $quien): object
    {
        $v = self::app($id, $quien);
        $v->status === 'DONE' || RuleError::fail('RN-CSG-15', 'Cierra el conteo antes de reponer.');
        $lineas = [];
        foreach ($v->suggestions as $s) {
            $q = (float) ($d['qty'][$s->variant_id] ?? $s->qty);
            if (abs($q - $s->suggested) > 0.0005 && trim((string) ($d['reason'][$s->variant_id] ?? $s->reason)) === '') {
                RuleError::fail('RN-CSG-15', "Cambiar la cantidad sugerida de {$s->variant_name} exige motivo.");
            }
            if ($q > 0) {
                $lineas[] = ['variant_id' => $s->variant_id, 'qty' => $q] + (! empty($d['warehouse_id']) ? ['warehouse_id' => $d['warehouse_id']] : []);
            }
        }
        $lineas || RuleError::fail('RN-CSG-15', 'No hay nada que reponer.');

        return EntregasService::crear(['point_id' => $v->point_id, 'delivery_date' => $v->planned_date, 'lines' => $lineas, 'visit_id' => $id,
            'override_max_reason' => $d['override_max_reason'] ?? null], $quien);
    }

    public static function visibleParaTodos(User $u): bool
    {
        return Access::can($u, 'csg.visit.view_all');
    }
}
