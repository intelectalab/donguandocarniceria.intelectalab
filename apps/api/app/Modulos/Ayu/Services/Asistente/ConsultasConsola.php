<?php

namespace App\Modulos\Ayu\Services\Asistente;

use App\Modulos\Caj\Services\Base as Caj;
use App\Modulos\Ops\Services\Incidentes;
use App\Modulos\Ops\Services\Tickets;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Consultas del ayudante en la consola de Intelectalab. Corren con la sesión de la consola (app.platform): solo ven
 * datos de control (empresas, suscripciones, tickets, accesos, incidentes, salud y facturación del servicio), nunca los
 * datos de negocio de las empresas. Todas son de solo lectura; todos los roles de la consola ven estas pantallas.
 */
final class ConsultasConsola
{
    private const ESTADOS_SUSCRIPCION = ['TRIAL' => 'En prueba', 'ACTIVE' => 'Activa', 'PAST_DUE' => 'Con deuda', 'READ_ONLY' => 'Solo lectura',
        'SUSPENDED' => 'Suspendida', 'CANCELLED' => 'Cancelada'];

    /** @return Consulta[] */
    public static function todas(): array
    {
        return [
            new Consulta('tickets', 'Tickets abiertos', ['tickets', 'ticket', 'tickets abiertos', 'soporte pendiente', 'sin responder', 'casos'],
                ['¿Cuántos tickets hay abiertos?'], null, fn () => self::tickets()),
            new Consulta('pruebas', 'Pruebas por vencer', ['pruebas', 'prueba', 'trial', 'por vencer', 'periodo de prueba', 'vence la prueba'],
                ['¿Qué pruebas vencen esta semana?'], null, fn () => self::pruebas()),
            new Consulta('mora', 'Empresas con deuda', ['mora', 'deuda', 'deben', 'morosos', 'morosas', 'atrasadas', 'suspendidas', 'solo lectura'],
                ['¿Qué empresas están en mora?'], null, fn () => self::mora()),
            new Consulta('facturas', 'Facturas del servicio por cobrar', ['facturas', 'por cobrar', 'sin pagar', 'impagas', 'cobrar', 'facturacion'],
                ['¿Cuánto falta cobrar a las empresas?'], null, fn () => self::facturas()),
            new Consulta('suscripciones', 'Suscripciones', ['suscripciones', 'clientes activos', 'cuantas empresas', 'empresas activas', '~empresas'],
                ['¿Cuántas empresas tenemos activas?'], null, fn () => self::suscripciones()),
            new Consulta('nuevas', 'Empresas nuevas', ['nuevas', 'nuevos clientes', 'empresas nuevas', 'altas', 'se registraron', 'este mes'],
                ['¿Qué empresas son nuevas este mes?'], null, fn () => self::nuevas()),
            new Consulta('salud', 'Empresas en riesgo', ['salud', 'riesgo', 'en riesgo', 'criticas', 'critico', 'abandono'],
                ['¿Qué empresas están en riesgo?'], null, fn () => self::salud()),
            new Consulta('accesos', 'Accesos de soporte', ['accesos', 'acceso de soporte', 'accesos vigentes', 'entrar a una empresa', 'accesos pendientes'],
                ['¿Qué accesos de soporte están vigentes?'], null, fn () => self::accesos()),
            new Consulta('incidentes', 'Incidentes abiertos', ['incidentes', 'incidente', 'caida', 'caido', 'falla', 'fallas'],
                ['¿Hay incidentes abiertos?'], null, fn () => self::incidentes()),
            new Consulta('empresa', 'Datos de una empresa', ['datos de', 'ficha de', 'empresa', 'como esta', 'plan de', 'contacto de'],
                ['¿Cómo está la empresa Don Guando?'], null, fn (array $p) => self::empresa($p['nombre']), necesita: 'nombre'),
        ];
    }

    private static function soles(float $n): string
    {
        return Caj::soles($n);
    }

    private static function fecha(?string $f): string
    {
        return $f ? CarbonImmutable::parse($f)->setTimezone('America/Lima')->format('d/m/Y') : '';
    }

    private static function plural(int $n, string $uno, string $varios): string
    {
        return $n === 1 ? "1 {$uno}" : "{$n} {$varios}";
    }

    private static function ficha(string $tenant): string
    {
        return '/consola/empresas/ficha?id='.$tenant;
    }

    /** La suscripción vigente de cada empresa (la más reciente que no está cancelada, o la última). */
    private static function vigentes()
    {
        return DB::table('subscriptions as s')->join('tenants as t', 't.id', '=', 's.tenant_id')
            ->whereRaw("s.id = (select x.id from subscriptions x where x.tenant_id = s.tenant_id order by x.status = 'CANCELLED', x.started_at desc limit 1)");
    }

    private static function tickets(): array
    {
        $abiertos = DB::table('support_tickets as k')->join('tenants as t', 't.id', '=', 'k.tenant_id')->whereIn('k.status', ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER']);
        $n = (clone $abiertos)->count();
        $vencidos = (clone $abiertos)->whereNull('k.first_response_at')->where('k.first_response_due_at', '<', now())->count();
        $filas = $abiertos->orderByRaw("CASE k.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END")->orderBy('k.opened_at')->limit(6)
            ->get(['k.id', 'k.number', 'k.subject', 'k.priority', 'k.first_response_at', 'k.first_response_due_at', 't.short as empresa'])
            ->map(fn ($k) => Asistente::fila("{$k->number} · {$k->empresa}", mb_strimwidth((string) $k->subject, 0, 70, '…'), Tickets::PRIORIDADES[$k->priority] ?? $k->priority,
                ! $k->first_response_at && $k->first_response_due_at && CarbonImmutable::parse($k->first_response_due_at)->isPast() ? 'peligro' : ($k->priority === 'URGENT' || $k->priority === 'HIGH' ? 'alerta' : 'info'),
                '/consola/tickets?ticket='.$k->id))->all();

        return Asistente::tarjeta('Tickets abiertos', $n ? self::plural($n, 'ticket abierto', 'tickets abiertos').($vencidos ? ', '.self::plural($vencidos, 'sin primera respuesta a tiempo', 'sin primera respuesta a tiempo') : '').'.'
            : 'No hay tickets abiertos.', $filas, '/consola/tickets', 'Abrir la bandeja de tickets');
    }

    private static function pruebas(): array
    {
        $filas = self::vigentes()->where('s.status', 'TRIAL')->where('s.trial_ends_at', '<=', now()->addDays(7))->orderBy('s.trial_ends_at')->limit(8)
            ->get(['t.id', 't.short', 't.name', 's.plan_code', 's.trial_ends_at']);

        return Asistente::tarjeta('Pruebas por vencer', $filas->isEmpty() ? 'Ninguna prueba vence en los próximos 7 días.' : self::plural($filas->count(), 'prueba vence', 'pruebas vencen').' en los próximos 7 días.',
            $filas->map(fn ($s) => Asistente::fila($s->short ?: $s->name, "Plan {$s->plan_code}", self::fecha($s->trial_ends_at),
                CarbonImmutable::parse($s->trial_ends_at)->isPast() ? 'peligro' : 'alerta', self::ficha($s->id)))->all(), '/consola/suscripciones', 'Ver las suscripciones');
    }

    private static function mora(): array
    {
        $filas = self::vigentes()->whereIn('s.status', ['PAST_DUE', 'READ_ONLY', 'SUSPENDED'])->orderByRaw("CASE s.status WHEN 'SUSPENDED' THEN 0 WHEN 'READ_ONLY' THEN 1 ELSE 2 END")
            ->limit(8)->get(['t.id', 't.short', 't.name', 's.status', 's.grace_until',
                DB::raw("(select coalesce(sum(i.total), 0) from saas_invoices i where i.tenant_id = t.id and i.status = 'ISSUED' and i.payment_status = 'UNPAID') as deuda")]);

        return Asistente::tarjeta('Empresas con deuda', $filas->isEmpty() ? 'Ninguna empresa está en mora.' : self::plural($filas->count(), 'empresa', 'empresas').' con la suscripción afectada por deuda.',
            $filas->map(fn ($s) => Asistente::fila($s->short ?: $s->name, self::ESTADOS_SUSCRIPCION[$s->status].($s->grace_until ? ' · prórroga hasta '.self::fecha($s->grace_until) : ''),
                self::soles((float) $s->deuda), $s->status === 'PAST_DUE' ? 'alerta' : 'peligro', self::ficha($s->id)))->all(), '/consola/mora', 'Abrir Mora');
    }

    private static function facturas(): array
    {
        $q = DB::table('saas_invoices as i')->where('i.status', 'ISSUED')->where('i.payment_status', 'UNPAID');
        $t = (clone $q)->selectRaw('count(*) as n, coalesce(sum(total), 0) as total, coalesce(sum(total) filter (where due_date < current_date), 0) as vencido,
            count(*) filter (where due_date < current_date) as nv')->first();
        $filas = [
            Asistente::fila('Vencido', self::plural((int) $t->nv, 'comprobante', 'comprobantes'), self::soles((float) $t->vencido), $t->vencido > 0 ? 'peligro' : 'ok'),
            Asistente::fila('Por vencer', self::plural((int) $t->n - (int) $t->nv, 'comprobante', 'comprobantes'), self::soles((float) $t->total - (float) $t->vencido), 'info'),
        ];

        return Asistente::tarjeta('Facturas del servicio por cobrar', $t->n ? 'Por cobrar: '.self::soles((float) $t->total).'.' : 'Todas las facturas emitidas están cobradas.',
            $t->n ? $filas : [], '/consola/cobros', 'Abrir Cobros y conciliación');
    }

    private static function suscripciones(): array
    {
        $por = self::vigentes()->groupBy('s.status')->selectRaw('s.status, count(*) as n')->pluck('n', 'status');

        return Asistente::tarjeta('Suscripciones', 'Empresas por estado de su suscripción.',
            collect(self::ESTADOS_SUSCRIPCION)->filter(fn ($n, $s) => isset($por[$s]))
                ->map(fn ($n, $s) => Asistente::fila($n, null, (string) $por[$s], match ($s) { 'ACTIVE' => 'ok', 'TRIAL' => 'info', 'PAST_DUE' => 'alerta', default => 'peligro' }))->values()->all(),
            '/consola/suscripciones', 'Ver las suscripciones');
    }

    private static function nuevas(): array
    {
        $filas = DB::table('tenants as t')->where('t.created_at', '>=', now()->subDays(30))->orderByDesc('t.created_at')->limit(8)
            ->get(['t.id', 't.short', 't.name', 't.plan', 't.created_at']);

        return Asistente::tarjeta('Empresas nuevas', $filas->isEmpty() ? 'No hay empresas nuevas en los últimos 30 días.' : self::plural($filas->count(), 'empresa nueva', 'empresas nuevas').' en los últimos 30 días.',
            $filas->map(fn ($t) => Asistente::fila($t->short ?: $t->name, $t->plan ? "Plan {$t->plan}" : null, self::fecha($t->created_at), 'info', self::ficha($t->id)))->all(),
            '/consola/registros', 'Ver registros y demos');
    }

    private static function salud(): array
    {
        $filas = DB::table('tenant_health_snapshots as h')->join('tenants as t', 't.id', '=', 'h.tenant_id')
            ->whereRaw('h.id = (select x.id from tenant_health_snapshots x where x.tenant_id = h.tenant_id order by x.day desc, x.taken_at desc limit 1)')
            ->whereIn('h.level', ['AT_RISK', 'CRITICAL'])->orderBy('h.score')->limit(8)->get(['t.id', 't.short', 't.name', 'h.score', 'h.level', 'h.day']);

        return Asistente::tarjeta('Empresas en riesgo', $filas->isEmpty() ? 'Ninguna empresa está en riesgo según la última medición de salud.' : self::plural($filas->count(), 'empresa', 'empresas').' en riesgo o críticas.',
            $filas->map(fn ($h) => Asistente::fila($h->short ?: $h->name, ($h->level === 'CRITICAL' ? 'Crítica' : 'En riesgo').' · medida el '.self::fecha($h->day),
                "{$h->score} pts", $h->level === 'CRITICAL' ? 'peligro' : 'alerta', self::ficha($h->id)))->all(), '/consola/empresas', 'Ver las empresas');
    }

    private static function accesos(): array
    {
        $filas = DB::table('support_accesses as a')->join('tenants as t', 't.id', '=', 'a.tenant_id')
            ->where(fn ($w) => $w->where('a.status', 'PENDING')->orWhere(fn ($x) => $x->where('a.status', 'ACTIVE')->where('a.expires_at', '>', now())))
            ->orderByRaw("a.status = 'PENDING' desc")->orderBy('a.expires_at')->limit(8)
            ->get(['t.short', 't.name', 'a.status', 'a.level', 'a.platform_user_name', 'a.expires_at']);

        return Asistente::tarjeta('Accesos de soporte', $filas->isEmpty() ? 'No hay accesos de soporte vigentes ni pendientes.' : null,
            $filas->map(fn ($a) => Asistente::fila(($a->short ?: $a->name).' · '.($a->level === 'RO' ? 'solo lectura' : 'lectura y escritura'),
                $a->platform_user_name.($a->status === 'ACTIVE' ? ' · vence '.CarbonImmutable::parse($a->expires_at)->setTimezone('America/Lima')->format('d/m H:i') : ''),
                $a->status === 'PENDING' ? 'Por aprobar' : 'Vigente', $a->status === 'PENDING' ? 'alerta' : 'ok', '/consola/accesos'))->all(), '/consola/accesos', 'Abrir Accesos de soporte');
    }

    private static function incidentes(): array
    {
        $filas = DB::table('platform_incidents')->where('status', '<>', 'RESOLVED')->orderBy('severity')->orderBy('started_at')->limit(6)
            ->get(['number', 'title', 'severity', 'status', 'started_at']);
        $estados = ['INVESTIGATING' => 'Investigando', 'IDENTIFIED' => 'Identificado', 'MONITORING' => 'En observación'];

        return Asistente::tarjeta('Incidentes abiertos', $filas->isEmpty() ? 'No hay incidentes abiertos.' : null,
            $filas->map(fn ($i) => Asistente::fila("{$i->number} · {$i->title}", ($estados[$i->status] ?? $i->status).' · desde '.self::fecha($i->started_at),
                Incidentes::SEVERIDADES[$i->severity] ?? $i->severity, in_array($i->severity, ['SEV1', 'SEV2'], true) ? 'peligro' : 'alerta', '/consola/incidentes'))->all(),
            '/consola/incidentes', 'Abrir Incidentes');
    }

    private static function empresa(?string $nombre): array
    {
        $limpio = $nombre !== null ? MotorDeReglas::normalizar($nombre) : '';
        if (mb_strlen(str_replace(' ', '', $limpio)) < 2) {
            return Asistente::tarjeta('Datos de una empresa', 'Escribe el nombre de la empresa, por ejemplo: «¿Cómo está la empresa Don Guando?».');
        }
        $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $limpio).'%';
        // Con o sin suscripción (una empresa piloto no tiene).
        $filas = DB::table('tenants as t')
            ->leftJoin('subscriptions as s', fn ($j) => $j->whereRaw("s.id = (select x.id from subscriptions x where x.tenant_id = t.id order by x.status = 'CANCELLED', x.started_at desc limit 1)"))
            ->whereRaw("translate(lower(t.name || ' ' || coalesce(t.short, '') || ' ' || coalesce(t.ruc, '')), 'áéíóúüñ', 'aeiouun') like ?", [$like])
            ->orderBy('t.name')->limit(5)->get(['t.id', 't.name', 't.short', 't.ruc', 's.status', 's.plan_code', 't.contact_name', 't.contact_phone']);

        return Asistente::tarjeta('Datos de una empresa', $filas->isEmpty() ? "No encontré empresas con «{$nombre}»." : null,
            $filas->map(fn ($t) => Asistente::fila($t->short ?: $t->name, trim(($t->ruc ? "RUC {$t->ruc} · " : '').($t->plan_code ? "Plan {$t->plan_code}" : 'Sin suscripción').($t->contact_name ? " · {$t->contact_name}" : '')),
                $t->status ? (self::ESTADOS_SUSCRIPCION[$t->status] ?? $t->status) : 'Sin suscripción', match ($t->status) { 'ACTIVE' => 'ok', 'TRIAL' => 'info', 'PAST_DUE' => 'alerta', default => 'peligro' }, self::ficha($t->id)))->all(),
            '/consola/empresas', 'Ver las empresas');
    }
}
