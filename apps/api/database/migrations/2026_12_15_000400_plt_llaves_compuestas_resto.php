<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// PLT · RN-PLT-01 y RN-PLT-02: llaves compuestas (tenant_id, x_id) en todas las demás tablas de empresa, con la misma
// función de la tanda anterior (enable_tenant_fks). Se hace por módulo (prefijo de la tabla) para que, si una falla,
// el mensaje diga dónde. Desde aquí plt_rls_gaps() también avisa de una llave entre tablas de empresa sin tenant_id.
return new class extends Migration
{
    /** Las de 2026_12_15_000300 (comprobantes, pedidos, almacén y cobros): su down() las quita. */
    private const PRIORIDAD = [
        'sales_documents', 'sales_document_lines', 'dispatch_guides', 'dispatch_guide_lines',
        'sales_orders', 'sales_order_lines', 'sales_order_status_history', 'order_discount_approvals',
        'order_reschedules', 'order_weight_notices',
        'stock_movements', 'stock_balances', 'stock_reservations', 'stock_transfers', 'stock_transfer_lines',
        'stock_receipts', 'stock_receipt_lines', 'stock_counts', 'stock_count_lines', 'stock_waste_records', 'stock_expiry_alerts',
        'payments', 'payment_allocations', 'payment_promises', 'collection_reminders', 'cash_transfers',
    ];

    public function up(): void
    {
        $tablas = array_map(fn ($x) => $x->t, DB::select("SELECT c.relname AS t FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
            JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped
            WHERE c.relkind = 'r' ORDER BY 1"));
        foreach ($tablas as $t) {
            try {
                DB::select('SELECT enable_tenant_fks(?::regclass)', [$t]);
            } catch (\Throwable $e) {
                throw new RuntimeException("Llaves compuestas de «{$t}»: ".$e->getMessage(), 0, $e);
            }
        }

        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION plt_rls_gaps() RETURNS TABLE (objeto text, problema text)
                LANGUAGE sql STABLE
                AS $$
                    SELECT n.nspname || '.' || c.relname, 'Tiene tenant_id y no tiene RLS'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped
                    WHERE c.relkind = 'r' AND NOT c.relrowsecurity
                      AND COALESCE(obj_description(c.oid, 'pg_class'), '') NOT LIKE 'global:%'
                    UNION ALL
                    SELECT n.nspname || '.' || c.relname, 'Tiene RLS sin FORCE: el dueño se la salta'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    WHERE c.relkind = 'r' AND c.relrowsecurity AND NOT c.relforcerowsecurity
                    UNION ALL
                    SELECT n.nspname || '.' || c.relname, 'Tiene RLS y ninguna política'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    WHERE c.relkind = 'r' AND c.relrowsecurity
                      AND NOT EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid = c.oid)
                    UNION ALL
                    SELECT n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
                           'Función SECURITY DEFINER de ' || r.rolname || ', que no se salta RLS'
                    FROM pg_proc p
                    JOIN pg_namespace n ON n.oid = p.pronamespace AND n.nspname IN ('public', 'audit')
                    JOIN pg_roles r ON r.oid = p.proowner
                    WHERE p.prosecdef AND NOT r.rolbypassrls AND NOT r.rolsuper
                      AND r.rolname <> 'aycha_alm_inventario'
                      AND COALESCE(obj_description(p.oid, 'pg_proc'), '') NOT LIKE 'rls:%'
                    UNION ALL
                    SELECT 'rol ' || r.rolname, 'La app entra con un rol que se salta RLS'
                    FROM pg_roles r
                    WHERE r.rolname = 'aycha_app' AND (r.rolbypassrls OR r.rolsuper)
                    UNION ALL
                    -- Llave simple entre dos tablas de empresa sin su compuesta: se arregla con SELECT enable_tenant_fks('tabla').
                    SELECT ch.relname || '.' || a.attname || ' → ' || pa.relname, 'Llave sin tenant_id: puede apuntar a otra empresa'
                    FROM pg_constraint con
                    JOIN pg_class ch ON ch.oid = con.conrelid JOIN pg_namespace nch ON nch.oid = ch.relnamespace AND nch.nspname = 'public'
                    JOIN pg_class pa ON pa.oid = con.confrelid
                    JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = con.conkey[1]
                    WHERE con.contype = 'f' AND array_length(con.conkey, 1) = 1 AND a.attname <> 'tenant_id'
                      AND EXISTS (SELECT 1 FROM pg_attribute x WHERE x.attrelid = con.conrelid AND x.attname = 'tenant_id' AND NOT x.attisdropped)
                      AND EXISTS (SELECT 1 FROM pg_attribute x WHERE x.attrelid = con.confrelid AND x.attname = 'tenant_id' AND NOT x.attisdropped)
                      AND NOT EXISTS (
                          SELECT 1 FROM pg_constraint c2
                          JOIN pg_attribute t2 ON t2.attrelid = c2.conrelid AND t2.attname = 'tenant_id'
                          WHERE c2.conrelid = con.conrelid AND c2.confrelid = con.confrelid AND c2.contype = 'f'
                            AND array_length(c2.conkey, 1) = 2 AND c2.conkey @> ARRAY[con.conkey[1], t2.attnum])
                $$
        SQL);
    }

    public function down(): void
    {
        // Se quitan las llaves compuestas de esta tanda (las de la tanda anterior quedan) y los UNIQUE que ya nadie usa.
        foreach (DB::select("SELECT conrelid::regclass::text AS tabla, conname FROM pg_constraint WHERE contype = 'f'
            AND obj_description(oid, 'pg_constraint') LIKE 'tenant_fk:%'") as $c) {
            if (! in_array(trim($c->tabla, '"'), self::PRIORIDAD, true)) {
                DB::statement(sprintf('ALTER TABLE %s DROP CONSTRAINT %s', $c->tabla, '"'.$c->conname.'"'));
            }
        }
        foreach (DB::select("SELECT c.conrelid::regclass::text AS tabla, c.conname FROM pg_constraint c
            WHERE c.contype = 'u' AND obj_description(c.oid, 'pg_constraint') LIKE 'tenant_uk:%'
              AND NOT EXISTS (SELECT 1 FROM pg_constraint f WHERE f.contype = 'f' AND f.conindid = c.conindid)") as $u) {
            DB::statement(sprintf('ALTER TABLE %s DROP CONSTRAINT %s', $u->tabla, '"'.$u->conname.'"'));
        }
        // plt_rls_gaps() vuelve a la versión sin la revisión de llaves.
        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION plt_rls_gaps() RETURNS TABLE (objeto text, problema text)
                LANGUAGE sql STABLE
                AS $$
                    SELECT n.nspname || '.' || c.relname, 'Tiene tenant_id y no tiene RLS'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped
                    WHERE c.relkind = 'r' AND NOT c.relrowsecurity
                      AND COALESCE(obj_description(c.oid, 'pg_class'), '') NOT LIKE 'global:%'
                    UNION ALL
                    SELECT n.nspname || '.' || c.relname, 'Tiene RLS sin FORCE: el dueño se la salta'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    WHERE c.relkind = 'r' AND c.relrowsecurity AND NOT c.relforcerowsecurity
                    UNION ALL
                    SELECT n.nspname || '.' || c.relname, 'Tiene RLS y ninguna política'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    WHERE c.relkind = 'r' AND c.relrowsecurity
                      AND NOT EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid = c.oid)
                    UNION ALL
                    SELECT n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
                           'Función SECURITY DEFINER de ' || r.rolname || ', que no se salta RLS'
                    FROM pg_proc p
                    JOIN pg_namespace n ON n.oid = p.pronamespace AND n.nspname IN ('public', 'audit')
                    JOIN pg_roles r ON r.oid = p.proowner
                    WHERE p.prosecdef AND NOT r.rolbypassrls AND NOT r.rolsuper
                      AND r.rolname <> 'aycha_alm_inventario'
                      AND COALESCE(obj_description(p.oid, 'pg_proc'), '') NOT LIKE 'rls:%'
                    UNION ALL
                    SELECT 'rol ' || r.rolname, 'La app entra con un rol que se salta RLS'
                    FROM pg_roles r
                    WHERE r.rolname = 'aycha_app' AND (r.rolbypassrls OR r.rolsuper)
                $$
        SQL);
    }
};
