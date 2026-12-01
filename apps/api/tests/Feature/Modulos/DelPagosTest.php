<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Del\Services\Pagos;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** DEL-23 Pagos por validar: validar con número de operación, no repetir ni pagar de menos, rechazar, ruta bloqueada y cobros de la entrega. */
class DelPagosTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const SUPERVISORA = 'pleon@donguando.pe';

    private array $tokens = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-10 10:00', 'America/Lima'));
    }

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function enEmpresa(callable $f, string $email = self::GERENTE): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        TenantContext::setUser(DB::table('users')->where('email', $email)->value('id'));
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    /** Un pedido abierto, con reparto, pagado por transferencia o Yape, con saldo y sin validar. */
    private function pedido(array $excepto = []): object
    {
        $o = $this->enEmpresa(fn () => DB::table('sales_orders as o')->join('payment_methods as m', 'm.id', '=', 'o.payment_method_id')
            ->whereIn('m.code', Pagos::MEDIOS)->where('o.fulfillment', '<>', 'PICKUP')->whereNotIn('o.status', ['DRAFT', 'CANCELLED', 'DELIVERED', 'CLOSED'])
            ->whereNull('o.pay_check_status')->whereNotIn('o.id', $excepto ?: ['00000000-0000-0000-0000-000000000000'])
            ->whereRaw('coalesce(o.final_total, o.estimated_total) - coalesce(o.paid_amount, 0) > 1')->orderBy('o.number')->first(['o.*', 'm.code as medio']));
        $this->assertNotNull($o, 'La demostración tiene pedidos por validar');

        return $o;
    }

    public function test_lista_valida_y_no_acepta_operacion_repetida_ni_monto_menor(): void
    {
        $o = $this->pedido();
        $pend = Pagos::pendiente($o);
        $r = $this->como(self::GERENTE)->getJson('/api/v1/del/pagos')->assertOk();
        $fila = collect($r->json('pedidos'))->firstWhere('id', $o->id);
        $this->assertNotNull($fila);
        $this->assertEqualsWithDelta($pend, $fila['por_validar'], 0.01);
        $this->assertTrue($r->json('activa'));
        $this->assertGreaterThanOrEqual(1, $r->json('cifras.pedidos'));
        $this->assertStringNotContainsString('RN-DEL', $r->getContent());

        $url = "/api/v1/del/pagos/pedidos/{$o->id}/validar";
        $this->como(self::GERENTE)->postJson($url, ['reference' => '12', 'amount' => $pend])->assertUnprocessable()->assertJsonValidationErrors(['reference']);
        $this->como(self::GERENTE)->postJson($url, ['reference' => 'OP-778899', 'amount' => round($pend - 5, 2)])->assertStatus(422)->assertJsonPath('code', 'RN-DEL-23');
        $this->como(self::GERENTE)->postJson($url, ['reference' => 'OP-778899', 'amount' => $pend, 'note' => 'Llegó al BCP'])->assertOk();

        $this->enEmpresa(function () use ($o, $pend) {
            $x = DB::table('sales_orders')->where('id', $o->id)->first();
            $this->assertSame(['VALIDATED', 'OP-778899', 'Llegó al BCP'], [$x->pay_check_status, $x->pay_check_reference, $x->pay_check_note]);
            $this->assertEqualsWithDelta((float) ($x->final_total ?? $x->estimated_total), (float) $x->paid_amount, 0.01);
            $p = DB::table('payments')->where('id', $x->pay_check_payment_id)->first();
            $this->assertSame(['CONFIRMED', 'VALIDATED', 'BEFORE_DISPATCH'], [$p->status, $p->validation_status, $p->validation_stage]);
            $this->assertEqualsWithDelta($pend, (float) $p->amount, 0.01);
            $this->assertDatabaseHas('domain_events', ['event_name' => 'order.payment_validated', 'aggregate_id' => $o->id]);
        });
        $this->assertNull(collect($this->como(self::GERENTE)->getJson('/api/v1/del/pagos')->json('pedidos'))->firstWhere('id', $o->id), 'Sale de la lista');
        $this->assertNotNull(collect($this->como(self::GERENTE)->getJson('/api/v1/del/pagos')->json('validados'))->firstWhere('id', $o->id));
        $this->como(self::GERENTE)->postJson($url, ['reference' => 'OP-000001', 'amount' => $pend])->assertStatus(422);

        // El mismo número de operación en otro pedido del mismo medio no se valida.
        $otro = $this->enEmpresa(fn () => DB::table('sales_orders as o')->join('payment_methods as m', 'm.id', '=', 'o.payment_method_id')->where('m.code', $o->medio)
            ->whereNotIn('o.status', ['DRAFT', 'CANCELLED', 'DELIVERED', 'CLOSED'])->where('o.fulfillment', '<>', 'PICKUP')->whereNull('o.pay_check_status')->where('o.id', '<>', $o->id)->value('o.id'));
        if ($otro) {
            $this->como(self::GERENTE)->postJson("/api/v1/del/pagos/pedidos/{$otro}/validar", ['reference' => 'op-778899', 'amount' => 999999])->assertStatus(422)->assertJsonPath('code', 'RN-DEL-23');
        }
    }

    public function test_rechazar_avisa_y_la_ruta_no_sale_sin_validar(): void
    {
        $o = $this->pedido();
        $this->como(self::SUPERVISORA)->postJson("/api/v1/del/pagos/pedidos/{$o->id}/rechazar", ['reason' => 'no'])->assertUnprocessable();
        $this->como(self::SUPERVISORA)->postJson("/api/v1/del/pagos/pedidos/{$o->id}/rechazar", ['reason' => 'No llegó a la cuenta BCP'])->assertOk();
        $fila = collect($this->como(self::SUPERVISORA)->getJson('/api/v1/del/pagos')->json('pedidos'))->firstWhere('id', $o->id);
        $this->assertSame([true, 'No llegó a la cuenta BCP'], [$fila['rechazado'], $fila['motivo']]);
        $this->enEmpresa(fn () => $this->assertSame(1, DB::table('notifications')->where('role', 'COORDINADOR_DELIVERY')->where('title', "Pago no validado · {$o->number}")->count()));

        // La ruta no sale con ese pedido.
        $this->enEmpresa(function () use ($o) {
            try {
                Pagos::exigirAntesDeSalir([$o->id]);
                $this->fail('Debía bloquear la salida');
            } catch (RuleError $e) {
                $this->assertStringContainsString($o->number, $e->getMessage());
            }
        });
    }

    public function test_cobro_de_la_entrega_se_revisa_y_si_no_llego_se_revierte(): void
    {
        // Un cobro con Yape o Plin, aplicado a un pedido y sin liquidar: queda por revisar como si fuera de la entrega.
        [$p, $o] = $this->enEmpresa(function () {
            $p = DB::table('payments as p')->join('payment_methods as m', 'm.id', '=', 'p.payment_method_id')->join('payment_allocations as a', 'a.payment_id', '=', 'p.id')
                ->whereIn('m.code', ['YAPE', 'PLIN'])->where('p.status', 'CONFIRMED')->whereNull('p.driver_settlement_id')->whereNull('p.settlement_batch_id')->whereNull('p.pos_shift_id')
                ->whereNotNull('a.order_id')->whereRaw('coalesce(p.to_balance, 0) = 0')
                ->whereNotExists(fn ($q) => $q->from('settlement_batch_items as s')->whereColumn('s.payment_id', 'p.id'))
                ->first(['p.id', 'p.amount', 'm.code', 'a.order_id']);
            $o = DB::table('sales_orders')->where('id', $p->order_id)->first();
            Pagos::alCobrarEnLaEntrega($p->id, $o, $p->code, User::where('email', self::GERENTE)->first());

            return [$p, $o];
        });
        $c = collect($this->como(self::GERENTE)->getJson('/api/v1/del/pagos')->json('cobros'))->firstWhere('id', $p->id);
        $this->assertNotNull($c);
        $this->assertSame($o->number, $c['pedido']);

        $this->como(self::GERENTE)->postJson("/api/v1/del/pagos/cobros/{$p->id}/revisar", ['llego' => false, 'reason' => 'x'])->assertStatus(422);
        $this->como(self::GERENTE)->postJson("/api/v1/del/pagos/cobros/{$p->id}/revisar", ['llego' => false, 'reason' => 'No aparece en el Yape de la empresa'])->assertOk();
        $this->enEmpresa(function () use ($p, $o) {
            $x = DB::table('payments')->where('id', $p->id)->first();
            $this->assertSame(['REVERSED', 'REJECTED'], [$x->status, $x->validation_status]);
            $this->assertEqualsWithDelta((float) $o->paid_amount - (float) $p->amount, (float) DB::table('sales_orders')->where('id', $o->id)->value('paid_amount'), 0.01);
            $this->assertSame(1, DB::table('notifications')->where('role', 'CAJERO')->where('title', 'like', 'Cobro rechazado por el vendedor%')->count());
        });
        $this->como(self::GERENTE)->postJson("/api/v1/del/pagos/cobros/{$p->id}/revisar", ['llego' => true])->assertStatus(422);
    }

    public function test_la_vendedora_ve_y_valida_solo_lo_suyo(): void
    {
        $o = $this->pedido();
        $vendedor = $this->enEmpresa(fn () => DB::table('users')->where('id', $o->seller_id)->first());
        $otra = $this->enEmpresa(fn () => DB::table('users as u')->join('user_roles as ur', 'ur.user_id', '=', 'u.id')->join('roles as r', 'r.id', '=', 'ur.role_id')
            ->where('r.code', 'VENDEDORA')->where('u.status', 'ACTIVE')->where('u.id', '<>', $o->seller_id)->value('u.email'));
        if ($otra) {
            $this->assertNull(collect($this->como($otra)->getJson('/api/v1/del/pagos')->assertOk()->json('pedidos'))->firstWhere('id', $o->id));
            $this->como($otra)->postJson("/api/v1/del/pagos/pedidos/{$o->id}/validar", ['reference' => 'OP-55555', 'amount' => Pagos::pendiente($o)])->assertStatus(422)->assertJsonPath('code', 'RN-DEL-23');
        }
        $this->assertNotNull($vendedor);

        // Otra empresa no ve los pagos de Don Guando.
        $cs = $this->desde(self::CS, $this->ingresar(self::CS, 'hsalas@carnesselectas.pe'));
        $r = $cs->getJson('/api/v1/del/pagos');
        if ($r->status() === 200) {
            $this->assertNull(collect($r->json('pedidos'))->firstWhere('id', $o->id));
        }
        $this->assertContains($cs->postJson("/api/v1/del/pagos/pedidos/{$o->id}/validar", ['reference' => 'OP-66666', 'amount' => 10])->status(), [403, 404]);
    }
}
