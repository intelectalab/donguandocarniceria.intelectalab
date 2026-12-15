<?php

namespace App\Support;

use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;

/**
 * Lo único que puede saltarse el aislamiento por empresa (RN-PLT-01/02).
 *
 * Las tablas están en FORCE ROW LEVEL SECURITY: ni la app (aycha_app) ni el dueño (aycha_owner) ven datos de
 * otra empresa. Lo que de verdad cruza empresas (sembrador, traspaso de RMD, pg_dump de la plataforma) entra
 * con el rol aycha_mantenimiento (BYPASSRLS, sin ingreso propio), siempre de forma explícita:
 *   - la conexión «pgsql_mantenimiento» hace SET ROLE al conectarse;
 *   - en una conexión del dueño, Mantenimiento::entrar() / salir().
 * Nunca desde una petición de la API.
 */
final class Mantenimiento
{
    public const ROL = 'aycha_mantenimiento';

    public const CONEXION = 'pgsql_mantenimiento';

    public static function db(): Connection
    {
        return DB::connection(self::CONEXION);
    }

    public static function entrar(?Connection $db = null): void
    {
        ($db ?? DB::connection())->statement('SET ROLE '.self::ROL);
    }

    /** Vuelve al rol con que se conectó (el dueño). */
    public static function salir(?Connection $db = null): void
    {
        ($db ?? DB::connection())->statement('RESET ROLE');
    }

    /** Rol activo ahora, para volver a él después de un SET ROLE intermedio. */
    public static function rolActual(?Connection $db = null): string
    {
        return (string) ($db ?? DB::connection())->selectOne('SELECT current_user AS u')->u;
    }

    public static function volverA(string $rol, ?Connection $db = null): void
    {
        $db ??= DB::connection();
        $db->statement('SET ROLE '.$db->getQueryGrammar()->wrap($rol));
    }
}
