<?php

namespace App\Modulos\Cmp\Services;

use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * Etiquetas del cliente (customer_tags): las pone un flujo (paso «Poner etiqueta») o una persona desde la ficha del
 * cliente; sirven de condición en otros flujos y como regla de un segmento. Una sola vez por cliente, sin distinguir
 * mayúsculas: si ya la tiene, no se repite.
 */
final class Etiquetas
{
    public const MAX = 40;

    /** Texto limpio de una etiqueta (espacios de más fuera, hasta 40 caracteres) o null si queda vacío. */
    public static function normalizar(mixed $texto): ?string
    {
        $t = trim((string) preg_replace('/\s+/u', ' ', (string) $texto));
        $t = mb_substr($t, 0, self::MAX);

        return $t === '' ? null : $t;
    }

    /** Pone la etiqueta. Devuelve true si la puso y false si el cliente ya la tenía. */
    public static function poner(string $customerId, string $tag, string $origen = 'MANUAL', ?string $automationId = null, ?string $userId = null): bool
    {
        $tag = self::normalizar($tag) ?? RuleError::fail('RN-CMP-30', 'Escribe la etiqueta.');
        if (self::tiene($customerId, $tag)) {
            return false;
        }
        $id = DB::table('customer_tags')->insertGetId(['customer_id' => $customerId, 'tag' => $tag, 'source' => $origen, 'automation_id' => $automationId,
            'created_by' => $userId, 'created_at' => now()], 'id');
        Events::emit('customer.tagged', 'customer_tags', $id, ['customer_id' => $customerId, 'tag' => $tag, 'source' => $origen]);

        return true;
    }

    public static function quitar(string $customerId, string $id, string $userId): void
    {
        $t = DB::table('customer_tags')->where('id', $id)->where('customer_id', $customerId)->first() ?? abort(404);
        DB::table('customer_tags')->where('id', $t->id)->delete();
        Events::emit('customer.untagged', 'customer_tags', $t->id, ['customer_id' => $customerId, 'tag' => $t->tag, 'by' => $userId]);
    }

    public static function tiene(string $customerId, string $tag): bool
    {
        return DB::table('customer_tags')->where('customer_id', $customerId)->whereRaw('lower(tag) = lower(?)', [$tag])->exists();
    }

    /** Las etiquetas de un cliente, con quién o qué flujo las puso. */
    public static function deCliente(string $customerId): array
    {
        return DB::table('customer_tags as t')->leftJoin('automations as a', 'a.id', '=', 't.automation_id')->leftJoin('users as u', 'u.id', '=', 't.created_by')
            ->where('t.customer_id', $customerId)->orderBy('t.tag')
            ->get(['t.id', 't.tag', 't.source', 't.created_at', 'a.code as automation_code', 'u.name as created_by_name'])->all();
    }

    /** Las etiquetas que existen en la empresa (para elegir en un segmento o en una condición), con cuántos clientes la tienen. */
    public static function todas(): array
    {
        return DB::table('customer_tags')->selectRaw('min(tag) AS tag, count(*) AS n')->groupByRaw('lower(tag)')->orderByRaw('lower(tag)')->limit(500)
            ->get()->map(fn ($x) => ['tag' => $x->tag, 'customers' => (int) $x->n])->all();
    }

    /** Ids de clientes con alguna de las etiquetas. */
    public static function clientesCon(array $tags): array
    {
        $tags = array_values(array_filter(array_map(fn ($t) => self::normalizar($t), $tags)));
        if (! $tags) {
            return [];
        }

        return DB::table('customer_tags')->whereIn(DB::raw('lower(tag)'), array_map('mb_strtolower', $tags))->distinct()->pluck('customer_id')->all();
    }

    /** Para la fusión de clientes: deja solo una por etiqueta (las del fusionado que el sobreviviente ya tiene se borran). */
    public static function antesDeFusionar(string $sobreviviente, string $fusionado): void
    {
        DB::table('customer_tags as m')->where('m.customer_id', $fusionado)
            ->whereExists(fn ($q) => $q->from('customer_tags as s')->where('s.customer_id', $sobreviviente)->whereRaw('lower(s.tag) = lower(m.tag)'))
            ->delete();
    }
}
