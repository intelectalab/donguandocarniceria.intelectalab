<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Tab\Services\Base;
use App\Modulos\Tab\Services\Catalogo;
use App\Modulos\Tab\Services\Metas;
use App\Modulos\Tab\Services\Motor;
use App\Support\Access;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * TAB · tablero por persona (tanda 3): los roles de campo abren su tablero con sus propias cifras; la supervisión y
 * el almacenero ven el de su área; quien solo tiene su tablero no abre el detalle, las metas ni el cierre.
 */
class TabTableroPersonaTest extends TestCase
{
    private array $tokens = [];

    private const GERENTE = 'rquispe@donguando.pe';

    private const SUPERVISORA = 'pleon@donguando.pe';

    private const VENDEDORA = 'fcampos@donguando.pe';

    private const CAJERO = 'jsalas@donguando.pe';

    private const REPARTIDOR = 'pcondori@donguando.pe';

    private const ALMACENERO = 'mtorres@donguando.pe';

    private const VISITADOR = 'mvilla@donguando.pe';

    protected function tearDown(): void
    {
        Catalogo::olvidar();
        Motor::olvidar();
        Metas::olvidar();
        parent::tearDown();
    }

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function enDG(callable $fn): mixed
    {
        $t = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [self::GERENTE])->t;
        TenantContext::set(TenantContext::find($t));
        try {
            return $fn();
        } finally {
            TenantContext::set(null);
            Access::forget();
        }
    }

    private function fila(array $tabla, string $codigo): ?array
    {
        foreach ($tabla as $x) {
            if ($x['code'] === $codigo) {
                return $x;
            }
        }

        return null;
    }

    private function idDe(string $email): string
    {
        return $this->enDG(fn () => DB::table('users')->where('email', $email)->value('id'));
    }

    public function test_la_vendedora_ve_solo_sus_ventas(): void
    {
        $t = $this->como(self::VENDEDORA)->getJson('/api/v1/tab/tableros/VENTAS?mes=2026-10')->assertOk();
        $this->assertSame('VENDEDORA', $t->json('persona.rol'));
        $this->assertSame(Base::PERSONAL['VENDEDORA'], array_column($t->json('tarjetas'), 'code'));
        $this->assertFalse($t->json('puede.detalle'));
        $this->assertFalse($t->json('puede.exportar'));
        // Nada con nombres de otras vendedoras.
        $this->assertNotContains('Ventas cobradas por vendedora', array_column($t->json('extras'), 'titulo'));

        $yo = $this->idDe(self::VENDEDORA);
        $suyo = $this->enDG(fn () => (float) DB::table('sales_orders')->where('seller_id', $yo)->whereBetween('delivery_date', ['2026-10-01', '2026-10-31'])
            ->whereIn('status', ['DELIVERED', 'CLOSED'])->sum(DB::raw('coalesce(final_total, estimated_total)')));
        $mio = (float) ($this->fila($t->json('tarjetas'), 'KPI-PED-01')['value'] ?? 0);
        $g = $this->como(self::GERENTE)->getJson('/api/v1/tab/tableros/VENTAS?mes=2026-10')->assertOk();
        $todo = (float) ($this->fila($g->json('tabla'), 'KPI-PED-01')['value'] ?? 0);
        $this->assertNull($g->json('persona'));
        $this->assertLessThanOrEqual($todo, $mio);
        if ($suyo > 0) {
            $this->assertEqualsWithDelta($suyo, $mio, 0.05, 'Sus ventas: los pedidos con su nombre');
            $this->assertLessThan($todo, $mio);
        }
        // Las metas son del local: en su tablero no se pintan.
        $this->assertNull($this->fila($t->json('tarjetas'), 'KPI-PED-01')['meta']);
    }

    public function test_quien_solo_tiene_su_tablero_no_abre_lo_de_supervision(): void
    {
        $this->como(self::VENDEDORA)->getJson('/api/v1/tab/indicadores/KPI-PED-01/detalle?mes=2026-10')->assertUnprocessable()->assertJsonPath('code', 'RN-TAB-06');
        $this->como(self::VENDEDORA)->getJson('/api/v1/tab/metas')->assertUnprocessable()->assertJsonPath('code', 'RN-TAB-06');
        $this->como(self::VENDEDORA)->getJson('/api/v1/tab/cierre')->assertUnprocessable()->assertJsonPath('code', 'RN-TAB-06');
        // El catálogo (solo cómo se calcula) y su análisis (solo lo suyo) sí.
        $this->como(self::VENDEDORA)->getJson('/api/v1/tab/indicadores')->assertOk();
        $this->como(self::VENDEDORA)->getJson('/api/v1/tab/analisis')->assertOk();
        // El repartidor no abre el análisis de ventas (vería las de todos).
        $this->como(self::REPARTIDOR)->getJson('/api/v1/tab/analisis')->assertUnprocessable()->assertJsonPath('code', 'RN-TAB-06');
        // La supervisora sí ve el tablero completo y el detalle.
        $s = $this->como(self::SUPERVISORA)->getJson('/api/v1/tab/tableros/VENTAS?mes=2026-10')->assertOk();
        $this->assertNull($s->json('persona'));
        $this->assertTrue($s->json('puede.detalle'));
        $this->como(self::SUPERVISORA)->getJson('/api/v1/tab/indicadores/KPI-PED-01/detalle?mes=2026-10')->assertOk();
    }

    public function test_el_repartidor_ve_sus_entregas(): void
    {
        $codigos = array_column($this->como(self::REPARTIDOR)->getJson('/api/v1/tab/tableros')->assertOk()->json('tableros'), 'code');
        $this->assertSame(['DELIVERY'], $codigos);
        $t = $this->como(self::REPARTIDOR)->getJson('/api/v1/tab/tableros/DELIVERY?mes=2026-10')->assertOk();
        $this->assertSame('REPARTIDOR', $t->json('persona.rol'));
        $this->assertSame(Base::PERSONAL['REPARTIDOR'], array_column($t->json('tarjetas'), 'code'));

        $yo = $this->idDe(self::REPARTIDOR);
        $suyas = $this->enDG(fn () => DB::table('delivery_routes as r')->join('delivery_stops as s', 's.route_id', '=', 'r.id')
            ->where('r.driver_user_id', $yo)->where('r.status', '<>', 'CANCELLED')->whereBetween('r.route_date', ['2026-10-01', '2026-10-31'])
            ->where('s.status', 'DELIVERED')->count());
        $this->assertEquals($suyas, $this->fila($t->json('tarjetas'), 'KPI-DEL-01')['value'] ?? 0);
        $g = $this->como(self::GERENTE)->getJson('/api/v1/tab/tableros/DELIVERY?mes=2026-10')->assertOk();
        $this->assertGreaterThanOrEqual($suyas, $this->fila($g->json('tabla'), 'KPI-DEL-01')['value']);
        $this->assertNull($g->json('persona'));
    }

    public function test_el_cajero_ve_sus_turnos_y_el_almacenero_su_local(): void
    {
        $c = $this->como(self::CAJERO)->getJson('/api/v1/tab/tableros/VENTAS?mes=2026-10')->assertOk();
        $this->assertSame('CAJERO', $c->json('persona.rol'));
        $this->assertSame(Base::PERSONAL['CAJERO'], array_column($c->json('tarjetas'), 'code'));
        // El almacenero ve el tablero de almacén de su local, sin filtro de persona.
        $a = $this->como(self::ALMACENERO)->getJson('/api/v1/tab/tableros/ALMACEN?mes=2026-10')->assertOk();
        $this->assertNull($a->json('persona'));
        $this->assertNotEmpty($a->json('tabla'));
        // Nadie de campo abre el tablero de otra área.
        $this->como(self::CAJERO)->getJson('/api/v1/tab/tableros/DELIVERY')->assertUnprocessable()->assertJsonPath('code', 'RN-TAB-06');
        $this->como(self::REPARTIDOR)->getJson('/api/v1/tab/tableros/VENTAS')->assertUnprocessable()->assertJsonPath('code', 'RN-TAB-06');
    }

    public function test_el_preparador_ve_lo_que_preparo(): void
    {
        $email = $this->enDG(fn () => DB::table('users as u')->join('user_roles as ur', 'ur.user_id', '=', 'u.id')->join('roles as r', 'r.id', '=', 'ur.role_id')
            ->where('r.code', 'PREPARADOR')->where('u.status', 'ACTIVE')->whereNotExists(fn ($q) => $q->from('user_roles as o')->join('roles as x', 'x.id', '=', 'o.role_id')
                ->whereColumn('o.user_id', 'u.id')->where('x.code', '<>', 'PREPARADOR'))->value('u.email'));
        $this->assertNotNull($email, 'La demo tiene un preparador');
        $t = $this->como($email)->getJson('/api/v1/tab/tableros/ALMACEN?mes=2026-10')->assertOk();
        $this->assertSame('PREPARADOR', $t->json('persona.rol'));
        $yo = $this->idDe($email);
        $suyas = $this->enDG(fn () => DB::table('picking_tasks')->where('preparer_user_id', $yo)->whereIn('status', ['VERIFIED', 'LOADED'])
            ->where('finished_at', '>=', '2026-10-01 00:00:00-05')->where('finished_at', '<', '2026-11-01 00:00:00-05')->count());
        $preparados = collect($t->json('extras'))->firstWhere('titulo', 'Tu mes')['filas'][0]['value'];
        $this->assertEquals($suyas, $preparados);
    }

    public function test_el_inicio_lleva_a_cada_uno_a_su_tablero(): void
    {
        $this->como(self::VISITADOR)->getJson('/api/v1/me/inicio')->assertOk()->assertJsonPath('tablero.codigo', 'CSG-16');
        $this->como(self::REPARTIDOR)->getJson('/api/v1/me/inicio')->assertOk()->assertJsonPath('tablero.codigo', 'TAB-04');
        // Los roles de campo tienen el permiso del tablero (migración 2026_12_21_000500).
        $this->enDG(function () {
            foreach (\App\Modulos\Tab\Permisos::ROLES as $rol) {
                $this->assertTrue(DB::table('role_permissions as rp')->join('roles as r', 'r.id', '=', 'rp.role_id')->join('permissions as p', 'p.id', '=', 'rp.permission_id')
                    ->where('r.code', $rol)->where('p.code', 'tab.dashboard.view')->exists(), $rol);
            }
        });
    }
}
