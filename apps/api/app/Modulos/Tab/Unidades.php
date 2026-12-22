<?php

namespace App\Modulos\Tab;

use Illuminate\Support\Facades\DB;

/**
 * Unidad, sentido y fórmula corregidos de los indicadores de la plantilla (los mismos de la migración
 * 2026_12_02_000100). Esa migración solo corrigió las empresas que ya existían: la siembra y el alta de empresas
 * copian la plantilla sin corregir («Entregas a tiempo» salía en minutos). Se aplican también ahí.
 */
class Unidades
{
    public const CORRECCIONES = [
        'KPI-DEL-02' => ['PCT', null, null],
        'KPI-DEL-08' => ['PEN', null, 'sum(costo total − delivery cobrado) de las entregas del mes, de la última corrida del reparto'],
        'KPI-DEL-09' => ['RATIO', null, 'km recorridos / entregas de rutas propias y alquiladas'],
        'KPI-DEL-10' => ['RATIO', null, 'km recorridos por las rutas propias y alquiladas / galones cargados'],
        'KPI-DEL-12' => ['PEN', 'LOWER_BETTER', 'sum(|factura del tercero − monto esperado|) de las facturas de empresas de delivery del mes'],
        'KPI-DEL-13' => ['PEN', 'LOWER_BETTER', 'sum(|diferencia de liquidación|) de las liquidaciones de repartidores del mes'],
        'KPI-PRE-06' => ['PCT', 'LOWER_BETTER', 'sum(|kg real − kg estimado|) / sum(kg estimado) × 100, en líneas pesadas'],
        'KPI-PRE-07' => ['PCT', null, null],
        'KPI-FLO-01' => ['RATIO', null, null],
        'KPI-FLO-02' => ['RATIO', null, null],
        'KPI-FLO-05' => ['PCT', null, null],
        'KPI-FLO-09' => ['PEN', null, null],
        'KPI-PER-03' => ['PEN', null, null],
        'KPI-PER-04' => ['PEN', null, null],
        'KPI-PER-06' => ['MINUTES', null, null],
        'KPI-PER-09' => ['RATIO', null, null],
        'KPI-POS-03' => ['PEN', null, null],
        'KPI-POS-05' => ['RATIO', null, null],
        'KPI-CAJ-03' => ['PEN', null, null],
        'KPI-GAS-04' => ['HOURS', null, null],
        'KPI-GAS-05' => ['COUNT', null, null],
        'KPI-GAS-06' => ['DAYS', null, null],
        'KPI-CRM-07' => ['PCT', null, null],
        'KPI-ALM-03' => ['PEN', null, null],
        'KPI-ALM-04' => ['PEN', null, null],
        'KPI-CAT-04' => ['PEN_PER_KG', null, null],
        'KPI-AUD-02' => ['PCT', null, null],
    ];

    /** Corrige las filas visibles con la conexión dada (una empresa con su app.tenant_id, o todas en mantenimiento). */
    public static function aplicar($db = null): void
    {
        $db ??= DB::connection();
        foreach (self::CORRECCIONES as $code => [$unidad, $sentido, $formula]) {
            $db->update('UPDATE kpi_definitions SET unit = coalesce(?, unit), direction = coalesce(?, direction), formula = coalesce(?, formula),
                direction_text = CASE coalesce(?, direction) WHEN \'HIGHER_BETTER\' THEN \'Más alto es mejor\' WHEN \'LOWER_BETTER\' THEN \'Más bajo es mejor\' ELSE \'Objetivo\' END,
                updated_at = now() WHERE code = ? AND (unit IS DISTINCT FROM coalesce(?, unit) OR direction IS DISTINCT FROM coalesce(?, direction)
                OR formula IS DISTINCT FROM coalesce(?, formula))', [$unidad, $sentido, $formula, $sentido, $code, $unidad, $sentido, $formula]);
        }
    }

    /** Todas las empresas, cada una con su app.tenant_id (RLS en FORCE). */
    public static function asegurar(?string $conexion = null): void
    {
        $db = DB::connection($conexion);
        $antes = $db->selectOne("SELECT current_setting('app.tenant_id', true) AS t")->t;
        foreach ($db->table('tenants')->pluck('id') as $tenant) {
            $db->select("SELECT set_config('app.tenant_id', ?, false)", [$tenant]);
            self::aplicar($db);
        }
        $db->select("SELECT set_config('app.tenant_id', ?, false)", [(string) $antes]);
    }
}
