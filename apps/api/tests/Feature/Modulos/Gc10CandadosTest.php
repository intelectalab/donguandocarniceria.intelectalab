<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Support\Access;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Análisis GC-10, tanda 3: candados contra el doble clic y permisos que faltaban. */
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
}
