<?php

namespace App\Modulos\Ops\Services;

use App\Modulos\Onb\Services\Registro;
use App\Modulos\Sus\Services\Mora;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Inicio de la consola: lo que espera una respuesta y cómo va el negocio. Solo lee, y con los mismos cálculos de cada
 * pantalla, para que el número de aquí sea el que se ve al abrirla. Lo que el rol no puede ver sale en null.
 */
final class InicioConsola
{
    /** Los números del menú (se piden al cambiar de pantalla: consultas cortas). */
    public static function pendientes(array $quien): array
    {
        $tickets = DB::table('support_tickets')->whereNotIn('status', ['RESOLVED', 'CLOSED'])->whereNull('first_response_at')
            ->selectRaw('count(*) AS n, count(*) FILTER (WHERE first_response_due_at < now()) AS vencidos, min(opened_at) AS desde')->first();
        $demos = collect(Registro::pedidosDemo())->whereNull('attended_at');

        return [
            'reclamos' => self::reclamos($quien),
            'tickets' => ['n' => (int) $tickets->n, 'vencidos' => (int) $tickets->vencidos, 'desde' => self::hora($tickets->desde)],
            'demos' => ['n' => $demos->count(), 'desde' => self::hora($demos->min('created_at'))],
        ];
    }

    public static function resumen(array $quien): array
    {
        $empresas = collect(Empresas::lista());
        $vencidos = collect(Mora::cola())->where('dias', '>', 0);
        $prueba = $empresas->where('subscription_status', 'TRIAL');
        $hoy = now('America/Lima')->startOfDay();
        $limite = $hoy->copy()->addDays(8);
        $componentes = DB::table('platform_components')->pluck('status');

        return self::pendientes($quien) + [
            'pagos' => ['n' => $vencidos->count(), 'deuda' => round((float) $vencidos->sum('deuda'), 2)],
            'negocio' => [
                // Activas y con deuda, como en Empresas.
                'activas' => $empresas->whereIn('subscription_status', ['ACTIVE', 'PAST_DUE'])->count(),
                'total' => $empresas->count(),
                'prueba' => $prueba->count(),
                'pruebas_por_terminar' => $prueba->filter(fn ($e) => $e['trial_ends_at'] && Carbon::parse($e['trial_ends_at'])->between($hoy, $limite))->count(),
                'mrr' => round((float) $empresas->sum('mrr'), 2),
            ],
            'sistema' => [
                'caidos' => $componentes->filter(fn ($s) => $s === 'DOWN')->count(),
                'degradados' => $componentes->filter(fn ($s) => $s === 'DEGRADED')->count(),
                'operativos' => $componentes->filter(fn ($s) => $s === 'UP')->count(),
                'incidentes' => DB::table('platform_incidents')->where('status', '!=', 'RESOLVED')->count(),
            ],
        ];
    }

    /** Son datos de quienes reclaman: solo cuenta para quien puede atenderlos. */
    private static function reclamos(array $quien): ?array
    {
        if (! Consola::puede($quien, 'complaint.manage')) {
            return null;
        }
        $r = DB::table('complaint_sheets')->whereNull('answered_at')
            ->selectRaw('count(*) AS n, count(*) FILTER (WHERE due_date < ?) AS vencidos, min(due_date) AS vence', [now('America/Lima')->toDateString()])->first();

        return ['n' => (int) $r->n, 'vencidos' => (int) $r->vencidos, 'vence' => $r->vence];
    }

    private static function hora(?string $fecha): ?string
    {
        return $fecha ? Carbon::parse($fecha)->toIso8601String() : null;
    }
}
