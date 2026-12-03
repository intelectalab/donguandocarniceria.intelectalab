<?php

namespace App\Modulos\Plt\Services;

use App\Models\User;
use App\Support\Access;
use Illuminate\Support\Facades\DB;

/**
 * Escanear desde la barra de arriba (como el prototipo 2.5): reconoce un código leído con la cámara,
 * la pistola o escrito a mano y dice a qué pantalla llevarlo.
 * Solo busca coincidencias exactas y respeta:
 *  - la empresa: todo pasa por RLS;
 *  - los módulos: solo los encendidos que el rol puede ver (Access::module, letra L);
 *  - el alcance: marcas y locales del usuario.
 */
final class Escaneo
{
    /** @return array{encontrado: bool, tipo?: string, titulo?: string, url?: string} */
    public static function resolver(string $codigo, User $quien): array
    {
        $codigo = trim(mb_substr($codigo, 0, 100));
        if ($codigo === '') {
            return ['encontrado' => false];
        }

        $a = Access::for($quien);
        $ve = fn (string $m) => Access::module($quien, $m, 'L');
        $marcas = $a['brands'];
        $locales = $a['establishments'];
        $igual = fn (string $col) => [DB::raw("upper({$col})"), mb_strtoupper($codigo)];

        if ($ve('PED')) {
            $o = DB::table('sales_orders as o')->where(...$igual('o.number'))
                ->when($marcas, fn ($w) => $w->where(fn ($x) => $x->whereNull('o.brand_id')->orWhereIn('o.brand_id', $marcas)))
                ->when($locales, fn ($w) => $w->where(fn ($x) => $x->whereNull('o.establishment_id')->orWhereIn('o.establishment_id', $locales)))
                ->first(['o.id', 'o.number']);
            if ($o) {
                return self::hallado('Pedido', $o->number, '/m/ped/ped-03?id='.$o->id);
            }
        }

        if ($ve('ALM')) {
            $l = DB::table('lots')->where(...$igual('code'))->first(['id', 'code']);
            if ($l) {
                return self::hallado('Lote', $l->code, '/m/alm/alm-05?lote='.$l->id);
            }
            $v = DB::table('product_variants')->where(fn ($w) => $w->where(...$igual('sku'))->orWhere(...$igual('barcode')))
                ->when($marcas, fn ($w) => $w->where(fn ($x) => $x->whereNull('brand_id')->orWhereIn('brand_id', $marcas)))
                ->first(['id', 'name']);
            if ($v) {
                return self::hallado('Producto', $v->name, '/m/alm/alm-03?variant='.$v->id);
            }
        }

        if ($ve('EQU')) {
            $e = DB::table('equipment')->where(fn ($w) => $w->where(...$igual('qr_code'))->orWhere(...$igual('code')))
                ->when($locales, fn ($w) => $w->whereIn('establishment_id', $locales))
                ->first(['id', 'name', 'code']);
            if ($e) {
                return self::hallado('Equipo', "{$e->code} · {$e->name}", '/m/equ/equ-07?id='.$e->id);
            }
        }

        return ['encontrado' => false];
    }

    private static function hallado(string $tipo, string $titulo, string $url): array
    {
        return ['encontrado' => true, 'tipo' => $tipo, 'titulo' => $titulo, 'url' => $url];
    }
}
