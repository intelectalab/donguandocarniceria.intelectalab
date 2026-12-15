<?php

namespace Tests\Unit;

use App\Modulos\Del\Services\Propuesta;
use PHPUnit\Framework\TestCase;

/** DEL-01 · Propuesta de división en rutas: capacidad, zonas, máximo de paradas y vehículo sugerido. */
class DelPropuestaTest extends TestCase
{
    private const LOCAL = [-12.12, -77.03];

    private int $n = 0;

    private function pedido(float $lat, float $lng, float $kg, ?string $zona = null): array
    {
        $i = ++$this->n;

        return ['id' => "p{$i}", 'number' => "P-{$i}", 'cliente' => "Cliente {$i}", 'kg' => $kg, 'zone_id' => $zona, 'zona' => $zona,
            'distrito' => null, 'lat' => $lat, 'lng' => $lng, 'con_pin' => true];
    }

    private function vehiculo(string $placa, float $cap, string $tipo = 'MOTO'): object
    {
        return (object) ['id' => "v-{$placa}", 'plate' => $placa, 'vehicle_type' => $tipo, 'capacity_kg' => $cap];
    }

    /** Cada pedido aparece en una sola ruta propuesta. */
    private function assertTodosUnaVez(array $pedidos, array $rutas): void
    {
        $ids = array_merge(...array_map(fn ($r) => array_column($r['pedidos'], 'id'), $rutas));
        sort($ids);
        $esperado = array_column($pedidos, 'id');
        sort($esperado);
        $this->assertSame($esperado, $ids);
    }

    public function test_divide_por_capacidad_con_margen_y_sugiere_el_vehiculo_mas_chico_que_carga(): void
    {
        // 6 pedidos de 30 kg y dos vehículos libres de 100 kg: con el margen del 90 % caben 3 por ruta.
        $pedidos = [];
        for ($i = 0; $i < 6; $i++) {
            $pedidos[] = $this->pedido(-12.10 - $i * 0.004, -77.00, 30);
        }
        $rutas = Propuesta::dividir($pedidos, self::LOCAL, [$this->vehiculo('VAN-1', 100, 'VAN'), $this->vehiculo('MOTO-1', 100)]);
        $this->assertCount(2, $rutas);
        $this->assertTodosUnaVez($pedidos, $rutas);
        foreach ($rutas as $r) {
            $this->assertLessThanOrEqual(90, $r['kg']);
            $this->assertNotNull($r['vehiculo']);
            $this->assertNull($r['aviso']);
            $this->assertGreaterThan(0, $r['km']);
        }
        $this->assertNotSame($rutas[0]['vehiculo']['id'], $rutas[1]['vehiculo']['id'], 'Un vehículo no se sugiere para dos rutas');
    }

    public function test_las_zonas_van_juntas_y_respeta_el_maximo_de_paradas(): void
    {
        // 30 pedidos livianos en dos zonas opuestas (norte y sur del local): sin límite de peso, el máximo de
        // paradas obliga a dos rutas, y cada una queda con una sola zona.
        $pedidos = [];
        for ($i = 0; $i < 15; $i++) {
            $pedidos[] = $this->pedido(-12.08 - $i * 0.0005, -77.03 + $i * 0.0004, 1, 'Norte');
            $pedidos[] = $this->pedido(-12.16 + $i * 0.0005, -77.03 - $i * 0.0004, 1, 'Sur');
        }
        $rutas = Propuesta::dividir($pedidos, self::LOCAL, []);
        $this->assertCount(2, $rutas);
        $this->assertTodosUnaVez($pedidos, $rutas);
        foreach ($rutas as $r) {
            $this->assertCount(1, $r['zonas']);
            $this->assertLessThanOrEqual(Propuesta::MAX_PARADAS, $r['paradas']);
            $this->assertNull($r['vehiculo']);
            $this->assertStringContainsString('no tiene vehículos activos', $r['aviso']);
        }
    }

    public function test_sin_vehiculo_que_cargue_lo_avisa_y_sin_pedidos_no_propone(): void
    {
        $pedidos = [$this->pedido(-12.11, -77.02, 80), $this->pedido(-12.11, -77.021, 80)];
        // La furgoneta carga 200 (margen 180): una sola ruta de 160 kg; la moto de 50 no alcanza para nada.
        $rutas = Propuesta::dividir($pedidos, self::LOCAL, [$this->vehiculo('VAN-2', 200, 'VAN'), $this->vehiculo('MOTO-2', 50)]);
        $this->assertCount(1, $rutas);
        $this->assertSame('VAN-2', $rutas[0]['vehiculo']['plate']);
        $this->assertSame('Furgoneta', $rutas[0]['vehiculo']['tipo']);

        // Un pedido más pesado que cualquier vehículo libre: queda en su ruta con el aviso.
        $rutas = Propuesta::dividir([$this->pedido(-12.11, -77.02, 120)], self::LOCAL, [$this->vehiculo('MOTO-3', 50)]);
        $this->assertCount(1, $rutas);
        $this->assertNull($rutas[0]['vehiculo']);
        $this->assertStringContainsString('No queda un vehículo libre', $rutas[0]['aviso']);

        $this->assertSame([], Propuesta::dividir([], self::LOCAL, []));
    }
}
