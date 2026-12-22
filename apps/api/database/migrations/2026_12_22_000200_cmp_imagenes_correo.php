<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * CMP · imágenes del constructor de correos (paquete de gerencia del 19/12/2026, documento 01, cambio 2).
 *  - email_images: las imágenes que se suben al armar una plantilla (PNG, JPG o GIF de hasta 2 MB, comprobadas como
 *    imagen). El programa de correo del cliente las pide sin sesión, así que se sirven por un enlace público con un
 *    token de 40 caracteres; la ruta del archivo nunca sale.
 *  - cmp_imagen_tenant(token): devuelve solo la empresa del token, para abrirla sin sesión (como cmp_baja_tenant).
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE TABLE IF NOT EXISTS email_images (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id uuid NOT NULL DEFAULT app_tenant_id() REFERENCES tenants (id) ON DELETE RESTRICT,
                brand_id uuid NOT NULL REFERENCES brands (id) ON DELETE CASCADE,
                token varchar(40) NOT NULL CONSTRAINT email_images_token CHECK (token ~ '^[A-Za-z0-9]{40}$'),
                storage_key varchar(500) NOT NULL,
                mime varchar(20) NOT NULL CONSTRAINT email_images_tipo CHECK (mime IN ('image/png', 'image/jpeg', 'image/gif')),
                size_bytes integer NOT NULL CHECK (size_bytes > 0),
                width integer NOT NULL CHECK (width > 0),
                height integer NOT NULL CHECK (height > 0),
                name varchar(120) NOT NULL,
                created_by uuid REFERENCES users (id) ON DELETE SET NULL,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz
            )");
        DB::statement('CREATE UNIQUE INDEX IF NOT EXISTS email_images_token_unico ON email_images (token)');
        DB::statement('CREATE INDEX IF NOT EXISTS email_images_marca ON email_images (tenant_id, brand_id, created_at DESC)');
        DB::statement("SELECT enable_tenant_rls('email_images')");
        DB::select("SELECT enable_tenant_fks('email_images'::regclass)");

        DB::statement(<<<'SQL'
            CREATE OR REPLACE FUNCTION cmp_imagen_tenant(p_token text) RETURNS uuid
                LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
                AS $$
                    SELECT i.tenant_id FROM email_images i JOIN tenants t ON t.id = i.tenant_id
                     WHERE t.status = 'ACTIVE' AND i.token = p_token
                     LIMIT 1
                $$
        SQL);
        DB::statement('REVOKE ALL ON FUNCTION cmp_imagen_tenant(text) FROM PUBLIC');
        DB::statement('GRANT EXECUTE ON FUNCTION cmp_imagen_tenant(text) TO aycha_app');
        if (DB::selectOne("SELECT 1 AS si FROM pg_roles WHERE rolname = 'aycha_mantenimiento'")) {
            DB::statement('ALTER FUNCTION cmp_imagen_tenant(text) OWNER TO aycha_mantenimiento');
        }
    }

    public function down(): void
    {
        DB::statement('DROP FUNCTION IF EXISTS cmp_imagen_tenant(text)');
        DB::statement('DROP TABLE IF EXISTS email_images');
    }
};
