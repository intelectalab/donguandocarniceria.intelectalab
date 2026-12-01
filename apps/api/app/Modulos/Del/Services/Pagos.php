<?php

namespace App\Modulos\Del\Services;

use App\Models\User;
use App\Modulos\Caj\Services\Cobros;
use App\Support\Access;
use App\Support\Events;
use App\Support\Params;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * DEL-23 Pagos por validar (RN-DEL-23): el pago a la cuenta de la empresa (transferencia o depósito) lo
 * valida el vendedor del pedido, supervisión de ventas, administración o gerencia con el número de operación antes de que
 * la ruta salga. Un número de operación no se usa dos veces y el monto no puede ser menor a lo pendiente. Lo que el
 * repartidor cobra en la puerta con Yape o Plin de la empresa también lo revisa el vendedor; si no llegó, el cobro se revierte.
 * Se apaga con el parámetro del_seller_payment_check.
 */
final class Pagos
{
    /**
     * Pago a una cuenta de la empresa antes del despacho: lo valida el vendedor y la ruta no sale sin eso. En este sistema
     * un pedido con Yape o Plin se cobra en la puerta (contra entrega): ese cobro se revisa después (EN_ENTREGA).
     */
    public const MEDIOS = ['TRANSFER', 'DEPOSIT'];

    /** Medios de la empresa que el repartidor cobra en la puerta y que el vendedor revisa después. */
    public const EN_ENTREGA = ['YAPE', 'PLIN'];

    /** Roles que validan cualquier pedido de su alcance; los demás, solo los suyos. */
    public const SUPERVISAN = ['GERENTE', 'ADMIN_SISTEMA', 'SUPERVISORA_VENTAS', 'ADMINISTRACION', 'CAJERO'];

    /** Los pedidos de la demostración ya en curso y pagados por esos medios quedan validados (carga inicial). */
    public const VALIDADOS_INICIALES = <<<'SQL'
        UPDATE sales_orders o SET pay_check_status = 'VALIDATED', pay_check_by = o.seller_id, pay_check_by_name = 'Carga inicial',
            pay_check_at = coalesce(o.created_at, now()), pay_check_amount = o.paid_amount
        FROM payment_methods m
        WHERE m.id = o.payment_method_id AND m.code IN ('TRANSFER','DEPOSIT') AND o.pay_check_status IS NULL
          AND o.status NOT IN ('DRAFT','CANCELLED') AND coalesce(o.paid_amount, 0) >= coalesce(o.final_total, o.estimated_total, 0) - 0.05
        SQL;

    private const CERRADOS = ['DRAFT', 'CANCELLED', 'DELIVERED', 'CLOSED'];

    public static function activa(): bool
    {
        $v = Params::get('del_seller_payment_check');

        return ! in_array($v, [false, 0, '0', 'false', 'no'], true);
    }

    public static function supervisa(User $u): bool
    {
        $a = Access::for($u);

        return $a['all_permissions'] || (bool) array_intersect(self::SUPERVISAN, $a['roles']);
    }

    public static function pendiente(object $o): float
    {
        return round(max(0, (float) ($o->final_total ?? $o->estimated_total ?? 0) - (float) ($o->paid_amount ?? 0)), 2);
    }

    /** Pedidos que necesitan la validación (sin filtrar por usuario). */
    private static function porValidar()
    {
        return DB::table('sales_orders as o')->join('payment_methods as m', 'm.id', '=', 'o.payment_method_id')
            ->whereIn('m.code', self::MEDIOS)->where('o.fulfillment', '<>', 'PICKUP')->whereNotIn('o.status', self::CERRADOS)
            ->where(fn ($q) => $q->whereNull('o.pay_check_status')->orWhere('o.pay_check_status', '<>', 'VALIDATED'));
    }

    /** La ruta no sale con pedidos pagados a la cuenta de la empresa sin validar y con saldo (Rutas::salir). */
    public static function exigirAntesDeSalir(array $pedidos): void
    {
        if (! self::activa() || ! $pedidos) {
            return;
        }
        $malos = self::porValidar()->whereIn('o.id', $pedidos)
            ->whereRaw('coalesce(o.final_total, o.estimated_total, 0) - coalesce(o.paid_amount, 0) > 0.05')->orderBy('o.number')->pluck('o.number');
        if ($malos->isNotEmpty()) {
            RuleError::fail('RN-DEL-23', $malos->implode(', ').': falta que el vendedor valide el pago a la cuenta de la empresa (Pagos por validar). Sácalo(s) de la ruta o pide la validación.');
        }
    }

    public static function pantalla(User $u): array
    {
        $sup = self::supervisa($u);
        $marcas = Access::for($u)['brands'];
        $locales = Access::for($u)['establishments'];
        $alcance = fn ($q, string $a = 'o') => $q->when($marcas, fn ($w) => $w->whereIn("{$a}.brand_id", $marcas))
            ->when($locales, fn ($w) => $w->whereIn("{$a}.establishment_id", $locales))
            ->when(! $sup, fn ($w) => $w->where("{$a}.seller_id", $u->id));
        $usuarios = DB::table('users')->pluck('name', 'id');

        $pedidos = $alcance(self::porValidar()->leftJoin('customers as c', 'c.id', '=', 'o.customer_id'))
            ->orderBy('o.delivery_date')->orderBy('o.number')
            ->get(['o.id', 'o.number', 'o.delivery_date', 'o.status', 'o.seller_id', 'o.customer_id', 'c.full_name as cliente', 'm.name as medio', 'm.code as medio_code',
                'o.final_total', 'o.estimated_total', 'o.paid_amount', 'o.pay_check_status', 'o.pay_check_reason', 'o.pay_check_by_name', 'o.pay_check_at'])
            ->map(fn ($o) => [
                'id' => $o->id, 'number' => $o->number, 'delivery_date' => $o->delivery_date, 'cliente' => $o->cliente ?? '—', 'vendedor' => $usuarios[$o->seller_id] ?? '—',
                'medio' => $o->medio, 'total' => (float) ($o->final_total ?? $o->estimated_total), 'pagado' => (float) $o->paid_amount, 'por_validar' => self::pendiente($o),
                'rechazado' => $o->pay_check_status === 'REJECTED', 'motivo' => $o->pay_check_reason, 'rechazado_por' => $o->pay_check_by_name, 'rechazado_at' => $o->pay_check_at,
                'puede' => $sup || $o->seller_id === $u->id,
            ])->values();

        $cobros = DB::table('payments as p')->join('payment_methods as m', 'm.id', '=', 'p.payment_method_id')
            ->join('payment_allocations as a', 'a.payment_id', '=', 'p.id')->join('sales_orders as o', 'o.id', '=', 'a.order_id')
            ->leftJoin('customers as c', 'c.id', '=', 'p.customer_id')
            ->where('p.validation_status', 'PENDING')->where('p.status', 'CONFIRMED');
        $cobros = $alcance($cobros)->orderBy('p.paid_at')
            ->get(['p.id', 'p.number', 'p.paid_at', 'p.amount', 'p.reference', 'm.name as medio', 'o.number as pedido', 'c.full_name as cliente', 'p.collected_by_user_id', 'o.seller_id'])
            ->unique('id')->map(fn ($p) => [
                'id' => $p->id, 'number' => $p->number, 'paid_at' => $p->paid_at, 'pedido' => $p->pedido, 'cliente' => $p->cliente ?? '—', 'medio' => $p->medio,
                'reference' => $p->reference, 'amount' => (float) $p->amount, 'repartidor' => $usuarios[$p->collected_by_user_id] ?? '—', 'vendedor' => $usuarios[$p->seller_id] ?? '—',
            ])->values();

        $validados = $alcance(DB::table('sales_orders as o')->leftJoin('customers as c', 'c.id', '=', 'o.customer_id')->where('o.pay_check_status', 'VALIDATED'))
            ->orderByDesc('o.pay_check_at')->limit(200)
            ->get(['o.id', 'o.number', 'c.full_name as cliente', 'o.pay_check_reference', 'o.pay_check_amount', 'o.pay_check_by_name', 'o.pay_check_at', 'o.pay_check_note'])
            ->map(fn ($o) => ['id' => $o->id, 'number' => $o->number, 'cliente' => $o->cliente ?? '—', 'reference' => $o->pay_check_reference,
                'amount' => (float) $o->pay_check_amount, 'por' => $o->pay_check_by_name, 'at' => $o->pay_check_at, 'note' => $o->pay_check_note])->values();

        $hoy = now('America/Lima')->startOfDay()->utc();

        return [
            'activa' => self::activa(), 'supervisa' => $sup,
            'pedidos' => $pedidos, 'cobros' => $cobros, 'validados' => $validados,
            'cifras' => [
                'pedidos' => $pedidos->where('rechazado', false)->count(), 'rechazados' => $pedidos->where('rechazado', true)->count(),
                'monto' => round($pedidos->sum('por_validar'), 2), 'cobros' => $cobros->count(), 'monto_cobros' => round($cobros->sum('amount'), 2),
                'rechazados_hoy' => $alcance(DB::table('sales_orders as o')->where('o.pay_check_status', 'REJECTED')->where('o.pay_check_at', '>=', $hoy))->count(),
            ],
        ];
    }

    /** Valida el pago: registra el cobro de lo pendiente (si falta) y deja constancia de quién validó. */
    public static function validar(string $orderId, array $d, User $u): array
    {
        return DB::transaction(function () use ($orderId, $d, $u) {
            $o = self::pedido($orderId, $u, true);
            $m = DB::table('payment_methods')->where('id', $o->payment_method_id)->first(['id', 'code', 'name', 'kind']);
            if (! $m || ! in_array($m->code, self::MEDIOS, true)) {
                RuleError::fail('RN-DEL-23', "{$o->number} no se paga a una cuenta de la empresa.");
            }
            if ($o->pay_check_status === 'VALIDATED') {
                RuleError::fail('RN-DEL-23', "El pago de {$o->number} ya está validado.");
            }
            $ref = trim((string) ($d['reference'] ?? ''));
            if (mb_strlen($ref) < 4) {
                RuleError::fail('RN-DEL-23', 'Escribe el número de operación que aparece en el voucher o en la app del banco.');
            }
            $dup = DB::table('payments')->where('payment_method_id', $m->id)->where('status', 'CONFIRMED')->whereRaw('upper(trim(reference)) = ?', [mb_strtoupper($ref)])->value('number');
            if ($dup) {
                RuleError::fail('RN-DEL-23', "El número de operación {$ref} ya se usó en el cobro {$dup}: no se valida dos veces el mismo pago.");
            }
            $pend = self::pendiente($o);
            $monto = round((float) ($d['amount'] ?? $pend), 2);
            if ($monto <= 0) {
                RuleError::fail('RN-DEL-23', 'El monto validado debe ser mayor que cero.');
            }
            if ($monto + 0.05 < $pend) {
                RuleError::fail('RN-DEL-23', 'El pago ('.Base::soles($monto).') no cubre el pedido ('.Base::soles($pend).' pendiente). Pide la diferencia o cambia la forma de pago.');
            }
            $pago = null;
            if ($pend > 0.005) {
                $p = Cobros::registrar(['customer_id' => $o->customer_id, 'method' => $m->code, 'cash_account_id' => self::cuenta($m, $o), 'amount' => $monto, 'reference' => $ref, 'paid_at' => now(),
                    'brand_id' => $o->brand_id, 'establishment_id' => $o->establishment_id, 'notes' => "Validado por el vendedor antes del despacho (DEL-23)",
                    'to_balance' => $monto - $pend > 0.005, 'applications' => [['order_id' => $o->id, 'amount' => min($monto, $pend)]]], $u);
                $pago = $p->id;
                DB::table('payments')->where('id', $pago)->update(['validation_status' => 'VALIDATED', 'validation_stage' => 'BEFORE_DISPATCH', 'validation_by' => $u->id,
                    'validation_at' => now(), 'updated_at' => now()]);
            }
            DB::table('sales_orders')->where('id', $o->id)->update([
                'pay_check_status' => 'VALIDATED', 'pay_check_by' => $u->id, 'pay_check_by_name' => mb_substr($u->name, 0, 120), 'pay_check_at' => now(),
                'pay_check_reference' => mb_substr($ref, 0, 40), 'pay_check_amount' => $monto, 'pay_check_payment_id' => $pago, 'pay_check_reason' => null,
                'pay_check_note' => isset($d['note']) ? (mb_substr(trim((string) $d['note']), 0, 255) ?: null) : null, 'updated_at' => now(),
            ]);
            Events::emit('order.payment_validated', 'sales_orders', $o->id, ['number' => $o->number, 'amount' => $monto, 'payment_id' => $pago, 'by' => $u->id]);

            return ['ok' => true, 'number' => $o->number, 'payment_id' => $pago];
        });
    }

    /** No validar: el pedido no sale a reparto hasta validar el pago; se avisa a coordinación. */
    public static function rechazar(string $orderId, string $motivo, User $u): void
    {
        DB::transaction(function () use ($orderId, $motivo, $u) {
            $o = self::pedido($orderId, $u, true);
            if ($o->pay_check_status === 'VALIDATED') {
                RuleError::fail('RN-DEL-23', "El pago de {$o->number} ya está validado.");
            }
            $motivo = trim($motivo);
            DB::table('sales_orders')->where('id', $o->id)->update(['pay_check_status' => 'REJECTED', 'pay_check_by' => $u->id, 'pay_check_by_name' => mb_substr($u->name, 0, 120),
                'pay_check_at' => now(), 'pay_check_reason' => mb_substr($motivo, 0, 255), 'updated_at' => now()]);
            Base::avisar(['role' => 'COORDINADOR_DELIVERY'], "Pago no validado · {$o->number}", "{$u->name}: {$motivo}. El pedido no sale a reparto hasta validar el pago.", 'DEL-23', $o->id, 'bad');
            Events::emit('order.payment_rejected', 'sales_orders', $o->id, ['number' => $o->number, 'reason' => $motivo, 'by' => $u->id]);
        });
    }

    /** Cobro de la entrega por revisar: llegó (queda validado) o no llegó (se revierte y se avisa a cobranza). */
    public static function revisar(string $paymentId, bool $llego, ?string $motivo, User $u): void
    {
        DB::transaction(function () use ($paymentId, $llego, $motivo, $u) {
            $p = DB::table('payments')->where('id', $paymentId)->lockForUpdate()->first() ?? abort(404, 'No se encontró el cobro.');
            $orderId = DB::table('payment_allocations')->where('payment_id', $p->id)->whereNotNull('order_id')->value('order_id');
            $o = $orderId ? self::pedido($orderId, $u) : abort(404, 'No se encontró el cobro.');
            if ($p->validation_status !== 'PENDING' || $p->status !== 'CONFIRMED') {
                RuleError::fail('RN-DEL-23', "El cobro {$p->number} ya fue revisado.");
            }
            if ($llego) {
                DB::table('payments')->where('id', $p->id)->update(['validation_status' => 'VALIDATED', 'validation_by' => $u->id, 'validation_at' => now(), 'updated_at' => now()]);
                Events::emit('payment.validated', 'payments', $p->id, ['number' => $p->number, 'by' => $u->id]);

                return;
            }
            $motivo = trim((string) $motivo);
            if (mb_strlen($motivo) < 5) {
                RuleError::fail('RN-DEL-23', 'Escribe por qué no corresponde el cobro (al menos 5 letras).');
            }
            Cobros::revertir($p->id, 'No validado por el vendedor: '.$motivo, $u);
            DB::table('payments')->where('id', $p->id)->update(['validation_status' => 'REJECTED', 'validation_by' => $u->id, 'validation_at' => now(),
                'validation_reason' => mb_substr($motivo, 0, 255), 'updated_at' => now()]);
            Base::avisar(['role' => 'CAJERO'], "Cobro rechazado por el vendedor · {$p->number}",
                Base::soles((float) $p->amount).' op. '.($p->reference ?: '—')." del pedido {$o->number}: {$motivo}. Coordina el cobro con el cliente.", 'DEL-23', $p->id, 'bad');
        });
    }

    /** Tras un cobro contra entrega a la cuenta de la empresa (Yape o Plin): queda por revisar y se avisa al vendedor. */
    public static function alCobrarEnLaEntrega(string $paymentId, object $o, string $medio, User $u): void
    {
        if (! self::activa() || ! in_array($medio, self::EN_ENTREGA, true)) {
            return;
        }
        DB::table('payments')->where('id', $paymentId)->update(['validation_status' => 'PENDING', 'validation_stage' => 'ON_DELIVERY', 'updated_at' => now()]);
        if ($o->seller_id) {
            $p = DB::table('payments')->where('id', $paymentId)->first(['amount', 'reference']);
            Base::avisar(['user_id' => $o->seller_id], "Revisa el pago de {$o->number}",
                Base::soles((float) $p->amount).' por '.(Base::MEDIOS_COBRO[$medio] ?? $medio).', op. '.($p->reference ?: '—').'. Revísalo en Pagos por validar.', 'DEL-23', $paymentId);
        }
    }

    /** La cuenta de la empresa que recibe ese medio (de la marca del pedido, si tiene una propia). */
    private static function cuenta(object $m, object $o): string
    {
        $tipos = \App\Modulos\Caj\Services\Base::CUENTAS_DEL_MEDIO[$m->kind] ?? [];
        $id = DB::table('cash_accounts')->where('status', 'ACTIVE')->whereIn('account_type', $tipos ?: ['-'])
            ->where(fn ($q) => $q->whereNull('brand_id')->orWhere('brand_id', $o->brand_id))
            ->orderByRaw('brand_id IS NULL')->orderByRaw('code = ? desc', [$m->code])->orderBy('code')->value('id');
        if (! $id) {
            RuleError::fail('RN-DEL-23', "No hay una cuenta activa de la empresa que reciba {$m->name}: configúrala en Cajas y cuentas.");
        }

        return $id;
    }

    /** El pedido, dentro del alcance; con $validar, solo si el usuario puede validarlo. */
    private static function pedido(string $id, User $u, bool $bloquear = false): object
    {
        $q = DB::table('sales_orders')->where('id', $id);
        $o = $bloquear ? $q->lockForUpdate()->first() : $q->first();
        $a = Access::for($u);
        if (! $o || ($a['brands'] && ! in_array($o->brand_id, $a['brands'], true)) || ($a['establishments'] && ! in_array($o->establishment_id, $a['establishments'], true))) {
            abort(404, 'No se encontró el pedido.');
        }
        if (! self::supervisa($u) && $o->seller_id !== $u->id) {
            RuleError::fail('RN-DEL-23', 'Valida el pago el vendedor del pedido, supervisión de ventas, administración o gerencia.');
        }

        return $o;
    }
}
