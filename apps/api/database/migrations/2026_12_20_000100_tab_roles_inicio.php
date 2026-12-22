<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Inicio por rol (01-inicio-por-rol). La función filtra por empresa a mano: un dueño superusuario se salta el RLS.
 * - Agrega los roles faltantes a los tableros TAB sembrados (REPARTIDOR, OPERARIO_PRODUCCION, COMPRAS, PRACTICANTE_CONTABLE).
 * - Agrega los tableros CONSIGNACION (VISITADOR_CONSIGNACION) y PERSONAL (RRHH) a tab_seed_dashboards().
 * - Concede lectura de TAB en role_module_access a los seis roles que no la tenían para evitar errores de permiso al pulsar «Ver más».
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION tab_seed_dashboards() RETURNS integer LANGUAGE plpgsql AS $$
            DECLARE r record; d_id uuid; pos integer; c text; k record; n integer := 0;
            BEGIN
              FOR r IN SELECT * FROM (VALUES
                ('GERENCIA', 'TAB-01', 'Tablero de gerencia', '["GERENTE","ADMINISTRACION","CONTADORA","AUDITOR","COMPRAS","PRACTICANTE_CONTABLE"]'::jsonb,
                  ARRAY['KPI-PED-01','KPI-PED-02','KPI-DEL-04','KPI-PRE-03','KPI-ADS-05','KPI-CRM-08','KPI-GAS-01','KPI-CRM-10','KPI-ADS-06','KPI-TAB-01'], ARRAY['GAS','TAB']),
                ('VENTAS', 'TAB-02', 'Tablero de ventas', '["SUPERVISORA_VENTAS","VENDEDORA","MARKETING","ADMINISTRACION","CAJERO"]'::jsonb,
                  ARRAY['KPI-PED-01','KPI-PED-08','KPI-PED-02','KPI-CRM-04','KPI-CRM-05','KPI-CRM-06','KPI-CRM-07','KPI-PED-05','KPI-CLI-01','KPI-PED-03'], ARRAY['PED','CLI','POS','WEB']),
                ('SUPERVISORA', 'TAB-03', 'Tablero de la supervisora', '["SUPERVISORA_VENTAS"]'::jsonb,
                  ARRAY['KPI-CRM-03','KPI-CRM-02','KPI-CRM-10','KPI-CRM-14','KPI-CRM-15','KPI-TEL-01','KPI-TEL-02','KPI-TEL-06','KPI-TEL-03','KPI-TEL-08'], ARRAY['CRM','TEL']),
                ('DELIVERY', 'TAB-04', 'Tablero de delivery', '["COORDINADOR_DELIVERY","ADMINISTRACION","REPARTIDOR"]'::jsonb,
                  ARRAY['KPI-DEL-01','KPI-DEL-02','KPI-DEL-03','KPI-DEL-04','KPI-DEL-05','KPI-DEL-07','KPI-DEL-08','KPI-DEL-13','KPI-DEL-16','KPI-CAJ-01'], ARRAY['DEL','CAJ','FLO']),
                ('ALMACEN', 'TAB-05', 'Tablero de almacén y preparación', '["ALMACENERO","PREPARADOR","JEFE_PRODUCCION","CALIDAD","OPERARIO_PRODUCCION"]'::jsonb,
                  ARRAY['KPI-PRE-01','KPI-PRE-02','KPI-PRE-05','KPI-PRE-03','KPI-PRE-07','KPI-PED-04','KPI-ALM-02','KPI-ALM-04','KPI-ALM-07','KPI-PRE-06'], ARRAY['PRE','ALM']),
                ('MARKETING', 'TAB-06', 'Tablero de marketing', '["MARKETING"]'::jsonb,
                  ARRAY['KPI-ADS-01','KPI-ADS-02','KPI-ADS-03','KPI-ADS-04','KPI-ADS-05','KPI-ADS-06','KPI-ADS-07','KPI-ADS-08','KPI-ADS-09','KPI-CRM-08'], ARRAY['ADS','CMP']),
                ('CONSIGNACION', 'CSG-13', 'Tablero de consignación', '["VISITADOR_CONSIGNACION"]'::jsonb,
                  ARRAY['KPI-CON-01','KPI-CON-02','KPI-CON-03','KPI-CON-04','KPI-CON-05','KPI-CON-06','KPI-CON-07','KPI-CON-08','KPI-CON-09'], ARRAY['CSG']),
                ('PERSONAL', 'TAB-01', 'Tablero de personal', '["RRHH"]'::jsonb,
                  ARRAY['KPI-PER-01','KPI-PER-02','KPI-PER-03','KPI-PER-04','KPI-PER-05','KPI-PER-06','KPI-PER-07','KPI-PER-08','KPI-PER-09'], ARRAY['PER'])
              ) AS t(code, screen, name, roles, tiles, mods) LOOP
                SELECT id INTO d_id FROM dashboards WHERE code = r.code AND tenant_id = app_tenant_id();
                IF d_id IS NULL THEN
                  INSERT INTO dashboards (code, name, role_codes, is_system, layout, created_at)
                  VALUES (r.code, r.name, r.roles, true, jsonb_build_object('screen', r.screen), now()) RETURNING id INTO d_id;
                ELSE
                  UPDATE dashboards SET role_codes = r.roles, updated_at = now() WHERE id = d_id AND is_system = true;
                END IF;
                SELECT coalesce(max(position), 0) INTO pos FROM dashboard_widgets WHERE dashboard_id = d_id;
                FOREACH c IN ARRAY r.tiles LOOP
                  IF EXISTS (SELECT 1 FROM kpi_definitions WHERE code = c AND tenant_id = app_tenant_id()) AND NOT EXISTS (SELECT 1 FROM dashboard_widgets WHERE dashboard_id = d_id AND kpi_code = c) THEN
                    pos := pos + 1; n := n + 1;
                    INSERT INTO dashboard_widgets (dashboard_id, kpi_id, kpi_code, position, viz, created_at)
                    SELECT d_id, id, code, pos, 'TILE', now() FROM kpi_definitions WHERE code = c AND tenant_id = app_tenant_id();
                  END IF;
                END LOOP;
                FOR k IN SELECT id, code FROM kpi_definitions WHERE tenant_id = app_tenant_id() AND module_code = ANY (r.mods) AND code NOT IN (SELECT kpi_code FROM dashboard_widgets WHERE dashboard_id = d_id) ORDER BY code LOOP
                  pos := pos + 1; n := n + 1;
                  INSERT INTO dashboard_widgets (dashboard_id, kpi_id, kpi_code, position, viz, created_at) VALUES (d_id, k.id, k.code, pos, 'TABLE', now());
                END LOOP;
              END LOOP;
              RETURN n;
            END $$
        SQL);

        foreach (DB::table('tenants')->pluck('id') as $t) {
            DB::transaction(function () use ($t) {
                DB::select('SELECT set_config(?, ?, true)', ['app.tenant_id', $t]);
                DB::select('SELECT tab_seed_dashboards()');
            });
        }

        DB::statement(<<<'SQL'
            INSERT INTO role_module_access (tenant_id, role_id, module_code, actions, created_at)
            SELECT r.tenant_id, r.id, 'TAB', 'L', now() FROM roles r
            WHERE r.code IN ('REPARTIDOR', 'OPERARIO_PRODUCCION', 'COMPRAS', 'PRACTICANTE_CONTABLE', 'VISITADOR_CONSIGNACION', 'RRHH')
            ON CONFLICT (tenant_id, role_id, module_code) DO NOTHING
        SQL);
    }

    public function down(): void
    {
        // Conserva los tableros y permisos ya otorgados para no romper enlaces existentes.
    }
};
