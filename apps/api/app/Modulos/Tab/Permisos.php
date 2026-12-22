<?php

namespace App\Modulos\Tab;

use Illuminate\Support\Facades\DB;

/**
 * TAB · tablero por persona (tanda 3, 21/12/2026): los roles de campo abren su tablero (tab.dashboard.view y TAB en
 * lectura). Lo que ven lo acota Tab\Services\Base::persona: sus propias cifras (o su local, el almacenero). El
 * visitador tiene el suyo en consignación (CSG-16), sin TAB. Corre con el dueño de las tablas: migración, siembra y
 * alta de empresas.
 */
class Permisos
{
    public const ROLES = ['VENDEDORA', 'CAJERO', 'PREPARADOR', 'ALMACENERO', 'REPARTIDOR'];

    /** Roles que no tenían TAB en la plantilla (al deshacer se les quita el acceso al módulo). */
    private const SIN_TAB_ANTES = ['PREPARADOR', 'ALMACENERO', 'REPARTIDOR'];

    /** Una empresa; app.tenant_id ya debe ser el de esa empresa (RLS forzado). */
    public static function aplicar($db, string $tenant): void
    {
        $permiso = $db->table('permissions')->where('tenant_id', $tenant)->where('code', 'tab.dashboard.view')->value('id')
            ?? $db->table('permissions')->insertGetId(['tenant_id' => $tenant, 'code' => 'tab.dashboard.view', 'module_code' => 'TAB',
                'description' => 'Ver su tablero'], 'id');
        foreach ($db->table('roles')->where('tenant_id', $tenant)->whereIn('code', self::ROLES)->pluck('id') as $rol) {
            $db->table('role_permissions')->where('role_id', $rol)->where('permission_id', $permiso)->exists()
                || $db->table('role_permissions')->insert(['tenant_id' => $tenant, 'role_id' => $rol, 'permission_id' => $permiso]);
            $acceso = $db->table('role_module_access')->where('role_id', $rol)->where('module_code', 'TAB')->first();
            if (! $acceso) {
                $db->table('role_module_access')->insert(['tenant_id' => $tenant, 'role_id' => $rol, 'module_code' => 'TAB', 'actions' => 'L', 'created_at' => now()]);
            } elseif (! str_contains((string) $acceso->actions, 'L')) {
                $db->table('role_module_access')->where('role_id', $rol)->where('module_code', 'TAB')->update(['actions' => 'L'.$acceso->actions]);
            }
        }
    }

    public static function asegurar(?string $conexion = null): void
    {
        self::porEmpresa($conexion, fn ($db, $t) => self::aplicar($db, $t));
    }

    public static function quitar(?string $conexion = null): void
    {
        self::porEmpresa($conexion, function ($db, $tenant) {
            $roles = $db->table('roles')->where('tenant_id', $tenant)->whereIn('code', self::ROLES)->pluck('id');
            $db->table('role_permissions')->whereIn('role_id', $roles)
                ->whereIn('permission_id', $db->table('permissions')->where('code', 'tab.dashboard.view')->select('id'))->delete();
            $db->table('role_module_access')->where('module_code', 'TAB')->where('actions', 'L')
                ->whereIn('role_id', $db->table('roles')->where('tenant_id', $tenant)->whereIn('code', self::SIN_TAB_ANTES)->select('id'))->delete();
        });
    }

    private static function porEmpresa(?string $conexion, callable $fn): void
    {
        $db = DB::connection($conexion);
        $antes = $db->selectOne("SELECT current_setting('app.tenant_id', true) AS t")->t;
        foreach ($db->table('tenants')->pluck('id') as $tenant) {
            $db->select("SELECT set_config('app.tenant_id', ?, false)", [$tenant]);
            $fn($db, $tenant);
        }
        $db->select("SELECT set_config('app.tenant_id', ?, false)", [(string) $antes]);
    }
}
