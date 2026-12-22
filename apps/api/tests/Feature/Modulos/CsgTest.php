<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Csg\Services\Base;
use App\Modulos\Csg\Services\EntregasService;
use App\Modulos\Csg\Services\PuntosService;
use App\Modulos\Csg\Services\VisitasService;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

/**
 * CSG · Consignación. CA-CSG-01 a 11 de la spec, permisos del visitador y aislamiento entre empresas. Fecha de las
 * pruebas: 10/10/2026. Datos de demo: Minimarket Los Álamos (contrato CC-2026-001 al 20 %, del 01/08 al 31/12/2026,
 * con congeladora prestada y la entrega EC-00019 en borrador sin guía), Bodega Gourmet con visita planificada hoy y
 * Market Orgánico con escala de comisión. Feriados del 08/12 y 09/12/2026 en el calendario.
 */
class CsgTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const VISITADOR = 'mvilla@donguando.pe';    // VISITADOR_CONSIGNACION: solo sus puntos

    private const VENDEDORA = 'evargas@donguando.pe';

    private const LOS_ALAMOS = 'ee73f8ed-57a3-570b-b11d-a4d46783bd60';

    private const GOURMET = '7d9982f8-4cab-5beb-bda5-f16f59bdc074';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-10 10:00', 'America/Lima'));
    }

    /* ------------------------------------------------------------ ayudas */

    private function como(string $email, string $host = self::DG): static
    {
        return $this->desde($host, $this->ingresar($host, $email));
    }

    private function usuario(string $email = self::GERENTE): User
    {
        $tenantId = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [$email])->t;
        TenantContext::set(TenantContext::find($tenantId));
        $u = User::where('email', $email)->firstOrFail();
        TenantContext::setUser($u->id);

        return $u;
    }

    private function falla(string $regla, callable $fn): RuleError
    {
        try {
            $fn();
        } catch (RuleError $e) {
            $this->assertSame($regla, $e->rule, $e->getMessage());

            return $e;
        }
        $this->fail("Se esperaba el rechazo {$regla} y la acción pasó.");
    }

    /* ------------------------------------------------------------ criterios de aceptación */

    public function test_ca_csg_01_vendido_16_caldos_a_18_son_288_con_57_60_de_comision_y_230_40_neto(): void
    {
        $this->usuario();
        $c = Base::calcularConteo(0, 30, 12, 0, 2);
        $this->assertEquals(16, $c['sold']);
        $importe = $c['sold'] * 18;
        $this->assertEquals(288, $importe);
        $contrato = (object) ['id' => (string) Str::uuid(), 'compensation_type' => 'COMMISSION', 'commission_pct' => '20.00'];
        $com = Base::comision($contrato, $importe);
        $this->assertSame(57.6, $com['amount']);
        $this->assertSame(230.4, round($importe - $com['amount'], 2));
    }

    public function test_ca_csg_02_sin_guia_de_remision_no_se_despacha(): void
    {
        $u = $this->usuario();
        $e = DB::table('consignment_deliveries')->where('number', 'EC-00019')->first();
        $this->assertNull($e->gre_number);
        $x = $this->falla('RN-CSG-07', fn () => EntregasService::despachar($e->id, [], $u));
        $this->assertStringContainsString('no tiene serie y número de guía de remisión', $x->getMessage());
    }

    public function test_ca_csg_03_dia_limite_de_facturacion_en_dias_habiles_con_feriados(): void
    {
        $this->usuario();
        $this->assertSame('2026-11-13', Base::diaLimite('2026-11-02'));
        $this->assertSame('2026-12-16', Base::diaLimite('2026-12-01'));
        DB::table('calendar_holidays')->whereIn('holiday_date', ['2026-12-08', '2026-12-09'])->delete();
        Base::olvidarFeriados();
        $this->assertSame('2026-12-14', Base::diaLimite('2026-12-01'), 'Sin los feriados el plazo vuelve a ser de 9 días hábiles.');
    }

    public function test_ca_csg_04_un_lote_que_vence_en_5_dias_no_se_consigna(): void
    {
        $u = $this->usuario();
        $p = Base::punto(self::LOS_ALAMOS);
        $c = Base::contratoVigente($p->id);
        $vid = DB::table('consignment_contract_products')->where('contract_id', $c->id)->where('active', true)->value('variant_id');
        $lote = collect(EntregasService::lotes($p, $vid))->first();
        $this->assertNotNull($lote, 'Debe haber un lote disponible del producto.');
        $loteId = is_array($lote) ? $lote['lot_id'] : ($lote->lot_id ?? $lote->id);
        DB::table('lots')->where('id', $loteId)->update(['expiry_date' => '2026-10-15']);
        $e = $this->falla('RN-CSG-06', fn () => EntregasService::crear(['point_id' => $p->id, 'delivery_date' => '2026-10-10',
            'lines' => [['variant_id' => $vid, 'lot_id' => $loteId, 'qty' => 1]]], $u));
        $this->assertStringContainsString('le quedan 5 días de vida útil y el mínimo para consignar es 10', $e->getMessage());
    }

    /** Un producto que no se controla por lote (el catálogo de Don Guando) se consigna con su stock sin lote. */
    public function test_producto_sin_lote_se_consigna_con_el_stock_sin_lote(): void
    {
        $u = $this->usuario();
        $p = Base::punto(self::LOS_ALAMOS);
        $c = Base::contratoVigente($p->id);
        $vid = DB::table('consignment_contract_products')->where('contract_id', $c->id)->where('active', true)->value('variant_id');
        DB::table('products')->where('id', DB::table('product_variants')->where('id', $vid)->value('product_id'))->update(['requires_lot' => false]);
        $wh = EntregasService::almacenOrigen($vid, $p->supply_establishment_id);
        \App\Modulos\Alm\Services\InventarioService::mover(['type' => 'RECEIPT', 'warehouse_id' => $wh, 'variant_id' => $vid, 'lot_id' => null, 'qty' => 5,
            'unit_cost' => 10, 'source_type' => 'PRUEBA', 'reason' => 'Stock sin lote para la prueba'], $u);
        $this->assertEqualsWithDelta(5, EntregasService::libreSinLote($wh, $vid), 0.001);
        $conLote = collect(EntregasService::lotes($p, $vid))->where('eligible', true)->sum('free');
        $antes = (float) DB::table('stock_balances')->where('warehouse_id', $p->warehouse_id)->where('variant_id', $vid)->sum('qty');

        $e = EntregasService::crear(['point_id' => $p->id, 'lines' => [['variant_id' => $vid, 'qty' => $conLote + 3]], 'override_max_reason' => 'Prueba sin lote'], $u);
        $sin = collect($e->lines)->whereNull('lot_id');
        $this->assertCount(1, $sin);
        $this->assertEqualsWithDelta(3, (float) $sin->first()->qty, 0.001);
        $this->assertNull($sin->first()->lot_code);

        EntregasService::solicitarGuia($e->id, ['guide_number' => 'T001-00099901'], $u);
        EntregasService::despachar($e->id, [], $u);
        $this->assertEqualsWithDelta($antes + $conLote + 3, (float) DB::table('stock_balances')->where('warehouse_id', $p->warehouse_id)->where('variant_id', $vid)->sum('qty'), 0.001);
        $this->assertEqualsWithDelta(2, EntregasService::libreSinLote($wh, $vid), 0.001);
    }

    public function test_ca_csg_05_un_lote_que_vence_en_2_dias_se_propone_retirar_completo(): void
    {
        $this->usuario();
        $v = DB::table('consignment_visits')->where('point_id', self::GOURMET)->where('planned_date', '2026-10-10')->first();
        $p = Base::punto(self::GOURMET);
        $s = collect(Base::stock($p, '2026-10-10'))->first(fn ($x) => $x->expiry_date !== null);
        DB::table('lots')->where('id', $s->lot_id)->update(['expiry_date' => '2026-10-12']);
        $pro = collect(VisitasService::propuestas($v))->firstWhere('lot_id', $s->lot_id);
        $this->assertNotNull($pro);
        $this->assertEquals($s->qty, $pro->propose);
        $this->assertStringContainsString('Vence el 12/10/2026 (2 días)', $pro->reason);
    }

    public function test_ca_csg_06_reposicion_sugerida_de_12(): void
    {
        $r = Base::reposicion(56, 28, 7, 2, 6, 20);
        $this->assertEquals(2, $r['daily']);
        $this->assertEquals(12, $r['qty']);
        $this->assertEquals(9, Base::reposicion(56, 28, 7, 2, 6, 15)['qty'], 'Con máximo 15 manda el tope: 15 − 6.');
        $this->assertEquals(0, Base::reposicion(56, 28, 7, 2, 25, 20)['qty'], 'Con más de lo necesario no se repone.');
    }

    public function test_ca_csg_07_con_escala_el_tramo_alcanzado_vale_para_toda_la_venta(): void
    {
        $u = $this->usuario();
        $c = Base::contratoVigente(self::LOS_ALAMOS);
        PuntosService::guardarTramo($c->id, 0, 15, $u);
        PuntosService::guardarTramo($c->id, 2000, 18, $u);
        $r = Base::comision($c, 2500);
        $this->assertEquals(18, $r['pct']);
        $this->assertSame(450.0, $r['amount']);
        $this->assertSame(285.0, Base::comision($c, 1900)['amount']);
    }

    public function test_ca_csg_08_margen_neto_de_1910(): void
    {
        $this->assertSame(1910.0, Base::margenNeto(2500, 450, 4, 15, 80));
    }

    public function test_ca_csg_09_con_una_congeladora_prestada_el_punto_no_se_cierra(): void
    {
        $u = $this->usuario();
        $e = $this->falla('RN-CSG-23', fn () => PuntosService::cambiarEstado(self::LOS_ALAMOS, 'CLOSED', 'Cierre del local', $u));
        $this->assertStringContainsString('equipo(s) prestado(s) sin devolver', $e->getMessage());
        $this->assertSame('ACTIVE', Base::punto(self::LOS_ALAMOS)->status);
    }

    /** Visita en curso lista para cerrar: fotos puestas y todo contado en 0 (se vendió lo que había). */
    private function visitaListaParaCerrar(object $p, bool $mitad = false, ?string $fecha = null): string
    {
        $id = DB::table('consignment_visits')->insertGetId(['point_id' => $p->id, 'visitor_user_id' => $p->visitor_user_id, 'planned_date' => $fecha ?? \App\Modulos\Canales\Soporte::fecha(),
            'status' => 'IN_PROGRESS', 'started_at' => now()], 'id');
        DB::table('consignment_visit_photos')->insert(['visit_id' => $id, 'kind' => 'EXHIBITION', 'photo_url' => 'prueba/vitrina.jpg']);
        foreach (DB::table('consignment_equipment_loans')->where('point_id', $p->id)->where('status', 'LOANED')->pluck('id') as $e) {
            DB::table('consignment_visit_photos')->insert(['visit_id' => $id, 'kind' => 'EQUIPMENT', 'photo_url' => 'prueba/equipo.jpg', 'equipment_loan_id' => $e, 'temp_c' => -18]);
        }
        $v = VisitasService::visita($id);
        $cuentas = [];
        foreach (VisitasService::lineas($v) as $l) {
            $cuentas[$l->key] = ['counted' => $mitad ? floor($l->theo / 2) : 0];
        }
        DB::table('consignment_visits')->where('id', $id)->update(['draft' => json_encode(['counts' => $cuentas])]);

        return $id;
    }

    public function test_cerrar_visita_liquida_en_borrador_solo_cuando_toca_segun_el_contrato(): void
    {
        $u = $this->usuario();
        $p = Base::punto(self::LOS_ALAMOS);
        $hoy = \App\Modulos\Canales\Soporte::fecha();
        $c = Base::contratoDeFecha($p->id, $hoy);
        $antes = DB::table('consignment_settlements')->where('point_id', $p->id)->count();

        // No toca todavía (se liquida cada 365 días): cierra y la venta queda por liquidar.
        DB::table('consignment_contracts')->where('id', $c->id)->update(['settlement_frequency_days' => 365]);
        DB::table('consignment_settlements')->where('point_id', $p->id)->where('status', '<>', 'VOIDED')->update(['period_to' => $hoy]);
        $this->assertFalse(\App\Modulos\Csg\Services\LiquidacionesService::toca($p->id, $hoy)['due']);
        $v1 = VisitasService::cerrar($this->visitaListaParaCerrar($p, true), [], $u);
        $this->assertSame('DONE', $v1->status);
        $this->assertNull($v1->settlement);
        $this->assertSame($antes, DB::table('consignment_settlements')->where('point_id', $p->id)->count());
        $pendiente = \App\Modulos\Csg\Services\LiquidacionesService::porLiquidar($p->id);

        // Ya toca (cada día y la última liquidación fue ayer): cierra y arma la liquidación en borrador con lo pendiente.
        DB::table('consignment_contracts')->where('id', $c->id)->update(['settlement_frequency_days' => 1]);
        DB::table('consignment_settlements')->where('point_id', $p->id)->where('status', '<>', 'VOIDED')->update(['period_to' => \App\Modulos\Canales\Soporte::masDias($hoy, -1)]);
        $this->assertNotEmpty($pendiente, 'La primera visita debe dejar venta por liquidar.');
        $manana = \App\Modulos\Canales\Soporte::masDias($hoy, 1);
        $this->assertTrue(\App\Modulos\Csg\Services\LiquidacionesService::toca($p->id, $manana)['due']);
        $v2 = VisitasService::cerrar($this->visitaListaParaCerrar($p, false, $manana), [], $u);
        $this->assertNotNull($v2->settlement, 'Al cerrar cuando toca se arma la liquidación.');
        $this->assertSame('DRAFT', $v2->settlement->status);
        $lq = DB::table('consignment_settlement_lines')->where('settlement_id', $v2->settlement->id)->pluck('visit_count_id')->all();
        foreach ($pendiente as $x) {
            $this->assertContains($x->id, $lq, 'La venta pendiente de la visita anterior entra en la liquidación.');
        }
        $this->assertSame([], \App\Modulos\Csg\Services\LiquidacionesService::porLiquidar($p->id));
        $this->assertEquals(0, (float) VisitasService::app($v2->id, $u)->unsettled_amount);
    }

    public function test_ca_csg_10_un_sobrante_nunca_da_venta_negativa(): void
    {
        $c = Base::calcularConteo(35, 0, 40);
        $this->assertEquals(0, $c['sold']);
        $this->assertEquals(5, $c['surplus']);
        $this->falla('RN-CSG-12', fn () => Base::calcularConteo(35, 0, -1));
    }

    public function test_ca_csg_11_dos_contratos_activos_no_se_traslapan(): void
    {
        $u = $this->usuario();
        $nuevo = PuntosService::guardarContrato(['point_id' => self::LOS_ALAMOS, 'valid_from' => '2026-12-01', 'valid_to' => null, 'compensation_type' => 'COMMISSION',
            'commission_pct' => 18, 'settlement_frequency_days' => 14, 'withdraw_days_before_expiry' => 3, 'signed_file_url' => 'csg/actas/CC-prueba.pdf'], null, $u);
        $vigente = Base::contratoVigente(self::LOS_ALAMOS);
        $prod = (array) DB::table('consignment_contract_products')->where('contract_id', $vigente->id)->first();
        unset($prod['id'], $prod['created_at'], $prod['updated_at']);
        DB::table('consignment_contract_products')->insert(['contract_id' => $nuevo->id] + $prod);
        $e = $this->falla('RN-CSG-03', fn () => PuntosService::aprobarContrato($nuevo->id, $u));
        $this->assertStringContainsString('CC-2026-001', $e->getMessage());
    }

    /* ------------------------------------------------------------ permisos y aislamiento */

    public function test_el_visitador_ve_solo_sus_puntos_y_la_vendedora_no_entra(): void
    {
        $this->usuario();
        $mios = DB::table('consignment_points')->where('visitor_user_id', User::where('email', self::VISITADOR)->value('id'))->pluck('id')->all();
        $ajeno = DB::table('consignment_points')->whereNotIn('id', $mios ?: ['00000000-0000-0000-0000-000000000000'])->value('id');
        $api = $this->como(self::VISITADOR);
        $ids = collect($api->getJson('/api/v1/csg/puntos')->assertOk()->json('data'))->pluck('id')->all();
        $this->assertEqualsCanonicalizing($mios, $ids);
        if ($ajeno) {
            $api->getJson("/api/v1/csg/puntos/{$ajeno}")->assertNotFound();
        }
        $this->como(self::VENDEDORA)->getJson('/api/v1/csg/puntos')->assertStatus(403);
    }

    public function test_cada_empresa_ve_solo_sus_puntos(): void
    {
        $cs = $this->como('hsalas@carnesselectas.pe', self::CS);
        $this->assertSame([], $cs->getJson('/api/v1/csg/puntos')->assertOk()->json('data'));
        $cs->getJson('/api/v1/csg/puntos/'.self::LOS_ALAMOS)->assertNotFound();
        $this->usuario('hsalas@carnesselectas.pe');
        foreach (['consignment_points', 'consignment_contracts', 'consignment_deliveries', 'consignment_visits', 'consignment_settlements', 'consignment_equipment_loans'] as $t) {
            $this->assertSame(0, DB::table($t)->count(), $t);
        }
    }

    public function test_las_pantallas_responden_con_datos_de_demo(): void
    {
        $api = $this->como(self::GERENTE);
        $pt = self::LOS_ALAMOS;
        foreach (['/csg/opciones', '/csg/puntos', "/csg/puntos/{$pt}", '/csg/contratos', '/csg/entregas', '/csg/visitas', '/csg/visitas/hoy', '/csg/liquidaciones',
            '/csg/rentabilidad', '/csg/stock', '/csg/equipos', '/csg/incentivos'] as $u) {
            $api->getJson('/api/v1'.$u)->assertOk();
        }
        $this->como(self::VISITADOR)->getJson('/api/v1/csg/visitas/hoy')->assertOk();
        // La visita de la app trae «Por liquidar»: la venta cerrada que aún no entra en una liquidación.
        $vid = DB::table('consignment_visits')->where('point_id', $pt)->orderByDesc('planned_date')->value('id');
        $api->getJson("/api/v1/csg/visitas/{$vid}")->assertOk()->assertJsonStructure(['unsettled_amount', 'lines']);
    }
}
