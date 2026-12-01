<?php

namespace Tests\Feature\Modulos;

use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** CAT-13 Categorías: ventas por categoría, crear, ordenar, mover productos e inactivar solo sin productos activos. */
class CatCategoriasTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-11-07 10:00', 'America/Lima'));
    }

    private function gerente(): static
    {
        return $this->desde(self::DG, $this->ingresar(self::DG, 'rquispe@donguando.pe'));
    }

    private function enDonGuando(callable $f): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    private function resumen(int $dias = 30): array
    {
        return $this->gerente()->getJson("/api/v1/cat/categorias/resumen?dias={$dias}")->assertOk()->json();
    }

    private function cat(string $code): array
    {
        return collect($this->resumen()['categorias'])->firstWhere('code', $code);
    }

    public function test_lista_en_orden_con_productos_ventas_y_cifras(): void
    {
        $r = $this->resumen();
        $codes = array_column($r['categorias'], 'code');
        $this->assertSame('CUY', $codes[0], 'El orden inicial sigue el del prototipo');
        $this->assertSame(range(10, count($codes) * 10, 10), array_column($r['categorias'], 'sort_order'));
        $this->assertNotNull($r['categorias'][0]['color']);
        $this->assertGreaterThan(0, $r['cifras']['activas']);
        $this->assertGreaterThan(0, $this->cat('CUY')['productos']);
        // Las ventas por categoría suman el total.
        $this->assertEqualsWithDelta($r['cifras']['ventas'], array_sum(array_column($r['categorias'], 'ventas')), 0.05 + 0.01 * count($codes));
        $this->assertSame(16, count($r['opciones']['lineas']));
        $this->assertStringNotContainsString('RN-CAT', json_encode($r));
        // Otros periodos; uno no permitido vuelve a 30.
        $this->assertSame(7, $this->resumen(7)['dias']);
        $this->assertSame(30, $this->resumen(45)['dias']);
    }

    public function test_crea_ordena_mueve_y_no_inactiva_con_productos_activos(): void
    {
        $g = $this->gerente();
        $g->postJson('/api/v1/cat/categorias', ['code' => 'menu dencia', 'name' => 'Menudencia', 'line' => 'CUY', 'status' => 'ACTIVE', 'color' => '#6b4c9a'])->assertCreated();
        $m = $this->cat('MENU_DENCIA');
        $this->assertSame(['Menudencia', 'CUY', '#6b4c9a', true, true], [$m['name'], $m['line'], $m['color'], $m['show_pos'], $m['show_web']]);
        $this->assertSame(collect($this->resumen()['categorias'])->max('sort_order'), $m['sort_order'], 'Va al final');

        // Código y nombre únicos; color de la paleta.
        $g->postJson('/api/v1/cat/categorias', ['code' => 'MENU_DENCIA', 'name' => 'Otra', 'line' => 'CUY', 'status' => 'ACTIVE'])->assertStatus(422)->assertJsonPath('code', 'RN-CAT-30');
        $g->postJson('/api/v1/cat/categorias', ['code' => 'OTRA', 'name' => ' menudencia ', 'line' => 'CUY', 'status' => 'ACTIVE'])->assertStatus(422)->assertJsonPath('code', 'RN-CAT-30');
        $g->postJson('/api/v1/cat/categorias', ['code' => 'X2', 'name' => 'X', 'line' => 'CUY', 'status' => 'ACTIVE', 'color' => 'red'])->assertUnprocessable()->assertJsonValidationErrors(['color', 'name']);

        // Subirla una posición.
        $antes = array_column($this->resumen()['categorias'], 'code');
        $g->postJson("/api/v1/cat/categorias/{$m['id']}/orden", ['dir' => -1])->assertOk();
        $despues = array_column($this->resumen()['categorias'], 'code');
        $this->assertSame(count($antes) - 2, array_search('MENU_DENCIA', $despues, true));

        // Mover un producto de cuy a Menudencia (misma línea).
        $cuy = $this->cat('CUY');
        $prods = $g->getJson("/api/v1/cat/categorias/{$cuy['id']}/productos")->assertOk()->json();
        $uno = $prods[0];
        $g->postJson("/api/v1/cat/categorias/{$cuy['id']}/mover", ['destino' => $m['id'], 'productos' => [$uno['id']]])->assertOk()->assertJsonPath('movidos', 1);
        $this->assertSame(1, $this->cat('MENU_DENCIA')['productos']);

        // Con productos activos no se inactiva ni cambia de línea.
        $datos = ['code' => 'MENU_DENCIA', 'name' => 'Menudencia', 'line' => 'CUY', 'status' => 'INACTIVE'];
        $g->putJson("/api/v1/cat/categorias/{$m['id']}", $datos)->assertStatus(422)->assertJsonPath('code', 'RN-CAT-31');
        $g->putJson("/api/v1/cat/categorias/{$m['id']}", ['status' => 'ACTIVE', 'line' => 'RES'] + $datos)->assertStatus(422)->assertJsonPath('code', 'RN-CAT-31');
        // Se devuelve y ya se puede inactivar; inactiva no recibe productos.
        $g->postJson("/api/v1/cat/categorias/{$m['id']}/mover", ['destino' => $cuy['id']])->assertOk()->assertJsonPath('movidos', 1);
        $g->putJson("/api/v1/cat/categorias/{$m['id']}", $datos + ['show_pos' => false])->assertOk();
        $this->assertSame(['INACTIVE', false], [$this->cat('MENU_DENCIA')['status'], $this->cat('MENU_DENCIA')['show_pos']]);
        $g->postJson("/api/v1/cat/categorias/{$cuy['id']}/mover", ['destino' => $m['id']])->assertStatus(422)->assertJsonPath('code', 'RN-CAT-31');
        $this->enDonGuando(fn () => $this->assertDatabaseHas('domain_events', ['event_name' => 'category.products_moved']));
    }

    public function test_mover_a_otra_linea_cambia_la_linea_solo_si_los_cortes_aplican(): void
    {
        $g = $this->gerente();
        $cuy = $this->cat('CUY');
        $pid = $g->getJson("/api/v1/cat/categorias/{$cuy['id']}/productos")->json('0.id');
        // Las líneas en las que valen todos los cortes de sus variantes activas.
        $lineas = $this->enDonGuando(fn () => DB::table('product_variants as v')->join('cut_types as t', 't.id', '=', 'v.cut_type_id')
            ->where('v.product_id', $pid)->where('v.status', 'ACTIVE')->pluck('t.applies_to_lines')
            ->map(fn ($x) => json_decode($x, true))->reduce(fn ($a, $b) => $a === null ? $b : array_values(array_intersect($a, $b))));
        $this->assertNotEmpty($lineas, 'El producto de cuy tiene cortes');
        $valida = collect($lineas)->first(fn ($l) => $l !== 'CUY');
        $invalida = collect(['RES', 'CAFE', 'INFUSIONES', 'MERMELADAS'])->first(fn ($l) => ! in_array($l, $lineas, true));

        $g->postJson('/api/v1/cat/categorias', ['code' => 'PRUEBA_MAL', 'name' => 'Prueba mal', 'line' => $invalida, 'status' => 'ACTIVE'])->assertCreated();
        $r = $g->postJson("/api/v1/cat/categorias/{$cuy['id']}/mover", ['destino' => $this->cat('PRUEBA_MAL')['id'], 'productos' => [$pid]])
            ->assertStatus(422)->assertJsonPath('code', 'RN-CAT-31');
        $this->assertStringContainsString('no aplican a la línea', $r->json('message'));

        if ($valida) {
            $g->postJson('/api/v1/cat/categorias', ['code' => 'PRUEBA_BIEN', 'name' => 'Prueba bien', 'line' => $valida, 'status' => 'ACTIVE'])->assertCreated();
            $g->postJson("/api/v1/cat/categorias/{$cuy['id']}/mover", ['destino' => $this->cat('PRUEBA_BIEN')['id'], 'productos' => [$pid]])->assertOk();
            $this->enDonGuando(function () use ($pid, $valida) {
                $this->assertSame($valida, DB::table('products')->where('id', $pid)->value('line'));
                $this->assertSame([$valida], DB::table('product_variants')->where('product_id', $pid)->distinct()->pluck('line')->all());
            });
        }
    }

    public function test_plantilla_crea_solo_las_que_faltan(): void
    {
        $g = $this->gerente();
        $this->assertSame(0, $this->resumen()['cifras']['sin_categoria']);
        $n = $g->postJson('/api/v1/cat/categorias/plantilla')->assertOk()->json('creadas');
        $this->assertGreaterThan(0, $n);
        $this->assertSame(0, $g->postJson('/api/v1/cat/categorias/plantilla')->json('creadas'));
        $this->assertSame(['Menudencia y vísceras', 'TEMPLATE'], [$this->cat('MENUDENCIA')['name'], $this->enDonGuando(fn () => DB::table('product_categories')->where('code', 'MENUDENCIA')->value('source'))]);
    }

    public function test_permisos_y_otra_empresa(): void
    {
        $cuy = $this->cat('CUY');
        $ana = $this->desde(self::DG, $this->ingresar(self::DG, 'ana.torres@donguando.pe'));
        $ana->getJson('/api/v1/cat/categorias/resumen')->assertOk();
        $ana->postJson('/api/v1/cat/categorias', ['code' => 'X1', 'name' => 'Xx', 'line' => 'CUY', 'status' => 'ACTIVE'])->assertForbidden();
        $ana->postJson("/api/v1/cat/categorias/{$cuy['id']}/orden", ['dir' => 1])->assertForbidden();

        // Otra empresa no ve ni toca las categorías de Don Guando.
        $cs = $this->desde(self::CS, $this->ingresar(self::CS, 'hsalas@carnesselectas.pe'));
        $this->assertNotContains($cuy['id'], array_column($cs->getJson('/api/v1/cat/categorias/resumen')->assertOk()->json('categorias'), 'id'));
        $cs->getJson("/api/v1/cat/categorias/{$cuy['id']}/productos")->assertNotFound();
    }
}
