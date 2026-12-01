<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Blog de la página de GestionCarnica (landing) y boletín, como en erp-saas: son de la plataforma, no de una empresa.
 * Los escribe la consola (/consola/blog) y la página los lee publicados en /blog. Las empresas no los ven: no hay rutas
 * de la app que los expongan, y los cambios quedan en la bitácora de la consola.
 *  - blog_posts: artículo con resumen, categoría, portada, texto (HTML limpio), autor, preguntas frecuentes, SEO,
 *    destacado y estado (borrador o publicado; con fecha futura queda programado).
 *  - newsletter_subscribers: suscriptores con su consentimiento y su enlace de baja.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TABLE IF NOT EXISTS blog_posts (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                slug varchar(120) NOT NULL,
                title varchar(160) NOT NULL,
                excerpt varchar(300) NOT NULL DEFAULT '',
                category varchar(40),
                cover_image varchar(120),
                cover_alt varchar(200),
                body_html text NOT NULL DEFAULT '',
                author_name varchar(120),
                author_role varchar(120),
                faqs jsonb NOT NULL DEFAULT '[]'::jsonb,
                seo_title varchar(70),
                seo_description varchar(170),
                featured boolean NOT NULL DEFAULT false,
                reading_minutes smallint NOT NULL DEFAULT 1,
                status varchar(12) NOT NULL DEFAULT 'DRAFT',
                published_at timestamptz,
                lock_version integer NOT NULL DEFAULT 0,
                created_by uuid,
                updated_by uuid,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz NOT NULL DEFAULT now(),
                CONSTRAINT blog_posts_slug_unique UNIQUE (slug),
                CONSTRAINT blog_posts_slug_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
                CONSTRAINT blog_posts_title_check CHECK (btrim(title) <> ''),
                CONSTRAINT blog_posts_status_check CHECK (status IN ('DRAFT', 'PUBLISHED')),
                CONSTRAINT blog_posts_published_check CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL),
                CONSTRAINT blog_posts_cover_check CHECK (cover_image IS NULL OR cover_image ~ '^[0-9a-f-]{36}\.(webp|jpg|png)$'),
                CONSTRAINT blog_posts_reading_check CHECK (reading_minutes BETWEEN 1 AND 240),
                CONSTRAINT blog_posts_faqs_check CHECK (jsonb_typeof(faqs) = 'array')
            );
            CREATE INDEX IF NOT EXISTS blog_posts_publicados ON blog_posts (status, published_at DESC);

            CREATE TABLE IF NOT EXISTS newsletter_subscribers (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                email varchar(255) NOT NULL,
                consent_text text NOT NULL,
                consent_at timestamptz NOT NULL DEFAULT now(),
                unsubscribe_token varchar(64) NOT NULL,
                unsubscribed_at timestamptz,
                source varchar(40) NOT NULL DEFAULT 'blog',
                created_at timestamptz NOT NULL DEFAULT now(),
                CONSTRAINT newsletter_email_lower CHECK (email = lower(email) AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
                CONSTRAINT newsletter_email_unique UNIQUE (email),
                CONSTRAINT newsletter_token_unique UNIQUE (unsubscribe_token)
            );
            REVOKE TRUNCATE ON blog_posts, newsletter_subscribers FROM aycha_app;
            REVOKE DELETE ON newsletter_subscribers FROM aycha_app;

            -- Tres artículos de ejemplo como borradores (no se publican solos).
            INSERT INTO blog_posts (slug, title, excerpt, category, body_html, reading_minutes, status) VALUES
              ('como-medir-las-mermas-de-tu-carniceria',
               'Cómo medir las mermas de tu carnicería sin hojas de cálculo',
               'Rendimiento por corte, despiece y merma real frente a la estándar: qué medir cada semana y cómo actuar.',
               'Mermas', '<p>Borrador de ejemplo: escribe aquí el artículo.</p>', 6, 'DRAFT'),
              ('delivery-de-carnes-cadena-de-frio',
               'Delivery de carnes: cómo cuidar la cadena de frío hasta la puerta',
               'Franjas, rutas, bolsas con frío y prueba de entrega: lo que reduce los reclamos en el reparto.',
               'Reparto', '<p>Borrador de ejemplo: escribe aquí el artículo.</p>', 5, 'DRAFT'),
              ('boleta-electronica-para-carnicerias',
               'Boleta electrónica para carnicerías: lo que pide SUNAT',
               'Venta por kilo, notas de crédito por peso y envío al OSE: guía práctica para no tener observaciones.',
               'Facturación', '<p>Borrador de ejemplo: escribe aquí el artículo.</p>', 7, 'DRAFT')
            ON CONFLICT (slug) DO NOTHING;
            SQL);
    }

    public function down(): void
    {
        DB::unprepared('DROP TABLE IF EXISTS newsletter_subscribers; DROP TABLE IF EXISTS blog_posts;');
    }
};
