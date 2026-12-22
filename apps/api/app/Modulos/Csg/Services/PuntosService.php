<?php

namespace App\Modulos\Csg\Services;

use App\Models\User;
use App\Modulos\Canales\Soporte as S;
use App\Support\Access;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * CSG-02 a CSG-05 y CSG-15: puntos, contratos, productos permitidos, escalas, metas, equipos en comodato
 * y feriados del calendario de días hábiles.
 */
final class PuntosService
{
    /* ------------------------------------------------------------ puntos (RN-CSG-01, 02, 17, 23) */

    public static function guardarPunto(array $d, ?string $id, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($d, $id, $quien) {
            $frec = (int) ($d['visit_frequency_days'] ?? 7);
            $max = (int) S::num('csg_max_visit_interval_days', 7);
            if ($frec < 1 || $frec > $max) {
                RuleError::fail('RN-CSG-17', "La frecuencia de visita no puede superar {$max} días: no quedaría margen para facturar dentro del plazo.");
            }
            if (! empty($d['visitor_user_id'])) {
                $esVisitador = DB::table('user_roles as ur')->join('roles as r', 'r.id', '=', 'ur.role_id')
                    ->where('ur.user_id', $d['visitor_user_id'])->whereIn('r.code', ['VISITADOR_CONSIGNACION', 'SUPERVISORA_VENTAS', 'ADMINISTRACION'])->exists();
                $esVisitador || RuleError::fail('RN-CSG-24', 'El visitador asignado debe tener el rol de visitador de consignación.');
            }
            $comun = [
                'supply_establishment_id' => $d['supply_establishment_id'], 'zone_id' => $d['zone_id'] ?? null, 'visitor_user_id' => $d['visitor_user_id'] ?? null,
                'visit_frequency_days' => $frec, 'visit_weekdays' => json_encode(array_values(array_map('intval', $d['visit_weekdays'] ?? []))),
                'visit_cost' => isset($d['visit_cost']) && $d['visit_cost'] !== '' ? $d['visit_cost'] : null,
                'lat' => $d['lat'] ?? null, 'lng' => $d['lng'] ?? null, 'updated_at' => now(),
            ];
            if ($id) {
                Base::punto($id);
                DB::table('consignment_points')->where('id', $id)->update(array_filter($comun, fn ($v, $k) => $v !== null || in_array($k, ['visitor_user_id', 'visit_cost'], true), ARRAY_FILTER_USE_BOTH));

                return Base::punto($id);
            }

            $c = DB::table('customers')->where('id', $d['customer_id'] ?? null)->first() ?? RuleError::fail('RN-CSG-01', 'Elige el cliente del punto.');
            $nombre = $c->trade_name ?: $c->full_name;
            if ($c->doc_type !== 'RUC' || ! preg_match('/^(10|15|17|20)\d{9}$/', (string) $c->doc_number)) {
                RuleError::fail('RN-CSG-01', "{$nombre} no tiene RUC válido: un punto de consignación recibe factura por lo vendido.");
            }
            if ($c->customer_type !== 'CONSIGNMENT_POINT') {
                RuleError::fail('RN-CSG-01', "{$nombre} no es de tipo punto de consignación: cambia su tipo en la ficha del cliente antes de crear el punto.");
            }
            DB::table('consignment_points')->where('customer_id', $c->id)->exists() && RuleError::fail('RN-CSG-02', "{$nombre} ya es un punto de consignación.");

            // RN-CSG-02: el almacén CONSIGNMENT propio del punto, ligado al mismo cliente.
            $codigo = 'CSG-'.substr(preg_replace('/\D/', '', $c->doc_number), -6);
            $wh = DB::table('warehouses')->insertGetId([
                'establishment_id' => $d['supply_establishment_id'], 'code' => $codigo, 'name' => mb_substr('Consignación · '.$nombre, 0, 255),
                'wh_type' => 'CONSIGNMENT', 'customer_id' => $c->id, 'status' => 'ACTIVE', 'allows_sale' => false, 'pick_priority' => 999,
            ], 'id');
            $dir = DB::table('customer_addresses')->where('customer_id', $c->id)->orderByDesc('is_default')->first();
            $id = DB::table('consignment_points')->insertGetId($comun + [
                'customer_id' => $c->id, 'warehouse_id' => $wh, 'address_id' => $dir->id ?? null, 'status' => 'PROSPECT',
                'zone_id' => $comun['zone_id'] ?? $dir->zone_id ?? null, 'lat' => $comun['lat'] ?? $dir->lat ?? null, 'lng' => $comun['lng'] ?? $dir->lng ?? null,
            ], 'id');

            return Base::punto($id);
        }));
    }

    public static function cambiarEstado(string $id, string $estado, ?string $motivo, User $quien): object
    {
        return DB::transaction(function () use ($id, $estado, $motivo, $quien) {
            $p = Base::punto($id);
            $hoy = S::fecha();
            if ($estado === 'CLOSED') {
                $prestados = DB::table('consignment_equipment_loans')->where('point_id', $id)->where('status', 'LOANED')->pluck('asset_code')->all();
                if ($prestados) {
                    RuleError::fail('RN-CSG-23', 'El punto tiene '.count($prestados).' equipo(s) prestado(s) sin devolver ('.implode(', ', $prestados).'): registra la devolución o la baja con motivo antes de cerrarlo.');
                }
                $lotes = DB::table('stock_balances')->where('warehouse_id', $p->warehouse_id)->where('qty', '>', 0.0005)->count();
                $lotes && RuleError::fail('RN-CSG-23', "El punto aún tiene {$lotes} lote(s) en stock: retíralos en una visita antes de cerrarlo.");
                $motivo = S::motivo($motivo, 'RN-CSG-23', 'Cerrar un punto exige motivo.');
            }
            if ($estado === 'SUSPENDED') {
                $motivo = S::motivo($motivo, 'RN-CSG-03', 'Suspender un punto exige motivo.');
            }
            if ($estado === 'ACTIVE' && ! Base::contratoVigente($id, $hoy)) {
                RuleError::fail('RN-CSG-03', 'Para activar el punto registra y aprueba un contrato vigente.');
            }
            DB::table('consignment_points')->where('id', $id)->update([
                'status' => $estado, 'opened_on' => $estado === 'ACTIVE' ? ($p->opened_on ?? $hoy) : $p->opened_on,
                'closed_on' => $estado === 'CLOSED' ? $hoy : null, 'close_reason' => in_array($estado, ['CLOSED', 'SUSPENDED'], true) ? $motivo : null, 'updated_at' => now(),
            ]);
            if ($estado === 'CLOSED') {
                DB::table('warehouses')->where('id', $p->warehouse_id)->update(['status' => 'INACTIVE']);
            }

            return Base::punto($id);
        });
    }

    /* ------------------------------------------------------------ contratos (RN-CSG-03, 04) */

    public static function guardarContrato(array $d, ?string $id, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($d, $id, $quien) {
            $actual = $id ? (DB::table('consignment_contracts')->where('id', $id)->first() ?? abort(404)) : null;
            if ($actual && ! in_array($actual->status, ['DRAFT', 'ACTIVE'], true)) {
                RuleError::fail('RN-CSG-03', 'Un contrato vencido o terminado no se edita: registra uno nuevo.');
            }
            $pointId = $actual->point_id ?? ($d['point_id'] ?? null);
            Base::punto($pointId ?? abort(422));
            $desde = $d['valid_from'] ?? $actual->valid_from ?? null;
            $desde || RuleError::fail('RN-CSG-03', 'Indica el inicio de la vigencia.');
            $hasta = array_key_exists('valid_to', $d) ? ($d['valid_to'] ?: null) : ($actual->valid_to ?? null);
            if ($hasta && $hasta < $desde) {
                RuleError::fail('RN-CSG-03', 'La vigencia termina antes de empezar.');
            }
            $tipo = $d['compensation_type'] ?? $actual->compensation_type ?? 'COMMISSION';
            $pct = $tipo === 'COMMISSION' ? ($d['commission_pct'] ?? $actual->commission_pct ?? null) : null;
            if ($tipo === 'COMMISSION') {
                $max = S::num('csg_max_commission_pct', 40);
                if (! is_numeric($pct) || (float) $pct < 0 || (float) $pct > $max) {
                    RuleError::fail('RN-CSG-04', 'Con comisión, el porcentaje debe estar entre 0 y '.S::t($max, 0).' %.');
                }
            }
            $fila = [
                'valid_from' => $desde, 'valid_to' => $hasta, 'compensation_type' => $tipo, 'commission_pct' => $pct,
                'settlement_frequency_days' => (int) ($d['settlement_frequency_days'] ?? $actual->settlement_frequency_days ?? 7),
                'withdraw_days_before_expiry' => (int) ($d['withdraw_days_before_expiry'] ?? $actual->withdraw_days_before_expiry ?? S::num('csg_withdraw_days_before_expiry', 3)),
                'signed_file_url' => $d['signed_file_url'] ?? $actual->signed_file_url ?? null, 'updated_at' => now(),
            ];
            if ($actual) {
                if ($actual->status === 'ACTIVE') {
                    self::sinTraslape($pointId, $desde, $hasta, $actual->id);
                }
                DB::table('consignment_contracts')->where('id', $actual->id)->update($fila);

                return DB::table('consignment_contracts')->where('id', $actual->id)->first();
            }
            $previo = DB::table('consignment_contracts')->where('point_id', $pointId)->orderByDesc('valid_from')->first();
            $nuevo = DB::table('consignment_contracts')->insertGetId($fila + [
                'point_id' => $pointId, 'number' => $d['number'] ?? S::numero('consignment_contracts', 'CC-'.substr($desde, 0, 4).'-', 3),
                'version' => $previo ? $previo->version + 1 : 1, 'previous_id' => $previo->id ?? null, 'status' => 'DRAFT',
            ], 'id');

            return DB::table('consignment_contracts')->where('id', $nuevo)->first();
        }));
    }

    /** RN-CSG-03: un contrato ACTIVE por fecha. La base lo garantiza; aquí se explica cuál choca. */
    private static function sinTraslape(string $pointId, string $desde, ?string $hasta, ?string $excepto = null): void
    {
        $choca = DB::table('consignment_contracts')->where('point_id', $pointId)->where('status', 'ACTIVE')->when($excepto, fn ($q) => $q->where('id', '<>', $excepto))
            ->where('valid_from', '<=', $hasta ?? '9999-12-31')->where(fn ($q) => $q->whereNull('valid_to')->orWhere('valid_to', '>=', $desde))->first();
        if ($choca) {
            RuleError::fail('RN-CSG-03', "Ya hay un contrato activo ({$choca->number}, del ".S::dmy($choca->valid_from).' al '.($choca->valid_to ? S::dmy($choca->valid_to) : 'indefinido').') que se traslapa con esta vigencia: termina el anterior o cambia las fechas.');
        }
    }

    public static function aprobarContrato(string $id, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($id, $quien) {
            $c = DB::table('consignment_contracts')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $c->status === 'DRAFT' || RuleError::fail('RN-CSG-03', 'Solo se aprueba un contrato en borrador.');
            $c->signed_file_url || RuleError::fail('RN-CSG-03', 'Adjunta el acta firmada antes de aprobar.');
            if ($c->compensation_type === 'MARGIN') {
                $malos = DB::table('consignment_contract_products')->where('contract_id', $id)->where('active', true)
                    ->where(fn ($q) => $q->whereNull('suggested_retail_price')->orWhereColumn('suggested_retail_price', '<=', 'consignor_price'))->count();
                $malos && RuleError::fail('RN-CSG-04', "En un contrato de margen cada producto lleva precio sugerido mayor que el precio al punto ({$malos} producto(s) por corregir).");
            }
            DB::table('consignment_contract_products')->where('contract_id', $id)->exists()
                || RuleError::fail('RN-CSG-05', 'Agrega los productos permitidos antes de aprobar el contrato.');
            self::sinTraslape($c->point_id, $c->valid_from, $c->valid_to, $c->id);
            DB::table('consignment_contracts')->where('id', $id)->update(['status' => 'ACTIVE', 'approved_by' => $quien->id, 'approved_at' => now(), 'updated_at' => now()]);
            Events::emit('consignment.contract_approved', 'consignment_contracts', $id, ['number' => $c->number, 'point_id' => $c->point_id]);

            return DB::table('consignment_contracts')->where('id', $id)->first();
        }));
    }

    public static function terminarContrato(string $id, ?string $hasta, ?string $motivo, User $quien): object
    {
        return DB::transaction(function () use ($id, $hasta, $motivo, $quien) {
            $c = DB::table('consignment_contracts')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $c->status === 'ACTIVE' || RuleError::fail('RN-CSG-03', 'Solo se termina un contrato activo.');
            $motivo = S::motivo($motivo, 'RN-CSG-03', 'Terminar un contrato exige motivo.');
            $hasta = S::fecha($hasta);
            $hasta >= $c->valid_from || RuleError::fail('RN-CSG-03', 'La fecha de término no puede ser anterior al inicio.');
            DB::table('consignment_contracts')->where('id', $id)->update([
                'valid_to' => $hasta, 'status' => $hasta < S::fecha() ? 'TERMINATED' : 'ACTIVE', 'terminated_reason' => $motivo, 'updated_at' => now(),
            ]);

            return DB::table('consignment_contracts')->where('id', $id)->first();
        });
    }

    /** RN-CSG-04, 05, 10: producto permitido, precio al punto, sugerido al público y mínimo y máximo. */
    public static function guardarProducto(array $d, ?string $id, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($d, $id) {
            $actual = $id ? (DB::table('consignment_contract_products')->where('id', $id)->first() ?? abort(404)) : null;
            $c = DB::table('consignment_contracts')->where('id', $actual->contract_id ?? ($d['contract_id'] ?? null))->first() ?? RuleError::fail('RN-CSG-05', 'Contrato no encontrado.');
            in_array($c->status, ['DRAFT', 'ACTIVE'], true) || RuleError::fail('RN-CSG-05', 'El contrato ya no está vigente.');
            $precio = (float) ($d['consignor_price'] ?? $actual->consignor_price ?? 0);
            $precio > 0 || RuleError::fail('RN-CSG-04', 'El precio al punto debe ser mayor que cero.');
            $sugerido = array_key_exists('suggested_retail_price', $d) ? $d['suggested_retail_price'] : ($actual->suggested_retail_price ?? null);
            if ($c->compensation_type === 'MARGIN' && ! ((float) $sugerido > $precio)) {
                RuleError::fail('RN-CSG-04', 'En un contrato de margen el precio sugerido al público debe ser mayor que el precio al punto.');
            }
            $min = (float) ($d['min_qty'] ?? $actual->min_qty ?? 0);
            $max = (float) ($d['max_qty'] ?? $actual->max_qty ?? 0);
            $max >= $min && $max > 0 || RuleError::fail('RN-CSG-10', 'Indica el stock máximo en el punto (mayor o igual que el mínimo).');
            $fila = ['consignor_price' => $precio, 'suggested_retail_price' => $sugerido !== '' ? $sugerido : null, 'min_qty' => $min, 'max_qty' => $max,
                'active' => (bool) ($d['active'] ?? $actual->active ?? true), 'updated_at' => now()];
            if ($actual) {
                DB::table('consignment_contract_products')->where('id', $actual->id)->update($fila);

                return DB::table('consignment_contract_products')->where('id', $actual->id)->first();
            }
            DB::table('product_variants')->where('id', $d['variant_id'] ?? null)->exists() || RuleError::fail('RN-CSG-05', 'Elige la presentación.');
            DB::table('consignment_contract_products')->where('contract_id', $c->id)->where('variant_id', $d['variant_id'])->exists()
                && RuleError::fail('RN-CSG-05', 'Ese producto ya está en el contrato.');
            $nuevo = DB::table('consignment_contract_products')->insertGetId($fila + ['contract_id' => $c->id, 'variant_id' => $d['variant_id']], 'id');

            return DB::table('consignment_contract_products')->where('id', $nuevo)->first();
        }));
    }

    /* ------------------------------------------------------------ incentivos (RN-CSG-21, KPI-CSG-09) */

    public static function guardarTramo(string $contractId, float $desde, float $pct, User $quien): object
    {
        return S::base(function () use ($contractId, $desde, $pct, $quien) {
            $c = DB::table('consignment_contracts')->where('id', $contractId)->first() ?? abort(404);
            Base::punto($c->point_id, $quien);
            $desde >= 0 || RuleError::fail('RN-CSG-21', 'El monto inicial del tramo no puede ser negativo.');
            $pct >= 0 && $pct <= 100 || RuleError::fail('RN-CSG-21', 'El porcentaje debe estar entre 0 y 100.');
            DB::table('consignment_margin_tiers')->where('contract_id', $contractId)->where('from_amount', $desde)->exists()
                && RuleError::fail('RN-CSG-21', 'El contrato ya tiene un tramo que empieza en '.S::soles($desde).': los tramos no repiten su monto inicial.');
            $id = DB::table('consignment_margin_tiers')->insertGetId(['contract_id' => $contractId, 'from_amount' => $desde, 'pct' => $pct], 'id');
            // Los tramos cambian la comisión: queda constancia de quién y cuándo (análisis #61).
            Events::emit('consignment.tier_added', 'consignment_contracts', $contractId, ['by' => $quien->id, 'from_amount' => $desde, 'pct' => $pct, 'contract_status' => $c->status]);

            return DB::table('consignment_margin_tiers')->where('id', $id)->first();
        });
    }

    public static function quitarTramo(string $id, User $quien): void
    {
        $t = DB::table('consignment_margin_tiers')->where('id', $id)->first() ?? abort(404);
        $c = DB::table('consignment_contracts')->where('id', $t->contract_id)->first() ?? abort(404);
        Base::punto($c->point_id, $quien);
        DB::table('consignment_margin_tiers')->where('id', $id)->delete() || abort(404);
        Events::emit('consignment.tier_removed', 'consignment_contracts', $c->id, ['by' => $quien->id, 'from_amount' => (float) $t->from_amount, 'pct' => (float) $t->pct,
            'contract_status' => $c->status]);
    }

    public static function guardarMeta(string $pointId, string $mes, float $monto, User $quien): object
    {
        Base::punto($pointId, $quien);
        $monto > 0 || RuleError::fail('RN-CSG-21', 'La meta debe ser mayor que cero.');
        $periodo = substr(S::fecha($mes.(strlen($mes) === 7 ? '-01' : '')), 0, 8).'01';
        DB::table('consignment_targets')->updateOrInsert(['point_id' => $pointId, 'period' => $periodo], ['target_amount' => $monto, 'updated_at' => now()]);
        Events::emit('consignment.target_set', 'consignment_points', $pointId, ['by' => $quien->id, 'period' => $periodo, 'target_amount' => $monto]);

        return DB::table('consignment_targets')->where('point_id', $pointId)->where('period', $periodo)->first();
    }

    /* ------------------------------------------------------------ equipos en comodato (RN-CSG-23) */

    public static function prestarEquipo(array $d, User $quien): object
    {
        return S::base(function () use ($d) {
            $p = Base::punto($d['point_id'] ?? abort(422));
            in_array($p->status, ['PROSPECT', 'ACTIVE', 'SUSPENDED'], true) || RuleError::fail('RN-CSG-23', 'El punto está cerrado.');
            trim((string) ($d['loan_agreement_url'] ?? '')) !== '' || RuleError::fail('RN-CSG-23', 'Todo equipo prestado tiene acta de comodato: adjúntala.');
            trim((string) ($d['asset_code'] ?? '')) !== '' || RuleError::fail('RN-CSG-23', 'Indica el código del activo.');
            $id = DB::table('consignment_equipment_loans')->insertGetId([
                'point_id' => $p->id, 'equipment_type' => $d['equipment_type'], 'asset_code' => strtoupper(trim($d['asset_code'])),
                'serial_number' => $d['serial_number'] ?? null, 'description' => $d['description'] ?? $d['equipment_type'], 'asset_value' => $d['asset_value'] ?? 0,
                'loan_agreement_url' => $d['loan_agreement_url'], 'delivered_on' => S::fecha($d['delivered_on'] ?? null), 'status' => 'LOANED',
            ], 'id');

            return DB::table('consignment_equipment_loans')->where('id', $id)->first();
        });
    }

    public static function cerrarPrestamo(string $id, string $estado, ?string $motivo, User $quien): object
    {
        return S::base(function () use ($id, $estado, $motivo) {
            $e = DB::table('consignment_equipment_loans')->where('id', $id)->first() ?? abort(404);
            $e->status === 'LOANED' || RuleError::fail('RN-CSG-23', "El equipo {$e->asset_code} ya no está prestado.");
            if ($estado === 'WRITTEN_OFF') {
                $motivo = S::motivo($motivo, 'RN-CSG-23', 'Dar de baja un equipo exige motivo.');
            }
            DB::table('consignment_equipment_loans')->where('id', $id)->update([
                'status' => $estado, 'returned_on' => $estado === 'RETURNED' ? S::fecha() : null, 'status_reason' => $motivo ?: null, 'updated_at' => now(),
            ]);

            return DB::table('consignment_equipment_loans')->where('id', $id)->first();
        });
    }

    /* ------------------------------------------------------------ feriados (D-CSG-06) */

    public static function guardarFeriado(string $fecha, string $nombre): object
    {
        $fecha = S::fecha($fecha);
        DB::table('calendar_holidays')->whereNull('establishment_id')->where('holiday_date', $fecha)->exists()
            && RuleError::fail('RN-CSG-16', 'Esa fecha ya está en el calendario.');
        $id = DB::table('calendar_holidays')->insertGetId(['holiday_date' => $fecha, 'name' => mb_substr(trim($nombre), 0, 255), 'scope' => 'NATIONAL'], 'id');
        Base::olvidarFeriados();

        return DB::table('calendar_holidays')->where('id', $id)->first();
    }

    public static function quitarFeriado(string $id): void
    {
        DB::table('calendar_holidays')->where('id', $id)->delete() || abort(404);
        Base::olvidarFeriados();
    }

    public static function puede(User $u, string $permiso): bool
    {
        return Access::can($u, $permiso);
    }
}
