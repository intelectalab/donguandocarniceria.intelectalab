<?php

namespace App\Modulos\Rsp;

use Illuminate\Support\Facades\DB;

/**
 * RSP · Respaldos y mantenimiento: permisos propios que la spec no trae. Van agrupados en Plataforma (núcleo, siempre
 * encendido), así un módulo apagado nunca los bloquea y en Permisos del rol salen con su nombre.
 * Corre con el dueño de las tablas: desde la migración (bases que ya existen), la siembra y el alta de empresas.
 */
class Permisos
{
    /** código => [descripción, roles que lo reciben]. El gerente los tiene todos sin asignarlos. */
    public const NUEVOS = [
        'plt.full_copy.request' => ['Pedir la copia completa de los datos de la empresa', ['ADMIN_SISTEMA']],
    ];

    public const MODULO = 'PLT';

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
