<?php

namespace App\Modulos\Tab\Services;

use App\Models\User;
use App\Support\Access;
use App\Support\RuleError;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * TAB-11 Análisis de ventas: comprobantes emitidos (boletas y facturas menos notas de crédito), sin IGV, con su costo y
 * margen. Un período frente a otro (el anterior de igual duración o el mismo del año pasado), abierto por categoría,
 * marca, local, canal, vendedora, cliente, producto, zona, día de la semana u hora; tendencia de los dos períodos, lo que
 * más sube y baja, y productos ABC (80 / 15 / 5 % de la venta). Siempre dentro del alcance de marcas y locales del
 * usuario; la vendedora ve solo sus ventas.
 */
final class Analisis
{
    public const DIMENSIONES = ['CAT' => 'Categoría', 'BRAND' => 'Marca', 'SITE' => 'Local', 'CHANNEL' => 'Canal', 'SELLER' => 'Vendedora', 'CUSTOMER' => 'Cliente',
        'PRODUCT' => 'Producto', 'ZONE' => 'Zona', 'DOW' => 'Día de la semana', 'HOUR' => 'Hora'];

    public const RANGOS = ['MONTH' => 'Este mes', 'LAST_MONTH' => 'Mes anterior', 'D7' => '7 días', 'D30' => '30 días', 'D90' => '90 días', 'YEAR' => 'Este año', 'CUSTOM' => 'Elegir fechas'];

    public const COMPARAR = ['PREV' => 'Período anterior', 'YEAR' => 'Mismo período del año pasado', 'NONE' => 'Sin comparar'];

    public const CANALES = ['WHATSAPP' => 'WhatsApp', 'WEB' => 'Web', 'FACEBOOK' => 'Facebook', 'INSTAGRAM' => 'Instagram', 'TIKTOK' => 'TikTok', 'PHONE' => 'Teléfono',
        'COUNTER' => 'Mostrador', 'B2B' => 'Empresas (B2B)', 'CONSIGNMENT' => 'Consignación', 'OTHER' => 'Otros (sin pedido)'];

    private const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

    /** Roles que ven todas las ventas de su alcance; los demás con rol de vendedora ven solo las suyas. */
    private const VEN_TODO = ['GERENTE', 'ADMIN_SISTEMA', 'ADMINISTRACION', 'SUPERVISORA_VENTAS', 'MARKETING', 'CONTADORA'];

    private const LIMITE_FILAS = 1000;

    /** Clave de cada dimensión (texto). */
    private const CLAVE = [
        'CAT' => "coalesce(p.category_id::text, CASE WHEN l.variant_id IS NULL THEN 'SERVICE' ELSE 'NONE' END)",
        'BRAND' => 'd.brand_id::text',
        'SITE' => "coalesce(d.establishment_id::text, 'NONE')",
        'CHANNEL' => "coalesce(o.channel, CASE WHEN d.pos_shift_id IS NOT NULL OR d.pos_terminal_id IS NOT NULL THEN 'COUNTER' ELSE 'OTHER' END)",
        'SELLER' => "coalesce(d.seller_id, o.seller_id)::text",
        'CUSTOMER' => 'd.customer_id::text',
        'PRODUCT' => "coalesce(l.variant_id::text, 'SERVICE')",
        'ZONE' => 'o.zone_id::text',
        'DOW' => 'extract(dow from d.issue_date)::int::text',
        'HOUR' => "to_char(d.issued_at AT TIME ZONE 'America/Lima', 'HH24')",
    ];

    private const SIGNO = "(CASE WHEN d.doc_type = 'CREDIT_NOTE' THEN -1 ELSE 1 END)";

    /**
     * @param  array{rango?: ?string, desde?: ?string, hasta?: ?string, comparar?: ?string, dim?: ?string, canal?: ?string, marca?: ?string, local?: ?string}  $f
     */
    public static function datos(array $f, User $u): array
    {
        $o = self::opciones($f, $u);
        [$desde, $hasta] = [$o['desde'], $o['hasta']];
        $cmp = $o['comparar'] === 'NONE' ? null : self::rangoComparacion($desde, $hasta, $o['comparar']);

        $A = self::totales(self::base($desde, $hasta, $o));
        $B = $cmp ? self::totales(self::base($cmp[0], $cmp[1], $o)) : null;
        $ga = self::agrupar(self::base($desde, $hasta, $o), $o['dim']);
        $gb = $cmp ? self::agrupar(self::base($cmp[0], $cmp[1], $o), $o['dim']) : [];
        $nombres = self::nombres($o['dim'], array_unique(array_merge(array_keys($ga), array_keys($gb))));

        $filas = [];
        foreach (array_unique(array_merge(array_keys($ga), array_keys($gb))) as $k) {
            $a = $ga[$k] ?? self::vacio();
            $b = $cmp ? ($gb[$k] ?? null) : null;
            $filas[] = [
                'key' => (string) $k, 'name' => $nombres[$k] ?? self::sinDato((string) $k, $o['dim']), 'a' => $a, 'b' => $b,
                'delta' => $cmp ? round($a['net'] - ($b['net'] ?? 0), 2) : null, 'delta_pct' => $b ? self::variacion($a['net'], $b['net']) : null, 'nuevo' => $cmp && ! $b,
                'share' => $A['net'] ? round($a['net'] / $A['net'] * 100, 1) : 0,
            ];
        }
        usort($filas, fn ($x, $y) => $y['a']['net'] <=> $x['a']['net'] ?: (($y['b']['net'] ?? 0) <=> ($x['b']['net'] ?? 0)));

        $cambios = [];
        if ($cmp && $B['docs']) {
            $con = array_map(fn ($x) => ['name' => $x['name'], 'd' => round($x['a']['net'] - ($x['b']['net'] ?? 0), 2)], array_filter($filas, fn ($x) => $x['a']['net'] > 0 || ($x['b']['net'] ?? 0) > 0));
            $sube = array_values(array_filter($con, fn ($x) => $x['d'] > 0));
            $baja = array_values(array_filter($con, fn ($x) => $x['d'] < 0));
            usort($sube, fn ($a, $b) => $b['d'] <=> $a['d']);
            usort($baja, fn ($a, $b) => $a['d'] <=> $b['d']);
            $cambios = ['sube' => array_slice($sube, 0, 5), 'baja' => array_slice($baja, 0, 5)];
        }

        return [
            'desde' => $desde, 'hasta' => $hasta, 'comparacion' => $cmp ? ['desde' => $cmp[0], 'hasta' => $cmp[1]] : null,
            'filtros' => ['rango' => $o['rango'], 'comparar' => $o['comparar'], 'dim' => $o['dim'], 'canal' => $o['canal'], 'marca' => $o['marca'], 'local' => $o['local']],
            'alcance' => ['marca' => $o['marca'] ? Base::nombreMarca($o['marca']) : 'Todas las marcas', 'local' => $o['local'] ? Base::nombreLocal($o['local']) : 'Todos los locales',
                'solo_mias' => (bool) $o['vendedora']],
            'A' => $A, 'B' => $B,
            'tendencia' => self::tendencia($desde, $hasta, $cmp, $o),
            'filas' => array_slice($filas, 0, self::LIMITE_FILAS), 'total_filas' => count($filas),
            'cambios' => $cambios,
            'abc' => self::abc($desde, $hasta, $o),
            'opciones' => [
                'rangos' => self::lista(self::RANGOS), 'comparar' => self::lista(self::COMPARAR), 'canales' => self::lista(self::CANALES),
                'dimensiones' => self::lista($o['vendedora'] ? array_diff_key(self::DIMENSIONES, ['SELLER' => 1]) : self::DIMENSIONES),
                'marcas' => DB::table('brands')->when(Access::for($u)['brands'], fn ($q, $m) => $q->whereIn('id', $m))->orderBy('name')->get(['id as value', 'name as label']),
                'locales' => DB::table('establishments')->when(Access::for($u)['establishments'], fn ($q, $m) => $q->whereIn('id', $m))->orderBy('name')
                    ->get(['id as value', DB::raw('coalesce(short, name) as label')]),
            ],
        ];
    }

    /** Período de comparación: el anterior de igual duración, o el mes anterior hasta el mismo día, o el mismo del año pasado. */
    public static function rangoComparacion(string $desde, string $hasta, string $modo): array
    {
        $d = CarbonImmutable::parse($desde);
        $h = CarbonImmutable::parse($hasta);
        if ($modo === 'YEAR') {
            return [$d->subYearNoOverflow()->toDateString(), $h->subYearNoOverflow()->toDateString()];
        }
        $dias = $d->diffInDays($h) + 1;
        if ($d->day === 1 && $d->format('Y-m') === $h->format('Y-m')) {
            $pd = $d->subMonthNoOverflow();
            $fin = $d->subDay();
            $pt = $pd->addDays($dias - 1);

            return [$pd->toDateString(), ($pt > $fin ? $fin : $pt)->toDateString()];
        }

        return [$d->subDays($dias)->toDateString(), $d->subDay()->toDateString()];
    }

    /* ------------------------------------------------------------------ cálculo */

    private static function opciones(array $f, User $u): array
    {
        $a = Access::for($u);
        $hoy = CarbonImmutable::now('America/Lima')->startOfDay();
        $rango = isset(self::RANGOS[$f['rango'] ?? '']) ? $f['rango'] : 'MONTH';
        [$desde, $hasta] = match ($rango) {
            'LAST_MONTH' => [$hoy->startOfMonth()->subMonthNoOverflow(), $hoy->startOfMonth()->subDay()],
            'D7' => [$hoy->subDays(6), $hoy],
            'D30' => [$hoy->subDays(29), $hoy],
            'D90' => [$hoy->subDays(89), $hoy],
            'YEAR' => [$hoy->startOfYear(), $hoy],
            'CUSTOM' => [CarbonImmutable::parse($f['desde'] ?? $hoy->subDays(29)), CarbonImmutable::parse($f['hasta'] ?? $hoy)],
            default => [$hoy->startOfMonth(), $hoy],
        };
        if ($desde > $hasta) {
            RuleError::fail('RN-TAB-11', 'La fecha «desde» va antes que «hasta».');
        }
        if ($desde->diffInDays($hasta) > 731) {
            RuleError::fail('RN-TAB-11', 'Elige un período de hasta dos años.');
        }
        $marca = ($f['marca'] ?? null) ?: null;
        $local = ($f['local'] ?? null) ?: null;
        if ($marca && $a['brands'] && ! in_array($marca, $a['brands'], true)) {
            RuleError::fail('RN-TAB-06', 'Esa marca no está en tu alcance.');
        }
        if ($local && $a['establishments'] && ! in_array($local, $a['establishments'], true)) {
            RuleError::fail('RN-TAB-06', 'Ese local no está en tu alcance.');
        }
        $vendedora = in_array('VENDEDORA', $a['roles'], true) && ! array_intersect(self::VEN_TODO, $a['roles']) && ! $a['all_permissions'] ? $u->id : null;
        $dim = isset(self::DIMENSIONES[$f['dim'] ?? '']) ? $f['dim'] : 'CAT';
        if ($vendedora && $dim === 'SELLER') {
            $dim = 'CAT';
        }

        return [
            'rango' => $rango, 'desde' => $desde->toDateString(), 'hasta' => $hasta->toDateString(),
            'comparar' => isset(self::COMPARAR[$f['comparar'] ?? '']) ? $f['comparar'] : 'PREV', 'dim' => $dim,
            'canal' => isset(self::CANALES[$f['canal'] ?? '']) ? $f['canal'] : null, 'marca' => $marca, 'local' => $local,
            'marcas' => $a['brands'], 'locales' => $a['establishments'], 'vendedora' => $vendedora,
        ];
    }

    /** Líneas de los comprobantes que cuentan, con el alcance y los filtros. */
    private static function base(string $desde, string $hasta, array $o): Builder
    {
        return DB::table('sales_document_lines as l')
            ->join('sales_documents as d', 'd.id', '=', 'l.sales_document_id')
            ->leftJoin('sales_orders as o', 'o.id', '=', 'd.order_id')
            ->leftJoin('product_variants as v', 'v.id', '=', 'l.variant_id')
            ->leftJoin('products as p', 'p.id', '=', 'v.product_id')
            ->where('d.status', '<>', 'VOIDED')->whereRaw("coalesce(d.sunat_status, '') <> 'REJECTED'")
            ->whereIn('d.doc_type', ['INVOICE', 'RECEIPT', 'CREDIT_NOTE'])
            ->whereBetween('d.issue_date', [$desde, $hasta])
            ->when($o['marcas'], fn ($q, $m) => $q->whereIn('d.brand_id', $m))
            ->when($o['locales'], fn ($q, $m) => $q->whereIn('d.establishment_id', $m))
            ->when($o['marca'], fn ($q, $m) => $q->where('d.brand_id', $m))
            ->when($o['local'], fn ($q, $m) => $q->where('d.establishment_id', $m))
            ->when($o['vendedora'], fn ($q, $v) => $q->whereRaw('coalesce(d.seller_id, o.seller_id) = ?', [$v]))
            ->when($o['canal'], fn ($q, $c) => $q->whereRaw(self::CLAVE['CHANNEL'].' = ?', [$c]));
    }

    private static function medidas(): string
    {
        $s = self::SIGNO;

        return "sum({$s} * coalesce(l.subtotal, l.total / 1.18)) AS net, sum({$s} * coalesce(l.cost, 0)) AS cost,
            sum({$s} * CASE WHEN l.uom_code = 'KGM' THEN l.qty ELSE l.qty * coalesce(v.nominal_weight_kg, 0) END) AS kg,
            sum({$s} * CASE WHEN l.uom_code = 'KGM' THEN 0 ELSE l.qty END) AS units,
            count(DISTINCT d.id) FILTER (WHERE d.doc_type <> 'CREDIT_NOTE') AS docs,
            count(DISTINCT d.customer_id) FILTER (WHERE d.doc_type <> 'CREDIT_NOTE') AS customers";
    }

    private static function totales(Builder $q): array
    {
        return self::presentar($q->selectRaw(self::medidas())->first());
    }

    /** @return array<string, array> clave => totales */
    private static function agrupar(Builder $q, string $dim): array
    {
        $k = self::CLAVE[$dim];
        $out = [];
        foreach ($q->selectRaw("coalesce({$k}, 'NONE') AS k, ".self::medidas())->groupByRaw("coalesce({$k}, 'NONE')")->get() as $r) {
            $out[$r->k] = self::presentar($r);
        }

        return $out;
    }

    private static function presentar(?object $r): array
    {
        $net = round((float) ($r->net ?? 0), 2);
        $cost = round((float) ($r->cost ?? 0), 2);
        $docs = (int) ($r->docs ?? 0);

        return [
            'net' => $net, 'cost' => $cost, 'margin' => round($net - $cost, 2), 'margin_pct' => $net ? round(($net - $cost) / $net * 100, 1) : null,
            'kg' => round((float) ($r->kg ?? 0), 1), 'units' => round((float) ($r->units ?? 0)), 'docs' => $docs,
            'ticket' => $docs ? round($net / $docs, 2) : null, 'customers' => (int) ($r->customers ?? 0),
        ];
    }

    private static function vacio(): array
    {
        return self::presentar(null);
    }

    /** Venta neta por día (o por semana si son más de 62 días) de los dos períodos, alineada por posición. */
    private static function tendencia(string $desde, string $hasta, ?array $cmp, array $o): array
    {
        $dias = CarbonImmutable::parse($desde)->diffInDays(CarbonImmutable::parse($hasta)) + 1;
        $semanal = $dias > 62;
        $paso = $semanal ? 7 : 1;
        $n = (int) ceil($dias / $paso);
        $serie = function (string $d, string $h) use ($o, $paso, $n) {
            $s = array_fill(0, $n, 0.0);
            $q = self::base($d, $h, $o)->selectRaw('floor((d.issue_date - ?::date) / ?)::int AS i, sum('.self::SIGNO.' * coalesce(l.subtotal, l.total / 1.18)) AS net', [$d, $paso])
                ->groupByRaw('1');
            foreach ($q->get() as $r) {
                if ($r->i >= 0 && $r->i < $n) {
                    $s[$r->i] = round((float) $r->net, 2);
                }
            }

            return $s;
        };
        $inicio = CarbonImmutable::parse($desde);

        return [
            'semanal' => $semanal,
            'etiquetas' => array_map(fn ($i) => $semanal ? 'Sem '.($i + 1) : $inicio->addDays($i)->format('d/m'), range(0, $n - 1)),
            'a' => $serie($desde, $hasta),
            'b' => $cmp ? $serie($cmp[0], $cmp[1]) : null,
        ];
    }

    /** Productos ABC: A hasta el 80 % de la venta, B hasta el 95 %, C el resto. */
    private static function abc(string $desde, string $hasta, array $o): array
    {
        $g = self::agrupar(self::base($desde, $hasta, $o)->whereNotNull('l.variant_id'), 'PRODUCT');
        $g = array_filter($g, fn ($t) => $t['net'] > 0);
        uasort($g, fn ($a, $b) => $b['net'] <=> $a['net']);
        $total = array_sum(array_column($g, 'net'));
        $nombres = self::nombres('PRODUCT', array_keys($g));
        $acc = 0.0;
        $out = [];
        foreach ($g as $k => $t) {
            $antes = $total ? $acc / $total * 100 : 0;
            $acc += $t['net'];
            $out[] = ['key' => $k, 'name' => $nombres[$k] ?? 'Producto', 'net' => $t['net'], 'margin_pct' => $t['margin_pct'], 'kg' => $t['kg'],
                'cum' => $total ? round($acc / $total * 100, 1) : 0, 'cls' => $antes < 80 ? 'A' : ($antes < 95 ? 'B' : 'C')];
        }

        return $out;
    }

    /** Nombre de cada clave de la dimensión (en una consulta por tipo). */
    private static function nombres(string $dim, array $claves): array
    {
        $ids = array_values(array_filter($claves, fn ($k) => preg_match('/^[0-9a-f-]{36}$/', (string) $k)));
        $de = fn (string $t, string $col) => $ids ? DB::table($t)->whereIn('id', $ids)->pluck($col, 'id')->all() : [];

        return match ($dim) {
            'CAT' => $de('product_categories', 'name'),
            'BRAND' => $de('brands', 'name'),
            'SITE' => $ids ? DB::table('establishments')->whereIn('id', $ids)->selectRaw('id, coalesce(short, name) AS n')->pluck('n', 'id')->all() : [],
            'CHANNEL' => self::CANALES,
            'SELLER' => $de('users', 'name'),
            'CUSTOMER' => $de('customers', 'full_name'),
            'PRODUCT' => $ids ? DB::table('product_variants')->whereIn('id', $ids)->selectRaw("id, sku || ' · ' || name AS n")->pluck('n', 'id')->all() : [],
            'ZONE' => $de('delivery_zones', 'name'),
            'DOW' => array_combine(array_map('strval', range(0, 6)), self::DIAS),
            'HOUR' => collect($claves)->filter(fn ($k) => preg_match('/^\d{2}$/', (string) $k))->mapWithKeys(fn ($k) => [$k => "{$k}:00"])->all(),
        };
    }

    private static function sinDato(string $k, string $dim): string
    {
        if ($k === 'SERVICE') {
            return 'Servicios (delivery y otros)';
        }

        return match ($dim) {
            'SELLER' => 'Sin vendedora (mostrador)', 'ZONE' => 'Sin zona (recojo o mostrador)', 'CUSTOMER' => 'Sin cliente (boleta simple)',
            'CAT' => 'Sin categoría', default => 'Sin dato',
        };
    }

    private static function variacion(float $a, float $b): ?float
    {
        return $b ? round(($a - $b) / abs($b) * 100, 1) : null;
    }

    private static function lista(array $a): array
    {
        return collect($a)->map(fn ($l, $v) => ['value' => $v, 'label' => $l])->values()->all();
    }
}
