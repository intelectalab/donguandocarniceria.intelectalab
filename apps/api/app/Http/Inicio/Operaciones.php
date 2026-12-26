<?php

namespace App\Http\Inicio;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Resolvedores de almacén, preparación, reparto, producción y calidad. */
final class Operaciones
{
    public static function almacenero(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();

        // El mismo cálculo en vivo que «Alertas de vencimiento» (ALM-11), en los locales de la persona; la foto
        // diaria de stock_expiry_alerts podía decir 0 aunque la pantalla mostrara lotes por vencer.
        $lotes = Ayuda::seguro(fn () => \App\Modulos\Alm\Services\AlertasService::vencimientos(['establishments' => $access['establishments'] ?? null, 'dias' => 7]), collect());
        $porVencer = $lotes->where('days_left', '>=', 0)->count();
        $vencidos = $lotes->where('days_left', '<', 0)->count();
        $manana = $lotes->where('days_left', '>=', 0)->where('days_left', '<=', 1)->count();

        // Mínimo fijado por local o, sin él, el de la venta de 28 días (MinimosService), en los locales y marcas
        // de la persona. Si el local no lleva inventario todavía, la cifra no dice nada y se avisa así.
        $locales = $access['establishments'] ?? null;
        $llevaStock = (bool) Ayuda::seguro(fn () => \App\Modulos\Alm\Services\MinimosService::llevaInventario($locales ?: null), false);
        $bajos = $llevaStock ? (array) Ayuda::seguro(fn () => \App\Modulos\Alm\Services\MinimosService::filas([
            'establishments' => $locales ?: null, 'brands' => ($access['brands'] ?? null) ?: null, 'solo_bajos' => true]), []) : [];
        $bajoMinimo = count($bajos);
        $nombres = array_slice(array_unique(array_map(fn ($b) => mb_strtolower($b['variant_name']), $bajos)), 0, 3);

        $recepcionesHoy = (int) Ayuda::seguro(fn () => DB::table('stock_receipts')
            ->whereDate('received_at', $hoy)
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $traslados = (int) Ayuda::seguro(fn () => DB::table('stock_transfers')
            ->whereIn('status', ['DISPATCHED', 'IN_TRANSIT'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        return [
            Ayuda::tarjeta('lotes_por_vencer', 'Lotes por vencer', $porVencer, 'numero',
                $manana ? Ayuda::cuantos((int) $manana, 'vence', 'vencen').' hoy o mañana' : ($vencidos ? Ayuda::cuantos((int) $vencidos, 'ya vencido', 'ya vencidos').' con stock' : 'en los próximos 7 días'),
                '/m/alm/alm-11', ($manana || $vencidos) ? 'bad' : ($porVencer > 0 ? 'warn' : null)),
            $llevaStock
                ? Ayuda::tarjeta('stock_bajo_minimo', 'Stock bajo mínimo', $bajoMinimo, 'numero',
                    $bajoMinimo ? implode(', ', $nombres).($bajoMinimo > count($nombres) ? '…' : '') : 'todo sobre su mínimo', '/m/alm/alm-11?tab=minimos', $bajoMinimo > 0 ? 'warn' : null)
                : Ayuda::tarjeta('stock_bajo_minimo', 'Stock bajo mínimo', 'Sin inventario', 'texto', 'aún no se registra stock en tus locales', '/m/alm/alm-11?tab=minimos'),
            Ayuda::tarjeta('recepciones_hoy', 'Recepciones de hoy', $recepcionesHoy, 'numero', 'ingresos registrados hoy', '/m/alm/alm-04'),
            Ayuda::tarjeta('traslados_recibir', 'Traslados por recibir', $traslados, 'numero', 'vienen en camino a tu local', '/m/alm/alm-12', $traslados > 0 ? 'warn' : null),
        ];
    }

    public static function preparador(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $misTareas = Ayuda::seguro(fn () => DB::table('picking_tasks')
            ->where('preparer_user_id', $user->id)
            ->where('delivery_date', $hoy)
            ->where('status', '<>', 'CANCELLED')
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->selectRaw("count(*) as total, count(*) filter (where status in ('PENDING','PICKING')) as pendientes")
            ->first(), null);

        $listos = (int) Ayuda::seguro(fn () => DB::table('picking_tasks')
            ->where('delivery_date', $hoy)
            ->where('status', 'VERIFIED')
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $empId = Ayuda::empleadoId($user);
        $misErrores = $empId ? (int) Ayuda::seguro(fn () => DB::table('packing_errors')
            ->where('responsible_employee_id', $empId)
            ->whereBetween(DB::raw('created_at::date'), [$inicioMes, $finMes])
            ->count()) : 0;

        $sinAsignar = (int) Ayuda::seguro(fn () => DB::table('picking_tasks')
            ->whereNull('preparer_user_id')
            ->where('delivery_date', $hoy)
            ->whereNotIn('status', ['CANCELLED', 'LOADED'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        return [
            Ayuda::tarjeta('mis_tareas_hoy', 'Mis tareas de hoy', (int) ($misTareas->total ?? 0), 'numero', Ayuda::cuantos((int) ($misTareas->pendientes ?? 0), 'pendiente', 'pendientes'), '/m/pre/pre-04', ($misTareas->pendientes ?? 0) > 0 ? 'warn' : null),
            Ayuda::tarjeta('pedidos_listos', 'Pedidos listos por cargar', $listos, 'numero', 'verificados para salir hoy', '/m/pre/pre-08'),
            Ayuda::tarjeta('mis_errores_empaque', 'Mis errores del mes', $misErrores, 'numero', 'de armado, en el mes actual', '/m/pre/pre-10', $misErrores > 0 ? 'warn' : null),
            Ayuda::tarjeta('tareas_sin_asignar', 'Tareas sin asignar', $sinAsignar, 'numero', 'disponibles para tomar hoy', '/m/pre/pre-03', $sinAsignar > 0 ? 'warn' : null),
        ];
    }

    public static function coordinadorDelivery(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();

        $rutas = Ayuda::seguro(fn () => DB::table('delivery_routes')
            ->where('route_date', $hoy)
            ->whereNotIn('status', ['CANCELLED'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->selectRaw("count(*) filter (where status in ('PLANNED','DISPATCHED','IN_ROUTE')) as activas,
                count(distinct driver_user_id) filter (where status = 'IN_ROUTE') as en_ruta")
            ->first(), null);

        $pendientes = (int) Ayuda::seguro(fn () => DB::table('delivery_stops as s')
            ->join('delivery_routes as r', 'r.id', '=', 's.route_id')
            ->where('r.route_date', $hoy)
            ->whereNotIn('r.status', ['CANCELLED'])
            ->whereIn('s.status', ['PENDING', 'EN_ROUTE', 'ARRIVED'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('r.establishment_id', $e))
            ->count());

        $sinLiquidar = (float) Ayuda::seguro(fn () => DB::table('driver_settlements')
            ->whereNull('approved_at')
            ->whereNotIn('status', ['CANCELLED', 'APPROVED'])
            ->sum('expected_cash'), 0.0);

        return [
            Ayuda::tarjeta('rutas_activas', 'Rutas activas', (int) ($rutas->activas ?? 0), 'numero', 'programadas o en ruta hoy', '/m/del/del-01'),
            Ayuda::tarjeta('entregas_pendientes', 'Entregas pendientes de hoy', $pendientes, 'numero', 'paradas aún sin cerrar', '/m/del/del-02', $pendientes > 0 ? 'warn' : null),
            Ayuda::tarjeta('repartidores_en_ruta', 'Repartidores en ruta', (int) ($rutas->en_ruta ?? 0), 'numero', 'recorriendo sus paradas', '/m/del/del-07'),
            Ayuda::tarjeta('efectivo_sin_liquidar', 'Efectivo sin liquidar', round($sinLiquidar, 2), 'soles', 'que los repartidores aún no entregan', '/m/del/del-23', $sinLiquidar > 0 ? 'warn' : null),
        ];
    }

    public static function repartidor(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();

        $paradas = Ayuda::seguro(fn () => DB::table('delivery_stops as s')
            ->join('delivery_routes as r', 'r.id', '=', 's.route_id')
            ->where('r.driver_user_id', $user->id)
            ->where('r.route_date', $hoy)
            ->whereNotIn('r.status', ['CANCELLED'])
            ->selectRaw("count(*) as total,
                count(*) filter (where s.status = 'DELIVERED') as hechas,
                count(*) filter (where s.status in ('NOT_DELIVERED','FAILED')) as incidencias,
                coalesce(sum(coalesce(s.collected_amount, 0)), 0) as cobrado")
            ->first(), null);

        $proxima = Ayuda::seguro(fn () => DB::table('delivery_stops as s')
            ->join('delivery_routes as r', 'r.id', '=', 's.route_id')
            ->leftJoin('sales_orders as o', 'o.id', '=', 's.order_id')
            ->where('r.driver_user_id', $user->id)
            ->where('r.route_date', $hoy)
            ->whereNotIn('r.status', ['CANCELLED'])
            ->whereIn('s.status', ['PENDING', 'EN_ROUTE', 'ARRIVED'])
            ->orderBy('s.seq')
            ->first(['s.seq', 'o.number as pedido']), null);

        $efectivoPendiente = (float) Ayuda::seguro(fn () => DB::table('driver_settlements')
            ->where('driver_user_id', $user->id)
            ->whereNull('approved_at')
            ->whereNotIn('status', ['CANCELLED', 'APPROVED'])
            ->sum('expected_cash'), 0.0);

        $hechas = (int) ($paradas->hechas ?? 0);
        $total = (int) ($paradas->total ?? 0);
        $incidencias = (int) ($paradas->incidencias ?? 0);
        $efectivo = max(round((float) ($paradas->cobrado ?? 0), 2), round($efectivoPendiente, 2));

        return [
            Ayuda::tarjeta('mis_entregas_hoy', 'Mis entregas de hoy', "{$hechas} / {$total}", 'texto', $total ? Ayuda::cuantos((int) ($total - $hechas), 'pendiente', 'pendientes').' en tu ruta' : 'sin ruta asignada hoy', '/m/del/del-04'),
            Ayuda::tarjeta('mi_efectivo', 'Efectivo que debo entregar', $efectivo, 'soles', 'lo que cobraste y debes entregar', '/m/del/del-21', $efectivo > 0 ? 'warn' : null),
            Ayuda::tarjeta('mi_proxima_parada', 'Mi próxima parada', $proxima ? "Parada #{$proxima->seq}" : 'Sin pendientes', 'texto', $proxima?->pedido ? "Pedido {$proxima->pedido}" : 'todas tus paradas están cerradas', '/m/del/del-05'),
            Ayuda::tarjeta('mis_incidencias', 'Mis entregas con problema', $incidencias, 'numero', 'no entregadas o con novedad hoy', '/m/del/del-06', $incidencias > 0 ? 'bad' : null),
        ];
    }

    public static function jefeProduccion(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $ordenes = Ayuda::seguro(fn () => DB::table('production_orders')
            ->whereNotIn('status', ['CANCELLED', 'VOIDED'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->selectRaw("count(*) filter (where status in ('PLANNED','RELEASED','IN_PROGRESS')) as abiertas,
                count(*) filter (where status in ('PLANNED','RELEASED','IN_PROGRESS') and planned_date < ?) as atrasadas,
                avg(actual_yield_pct) filter (where planned_date = ? and actual_yield_pct is not null) as rendimiento", [$hoy, $hoy])
            ->first(), null);

        $mermas = (float) Ayuda::seguro(fn () => DB::table('stock_waste_records')
            ->whereBetween(DB::raw('created_at::date'), [$inicioMes, $finMes])
            ->whereNotIn('status', ['REJECTED', 'CANCELLED'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->sum('weight_kg'), 0.0);

        $abiertas = (int) ($ordenes->abiertas ?? 0);
        $atrasadas = (int) ($ordenes->atrasadas ?? 0);
        $rend = round((float) ($ordenes->rendimiento ?? 0), 1);

        return [
            Ayuda::tarjeta('ordenes_abiertas', 'Órdenes abiertas', $abiertas, 'numero', 'en planta o programadas', '/m/pro/pro-04'),
            Ayuda::tarjeta('rendimiento_dia', 'Rendimiento de despiece del día', $rend, 'porcentaje', $rend ? 'promedio real de hoy' : 'sin cierres de hoy aún', '/m/des/des-04'),
            Ayuda::tarjeta('ordenes_atrasadas', 'Órdenes atrasadas', $atrasadas, 'numero', 'con fecha planificada vencida', '/m/pro/pro-04', $atrasadas > 0 ? 'bad' : null),
            Ayuda::tarjeta('mermas_mes', 'Mermas del mes', round($mermas, 2), 'kg', 'registradas en el mes actual', '/m/alm/alm-09', $mermas > 0 ? 'warn' : null),
        ];
    }

    public static function operarioProduccion(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        $empId = Ayuda::empleadoId($user);

        $ordenes = Ayuda::seguro(function () use ($hoy, $empId, $user, $access) {
            $q = DB::table('production_orders as o')
                ->where('o.planned_date', $hoy)
                ->whereNotIn('o.status', ['CANCELLED', 'VOIDED'])
                ->when($access['establishments'] ?? null, fn ($w, $e) => $w->whereIn('o.establishment_id', $e));
            if ($empId) {
                $q->where(fn ($w) => $w->where('o.supervisor_user_id', $user->id)
                    ->orWhereExists(fn ($s) => $s->select(DB::raw(1))->from('production_order_labor as l')->whereColumn('l.order_id', 'o.id')->where('l.employee_id', $empId)));
            } else {
                $q->where('o.supervisor_user_id', $user->id);
            }

            return $q->selectRaw('count(*) as total, coalesce(sum(coalesce(o.output_kg, 0)), 0) as kg, count(*) filter (where o.critical_deviation = true) as desviaciones')->first();
        }, null);

        $controles = (int) Ayuda::seguro(fn () => DB::table('qc_inspections')
            ->whereIn('status', ['PENDING', 'IN_PROGRESS'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $desv = (int) ($ordenes->desviaciones ?? 0);

        return [
            Ayuda::tarjeta('mis_ordenes_hoy', 'Mis órdenes de hoy', (int) ($ordenes->total ?? 0), 'numero', 'asignadas para hoy', '/m/pro/pro-04'),
            Ayuda::tarjeta('mi_produccion_kg', 'Mi producción del día', round((float) ($ordenes->kg ?? 0), 2), 'kg', 'peso procesado hoy', '/m/pro/pro-08'),
            Ayuda::tarjeta('controles_calidad', 'Controles de calidad pendientes', $controles, 'numero', 'inspecciones por completar', '/m/cal/cal-05', $controles > 0 ? 'warn' : null),
            Ayuda::tarjeta('mis_desviaciones', 'Mis órdenes con problema', $desv, 'numero', 'rindieron menos de lo esperado', '/m/des/des-04', $desv > 0 ? 'bad' : null),
        ];
    }

    public static function calidad(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        $diaSemana = now('America/Lima')->dayOfWeekIso;

        $programadas = (int) Ayuda::seguro(fn () => DB::table('qc_schedules')
            ->where('status', 'ACTIVE')
            ->where(fn ($q) => $q->whereNull('weekday')->orWhere('weekday', $diaSemana))
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $noConformidades = (int) Ayuda::seguro(fn () => DB::table('nonconformities')
            ->whereNull('closed_at')
            ->whereNotIn('status', ['CLOSED', 'CANCELLED'])
            ->count());

        $accionesVencidas = (int) Ayuda::seguro(fn () => DB::table('corrective_actions')
            ->whereNull('done_at')
            ->whereNotNull('due_date')
            ->where('due_date', '<', $hoy)
            ->count());

        $cuarentena = (int) Ayuda::seguro(fn () => DB::table('lots')
            ->whereIn('qc_status', ['QUARANTINE', 'BLOCKED'])
            ->count());

        return [
            Ayuda::tarjeta('inspecciones_hoy', 'Inspecciones programadas hoy', $programadas, 'numero', 'revisiones que tocan hoy', '/m/cal/cal-03'),
            Ayuda::tarjeta('no_conformidades', 'Problemas de calidad abiertos', $noConformidades, 'numero', 'todavía sin resolver', '/m/cal/cal-06', $noConformidades > 0 ? 'warn' : null),
            Ayuda::tarjeta('acciones_vencidas', 'Correcciones atrasadas', $accionesVencidas, 'numero', 'ya pasó su fecha', '/m/cal/cal-07', $accionesVencidas > 0 ? 'bad' : null),
            Ayuda::tarjeta('lotes_cuarentena', 'Lotes en cuarentena', $cuarentena, 'numero', 'no se pueden vender hasta revisarlos', '/m/cal/cal-08', $cuarentena > 0 ? 'warn' : null),
        ];
    }

    /**
     * «Cola de preparación» de la app del preparador: sus tareas de hoy, cada una abierta en el paso que le
     * toca (armado, embolsado, verificación o carga), como en las pantallas de preparación.
     */
    public static function colaDeHoyPreparador(User $user, array $access): array
    {
        $estados = ['PENDING' => ['Pendiente', 'warn', 'pre-04'], 'PICKING' => ['Armando', 'warn', 'pre-04'], 'PICKED' => ['Armado', null, 'pre-06'],
            'PACKED' => ['Embolsado', null, 'pre-07'], 'VERIFIED' => ['Verificado', 'ok', 'pre-08'], 'LOADED' => ['Cargado', 'ok', 'pre-08']];

        return Ayuda::seguro(fn () => DB::table('picking_tasks as t')
            ->leftJoin('sales_orders as o', 'o.id', '=', 't.order_id')
            ->leftJoin('customers as c', 'c.id', '=', 'o.customer_id')
            ->where('t.preparer_user_id', $user->id)
            ->where('t.delivery_date', Ayuda::hoy())
            ->where('t.status', '<>', 'CANCELLED')
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('t.establishment_id', $e))
            ->orderByRaw("case when t.status in ('PENDING','PICKING') then 0 else 1 end")->orderBy('t.slot_from')->orderBy('t.order_number')
            ->limit(30)
            ->get(['t.id', 't.order_number', 't.status', 't.slot_from', 't.slot_to', 'c.full_name', 'c.trade_name',
                DB::raw('(select count(*) from picking_task_lines l where l.task_id = t.id) as lineas')])
            ->map(function ($t) use ($estados) {
                [$nombre, $tono, $pantalla] = $estados[$t->status] ?? [$t->status, null, 'pre-04'];
                $franja = $t->slot_from ? substr((string) $t->slot_from, 0, 5).($t->slot_to ? ' – '.substr((string) $t->slot_to, 0, 5) : '') : null;

                return [
                    'id' => $t->id, 'titulo' => $t->order_number.' · '.($t->trade_name ?: ($t->full_name ?: 'Sin cliente')),
                    'detalle' => implode(' · ', array_filter([$t->lineas ? Ayuda::cuantos((int) $t->lineas, 'línea', 'líneas') : null, $franja])) ?: 'sin franja',
                    'estado_nombre' => $nombre, 'tono' => $tono,
                    'url' => "/m/pre/{$pantalla}?id=".$t->id,
                ];
            })->all(), []);
    }

}
