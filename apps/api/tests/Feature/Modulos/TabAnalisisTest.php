<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Tab\Services\Analisis;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** TAB-11 Análisis de ventas: cuadra con los comprobantes, compara períodos, suma por dimensión, ABC, alcance y exportación. */
class TabAnalisisTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const VENDEDORA = 'ana.torres@donguando.pe';

    private const CONTADORA = 'mcardenas@donguando.pe';

    private array $tokens = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-10 18:00', 'America/Lima'));
    }

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function enEmpresa(callable $f): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    private function analisis(string $q = '', string $email = self::GERENTE): array
    {
        return $this->como($email)->getJson('/api/v1/tab/analisis?'.$q)->assertOk()->json();
    }

    public function test_cuadra_con_los_comprobantes_y_la_suma_por_dimension_es_el_total(): void
    {
        $r = $this->analisis('rango=D30&comparar=PREV');
        $this->assertSame(['2026-09-11', '2026-10-10'], [$r['desde'], $r['hasta']]);
        $this->assertSame(['desde' => '2026-08-12', 'hasta' => '2026-09-10'], $r['comparacion']);
        $this->assertGreaterThan(0, $r['A']['net']);
        $this->assertGreaterThan(0, $r['A']['docs']);

        // Total = subtotales de boletas y facturas menos notas de crédito (sin anuladas ni rechazadas).
        $esperado = $this->enEmpresa(fn () => (float) DB::table('sales_document_lines as l')->join('sales_documents as d', 'd.id', '=', 'l.sales_document_id')
            ->where('d.status', '<>', 'VOIDED')->whereRaw("coalesce(d.sunat_status, '') <> 'REJECTED'")->whereIn('d.doc_type', ['INVOICE', 'RECEIPT', 'CREDIT_NOTE'])
            ->whereBetween('d.issue_date', ['2026-09-11', '2026-10-10'])
            ->selectRaw("sum(CASE WHEN d.doc_type = 'CREDIT_NOTE' THEN -1 ELSE 1 END * coalesce(l.subtotal, l.total / 1.18)) s")->value('s'));
        $this->assertEqualsWithDelta($esperado, $r['A']['net'], 0.05);
        $this->assertEqualsWithDelta($r['A']['net'] - $r['A']['cost'], $r['A']['margin'], 0.02);

        foreach (array_keys(Analisis::DIMENSIONES) as $dim) {
            $x = $this->analisis("rango=D30&comparar=NONE&dim={$dim}");
            $this->assertEqualsWithDelta($r['A']['net'], array_sum(array_map(fn ($f) => $f['a']['net'], $x['filas'])), 0.05 + 0.01 * count($x['filas']), $dim);
            $this->assertNull($x['B']);
            $this->assertStringNotContainsString('-0000-', implode(' ', array_column($x['filas'], 'name')), "{$dim}: sin ids en pantalla");
        }
        $this->assertSame('Lunes', collect($this->analisis('rango=D30&dim=DOW')['filas'])->firstWhere('key', '1')['name']);

        // Tendencia diaria alineada, y semanal con más de 62 días.
        $this->assertCount(30, $r['tendencia']['a']);
        $this->assertCount(30, $r['tendencia']['b']);
        $this->assertEqualsWithDelta($r['A']['net'], array_sum($r['tendencia']['a']), 0.5);
        $this->assertTrue($this->analisis('rango=D90')['tendencia']['semanal']);
        $this->assertStringNotContainsString('RN-TAB', json_encode($r));
    }

    public function test_comparaciones_cambios_y_abc(): void
    {
        $this->assertSame(['2026-09-01', '2026-09-10'], Analisis::rangoComparacion('2026-10-01', '2026-10-10', 'PREV'), 'Mes en curso: el anterior hasta el mismo día');
        $this->assertSame(['2025-10-01', '2025-10-10'], Analisis::rangoComparacion('2026-10-01', '2026-10-10', 'YEAR'));
        $this->assertSame(['2026-09-28', '2026-10-04'], Analisis::rangoComparacion('2026-10-05', '2026-10-11', 'PREV'), 'Siete días: los siete anteriores');

        $r = $this->analisis('rango=MONTH&comparar=PREV&dim=PRODUCT');
        $this->assertSame(['2026-10-01', '2026-10-10'], [$r['desde'], $r['hasta']]);
        $this->assertNotEmpty($r['cambios']['sube'] ?? []);
        foreach ($r['cambios']['sube'] as $x) {
            $this->assertGreaterThan(0, $x['d']);
        }
        // ABC: ordenado de mayor a menor, empieza en A y el acumulado llega a 100 %.
        $abc = $r['abc'];
        $this->assertSame('A', $abc[0]['cls']);
        $this->assertEqualsWithDelta(100, end($abc)['cum'], 0.2);
        $this->assertSame(array_column($abc, 'net'), collect($abc)->pluck('net')->sortDesc()->values()->all());
        $this->assertContains('C', array_column($abc, 'cls'));

        // Sin historia del año pasado: B sin comprobantes.
        $y = $this->analisis('rango=MONTH&comparar=YEAR');
        $this->assertSame(0, $y['B']['docs']);
        $this->assertSame([], $y['cambios']);

        // Fechas propias y validación.
        $c = $this->analisis('rango=CUSTOM&desde=2026-09-01&hasta=2026-09-30&comparar=NONE');
        $this->assertSame(['2026-09-01', '2026-09-30'], [$c['desde'], $c['hasta']]);
        $this->como(self::GERENTE)->getJson('/api/v1/tab/analisis?rango=CUSTOM&desde=2026-09-30&hasta=2026-09-01')->assertStatus(422);
    }

    public function test_canal_marca_vendedora_y_otra_empresa(): void
    {
        $todo = $this->analisis('rango=D30&dim=CHANNEL&comparar=NONE');
        $canal = $todo['filas'][0]['key'];
        $solo = $this->analisis("rango=D30&comparar=NONE&canal={$canal}");
        $this->assertEqualsWithDelta($todo['filas'][0]['a']['net'], $solo['A']['net'], 0.05);

        $marca = $todo['opciones']['marcas'][0]['value'];
        $m = $this->analisis("rango=D30&comparar=NONE&dim=BRAND&marca={$marca}");
        $this->assertSame([$marca], array_column($m['filas'], 'key'));

        // La vendedora ve solo sus ventas y no la apertura por vendedora.
        $v = $this->analisis('rango=D30&comparar=NONE&dim=SELLER', self::VENDEDORA);
        $this->assertTrue($v['alcance']['solo_mias']);
        $this->assertNotContains('SELLER', array_column($v['opciones']['dimensiones'], 'value'));
        $this->assertLessThan($todo['A']['net'], $v['A']['net']);

        // La contadora también lo ve; otra empresa no ve las ventas de Don Guando.
        $this->como(self::CONTADORA)->getJson('/api/v1/tab/analisis')->assertOk();
        $cs = $this->desde(self::CS, $this->ingresar(self::CS, 'hsalas@carnesselectas.pe'));
        $o = $cs->getJson('/api/v1/tab/analisis?rango=D30&comparar=NONE&dim=BRAND')->assertOk()->json();
        $this->assertNotContains($marca, array_column($o['filas'], 'key'));
    }

    public function test_exporta_en_excel_gerencial(): void
    {
        $r = $this->como(self::GERENTE)->get('/api/v1/tab/analisis/exportar?rango=D30&dim=CAT');
        $r->assertOk();
        $this->assertStringContainsString('spreadsheetml', $r->headers->get('content-type'));
        $this->assertStringContainsString('analisis-ventas-cat-2026-09-11-a-2026-10-10', $r->headers->get('content-disposition'));
    }
}
