<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// CSG · Consignación. El módulo se llamaba CON, pero «con» es un nombre reservado en Windows: no se pueden crear
// carpetas ni archivos llamados con o con.* (app/Modulos/Con, routes/modulos/con.php, m/con…). Pasa a CSG en todo:
// código del módulo, pantallas (CON-01 → CSG-01), permisos (con.* → csg.*), parámetros (con_* → csg_*), indicadores
// (KPI-CON-* → KPI-CSG-*) y la regla contable R-CON-01 → R-CSG-01.
// Las tablas consignment_* no cambian. Esta migración solo renombra lo que ya esté en la base (instalaciones que
// migraron antes del cambio, y las filas que dejan las migraciones de SUS al crear los planes); las semillas ya
// traen CSG. Las bitácoras (audit.change_log, access_log) no se tocan: son historia y no se dejan modificar.
return new class extends Migration
{
    /** Columnas que guardan el código del módulo tal cual. */
    private const CODIGO = [
        'platform_modules' => ['code'],
        'tenant_modules' => ['module_code'],
        'role_module_access' => ['module_code'],
        'permissions' => ['module_code'],
        'parameter_definitions' => ['module_code'],
        'parameter_history' => ['module_code'],
        'saas_addons' => ['code', 'module_code'],
        'saas_plan_modules' => ['module_code'],
        'kpi_definitions' => ['module_code', 'requires_module'],
        'file_attachments' => ['module_code'],
        'search_entries' => ['module_code'],
        'notifications' => ['module'],
        'outbox_messages' => ['module'],
        'data_exports' => ['source_module'],
        'expenses' => ['source_module'],
        'products' => ['source_module'],
        'integration_connectors' => ['owner_module'],
    ];

    /** Columnas con códigos de permiso (con.point.manage…). */
    private const PERMISO = [
        'permissions' => ['code'],
        'search_entries' => ['permission_code'],
        'expense_approval_rules' => ['permission_code'],
    ];

    /** Columnas con claves de parámetro (con_safety_days…). */
    private const PARAMETRO = [
        'parameter_definitions' => ['key'],
        'parameters' => ['key'],
        'parameter_history' => ['key'],
    ];

    /** Columnas jsonb con listas de módulos. */
    private const LISTAS = [
        'saas_plan_versions' => ['modules'],
        'support_accesses' => ['modules'],
    ];

    public function up(): void
    {
        $this->renombrar('CON', 'CSG', 'con', 'csg');
    }

    public function down(): void
    {
        $this->renombrar('CSG', 'CON', 'csg', 'con');
    }

    private function renombrar(string $de, string $a, string $min, string $nuevo): void
    {
        $acciones = '(point|contract|delivery|visit|settlement|register|equipment)';
        $claves = '(block_overdue_days|default_visit_cost|gre_transfer_reason_code|invoice_alert_business_days|invoice_business_days'
            .'|max_commission_pct|max_visit_interval_days|min_exhibition_photos|min_shelf_days_on_delivery|rotation_window_days'
            .'|safety_days|sale_date_basis|tier_mode|visit_checkin_radius_m|withdraw_days_before_expiry)';

        foreach (self::CODIGO as $tabla => $columnas) {
            foreach ($this->existentes($tabla, $columnas) as $c) {
                DB::update("UPDATE {$tabla} SET {$c} = ? WHERE {$c} = ?", [$a, $de]);
            }
        }
        foreach (self::PERMISO as $tabla => $columnas) {
            foreach ($this->existentes($tabla, $columnas) as $c) {
                DB::update("UPDATE {$tabla} SET {$c} = ? || substr({$c}, ?) WHERE {$c} ~ ?", [$nuevo, strlen($min) + 1, "^{$min}\\.{$acciones}\\."]);
            }
        }
        foreach (self::PARAMETRO as $tabla => $columnas) {
            foreach ($this->existentes($tabla, $columnas) as $c) {
                DB::update("UPDATE {$tabla} SET {$c} = ? || substr({$c}, ?) WHERE {$c} ~ ?", ["{$nuevo}_", strlen($min) + 2, "^{$min}_{$claves}$"]);
            }
        }

        // Indicadores del tablero (KPI-CON-01…) y a qué pantalla llevan (CON-01…).
        foreach ($this->existentes('kpi_definitions', ['code']) as $c) {
            DB::update("UPDATE kpi_definitions SET code = replace(code, ?, ?) WHERE code LIKE ?", ["KPI-{$de}-", "KPI-{$a}-", "KPI-{$de}-%"]);
        }
        foreach ($this->existentes('kpi_definitions', ['drilldown']) as $c) {
            DB::update("UPDATE kpi_definitions SET drilldown = ? || substr(drilldown, 4) WHERE drilldown ~ ?", [$a, "^{$de}-[0-9]{2}"]);
        }
        foreach ($this->existentes('kpi_snapshots', ['kpi_code']) as $c) {
            DB::update("UPDATE kpi_snapshots SET kpi_code = replace(kpi_code, ?, ?) WHERE kpi_code LIKE ?", ["KPI-{$de}-", "KPI-{$a}-", "KPI-{$de}-%"]);
        }

        // Listas de módulos en jsonb. Una versión de plan publicada no cambia (RN-SUS-02, trigger saas_plan_versions_inmutable):
        // se suspende solo durante este renombre, dentro de la misma transacción, porque el plan sigue siendo el mismo.
        foreach (self::LISTAS as $tabla => $columnas) {
            foreach ($this->existentes($tabla, $columnas) as $c) {
                $trigger = $tabla === 'saas_plan_versions' && $this->hayTrigger($tabla, 'saas_plan_versions_inmutable');
                if ($trigger) {
                    DB::statement("ALTER TABLE {$tabla} DISABLE TRIGGER saas_plan_versions_inmutable");
                }
                DB::update("UPDATE {$tabla} SET {$c} = replace({$c}::text, ?, ?)::jsonb WHERE {$c}::text LIKE ?", ["\"{$de}\"", "\"{$a}\"", "%\"{$de}\"%"]);
                if ($trigger) {
                    DB::statement("ALTER TABLE {$tabla} ENABLE TRIGGER saas_plan_versions_inmutable");
                }
            }
        }

        // Regla contable de la liquidación de consignación (CNT). Un asiento aprobado no se modifica (cnt_entries_guard): se
        // suspende solo para cambiar el código copiado de la regla; el asiento no cambia en nada más.
        foreach ($this->existentes('journal_rules', ['code']) as $c) {
            DB::update('UPDATE journal_rules SET code = ? WHERE code = ?', ["R-{$a}-01", "R-{$de}-01"]);
        }
        foreach ($this->existentes('journal_entries', ['rule_code']) as $c) {
            $trigger = $this->hayTrigger('journal_entries', 'cnt_entries_guard');
            if ($trigger) {
                DB::statement('ALTER TABLE journal_entries DISABLE TRIGGER cnt_entries_guard');
            }
            DB::update('UPDATE journal_entries SET rule_code = ? WHERE rule_code = ?', ["R-{$a}-01", "R-{$de}-01"]);
            if ($trigger) {
                DB::statement('ALTER TABLE journal_entries ENABLE TRIGGER cnt_entries_guard');
            }
        }
    }

    /** @return string[] las columnas de la lista que existen en la tabla (otra rama puede no tenerlas todavía). */
    private function existentes(string $tabla, array $columnas): array
    {
        if (! Schema::hasTable($tabla)) {
            return [];
        }

        return array_values(array_filter($columnas, fn ($c) => Schema::hasColumn($tabla, $c)));
    }

    private function hayTrigger(string $tabla, string $nombre): bool
    {
        return DB::selectOne('SELECT 1 AS x FROM pg_trigger WHERE tgrelid = ?::regclass AND tgname = ?', [$tabla, $nombre]) !== null;
    }
};
