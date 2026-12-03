<?php

namespace Tests\Feature\Modulos;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Escanear desde la barra de arriba: reconoce el código y respeta módulos y alcance. */
class PltEscaneoTest extends TestCase
{
    private array $tokens = [];

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function escanear(string $email, string $codigo): array
    {
        return $this->como($email)->getJson('/api/v1/plt/escanear?codigo='.urlencode($codigo))->assertOk()->json();
    }

    public function test_reconoce_pedido_lote_producto_y_equipo(): void
    {
        $this->como('rquispe@donguando.pe')->getJson('/api/v1/me')->assertOk();
        $pedido = DB::table('sales_orders')->orderBy('number')->first(['id', 'number']);
        $lote = DB::table('lots')->first(['id', 'code']);
        $variante = DB::table('product_variants')->whereNotNull('sku')->first(['id', 'sku']);

        $r = $this->escanear('rquispe@donguando.pe', strtolower($pedido->number)); // sin importar mayúsculas
        $this->assertSame(['encontrado' => true, 'tipo' => 'Pedido', 'titulo' => $pedido->number, 'url' => '/m/ped/ped-03?id='.$pedido->id], $r);

        $this->assertSame('/m/alm/alm-05?lote='.$lote->id, $this->escanear('rquispe@donguando.pe', $lote->code)['url']);
        $this->assertSame('/m/alm/alm-03?variant='.$variante->id, $this->escanear('rquispe@donguando.pe', ' '.$variante->sku.' ')['url']);

        $equipo = DB::table('equipment')->first(['id', 'qr_code']);
        if ($equipo) {
            $this->assertSame('/m/equ/equ-07?id='.$equipo->id, $this->escanear('rquispe@donguando.pe', $equipo->qr_code)['url']);
        }
    }

    public function test_codigo_desconocido_o_vacio(): void
    {
        $this->assertSame(['encontrado' => false], $this->escanear('rquispe@donguando.pe', 'NO-EXISTE-123'));
        $this->como('rquispe@donguando.pe')->getJson('/api/v1/plt/escanear?codigo=')->assertStatus(422);
    }

    public function test_no_abre_pedidos_fuera_de_su_alcance(): void
    {
        $this->como('ana.torres@donguando.pe')->getJson('/api/v1/me')->assertOk();
        $marcas = DB::table('user_scopes')->join('users', 'users.id', '=', 'user_scopes.user_id')
            ->where('users.email', 'ana.torres@donguando.pe')->whereNotNull('brand_id')->pluck('brand_id')->all();
        $this->assertNotEmpty($marcas);
        $ajeno = DB::table('sales_orders')->whereNotNull('brand_id')->whereNotIn('brand_id', $marcas)->value('number');
        $this->assertNotNull($ajeno, 'Debe haber pedidos de otra marca en la demo');

        $this->assertFalse($this->escanear('ana.torres@donguando.pe', $ajeno)['encontrado']);
    }

    public function test_sin_sesion_no_entra(): void
    {
        $this->getJson('/api/v1/plt/escanear?codigo=P-000001')->assertUnauthorized();
    }
}
