<?php

namespace App\Http\Inicio;

use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/** Utilidades comunes para los resolvedores de Inicio por rol (01-inicio-por-rol). */
final class Ayuda
{
    public static function hoy(): string
    {
        return now('America/Lima')->toDateString();
    }

    /** @return array{0: string, 1: string} */
    public static function rangoMes(): array
    {
        $ahora = now('America/Lima');

        return [$ahora->copy()->startOfMonth()->toDateString(), $ahora->copy()->endOfMonth()->toDateString()];
    }

    /** «1 pedido», «6 pedidos»: la cantidad con su palabra en singular o plural. */
    public static function cuantos(int $n, string $uno, string $varios): string
    {
        return $n.' '.($n === 1 ? $uno : $varios);
    }

    /** Construye una tarjeta en el formato oficial de GET /v1/me/inicio. */
    public static function tarjeta(
        string $clave,
        string $titulo,
        int|float|string $valor,
        string $formato,
        string $detalle,
        string $url,
        ?string $tono = null,
        ?float $meta = null,
    ): array {
        $out = [
            'clave' => $clave,
            'titulo' => $titulo,
            'valor' => $valor,
            'formato' => $formato,
            'detalle' => $detalle,
            'url' => $url,
        ];
        if ($tono !== null) {
            $out['tono'] = $tono;
        }
        if ($meta !== null && $meta > 0) {
            $out['meta'] = round($meta, 2);
        }

        return $out;
    }

    public static function pedidosBase(array $access): Builder
    {
        return DB::table('sales_orders')
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e));
    }

    public static function cobrosVencidos(array $access, string $hoy): array
    {
        $r = DB::table('sales_documents')
            ->where('status', 'ISSUED')
            ->where('balance', '>', 0)
            ->whereNotNull('due_date')
            ->where('due_date', '<', $hoy)
            ->when($access['brands'] ?? null, fn ($q, $b) => $q->whereIn('brand_id', $b))
            ->when($access['establishments'] ?? null, fn ($q, $e) => $q->whereIn('establishment_id', $e))
            ->selectRaw('count(*) as cantidad, coalesce(sum(balance), 0) as monto')
            ->first();

        return ['cantidad' => (int) ($r->cantidad ?? 0), 'monto' => round((float) ($r->monto ?? 0), 2)];
    }

    public static function alertasUsuario(User $user, array $access): int
    {
        return (int) DB::table('notifications')
            ->whereNull('read_at')
            ->where(fn ($q) => $q->where('user_id', $user->id)->orWhere(fn ($x) => $x->whereNull('user_id')->whereIn('role', $access['roles'] ?? [])))
            ->count();
    }

    /** Lee la meta vigente de un indicador desde kpi_targets (opcional). */
    public static function metaVigente(string $kpiCode, string $hoy): ?float
    {
        try {
            $v = DB::table('kpi_targets as t')
                ->join('kpi_definitions as d', 'd.id', '=', 't.kpi_id')
                ->where('d.code', $kpiCode)
                ->where('t.valid_from', '<=', $hoy)
                ->where(fn ($q) => $q->whereNull('t.valid_to')->orWhere('t.valid_to', '>=', $hoy))
                ->orderByDesc('t.valid_from')
                ->value('t.target');

            return $v !== null ? (float) $v : null;
        } catch (\Throwable) {
            return null;
        }
    }

    /** Busca el employee_id vinculado al usuario por correo (para roles de planta). */
    public static function empleadoId(User $user): ?string
    {
        if (! $user->email) {
            return null;
        }

        $id = DB::table('employees')
            ->whereRaw('lower(email) = ?', [mb_strtolower($user->email)])
            ->value('id');

        return is_string($id) ? $id : null;
    }

    /** Ejecuta una consulta de resumen de forma segura (con savepoint si hay transacción abierta). */
    public static function seguro(callable $fn, mixed $defecto = 0): mixed
    {
        try {
            return DB::transactionLevel() > 0 ? DB::transaction(fn () => $fn()) : $fn();
        } catch (\Throwable) {
            return $defecto;
        }
    }
}
