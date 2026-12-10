<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Web\Services\Proveedores\WooCommerce;
use App\Modulos\Web\Services\Sincronizacion;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** CAT-09 Publicación web: RN-CAT-09 y KPI-CAT-02. */
class CatWebTest extends TestCase
{
    private ?string $token = null;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-11-07 10:00', 'America/Lima'));
    }

    private function marketing(): static
    {
        return $this->desde(self::DG, $this->token ??= $this->ingresar(self::DG, 'lparedes@donguando.pe'));
    }

    private function web(): array
    {
        return $this->marketing()->getJson('/api/v1/cat/web')->assertOk()->json();
    }

    private function producto(string $code): array
    {
        return collect($this->web()['filas'])->firstWhere('code', $code);
    }

    public function test_lista_los_productos_de_venta_con_su_estado_web(): void
    {
        $w = $this->web();
        $this->assertGreaterThan(0, $w['resumen']['publicados']);
        $this->assertGreaterThanOrEqual(1, $w['resumen']['bloqueados']); // la mermelada vencida
        $this->assertNotContains('INSUMO', array_column($w['filas'], 'product_type'));
        $cuy = $this->producto('CUY-ENT');
        $this->assertTrue($cuy['web_publishable']);
        $this->assertGreaterThan(0, $cuy['variantes_web']);
    }

    /** RN-CAT-09 */
    public function test_no_publica_con_registro_vencido_y_publicar_deja_pendiente(): void
    {
        $merm = $this->producto('MERM');
        $this->marketing()->putJson("/api/v1/cat/web/{$merm['id']}/publicar", ['web_publishable' => true])
            ->assertUnprocessable()->assertJsonPath('code', 'RN-CAT-09');

        $cuy = $this->producto('CUY-ENT');
        $this->marketing()->putJson("/api/v1/cat/web/{$cuy['id']}/publicar", ['web_publishable' => false])->assertNoContent();
        $cuy = $this->producto('CUY-ENT');
        $this->assertFalse($cuy['web_publishable']);
        $this->assertSame('PENDING', $cuy['web_sync_status']);

        // «Enviar» corre la corrida de catálogo en cada tienda donde está vinculado. La tienda de prueba (staging) responde;
        // la principal no tiene credenciales: falla y el producto sigue pendiente aunque staging quedó al día.
        $r = $this->marketing()->postJson("/api/v1/cat/web/{$cuy['id']}/enviar")->assertOk();
        $tiendas = collect($r->json('tiendas'))->keyBy('tienda');
        $this->assertSame('COMPLETED', $tiendas['staging.donguando.com']['estado']);
        $this->assertSame('FAILED', $tiendas['donguando.com']['estado']);
        $this->assertSame('PENDING', $r->json('estado'));
        $this->assertSame('PENDING', $this->producto('CUY-ENT')['web_sync_status']);
        $this->assertSame(['draft'], $this->estadosEnLaWeb($cuy['id'], 'STAGING'));
        $this->conEmpresa(fn () => $this->assertTrue(DB::table('web_sync_runs')->where('number', $tiendas['staging.donguando.com']['corrida'])
            ->where('kind', 'CATALOG')->where('trigger', 'MANUAL')->exists()));

        // Sin la tienda que falla, el envío deja el producto como no publicado.
        $this->conEmpresa(fn () => DB::table('web_stores')->where('code', 'DGCOM')->update(['sync_catalog' => false]));
        $r = $this->marketing()->postJson("/api/v1/cat/web/{$cuy['id']}/enviar")->assertOk();
        $this->assertSame('NOT_PUBLISHED', $r->json('estado'));
        $this->assertSame('NOT_PUBLISHED', $this->producto('CUY-ENT')['web_sync_status']);
    }

    /** Corre $f con la empresa Don Guando puesta (RLS), dentro de la transacción de la prueba. */
    private function conEmpresa(\Closure $f): mixed
    {
        $t = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', ['lparedes@donguando.pe'])->t;
        TenantContext::set(TenantContext::find($t));
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    /** Estados en WooCommerce de las variantes vinculadas del producto en una tienda. */
    private function estadosEnLaWeb(string $productoId, string $tienda): array
    {
        return $this->conEmpresa(fn () => DB::table('web_product_mappings as m')->join('product_variants as v', 'v.id', '=', 'm.variant_id')
            ->join('web_stores as s', 's.id', '=', 'm.store_id')->where('s.code', $tienda)
            ->where('v.product_id', $productoId)->where('m.status', '<>', 'UNLINKED')->distinct()->pluck('m.web_status')->all());
    }

    public function test_enviar_manda_titulo_y_descripcion_escapada_al_producto_de_woocommerce(): void
    {
        $cuy = $this->producto('CUY-ENT');
        $this->marketing()->putJson("/api/v1/cat/web/{$cuy['id']}", ['web_title' => 'Cuy entero para hornear',
            'web_description' => "Criado en Huancayo <script>alert(1)</script>\nListo para el horno"])->assertNoContent();
        $this->conEmpresa(fn () => DB::table('web_stores')->where('code', 'DGCOM')->update(['sync_catalog' => false]));
        WooCommerce::$ultimoEnvio = [];
        $this->marketing()->postJson("/api/v1/cat/web/{$cuy['id']}/enviar")->assertOk()->assertJsonPath('estado', 'SYNCED');

        // En staging son productos simples: cada uno recibe su estado con el título y la descripción escapada.
        $cambios = collect(WooCommerce::$ultimoEnvio['/products/batch'] ?? [])->pluck('cambio');
        $this->assertNotEmpty($cambios);
        foreach ($cambios as $c) {
            $this->assertSame('publish', $c['status']);
            $this->assertSame('Cuy entero para hornear', $c['name']);
            $this->assertStringContainsString('&lt;script&gt;', $c['description']);
            $this->assertStringNotContainsString('<script>', $c['description']);
            $this->assertStringContainsString('<br>', $c['description']);
        }
    }

    /** En un producto con variaciones, el título y la descripción van una sola vez al producto padre, no a cada variación. */
    public function test_los_textos_de_un_producto_con_variaciones_van_al_padre(): void
    {
        $c = (object) ['environment' => 'SANDBOX', 'adapter' => 'WOOCOMMERCE', 'simulate_down' => false];
        WooCommerce::actualizar($c, [
            ['mapping_id' => 'a', 'woo_product_id' => 10, 'woo_variation_id' => 11, 'status' => 'publish', 'name' => 'Cuy', 'description' => 'Rico'],
            ['mapping_id' => 'b', 'woo_product_id' => 10, 'woo_variation_id' => 12, 'status' => 'draft', 'name' => 'Cuy', 'description' => 'Rico'],
        ]);
        $e = WooCommerce::$ultimoEnvio;
        $this->assertSame([['id' => 11, 'status' => 'publish'], ['id' => 12, 'status' => 'draft']], array_column($e['/products/10/variations/batch'], 'cambio'));
        $this->assertSame([['id' => 10, 'name' => 'Cuy', 'description' => 'Rico']], array_column($e['/products/batch'], 'cambio'));
    }

    public function test_enviar_un_producto_sin_vinculo_en_ninguna_tienda_explica_que_falta(): void
    {
        $pack = $this->producto('PACK-FAM');
        $this->marketing()->postJson("/api/v1/cat/web/{$pack['id']}/enviar")->assertUnprocessable()
            ->assertJsonPath('code', 'RN-WEB-05');
        $this->assertSame($pack['web_sync_status'], $this->producto('PACK-FAM')['web_sync_status']);
    }

    /** Sin corrida de catálogo previa, el programador igual recoge lo cambiado en Publicación web. */
    public function test_el_programador_envia_lo_publicado_aunque_la_tienda_no_tenga_corridas_de_catalogo(): void
    {
        $cuy = $this->producto('CUY-ENT');
        $this->marketing()->putJson("/api/v1/cat/web/{$cuy['id']}/publicar", ['web_publishable' => false])->assertNoContent();
        $this->conEmpresa(function () {
            DB::table('web_sync_runs')->where('kind', 'CATALOG')->delete();
            DB::table('web_stores')->where('code', 'DGCOM')->update(['sync_catalog' => false]);
            Sincronizacion::programado();
            $this->assertTrue(DB::table('web_sync_runs')->where('kind', 'CATALOG')->where('trigger', 'SCHEDULE')->exists());
        });
        $this->assertSame(['draft'], $this->estadosEnLaWeb($cuy['id'], 'STAGING'));
        $this->assertSame('NOT_PUBLISHED', $this->producto('CUY-ENT')['web_sync_status']);
    }

    public function test_guarda_titulo_y_variantes_publicadas(): void
    {
        $cuy = $this->producto('CUY-ENT');
        $mit = collect($cuy['variantes'])->firstWhere('sku', 'DG-CUY-MIT');
        $this->marketing()->putJson("/api/v1/cat/web/{$cuy['id']}", ['web_title' => 'Cuy entero beneficiado listo para hornear', 'image_url' => 'cat/cuy-entero.jpg',
            'variantes' => [$mit['id'] => ! $mit['web_publishable']]])->assertNoContent();

        $cuy = $this->producto('CUY-ENT');
        $this->assertSame('Cuy entero beneficiado listo para hornear', $cuy['web_title']);
        $this->assertSame(! $mit['web_publishable'], collect($cuy['variantes'])->firstWhere('sku', 'DG-CUY-MIT')['web_publishable']);
        $this->assertSame('PENDING', $cuy['web_sync_status']);
    }

    public function test_la_vendedora_consulta_pero_no_publica(): void
    {
        $g = $this->desde(self::DG, $this->ingresar(self::DG, 'ana.torres@donguando.pe'));
        $cuy = collect($g->getJson('/api/v1/cat/web')->assertOk()->json('filas'))->firstWhere('code', 'CUY-ENT');
        $g->putJson("/api/v1/cat/web/{$cuy['id']}/publicar", ['web_publishable' => false])->assertForbidden();
    }
}
