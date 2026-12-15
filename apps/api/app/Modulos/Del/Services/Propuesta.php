<?php

namespace App\Modulos\Del\Services;

use App\Models\User;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * DEL-01 · Propuesta de división en rutas. Con los pedidos del día que aún no tienen ruta, propone en cuántas rutas
 * dividir y qué pedidos van en cada una, respetando la franja comprometida con el cliente, las zonas (los pedidos de
 * una zona van juntos mientras quepan) y la capacidad de los vehículos libres del local.
 *
 * Es solo una propuesta: no guarda nada. Si el encargado la acepta, la pantalla crea cada ruta con POST /del/rutas
 * (las mismas reglas de siempre) y después puede mover, quitar o agregar pedidos con las herramientas de DEL-01.
 */
final class Propuesta
{
    /** Paradas como máximo por ruta, aunque el vehículo cargue más: una jornada razonable de reparto. */
    public const MAX_PARADAS = 25;

    /** Se llena hasta el 90 % de la capacidad, para dejar margen al peso real (el pedido se pesa al preparar). */
    private const MARGEN = 0.9;

    public static function calcular(string $fecha, string $local, User $u): array
    {
        if (! Base::veLocal($u, $local)) {
            RuleError::fail('RN-DEL-02', 'Ese local no está en tu alcance.');
        }
        $plan = Consultas::planificador($fecha, $local, $u);
        $libres = collect($plan['pedidos'])
            ->filter(fn ($p) => $p['ruta'] === null && in_array($p['status'], Rutas::PEDIDO_PROGRAMABLE, true))
            ->values();
        $base = Rutas::puntoLocal($local);

        // Vehículos activos del local; por franja se descartan los que ya salen en una ruta de esa misma franja.
        $vehiculos = DB::table('vehicles')->where('establishment_id', $local)->where('status', 'ACTIVE')
            ->where('capacity_kg', '>', 0)->orderByDesc('capacity_kg')->orderBy('plate')
            ->get(['id', 'plate', 'vehicle_type', 'capacity_kg']);
        $ocupados = DB::table('delivery_routes')->where('route_date', $fecha)->where('establishment_id', $local)
            ->where('status', '<>', 'CANCELLED')->whereNotNull('vehicle_id')->get(['vehicle_id', 'slot_from', 'slot_to']);
        // Franja de la ruta: la del local (sin zona) con el mismo horario que la del pedido, si existe.
        $franjasLocal = DB::table('order_time_slots')->where('establishment_id', $local)->whereNull('zone_id')
            ->where('status', 'ACTIVE')->get(['id', 'name', 'slot_from', 'slot_to']);

        $grupos = [];
        foreach ($libres->groupBy(fn ($p) => $p['franja'] ?? '') as $franja => $pedidos) {
            [$desde, $hasta] = $franja !== '' ? explode('–', $franja) : [null, null];
            $libresFranja = $vehiculos->reject(fn ($v) => $ocupados->contains(fn ($o) => $o->vehicle_id === $v->id
                && substr((string) $o->slot_from, 0, 5) === (string) $desde && substr((string) $o->slot_to, 0, 5) === (string) $hasta))->values();
            $slot = $desde ? $franjasLocal->first(fn ($f) => substr($f->slot_from, 0, 5) === $desde && substr($f->slot_to, 0, 5) === $hasta) : null;
            $rutas = self::dividir($pedidos->all(), $base, $libresFranja->all());
            $grupos[] = [
                'franja' => $franja !== '' ? $franja : null, 'slot_id' => $slot?->id, 'franja_nombre' => $slot?->name,
                'pedidos' => count($pedidos), 'kg' => round((float) $pedidos->sum('kg'), 3), 'rutas' => $rutas,
            ];
        }
        usort($grupos, fn ($a, $b) => strcmp((string) $a['franja'], (string) $b['franja']));

        return [
            'fecha' => $fecha, 'local' => $base, 'grupos' => $grupos,
            'total_pedidos' => $libres->count(), 'total_rutas' => array_sum(array_map(fn ($g) => count($g['rutas']), $grupos)),
            'vehiculos' => $vehiculos->count(), 'max_paradas' => self::MAX_PARADAS,
        ];
    }

    /**
     * Divide los pedidos de una franja. Barrido por ángulo alrededor del local con las zonas juntas: así cada ruta
     * cubre un sector del mapa. Se corta al llegar a la capacidad del vehículo (con margen), al máximo de paradas o,
     * para que las rutas queden parejas, al pasar el promedio en un cambio de zona.
     *
     * @param  list<array>  $pedidos
     * @param  list<object>  $vehiculos  libres en la franja, de mayor a menor capacidad
     * @return list<array>
     */
    public static function dividir(array $pedidos, array $base, array $vehiculos): array
    {
        if (! $pedidos) {
            return [];
        }
        $cap = $vehiculos ? (float) $vehiculos[0]->capacity_kg * self::MARGEN : null;
        $total = array_sum(array_column($pedidos, 'kg'));
        $n = count($pedidos);
        $k = max(1, (int) ceil($n / self::MAX_PARADAS), $cap ? (int) ceil($total / $cap) : 1);
        $objetivo = $total / $k;
        $objetivoParadas = $n / $k;

        // Ángulo de cada pedido y de cada zona (el promedio de los suyos); sin zona, cada pedido es su propio grupo.
        $ang = fn (array $p) => atan2((float) $p['lat'] - $base[0], (float) $p['lng'] - $base[1]);
        $zonaDe = fn (array $p) => $p['zone_id'] ?? $p['zona'] ?? 'pedido:'.$p['id'];
        $porZona = [];
        foreach ($pedidos as $p) {
            $porZona[$zonaDe($p)][] = $p;
        }
        $angZona = [];
        foreach ($porZona as $z => $ps) {
            $x = array_sum(array_map(fn ($p) => cos($ang($p)), $ps));
            $y = array_sum(array_map(fn ($p) => sin($ang($p)), $ps));
            $angZona[$z] = atan2($y, $x);
        }
        // El barrido empieza en el hueco más grande entre zonas, para no partir un sector por la mitad.
        asort($angZona);
        $claves = array_keys($angZona);
        $valores = array_values($angZona);
        $inicio = 0;
        $hueco = -1.0;
        foreach ($valores as $i => $a) {
            $sig = $valores[($i + 1) % count($valores)] + ($i + 1 === count($valores) ? 2 * M_PI : 0);
            if ($sig - $a > $hueco) {
                $hueco = $sig - $a;
                $inicio = ($i + 1) % count($valores);
            }
        }
        $orden = array_merge(array_slice($claves, $inicio), array_slice($claves, 0, $inicio));
        $secuencia = [];
        foreach ($orden as $z) {
            $ps = $porZona[$z];
            usort($ps, fn ($a, $b) => self::giro($ang($a), $angZona[$z]) <=> self::giro($ang($b), $angZona[$z]));
            foreach ($ps as $p) {
                $secuencia[] = $p;
            }
        }

        $grupos = [];
        $actual = [];
        $kg = 0.0;
        foreach ($secuencia as $i => $p) {
            $cambiaZona = $actual && $zonaDe(end($actual)) !== $zonaDe($p);
            $quedanCortes = count($grupos) < $k - 1;
            $lleno = $actual && (
                ($cap !== null && $kg + (float) $p['kg'] > $cap)
                || count($actual) >= self::MAX_PARADAS
                || ($quedanCortes && $cambiaZona && ($kg >= $objetivo || count($actual) >= $objetivoParadas))
                || ($quedanCortes && ($kg >= $objetivo * 1.25 || count($actual) >= $objetivoParadas * 1.25))
            );
            if ($lleno) {
                $grupos[] = $actual;
                $actual = [];
                $kg = 0.0;
            }
            $actual[] = $p;
            $kg += (float) $p['kg'];
        }
        if ($actual) {
            $grupos[] = $actual;
        }

        // Cada ruta con su orden sugerido (vecino más cercano + 2-opt), sus km y el vehículo libre más chico que la carga.
        $usados = [];
        $rutas = array_map(function (array $g) use ($base) {
            $kg = round(array_sum(array_column($g, 'kg')), 3);
            [$ordenada, $km] = self::recorrido($g, $base);
            $zonas = array_values(array_unique(array_filter(array_column($g, 'zona'))));

            return ['kg' => $kg, 'paradas' => count($g), 'km' => round($km, 1), 'zonas' => $zonas, 'vehiculo' => null, 'aviso' => null,
                'pedidos' => array_map(fn ($p) => ['id' => $p['id'], 'number' => $p['number'], 'cliente' => $p['cliente'], 'kg' => $p['kg'],
                    'zona' => $p['zona'], 'distrito' => $p['distrito'], 'lat' => $p['lat'], 'lng' => $p['lng'], 'con_pin' => $p['con_pin']], $ordenada)];
        }, $grupos);
        $porPeso = array_keys($rutas);
        usort($porPeso, fn ($a, $b) => $rutas[$b]['kg'] <=> $rutas[$a]['kg']);
        foreach ($porPeso as $i) {
            $libre = array_values(array_filter($vehiculos, fn ($v) => ! in_array($v->id, $usados, true) && (float) $v->capacity_kg >= $rutas[$i]['kg']));
            if ($libre) {
                $v = end($libre);
                $usados[] = $v->id;
                $rutas[$i]['vehiculo'] = ['id' => $v->id, 'plate' => $v->plate, 'tipo' => Base::VEHICULOS[$v->vehicle_type] ?? $v->vehicle_type, 'capacity_kg' => (float) $v->capacity_kg];
            } else {
                $rutas[$i]['aviso'] = $vehiculos
                    ? 'No queda un vehículo libre del local que cargue '.number_format($rutas[$i]['kg'], 1, ',', '.').' kg en esta franja: asígnalo a mano o usa una empresa de delivery.'
                    : 'El local no tiene vehículos activos: asígnalo a mano o usa una empresa de delivery.';
            }
        }

        return $rutas;
    }

    /** Diferencia de ángulo en (-π, π], para ordenar dentro de una zona sin saltar en el corte de ±π. */
    private static function giro(float $a, float $centro): float
    {
        $d = $a - $centro;

        return $d - 2 * M_PI * floor(($d + M_PI) / (2 * M_PI));
    }

    /** Orden sugerido (como Rutas::ordenar) y km estimados, ida y vuelta al local con 1,35 por calles. */
    private static function recorrido(array $pedidos, array $base): array
    {
        $pt = fn ($p) => [(float) $p['lat'], (float) $p['lng']];
        $km = fn ($a, $b) => Base::km($a[0], $a[1], $b[0], $b[1]) ?? 0.0;
        $resto = $pedidos;
        $actual = $base;
        $nn = [];
        while ($resto) {
            usort($resto, fn ($a, $b) => $km($actual, $pt($a)) <=> $km($actual, $pt($b)));
            $p = array_shift($resto);
            $nn[] = $p;
            $actual = $pt($p);
        }
        $orden = array_map(fn ($i) => $nn[$i], Rutas::dosOpt(array_map($pt, $nn), $base, $base));
        $total = 0.0;
        $prev = $base;
        foreach ($orden as $p) {
            $total += $km($prev, $pt($p));
            $prev = $pt($p);
        }

        return [$orden, ($total + $km($prev, $base)) * 1.35];
    }
}
