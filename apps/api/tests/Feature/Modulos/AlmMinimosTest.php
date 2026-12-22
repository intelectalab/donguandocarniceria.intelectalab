<?php

namespace Tests\Feature\Modulos;

use App\Support\Access;
use App\Support\TenantContext;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * ALM · Stock bajo mínimo (decisión del 21/12/2026: mínimo fijado por local y, sin él, por la venta de 28 días).
 * Permiso alm.min.manage, alcance por local, fuente MANUAL o VENTA y la cifra del Inicio del almacenero.
 */
class AlmMinimosTest extends TestCase
{
    private const ALMACENERO = 'mtorres@donguando.pe';   // Local 1

    private const VENDEDORA = 'ana.torres@donguando.pe';

    private function usuario(string $email): User
    {
        $tenantId = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [$email])->t;
        TenantContext::set(TenantContext::find($tenantId));
        $u = User::where('email', $email)->firstOrFail();
        TenantContext::setUser($u->id);

        return $u;
    }

    public function test_minimo_fijado_por_venta_alcance_permiso_e_inicio(): void
    {
        $u = $this->usuario(self::ALMACENERO);
        $locales = Access::for($u)['establishments'];
        $this->assertNotEmpty($locales, 'El almacenero de demo tiene alcance de local.');
        $l1 = $locales[0];
        $otro = DB::table('establishments')->whereNotIn('id', $locales)->value('id');
        $almacen = DB::table('warehouses')->where('establishment_id', $l1)->where('wh_type', '<>', 'TRANSIT')->value('id');
        $marcas = Access::for($u)['brands'];
        // Dos productos sin venta reciente ni mínimo en el local: uno para el mínimo fijado y otro para el de venta.
        [$a, $b] = DB::table('product_variants as v')->where('v.status', 'ACTIVE')
            ->when($marcas, fn ($q) => $q->whereIn('v.brand_id', $marcas))
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('stock_movements as m')->join('warehouses as w', 'w.id', '=', 'm.warehouse_id')
                ->whereColumn('m.variant_id', 'v.id')->where('w.establishment_id', $l1)->where('m.movement_type', 'SALE'))
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('stock_balances as s')->join('warehouses as w', 'w.id', '=', 's.warehouse_id')
                ->whereColumn('s.variant_id', 'v.id')->where('w.establishment_id', $l1)->where('s.qty', '>', 0))
            ->limit(2)->pluck('v.id')->all();

        $alm = $this->desde(self::DG, $this->ingresar(self::DG, self::ALMACENERO));

        // Mínimo fijado: sin stock, queda bajo mínimo con fuente MANUAL.
        $alm->putJson('/api/v1/alm/minimos', ['establishment_id' => $l1, 'variant_id' => $a, 'min_qty' => 5])->assertOk();
        $fila = collect($alm->getJson("/api/v1/alm/minimos?establishment_id={$l1}&per_page=100")->assertOk()->json('data'))->firstWhere('variant_id', $a);
        $this->assertNotNull($fila);
        $this->assertSame('MANUAL', $fila['fuente']);
        $this->assertTrue($fila['bajo']);
        $this->assertEquals(5, (float) $fila['falta']);

        // Validaciones: mínimo 0 no; otro local fuera de su alcance, 404; la vendedora no puede fijar mínimos.
        $alm->putJson('/api/v1/alm/minimos', ['establishment_id' => $l1, 'variant_id' => $a, 'min_qty' => 0])->assertStatus(422);
        if ($otro) {
            $alm->putJson('/api/v1/alm/minimos', ['establishment_id' => $otro, 'variant_id' => $a, 'min_qty' => 5])->assertNotFound();
        }
        $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))
            ->putJson('/api/v1/alm/minimos', ['establishment_id' => $l1, 'variant_id' => $a, 'min_qty' => 5])->assertForbidden();
        // desde() cambia la sesión de toda la prueba: se vuelve a entrar como almacenero.
        $alm = $this->desde(self::DG, $this->ingresar(self::DG, self::ALMACENERO));

        // Mínimo por venta: 28 vendidos en 28 días = 1 por día; con 2 días de cobertura el mínimo es 2 y no hay stock.
        $this->usuario(self::ALMACENERO);
        $tenant = DB::table('tenants')->where('short', 'Don Guando')->value('id');
        $owner = DB::connection('pgsql_owner');
        $owner->select('SELECT set_config(?, ?, false)', ['app.tenant_id', $tenant]);
        $owner->table('stock_movements')->insert(['tenant_id' => $tenant, 'warehouse_id' => $almacen, 'variant_id' => $b, 'movement_type' => 'SALE', 'qty' => -28,
            'unit_cost' => 0, 'total_cost' => 0, 'source_type' => 'TEST', 'moved_at' => now()->subDay(), 'reason' => 'prueba de mínimo', 'user' => 'prueba', 'bal_qty' => 0]);
        $filaB = collect($alm->getJson("/api/v1/alm/minimos?establishment_id={$l1}&ver=todos&q=&per_page=100")->assertOk()->json('data'))->firstWhere('variant_id', $b);
        $this->assertNotNull($filaB);
        $this->assertSame('VENTA', $filaB['fuente']);
        $this->assertEquals(2, (float) $filaB['minimo']);
        $this->assertTrue($filaB['bajo']);

        // Quitar el mínimo fijado (vacío): el producto sin venta deja de evaluarse.
        $alm->putJson('/api/v1/alm/minimos', ['establishment_id' => $l1, 'variant_id' => $a, 'min_qty' => null])->assertOk();
        $this->assertNull(collect($alm->getJson("/api/v1/alm/minimos?establishment_id={$l1}&ver=todos&per_page=100")->json('data'))->firstWhere('variant_id', $a));

        // El Inicio del almacenero cuenta los mismos productos bajo mínimo y lleva a esa pestaña.
        $bajos = $alm->getJson('/api/v1/alm/minimos?per_page=1')->json('resumen.bajos');
        $tarjeta = collect($alm->getJson('/api/v1/me/inicio')->assertOk()->json('tarjetas'))->firstWhere('clave', 'stock_bajo_minimo');
        $this->assertSame($bajos, (int) $tarjeta['valor']);
        $this->assertSame('/m/alm/alm-11?tab=minimos', $tarjeta['url']);
    }
}
