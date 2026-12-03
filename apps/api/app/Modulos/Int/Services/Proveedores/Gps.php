<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Modulos\Del\Services\Base as Reparto;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Adaptador del rastreador GPS de la flota (GpsTrackerAdapter).
 *
 * La plataforma del GPS manda las posiciones como aviso firmado a la URL del endpoint de Integraciones › Webhooks
 * (HMAC-SHA256 del cuerpo con el secreto del endpoint, en la cabecera x-signature). Cada posición se guarda como evento
 * POSITION de la ruta en curso del vehículo (por su placa), y así la ven el mapa del reparto y el enlace de seguimiento.
 *
 * Formas aceptadas:
 *  - Propia: {"positions": [{"plate": "BXR-871", "lat": -12.05, "lng": -77.04, "at": "2026-12-02T10:15:00-05:00",
 *    "speed_kmh": 32, "device_id": "IMEI..."}]} (o una sola posición sin la lista).
 *  - Traccar (reenvío de posiciones): {"position": {"latitude": .., "longitude": .., "fixTime": ..}, "device": {"name": "BXR-871",
 *    "uniqueId": ".."}}; la placa es el nombre del dispositivo.
 * Una posición sin ruta en curso para ese vehículo se cuenta y no se guarda.
 */
final class Gps
{
    private const MAX_POSICIONES = 500;

    public function probar(object $c): array
    {
        // El GPS empuja sus posiciones: lo que se prueba es que el endpoint esté listo para recibirlas firmadas.
        if ($c->environment === 'SANDBOX' || $c->adapter === 'FAKE') {
            return $c->simulate_down ? ['ok' => false, 'error' => 'La plataforma del GPS no respondió'] : ['ok' => true];
        }

        return Avisos::endpointListo($c, 'el GPS');
    }

    /** Procesador del aviso firmado (Webhooks::$procesadores['GPS_TRACKER']). */
    public static function webhook(array $cuerpo, object $c, object $evento): string
    {
        $posiciones = self::posiciones($cuerpo);
        $guardadas = 0;
        $sinRuta = [];
        $rutas = [];
        foreach ($posiciones as $p) {
            $clave = 'gps-'.substr(hash('sha256', $p['placa'].'|'.$p['at']->toIso8601String()), 0, 40);
            if (Reparto::repetido($clave)) {
                continue;
            }
            $ruta = $rutas[$p['placa']] ??= self::rutaEnCurso($p['placa']);
            if (! $ruta) {
                $sinRuta[$p['placa']] = true;

                continue;
            }
            Reparto::evento(['route_id' => $ruta, 'event_type' => 'POSITION', 'lat' => $p['lat'], 'lng' => $p['lng'], 'occurred_at' => $p['at'],
                'client_event_id' => $clave, 'device_id' => $p['equipo'], 'notes' => $p['velocidad'] !== null ? "GPS · {$p['velocidad']} km/h" : 'GPS']);
            $guardadas++;
        }
        $texto = "{$guardadas} posición".($guardadas === 1 ? '' : 'es').' guardada'.($guardadas === 1 ? '' : 's');

        return $sinRuta ? $texto.' · sin ruta en curso: '.implode(', ', array_slice(array_keys($sinRuta), 0, 5)) : $texto;
    }

    /** Las posiciones del aviso, validadas: placa, coordenadas dentro del rango y hora de las últimas 24 horas. */
    private static function posiciones(array $b): array
    {
        if (isset($b['position']) && is_array($b['position'])) {   // Traccar
            $lista = [['plate' => $b['device']['name'] ?? null, 'lat' => $b['position']['latitude'] ?? null, 'lng' => $b['position']['longitude'] ?? null,
                'at' => $b['position']['fixTime'] ?? null, 'speed_kmh' => isset($b['position']['speed']) && is_numeric($b['position']['speed']) ? (float) $b['position']['speed'] * 1.852 : null,
                'device_id' => $b['device']['uniqueId'] ?? null]];
        } else {
            $lista = isset($b['positions']) ? $b['positions'] : [$b];
        }
        if (! is_array($lista) || ! array_is_list($lista) || count($lista) > self::MAX_POSICIONES) {
            throw new \InvalidArgumentException('Las posiciones deben ser una lista de hasta '.self::MAX_POSICIONES.'.');
        }
        $salida = [];
        foreach ($lista as $x) {
            $placa = is_array($x) && is_scalar($x['plate'] ?? null) ? self::placa((string) $x['plate']) : '';
            $lat = $x['lat'] ?? null;
            $lng = $x['lng'] ?? null;
            if ($placa === '' || ! is_numeric($lat) || ! is_numeric($lng) || abs((float) $lat) > 90 || abs((float) $lng) > 180 || ((float) $lat == 0.0 && (float) $lng == 0.0)) {
                throw new \InvalidArgumentException('Una posición llegó sin placa o con coordenadas no válidas.');
            }
            try {
                $at = isset($x['at']) && is_scalar($x['at']) ? Carbon::parse((string) $x['at']) : now();
            } catch (\Throwable) {
                throw new \InvalidArgumentException('La hora de una posición no es válida.');
            }
            if ($at->lt(now()->subDay()) || $at->gt(now()->addMinutes(5))) {
                continue;   // vieja o del futuro: no se guarda
            }
            $vel = $x['speed_kmh'] ?? null;
            $salida[] = ['placa' => $placa, 'lat' => round((float) $lat, 7), 'lng' => round((float) $lng, 7), 'at' => $at,
                'velocidad' => is_numeric($vel) && $vel >= 0 && $vel < 300 ? (int) round((float) $vel) : null,
                'equipo' => is_scalar($x['device_id'] ?? null) ? mb_substr(preg_replace('/[^A-Za-z0-9._:-]/', '', (string) $x['device_id']), 0, 80) ?: null : null];
        }

        return $salida;
    }

    /** Placa sin guiones ni espacios, en mayúsculas (BXR-871 y bxr 871 son la misma). */
    private static function placa(string $p): string
    {
        return mb_substr(preg_replace('/[^A-Z0-9]/', '', strtoupper($p)), 0, 12);
    }

    /** La ruta en curso más reciente del vehículo con esa placa. */
    private static function rutaEnCurso(string $placa): ?string
    {
        return DB::table('delivery_routes as r')->join('vehicles as v', 'v.id', '=', 'r.vehicle_id')
            ->whereRaw("regexp_replace(upper(v.plate), '[^A-Z0-9]', '', 'g') = ?", [$placa])->where('r.status', 'IN_ROUTE')
            ->orderByDesc('r.route_date')->orderByDesc('r.departed_at')->value('r.id');
    }
}
