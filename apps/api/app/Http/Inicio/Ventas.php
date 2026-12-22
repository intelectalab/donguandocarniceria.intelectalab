<?php

namespace App\Http\Inicio;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Resolvedores de ventas y atención: SUPERVISORA_VENTAS, VENDEDORA, CAJERO, MARKETING, VISITADOR_CONSIGNACION. */
final class Ventas
{
    public static function supervisoraVentas(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $pedidosHoy = (int) Ayuda::pedidosBase($access)
            ->where('status', '<>', 'CANCELLED')
            ->where(fn ($q) => $q->where('delivery_date', $hoy)->orWhere(fn ($x) => $x->whereNull('delivery_date')->whereDate('created_at', $hoy)))
            ->count();

        $ventasMes = Ayuda::pedidosBase($access)
            ->whereIn('status', ['DELIVERED', 'CLOSED'])
            ->whereBetween(DB::raw('coalesce(delivery_date, created_at::date)'), [$inicioMes, $finMes])
            ->selectRaw('count(*) as cantidad, coalesce(sum(coalesce(final_total, estimated_total, 0)), 0) as total')
            ->first();

        $leadsSinAsignar = (int) Ayuda::seguro(fn () => DB::table('leads')
            ->whereNull('owner_user_id')
            ->whereNotIn('status', ['WON', 'LOST', 'DISCARDED', 'CONVERTED'])
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->count());

        $convSinResponder = (int) Ayuda::seguro(fn () => DB::table('conversations')
            ->whereIn('status', ['OPEN', 'PENDING'])
            ->where('outbound_since_inbound', false)
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->count());

        $totalMes = round((float) ($ventasMes->total ?? 0), 2);
        $meta = Ayuda::metaVigente('KPI-PED-01', $hoy);

        return [
            Ayuda::tarjeta('pedidos_equipo_hoy', 'Pedidos del equipo hoy', $pedidosHoy, 'numero', 'activos para entrega hoy', '/m/ped/ped-01'),
            Ayuda::tarjeta('ventas_equipo_mes', 'Ventas del equipo del mes', $totalMes, 'soles', ((int) ($ventasMes->cantidad ?? 0)).' pedidos entregados', '/m/tab/tab-03', ($meta && $totalMes < $meta * 0.7) ? 'warn' : null, $meta),
            Ayuda::tarjeta('leads_sin_asignar', 'Leads sin asignar', $leadsSinAsignar, 'numero', 'esperando vendedora', '/m/crm/crm-05', $leadsSinAsignar > 0 ? 'warn' : null),
            Ayuda::tarjeta('conv_sin_responder', 'Conversaciones sin responder', $convSinResponder, 'numero', 'clientes esperando respuesta', '/m/crm/crm-01', $convSinResponder > 0 ? 'bad' : null),
        ];
    }

    public static function vendedora(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $misPedidosBase = fn () => Ayuda::pedidosBase($access)->where('seller_id', $user->id);

        $mesFilas = $misPedidosBase()
            ->whereIn('status', ['DELIVERED', 'CLOSED'])
            ->whereBetween(DB::raw('coalesce(delivery_date, created_at::date)'), [$inicioMes, $finMes])
            ->selectRaw('count(*) as cantidad, coalesce(sum(coalesce(final_total, estimated_total, 0)), 0) as total')
            ->first();

        $hoyFilas = $misPedidosBase()
            ->where('status', '<>', 'CANCELLED')
            ->where(fn ($q) => $q->where('delivery_date', $hoy)->orWhere(fn ($x) => $x->whereNull('delivery_date')->whereDate('created_at', $hoy)))
            ->selectRaw("count(*) as total, count(*) filter (where status = 'IN_ROUTE') as en_ruta")
            ->first();

        $misLeads = (int) Ayuda::seguro(fn () => DB::table('leads')
            ->where('owner_user_id', $user->id)
            ->whereNotIn('status', ['WON', 'LOST', 'DISCARDED', 'CONVERTED'])
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->count());

        $misBorradores = (int) $misPedidosBase()->where('status', 'DRAFT')->count();
        $totalMes = round((float) ($mesFilas->total ?? 0), 2);
        $cantMes = (int) ($mesFilas->cantidad ?? 0);
        $ticket = $cantMes > 0 ? round($totalMes / $cantMes, 2) : 0.0;
        $meta = Ayuda::metaVigente('KPI-PED-01', $hoy);

        return [
            Ayuda::tarjeta('mis_ventas_mes', 'Mis ventas del mes', $totalMes, 'soles', "{$cantMes} pedidos · ticket S/ ".number_format($ticket, 2), '/m/tab/tab-02', null, $meta),
            Ayuda::tarjeta('mis_pedidos_hoy', 'Mis pedidos de hoy', (int) ($hoyFilas->total ?? 0), 'numero', ((int) ($hoyFilas->en_ruta ?? 0)).' en ruta', '/m/ped/ped-01'),
            Ayuda::tarjeta('mis_leads', 'Mis leads sin atender', $misLeads, 'numero', 'prospectos asignados a ti', '/m/crm/crm-05', $misLeads > 0 ? 'warn' : null),
            Ayuda::tarjeta('mis_borradores', 'Mis borradores', $misBorradores, 'numero', 'sin confirmar todavía', '/m/ped/ped-01', $misBorradores > 0 ? 'warn' : null),
        ];
    }

    /**
     * Pedidos de hoy de la vendedora, para la vista de app (03-app-de-campo): los mismos que cuenta
     * «Mis pedidos de hoy», con cliente, kilos, canal, total y estado.
     */
    public static function pedidosDeHoyVendedora(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        $canales = ['WHATSAPP' => 'WhatsApp', 'WEB' => 'Tienda web', 'TIKTOK' => 'TikTok', 'FACEBOOK' => 'Facebook', 'INSTAGRAM' => 'Instagram',
            'PHONE' => 'Teléfono', 'COUNTER' => 'Mostrador', 'B2B' => 'B2B', 'CONSIGNMENT' => 'Consignación'];

        return Ayuda::seguro(fn () => DB::table('sales_orders as o')
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('o.brand_id', $b))
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('o.establishment_id', $e))
            ->leftJoin('customers as c', 'c.id', '=', 'o.customer_id')
            ->where('o.seller_id', $user->id)
            ->where('o.status', '<>', 'CANCELLED')
            ->where(fn ($q) => $q->where('o.delivery_date', $hoy)->orWhere(fn ($x) => $x->whereNull('o.delivery_date')->whereDate('o.created_at', $hoy)))
            ->orderBy('o.slot_from')->orderBy('o.number')
            ->limit(20)
            ->get(['o.id', 'o.number', 'o.channel', 'o.status', 'o.est_kg', 'o.estimated_total', 'o.final_total', 'c.full_name', 'c.trade_name'])
            ->map(fn ($o) => [
                'id' => $o->id, 'numero' => $o->number, 'cliente' => $o->trade_name ?: ($o->full_name ?: 'Sin cliente'),
                'kg' => $o->est_kg !== null ? (float) $o->est_kg : null, 'canal' => $canales[$o->channel] ?? $o->channel,
                'total' => round((float) ($o->final_total ?? $o->estimated_total ?? 0), 2), 'estado' => $o->status,
                'estado_nombre' => \App\Modulos\Ped\Services\Estados::NOMBRES[$o->status] ?? $o->status,
                'url' => '/m/ped/ped-03?id='.$o->id,
            ])->all(), []);
    }

    public static function cajero(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();

        $turnoAbierto = Ayuda::seguro(fn () => DB::table('pos_shifts')
            ->where('cashier_user_id', $user->id)
            ->where('status', 'OPEN')
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->orderByDesc('opened_at')
            ->first(), null);

        // Lo vendido y los comprobantes del propio turno, igual que «Comprobantes del turno» (POS-10):
        // boletas y facturas emitidas con ese turno, no todo lo del local desde la apertura.
        $vendidoTurno = 0.0;
        $compTurno = 0;
        if ($turnoAbierto) {
            $ventas = Ayuda::seguro(fn () => DB::table('sales_documents')
                ->where('pos_shift_id', $turnoAbierto->id)
                ->whereIn('doc_type', ['RECEIPT', 'INVOICE'])
                ->where('status', 'ISSUED')
                ->selectRaw('count(*) as n, coalesce(sum(total), 0) as total')
                ->first(), null);
            $vendidoTurno = round((float) ($ventas->total ?? 0), 2);
            $compTurno = (int) ($ventas->n ?? 0);
        }

        $ultimoCierre = Ayuda::seguro(fn () => DB::table('pos_shifts')
            ->where('cashier_user_id', $user->id)
            ->where('status', 'CLOSED')
            ->orderByDesc('closed_at')
            ->first(['difference', 'closed_at']), null);

        $difCierre = round((float) ($ultimoCierre->difference ?? 0), 2);
        $cobros = Ayuda::cobrosVencidos($access, $hoy);

        $abierto = $turnoAbierto ? \Illuminate\Support\Carbon::parse($turnoAbierto->opened_at)->timezone('America/Lima') : null;
        $deOtroDia = $abierto && $abierto->toDateString() !== $hoy;
        $cerrado = $ultimoCierre ? \Illuminate\Support\Carbon::parse($ultimoCierre->closed_at)->timezone('America/Lima')->format('d/m') : null;

        return [
            $turnoAbierto
                ? Ayuda::tarjeta('mi_turno', 'Mi turno', 'Abierto', 'texto',
                    $deOtroDia ? "desde el {$abierto->format('d/m')}: ciérralo con su arqueo" : "desde las {$abierto->format('H:i')} · {$turnoAbierto->number}",
                    '/m/pos/pos-01', $deOtroDia ? 'bad' : 'ok')
                : Ayuda::tarjeta('mi_turno', 'Mi turno', 'Sin turno abierto', 'texto', 'Abre tu turno para empezar a cobrar', '/m/pos/pos-01', 'warn'),
            Ayuda::tarjeta('vendido_turno', 'Vendido en mi turno', $vendidoTurno, 'soles',
                $turnoAbierto ? "{$compTurno} comprobante(s)" : 'abre tu turno primero', '/m/pos/pos-10'),
            Ayuda::tarjeta('diferencia_cierre', 'Diferencia de mi último cierre', $difCierre, 'soles',
                $cerrado ? "turno cerrado el {$cerrado}" : 'sin cierres registrados', '/m/pos/pos-01', abs($difCierre) > 0.01 ? 'warn' : null),
            Ayuda::tarjeta('fiados_cobrar', 'Fiados por cobrar', $cobros['monto'], 'soles', $cobros['cantidad'].' comprobante(s) con saldo', '/m/caj/caj-11', $cobros['cantidad'] > 0 ? 'warn' : null),
        ];
    }

    public static function marketing(User $user, array $access): array
    {
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $inversion = (float) Ayuda::seguro(fn () => DB::table('ad_spend_daily as s')
            ->join('ad_campaigns as c', 'c.id', '=', 's.campaign_id')
            ->whereBetween('s.spend_date', [$inicioMes, $finMes])
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('c.brand_id', $b))
            ->sum('s.spend_pen'), 0.0);

        $leadsMes = (int) Ayuda::seguro(fn () => DB::table('ad_attributions')
            ->whereBetween(DB::raw('attributed_at::date'), [$inicioMes, $finMes])
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->count());

        $cpl = $leadsMes > 0 ? round($inversion / $leadsMes, 2) : 0.0;

        $campanas = (int) Ayuda::seguro(fn () => DB::table('ad_campaigns')
            ->where('status', 'ACTIVE')
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->count());

        return [
            Ayuda::tarjeta('inversion_mes', 'Inversión del mes', round($inversion, 2), 'soles', 'gasto en anuncios del mes', '/m/ads/ads-05'),
            Ayuda::tarjeta('leads_mes', 'Leads del mes', $leadsMes, 'numero', 'atribuidos a campañas', '/m/crm/crm-05'),
            Ayuda::tarjeta('costo_por_lead', 'Costo por lead', $cpl, 'soles', $leadsMes ? 'promedio del mes' : 'sin leads atribuidos aún', '/m/tab/tab-06'),
            Ayuda::tarjeta('campanas_activas', 'Campañas activas', $campanas, 'numero', 'en circulación', '/m/cmp/cmp-03'),
        ];
    }

    public static function visitadorConsignacion(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        $inicioSemana = now('America/Lima')->startOfWeek()->toDateString();

        $visitasHoy = Ayuda::seguro(fn () => DB::table('consignment_visits')
            ->where('visitor_user_id', $user->id)
            ->where('planned_date', $hoy)
            ->selectRaw("count(*) as total, count(*) filter (where status = 'COMPLETED') as hechas")
            ->first(), null);

        $puntosSinVisitar = (int) Ayuda::seguro(fn () => DB::table('consignment_points as p')
            ->where('p.visitor_user_id', $user->id)
            ->where('p.status', 'ACTIVE')
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))
                ->from('consignment_visits as v')
                ->whereColumn('v.point_id', 'p.id')
                ->where('v.planned_date', '>=', $inicioSemana)
                ->where('v.status', 'COMPLETED'))
            ->count());

        $liqPendientes = (int) Ayuda::seguro(fn () => DB::table('consignment_settlements as s')
            ->join('consignment_points as p', 'p.id', '=', 's.point_id')
            ->where('p.visitor_user_id', $user->id)
            ->whereIn('s.status', ['DRAFT', 'PENDING', 'SUBMITTED'])
            ->count());

        $porVencer = (int) Ayuda::seguro(fn () => DB::table('stock_expiry_alerts')
            ->where('days_left', '<=', 7)
            ->count());

        return [
            Ayuda::tarjeta('mis_visitas_hoy', 'Mis visitas de hoy', (int) ($visitasHoy->total ?? 0), 'numero', ((int) ($visitasHoy->hechas ?? 0)).' completada(s)', '/m/csg/csg-08'),
            Ayuda::tarjeta('puntos_sin_visitar', 'Puntos sin visitar esta semana', $puntosSinVisitar, 'numero', 'de tus puntos activos', '/m/csg/csg-09', $puntosSinVisitar > 0 ? 'warn' : null),
            Ayuda::tarjeta('liq_pendientes', 'Liquidaciones pendientes', $liqPendientes, 'numero', 'por cerrar o aprobar', '/m/csg/csg-10', $liqPendientes > 0 ? 'warn' : null),
            Ayuda::tarjeta('productos_vencer_punto', 'Productos por vencer', $porVencer, 'numero', 'en los próximos 7 días', '/m/csg/csg-13', $porVencer > 0 ? 'warn' : null),
        ];
    }
}
