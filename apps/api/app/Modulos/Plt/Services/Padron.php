<?php

namespace App\Modulos\Plt\Services;

use App\Modulos\Int\Services\Proveedores\Decolecta;

/**
 * D-ONB-01: consulta del RUC en el padrón de SUNAT. Todavía no hay proveedor contratado, así que este es el adaptador
 * de prueba del prototipo: un padrón corto con contribuyentes conocidos (activos, NO HABIDO y de baja). Un RUC que no
 * está en el padrón no se inventa: vuelve como «no encontrado» y la persona escribe sus datos. Cuando se contrate el
 * proveedor, solo cambia consultar().
 *   Padron::consultar('20612345016')  // ['encontrado' => true, 'legal_name' => …, 'status' => 'ACTIVO', 'condition' => 'HABIDO', …]
 */
final class Padron
{
    /** Primeros 10 dígitos => razón social, estado, condición, domicilio fiscal y ubigeo. */
    private const PADRON = [
        '2061234501' => ['CHARCUTERÍA LA VIENESA SAC', 'ACTIVO', 'HABIDO', 'Av. Arequipa 2450, Lince, Lima', '150116'],
        '2061987402' => ['AVÍCOLA LOS ROSALES EIRL', 'ACTIVO', 'HABIDO', 'Carretera Central km 18,5, Ate, Lima', '150103'],
        '2060456703' => ['DESPENSA DE ALTURA SAC', 'ACTIVO', 'HABIDO', 'Calle Berlín 380, Miraflores, Lima', '150122'],
        '2060111204' => ['CARNES DEL NORTE SAC', 'ACTIVO', 'HABIDO', 'Av. España 1820, Trujillo, La Libertad', '130101'],
        '2048899105' => ['DISTRIBUIDORA EL TRUJILLANO SRL', 'ACTIVO', 'NO HABIDO', 'Jr. Pizarro 455, Trujillo', '130101'],
        '2052200306' => ['PROVEEDORA GASTRONÓMICA LIMA SAC', 'BAJA DE OFICIO', 'HABIDO', 'Av. Brasil 1550, Jesús María, Lima', '150113'],
        '1072233441' => ['QUISPE MAMANI JUANA', 'ACTIVO', 'HABIDO', 'Mercado N.° 1 de Surquillo, puesto 88, Lima', '150141'],
        '2061555508' => ['FRIGORÍFICO SAN MARTÍN SAC', 'ACTIVO', 'HABIDO', 'Av. Industrial 640, Lurín, Lima', '150119'],
        '2060777709' => ['EMBUTIDOS DEL VALLE SAC', 'ACTIVO', 'HABIDO', 'Jr. Ayacucho 220, Huancayo, Junín', '120101'],
    ];

    /**
     * @return array{ok: bool, error?: string, encontrado?: bool, ruc?: string, legal_name?: ?string, status?: ?string, condition?: ?string,
     *               fiscal_address?: ?string, ubigeo?: ?string, puede_registrarse?: bool, motivo?: ?string}
     */
    public static function consultar(string $ruc): array
    {
        $ruc = trim($ruc);
        if ($e = Ruc::problema($ruc)) {
            return ['ok' => false, 'error' => $e];
        }
        if (Decolecta::configurado()) {
            return self::delProveedor($ruc);
        }
        $p = self::PADRON[substr($ruc, 0, 10)] ?? null;
        if (! $p || Ruc::conVerificador(substr($ruc, 0, 10)) !== $ruc) {
            return ['ok' => true, 'encontrado' => false, 'ruc' => $ruc, 'legal_name' => null, 'status' => null, 'condition' => null,
                'fiscal_address' => null, 'ubigeo' => null, 'puede_registrarse' => true, 'motivo' => null];
        }
        [$nombre, $estado, $condicion, $direccion, $ubigeo] = $p;
        $motivo = self::motivo($estado, $condicion);

        return ['ok' => true, 'encontrado' => true, 'ruc' => $ruc, 'legal_name' => $nombre, 'status' => $estado, 'condition' => $condicion,
            'fiscal_address' => $direccion, 'ubigeo' => $ubigeo, 'puede_registrarse' => $motivo === null, 'motivo' => $motivo];
    }

    /** Con el proveedor contratado: SUNAT de verdad. Si no responde, la persona escribe sus datos (no se frena el registro). */
    private static function delProveedor(string $ruc): array
    {
        $vacio = ['ok' => true, 'encontrado' => false, 'ruc' => $ruc, 'legal_name' => null, 'status' => null, 'condition' => null,
            'fiscal_address' => null, 'ubigeo' => null, 'puede_registrarse' => true, 'motivo' => null];
        try {
            $s = Decolecta::ruc($ruc);
        } catch (\RuntimeException) {
            return $vacio + ['aviso' => 'No pudimos consultar SUNAT en este momento: escribe los datos de tu empresa.'];
        }
        if (! $s) {
            return $vacio;
        }
        $motivo = self::motivo($s['status'], $s['condition']);

        return ['ok' => true, 'encontrado' => true, 'ruc' => $ruc, 'legal_name' => $s['legal_name'], 'status' => $s['status'], 'condition' => $s['condition'],
            'fiscal_address' => $s['fiscal_address'], 'ubigeo' => $s['ubigeo'], 'puede_registrarse' => $motivo === null, 'motivo' => $motivo];
    }

    /** RN-ONB-01: solo se registra un contribuyente ACTIVO y HABIDO. */
    public static function motivo(?string $estado, ?string $condicion): ?string
    {
        if ($estado !== null && $estado !== 'ACTIVO') {
            return "Ese RUC figura en SUNAT como «{$estado}»: no se puede registrar. Si ya lo regularizaste, escríbenos por WhatsApp.";
        }
        if ($condicion !== null && $condicion !== 'HABIDO') {
            return "Ese RUC figura en SUNAT con condición «{$condicion}»: no se puede registrar hasta que lo regularices.";
        }

        return null;
    }
}
