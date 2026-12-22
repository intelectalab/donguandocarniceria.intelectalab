<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Support\Access;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Análisis GC-10, tandas 3 y 4: candados contra el doble clic, permisos que faltaban y lo que no debe escribir. */
class Gc10CandadosTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const ADMINISTRACION = 'chuaman@donguando.pe';   // sin cmp.coupon.manage

    private const VENDEDORA = 'evargas@donguando.pe';        // ve su tablero, sin tab.export.run

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-10 10:00', 'America/Lima'));
    }

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->ingresar(self::DG, $email));
    }

    private function usuario(string $email = self::GERENTE): User
    {
        $t = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [$email])->t;
        TenantContext::set(TenantContext::find($t));
        $u = User::where('email', $email)->firstOrFail();
        TenantContext::setUser($u->id);
        Access::forget();

        return $u;
    }

    public function test_aplicar_un_cupon_pide_el_permiso_de_gestionar_cupones(): void
    {
        $this->usuario();
        $o = DB::table('sales_orders')->where('status', 'DRAFT')->first();
        $this->assertNotNull($o, 'La demostración tiene un pedido en borrador');
        $r = $this->como(self::ADMINISTRACION)->postJson('/api/v1/cmp/cupones/probar', ['order_id' => $o->id, 'code' => 'CUALQUIERA', 'apply' => true]);
        $this->assertContains($r->status(), [403, 422]);
        if ($r->status() === 422) {
            $this->assertSame('RN-CMP-10', $r->json('code'));
        }
        $this->usuario();
        $this->assertSame((float) $o->estimated_total, (float) DB::table('sales_orders')->where('id', $o->id)->value('estimated_total'), 'El pedido no cambia');
    }

    public function test_el_pdf_del_tablero_y_el_excel_del_analisis_piden_el_permiso_de_exportar(): void
    {
        $this->como(self::VENDEDORA)->get('/api/v1/tab/tableros/VENTAS/pdf')->assertForbidden();
        $this->como(self::VENDEDORA)->get('/api/v1/tab/indicadores/KPI-PED-01/pdf')->assertForbidden();
        $this->como(self::VENDEDORA)->get('/api/v1/tab/analisis/exportar?rango=D30&dim=CAT')->assertForbidden();
    }

    /** Tanda 4 · #179: al registrar una línea de un conteo ciego, la respuesta no trae el saldo del sistema. */
    public function test_contar_a_ciegas_no_devuelve_el_saldo_del_sistema(): void
    {
        $u = $this->usuario('mtorres@donguando.pe');
        $this->assertFalse(Access::can($u, 'alm.count.approve'), 'El almacenero no aprueba conteos');
        $w = DB::table('stock_balances')->where('qty', '>', 0)->value('warehouse_id');
        $c = \App\Modulos\Alm\Services\ConteosService::crear(['warehouse_id' => $w, 'blind' => true], $this->usuario());
        $linea = $c->lines->first();
        $fila = \App\Modulos\Alm\Services\ConteosService::contar($linea->id, 1, null, $this->usuario('mtorres@donguando.pe'));
        $this->assertNull($fila->system_qty);
        $this->assertNull($fila->diff_qty);
        $this->assertSame(1.0, (float) $fila->counted_qty);
    }

    /** Tanda 4 · #187: «Probar baja por palabra» no registra la baja, no guarda el mensaje ni envía WhatsApp. */
    public function test_probar_la_baja_por_palabra_no_registra_nada(): void
    {
        $this->usuario();
        $cliente = DB::table('customers')->value('id');
        $marca = DB::table('brands')->where('status', 'ACTIVE')->value('id');
        $antes = [DB::table('contact_consents')->count(), DB::table('messages')->count()];
        $this->como(self::GERENTE)->postJson('/api/v1/cmp/mensajes/entrante', ['customer_id' => $cliente, 'brand_id' => $marca, 'text' => 'BAJA'])
            ->assertOk()->assertJson(['optout' => true, 'simulated' => true]);
        $this->usuario();
        $this->assertSame($antes, [DB::table('contact_consents')->count(), DB::table('messages')->count()]);
    }
}
