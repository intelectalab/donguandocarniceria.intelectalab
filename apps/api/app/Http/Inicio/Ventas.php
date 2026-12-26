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
            Ayuda::tarjeta('leads_sin_asignar', 'Interesados sin vendedora', $leadsSinAsignar, 'numero', 'preguntaron y nadie los atiende aún', '/m/crm/crm-05', $leadsSinAsignar > 0 ? 'warn' : null),
            Ayuda::tarjeta('conv_sin_responder', 'Chats sin responder', $convSinResponder, 'numero', 'clientes esperando respuesta', '/m/crm/crm-01', $convSinResponder > 0 ? 'bad' : null),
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
            Ayuda::tarjeta('mis_leads', 'Mis interesados sin atender', $misLeads, 'numero', 'preguntaron y esperan tu respuesta', '/m/crm/crm-05', $misLeads > 0 ? 'warn' : null),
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
                'id' => $o->id, 'titulo' => $o->number.' · '.($o->trade_name ?: ($o->full_name ?: 'Sin cliente')),
                'kg' => $o->est_kg !== null ? (float) $o->est_kg : null, 'detalle' => $canales[$o->channel] ?? $o->channel,
                'monto' => round((float) ($o->final_total ?? $o->estimated_total ?? 0), 2),
                'estado_nombre' => \App\Modulos\Ped\Services\Estados::NOMBRES[$o->status] ?? $o->status,
                'tono' => match ($o->status) { 'DELIVERED', 'CLOSED' => 'ok', 'IN_ROUTE', 'READY', 'DRAFT' => 'warn', 'NOT_DELIVERED' => 'bad', default => null },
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
                $turnoAbierto ? Ayuda::cuantos((int) $compTurno, 'comprobante', 'comprobantes') : 'abre tu turno primero', '/m/pos/pos-10'),
            Ayuda::tarjeta('diferencia_cierre', 'Diferencia de mi último cierre', $difCierre, 'soles',
                $cerrado ? "turno cerrado el {$cerrado}" : 'sin cierres registrados', '/m/pos/pos-01', abs($difCierre) > 0.01 ? 'warn' : null),
            Ayuda::tarjeta('fiados_cobrar', 'Fiados por cobrar', $cobros['monto'], 'soles', Ayuda::cuantos((int) $cobros['cantidad'], 'comprobante con saldo', 'comprobantes con saldo'), '/m/caj/caj-11', $cobros['cantidad'] > 0 ? 'warn' : null),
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
            Ayuda::tarjeta('leads_mes', 'Interesados del mes', $leadsMes, 'numero', 'llegaron por tus campañas', '/m/crm/crm-05'),
            Ayuda::tarjeta('costo_por_lead', 'Costo por cada interesado', $cpl, 'soles', $leadsMes ? 'promedio del mes' : 'sin leads atribuidos aún', '/m/tab/tab-06'),
            Ayuda::tarjeta('campanas_activas', 'Campañas activas', $campanas, 'numero', 'enviándose ahora', '/m/cmp/cmp-03'),
        ];
    }

    public static function visitadorConsignacion(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        $inicioSemana = now('America/Lima')->startOfWeek()->toDateString();

        $visitasHoy = Ayuda::seguro(fn () => DB::table('consignment_visits')
            ->where('visitor_user_id', $user->id)
            ->where('planned_date', $hoy)
            ->where('status', '<>', 'CANCELLED')
            ->selectRaw("count(*) as total, count(*) filter (where status = 'DONE') as hechas")
            ->first(), null);

        $puntosSinVisitar = (int) Ayuda::seguro(fn () => DB::table('consignment_points as p')
            ->where('p.visitor_user_id', $user->id)
            ->where('p.status', 'ACTIVE')
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))
                ->from('consignment_visits as v')
                ->whereColumn('v.point_id', 'p.id')
                ->where('v.planned_date', '>=', $inicioSemana)
                ->where('v.status', 'DONE'))
            ->count());

        $liqPendientes = (int) Ayuda::seguro(fn () => DB::table('consignment_settlements as s')
            ->join('consignment_points as p', 'p.id', '=', 's.point_id')
            ->where('p.visitor_user_id', $user->id)
            ->whereIn('s.status', ['DRAFT', 'APPROVED'])
            ->count());

        // Lo mismo que «Stock en puntos y vencimientos» (CSG-17): lotes en sus puntos cerca de la fecha de retiro.
        $dias = (int) \App\Modulos\Canales\Soporte::num('csg_withdraw_days_before_expiry', 3);
        $porVencer = count(array_filter((array) Ayuda::seguro(fn () => \App\Modulos\Csg\Services\IndicadoresService::stockEnPuntos($user), []),
            fn ($s) => $s->days_left !== null && $s->days_left <= $dias));

        return [
            Ayuda::tarjeta('mis_visitas_hoy', 'Mis visitas de hoy', (int) ($visitasHoy->total ?? 0), 'numero', Ayuda::cuantos((int) ($visitasHoy->hechas ?? 0), 'hecha', 'hechas'), '/m/csg/csg-08'),
            Ayuda::tarjeta('puntos_sin_visitar', 'Mis puntos sin visitar esta semana', $puntosSinVisitar, 'numero', 'de tus puntos activos', '/m/csg/csg-08', $puntosSinVisitar > 0 ? 'warn' : null),
            Ayuda::tarjeta('liq_pendientes', 'Liquidaciones pendientes', $liqPendientes, 'numero', 'por aprobar o facturar', '/m/csg/csg-13', $liqPendientes > 0 ? 'warn' : null),
            Ayuda::tarjeta('productos_vencer_punto', 'Lotes por retirar', $porVencer, 'numero', 'vencen en '.Ayuda::cuantos((int) $dias, 'día', 'días').' o menos', '/m/csg/csg-17', $porVencer > 0 ? 'bad' : null),
        ];
    }

    /**
     * «Ruta de visitas» de la app del visitador: las visitas de hoy (y la que dejó en curso), las mismas que
     * «Conteo» (CSG-09) ofrece para empezar, con su última visita hecha.
     */
    public static function rutaDeHoyVisitador(User $user): array
    {
        $hoy = Ayuda::hoy();
        $estados = ['PLANNED' => ['Por visitar', 'warn'], 'IN_PROGRESS' => ['En curso', 'warn'], 'DONE' => ['Hecha', 'ok'], 'MISSED' => ['No visitada', 'bad']];

        $q = DB::table('consignment_visits as v')->join('consignment_points as p', 'p.id', '=', 'v.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->where('v.status', '<>', 'CANCELLED')
            ->where(fn ($x) => $x->where('v.planned_date', $hoy)->orWhere('v.status', 'IN_PROGRESS'))
            ->orderByRaw("case v.status when 'IN_PROGRESS' then 0 when 'PLANNED' then 1 else 2 end")->orderByDesc('v.urgent')->orderBy('c.full_name')
            ->limit(30)
            ->select(['v.id', 'v.point_id', 'v.status', 'v.urgent', DB::raw('coalesce(c.trade_name, c.full_name) as punto'),
                DB::raw("(select max(x.finished_at) from consignment_visits x where x.point_id = v.point_id and x.status = 'DONE' and x.id <> v.id) as ultima")]);
        \App\Modulos\Csg\Services\Base::alcance($q, $user);

        return Ayuda::seguro(fn () => $q->get()->map(function ($v) use ($estados, $hoy) {
            $dias = $v->ultima ? (int) \Illuminate\Support\Carbon::parse($v->ultima)->timezone('America/Lima')->startOfDay()->diffInDays(\Illuminate\Support\Carbon::parse($hoy), false) : null;
            [$nombre, $tono] = $estados[$v->status] ?? [$v->status, null];

            return [
                'id' => $v->id, 'titulo' => $v->punto,
                'detalle' => ($v->urgent ? 'Urgente · ' : '').($dias === null ? 'sin visitas anteriores' : ($dias === 0 ? 'última visita hoy' : 'última visita hace '.Ayuda::cuantos((int) $dias, 'día', 'días'))),
                'estado_nombre' => $nombre, 'tono' => $tono,
                'url' => '/m/csg/csg-09?id='.$v->id,
            ];
        })->all(), []);
    }

}
