<?php

namespace App\Http\Inicio;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Resolvedores de dirección y administración: GERENTE, ADMINISTRACION, AUDITOR, ADMIN_SISTEMA. */
final class Direccion
{
    public static function gerente(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $pedidos = Ayuda::pedidosBase($access)
            ->selectRaw("
                count(*) filter (where status <> 'CANCELLED' and (delivery_date = ? or (delivery_date is null and created_at::date = ?))) as hoy_total,
                count(*) filter (where status in ('CONFIRMED','IN_PREPARATION','WEIGHED','READY') and (delivery_date = ? or (delivery_date is null and created_at::date = ?))) as hoy_por_preparar,
                count(*) filter (where status = 'IN_ROUTE' and (delivery_date = ? or (delivery_date is null and created_at::date = ?))) as hoy_en_ruta,
                count(*) filter (where status in ('DELIVERED','CLOSED') and coalesce(delivery_date, created_at::date) between ? and ?) as mes_cantidad,
                coalesce(sum(coalesce(final_total, estimated_total, 0)) filter (where status in ('DELIVERED','CLOSED') and coalesce(delivery_date, created_at::date) between ? and ?), 0) as mes_total
            ", [$hoy, $hoy, $hoy, $hoy, $hoy, $hoy, $inicioMes, $finMes, $inicioMes, $finMes])
            ->first();

        $mesCant = (int) ($pedidos->mes_cantidad ?? 0);
        $mesTotal = round((float) ($pedidos->mes_total ?? 0), 2);
        $ticket = $mesCant > 0 ? round($mesTotal / $mesCant, 2) : 0.0;

        $cobros = Ayuda::cobrosVencidos($access, $hoy);
        $notif = Ayuda::alertasUsuario($user, $access);
        $lotesAlerta = (int) DB::table('lots')->whereIn('qc_status', ['QUARANTINE', 'BLOCKED'])->count();
        $alertas = $notif + $lotesAlerta + $cobros['cantidad'];

        return [
            Ayuda::tarjeta(
                'pedidos_hoy', 'Pedidos para hoy', (int) ($pedidos->hoy_total ?? 0), 'numero',
                ((int) ($pedidos->hoy_por_preparar ?? 0)).' por preparar · '.((int) ($pedidos->hoy_en_ruta ?? 0)).' en ruta',
                '/m/ped/ped-01'
            ),
            Ayuda::tarjeta(
                'ventas_mes', 'Ventas entregadas del mes', $mesTotal, 'soles',
                "{$mesCant} pedidos · ticket S/ ".number_format($ticket, 2),
                '/m/tab/tab-01', null, Ayuda::metaVigente('KPI-PED-01', $hoy)
            ),
            Ayuda::tarjeta(
                'cobros_vencidos', 'Cobros vencidos', $cobros['monto'], 'soles',
                Ayuda::cuantos((int) $cobros['cantidad'], 'comprobante con saldo vencido', 'comprobantes con saldo vencido'),
                '/m/caj/caj-11', $cobros['cantidad'] > 0 ? 'warn' : null
            ),
            Ayuda::tarjeta(
                'alertas', 'Alertas', $alertas, 'numero',
                'notificaciones, lotes en cuarentena y cobros',
                '/notificaciones', $alertas > 0 ? 'warn' : null
            ),
        ];
    }

    public static function administracion(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $porAprobar = (int) Ayuda::seguro(fn () => DB::table('expense_approvals')
            ->where('approver_user_id', $user->id)
            ->whereNull('decided_at')
            ->count());

        $cobros = Ayuda::cobrosVencidos($access, $hoy);

        $cajaChica = (int) Ayuda::seguro(fn () => DB::table('petty_cash_reports')
            ->whereIn('status', ['SUBMITTED', 'APPROVED', 'PENDING_REPLENISHMENT'])
            ->count());

        $mesFilas = Ayuda::pedidosBase($access)
            ->whereIn('status', ['DELIVERED', 'CLOSED'])
            ->whereBetween(DB::raw('coalesce(delivery_date, created_at::date)'), [$inicioMes, $finMes])
            ->selectRaw('count(*) as cantidad, coalesce(sum(coalesce(final_total, estimated_total, 0)), 0) as total')
            ->first();

        return [
            Ayuda::tarjeta(
                'gastos_por_aprobar', 'Gastos esperando mi aprobación', $porAprobar, 'numero',
                $porAprobar ? 'pendientes de tu visto bueno' : 'sin pendientes por aprobar',
                '/m/gas/gas-03', $porAprobar > 0 ? 'warn' : null
            ),
            Ayuda::tarjeta(
                'cobros_vencidos', 'Cobros vencidos', $cobros['monto'], 'soles',
                Ayuda::cuantos((int) $cobros['cantidad'], 'comprobante vencido', 'comprobantes vencidos'),
                '/m/caj/caj-11', $cobros['cantidad'] > 0 ? 'warn' : null
            ),
            Ayuda::tarjeta(
                'caja_chica_reponer', 'Caja chica por reponer', $cajaChica, 'numero',
                'rendiciones enviadas o por reponer',
                '/m/caj/caj-13', $cajaChica > 0 ? 'warn' : null
            ),
            Ayuda::tarjeta(
                'ventas_mes', 'Ventas entregadas del mes', round((float) ($mesFilas->total ?? 0), 2), 'soles',
                ((int) ($mesFilas->cantidad ?? 0)).' pedidos entregados',
                '/m/tab/tab-01'
            ),
        ];
    }

    public static function auditor(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        [$inicioMes, $finMes] = Ayuda::rangoMes();

        $bitacoraHoy = (int) Ayuda::seguro(fn () => DB::table('access_log')
            ->whereDate(DB::raw('coalesce(occurred_at, at, created_at)'), $hoy)
            ->count());

        $anulados = (int) Ayuda::seguro(fn () => DB::table('sales_documents')
            ->where('status', 'VOIDED')
            ->whereBetween(DB::raw('coalesce(voided_at::date, issue_date)'), [$inicioMes, $finMes])
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $accesosSoporte = (int) Ayuda::seguro(fn () => DB::table('support_accesses')
            ->whereIn('status', ['APPROVED', 'ACTIVE'])
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->count());

        $alertas = Ayuda::alertasUsuario($user, $access);

        return [
            Ayuda::tarjeta('bitacora_hoy', 'Actividad de hoy en el sistema', $bitacoraHoy, 'numero', 'ingresos y cambios registrados hoy', '/m/aud/aud-01'),
            Ayuda::tarjeta('comprobantes_anulados', 'Comprobantes anulados del mes', $anulados, 'numero', 'en el período actual', '/m/fac/fac-12', $anulados > 0 ? 'warn' : null),
            Ayuda::tarjeta('accesos_soporte', 'Accesos de soporte vigentes', $accesosSoporte, 'numero', 'sesiones aprobadas o activas', '/m/ops/ops-14', $accesosSoporte > 0 ? 'warn' : null),
            Ayuda::tarjeta('alertas', 'Alertas', $alertas, 'numero', 'notificaciones sin leer', '/notificaciones', $alertas > 0 ? 'warn' : null),
        ];
    }

    public static function adminSistema(User $user, array $access): array
    {
        $pasosPendientes = (int) Ayuda::seguro(fn () => DB::table('onboarding_runs')
            ->where('status', 'IN_PROGRESS')
            ->count());

        $conectoresError = (int) Ayuda::seguro(fn () => DB::table('integration_connectors')
            ->where('status', 'ERROR')
            ->count());

        $usuariosActivos = (int) Ayuda::seguro(fn () => DB::table('users')
            ->where('status', 'ACTIVE')
            ->count());

        $alertas = Ayuda::alertasUsuario($user, $access);

        return [
            Ayuda::tarjeta('alta_pendiente', 'Pasos por configurar', $pasosPendientes, 'numero', $pasosPendientes ? 'configuración inicial en curso' : 'alta inicial completada', '/m/onb/onb-02', $pasosPendientes > 0 ? 'warn' : null),
            Ayuda::tarjeta('integraciones_error', 'Conexiones con problemas', $conectoresError, 'numero', 'WhatsApp, SUNAT o pagos por revisar', '/m/int/int-12', $conectoresError > 0 ? 'bad' : null),
            Ayuda::tarjeta('usuarios_activos', 'Usuarios activos', $usuariosActivos, 'numero', 'personas que pueden entrar', '/m/seg/seg-08'),
            Ayuda::tarjeta('alertas_sistema', 'Alertas del sistema', $alertas, 'numero', 'notificaciones sin leer', '/notificaciones', $alertas > 0 ? 'warn' : null),
        ];
    }
}
