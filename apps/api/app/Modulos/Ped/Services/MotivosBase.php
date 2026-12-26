<?php

namespace App\Modulos\Ped\Services;

use Illuminate\Support\Facades\DB;

/**
 * Motivos de cancelación y de no entrega con los que nace toda empresa (RN-PED-13). El sistema usa sus códigos: el
 * repartidor al marcar «No pude entregar» (Del\Services\Base::MOTIVOS) y el vencimiento de borradores. Cada empresa los
 * edita después en PED-13.
 */
final class MotivosBase
{
    /** código => [nombre, aplica a, pide nota, cuenta como pérdida] */
    public const MOTIVOS = [
        'ACCIDENTE_RUTA' => ['Incidente en ruta', 'NOT_DELIVERED', true, true],
        'BORRADOR_VENCIDO' => ['Borrador vencido', 'CANCEL', false, false],
        'CLIENTE_AUSENTE' => ['Cliente ausente', 'NOT_DELIVERED', false, false],
        'CLIENTE_DESISTIO' => ['Cliente desistió', 'CANCEL', false, false],
        'DIRECCION_ERRADA' => ['Dirección errada o incompleta', 'NOT_DELIVERED', true, false],
        'DUPLICADO' => ['Pedido duplicado', 'CANCEL', true, false],
        'FUERA_COBERTURA' => ['Dirección fuera de cobertura', 'CANCEL', false, false],
        'OTRO' => ['Otro', 'BOTH', true, false],
        'PAGO_NO_CONFIRMADO' => ['Pago no confirmado', 'CANCEL', false, false],
        'RECHAZO_PRODUCTO' => ['Cliente rechazó el producto', 'BOTH', true, true],
        'SIN_DINERO' => ['Cliente sin dinero para pagar', 'NOT_DELIVERED', false, false],
        'SIN_STOCK' => ['Sin stock del corte pedido', 'CANCEL', false, false],
    ];

    /** Los crea en la empresa del contexto si todavía no tiene ninguno; si ya tiene, no toca nada. */
    public static function sembrar(string $tenant): void
    {
        if (DB::table('order_cancel_reasons')->where('tenant_id', $tenant)->exists()) {
            return;
        }
        $filas = [];
        foreach (self::MOTIVOS as $codigo => [$nombre, $aplica, $nota, $perdida]) {
            $filas[] = ['tenant_id' => $tenant, 'code' => $codigo, 'name' => $nombre, 'applies_to' => $aplica, 'requires_note' => $nota,
                'counts_as_loss' => $perdida, 'status' => 'ACTIVE', 'created_at' => now()];
        }
        DB::table('order_cancel_reasons')->insert($filas);
    }
}
