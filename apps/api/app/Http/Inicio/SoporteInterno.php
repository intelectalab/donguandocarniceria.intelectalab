<?php

namespace App\Http\Inicio;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Resolvedores de compras, contabilidad y personal: COMPRAS, CONTADORA, PRACTICANTE_CONTABLE, RRHH. */
final class SoporteInterno
{
    public static function compras(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();

        $reqPendientes = (int) Ayuda::seguro(fn () => DB::table('purchase_requisitions')
            ->whereIn('status', ['OPEN', 'PENDING', 'APPROVED'])
            ->whereNull('po_id')
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $ordenes = Ayuda::seguro(fn () => DB::table('purchase_orders')
            ->whereNotIn('status', ['CANCELLED', 'VOIDED'])
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->selectRaw("count(*) filter (where approved_at is null and status in ('DRAFT','PENDING_APPROVAL','SUBMITTED')) as por_aprobar,
                count(*) filter (where received_complete_at is null and expected_date is not null and expected_date < ?) as atrasadas", [$hoy])
            ->first(), null);

        $recepcionesHoy = (int) Ayuda::seguro(fn () => DB::table('purchase_receipts')
            ->whereDate('received_at', $hoy)
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $porAprobar = (int) ($ordenes->por_aprobar ?? 0);
        $atrasadas = (int) ($ordenes->atrasadas ?? 0);

        return [
            Ayuda::tarjeta('req_atender', 'Pedidos de compra por atender', $reqPendientes, 'numero', 'sin orden de compra aún', '/m/com/com-03', $reqPendientes > 0 ? 'warn' : null),
            Ayuda::tarjeta('oc_por_aprobar', 'Órdenes por aprobar', $porAprobar, 'numero', 'esperando aprobación', '/m/com/com-04', $porAprobar > 0 ? 'warn' : null),
            Ayuda::tarjeta('recepciones_compra_hoy', 'Recepciones de hoy', $recepcionesHoy, 'numero', 'ingresos de proveedores hoy', '/m/com/com-06'),
            Ayuda::tarjeta('oc_atrasadas', 'Órdenes atrasadas', $atrasadas, 'numero', 'fecha esperada vencida', '/m/com/com-04', $atrasadas > 0 ? 'bad' : null),
        ];
    }

    public static function contadora(User $user, array $access): array
    {
        $porClasificar = (int) Ayuda::seguro(fn () => DB::table('accountant_inbox_items')
            ->whereIn('status', ['PENDING', 'IN_REVIEW', 'RETURNED'])
            ->count());

        $gastosSinRevisar = (int) Ayuda::seguro(fn () => DB::table('expenses')
            ->whereNull('accounting_reviewed_at')
            ->whereNotIn('status', ['DRAFT', 'VOIDED', 'REJECTED'])
            ->count());

        $rechazadosSunat = (int) Ayuda::seguro(fn () => DB::table('sales_documents')
            ->where('sunat_status', 'REJECTED')
            ->count());

        $diasCierre = max(0, (int) now('America/Lima')->diffInDays(now('America/Lima')->endOfMonth(), false));

        return [
            Ayuda::tarjeta('docs_clasificar', 'Documentos por clasificar', $porClasificar, 'numero', 'el sistema no pudo registrarlos solo', '/m/cnt/cnt-05', $porClasificar > 0 ? 'warn' : null),
            Ayuda::tarjeta('gastos_sin_revisar', 'Gastos sin revisar', $gastosSinRevisar, 'numero', 'pendientes de revisión contable', '/m/gas/gas-09', $gastosSinRevisar > 0 ? 'warn' : null),
            Ayuda::tarjeta('rechazados_sunat', 'Comprobantes rechazados por SUNAT', $rechazadosSunat, 'numero', 'hay que corregirlos y volver a enviarlos', '/m/fac/fac-12', $rechazadosSunat > 0 ? 'bad' : null),
            Ayuda::tarjeta('dias_cierre', 'Días para el cierre del mes', $diasCierre, 'numero', 'días calendario restantes', '/m/cnt/cnt-12', $diasCierre <= 3 ? 'warn' : null),
        ];
    }

    public static function practicanteContable(User $user, array $access): array
    {
        $hoy = Ayuda::hoy();
        $inicioSemana = now('America/Lima')->startOfWeek()->toDateString();

        $misDocs = (int) Ayuda::seguro(fn () => DB::table('accountant_inbox_items')
            ->where('assigned_to', $user->id)
            ->whereIn('status', ['PENDING', 'IN_REVIEW', 'RETURNED'])
            ->count());

        $gastosPorRegistrar = (int) Ayuda::seguro(fn () => DB::table('expenses')
            ->where('status', 'DRAFT')
            ->count());

        $compDia = (int) Ayuda::seguro(fn () => DB::table('sales_documents')
            ->where('issue_date', $hoy)
            ->count());

        $pendientesSemana = (int) Ayuda::seguro(fn () => DB::table('accountant_inbox_items')
            ->where('assigned_to', $user->id)
            ->whereIn('status', ['PENDING', 'IN_REVIEW'])
            ->where('created_at', '>=', $inicioSemana)
            ->count());

        return [
            Ayuda::tarjeta('mis_docs_asignados', 'Mis documentos asignados', $misDocs, 'numero', 'en tu bandeja contable', '/m/cnt/cnt-05', $misDocs > 0 ? 'warn' : null),
            Ayuda::tarjeta('gastos_registrar', 'Gastos por registrar', $gastosPorRegistrar, 'numero', 'borradores pendientes', '/m/gas/gas-09'),
            Ayuda::tarjeta('comprobantes_dia', 'Comprobantes del día', $compDia, 'numero', 'emitidos hoy', '/m/fac/fac-12'),
            Ayuda::tarjeta('pendientes_semana', 'Pendientes de la semana', $pendientesSemana, 'numero', 'asignados desde el lunes', '/m/cnt/cnt-03'),
        ];
    }

    public static function rrhh(User $user, array $access): array
    {
        $personalActivo = (int) Ayuda::seguro(fn () => DB::table('employees')
            ->where('status', 'ACTIVE')
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        $solicitudes = (int) Ayuda::seguro(fn () => DB::table('leave_requests')
            ->where('status', 'PENDING')
            ->count());

        $planilla = (int) Ayuda::seguro(fn () => DB::table('payroll_exchanges')
            ->where('period', now('America/Lima')->format('Y-m'))
            ->count());

        $bajasRecientes = (int) Ayuda::seguro(fn () => DB::table('employees')
            ->whereNotNull('terminated_on')
            ->where('terminated_on', '>=', now('America/Lima')->startOfMonth()->toDateString())
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->count());

        return [
            Ayuda::tarjeta('personal_activo', 'Personal activo', $personalActivo, 'numero', 'personas trabajando', '/m/per/per-05'),
            Ayuda::tarjeta('solicitudes_pendientes', 'Solicitudes pendientes', $solicitudes, 'numero', 'permisos y vacaciones por aprobar', '/m/per/per-08', $solicitudes > 0 ? 'warn' : null),
            Ayuda::tarjeta('planilla_mes', 'Planilla del mes', $planilla, 'numero', $planilla ? 'intercambios registrados este mes' : 'pendiente de generar este mes', '/m/per/per-11'),
            Ayuda::tarjeta('bajas_mes', 'Personas que salieron este mes', $bajasRecientes, 'numero', 'registrados en el mes actual', '/m/per/per-12'),
        ];
    }
}
