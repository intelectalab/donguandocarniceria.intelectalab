<?php

namespace App\Modulos\Cmp\Http\Controllers;

use App\Models\User;
use App\Support\Access;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/** RN-CMP-19: quien tiene marcas asignadas solo trabaja segmentos, campañas y cupones de esas marcas. */
final class Alcance
{
    /** @return string[]|null null = todas las marcas */
    public static function marcas(User $u): ?array
    {
        $m = Access::for($u)['brands'] ?? [];

        return $m ?: null;
    }

    public static function exigir(User $u, ?string $brandId): void
    {
        $m = self::marcas($u);
        if ($brandId && $m !== null && ! in_array($brandId, $m, true)) {
            RuleError::fail('RN-CMP-19', 'Esa marca no está en tu alcance.');
        }
    }

    /** La fila existente (campaña, segmento o cupón) también debe ser de una marca del alcance (análisis #36). */
    public static function exigirFila(User $u, string $tabla, string $id): void
    {
        $fila = DB::table($tabla)->where('id', $id)->first(['brand_id']) ?? abort(404);
        $m = self::marcas($u);
        if ($fila->brand_id && $m !== null && ! in_array($fila->brand_id, $m, true)) {
            abort(404);
        }
    }

    public static function filtrar($q, User $u, string $col = 'brand_id')
    {
        $m = self::marcas($u);

        return $m === null ? $q : $q->where(fn ($w) => $w->whereIn($col, $m)->orWhereNull($col));
    }
}
