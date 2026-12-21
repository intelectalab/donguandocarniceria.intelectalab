<?php

namespace App\Modulos\Sus\Services;

use App\Models\User;
use App\Modulos\Ops\Services\Consola;
use App\Modulos\Ops\Services\Empresas;
use App\Modulos\Ops\Services\Suscripciones;
use App\Support\Access;
use App\Support\Paginas;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * La suscripción de la empresa en contexto (SUS-01, SUS-04 a SUS-08) y el contrato de SUS para los demás módulos
 * (docs/contratos.md). La tabla subscriptions no tiene RLS: aquí siempre se filtra por la empresa del contexto.
 *  - RN-SUS-21: una empresa sin suscripción (piloto, interna) no tiene límites ni bloqueos.
 *  - RN-SUS-06: los 9 límites del plan contratado. Los que «bloquean» rechazan la alta que los pasa; los que «solo
 *    avisan» (por defecto pedidos del mes y almacenamiento) nunca bloquean. Avisos al 80 y 100 %, uno por mes y límite.
 *  - RN-SUS-17: cancelar al fin del período; los datos se conservan sus_data_retention_days.
 *  - RN-SUS-20: la tarjeta nunca llega al sistema: la pasarela la convierte en un token en el navegador.
 */
final class Suscripcion
{
    /** Límites que mide SUS: clave => [columna del plan, nombre, tipo por defecto (HARD bloquea, SOFT solo avisa)]. */
    public const LIMITES = [
        'users' => ['users_max', 'Usuarios del personal', 'HARD'],
        'companies' => ['companies_max', 'Empresas (RUC)', 'HARD'],
        'sites' => ['sites_max', 'Locales', 'HARD'],
        'brands' => ['brands_max', 'Marcas', 'HARD'],
        'orders_month' => ['orders_month_max', 'Pedidos del mes', 'SOFT'],
        'whatsapp' => ['whatsapp_max', 'Números de WhatsApp', 'HARD'],
        'tel_minutes' => ['tel_minutes_max', 'Minutos de telefonía del mes', 'HARD'],
        'api_calls_day' => ['api_calls_day_max', 'Llamadas de API del día', 'HARD'],
        'storage_gb' => ['storage_gb_max', 'Almacenamiento (GB)', 'SOFT'],
    ];

    /** Unidad para los textos: [singular, plural]. */
    public const UNIDAD = ['users' => ['usuario', 'usuarios'], 'companies' => ['empresa', 'empresas'], 'sites' => ['local', 'locales'], 'brands' => ['marca', 'marcas'],
        'orders_month' => ['pedido', 'pedidos'], 'whatsapp' => ['número', 'números'], 'tel_minutes' => ['minuto', 'minutos'], 'api_calls_day' => ['llamada', 'llamadas'],
        'storage_gb' => ['GB', 'GB']];

    /** SUS-07: motivos de la encuesta de cancelación (los del prototipo). */
    public const ENCUESTA = ['PRICE' => 'Precio', 'FEATURES' => 'Falta una función', 'CLOSING' => 'Cierre del negocio', 'COMPETITOR' => 'Otro sistema',
        'SUPPORT' => 'Soporte', 'OTHER' => 'Otro'];

    /** Motivos de versiones anteriores, para mostrar cancelaciones ya registradas. */
    public const ENCUESTA_ANTERIOR = ['MISSING' => 'Falta una función', 'HARD' => 'Es difícil de usar', 'OTHER_SYSTEM' => 'Otro sistema'];

    /* ------------------------------------------------------------------ contrato para otros módulos */

    /** La suscripción viva de la empresa en contexto, o null si opera sin suscripción (RN-SUS-21). */
    public static function vigente(): ?object
    {
        $tenant = TenantContext::id();
        if (! $tenant) {
            return null;
        }

        return DB::table('subscriptions')->where('tenant_id', $tenant)->orderByRaw("status = 'CANCELLED'")->orderByDesc('started_at')->first();
    }

    /** RN-SUS-07: ¿puede registrar? (no en solo lectura, suspendida ni cancelada). Sin suscripción, siempre. */
    public static function operativa(): bool
    {
        $s = self::vigente();

        return ! $s || ! in_array($s->status, ['READ_ONLY', 'SUSPENDED', 'CANCELLED'], true);
    }

    /** HARD (bloquea) o SOFT (solo avisa) para la versión del plan; sin versión, el tipo por defecto. */
    public static function tipo(string $clave, ?object $version = null): string
    {
        $t = $version ? (json_decode((string) ($version->limit_enforcement ?? '{}'), true) ?: []) : [];

        return in_array($t[$clave] ?? null, ['HARD', 'SOFT'], true) ? $t[$clave] : (self::LIMITES[$clave][2] ?? 'HARD');
    }

    /** RN-SUS-06: límite efectivo de una clave de LIMITES; null = sin límite. */
    public static function limite(string $clave): ?int
    {
        $s = self::vigente();
        if (! $s || $s->status === 'CANCELLED' || ! isset(self::LIMITES[$clave])) {
            return null;
        }
        $v = DB::table('saas_plan_versions')->where('id', $s->plan_version_id)->value(self::LIMITES[$clave][0]);
        if ($v === null) {
            return null;
        }
        // D-SUS-07: el del plan más los complementos de ese límite contratados.
        $extra = (int) DB::table('subscription_addons as x')->join('saas_addons as a', 'a.code', '=', 'x.addon_code')->where('x.subscription_id', $s->id)
            ->where('x.status', 'ACTIVE')->where('a.kind', 'LIMIT')->where('a.limit_key', $clave)->sum(DB::raw('x.quantity * a.unit_qty'));

        return (int) $v + $extra;
    }

    /** Uso actual de una clave de LIMITES en la empresa en contexto (el almacenamiento, en GB con un decimal). */
    public static function usado(string $clave): int|float
    {
        $mes = now('America/Lima')->startOfMonth()->utc();

        return match ($clave) {
            // Los usuarios técnicos del soporte y los del portal B2B no cuentan (RN-SUS-06).
            // Las invitaciones pendientes y los bloqueados por intentos también ocupan su lugar.
            'users' => DB::table('users')->whereIn('status', ['ACTIVE', 'INVITED', 'LOCKED'])->where(fn ($q) => $q->whereNull('user_type')->orWhereNotIn('user_type', ['PLATFORM_SUPPORT', 'B2B_CUSTOMER']))->count(),
            'brands' => DB::table('brands')->where('status', 'ACTIVE')->count(),
            'sites' => DB::table('establishments')->where('status', 'ACTIVE')->count(),
            'companies' => DB::table('companies')->where('status', 'ACTIVE')->count(),
            'orders_month' => DB::table('sales_orders')->where('status', '!=', 'DRAFT')->where('created_at', '>=', $mes)->count(),
            'whatsapp' => DB::table('messaging_channels')->where('kind', 'WHATSAPP')->where('status', 'ACTIVE')->count(),
            'tel_minutes' => (int) ceil((int) DB::table('tel_calls')->where('started_at', '>=', $mes)->sum('duration_seconds') / 60),
            'api_calls_day' => (int) DB::table('api_usage_daily')->where('environment', 'LIVE')->where('day', now('America/Lima')->toDateString())->sum('calls'),
            'storage_gb' => round((int) DB::table('file_attachments')->where('status', 'ACTIVE')->sum('size_bytes') / 1_000_000_000, 1),
            default => 0,
        };
    }

    /** RN-SUS-06: rechaza una alta que pasaría el límite, con el límite y el uso en el mensaje. */
    public static function exigirLimite(string $clave, int $agrega = 1): void
    {
        $limite = self::limite($clave);
        $s = self::vigente();
        if ($limite === null || self::tipo($clave, $s ? DB::table('saas_plan_versions')->where('id', $s->plan_version_id)->first() : null) === 'SOFT') {
            return; // sin límite, o un límite que solo avisa
        }
        $uso = self::usado($clave);
        if ($uso + $agrega > $limite) {
            RuleError::fail('RN-SUS-06', 'Tu plan permite '.$limite.' '.self::unidad($clave, $limite)." y ya tienes {$uso}. Cambia de plan o contrata un complemento para agregar más.");
        }
    }

    /** Los 9 límites de una versión de plan, con su valor (null = sin límite) y su tipo. */
    public static function limitesDe(object $v): array
    {
        return collect(self::LIMITES)->map(fn ($l, $k) => ['clave' => $k, 'nombre' => $l[1], 'valor' => $v->{$l[0]} !== null ? (int) $v->{$l[0]} : null,
            'tipo' => self::tipo($k, $v)])->values()->all();
    }

    /** Piloto: con su uso medido, qué planes publicados le alcanzan y, si no, en qué se pasa (solo los límites que bloquean). */
    private static function planesQueAlcanzan(array $uso): array
    {
        $porClave = collect($uso)->keyBy('clave');

        return DB::table('saas_plan_versions')->where('status', 'PUBLISHED')->orderBy('price_pen')->get()->map(function ($v) use ($porClave) {
            $pasa = [];
            foreach (self::LIMITES as $k => [$col, $nombre]) {
                if ($v->{$col} !== null && self::tipo($k, $v) === 'HARD' && ($porClave[$k]['usado'] ?? 0) > (int) $v->{$col}) {
                    $pasa[] = ['nombre' => $nombre, 'usado' => $porClave[$k]['usado'], 'limite' => (int) $v->{$col}];
                }
            }

            return ['plan' => $v->name, 'version' => $v->version, 'price_pen' => (float) $v->price_pen, 'alcanza' => ! $pasa, 'se_pasa' => $pasa];
        })->values()->all();
    }

    public static function unidad(string $clave, int|float $n): string
    {
        return (self::UNIDAD[$clave] ?? ['', ''])[abs($n) == 1 ? 0 : 1];
    }

    /**
     * Los 9 límites con su uso, lo del plan, lo de los complementos, el límite efectivo, el tipo y los avisos del mes.
     * Deja la medición del mes en usage_counters y avisa a la empresa la primera vez que pasa el 80 y el 100 %.
     */
    public static function medir(): array
    {
        $s = self::vigente();
        if (! $s || $s->status === 'CANCELLED') {
            return collect(self::LIMITES)->map(fn ($l, $k) => ['clave' => $k, 'nombre' => $l[1], 'usado' => self::usado($k), 'del_plan' => null, 'complementos' => 0,
                'limite' => null, 'tipo' => $l[2], 'pct' => null, 'avisos' => []])->values()->all();
        }
        $v = DB::table('saas_plan_versions')->where('id', $s->plan_version_id)->first();
        $extra = DB::table('subscription_addons as x')->join('saas_addons as a', 'a.code', '=', 'x.addon_code')->where('x.subscription_id', $s->id)
            ->where('x.status', 'ACTIVE')->where('a.kind', 'LIMIT')->selectRaw('a.limit_key, sum(x.quantity * a.unit_qty) AS n')->groupBy('a.limit_key')->pluck('n', 'limit_key');
        $periodo = now('America/Lima')->format('Y-m');
        $umbrales = array_map('intval', (array) Consola::param('sus_usage_alert_pcts', [80, 100]));
        $out = [];
        foreach (self::LIMITES as $k => [$col, $nombre]) {
            $delPlan = $v && $v->{$col} !== null ? (int) $v->{$col} : null;
            $comp = (int) ($extra[$k] ?? 0);
            $limite = $delPlan === null ? null : $delPlan + $comp;
            $usado = self::usado($k);
            $pct = $limite ? round($usado / $limite * 100, 1) : ($limite === 0 && $usado > 0 ? 100.0 : null);
            $c = DB::table('usage_counters')->where('tenant_id', $s->tenant_id)->where('period', $periodo)->where('limit_key', $k)->first();
            $avisos = $c ? (json_decode((string) $c->alerted_pcts, true) ?: []) : [];
            $nuevos = $pct === null ? [] : array_values(array_filter($umbrales, fn ($u) => $pct >= $u && ! in_array($u, $avisos, true)));
            $fila = ['used' => $usado, 'limit_value' => $limite, 'alerted_pcts' => json_encode(array_values(array_unique(array_merge($avisos, $nuevos)))), 'measured_at' => now()];
            $c ? DB::table('usage_counters')->where('id', $c->id)->update($fila)
                : DB::table('usage_counters')->insert($fila + ['tenant_id' => $s->tenant_id, 'period' => $periodo, 'limit_key' => $k]);
            if ($nuevos) {
                self::avisarUso($k, $nombre, max($nuevos), $usado, (int) $limite, self::tipo($k, $v));
            }
            $out[] = ['clave' => $k, 'nombre' => $nombre, 'usado' => $usado, 'del_plan' => $delPlan, 'complementos' => $comp, 'limite' => $limite,
                'tipo' => self::tipo($k, $v), 'pct' => $pct, 'avisos' => array_values(array_unique(array_merge($avisos, $nuevos)))];
        }

        return $out;
    }

    /** Aviso en la campana de la administración: llegó al 80 o al 100 % de un límite (una vez por mes y límite). */
    private static function avisarUso(string $clave, string $nombre, int $pct, int|float $usado, int $limite, string $tipo): void
    {
        $titulo = $pct >= 100 ? "Llegaste al límite de {$nombre}" : "Usas el {$pct} % de {$nombre}";
        $cuerpo = "{$usado} de {$limite} ".self::unidad($clave, $limite).' de tu plan. '.($tipo === 'HARD'
            ? ($pct >= 100 ? 'No podrás agregar más hasta cambiar de plan o contratar un complemento.' : 'Al llegar al 100 % no podrás agregar más.')
            : 'Este límite solo avisa: puedes seguir operando.');
        DB::table('notifications')->insert(['role' => 'ADMINISTRACION', 'module' => 'SUS', 'tone' => $pct >= 100 ? 'bad' : 'warn', 'severity' => $pct >= 100 ? 'CRITICAL' : 'WARNING',
            'type' => 'ALERTS', 'at' => now(), 'title' => mb_substr($titulo, 0, 120), 'body' => $cuerpo, 'ref' => json_encode(['href' => '/m/sus/sus-04'])]);
    }

    /* ------------------------------------------------------------------ SUS-01 y SUS-04 */

    public static function resumen(User $u): array
    {
        $s = self::vigente();
        if (! $s) {
            // Piloto (RN-SUS-21): sin plan ni cobros; se muestra el uso medido y qué planes le alcanzarían.
            $uso = self::medir();

            return ['sin_suscripcion' => true, 'uso' => $uso, 'planes_que_alcanzan' => self::planesQueAlcanzan($uso)];
        }
        $v = DB::table('saas_plan_versions')->where('id', $s->plan_version_id)->first();
        $mes = now()->startOfMonth();
        $catalogo = \App\Modulos\Ops\Services\Planes::modulos();
        $pendiente = $s->pending_plan_version_id ? DB::table('saas_plan_versions')->where('id', $s->pending_plan_version_id)->first(['name', 'version']) : null;

        return [
            'sin_suscripcion' => false,
            'id' => $s->id, 'status' => $s->status, 'status_name' => Empresas::ESTADOS[$s->status], 'efecto' => Suscripciones::EFECTO[$s->status],
            'plan_code' => $s->plan_code, 'plan_name' => $v->name ?? $s->plan_code, 'plan_version' => $v->version ?? null, 'plan_description' => $v->description ?? null,
            'price_pen' => $v && $v->price_pen !== null ? (float) $v->price_pen : null, 'discount_pct' => (float) ($s->discount_pct ?? 0),
            'cuota' => $v && $v->price_pen !== null ? round((float) $v->price_pen * (1 - (float) ($s->discount_pct ?? 0) / 100), 2) : null,
            'igv_rate' => (float) Consola::param('sus_igv_rate', 0.18),
            'started_at' => $s->started_at, 'trial_ends_at' => $s->trial_ends_at, 'proximo_cobro' => $s->status === 'TRIAL' ? null : now()->startOfMonth()->addMonth()->toDateString(),
            'cancel_at_period_end' => (bool) $s->cancel_at_period_end, 'cancel_effective_on' => $s->cancel_effective_on,
            'conservacion_hasta' => $s->status === 'CANCELLED' && $s->cancelled_at ? Carbon::parse($s->cancelled_at)->addDays((int) Consola::param('sus_data_retention_days', 90))->toDateString() : null,
            'uso' => self::medir(),
            // SUS-04: historial de 12 meses (la foto de uso de cada mes).
            'historial' => DB::table('tenant_usage_snapshots')->orderByDesc('period')->limit(12)->get(['period', 'users', 'brands', 'sites', 'users_limit', 'brands_limit', 'sites_limit']),
            'pedidos_mes' => DB::table('sales_orders')->where('status', '!=', 'DRAFT')->where('created_at', '>=', $mes)->count(),
            'estado_desde' => $s->status_changed_at,
            'datos_comprobante' => self::datosComprobante($s),
            'cancelacion' => self::resumenCancelacion($s, $v),
            'periodo' => ['inicio' => now('America/Lima')->startOfMonth()->toDateString(), 'fin' => now('America/Lima')->endOfMonth()->toDateString()],
            'dias_prueba' => $s->status === 'TRIAL' && $s->trial_ends_at
                ? max(0, (int) now('America/Lima')->startOfDay()->diffInDays(Carbon::parse($s->trial_ends_at)->timezone('America/Lima')->startOfDay(), false)) : null,
            'cambio_programado' => $pendiente ? ['plan' => $pendiente->name.' v'.$pendiente->version, 'desde' => $s->pending_from] : null,
            'complementos' => DB::table('subscription_addons as x')->join('saas_addons as a', 'a.code', '=', 'x.addon_code')->where('x.subscription_id', $s->id)
                ->where('x.status', 'ACTIVE')->orderBy('a.name')->get(['a.name', 'a.kind', 'x.quantity', 'x.unit_price', 'x.started_at'])
                ->map(fn ($c) => ['name' => $c->name, 'cantidad' => (int) $c->quantity, 'precio' => (float) $c->unit_price, 'al_mes' => round((int) $c->quantity * (float) $c->unit_price, 2),
                    'desde' => $c->started_at])->values(),
            'modulos' => collect(ModulosDelPlan::deseados($s))->map(fn ($o, $code) => ['code' => $code, 'name' => $catalogo[$code]['name'] ?? $code, 'origen' => $o,
                'origen_nombre' => ['CORE' => 'Núcleo', 'PLAN' => 'Del plan', 'ADDON' => 'Complemento'][$o] ?? $o])->sortBy('name')->values(),
            'deuda' => self::deuda(),
            'medio_pago' => self::medio(),
            'puede' => ['facturas' => self::puede($u, 'sus.invoice.view'), 'pagar' => self::puede($u, 'sus.payment_method.manage'), 'cancelar' => self::puede($u, 'sus.subscription.cancel'),
                'cambiar' => self::puede($u, 'sus.subscription.change_plan')],
        ];
    }

    /* ------------------------------------------------------------------ SUS-04 Uso del plan */

    /** Para el gráfico de 12 meses de SUS-04. */
    public const SERIES = ['orders_month' => 'Pedidos', 'users' => 'Usuarios', 'tel_minutes' => 'Minutos', 'storage_gb' => 'Almacenamiento'];

    public static function usoDelPlan(): array
    {
        $s = self::vigente();
        $limites = self::medir();
        $conLimite = array_values(array_filter($limites, fn ($l) => $l['pct'] !== null));
        usort($conLimite, fn ($a, $b) => $b['pct'] <=> $a['pct']);
        $top = $conLimite[0] ?? null;

        // 12 meses: pedidos y minutos se cuentan de sus tablas; usuarios, de la foto mensual; almacenamiento, de lo medido.
        $desde = now('America/Lima')->startOfMonth()->subMonths(11);
        $meses = collect(range(0, 11))->map(fn ($i) => $desde->copy()->addMonths($i)->format('Y-m'));
        $tz = "AT TIME ZONE 'America/Lima'";
        $pedidos = DB::table('sales_orders')->where('status', '!=', 'DRAFT')->where('created_at', '>=', $desde->copy()->utc())
            ->selectRaw("to_char(created_at {$tz}, 'YYYY-MM') AS m, count(*) AS n")->groupBy('m')->pluck('n', 'm');
        $minutos = DB::table('tel_calls')->where('started_at', '>=', $desde->copy()->utc())
            ->selectRaw("to_char(started_at {$tz}, 'YYYY-MM') AS m, ceil(coalesce(sum(duration_seconds), 0) / 60.0) AS n")->groupBy('m')->pluck('n', 'm');
        $usuarios = DB::table('tenant_usage_snapshots')->where('period', '>=', $meses->first())->pluck('users', 'period');
        $medido = DB::table('usage_counters')->where('tenant_id', TenantContext::id())->where('period', '>=', $meses->first())
            ->get(['period', 'limit_key', 'used'])->groupBy('limit_key')->map(fn ($g) => $g->pluck('used', 'period'));
        $porClave = collect($limites)->keyBy('clave');
        $series = [];
        foreach (self::SERIES as $k => $nombre) {
            $series[] = ['clave' => $k, 'nombre' => $nombre, 'limite' => $porClave[$k]['limite'] ?? null, 'tipo' => $porClave[$k]['tipo'] ?? self::LIMITES[$k][2],
                'meses' => $meses->map(fn ($m) => ['periodo' => $m, 'valor' => (float) match ($k) {
                    'orders_month' => $pedidos[$m] ?? 0,
                    'tel_minutes' => $minutos[$m] ?? 0,
                    'users' => $usuarios[$m] ?? ($medido['users'][$m] ?? 0),
                    default => $medido[$k][$m] ?? 0,
                }])->values()];
        }
        $umbrales = array_map('intval', (array) Consola::param('sus_usage_alert_pcts', [80, 100]));

        return [
            'sin_suscripcion' => ! $s,
            'plan_name' => $s ? (DB::table('saas_plan_versions')->where('id', $s->plan_version_id)->value('name') ?? $s->plan_code) : null,
            'limites' => $limites,
            'cifras' => [
                'mas_usado' => $top ? ['nombre' => $top['nombre'], 'pct' => $top['pct'], 'usado' => $top['usado'], 'limite' => $top['limite']] : null,
                'avisos' => $umbrales,
                'exceso' => Consola::param('sus_orders_overage_policy', 'UPGRADE_NEXT_CYCLE') === 'CHARGE_OVERAGE' ? 'Cobro del excedente' : 'Plan siguiente',
                'tolerancia' => (int) Consola::param('sus_soft_limit_tolerance_pct', 20),
                'avisos_del_mes' => array_sum(array_map(fn ($l) => count($l['avisos']), $limites)),
            ],
            'series' => $series,
        ];
    }

    /* ------------------------------------------------------------------ SUS-08 Aviso de mora y solo lectura */

    /** Qué puede hacer la empresa en cada estado (filas para la tabla de SUS-08): activa, con deuda, solo lectura, suspendida. */
    public const QUE_PUEDE = [
        ['Consultar pedidos, reportes y fichas', [true, true, true, false]],
        ['Registrar pedidos, comprobantes, cobros y movimientos', [true, true, false, false]],
        ['Exportar sus datos', [true, true, true, false]],
        ['Pagar y actualizar la tarjeta', [true, true, true, true]],
        ['Ingresar al sistema', [true, true, true, false]],
    ];

    public static function moraDeLaEmpresa(User $u): array
    {
        $s = self::vigente();
        $estados = ['ACTIVE' => 'Activa', 'PAST_DUE' => 'Con deuda', 'READ_ONLY' => 'Solo lectura', 'SUSPENDED' => 'Suspendida'];
        $base = [
            'estados' => collect($estados)->map(fn ($n, $k) => ['value' => $k, 'label' => $n])->values(),
            'que_puede' => collect(self::QUE_PUEDE)->map(fn ($f) => ['accion' => $f[0], 'en' => array_combine(array_keys($estados), $f[1])])->values(),
            'franjas' => [
                'PAST_DUE' => 'Tienes un pago vencido. Sigues operando con normalidad; si no se paga, pasa a solo lectura en la fecha indicada.',
                'READ_ONLY' => 'Tu empresa está en solo lectura por un pago pendiente: puedes consultar, exportar y pagar, pero no registrar nada nuevo. Si no se paga, se suspende en la fecha indicada.',
                'SUSPENDED' => 'Tu empresa está suspendida por falta de pago: nadie puede ingresar hasta que se pague. Los datos se conservan.',
            ],
            'puede' => ['pagar' => self::puede($u, 'sus.payment_method.manage')],
        ];
        if (! $s) {
            return $base + ['sin_suscripcion' => true, 'status' => null];
        }
        $d = self::deuda();
        $reintentos = array_map('intval', (array) Consola::param('sus_payment_retry_days', [1, 3, 5]));
        $gracia = (int) Consola::param('sus_grace_days', 7);
        $lectura = (int) Consola::param('sus_read_only_days', 15);
        $pasos = [];
        if ($d['vence']) {
            $v = Carbon::parse($d['vence']);
            $hoy = today();
            $estado = fn (Carbon $f) => $f->lt($hoy) ? 'HECHO' : ($f->isSameDay($hoy) ? 'HOY' : 'PENDIENTE');
            $pasos[] = ['paso' => 'Vencimiento del comprobante', 'fecha' => $v->toDateString(), 'estado' => $estado($v), 'detalle' => 'Desde aquí la suscripción queda con deuda; sigues operando.'];
            foreach ($reintentos as $i => $n) {
                $f = $v->copy()->addDays($n);
                $pasos[] = ['paso' => 'Reintento de cobro '.($i + 1), 'fecha' => $f->toDateString(), 'estado' => $estado($f), 'detalle' => "Día {$n} de mora: se vuelve a cobrar a la tarjeta registrada."];
            }
            $f = $v->copy()->addDays($gracia);
            $pasos[] = ['paso' => 'Solo lectura', 'fecha' => $f->toDateString(), 'estado' => $estado($f), 'detalle' => "Día {$gracia} de mora: se puede consultar, exportar y pagar, pero no registrar."];
            $f = $v->copy()->addDays($gracia + $lectura);
            $pasos[] = ['paso' => 'Suspensión', 'fecha' => $f->toDateString(), 'estado' => $estado($f), 'detalle' => 'Día '.($gracia + $lectura).' de mora: nadie de la empresa puede ingresar.'];
        }

        return $base + [
            'sin_suscripcion' => false, 'status' => $s->status, 'status_name' => Empresas::ESTADOS[$s->status] ?? $s->status,
            'efecto' => Suscripciones::EFECTO[$s->status] ?? '', 'prorroga_hasta' => $s->grace_until,
            'deuda' => $d, 'medio_pago' => self::medio(), 'pasos' => $pasos,
            'parametros' => ['reintentos' => $reintentos, 'gracia' => $gracia, 'solo_lectura' => $lectura],
        ];
    }

    /** A nombre de quién se emite el comprobante: lo que guardó la empresa o, si no, su RUC y razón social. */
    public static function datosComprobante(object $s): array
    {
        if ($s->billing_doc_type ?? null) {
            return ['doc_type' => $s->billing_doc_type, 'doc_number' => $s->billing_doc_number, 'name' => $s->billing_name, 'propios' => true];
        }
        $t = DB::table('tenants')->where('id', $s->tenant_id)->first(['ruc', 'name']);

        return ['doc_type' => strlen((string) $t?->ruc) === 11 ? 'RUC' : 'DNI', 'doc_number' => $t?->ruc, 'name' => $t?->name, 'propios' => false];
    }

    /** SUS-06: guarda el RUC (factura) o DNI (boleta) y el nombre del comprobante; se usan desde la próxima corrida. */
    public static function guardarDatosComprobante(User $u, array $d): array
    {
        $s = self::vigente();
        if (! $s || $s->status === 'CANCELLED') {
            RuleError::fail('RN-SUS-20', 'Tu empresa no tiene una suscripción activa.');
        }
        $num = preg_replace('/\D/', '', $d['doc_number']);
        if ($d['doc_type'] === 'RUC' && ! \App\Modulos\Plt\Services\Ruc::valido($num)) {
            RuleError::fail('RN-SUS-19', 'El RUC no es válido: revisa los 11 dígitos.');
        }
        if ($d['doc_type'] === 'DNI' && ! preg_match('/^\d{8}$/', $num)) {
            RuleError::fail('RN-SUS-19', 'El DNI tiene 8 dígitos.');
        }
        DB::table('subscriptions')->where('id', $s->id)->update(['billing_doc_type' => $d['doc_type'], 'billing_doc_number' => $num,
            'billing_name' => mb_substr(trim($d['name']), 0, 200), 'updated_at' => now()]);
        self::evento($s, 'BILLING_DATA', 'Datos del comprobante: '.$d['doc_type'].' '.$num, $u, ['tipo' => $d['doc_type']]);

        return self::datosComprobante(DB::table('subscriptions')->where('id', $s->id)->first());
    }

    /** SUS-07: plan, fecha efectiva, hasta cuándo quedan los datos en solo lectura y qué pasa después. */
    private static function resumenCancelacion(object $s, ?object $v): array
    {
        $efectiva = $s->cancel_at_period_end && $s->cancel_effective_on ? Carbon::parse($s->cancel_effective_on)
            : ($s->status === 'TRIAL' && $s->trial_ends_at ? Carbon::parse($s->trial_ends_at)->startOfDay() : now()->startOfMonth()->addMonth());
        $dias = (int) Consola::param('sus_data_retention_days', 90);

        return ['plan' => ($v->name ?? $s->plan_code).($v ? ' v'.$v->version : ''), 'fecha_efectiva' => $efectiva->toDateString(), 'en_prueba' => $s->status === 'TRIAL',
            'solo_lectura_hasta' => $efectiva->copy()->addDays($dias)->toDateString(), 'dias_conservacion' => $dias,
            'motivo' => $s->cancel_survey ? (self::ENCUESTA[$s->cancel_survey] ?? self::ENCUESTA_ANTERIOR[$s->cancel_survey] ?? $s->cancel_survey) : null,
            'comentario' => $s->cancel_reason, 'probabilidad_volver' => $s->cancel_score];
    }

    /* ------------------------------------------------------------------ SUS-05 */

    /** Para el filtro de SUS-05. */
    public const ESTADOS_COMPROBANTE = ['UNPAID' => 'Por cobrar', 'VENCIDO' => 'Vencidos', 'PAID' => 'Pagados', 'CREDIT_NOTE' => 'Notas de crédito'];

    /** Comprobantes emitidos de la empresa (los borradores no se ven: aún no existen para ella), con cifras y filtro. */
    public static function comprobantes(array $f = []): array
    {
        $estado = $f['estado'] ?? null;
        $buscar = trim((string) ($f['buscar'] ?? ''));
        $q = DB::table('saas_invoices')->where('status', 'ISSUED')
            ->when($estado === 'CREDIT_NOTE', fn ($w) => $w->where('doc_type', 'CREDIT_NOTE'))
            ->when(in_array($estado, ['UNPAID', 'PAID'], true), fn ($w) => $w->where('doc_type', '!=', 'CREDIT_NOTE')->where('payment_status', $estado))
            ->when($estado === 'VENCIDO', fn ($w) => $w->where('doc_type', '!=', 'CREDIT_NOTE')->where('payment_status', 'UNPAID')->where('due_date', '<', today()))
            ->when(mb_strlen($buscar) >= 2, fn ($w) => $w->where(fn ($x) => $x->where('number', 'ilike', '%'.addcslashes($buscar, '%_\\').'%')->orWhere('period', 'like', '%'.addcslashes($buscar, '%_\\').'%')))
            ->orderByDesc('issue_date')->orderByDesc('created_at')->orderBy('id')->select('id');
        $d = self::deuda();
        $anio = now('America/Lima')->startOfYear()->toDateString();
        $mes = now('America/Lima')->startOfMonth();
        $costoMes = (float) DB::table('saas_invoices')->where('status', 'ISSUED')->where('doc_type', '!=', 'CREDIT_NOTE')->where('period', $mes->format('Y-m'))->sum('subtotal');
        $entregados = DB::table('sales_orders')->where('status', 'DELIVERED')->where('updated_at', '>=', $mes->copy()->utc())->count();

        return Paginas::de($q, fn ($x) => self::sinInternos(Facturacion::ver($x->id)), $f) + [
            'cifras' => [
                'por_cobrar' => $d['total'], 'dias_mora' => $d['dias'],
                'pagado_anio' => round((float) DB::table('saas_invoices')->where('status', 'ISSUED')->where('doc_type', '!=', 'CREDIT_NOTE')->where('payment_status', 'PAID')
                    ->where('issue_date', '>=', $anio)->sum('total'), 2),
                'costo_por_pedido' => $entregados ? round($costoMes / $entregados, 2) : null, 'costo_mes' => round($costoMes, 2), 'pedidos_entregados' => $entregados,
            ],
            'estados' => collect(self::ESTADOS_COMPROBANTE)->map(fn ($l, $v) => ['value' => $v, 'label' => $l])->values(),
        ];
    }

    public static function comprobante(string $id): array
    {
        $f = DB::table('saas_invoices')->where('id', $id)->where('status', 'ISSUED')->first();
        if (! $f) {
            abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        }

        return self::sinInternos(Facturacion::ver($id)) + ['emisor' => ['ruc' => $f->issuer_ruc, 'nombre' => Consola::param('sus_issuer_name', '') ?: 'Intelectalab']];
    }

    /** Pagar un comprobante con la tarjeta registrada (el resultado llega por el aviso de la pasarela). */
    public static function pagar(User $u, string $id): array
    {
        self::comprobante($id);
        $p = Pagos::cobrar($id, 'CUSTOMER');

        return ['status' => $p['status'], 'error' => $p['error'] ?? null, 'comprobante' => self::comprobante($id)];
    }

    /* ------------------------------------------------------------------ SUS-06 */

    /** Guarda el medio de pago: solo el token, la marca, los 4 últimos dígitos y el vencimiento (RN-SUS-20). */
    public static function guardarMedio(User $u, array $d): array
    {
        $s = self::vigente();
        if (! $s || $s->status === 'CANCELLED') {
            RuleError::fail('RN-SUS-20', 'Tu empresa no tiene una suscripción activa.');
        }
        $venceFin = Carbon::create((int) $d['exp_year'], (int) $d['exp_month'], 1)->endOfMonth();
        if ($venceFin->isPast()) {
            RuleError::fail('RN-SUS-20', 'La tarjeta está vencida.');
        }
        DB::transaction(function () use ($d, $s) {
            DB::table('saas_payment_methods')->where('tenant_id', $s->tenant_id)->where('active', true)->update(['active' => false, 'updated_at' => now()]);
            DB::table('saas_payment_methods')->insert(['tenant_id' => $s->tenant_id, 'gateway' => $d['gateway'], 'token' => $d['token'], 'brand' => $d['brand'],
                'last4' => $d['last4'], 'exp_month' => $d['exp_month'], 'exp_year' => $d['exp_year'], 'auto_pay' => (bool) $d['auto_pay'],
                'billing_email' => $d['billing_email'] ?? null, 'created_at' => now(), 'updated_at' => now()]);
        });
        self::evento($s, 'PAYMENT_METHOD', 'Medio de pago registrado', $u, ['tarjeta' => "{$d['brand']} {$d['last4']}"]);

        return self::medio();
    }

    /** Cobro automático sí o no y correo de facturación, sin cambiar la tarjeta. */
    public static function preferencias(User $u, array $d): array
    {
        $m = DB::table('saas_payment_methods')->where('active', true)->first();
        if (! $m) {
            RuleError::fail('RN-SUS-20', 'Primero registra una tarjeta.');
        }
        DB::table('saas_payment_methods')->where('id', $m->id)->update(['auto_pay' => (bool) $d['auto_pay'], 'billing_email' => $d['billing_email'] ?? null, 'updated_at' => now()]);

        return self::medio();
    }

    /* ------------------------------------------------------------------ SUS-07 */

    /** RN-SUS-17: se cancela al fin del período pagado (en prueba, al terminar la prueba). */
    public static function cancelar(User $u, array $d): array
    {
        $s = self::vigente();
        if (! $s || $s->status === 'CANCELLED') {
            RuleError::fail('RN-SUS-17', 'Tu empresa no tiene una suscripción activa.');
        }
        if ($s->cancel_at_period_end) {
            RuleError::fail('RN-SUS-17', 'La cancelación ya está pedida para el '.Carbon::parse($s->cancel_effective_on)->format('d/m/Y').'.');
        }
        $fecha = $s->status === 'TRIAL' && $s->trial_ends_at ? Carbon::parse($s->trial_ends_at)->startOfDay() : now()->startOfMonth()->addMonth();
        DB::table('subscriptions')->where('id', $s->id)->update(['cancel_at_period_end' => true, 'cancel_effective_on' => $fecha->toDateString(),
            'cancel_reason' => trim((string) ($d['reason'] ?? '')) !== '' ? mb_substr(trim($d['reason']), 0, 300) : null, 'cancel_survey' => $d['survey'],
            'cancel_score' => (int) $d['score'], 'cancel_requested_by' => $u->id, 'updated_at' => now()]);
        self::evento($s, 'CANCEL_REQUESTED', self::ENCUESTA[$d['survey']].(trim((string) ($d['reason'] ?? '')) !== '' ? ': '.trim($d['reason']) : ''), $u,
            ['desde' => $fecha->toDateString(), 'encuesta' => $d['survey'], 'volveria' => (int) $d['score']]);

        return self::resumen($u);
    }

    public static function deshacerCancelacion(User $u): array
    {
        $s = self::vigente();
        if (! $s || ! $s->cancel_at_period_end || $s->status === 'CANCELLED') {
            RuleError::fail('RN-SUS-17', 'No hay una cancelación pendiente.');
        }
        DB::table('subscriptions')->where('id', $s->id)->update(['cancel_at_period_end' => false, 'cancel_effective_on' => null, 'cancel_reason' => null,
            'cancel_survey' => null, 'cancel_score' => null, 'cancel_requested_by' => null, 'updated_at' => now()]);
        self::evento($s, 'CANCEL_UNDONE', 'La empresa decidió seguir', $u, []);

        return self::resumen($u);
    }

    /* ------------------------------------------------------------------ SUS-08 y /me */

    /** Para la franja de toda la aplicación: estado, días de mora y deuda (null si no hay nada que avisar). */
    public static function paraMe(): ?array
    {
        $s = self::vigente();
        if (! $s) {
            return null;
        }
        $deuda = in_array($s->status, ['PAST_DUE', 'READ_ONLY', 'SUSPENDED', 'CANCELLED', 'ACTIVE'], true) ? self::deuda() : null;
        $pruebaPorVencer = $s->status === 'TRIAL' && $s->trial_ends_at && Carbon::parse($s->trial_ends_at)->lte(now()->addDays(5)) && ! self::medio();
        if (! in_array($s->status, ['PAST_DUE', 'READ_ONLY', 'CANCELLED'], true) && ! $pruebaPorVencer && ! $s->cancel_at_period_end) {
            return null;
        }
        $gracia = (int) Consola::param('sus_grace_days', 7);

        return [
            'status' => $s->status, 'deuda' => $deuda['total'] ?? 0, 'dias' => $deuda['dias'] ?? 0,
            'solo_lectura_desde' => $s->status === 'PAST_DUE' && isset($deuda['vence']) ? Carbon::parse($deuda['vence'])->addDays($gracia)->toDateString() : null,
            'suspension_desde' => in_array($s->status, ['PAST_DUE', 'READ_ONLY'], true) && isset($deuda['vence'])
                ? Carbon::parse($deuda['vence'])->addDays($gracia + (int) Consola::param('sus_read_only_days', 15))->toDateString() : null,
            'trial_ends_at' => $pruebaPorVencer ? $s->trial_ends_at : null, 'cancel_effective_on' => $s->cancel_at_period_end ? $s->cancel_effective_on : null,
            'conservacion_hasta' => $s->status === 'CANCELLED' && $s->cancelled_at ? Carbon::parse($s->cancelled_at)->addDays((int) Consola::param('sus_data_retention_days', 90))->toDateString() : null,
            // OPS-04: el motivo que escribió GestionCarnica al pasar la empresa a este estado (lo ve el cliente).
            'motivo' => DB::table('subscription_events')->where('subscription_id', $s->id)->where('event', 'STATUS_CHANGED')->where('to_status', $s->status)
                ->where('actor_type', 'PLATFORM_USER')->orderByDesc('occurred_at')->value('reason'),
        ];
    }

    /** RN-SUS-17: aplica las cancelaciones que llegaron a su fecha (lo llama la tarea diaria, en contexto de plataforma). */
    public static function aplicarCancelaciones(): int
    {
        $n = 0;
        foreach (DB::table('subscriptions')->where('cancel_at_period_end', true)->where('status', '!=', 'CANCELLED')->where('cancel_effective_on', '<=', today())->get() as $s) {
            DB::table('subscriptions')->where('id', $s->id)->update(['status' => 'CANCELLED', 'status_changed_at' => now(), 'cancelled_at' => now(), 'updated_at' => now()]);
            DB::select('SELECT platform_dunning_tenant_status(?)', [$s->tenant_id]);
            DB::table('subscription_events')->insert(['subscription_id' => $s->id, 'tenant_id' => $s->tenant_id, 'event' => 'STATUS_CHANGED', 'from_status' => $s->status,
                'to_status' => 'CANCELLED', 'reason' => 'Cancelada por la empresa: '.mb_substr((string) $s->cancel_reason, 0, 250), 'actor_type' => 'SYSTEM',
                'actor_name' => 'Sistema', 'detail' => json_encode(['encuesta' => $s->cancel_survey]), 'occurred_at' => now()]);
            $n++;
        }

        return $n;
    }

    /* ------------------------------------------------------------------ internos */

    private static function deuda(): array
    {
        $f = collect(self::comprobantesPorPagar());

        return ['total' => round($f->sum('saldo'), 2), 'comprobantes' => $f->count(), 'vence' => $f->min('due_date'),
            'dias' => $f->min('due_date') && Carbon::parse($f->min('due_date'))->lt(today()) ? (int) Carbon::parse($f->min('due_date'))->diffInDays(today()) : 0];
    }

    private static function comprobantesPorPagar(): array
    {
        $ids = DB::table('saas_invoices')->where('status', 'ISSUED')->where('doc_type', '!=', 'CREDIT_NOTE')->where('payment_status', 'UNPAID')->pluck('id');

        return $ids->map(fn ($id) => Facturacion::ver($id))->filter(fn ($f) => $f['saldo'] > 0)->values()->all();
    }

    private static function medio(): ?array
    {
        $m = DB::table('saas_payment_methods')->where('active', true)->first();

        return $m ? ['brand' => $m->brand, 'last4' => $m->last4, 'exp_month' => $m->exp_month, 'exp_year' => $m->exp_year, 'auto_pay' => (bool) $m->auto_pay,
            'billing_email' => $m->billing_email, 'gateway' => $m->gateway, 'gateway_name' => ['FAKE' => 'Pasarela de prueba', 'MERCADOPAGO' => 'Mercado Pago'][$m->gateway] ?? $m->gateway,
            'cliente_pasarela' => $m->gateway_customer, 'token' => mb_substr((string) $m->token, 0, 12).'…'] : null;
    }

    /** Lo que la empresa no necesita ver de un comprobante (datos internos de la consola). */
    private static function sinInternos(array $f): array
    {
        unset($f['tenant_id'], $f['tenant_short'], $f['subscription_id']);
        $f['cobros'] = collect($f['cobros'] ?? [])->map(fn ($c) => ['amount' => $c->amount, 'status' => $c->status, 'error' => $c->error, 'created_at' => $c->created_at])->all();

        return $f;
    }

    private static function puede(User $u, string $p): bool
    {
        return Access::can($u, $p);
    }

    private static function evento(object $s, string $evento, string $motivo, User $u, array $detalle): void
    {
        DB::table('subscription_events')->insert(['subscription_id' => $s->id, 'tenant_id' => $s->tenant_id, 'event' => $evento, 'from_status' => $s->status,
            'to_status' => $s->status, 'reason' => mb_substr($motivo, 0, 300), 'actor_type' => 'TENANT_USER', 'actor_id' => $u->id, 'actor_name' => $u->name,
            'detail' => json_encode($detalle), 'occurred_at' => now()]);
    }
}
