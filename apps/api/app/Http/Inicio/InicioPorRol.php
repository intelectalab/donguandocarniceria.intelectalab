<?php

namespace App\Http\Inicio;

use App\Models\User;

/**
 * Registro central de Inicio por rol (01-inicio-por-rol).
 * - Resuelve el rol principal según precedencia jerárquica (un usuario con varios roles recibe 4 tarjetas únicas).
 * - Devuelve siempre exactamente 4 tarjetas y el enlace al tablero TAB correspondiente del rol.
 */
final class InicioPorRol
{
    /** Orden de precedencia cuando un usuario tiene más de un rol. */
    public const PRECEDENCIA = [
        'GERENTE',
        'ADMINISTRACION',
        'AUDITOR',
        'ADMIN_SISTEMA',
        'SUPERVISORA_VENTAS',
        'COORDINADOR_DELIVERY',
        'JEFE_PRODUCCION',
        'CALIDAD',
        'COMPRAS',
        'CONTADORA',
        'MARKETING',
        'RRHH',
        'VENDEDORA',
        'CAJERO',
        'VISITADOR_CONSIGNACION',
        'ALMACENERO',
        'PREPARADOR',
        'REPARTIDOR',
        'OPERARIO_PRODUCCION',
        'PRACTICANTE_CONTABLE',
    ];

    /** Tablero TAB (o módulo analítico) al que enlaza «Ver más» por rol. */
    private const TABLERO = [
        'GERENTE' => ['TAB-01', '/m/tab/tab-01'],
        'ADMINISTRACION' => ['TAB-01', '/m/tab/tab-01'],
        'AUDITOR' => ['TAB-01', '/m/tab/tab-01'],
        'ADMIN_SISTEMA' => ['TAB-07', '/m/tab/tab-07'],
        'SUPERVISORA_VENTAS' => ['TAB-03', '/m/tab/tab-03'],
        'VENDEDORA' => ['TAB-02', '/m/tab/tab-02'],
        'CAJERO' => ['TAB-02', '/m/tab/tab-02'],
        'MARKETING' => ['TAB-06', '/m/tab/tab-06'],
        'VISITADOR_CONSIGNACION' => ['CSG-16', '/m/csg/csg-16'],   // rentabilidad de sus puntos: su tablero
        'ALMACENERO' => ['TAB-05', '/m/tab/tab-05'],
        'PREPARADOR' => ['TAB-05', '/m/tab/tab-05'],
        'COORDINADOR_DELIVERY' => ['TAB-04', '/m/tab/tab-04'],
        'REPARTIDOR' => ['TAB-04', '/m/tab/tab-04'],
        'JEFE_PRODUCCION' => ['TAB-05', '/m/tab/tab-05'],
        'OPERARIO_PRODUCCION' => ['TAB-05', '/m/tab/tab-05'],
        'CALIDAD' => ['TAB-05', '/m/tab/tab-05'],
        'COMPRAS' => ['TAB-01', '/m/tab/tab-01'],
        'CONTADORA' => ['TAB-01', '/m/tab/tab-01'],
        'PRACTICANTE_CONTABLE' => ['TAB-01', '/m/tab/tab-01'],
        'RRHH' => ['TAB-01', '/m/tab/tab-01'],
    ];

    public static function rolPrincipal(array $roles): string
    {
        foreach (self::PRECEDENCIA as $rol) {
            if (in_array($rol, $roles, true)) {
                return $rol;
            }
        }

        return $roles[0] ?? 'GERENTE';
    }

    /** Aviso «registra tu stock» para quien puede hacerlo o decidir trabajar sin inventario. */
    private static function primerPaso(User $user, array $access, string $rol): ?array
    {
        if (! in_array($rol, ['GERENTE', 'ADMINISTRACION', 'ALMACENERO', 'ADMIN_SISTEMA'], true)
            || ! (\App\Support\Access::can($user, 'alm.stock.initial') || \App\Support\Access::can($user, 'alm.stock.control'))) {
            return null;
        }
        $pendientes = (array) Ayuda::seguro(fn () => \App\Modulos\Alm\Services\StockLocalService::pendientes($user), []);
        if (! $pendientes) {
            return null;
        }
        $nombres = array_column($pendientes, 'nombre');
        $url = '/m/alm/alm-02?tab=registrar'.(count($pendientes) === 1 ? '&local='.$pendientes[0]['id'] : '');
        $acciones = [];
        if (\App\Support\Access::can($user, 'alm.stock.initial')) {
            $acciones[] = ['label' => 'Registrar stock', 'url' => $url];
        }
        if (\App\Support\Access::can($user, 'alm.stock.control')) {
            $acciones[] = ['label' => 'Trabajamos sin inventario', 'url' => $url];
        }

        return [
            'titulo' => 'Primer paso: registra tu stock',
            'detalle' => (count($nombres) === 1 ? "{$nombres[0]} aún no tiene stock registrado" : 'Aún no tienen stock registrado: '.implode(', ', $nombres))
                .'. Sin stock, la caja no deja cobrar. Si el local sacrifica y vende ahí mismo, puede trabajar sin inventario.',
            'acciones' => $acciones,
        ];
    }

    /**
     * Inicio del cliente empresarial: solo lo de SU empresa, tomado de su cuenta del portal.
     * Sin cuenta del portal no ve cifras: un aviso le dice qué pedir.
     */
    private static function clienteB2b(User $user): array
    {
        $base = ['rol_principal' => 'CLIENTE_B2B', 'tablero' => null, 'tarjetas' => [], 'primer_paso' => null, 'lista' => null];
        $cuenta = \App\Modulos\B2b\Services\Portal::cuentaDe($user);
        if (! $cuenta) {
            $base['primer_paso'] = [
                'titulo' => 'Tu usuario aún no tiene acceso al portal',
                'detalle' => 'Para ver el catálogo, hacer pedidos y revisar tu estado de cuenta, tu usuario tiene que estar vinculado a tu empresa. Pide a tu vendedor que te dé acceso al portal.',
                'acciones' => [],
            ];

            return $base;
        }
        $r = \App\Modulos\B2b\Services\Portal::resumen($cuenta);
        $tarjetas = [
            Ayuda::tarjeta('b2b_pedidos', 'Mis pedidos en curso', (int) $r['open_orders'], 'numero', 'aún no entregados', '/m/b2b/b2b-14'),
        ];
        if ($r['credit']) {
            $c = $r['credit'];
            $tarjetas[] = Ayuda::tarjeta('b2b_saldo', 'Saldo por pagar', (float) $c['balance'], 'soles', 'facturas de tu empresa', '/m/b2b/b2b-15');
            $tarjetas[] = Ayuda::tarjeta('b2b_vencido', 'Vencido', (float) $c['overdue'], 'soles',
                $c['overdue'] > 0 ? 'por pagar fuera de plazo' : 'estás al día', '/m/b2b/b2b-15', $c['overdue'] > 0 ? 'bad' : null);
        }
        $tarjetas[] = Ayuda::tarjeta('b2b_reclamos', 'Reclamos abiertos', (int) $r['open_claims'], 'numero', 'en revisión', '/m/b2b/b2b-16');
        $base['tarjetas'] = $tarjetas;

        return $base;
    }

    public static function para(User $user, array $access): array
    {
        $rol = self::rolPrincipal($access['roles'] ?? []);
        if ($rol === 'CLIENTE_B2B') {
            return self::clienteB2b($user);
        }
        [$tabCodigo, $tabUrl] = self::TABLERO[$rol] ?? ['TAB-01', '/m/tab/tab-01'];

        $tarjetas = match ($rol) {
            'GERENTE' => Direccion::gerente($user, $access),
            'ADMINISTRACION' => Direccion::administracion($user, $access),
            'AUDITOR' => Direccion::auditor($user, $access),
            'ADMIN_SISTEMA' => Direccion::adminSistema($user, $access),
            'SUPERVISORA_VENTAS' => Ventas::supervisoraVentas($user, $access),
            'VENDEDORA' => Ventas::vendedora($user, $access),
            'CAJERO' => Ventas::cajero($user, $access),
            'MARKETING' => Ventas::marketing($user, $access),
            'VISITADOR_CONSIGNACION' => Ventas::visitadorConsignacion($user, $access),
            'ALMACENERO' => Operaciones::almacenero($user, $access),
            'PREPARADOR' => Operaciones::preparador($user, $access),
            'COORDINADOR_DELIVERY' => Operaciones::coordinadorDelivery($user, $access),
            'REPARTIDOR' => Operaciones::repartidor($user, $access),
            'JEFE_PRODUCCION' => Operaciones::jefeProduccion($user, $access),
            'OPERARIO_PRODUCCION' => Operaciones::operarioProduccion($user, $access),
            'CALIDAD' => Operaciones::calidad($user, $access),
            'COMPRAS' => SoporteInterno::compras($user, $access),
            'CONTADORA' => SoporteInterno::contadora($user, $access),
            'PRACTICANTE_CONTABLE' => SoporteInterno::practicanteContable($user, $access),
            'RRHH' => SoporteInterno::rrhh($user, $access),
            // Un rol sin inicio propio no ve las cifras de la empresa (antes caía en las del gerente).
            default => [],
        };

        return [
            'rol_principal' => $rol,
            'tablero' => ['codigo' => $tabCodigo, 'url' => $tabUrl],
            'tarjetas' => array_slice($tarjetas, 0, 4),
            // Primer paso (21/12/2026): locales que controlan stock y aún no registran nada; sin stock la caja no cobra.
            'primer_paso' => self::primerPaso($user, $access, $rol),
            // Lo que la vista de app muestra debajo de las cifras (03-app-de-campo).
            'lista' => match ($rol) {
                'VENDEDORA' => ['titulo' => 'Pedidos de hoy', 'filas' => Ventas::pedidosDeHoyVendedora($user, $access),
                    'vacio' => 'Todavía no tienes pedidos para hoy.', 'vacio_accion' => ['label' => 'Nuevo pedido', 'url' => '/m/ped/ped-02'],
                    'ver_todo' => ['label' => 'Ver todos mis pedidos', 'url' => '/m/ped/ped-01']],
                'PREPARADOR' => ['titulo' => 'Cola de preparación', 'filas' => Operaciones::colaDeHoyPreparador($user, $access),
                    'vacio' => 'No tienes tareas asignadas para hoy.', 'vacio_accion' => null,
                    'ver_todo' => ['label' => 'Ver lista por pedido', 'url' => '/m/pre/pre-03']],
                'VISITADOR_CONSIGNACION' => ['titulo' => 'Ruta de visitas', 'filas' => Ventas::rutaDeHoyVisitador($user),
                    'vacio' => 'No tienes visitas para hoy.', 'vacio_accion' => null,
                    'ver_todo' => ['label' => 'Ver plan de visitas', 'url' => '/m/csg/csg-08']],
                default => null,
            },
        ];
    }
}
