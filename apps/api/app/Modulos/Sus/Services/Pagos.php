<?php

namespace App\Modulos\Sus\Services;

use App\Modulos\Ops\Services\Consola;
use App\Modulos\Sus\Services\Pasarelas\Pasarela;
use App\Modulos\Sus\Services\Pasarelas\PasarelaFake;
use App\Support\Paginas;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;

/**
 * SUS-13 Cobros y conciliación.
 *  - Se cobra con el medio de pago guardado de la empresa (solo el token, RN-SUS-20) por el adaptador de la pasarela
 *    (sus_gateway; FAKE mientras no se elija una real, D-SUS-02).
 *  - El resultado llega por el aviso firmado de la pasarela. Cada aviso queda crudo en saas_gateway_events; uno con
 *    firma inválida no tiene efecto y uno repetido tampoco (RN-SUS-13: un cobro por referencia).
 *  - Aprobado: el comprobante se marca pagado si lo cubre (RN-SUS-14) y la suscripción vuelve a activa (RN-SUS-10).
 *    Rechazado: la suscripción pasa a «con deuda».
 *  - Conciliación: los cobros aprobados se juntan con el abono de la pasarela; la diferencia es la comisión.
 */
final class Pagos
{
    public const ESTADOS = ['PENDING' => 'Esperando a la pasarela', 'APPROVED' => 'Aprobado', 'DECLINED' => 'Rechazado'];

    public const ORIGENES = ['AUTO' => 'Corrida mensual', 'RETRY' => 'Reintento de mora', 'CONSOLE' => 'Desde la consola', 'CUSTOMER' => 'La empresa'];

    public static function pasarela(?string $codigo = null): Pasarela
    {
        return match ($codigo ?? self::codigo()) {
            'FAKE' => \App\Support\Simulado::permitido() ? new PasarelaFake
                : RuleError::fail('RN-SUS-20', 'La pasarela de pagos todavía no está conectada: en este servidor no se cobran tarjetas de prueba.'),
            default => RuleError::fail('RN-SUS-20', 'La pasarela configurada todavía no tiene adaptador.'),
        };
    }

    /** Cobro de un comprobante emitido con saldo, con el medio de pago activo de la empresa. */
    public static function cobrar(string $facturaId, string $origen, ?array $quien = null): array
    {
        $quien && Consola::exigir($quien, 'billing.manage');
        [$id, $medio, $r, $f] = DB::transaction(function () use ($facturaId, $origen) {
            DB::table('saas_invoices')->where('id', $facturaId)->lockForUpdate()->first() ?? abort(404);
            $f = Facturacion::ver($facturaId);
            if ($f['status'] !== 'ISSUED' || $f['doc_type'] === 'CREDIT_NOTE') {
                RuleError::fail('RN-SUS-14', 'Solo se cobra una factura o boleta emitida.');
            }
            if ($f['saldo'] <= 0) {
                RuleError::fail('RN-SUS-14', 'El comprobante no tiene saldo por cobrar.');
            }
            $medio = DB::table('saas_payment_methods')->where('tenant_id', $f['tenant_id'])->where('active', true)->first();
            if (! $medio) {
                RuleError::fail('RN-SUS-20', 'La empresa no tiene un medio de pago registrado.');
            }
            if (DB::table('saas_payments')->where('invoice_id', $facturaId)->where('status', 'PENDING')->exists()) {
                RuleError::fail('RN-SUS-13', 'Ya hay un cobro de este comprobante esperando a la pasarela.');
            }
            $pasarela = self::pasarela($medio->gateway);
            $r = $pasarela->cobrar($medio->token, $f['saldo'], "{$f['doc_type_name']} {$f['number']}");
            $id = DB::table('saas_payments')->insertGetId(['tenant_id' => $f['tenant_id'], 'invoice_id' => $facturaId, 'payment_method_id' => $medio->id,
                'gateway' => $medio->gateway, 'gateway_ref' => $r['ref'], 'amount' => $f['saldo'], 'status' => 'PENDING', 'origin' => $origen,
                'created_at' => now(), 'updated_at' => now()], 'id');

            return [$id, $medio, $r, $f];
        });
        if ($quien) {
            Consola::bitacora('PAYMENT_ATTEMPTED', $quien, ['tenant' => $f['tenant_id'], 'entity' => 'saas_payments', 'entity_id' => $id,
                'reason' => "Cobro de {$f['number']}", 'detail' => ['monto' => $f['saldo']]]);
        }
        // La pasarela de prueba entrega su aviso en el momento (la real lo manda después a /publico/pasarela).
        if (isset($r['evento'])) {
            self::recibirEvento($medio->gateway, $r['evento'], $r['firma'] ?? null);
        }

        return (array) DB::table('saas_payments')->where('id', $id)->first();
    }

    /** Cobro automático de la corrida: solo si la empresa tiene medio de pago con cobro automático. */
    public static function cobrarSiCorresponde(string $facturaId, string $origen): bool
    {
        $tenant = DB::table('saas_invoices')->where('id', $facturaId)->value('tenant_id');
        if (! DB::table('saas_payment_methods')->where('tenant_id', $tenant)->where('active', true)->where('auto_pay', true)->exists()) {
            return false;
        }
        self::cobrar($facturaId, $origen);

        return true;
    }

    /**
     * Aviso de la pasarela (webhook). Devuelve el resultado como texto (queda en el evento crudo).
     * Corre con la sesión de plataforma: el aviso no es de ninguna empresa hasta encontrar su cobro.
     */
    public static function recibirEvento(string $gateway, string $cuerpo, ?string $firma): string
    {
        $antes = TenantContext::id();
        $plataforma = DB::selectOne("SELECT current_setting('app.platform', true) = 'on' AS si")->si;
        TenantContext::platform();
        try {
            return DB::transaction(fn () => self::procesar($gateway, $cuerpo, $firma));
        } finally {
            $antes ? TenantContext::set(TenantContext::find($antes)) : ($plataforma ? TenantContext::platform() : TenantContext::set(null));
        }
    }

    /** Junta cobros aprobados con un abono de la pasarela; la diferencia es la comisión. */
    public static function conciliar(array $quien, array $d): array
    {
        Consola::exigir($quien, 'billing.manage');
        $cobros = DB::table('saas_payments')->whereIn('id', $d['payments'])->get();
        if ($cobros->count() !== count(array_unique($d['payments'])) || $cobros->contains(fn ($c) => $c->status !== 'APPROVED' || $c->settlement_id)) {
            RuleError::fail('RN-SUS-13', 'Solo se concilian cobros aprobados que no estén en otro abono.');
        }
        if ($cobros->pluck('gateway')->unique()->count() > 1) {
            RuleError::fail('RN-SUS-13', 'Un abono es de una sola pasarela.');
        }
        $bruto = round((float) $cobros->sum('amount'), 2);
        $abono = round((float) $d['amount'], 2);
        if ($abono <= 0 || $abono > $bruto) {
            RuleError::fail('RN-SUS-13', 'El abono debe ser mayor que cero y no pasar la suma de los cobros (S/ '.number_format($bruto, 2, ',', '.').').');
        }
        $gw = $cobros->first()->gateway;
        if (DB::table('saas_settlements')->where('gateway', $gw)->where('reference', trim($d['reference']))->exists()) {
            RuleError::fail('RN-SUS-13', 'Ese abono ya está registrado.');
        }
        $id = DB::table('saas_settlements')->insertGetId(['gateway' => $gw, 'reference' => trim($d['reference']), 'settled_on' => $d['settled_on'],
            'gross' => $bruto, 'amount' => $abono, 'fee' => round($bruto - $abono, 2), 'created_by_name' => $quien['full_name'], 'created_at' => now()], 'id');
        DB::table('saas_payments')->whereIn('id', $d['payments'])->update(['settlement_id' => $id, 'updated_at' => now()]);
        Consola::bitacora('PAYMENTS_RECONCILED', $quien, ['entity' => 'saas_settlements', 'entity_id' => $id, 'reason' => 'Abono '.trim($d['reference']),
            'detail' => ['cobros' => $cobros->count(), 'bruto' => $bruto, 'abono' => $abono]]);

        return (array) DB::table('saas_settlements')->where('id', $id)->first();
    }

    public static function lista(array $f): array
    {
        $q = DB::table('saas_payments as p')->join('tenants as t', 't.id', '=', 'p.tenant_id')->join('saas_invoices as f', 'f.id', '=', 'p.invoice_id')
            ->leftJoin('saas_payment_methods as m', 'm.id', '=', 'p.payment_method_id')->leftJoin('saas_settlements as s', 's.id', '=', 'p.settlement_id')
            ->select('p.*', 't.short as tenant_short', 'f.number as invoice_number', 'm.brand', 'm.last4', 's.reference as settlement_reference')
            // Nº de intento: cuántos cobros tuvo ese comprobante hasta este (el prototipo lo muestra en su columna).
            ->selectRaw('(SELECT count(*) FROM saas_payments x WHERE x.invoice_id = p.invoice_id AND (x.created_at, x.id) <= (p.created_at, p.id)) AS attempt_no');
        if (! empty($f['status'])) {
            $q->where('p.status', $f['status']);
        }
        if (! empty($f['tenant'])) {
            $q->where('p.tenant_id', $f['tenant']);
        }
        if (($f['conciliado'] ?? '') !== '') {
            $f['conciliado'] ? $q->whereNotNull('p.settlement_id') : $q->whereNull('p.settlement_id')->where('p.status', 'APPROVED');
        }

        $q->orderByDesc('p.created_at')->orderBy('p.id');
        Paginas::ordenar($q, ['created_at' => 'p.created_at', 'tenant_short' => 't.short', 'invoice_number' => 'f.number', 'attempt_no' => 'attempt_no',
            'origin_name' => 'p.origin', 'amount' => 'p.amount', 'status' => 'p.status', 'error' => 'p.error', 'gateway_ref' => 'p.gateway_ref',
            'settlement_reference' => 's.reference'], 'p.id', $f);

        return Paginas::de($q, fn ($p) => [
            'id' => $p->id, 'tenant_short' => $p->tenant_short, 'invoice_id' => $p->invoice_id, 'invoice_number' => $p->invoice_number, 'gateway' => $p->gateway,
            'gateway_ref' => $p->gateway_ref, 'amount' => (float) $p->amount, 'status' => $p->status, 'status_name' => self::ESTADOS[$p->status],
            'origin' => $p->origin, 'origin_name' => self::ORIGENES[$p->origin], 'error' => $p->error, 'tarjeta' => $p->brand ? "{$p->brand} ···· {$p->last4}" : null,
            'raw_event' => $p->raw_event ? json_decode($p->raw_event, true) : null, 'created_at' => $p->created_at, 'confirmed_at' => $p->confirmed_at,
            'settlement_reference' => $p->settlement_reference, 'attempt_no' => (int) $p->attempt_no,
        ], $f) + ['cifras' => self::cifras(), 'por_dia' => self::porConciliarPorDia(),
            'empresas' => DB::table('tenants as t')->whereExists(fn ($w) => $w->from('saas_payments as x')->whereColumn('x.tenant_id', 't.id'))->orderBy('t.short')->get(['t.id', 't.short'])];
    }

    /** Cifras de cabecera de Cobros (como el prototipo), sin depender de los filtros. */
    private static function cifras(): array
    {
        $r = DB::selectOne(<<<'SQL'
            SELECT count(*) FILTER (WHERE status = 'APPROVED') AS aprobados, coalesce(sum(amount) FILTER (WHERE status = 'APPROVED'), 0) AS aprobado,
                   count(*) FILTER (WHERE status = 'DECLINED') AS rechazados,
                   count(*) FILTER (WHERE status = 'APPROVED' AND settlement_id IS NULL) AS por_conciliar,
                   coalesce(sum(amount) FILTER (WHERE status = 'APPROVED' AND settlement_id IS NULL), 0) AS por_conciliar_monto
            FROM saas_payments
            SQL);
        $repetidos = DB::table('saas_gateway_events')->where('result', 'Aviso repetido: sin efecto')->count();

        return ['aprobados' => (int) $r->aprobados, 'aprobado' => round((float) $r->aprobado, 2), 'rechazados' => (int) $r->rechazados,
            'por_conciliar' => (int) $r->por_conciliar, 'por_conciliar_monto' => round((float) $r->por_conciliar_monto, 2), 'avisos_repetidos' => $repetidos];
    }

    /** Comisión de la pasarela para estimar el abono (la real queda al conciliar) y días hasta el abono (como el prototipo). */
    public const COMISION_PCT = 3.99;

    public const DIAS_ABONO = 2;

    /**
     * Cobros aprobados agrupados por el día en que se confirmaron (hora de Lima), como la tarjeta de conciliación del
     * prototipo: bruto, comisión estimada, abono esperado y su fecha, y si ya se concilió. Los ids son los que faltan.
     */
    private static function porConciliarPorDia(): array
    {
        $pct = (float) Consola::param('sus_gateway_fee_pct', self::COMISION_PCT);
        $dias = (int) Consola::param('sus_settlement_days', self::DIAS_ABONO);

        return array_map(function ($d) use ($pct, $dias) {
            $bruto = round((float) $d->bruto, 2);
            $comision = round($bruto * $pct / 100, 2);

            return ['dia' => $d->dia, 'cobros' => (int) $d->cobros, 'bruto' => $bruto, 'comision' => $comision, 'comision_pct' => $pct,
                'abono_esperado' => round($bruto - $comision, 2), 'fecha_abono' => \Illuminate\Support\Carbon::parse($d->dia)->addDays($dias)->toDateString(),
                'conciliado' => (int) $d->pendientes === 0, 'ids' => json_decode($d->ids, true) ?: []];
        }, DB::select(<<<'SQL'
                SELECT (coalesce(confirmed_at, created_at) AT TIME ZONE 'America/Lima')::date AS dia, count(*) AS cobros, sum(amount) AS bruto,
                       count(*) FILTER (WHERE settlement_id IS NULL) AS pendientes,
                       coalesce(json_agg(id ORDER BY created_at) FILTER (WHERE settlement_id IS NULL), '[]') AS ids
                FROM saas_payments WHERE status = 'APPROVED'
                GROUP BY 1 ORDER BY 1 DESC LIMIT 31
                SQL));
    }

    /** SUS-13: detalle de un intento de cobro con la empresa, el comprobante, la pasarela y los avisos que llegaron de él. */
    public static function ver(string $id): array
    {
        $p = DB::table('saas_payments as p')->join('tenants as t', 't.id', '=', 'p.tenant_id')->join('saas_invoices as f', 'f.id', '=', 'p.invoice_id')
            ->leftJoin('saas_payment_methods as m', 'm.id', '=', 'p.payment_method_id')->leftJoin('saas_settlements as s', 's.id', '=', 'p.settlement_id')
            ->where('p.id', $id)->first(['p.*', 't.short as tenant_short', 't.ruc', 'f.number as invoice_number', 'f.total as invoice_total', 'm.brand', 'm.last4',
                's.reference as settlement_reference', 's.settled_on'])
            ?? abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        $avisos = DB::table('saas_gateway_events')->where('gateway', $p->gateway)->whereRaw("payload->'data'->>'charge' = ?", [$p->gateway_ref])
            ->orderBy('received_at')->get(['id', 'event_id', 'type', 'signature_ok', 'result', 'received_at']);

        return [
            'id' => $p->id, 'empresa' => $p->tenant_short, 'ruc' => $p->ruc, 'comprobante' => $p->invoice_number, 'total_comprobante' => (float) $p->invoice_total,
            'pasarela' => ['FAKE' => 'Pasarela de prueba', 'MERCADOPAGO' => 'Mercado Pago'][$p->gateway] ?? $p->gateway, 'gateway' => $p->gateway,
            'referencia' => $p->gateway_ref, 'monto' => (float) $p->amount, 'estado' => $p->status, 'estado_nombre' => self::ESTADOS[$p->status],
            'origen' => self::ORIGENES[$p->origin] ?? $p->origin, 'motivo' => $p->error, 'tarjeta' => $p->brand ? "{$p->brand} ···· {$p->last4}" : null,
            'creado' => $p->created_at, 'confirmado' => $p->confirmed_at, 'por_webhook' => (bool) $p->raw_event,
            'conciliado' => $p->settlement_reference ? ['abono' => $p->settlement_reference, 'fecha' => $p->settled_on] : null,
            'avisos' => $avisos, 'puede_reenviar' => $p->gateway === 'FAKE' && (bool) $p->raw_event,
        ];
    }

    /**
     * SUS-13 «Reenviar el mismo aviso» (pasarela de prueba): vuelve a procesar el aviso ya recibido, firmado igual. Debe
     * quedar «Aviso repetido: sin efecto» y no cobrar dos veces (RN-SUS-13).
     */
    public static function reenviarAviso(string $id, array $quien): array
    {
        Consola::exigir($quien, 'billing.manage');
        $p = DB::table('saas_payments')->where('id', $id)->first() ?? abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
        if ($p->gateway !== 'FAKE' || ! $p->raw_event) {
            RuleError::fail('RN-SUS-13', 'Solo se reenvía el aviso de un cobro confirmado con la pasarela de prueba.');
        }
        $cuerpo = json_encode(json_decode($p->raw_event, true));
        $resultado = self::recibirEvento('FAKE', $cuerpo, Pasarelas\PasarelaFake::firmar($cuerpo));
        Consola::bitacora('GATEWAY_EVENT_RESENT', $quien, ['entity' => 'saas_payments', 'entity_id' => $id, 'reason' => $resultado]);

        return ['resultado' => $resultado] + self::ver($id);
    }

    public static function eventos(): array
    {
        return Paginas::de(Paginas::ordenar(DB::table('saas_gateway_events')->orderByDesc('received_at')->orderByDesc('id'),
            ['signature_ok' => 'signature_ok', 'result' => 'result', 'received_at' => 'received_at'], 'id'),
            fn ($e) => array_merge((array) $e, ['payload' => json_decode($e->payload, true)]));
    }

    public static function abonos(): array
    {
        return Paginas::de(Paginas::ordenar(DB::table('saas_settlements')->orderByDesc('settled_on')->orderBy('id'),
            ['reference' => 'reference', 'gross' => 'gross', 'amount' => 'amount', 'fee' => 'fee'], 'id'), fn ($a) => $a);
    }

    /* ------------------------------------------------------------------ internos */

    private static function procesar(string $gateway, string $cuerpo, ?string $firma): string
    {
        $datos = json_decode($cuerpo, true);
        $eventoId = is_array($datos) ? mb_substr((string) ($datos['id'] ?? ''), 0, 80) : '';
        $tipo = is_array($datos) ? mb_substr((string) ($datos['type'] ?? ''), 0, 40) : '';
        $ok = in_array($gateway, ['FAKE'], true) && self::pasarela($gateway)->verificar($cuerpo, $firma);
        $guardar = function (string $resultado) use ($gateway, $eventoId, $tipo, $ok, $datos, $cuerpo): string {
            DB::table('saas_gateway_events')->insert(['gateway' => mb_substr($gateway, 0, 12), 'event_id' => $eventoId ?: 'sin-id', 'type' => $tipo ?: 'desconocido',
                'signature_ok' => $ok, 'payload' => is_array($datos) ? json_encode($datos) : json_encode(['crudo' => mb_substr($cuerpo, 0, 2000)]),
                'result' => $resultado, 'received_at' => now()]);

            return $resultado;
        };

        if (! $ok) {
            return $guardar('Firma inválida: sin efecto');
        }
        if (DB::table('saas_gateway_events')->where('gateway', $gateway)->where('event_id', $eventoId)->where('signature_ok', true)->exists()) {
            return $guardar('Aviso repetido: sin efecto');
        }
        $ref = (string) ($datos['data']['charge'] ?? '');
        $cobro = DB::table('saas_payments')->where('gateway', $gateway)->where('gateway_ref', $ref)->lockForUpdate()->first();
        if (! $cobro) {
            return $guardar('Cobro desconocido: sin efecto');
        }
        if ($cobro->status !== 'PENDING') {
            return $guardar('El cobro ya estaba confirmado: sin efecto');
        }
        $aprobado = $tipo === 'charge.succeeded';
        DB::table('saas_payments')->where('id', $cobro->id)->update(['status' => $aprobado ? 'APPROVED' : 'DECLINED', 'confirmed_at' => now(),
            'error' => $aprobado ? null : mb_substr((string) ($datos['data']['error'] ?? 'Rechazado'), 0, 200), 'raw_event' => json_encode($datos), 'updated_at' => now()]);
        $sub = DB::table('saas_invoices')->where('id', $cobro->invoice_id)->value('subscription_id');
        if ($aprobado) {
            $saldado = Facturacion::recalcular($cobro->invoice_id);
            $saldado && $sub && Mora::alPagar($sub);

            return $guardar($saldado ? 'Cobro aprobado: comprobante pagado' : 'Cobro aprobado: queda saldo');
        }
        $sub && Mora::alFallar($sub);

        return $guardar('Cobro rechazado');
    }

    private static function codigo(): string
    {
        return (string) Consola::param('sus_gateway', 'FAKE');
    }
}
