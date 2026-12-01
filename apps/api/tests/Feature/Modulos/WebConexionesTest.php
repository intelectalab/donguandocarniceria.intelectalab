<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Int\Services\Credenciales;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** WEB-09 Conexión con las tiendas: conectar con la API REST de WooCommerce, webhook, traer productos y pedidos, desconectar. */
class WebConexionesTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const VENDEDORA = 'ana.torres@donguando.pe';

    private const CK = 'ck_0123456789abcdef0123456789abcdef01234567';

    private const SECRETO = 'cs_fedcba9876543210fedcba9876543210fedcba98';

    private array $tokens = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-11-20 10:00', 'America/Lima'));
    }

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function enEmpresa(callable $f): mixed
    {
        $t = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [self::GERENTE])->t;
        TenantContext::set(TenantContext::find($t));
        TenantContext::setUser(User::where('email', self::GERENTE)->value('id'));
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    private function tienda(string $code): object
    {
        return $this->enEmpresa(fn () => DB::table('web_stores')->where('code', $code)->first());
    }

    private function fila(string $code): array
    {
        $id = $this->tienda($code)->id;

        return collect($this->como(self::GERENTE)->getJson('/api/v1/web/conexiones')->assertOk()->json('tiendas'))->firstWhere('id', $id);
    }

    public function test_lista_las_tiendas_con_su_conexion_sin_claves(): void
    {
        $r = $this->como(self::GERENTE)->getJson('/api/v1/web/conexiones')->assertOk();
        $this->assertSame('SIN_CONECTAR', $this->fila('GOURMET')['conexion']);
        $this->assertSame('PRUEBA', $this->fila('STAGING')['conexion']);
        $this->assertSame(3, $r->json('cifras.tiendas'));
        $this->assertStringNotContainsString('secret_enc', $r->getContent());
        $this->assertStringNotContainsString('RN-WEB', $r->getContent());
        $this->como(self::VENDEDORA)->getJson('/api/v1/web/conexiones')->assertOk();
    }

    public function test_conecta_prueba_antes_de_guardar_y_la_clave_del_webhook_se_ve_una_vez(): void
    {
        $g = $this->tienda('GOURMET');
        $url = 'https://gourmet.donguando.com';

        // La tienda rechaza las claves: no queda nada guardado.
        $rechaza = true;
        Http::fake(function ($req) use (&$rechaza, $url) {
            if ($rechaza) {
                return Http::response(['code' => 'woocommerce_rest_cannot_view', 'message' => 'Lo siento, no puedes listar recursos.'], 401);
            }

            return str_starts_with($req->url(), "{$url}/wp-json/wc/v3/system_status") ? Http::response(['settings' => ['currency' => 'PEN']])
                : Http::response([], 200, ['X-WP-Total' => '42']);
        });
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => $url, 'consumer_key' => self::CK, 'consumer_secret' => self::SECRETO])
            ->assertStatus(422)->assertJsonPath('code', 'RN-WEB-10');
        $this->enEmpresa(function () use ($g) {
            $this->assertNull(DB::table('web_stores')->where('id', $g->id)->value('connector_id'), 'Se deshizo el conector');
            $this->assertFalse((bool) DB::table('web_stores')->where('id', $g->id)->value('last_test_ok'));
        });

        // La tienda responde: conector, claves cifradas, webhook con su clave (se muestra una vez).
        $rechaza = false;
        $r = $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => $url.'/', 'consumer_key' => self::CK, 'consumer_secret' => self::SECRETO])->assertOk();
        $this->assertSame([42, 'PEN'], [$r->json('productos'), $r->json('moneda')]);
        $this->assertMatchesRegularExpression('#/api/hooks/[A-Za-z0-9]{32}$#', $r->json('webhook_url'));
        $this->assertSame(40, strlen($r->json('webhook_secret')));
        $this->assertStringNotContainsString(self::CK, $r->getContent());
        $this->assertStringNotContainsString(self::SECRETO, $r->getContent());
        $c = $this->enEmpresa(fn () => DB::table('integration_connectors')->where('id', DB::table('web_stores')->where('id', $g->id)->value('connector_id'))->first());
        $this->assertSame(['WooCommerceRestAdapter', 'PRODUCTION', 'WEB', 'ACTIVE'], [$c->adapter, $c->environment, $c->owner_module, $c->status]);
        $this->enEmpresa(function () use ($c) {
            $this->assertSame(self::CK, Credenciales::secreto($c->id, 'consumer_key'));
            $this->assertStringStartsWith('enc:v2:', DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'consumer_secret')->value('secret_enc'));
        });
        Http::assertSent(fn ($req) => $req->hasHeader('Authorization') && str_starts_with($req->url(), $url.'/wp-json/wc/v3/'));
        $f = $this->fila('GOURMET');
        $this->assertSame(['CONECTADA', true], [$f['conexion'], $f['webhook_con_clave']]);

        // Otra vez sin claves: conserva las guardadas y la clave del webhook ya no se muestra.
        $r = $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => $url])->assertOk();
        $this->assertNull($r->json('webhook_secret'));
        $this->enEmpresa(fn () => $this->assertSame(1, DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'consumer_key')->count()));
    }

    public function test_direcciones_locales_claves_malas_y_permisos(): void
    {
        $g = $this->tienda('GOURMET');
        foreach (['http://gourmet.donguando.com', 'https://10.0.0.5', 'https://tienda.local', 'https://127.0.0.1'] as $mala) {
            $this->assertSame(422, $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => $mala, 'consumer_key' => self::CK, 'consumer_secret' => self::SECRETO])->status(), $mala);
        }
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => 'https://gourmet.donguando.com', 'consumer_key' => 'abc', 'consumer_secret' => self::SECRETO])
            ->assertUnprocessable()->assertJsonValidationErrors(['consumer_key']);
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => 'https://gourmet.donguando.com'])->assertStatus(422)->assertJsonPath('code', 'RN-WEB-10');
        $this->como(self::VENDEDORA)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => 'https://gourmet.donguando.com', 'consumer_key' => self::CK, 'consumer_secret' => self::SECRETO])->assertForbidden();

        // Otra empresa no ve ni toca las tiendas de Don Guando.
        $cs = $this->desde(self::CS, $this->ingresar(self::CS, 'hsalas@carnesselectas.pe'));
        $this->assertContains($cs->postJson("/api/v1/web/conexiones/{$g->id}/productos")->status(), [403, 404]);
        $this->assertNotContains($g->id, array_column($cs->getJson('/api/v1/web/conexiones')->json('tiendas') ?? [], 'id'));
    }

    public function test_traer_productos_vincula_por_sku_y_deja_el_resto_por_vincular(): void
    {
        $g = $this->tienda('GOURMET');
        $url = 'https://gourmet.donguando.com';
        $sku = $this->enEmpresa(fn () => DB::table('product_variants')->whereIn('brand_id', json_decode($g->brands, true) ?: [$g->brand_id])
            ->where('status', 'ACTIVE')->where('sellable', true)->value('sku'));
        $this->assertNotNull($sku, 'La marca de la tienda tiene variantes');
        Http::fake([
            "{$url}/wp-json/wc/v3/system_status" => Http::response(['settings' => ['currency' => 'PEN']]),
            "{$url}/wp-json/wc/v3/products/900/variations*" => Http::response([['id' => 901, 'sku' => 'GOU-NUEVO-1', 'status' => 'publish', 'attributes' => [['option' => '1 kg']]]]),
            "{$url}/wp-json/wc/v3/products*" => Http::response([
                ['id' => 800, 'type' => 'simple', 'sku' => strtolower($sku), 'name' => 'Producto de la tienda', 'status' => 'publish'],
                ['id' => 900, 'type' => 'variable', 'sku' => '', 'name' => 'Lomo fino', 'status' => 'publish'],
                ['id' => 950, 'type' => 'simple', 'sku' => '', 'name' => 'Sin SKU', 'status' => 'draft'],
            ], 200, ['X-WP-Total' => '3']),
        ]);
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}", ['url' => $url, 'consumer_key' => self::CK, 'consumer_secret' => self::SECRETO])->assertOk();
        $r = $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}/productos")->assertOk();
        $this->assertSame(['productos' => 3, 'vinculados' => 1, 'por_vincular' => 1, 'sin_sku' => 1], $r->json());
        $this->enEmpresa(function () use ($g, $sku) {
            $m = DB::table('web_product_mappings')->where('store_id', $g->id)->whereRaw('upper(sku) = ?', [mb_strtoupper($sku)])->first();
            $this->assertSame(['LINKED', 800, 0], [$m->status, (int) $m->woo_product_id, (int) $m->woo_variation_id]);
            $n = DB::table('web_product_mappings')->where('store_id', $g->id)->where('sku', 'GOU-NUEVO-1')->first();
            $this->assertSame(['UNLINKED', 900, 901, 'Lomo fino 1 kg'], [$n->status, (int) $n->woo_product_id, (int) $n->woo_variation_id, $n->woo_name]);
        });
        // Traerlo de nuevo no duplica.
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$g->id}/productos")->assertOk()->assertJsonPath('vinculados', 1);
        $this->enEmpresa(fn () => $this->assertSame(2, DB::table('web_product_mappings')->where('store_id', $g->id)->count()));
    }

    public function test_traer_pedidos_y_desconectar(): void
    {
        $s = $this->tienda('STAGING');
        $r = $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$s->id}/pedidos");
        if ($s->sync_orders && in_array($s->status, ['ACTIVE', 'TESTING'], true)) {
            $r->assertOk();
            $this->assertNotNull($r->json('corrida'));
            $this->assertNotNull($this->fila('STAGING')['ultima_revision']);
        } else {
            $r->assertStatus(422);
        }

        // Desconectar exige motivo; revoca las claves y desactiva el conector.
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$s->id}/desconectar", ['motivo' => 'corto'])->assertUnprocessable();
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$s->id}/desconectar", ['motivo' => 'Cambiamos de proveedor de la tienda'])->assertOk();
        $this->assertSame('DESCONECTADA', $this->fila('STAGING')['conexion']);
        $this->enEmpresa(fn () => $this->assertSame(0, DB::table('integration_credentials')->where('connector_id', $s->connector_id)->where('status', 'ACTIVE')->count()));
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$s->id}/desconectar", ['motivo' => 'Cambiamos de proveedor de la tienda'])->assertStatus(422);
        $this->como(self::GERENTE)->postJson("/api/v1/web/conexiones/{$s->id}/productos")->assertStatus(422);
    }
}
