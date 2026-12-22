<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Support\Access;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * ALM · Registrar stock sencillo por local (21/12/2026): se escribe cuánto hay y el almacén de venta queda en esa
 * cantidad; un local sin almacén recibe uno; permisos alm.stock.initial y alm.stock.control; aviso del Inicio.
 */
class AlmStockLocalTest extends TestCase
{
    private const ALMACENERO = 'mtorres@donguando.pe';   // Local 1

    private const VENDEDORA = 'ana.torres@donguando.pe';

    private const GERENTE = 'rquispe@donguando.pe';

    private function usuario(string $email): User
    {
        $tenantId = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [$email])->t;
        TenantContext::set(TenantContext::find($tenantId));
        $u = User::where('email', $email)->firstOrFail();
        TenantContext::setUser($u->id);

        return $u;
    }

    public function test_registrar_stock_por_local_con_lote_correccion_y_permisos(): void
    {
        $u = $this->usuario(self::ALMACENERO);
        $l1 = Access::for($u)['establishments'][0];
        $almacen = DB::table('warehouses')->where('establishment_id', $l1)->where('status', 'ACTIVE')->where('allows_sale', true)
            ->orderBy('pick_priority')->orderBy('code')->value('id');
        $marcas = Access::for($u)['brands'];
        $conLote = DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')
            ->where('v.status', 'ACTIVE')->where('v.sellable', true)->where('p.requires_lot', true)
            ->when($marcas, fn ($q) => $q->whereIn('v.brand_id', $marcas))
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('stock_balances as b')->whereColumn('b.variant_id', 'v.id')->where('b.warehouse_id', $almacen))
            ->value('v.id');
        $this->assertNotNull($conLote, 'Hay un producto con lote sin stock en el almacén de venta del Local 1.');

        $alm = $this->desde(self::DG, $this->ingresar(self::DG, self::ALMACENERO));
        $lista = $alm->getJson("/api/v1/alm/stock-local?establishment_id={$l1}&per_page=100")->assertOk();
        $this->assertNotEmpty($lista->json('locales'));
        $this->assertTrue(collect($lista->json('locales'))->firstWhere('id', $l1)['stock_control']);

        // Stock inicial: 10 con un lote de apertura liberado.
        $alm->postJson('/api/v1/alm/stock-local', ['establishment_id' => $l1, 'lines' => [['variant_id' => $conLote, 'qty' => 10]]])->assertOk()->assertJsonPath('cambios', 1);
        $this->usuario(self::ALMACENERO);
        $this->assertEquals(10, (float) DB::table('stock_balances')->where('warehouse_id', $almacen)->where('variant_id', $conLote)->sum('qty'));
        $lote = DB::table('lots as l')->join('stock_balances as b', 'b.lot_id', '=', 'l.id')->where('b.warehouse_id', $almacen)->where('b.variant_id', $conLote)->first(['l.origin', 'l.qc_status']);
        $this->assertSame('OPENING', $lote->origin);
        $this->assertSame('RELEASED', $lote->qc_status);

        // Corrección: queda en 4; repetir la misma cantidad no cambia nada.
        $alm->postJson('/api/v1/alm/stock-local', ['establishment_id' => $l1, 'lines' => [['variant_id' => $conLote, 'qty' => 4]]])->assertOk();
        $alm->postJson('/api/v1/alm/stock-local', ['establishment_id' => $l1, 'lines' => [['variant_id' => $conLote, 'qty' => 4]]])->assertOk()->assertJsonPath('cambios', 0);
        $this->usuario(self::ALMACENERO);
        $this->assertEquals(4, (float) DB::table('stock_balances')->where('warehouse_id', $almacen)->where('variant_id', $conLote)->sum('qty'));

        // Validaciones y permisos: no negativo; el almacenero no elige el modo; la vendedora no registra; otro local, 404.
        $alm->postJson('/api/v1/alm/stock-local', ['establishment_id' => $l1, 'lines' => [['variant_id' => $conLote, 'qty' => -1]]])->assertStatus(422);
        $alm->putJson('/api/v1/alm/stock-local/control', ['establishment_id' => $l1, 'stock_control' => false])->assertForbidden();
        $otro = DB::table('establishments')->where('id', '<>', $l1)->value('id');
        $alm->postJson('/api/v1/alm/stock-local', ['establishment_id' => $otro, 'lines' => [['variant_id' => $conLote, 'qty' => 1]]])->assertNotFound();
        $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))
            ->postJson('/api/v1/alm/stock-local', ['establishment_id' => $l1, 'lines' => [['variant_id' => $conLote, 'qty' => 1]]])->assertForbidden();
    }

    public function test_local_nuevo_sin_almacen_recibe_uno_y_el_inicio_avisa_el_primer_paso(): void
    {
        $g = $this->usuario(self::GERENTE);
        $base = DB::table('establishments')->first();
        $nuevo = DB::table('establishments')->insertGetId([
            'company_id' => $base->company_id, 'code' => 'L9', 'name' => 'Local 9 · camal', 'short' => 'Local 9', 'sunat_code' => '0009',
            'est_type' => $base->est_type, 'address' => 'Av. Prueba 123', 'status' => 'ACTIVE',
        ], 'id');
        $variante = DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')
            ->where('v.status', 'ACTIVE')->where('v.sellable', true)->where('p.requires_lot', false)->value('v.id')
            ?? DB::table('product_variants')->where('status', 'ACTIVE')->where('sellable', true)->value('id');

        $ger = $this->desde(self::DG, $this->ingresar(self::DG, self::GERENTE));
        // El Inicio avisa que el local nuevo no tiene stock, con los dos caminos.
        $paso = $ger->getJson('/api/v1/me/inicio')->assertOk()->json('primer_paso');
        $this->assertNotNull($paso);
        $this->assertStringContainsString('Local 9', $paso['detalle']);
        $this->assertSame(['Registrar stock', 'Trabajamos sin inventario'], array_column($paso['acciones'], 'label'));

        // Sin inventario: el aviso de ese local desaparece.
        $ger->putJson('/api/v1/alm/stock-local/control', ['establishment_id' => $nuevo, 'stock_control' => false])->assertOk();
        $paso = $ger->getJson('/api/v1/me/inicio')->json('primer_paso');
        $this->assertTrue($paso === null || ! str_contains($paso['detalle'], 'Local 9'));

        // Con control y registrando stock: se crea su almacén de venta.
        $ger->putJson('/api/v1/alm/stock-local/control', ['establishment_id' => $nuevo, 'stock_control' => true])->assertOk();
        $r = $ger->postJson('/api/v1/alm/stock-local', ['establishment_id' => $nuevo, 'lines' => [['variant_id' => $variante, 'qty' => 3]]])->assertOk();
        $this->usuario(self::GERENTE);
        $w = DB::table('warehouses')->where('establishment_id', $nuevo)->first();
        $this->assertNotNull($w);
        $this->assertTrue((bool) $w->allows_sale);
        $this->assertSame($w->name, $r->json('almacen.name'));
        $this->assertEquals(3, (float) DB::table('stock_balances')->where('warehouse_id', $w->id)->sum('qty'));
        $paso = $ger->getJson('/api/v1/me/inicio')->json('primer_paso');
        $this->assertTrue($paso === null || ! str_contains($paso['detalle'], 'Local 9'));
    }
}
