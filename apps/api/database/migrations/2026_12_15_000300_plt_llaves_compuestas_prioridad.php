<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// PLT · RN-PLT-01 y RN-PLT-02: llaves foráneas compuestas (tenant_id, x_id).
//
// Con una llave simple, una fila podía apuntar a la fila de otra empresa y la base no lo impedía: solo lo evitaba
// que la consulta pasara por RLS. Con la compuesta, la base exige que las dos filas sean de la misma empresa.
//
// enable_tenant_fks(tabla) agrega, por cada llave simple de la tabla hacia otra tabla con tenant_id:
//   - en la tabla destino, UNIQUE (tenant_id, columna) si no lo tiene (la columna ya es única, así que no cambia nada);
//   - la llave (tenant_id, columna) → destino (tenant_id, columna), con la misma acción al borrar
//     (SET NULL solo deja en blanco la columna, nunca tenant_id). Se crea NOT VALID y se valida enseguida.
// La llave simple se conserva: los procesos que leen las llaves (p. ej. el traspaso de RMD) siguen igual.
//
// Esta tanda cubre lo que más daño haría cruzado entre empresas: comprobantes y guías, pedidos, almacén y cobros.
// Antes de escribirla se revisó, solo leyendo, que en la base local y en el servidor no hubiera ninguna fila
// apuntando a otra empresa (0 en las 1.196 llaves).
return new class extends Migration
{
    private const TABLAS = [
        // Comprobantes y guías (FAC)
        'sales_documents', 'sales_document_lines', 'dispatch_guides', 'dispatch_guide_lines',
        // Pedidos (PED)
        'sales_orders', 'sales_order_lines', 'sales_order_status_history', 'order_discount_approvals',
        'order_reschedules', 'order_weight_notices',
        // Almacén (ALM)
        'stock_movements', 'stock_balances', 'stock_reservations', 'stock_transfers', 'stock_transfer_lines',
        'stock_receipts', 'stock_receipt_lines', 'stock_counts', 'stock_count_lines', 'stock_waste_records', 'stock_expiry_alerts',
        // Cobros y caja
        'payments', 'payment_allocations', 'payment_promises', 'collection_reminders', 'cash_transfers',
    ];

    public function up(): void
    {
        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION enable_tenant_fks(t regclass) RETURNS integer
                LANGUAGE plpgsql
                AS $$
                DECLARE
                    k record;
                    hechas integer := 0;
                    unico text;
                    nombre text;
                    al_borrar text;
                    al_cambiar text;
                BEGIN
                    FOR k IN
                        SELECT con.oid, con.conname, con.confrelid::regclass AS destino, a.attname AS col, pk.attname AS ref,
                               con.confdeltype, con.confupdtype, con.condeferrable, con.condeferred, d.relname AS destino_nombre
                        FROM pg_constraint con
                        JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = con.conkey[1]
                        JOIN pg_attribute pk ON pk.attrelid = con.confrelid AND pk.attnum = con.confkey[1]
                        JOIN pg_class d ON d.oid = con.confrelid
                        WHERE con.conrelid = t AND con.contype = 'f' AND array_length(con.conkey, 1) = 1 AND a.attname <> 'tenant_id'
                          AND EXISTS (SELECT 1 FROM pg_attribute x WHERE x.attrelid = con.conrelid AND x.attname = 'tenant_id' AND NOT x.attisdropped)
                          AND EXISTS (SELECT 1 FROM pg_attribute x WHERE x.attrelid = con.confrelid AND x.attname = 'tenant_id' AND NOT x.attisdropped)
                          -- La compuesta todavía no está.
                          AND NOT EXISTS (
                              SELECT 1 FROM pg_constraint c2
                              JOIN pg_attribute t2 ON t2.attrelid = c2.conrelid AND t2.attname = 'tenant_id'
                              WHERE c2.conrelid = con.conrelid AND c2.confrelid = con.confrelid AND c2.contype = 'f'
                                AND array_length(c2.conkey, 1) = 2 AND c2.conkey @> ARRAY[con.conkey[1], t2.attnum])
                    LOOP
                        -- UNIQUE (tenant_id, columna) en el destino, si todavía no hay un índice único con esas dos columnas.
                        IF NOT EXISTS (
                            SELECT 1 FROM pg_index i
                            WHERE i.indrelid = k.destino AND i.indisunique AND i.indpred IS NULL AND i.indexprs IS NULL AND i.indnkeyatts = 2
                              AND (SELECT array_agg(att.attname::text ORDER BY att.attname) FROM pg_attribute att
                                   WHERE att.attrelid = k.destino AND att.attnum = ANY (i.indkey::int2[])) = (SELECT array_agg(x ORDER BY x) FROM unnest(ARRAY['tenant_id', k.ref::text]) x)
                        ) THEN
                            unico := 'uk_tn_' || substr(md5(k.destino::text || '.' || k.ref), 1, 8) || '_' || left(k.destino_nombre, 40);
                            EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I UNIQUE (tenant_id, %I)', k.destino, unico, k.ref);
                            EXECUTE format('COMMENT ON CONSTRAINT %I ON %s IS %L', unico, k.destino, 'tenant_uk: para las llaves compuestas');
                        END IF;

                        al_borrar := CASE k.confdeltype WHEN 'c' THEN 'CASCADE' WHEN 'r' THEN 'RESTRICT'
                            WHEN 'n' THEN format('SET NULL (%I)', k.col) WHEN 'd' THEN format('SET DEFAULT (%I)', k.col) ELSE 'NO ACTION' END;
                        al_cambiar := CASE k.confupdtype WHEN 'c' THEN 'CASCADE' WHEN 'r' THEN 'RESTRICT' ELSE 'NO ACTION' END;
                        nombre := left(k.conname, 57) || '_tn';
                        EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I FOREIGN KEY (tenant_id, %I) REFERENCES %s (tenant_id, %I) ON DELETE %s ON UPDATE %s %s NOT VALID',
                            t, nombre, k.col, k.destino, k.ref, al_borrar, al_cambiar,
                            CASE WHEN k.condeferrable THEN 'DEFERRABLE' || CASE WHEN k.condeferred THEN ' INITIALLY DEFERRED' ELSE '' END ELSE '' END);
                        EXECUTE format('COMMENT ON CONSTRAINT %I ON %s IS %L', nombre, t, 'tenant_fk: ' || k.conname);
                        EXECUTE format('ALTER TABLE %s VALIDATE CONSTRAINT %I', t, nombre);
                        hechas := hechas + 1;
                    END LOOP;
                    RETURN hechas;
                END
                $$
        SQL);

        foreach (self::TABLAS as $t) {
            if (DB::selectOne('SELECT to_regclass(?) AS r', ["public.{$t}"])->r) {
                DB::select('SELECT enable_tenant_fks(?::regclass)', [$t]);
            }
        }
    }

    public function down(): void
    {
        foreach (self::TABLAS as $t) {
            foreach (DB::select("SELECT conname FROM pg_constraint WHERE conrelid = to_regclass(?) AND contype = 'f'
                AND obj_description(oid, 'pg_constraint') LIKE 'tenant_fk:%'", ["public.{$t}"]) as $c) {
                DB::statement(sprintf('ALTER TABLE %s DROP CONSTRAINT %s', $t, '"'.$c->conname.'"'));
            }
        }
        // Los UNIQUE que ya no usa ninguna llave compuesta.
        foreach (DB::select("SELECT c.conrelid::regclass::text AS tabla, c.conname FROM pg_constraint c
            WHERE c.contype = 'u' AND obj_description(c.oid, 'pg_constraint') LIKE 'tenant_uk:%'
              AND NOT EXISTS (SELECT 1 FROM pg_constraint f WHERE f.contype = 'f' AND f.conindid = c.conindid)") as $u) {
            DB::statement(sprintf('ALTER TABLE %s DROP CONSTRAINT %s', $u->tabla, '"'.$u->conname.'"'));
        }
        DB::statement('DROP FUNCTION IF EXISTS enable_tenant_fks(regclass)');
    }
};
