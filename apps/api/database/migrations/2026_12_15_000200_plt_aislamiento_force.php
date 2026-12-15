<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// PLT · RN-PLT-01 y RN-PLT-02: aislamiento por empresa en modo FORCE.
//
// Con ENABLE, el dueño de las tablas se salta las políticas: si algo se conectara como dueño por error,
// vería y escribiría los datos de todas las empresas sin que nada avise. Con FORCE, el dueño también queda
// filtrado por app.tenant_id.
//
// Lo que de verdad cruza empresas pasa a hacerse con un rol aparte, aycha_mantenimiento (sin ingreso propio,
// con BYPASSRLS), y solo de forma explícita:
//   - las funciones SECURITY DEFINER que hoy buscan la empresa antes de conocerla (ingreso, token, enlaces
//     públicos, consola, bitácora) pasan a ser de ese rol, así siguen funcionando igual que antes;
//   - el sembrador, el traspaso de RMD y pg_dump entran con SET ROLE / --role (conexión pgsql_mantenimiento).
//
// El rol lo crea un superusuario, una sola vez por servidor (aycha_owner no puede dar BYPASSRLS):
//   CREATE ROLE aycha_mantenimiento NOLOGIN NOSUPERUSER BYPASSRLS NOCREATEDB NOCREATEROLE;
//   GRANT aycha_mantenimiento TO aycha_owner;
//   GRANT aycha_app TO aycha_mantenimiento;
return new class extends Migration
{
    private const ROL = 'aycha_mantenimiento';

    private const ESQUEMAS = ['public', 'audit'];

    public function up(): void
    {
        $this->asegurarRol();
        $rol = self::ROL;

        // Privilegios del rol de mantenimiento: lo que hoy hace el dueño con los datos, sin ser dueño.
        foreach (self::ESQUEMAS as $e) {
            DB::statement("GRANT USAGE, CREATE ON SCHEMA {$e} TO {$rol}");
            DB::statement("GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA {$e} TO {$rol}");
            DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA {$e} GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO {$rol}");
        }
        DB::statement("GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO {$rol}");
        DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON TABLES TO {$rol}");
        // La bitácora es de solo inserción: el rol lee, inserta y la depuración borra lo vencido (sus disparadores siguen mandando).
        DB::statement("GRANT SELECT, INSERT, DELETE ON ALL TABLES IN SCHEMA audit TO {$rol}");
        DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA audit GRANT SELECT, INSERT, DELETE ON TABLES TO {$rol}");

        // Las tablas nuevas quedan en FORCE desde que se crean.
        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION enable_tenant_rls(t regclass) RETURNS void
                LANGUAGE plpgsql
                AS $$
                BEGIN
                    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t);
                    EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', t);
                    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %s', t);
                    EXECUTE format('CREATE POLICY tenant_isolation ON %s USING (tenant_id = app_tenant_id()) WITH CHECK (tenant_id = app_tenant_id())', t);
                END
                $$
        SQL);

        // Todas las que ya tienen RLS (las de empresa y las de la consola) pasan a FORCE.
        foreach ($this->tablasConRls() as $t) {
            DB::statement("ALTER TABLE {$t} FORCE ROW LEVEL SECURITY");
        }

        // Las funciones SECURITY DEFINER del dueño se saltaban RLS por ser del dueño; ahora son del rol de
        // mantenimiento, que lo hace por BYPASSRLS. Mismo comportamiento, sin que el dueño se lo salte.
        foreach ($this->funcionesDelDueno() as $f) {
            DB::statement("ALTER FUNCTION {$f} OWNER TO {$rol}");
        }

        // rls_gaps (la que revisan las pruebas y el despliegue) también avisa de las tablas sin FORCE.
        DB::statement(<<<'SQL'
            CREATE OR REPLACE VIEW rls_gaps AS
                SELECT c.relname AS table_name
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
                JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped
                WHERE c.relkind = 'r' AND NOT (c.relrowsecurity AND c.relforcerowsecurity)
                  AND COALESCE(obj_description(c.oid, 'pg_class'), '') NOT LIKE 'global:%'
        SQL);

        // Revisión completa del aislamiento: debe volver vacía. La usa el comando plt:verificar-aislamiento.
        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION plt_rls_gaps() RETURNS TABLE (objeto text, problema text)
                LANGUAGE sql STABLE
                AS $$
                    -- Tablas con tenant_id sin aislamiento (salvo las globales a propósito, comentadas «global:»).
                    SELECT n.nspname || '.' || c.relname, 'Tiene tenant_id y no tiene RLS'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped
                    WHERE c.relkind = 'r' AND NOT c.relrowsecurity
                      AND COALESCE(obj_description(c.oid, 'pg_class'), '') NOT LIKE 'global:%'
                    UNION ALL
                    -- Tablas con RLS que el dueño todavía se salta.
                    SELECT n.nspname || '.' || c.relname, 'Tiene RLS sin FORCE: el dueño se la salta'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    WHERE c.relkind = 'r' AND c.relrowsecurity AND NOT c.relforcerowsecurity
                    UNION ALL
                    -- Tablas con RLS sin ninguna política: nadie vería nada (o un error de configuración).
                    SELECT n.nspname || '.' || c.relname, 'Tiene RLS y ninguna política'
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname IN ('public', 'audit')
                    WHERE c.relkind = 'r' AND c.relrowsecurity
                      AND NOT EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid = c.oid)
                    UNION ALL
                    -- Funciones SECURITY DEFINER de un rol que obedece RLS: quedarían filtradas por empresa sin
                    -- que se note. Si es a propósito (como las de ALM), su comentario empieza con «rls:».
                    SELECT n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
                           'Función SECURITY DEFINER de ' || r.rolname || ', que no se salta RLS'
                    FROM pg_proc p
                    JOIN pg_namespace n ON n.oid = p.pronamespace AND n.nspname IN ('public', 'audit')
                    JOIN pg_roles r ON r.oid = p.proowner
                    WHERE p.prosecdef AND NOT r.rolbypassrls AND NOT r.rolsuper
                      AND r.rolname <> 'aycha_alm_inventario'
                      AND COALESCE(obj_description(p.oid, 'pg_proc'), '') NOT LIKE 'rls:%'
                    UNION ALL
                    -- La app nunca debe poder saltarse el aislamiento.
                    SELECT 'rol ' || r.rolname, 'La app entra con un rol que se salta RLS'
                    FROM pg_roles r
                    WHERE r.rolname = 'aycha_app' AND (r.rolbypassrls OR r.rolsuper)
                $$
        SQL);
        DB::statement('GRANT EXECUTE ON FUNCTION plt_rls_gaps() TO aycha_app');
    }

    public function down(): void
    {
        DB::statement('DROP FUNCTION IF EXISTS plt_rls_gaps()');
        DB::statement(<<<'SQL'
            CREATE OR REPLACE VIEW rls_gaps AS
                SELECT c.relname AS table_name
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
                JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped
                WHERE c.relkind = 'r' AND NOT c.relrowsecurity
                  AND COALESCE(obj_description(c.oid, 'pg_class'), '') NOT LIKE 'global:%'
        SQL);
        $rol = self::ROL;
        foreach (DB::select("SELECT p.oid::regprocedure::text AS f FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
            WHERE n.nspname IN ('public', 'audit') AND p.prosecdef AND pg_get_userbyid(p.proowner) = ?", [$rol]) as $x) {
            DB::statement("ALTER FUNCTION {$x->f} OWNER TO CURRENT_USER");
        }
        foreach ($this->tablasConRls() as $t) {
            DB::statement("ALTER TABLE {$t} NO FORCE ROW LEVEL SECURITY");
        }
        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION enable_tenant_rls(t regclass) RETURNS void
                LANGUAGE plpgsql
                AS $$
                BEGIN
                    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t);
                    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %s', t);
                    EXECUTE format('CREATE POLICY tenant_isolation ON %s USING (tenant_id = app_tenant_id()) WITH CHECK (tenant_id = app_tenant_id())', t);
                END
                $$
        SQL);
        foreach (self::ESQUEMAS as $e) {
            DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA {$e} REVOKE ALL ON TABLES FROM {$rol}");
            DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA {$e} REVOKE ALL ON SEQUENCES FROM {$rol}");
            DB::statement("REVOKE ALL ON ALL TABLES IN SCHEMA {$e} FROM {$rol}");
            DB::statement("REVOKE ALL ON ALL SEQUENCES IN SCHEMA {$e} FROM {$rol}");
            DB::statement("REVOKE CREATE ON SCHEMA {$e} FROM {$rol}");
        }
    }

    /** El rol tiene que existir y el dueño tiene que poder usarlo. Si falta, se dice qué correr y no se cambia nada. */
    private function asegurarRol(): void
    {
        $rol = self::ROL;
        $existe = DB::selectOne('SELECT rolbypassrls FROM pg_roles WHERE rolname = ?', [$rol]);
        $super = (bool) DB::selectOne('SELECT rolsuper FROM pg_roles WHERE rolname = current_user')->rolsuper;
        if (! $existe && $super) {
            DB::statement("CREATE ROLE {$rol} NOLOGIN NOSUPERUSER BYPASSRLS NOCREATEDB NOCREATEROLE");
            DB::statement("GRANT aycha_app TO {$rol}");
            $existe = DB::selectOne('SELECT rolbypassrls FROM pg_roles WHERE rolname = ?', [$rol]);
        }
        $miembro = $existe && DB::selectOne("SELECT pg_has_role(current_user, ?, 'MEMBER') AS ok", [$rol])->ok;
        if (! $miembro && $existe && $super) {
            DB::statement("GRANT {$rol} TO CURRENT_USER");
            $miembro = true;
        }
        if (! $existe || ! $existe->rolbypassrls || ! $miembro) {
            throw new RuntimeException("Falta el rol {$rol} (o no tiene BYPASSRLS, o el dueño no es miembro). "
                ."Un superusuario debe correr una vez:\n"
                ."  CREATE ROLE {$rol} NOLOGIN NOSUPERUSER BYPASSRLS NOCREATEDB NOCREATEROLE;\n"
                ."  GRANT {$rol} TO ".DB::selectOne('SELECT current_user AS u')->u.";\n"
                ."  GRANT aycha_app TO {$rol};");
        }
    }

    /** @return list<string> */
    private function tablasConRls(): array
    {
        return array_map(fn ($x) => $x->t, DB::select("SELECT format('%I.%I', n.nspname, c.relname) AS t FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname IN ('public', 'audit') AND c.relkind = 'r' AND c.relrowsecurity ORDER BY 1"));
    }

    /** @return list<string> */
    private function funcionesDelDueno(): array
    {
        return array_map(fn ($x) => $x->f, DB::select("SELECT p.oid::regprocedure::text AS f FROM pg_proc p
            JOIN pg_namespace n ON n.oid = p.pronamespace
            WHERE n.nspname IN ('public', 'audit') AND p.prosecdef AND pg_get_userbyid(p.proowner) = current_user ORDER BY 1"));
    }
};
