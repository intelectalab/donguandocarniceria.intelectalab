<?php

namespace App\Modulos\Alm;

use Illuminate\Support\Facades\DB;

/**
 * ALM · permisos propios que la spec no trae. Corre con el dueño de las tablas: desde la migración (bases que ya
 * existen), la siembra y el alta de empresas (Ops\Services\Empresas).
 */
class Permisos
{
    /** código => [descripción, roles que lo reciben]. El gerente los tiene todos sin asignarlos. */
    public const NUEVOS = [
        'alm.min.manage' => ['Fijar el stock mínimo de cada producto por local', ['ADMINISTRACION', 'ALMACENERO']],
        'alm.stock.initial' => ['Registrar el stock de un local (stock inicial o corrección)', ['ADMINISTRACION', 'ALMACENERO']],
        'alm.stock.control' => ['Elegir si un local vende con control de stock o sin inventario', ['ADMINISTRACION']],
    ];

    public const MODULO = 'ALM';

    public static function asegurar(?string $conexion = null): void
    {
        $db = DB::connection($conexion);
        foreach ($db->table('tenants')->pluck('id') as $tenant) {
            foreach (self::NUEVOS as $codigo => [$descripcion, $roles]) {
                $permiso = $db->table('permissions')->where('tenant_id', $tenant)->where('code', $codigo)->value('id');
                if (! $permiso) {
                    $permiso = $db->table('permissions')->insertGetId(
                        ['tenant_id' => $tenant, 'code' => $codigo, 'module_code' => self::MODULO, 'description' => $descripcion], 'id');
                }
                foreach ($db->table('roles')->where('tenant_id', $tenant)->whereIn('code', $roles)->pluck('id') as $rol) {
                    $db->table('role_permissions')->where('role_id', $rol)->where('permission_id', $permiso)->exists()
                        || $db->table('role_permissions')->insert(['tenant_id' => $tenant, 'role_id' => $rol, 'permission_id' => $permiso]);
                }
            }
        }
    }

    public static function quitar(?string $conexion = null): void
    {
        $db = DB::connection($conexion);
        $ids = $db->table('permissions')->whereIn('code', array_keys(self::NUEVOS))->pluck('id');
        $db->table('role_permissions')->whereIn('permission_id', $ids)->delete();
        $db->table('permissions')->whereIn('id', $ids)->delete();
    }
}
