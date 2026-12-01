<?php

namespace App\Modulos\Cat\Services;

use App\Modulos\Cat\Http\Controllers\ProductoController;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * CAT-13 Categorías: cómo agrupa cada empresa sus productos (res, cerdo, pollo, menudencia…), con orden, color y si
 * se muestran en la caja y en la tienda web; ventas y kilos por categoría; mover productos de una a otra.
 *  - RN-CAT-30: código y nombre únicos en la empresa.
 *  - RN-CAT-31: una categoría con productos activos no se inactiva; se mueve a una categoría activa, y si su línea
 *    es otra, los cortes de las variantes activas deben aplicar a la nueva línea (CAT-04).
 */
final class Categorias
{
    public const COLORES = ['#8a1c1c' => 'Granate', '#b5542c' => 'Ladrillo', '#c9a227' => 'Mostaza', '#4f7a28' => 'Verde',
        '#2c6e8a' => 'Azul', '#6b4c9a' => 'Morado', '#7a5c3e' => 'Café', '#5c5c5c' => 'Gris'];

    /** Las típicas de una carnicería, para una empresa que empieza sin categorías: código, nombre, línea, color. */
    public const PLANTILLA = [
        ['RES', 'Res', 'RES', '#8a1c1c'], ['CERDO', 'Cerdo', 'CERDO', '#b5542c'], ['POLLO', 'Pollo', 'AVES', '#c9a227'],
        ['CORDERO', 'Cordero', 'CORDERO', '#7a5c3e'], ['MENUDENCIA', 'Menudencia y vísceras', 'OTROS', '#6b4c9a'],
        ['EMBUTIDOS', 'Embutidos', 'EMBUTIDOS', '#2c6e8a'], ['PREPARADOS', 'Preparados y marinados', 'OTROS', '#4f7a28'],
        ['ABARROTES', 'Abarrotes y complementos', 'ABARROTES', '#5c5c5c'],
    ];

    /** Orden y color iniciales de las categorías que no los tienen (las de la demostración y las de ONB). */
    public const ORDEN_INICIAL = <<<'SQL'
        WITH orden AS (
            SELECT id, row_number() OVER (PARTITION BY tenant_id ORDER BY
                coalesce(array_position(ARRAY['CUY','CONEJO','AVES','POLLO','RES','CERDO','CORDERO','CALDOS','EMBUTIDOS','AHUMADOS',
                    'FIAMBRES','MANTECA','ABARROTES','CAFE','FRUTOS_SECOS','MERMELADAS','INFUSIONES','COMBOS']::text[], code::text), 99), name) AS n
            FROM product_categories
        )
        UPDATE product_categories c SET
            sort_order = coalesce(c.sort_order, o.n * 10),
            color = coalesce(c.color, (ARRAY['#8a1c1c','#b5542c','#c9a227','#4f7a28','#2c6e8a','#6b4c9a','#7a5c3e','#5c5c5c'])[((o.n - 1) % 8) + 1]),
            show_pos = CASE WHEN c.sort_order IS NULL THEN c.code NOT IN ('INSUMOS','EMPAQUES') ELSE c.show_pos END,
            show_web = CASE WHEN c.sort_order IS NULL THEN c.code NOT IN ('INSUMOS','EMPAQUES') ELSE c.show_web END
        FROM orden o WHERE o.id = c.id AND (c.sort_order IS NULL OR c.color IS NULL)
        SQL;

    /** Productos que cuentan (los de venta, sin insumos ni empaques). */
    private const DE_VENTA = ['GOODS', 'SERVICE', 'COMBO'];

    /**
     * Lista con productos, ventas y kilos de los últimos $dias por categoría, y cifras.
     * Ventas: comprobantes emitidos (facturas y boletas) menos notas de crédito, de las marcas del usuario.
     */
    public static function lista(int $dias, array $marcas): array
    {
        $cats = DB::table('product_categories')->orderByRaw('coalesce(sort_order, 99999)')->orderBy('name')
            ->get(['id', 'code', 'name', 'line', 'sort_order', 'color', 'show_pos', 'show_web', 'status', 'description', 'source']);

        $productos = DB::table('products')->whereIn('product_type', self::DE_VENTA)->where('status', '<>', 'INACTIVE')
            ->when($marcas, fn ($q) => $q->whereIn('brand_id', $marcas));
        $porCat = (clone $productos)->selectRaw('category_id, count(*) as n')->groupBy('category_id')->pluck('n', 'category_id');

        $hasta = now('America/Lima')->toDateString();
        $desde = now('America/Lima')->subDays($dias - 1)->toDateString();
        $ventas = DB::table('sales_document_lines as l')
            ->join('sales_documents as d', 'd.id', '=', 'l.sales_document_id')
            ->join('product_variants as v', 'v.id', '=', 'l.variant_id')
            ->join('products as p', 'p.id', '=', 'v.product_id')
            ->where('d.status', '<>', 'VOIDED')->whereIn('d.doc_type', ['INVOICE', 'RECEIPT', 'CREDIT_NOTE'])
            ->whereBetween('d.issue_date', [$desde, $hasta])
            ->when($marcas, fn ($q) => $q->whereIn('d.brand_id', $marcas))
            ->selectRaw("p.category_id,
                sum(CASE WHEN d.doc_type = 'CREDIT_NOTE' THEN -l.total ELSE l.total END) AS monto,
                sum(CASE WHEN l.uom_code = 'KGM' THEN (CASE WHEN d.doc_type = 'CREDIT_NOTE' THEN -l.qty ELSE l.qty END) ELSE 0 END) AS kg,
                sum(CASE WHEN l.uom_code <> 'KGM' THEN (CASE WHEN d.doc_type = 'CREDIT_NOTE' THEN -l.qty ELSE l.qty END) ELSE 0 END) AS unidades")
            ->groupBy('p.category_id')->get()->keyBy('category_id');

        $total = round((float) $ventas->sum('monto'), 2);
        $filas = $cats->map(function ($c) use ($porCat, $ventas, $total) {
            $v = $ventas[$c->id] ?? null;
            $monto = round((float) ($v->monto ?? 0), 2);

            return [
                'id' => $c->id, 'code' => $c->code, 'name' => $c->name, 'line' => $c->line, 'linea' => self::nombreLinea($c->line),
                'sort_order' => $c->sort_order, 'color' => $c->color, 'show_pos' => (bool) $c->show_pos, 'show_web' => (bool) $c->show_web,
                'status' => $c->status, 'description' => $c->description,
                'productos' => (int) ($porCat[$c->id] ?? 0),
                'ventas' => $monto, 'kg' => round((float) ($v->kg ?? 0), 1), 'unidades' => round((float) ($v->unidades ?? 0), 1),
                'participacion' => $total ? round($monto / $total * 100, 1) : 0,
            ];
        })->values();

        // products.category_id es obligatorio: un producto queda sin categoría solo si la suya no existe (no debería).
        $sin = (clone $productos)->whereNotExists(fn ($e) => $e->from('product_categories as c')->whereColumn('c.id', 'products.category_id'))->count();

        $top = $filas->sortByDesc('ventas')->first();

        return [
            'dias' => $dias,
            'categorias' => $filas,
            'cifras' => [
                'activas' => $filas->where('status', 'ACTIVE')->count(),
                'inactivas' => $filas->where('status', 'INACTIVE')->count(),
                'sin_categoria' => $sin,
                'ventas' => $total,
                'top' => $top && $top['ventas'] > 0 ? ['name' => $top['name'], 'participacion' => $top['participacion']] : null,
            ],
            'opciones' => [
                'lineas' => collect(ProductoController::LINEAS)->map(fn ($l) => ['value' => $l, 'label' => self::nombreLinea($l)])->values(),
                'colores' => collect(self::COLORES)->map(fn ($n, $c) => ['value' => $c, 'label' => $n])->values(),
            ],
        ];
    }

    /** Productos de una categoría (para moverlos), de las marcas del usuario. */
    public static function productos(string $id, array $marcas): array
    {
        DB::table('product_categories')->where('id', $id)->exists() || abort(404);

        return DB::table('products')->where('category_id', $id)->where('status', '<>', 'INACTIVE')
            ->when($marcas, fn ($q) => $q->whereIn('brand_id', $marcas))
            ->orderBy('code')->get(['id', 'code', 'name', 'line'])->all();
    }

    public static function guardar(?string $id, array $d): object
    {
        $actual = $id ? (DB::table('product_categories')->where('id', $id)->first() ?? abort(404)) : null;
        $code = preg_replace('/[^A-Z0-9_]/', '_', mb_strtoupper(trim($d['code'])));
        $name = trim($d['name']);
        if (DB::table('product_categories')->where('code', $code)->when($id, fn ($q) => $q->where('id', '<>', $id))->exists()) {
            RuleError::fail('RN-CAT-30', "Ya existe la categoría {$code}.");
        }
        if (DB::table('product_categories')->whereRaw('lower(trim(name)) = ?', [mb_strtolower($name)])->when($id, fn ($q) => $q->where('id', '<>', $id))->exists()) {
            RuleError::fail('RN-CAT-30', "Ya existe una categoría llamada «{$name}».");
        }
        $status = $d['status'] ?? 'ACTIVE';
        if ($actual && $status === 'INACTIVE') {
            $n = DB::table('products')->where('category_id', $id)->where('status', '<>', 'INACTIVE')->count();
            if ($n) {
                RuleError::fail('RN-CAT-31', "La categoría tiene {$n} producto(s) activo(s): muévelos a otra categoría antes de inactivarla.");
            }
        }
        if ($actual && $actual->line !== $d['line'] && DB::table('products')->where('category_id', $id)->where('status', '<>', 'INACTIVE')->exists()) {
            RuleError::fail('RN-CAT-31', 'La categoría tiene productos activos: para cambiar su línea, mueve los productos a una categoría de la otra línea.');
        }

        $fila = [
            'code' => $code, 'name' => $name, 'line' => $d['line'],
            'sort_order' => $d['sort_order'] ?? ($actual->sort_order ?? ((int) DB::table('product_categories')->max('sort_order') + 10)),
            'color' => $d['color'] ?? null, 'show_pos' => (bool) ($d['show_pos'] ?? true), 'show_web' => (bool) ($d['show_web'] ?? true),
            'status' => $status, 'description' => trim((string) ($d['description'] ?? '')) ?: null,
        ];

        return DB::transaction(function () use ($actual, $fila) {
            if ($actual) {
                DB::table('product_categories')->where('id', $actual->id)->update($fila + ['updated_at' => now()]);
                $id = $actual->id;
            } else {
                $id = DB::table('product_categories')->insertGetId($fila + ['source' => 'USER']);
            }
            Events::emit($actual ? 'category.changed' : 'category.created', 'product_categories', $id, ['code' => $fila['code'], 'status' => $fila['status']]);

            return DB::table('product_categories')->where('id', $id)->first();
        });
    }

    /** Mueve productos (los indicados, o todos los de las marcas del usuario) a otra categoría activa. */
    public static function mover(string $desde, string $hacia, ?array $ids, array $marcas): int
    {
        DB::table('product_categories')->where('id', $desde)->exists() || abort(404);
        $destino = DB::table('product_categories')->where('id', $hacia)->first();
        if (! $destino || $destino->status !== 'ACTIVE') {
            RuleError::fail('RN-CAT-31', 'Elige una categoría de destino activa.');
        }
        if ($desde === $hacia) {
            RuleError::fail('RN-CAT-31', 'La categoría de destino es la misma.');
        }
        $productos = DB::table('products')->where('category_id', $desde)
            ->when($marcas, fn ($q) => $q->whereIn('brand_id', $marcas))
            ->when($ids !== null, fn ($q) => $q->whereIn('id', $ids))->get(['id', 'code', 'name', 'line', 'product_type', 'web_sync_status']);
        if ($productos->isEmpty()) {
            RuleError::fail('RN-CAT-31', 'Marca al menos un producto para mover.');
        }

        // Si cambia la línea, los cortes de sus variantes activas deben aplicar a la nueva (CAT-04).
        $cambian = $productos->filter(fn ($p) => $p->product_type !== 'COMBO' && $p->line !== $destino->line);
        if ($cambian->isNotEmpty()) {
            $choques = DB::table('product_variants as v')->join('cut_types as t', 't.id', '=', 'v.cut_type_id')
                ->whereIn('v.product_id', $cambian->pluck('id'))->where('v.status', 'ACTIVE')
                ->whereRaw('NOT (t.applies_to_lines::jsonb @> ?::jsonb)', [json_encode([$destino->line])])
                ->distinct()->pluck('t.name');
            if ($choques->isNotEmpty()) {
                RuleError::fail('RN-CAT-31', 'Los cortes '.$choques->implode(', ').' no aplican a la línea '.self::nombreLinea($destino->line)
                    .': cambia esas variantes o elige una categoría de la misma línea.');
            }
        }

        return DB::transaction(function () use ($productos, $cambian, $destino, $desde) {
            foreach ($productos as $p) {
                $fila = ['category_id' => $destino->id, 'updated_at' => now()];
                if ($cambian->contains('id', $p->id)) {
                    $fila['line'] = $destino->line;
                }
                if ($p->web_sync_status === 'SYNCED') {
                    $fila['web_sync_status'] = 'PENDING'; // la tienda web agrupa por categoría: se vuelve a enviar
                }
                DB::table('products')->where('id', $p->id)->update($fila);
                if (isset($fila['line'])) {
                    DB::table('product_variants')->where('product_id', $p->id)->update(['line' => $destino->line, 'updated_at' => now()]);
                }
            }
            Events::emit('category.products_moved', 'product_categories', $destino->id, ['from' => $desde, 'count' => $productos->count()]);

            return $productos->count();
        });
    }

    /** Sube o baja una categoría y renumera de 10 en 10. */
    public static function reordenar(string $id, int $dir): void
    {
        $lista = DB::table('product_categories')->orderByRaw('coalesce(sort_order, 99999)')->orderBy('name')->pluck('id')->all();
        $i = array_search($id, $lista, true);
        if ($i === false) {
            abort(404);
        }
        $j = $i + $dir;
        if ($j < 0 || $j >= count($lista)) {
            return;
        }
        [$lista[$i], $lista[$j]] = [$lista[$j], $lista[$i]];
        DB::transaction(function () use ($lista, $id) {
            foreach ($lista as $k => $cid) {
                DB::table('product_categories')->where('id', $cid)->where(fn ($q) => $q->whereNull('sort_order')->orWhere('sort_order', '<>', ($k + 1) * 10))
                    ->update(['sort_order' => ($k + 1) * 10, 'updated_at' => now()]);
            }
            Events::emit('category.reordered', 'product_categories', $id, []);
        });
    }

    /** Crea las categorías típicas de una carnicería que falten. Devuelve cuántas creó. */
    public static function aplicarPlantilla(): int
    {
        $n = 0;
        $orden = (int) DB::table('product_categories')->max('sort_order');
        foreach (self::PLANTILLA as [$code, $name, $line, $color]) {
            if (DB::table('product_categories')->where('code', $code)->orWhereRaw('lower(name) = ?', [mb_strtolower($name)])->exists()) {
                continue;
            }
            $orden += 10;
            DB::table('product_categories')->insert(['code' => $code, 'name' => $name, 'line' => $line, 'color' => $color, 'sort_order' => $orden,
                'show_pos' => true, 'show_web' => true, 'status' => 'ACTIVE', 'source' => 'TEMPLATE']);
            $n++;
        }

        return $n;
    }

    public static function nombreLinea(?string $l): string
    {
        return [
            'RES' => 'Res', 'CERDO' => 'Cerdo', 'AVES' => 'Aves de corral', 'CORDERO' => 'Cordero', 'CUY' => 'Cuy', 'CONEJO' => 'Conejo',
            'CALDOS' => 'Caldos', 'EMBUTIDOS' => 'Embutidos', 'MANTECA' => 'Mantecas', 'ABARROTES' => 'Despensa', 'CAFE' => 'Café',
            'FRUTOS_SECOS' => 'Frutos secos', 'MERMELADAS' => 'Mermeladas', 'INFUSIONES' => 'Infusiones', 'COMBOS' => 'Combos', 'OTROS' => 'Otros',
        ][$l] ?? ($l ?: '—');
    }
}
