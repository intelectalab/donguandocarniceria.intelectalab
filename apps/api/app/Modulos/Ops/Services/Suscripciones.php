<?php

namespace App\Modulos\Ops\Services;

use App\Support\Paginas;
use App\Support\RuleError;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * SUS-11 Suscripciones de clientes y OPS-04 Suspender o reactivar.
 *  - RN-SUS-04: solo las transiciones válidas; CANCELLED es final. Todo cambio deja su evento con quién y motivo.
 *  - Efecto (RN-SUS-07): SUSPENDED corta el acceso de la empresa (tenants.status, lo revisa cada petición);
 *    READ_ONLY y CANCELLED la dejan en solo lectura (middleware «suscripcion»); TRIAL, ACTIVE y PAST_DUE operan normal.
 *  - RN-SUS-15: la prueba se extiende sin pasar sus_trial_max_days en total.
 */
final class Suscripciones
{
    /** RN-SUS-04 */
    public const TRANSICIONES = [
        'TRIAL' => ['ACTIVE', 'READ_ONLY', 'SUSPENDED', 'CANCELLED'],
        'ACTIVE' => ['PAST_DUE', 'SUSPENDED', 'CANCELLED'],
        'PAST_DUE' => ['ACTIVE', 'READ_ONLY', 'SUSPENDED', 'CANCELLED'],
        'READ_ONLY' => ['ACTIVE', 'SUSPENDED', 'CANCELLED'],
        'SUSPENDED' => ['ACTIVE', 'READ_ONLY', 'CANCELLED'],
        'CANCELLED' => [],
    ];

    /** Qué ve la empresa en cada estado (para la confirmación de la consola). */
    /** OPS-04: tipo de motivo del cambio de estado (queda en el evento y en la bitácora). */
    public const CATEGORIAS_MOTIVO = ['PAYMENT' => 'Pago / mora', 'PROHIBITED_USE' => 'Uso prohibido', 'CUSTOMER_REQUEST' => 'Pedido del cliente', 'OTHER' => 'Otro'];

    /** Roles de la empresa que reciben el aviso del cambio de estado. */
    private const ROLES_AVISO = ['ADMIN_SISTEMA', 'GERENTE'];

    public const EFECTO = [
        'TRIAL' => 'Opera normal mientras dura la prueba.',
        'ACTIVE' => 'Opera normal.',
        'PAST_DUE' => 'Opera normal, con el aviso de deuda.',
        'READ_ONLY' => 'Solo lectura: puede consultar, exportar y pagar, pero no registrar pedidos, comprobantes, cobros ni movimientos.',
        'SUSPENDED' => 'Suspensión total: nadie de la empresa puede ingresar hasta que se reactive.',
        'CANCELLED' => 'Cancelada: queda en solo lectura con sus datos guardados; no vuelve atrás.',
    ];

    public static function lista(): array
    {
        $empresas = collect(Empresas::lista())->keyBy('id');

        return DB::table('subscriptions as s')->join('tenants as t', 't.id', '=', 's.tenant_id')
            ->leftJoin('saas_plan_versions as v', 'v.id', '=', 's.plan_version_id')
            ->orderByRaw("s.status = 'CANCELLED'")->orderByDesc('s.status_changed_at')
            ->get(['s.*', 't.short', 't.name as tenant_name', 't.ruc', 'v.version', 'v.name as plan_name', 'v.price_pen'])
            ->map(fn ($s) => [
                'id' => $s->id, 'tenant_id' => $s->tenant_id, 'short' => $s->short, 'tenant_name' => $s->tenant_name, 'ruc' => $s->ruc,
                'plan_code' => $s->plan_code, 'plan_name' => $s->plan_name ?? $s->plan_code, 'version' => $s->version,
                'status' => $s->status, 'status_name' => Empresas::ESTADOS[$s->status],
                'days_in_status' => (int) now()->startOfDay()->diffInDays(Carbon::parse($s->status_changed_at)->startOfDay(), true),
                'trial_ends_at' => $s->trial_ends_at, 'trial_days_granted' => $s->trial_days_granted,
                'discount_pct' => (float) $s->discount_pct, 'discount_reason' => $s->discount_reason,
                'mrr' => self::mrr($s), 'uso' => $empresas[$s->tenant_id]['uso'] ?? [], 'started_at' => $s->started_at,
                'transiciones' => self::TRANSICIONES[$s->status],
            ])
            ->concat(DB::table('tenants as t')->whereNotExists(fn ($q) => $q->from('subscriptions as s')->whereColumn('s.tenant_id', 't.id'))
                ->orderBy('t.short')->get(['t.id', 't.short', 't.name', 't.ruc', 't.created_at'])
                ->map(fn ($t) => [
                    'id' => null, 'tenant_id' => $t->id, 'short' => $t->short, 'tenant_name' => $t->name, 'ruc' => $t->ruc, 'plan_code' => 'PILOTO',
                    'plan_name' => 'Piloto', 'version' => null, 'status' => 'PILOT', 'status_name' => 'Piloto (sin suscripción)', 'days_in_status' => 0,
                    'trial_ends_at' => null, 'trial_days_granted' => 0, 'discount_pct' => 0.0, 'discount_reason' => null, 'mrr' => 0.0,
                    'uso' => $empresas[$t->id]['uso'] ?? [], 'started_at' => $t->created_at, 'transiciones' => [],
                ]))
            ->values()->all();
    }

    /**
     * SUS-11 «Nueva suscripción»: para una empresa piloto o con la suscripción cancelada (RN-SUS-03: una viva por empresa).
     * Nace en prueba con los días indicados (o activa si son 0) y sus módulos pasan a ser los del plan (RN-SUS-08).
     */
    public static function crear(array $d, array $quien): array
    {
        Consola::exigir($quien, 'plans.manage');
        $t = DB::table('tenants')->where('id', $d['tenant_id'])->first() ?? abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        if (DB::table('subscriptions')->where('tenant_id', $t->id)->where('status', '!=', 'CANCELLED')->exists()) {
            RuleError::fail('RN-SUS-03', "{$t->short} ya tiene una suscripción vigente: cambia su plan o su estado.");
        }
        $v = DB::table('saas_plan_versions')->where('plan_code', $d['plan_code'])->where('status', 'PUBLISHED')->first();
        if (! $v) {
            RuleError::fail('RN-SUS-05', 'Elige un plan publicado.');
        }
        $dias = (int) ($d['trial_days'] ?? $v->trial_days ?? 14);
        $tope = (int) Consola::param('sus_trial_max_days', 30);
        if ($dias < 0 || $dias > $tope) {
            RuleError::fail('RN-SUS-15', "La prueba dura entre 0 y {$tope} días.");
        }
        $estado = $dias > 0 ? 'TRIAL' : 'ACTIVE';
        $id = DB::transaction(function () use ($t, $v, $dias, $estado, $d, $quien) {
            $id = (string) \Ramsey\Uuid\Uuid::uuid4();
            DB::table('subscriptions')->insert([
                'id' => $id, 'tenant_id' => $t->id, 'plan_code' => $v->plan_code, 'plan_version_id' => $v->id, 'status' => $estado,
                'trial_ends_at' => $dias > 0 ? now()->addDays($dias)->endOfDay() : null, 'trial_days_granted' => $dias, 'started_at' => now(),
                'status_changed_at' => now(), 'created_by' => $quien['id'], 'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('subscription_events')->insert([
                'subscription_id' => $id, 'tenant_id' => $t->id, 'event' => 'CREATED', 'to_status' => $estado, 'reason' => mb_substr($d['reason'], 0, 300),
                'actor_type' => 'PLATFORM_USER', 'actor_id' => $quien['id'], 'actor_name' => $quien['full_name'],
                'detail' => json_encode(['plan' => $v->plan_code, 'trial_days' => $dias]), 'occurred_at' => now(),
            ]);
            \App\Modulos\Sus\Services\ModulosDelPlan::sincronizar($t->id, $quien['full_name']);
            Consola::bitacora('SUBSCRIPTION_CREATED', $quien, ['tenant' => $t->id, 'entity' => 'subscriptions', 'entity_id' => $id, 'reason' => $d['reason'],
                'detail' => ['plan' => $v->plan_code, 'trial_days' => $dias]]);

            return $id;
        });

        return self::detalle($id);
    }

    public static function detalle(string $id): array
    {
        $fila = collect(self::lista())->firstWhere('id', $id);
        if (! $fila) {
            abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        }

        $s = DB::table('subscriptions as s')->leftJoin('saas_plan_versions as v', 'v.id', '=', 's.plan_version_id')->where('s.id', $id)->first(['s.*', 'v.price_pen']);
        $deuda = (float) DB::table('saas_invoices')->where('tenant_id', $s->tenant_id)->where('status', 'ISSUED')->where('doc_type', '!=', 'CREDIT_NOTE')
            ->where('payment_status', 'UNPAID')->sum('total');
        $tarjeta = DB::table('saas_payment_methods')->where('tenant_id', $s->tenant_id)->where('active', true)->first(['brand', 'last4', 'auto_pay']);
        $previo = \App\Support\TenantContext::tenant();
        \App\Support\TenantContext::set(\App\Support\TenantContext::find($s->tenant_id));
        try {
            $limites = \App\Modulos\Sus\Services\Suscripcion::medir();
        } finally {
            $previo ? \App\Support\TenantContext::set($previo) : \App\Support\TenantContext::platform();
        }

        return $fila + [
            'precio' => $s->price_pen !== null ? (float) $s->price_pen : null,
            'periodo' => ['inicio' => now('America/Lima')->startOfMonth()->toDateString(), 'fin' => now('America/Lima')->endOfMonth()->toDateString()],
            'deuda' => round($deuda, 2),
            'tarjeta' => $tarjeta ? "{$tarjeta->brand} ···· {$tarjeta->last4}".($tarjeta->auto_pay ? ' · cobro automático' : '') : null,
            'limites' => $limites,
            'historial' => DB::table('subscription_events')->where('subscription_id', $id)->orderByDesc('occurred_at')
                ->get(['event', 'from_status', 'to_status', 'reason', 'actor_name', 'actor_type', 'occurred_at', 'detail']),
            'efectos' => self::EFECTO,
            // OPS-04: días de mora (desde el vencimiento del comprobante impago más antiguo) y a cuántos se avisará.
            'dias_mora' => ($v = DB::table('saas_invoices')->where('tenant_id', $s->tenant_id)->where('status', 'ISSUED')->where('doc_type', '!=', 'CREDIT_NOTE')
                ->where('payment_status', 'UNPAID')->min('due_date')) ? max(0, (int) Carbon::parse($v)->diffInDays(now('America/Lima')->startOfDay(), false)) : 0,
            'admins_a_avisar' => self::enEmpresa($s->tenant_id, fn () => self::adminsDeLaEmpresa()->count()),
            'categorias_motivo' => self::CATEGORIAS_MOTIVO,
        ];
    }

    /** Cambio de estado con motivo (SUS-11 y OPS-04). */
    public static function cambiarEstado(string $id, string $nuevo, string $motivo, array $quien, ?string $categoria = null): array
    {
        Consola::exigir($quien, 'tenant.status');
        if ($categoria !== null && ! isset(self::CATEGORIAS_MOTIVO[$categoria])) {
            RuleError::fail('RN-OPS-07', 'Tipo de motivo no válido.');
        }

        $r = DB::transaction(function () use ($id, $nuevo, $motivo, $quien, $categoria) {
            $s = DB::table('subscriptions')->where('id', $id)->lockForUpdate()->first();
            if (! $s) {
                abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
            }
            if (! in_array($nuevo, self::TRANSICIONES[$s->status], true)) {
                RuleError::fail('RN-SUS-04', 'No se puede pasar de «'.Empresas::ESTADOS[$s->status].'» a «'.Empresas::ESTADOS[$nuevo].'».'
                    .($s->status === 'CANCELLED' ? ' Una suscripción cancelada es final.' : ''));
            }
            DB::table('subscriptions')->where('id', $id)->update([
                'status' => $nuevo, 'status_changed_at' => now(), 'cancelled_at' => $nuevo === 'CANCELLED' ? now() : $s->cancelled_at, 'updated_at' => now(),
            ]);
            // El acceso de la empresa: solo la suspensión lo corta del todo.
            DB::select('SELECT platform_set_tenant_status(?, ?, ?)', [$s->tenant_id, $nuevo === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE', $quien['id']]);
            self::evento($s, 'STATUS_CHANGED', $motivo, $quien, ['from' => $s->status, 'to' => $nuevo, 'category' => $categoria]);
            Consola::bitacora($nuevo === 'SUSPENDED' ? 'TENANT_SUSPENDED' : ($s->status === 'SUSPENDED' ? 'TENANT_REACTIVATED' : 'SUBSCRIPTION_STATUS'), $quien,
                ['tenant' => $s->tenant_id, 'entity' => 'subscriptions', 'entity_id' => $id, 'reason' => $motivo,
                    'detail' => ['from' => $s->status, 'to' => $nuevo, 'category' => $categoria]]);

            return ['tenant' => $s->tenant_id, 'from' => $s->status];
        });
        // RN-OPS-07: aviso en la campana a quienes administran la empresa, con el motivo y lo que cambia para ellos.
        if (in_array($nuevo, ['READ_ONLY', 'SUSPENDED', 'CANCELLED'], true) || ($nuevo === 'ACTIVE' && in_array($r['from'], ['READ_ONLY', 'SUSPENDED'], true))) {
            $titulo = ['READ_ONLY' => 'Tu cuenta GestionCarnica está en solo lectura', 'SUSPENDED' => 'Tu cuenta GestionCarnica fue suspendida',
                'ACTIVE' => 'Tu cuenta GestionCarnica fue reactivada', 'CANCELLED' => 'Tu suscripción a GestionCarnica fue cancelada'][$nuevo];
            self::enEmpresa($r['tenant'], function () use ($titulo, $motivo, $nuevo) {
                $filas = self::adminsDeLaEmpresa()->map(fn ($u) => ['user_id' => $u, 'module' => 'SUS', 'tone' => $nuevo === 'ACTIVE' ? 'ok' : 'bad', 'at' => now(),
                    'title' => $titulo, 'body' => mb_substr(rtrim($motivo, '. ').'. '.self::EFECTO[$nuevo], 0, 240), 'ref' => json_encode(['href' => '/suscripcion'])])->all();
                if ($filas) {
                    DB::table('notifications')->insert($filas);
                }
            });
        }

        return self::detalle($id);
    }

    /**
     * OPS-04 «Cambios de estado de todas las empresas»: quién cambió qué, cuándo y por qué, con buscador y filtros.
     */
    public static function cambiosDeEstado(array $f): array
    {
        $q = DB::table('subscription_events as e')->join('tenants as t', 't.id', '=', 'e.tenant_id')->where('e.event', 'STATUS_CHANGED')
            ->select('e.id', 'e.tenant_id', 't.short as tenant_short', 'e.from_status', 'e.to_status', 'e.reason', 'e.actor_type', 'e.actor_name', 'e.detail', 'e.occurred_at');
        foreach (['tenant' => 'e.tenant_id', 'to_status' => 'e.to_status'] as $k => $col) {
            if (! empty($f[$k])) {
                $q->where($col, $f[$k]);
            }
        }
        if (! empty($f['category'])) {
            $q->whereRaw("e.detail->>'category' = ?", [$f['category']]);
        }
        if (! empty($f['search'])) {
            $texto = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower(trim($f['search']))).'%';
            $q->where(fn ($w) => $w->whereRaw('lower(t.short) LIKE ?', [$texto])->orWhereRaw('lower(e.reason) LIKE ?', [$texto])->orWhereRaw('lower(e.actor_name) LIKE ?', [$texto]));
        }
        Paginas::ordenar($q, ['occurred_at' => 'e.occurred_at', 'tenant_short' => 't.short', 'to_status' => 'e.to_status', 'actor_name' => 'e.actor_name'], 'e.id', $f + ['sort' => $f['sort'] ?? '-occurred_at']);

        return Paginas::de($q, function ($e) {
            $d = json_decode((string) $e->detail, true) ?: [];

            return ['id' => $e->id, 'tenant_id' => $e->tenant_id, 'tenant_short' => $e->tenant_short, 'from_status' => $e->from_status, 'to_status' => $e->to_status,
                'from_name' => $e->from_status ? (Empresas::ESTADOS[$e->from_status] ?? $e->from_status) : null, 'to_name' => Empresas::ESTADOS[$e->to_status] ?? $e->to_status,
                'reason' => $e->reason, 'category' => $d['category'] ?? null, 'category_name' => isset($d['category']) ? (self::CATEGORIAS_MOTIVO[$d['category']] ?? null) : null,
                'actor_name' => $e->actor_name ?: ($e->actor_type === 'SYSTEM' ? 'Sistema' : $e->actor_type), 'occurred_at' => $e->occurred_at];
        }, $f) + ['empresas' => DB::table('tenants')->orderBy('short')->get(['id', 'short']), 'estados' => Empresas::ESTADOS, 'categorias' => self::CATEGORIAS_MOTIVO];
    }

    /** Usuarios activos de la empresa (contexto ya puesto) con rol de administración o gerencia. */
    private static function adminsDeLaEmpresa(): \Illuminate\Support\Collection
    {
        return DB::table('user_roles')->join('roles', 'roles.id', '=', 'user_roles.role_id')->join('users', 'users.id', '=', 'user_roles.user_id')
            ->where('users.status', 'ACTIVE')->whereIn('roles.code', self::ROLES_AVISO)->where(fn ($w) => $w->whereNull('users.user_type')->orWhere('users.user_type', '!=', Accesos::TIPO_USUARIO))
            ->distinct()->pluck('users.id');
    }

    private static function enEmpresa(string $tenant, \Closure $fn): mixed
    {
        $previo = \App\Support\TenantContext::tenant();
        \App\Support\TenantContext::set(\App\Support\TenantContext::find($tenant));
        try {
            return $fn();
        } finally {
            $previo ? \App\Support\TenantContext::set($previo) : \App\Support\TenantContext::platform();
        }
    }

    /** RN-SUS-15: más días de prueba, sin pasar el tope en total. */
    public static function extenderPrueba(string $id, int $dias, string $motivo, array $quien): array
    {
        Consola::exigir($quien, 'plans.manage');
        $s = self::buscar($id);
        if ($s->status !== 'TRIAL') {
            RuleError::fail('RN-SUS-15', 'Solo se extiende una suscripción en prueba.');
        }
        $tope = (int) Consola::param('sus_trial_max_days', 30);
        if ($s->trial_days_granted + $dias > $tope) {
            RuleError::fail('RN-SUS-15', "La prueba no puede pasar de {$tope} días en total: ya tiene {$s->trial_days_granted} y quedan ".max(0, $tope - $s->trial_days_granted).'.');
        }
        $fin = Carbon::parse($s->trial_ends_at)->addDays($dias);
        DB::table('subscriptions')->where('id', $id)->update(['trial_ends_at' => $fin, 'trial_days_granted' => $s->trial_days_granted + $dias, 'updated_at' => now()]);
        self::evento($s, 'TRIAL_EXTENDED', $motivo, $quien, ['dias' => $dias, 'hasta' => $fin->toIso8601String()]);
        Consola::bitacora('TRIAL_EXTENDED', $quien, ['tenant' => $s->tenant_id, 'entity' => 'subscriptions', 'entity_id' => $id, 'reason' => $motivo, 'detail' => ['dias' => $dias]]);

        return self::detalle($id);
    }

    /** Descuento pactado sobre la cuota (entra al MRR). */
    public static function descuento(string $id, float $pct, string $motivo, array $quien): array
    {
        Consola::exigir($quien, 'plans.manage');
        $s = self::buscar($id);
        if ($s->status === 'CANCELLED') {
            RuleError::fail('RN-SUS-04', 'Una suscripción cancelada no cambia.');
        }
        DB::table('subscriptions')->where('id', $id)->update(['discount_pct' => $pct, 'discount_reason' => $pct > 0 ? $motivo : null, 'updated_at' => now()]);
        self::evento($s, 'DISCOUNT', $motivo, $quien, ['antes' => (float) $s->discount_pct, 'despues' => $pct]);
        Consola::bitacora('SUBSCRIPTION_DISCOUNT', $quien, ['tenant' => $s->tenant_id, 'entity' => 'subscriptions', 'entity_id' => $id, 'reason' => $motivo, 'detail' => ['pct' => $pct]]);

        return self::detalle($id);
    }

    /** MRR de la suscripción: cuota mensual después del descuento, sin IGV, solo si está activa o con deuda (KPI-OPS-01). */
    public static function mrr(object $s): float
    {
        if (! in_array($s->status, ['ACTIVE', 'PAST_DUE'], true)) {
            return 0.0;
        }
        $precio = $s->price_pen ?? DB::table('saas_plan_versions')->where('id', $s->plan_version_id)->value('price_pen')
            ?? DB::table('saas_plans')->where('code', $s->plan_code)->value('price_pen');

        return round((float) $precio * (1 - ((float) ($s->discount_pct ?? 0)) / 100), 2);
    }

    private static function buscar(string $id): object
    {
        $s = DB::table('subscriptions')->where('id', $id)->first();
        if (! $s) {
            abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        }

        return $s;
    }

    private static function evento(object $s, string $evento, string $motivo, array $quien, array $detalle): void
    {
        DB::table('subscription_events')->insert([
            'subscription_id' => $s->id, 'tenant_id' => $s->tenant_id, 'event' => $evento,
            'from_status' => $detalle['from'] ?? $s->status, 'to_status' => $detalle['to'] ?? $s->status, 'reason' => mb_substr($motivo, 0, 300),
            'actor_type' => 'PLATFORM_USER', 'actor_id' => $quien['id'], 'actor_name' => $quien['full_name'], 'detail' => json_encode($detalle), 'occurred_at' => now(),
        ]);
    }
}
