<?php

namespace Tests\Unit;

use App\Modulos\Del\Services\Base;
use App\Modulos\Del\Services\Rutas;
use PHPUnit\Framework\TestCase;

/** DEL · Orden de las paradas con 2-opt (RN-DEL-02): mejora el vecino más cercano sin costo por uso. */
class DelDosOptTest extends TestCase
{
    /** Largo del recorrido inicio → paradas en ese orden → fin. */
    private function largo(array $puntos, array $orden, array $inicio, array $fin): float
    {
        $km = 0.0;
        $prev = $inicio;
        foreach ($orden as $i) {
            $km += Base::km($prev[0], $prev[1], $puntos[$i][0], $puntos[$i][1]);
            $prev = $puntos[$i];
        }

        return $km + Base::km($prev[0], $prev[1], $fin[0], $fin[1]);
    }

    public function test_deshace_un_cruce_y_acorta_el_recorrido(): void
    {
        // Cuatro esquinas de un cuadrado dadas en orden cruzado (1-3-2-4): el recorrido correcto rodea el cuadrado.
        $local = [-12.100, -77.030];
        $puntos = [[-12.090, -77.030], [-12.090, -77.020], [-12.100, -77.020], [-12.095, -77.025]];
        $cruzado = [0, 2, 1, 3];
        $p = array_map(fn ($i) => $puntos[$i], $cruzado);
        $orden = Rutas::dosOpt($p, $local, $local);

        $ordenado = $orden;
        sort($ordenado);
        $this->assertSame([0, 1, 2, 3], $ordenado, 'Cada parada aparece una sola vez');
        $this->assertLessThan($this->largo($p, [0, 1, 2, 3], $local, $local), $this->largo($p, $orden, $local, $local));
    }

    public function test_nunca_empeora_el_orden_que_recibe(): void
    {
        mt_srand(7);
        $local = [-12.12, -77.03];
        for ($caso = 0; $caso < 25; $caso++) {
            $n = mt_rand(3, 18);
            $puntos = [];
            for ($i = 0; $i < $n; $i++) {
                $puntos[] = [-12.12 + mt_rand(-400, 400) / 10000, -77.03 + mt_rand(-400, 400) / 10000];
            }
            $orden = Rutas::dosOpt($puntos, $local, $local);
            $ordenado = $orden;
            sort($ordenado);
            $this->assertSame(range(0, $n - 1), $ordenado);
            $this->assertLessThanOrEqual($this->largo($puntos, range(0, $n - 1), $local, $local) + 1e-9, $this->largo($puntos, $orden, $local, $local));
        }
    }

    public function test_pocas_paradas_o_sin_coordenadas_quedan_igual(): void
    {
        $local = [-12.1, -77.0];
        $this->assertSame([], Rutas::dosOpt([], $local, $local));
        $this->assertSame([0, 1], Rutas::dosOpt([[-12.0, -77.0], [-12.2, -77.1]], $local, $local));
        $this->assertSame([0, 1, 2], Rutas::dosOpt([[null, null], [null, null], [null, null]], $local, $local));
    }
}
