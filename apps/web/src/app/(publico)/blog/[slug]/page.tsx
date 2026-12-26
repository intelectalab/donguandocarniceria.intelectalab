import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { MarcoPublico } from "@/components/landing/MarcoPublico";
import { Banda, Boton, ENLACE, Pregunta } from "@/components/landing/piezas";
import { Boletin } from "@/components/blog/Boletin";
import { TarjetaArticulo } from "@/components/blog/Tarjeta";
import { articulo, conIndice, fechaLarga } from "@/modulos/blog/publico";
import "@/components/blog/articulo.css";
import { IMAGEN_COMPARTIR } from "@/lib/sitio";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const a = await articulo((await params).slug);
  if (!a) return { title: "Artículo no encontrado · GestionCarnica", robots: { index: false } };
  return {
    title: `${a.seo_title} · GestionCarnica`, description: a.seo_description, alternates: { canonical: `/blog/${a.slug}` },
    openGraph: { type: "article", title: a.seo_title, description: a.seo_description, publishedTime: a.published_at, images: a.cover ? [a.cover] : [IMAGEN_COMPARTIR] },
  };
}

/** JSON para buscadores dentro de <script>: sin «<» que pueda cerrar la etiqueta. */
const ld = (x: unknown) => JSON.stringify(x).replace(/</g, "\\u003c");

/** Artículo del blog: índice, llamado a la mitad, autor, compartir, preguntas frecuentes, boletín y relacionados. */
export default async function PaginaArticulo({ params }: Params) {
  const a = await articulo((await params).slug);
  if (!a) notFound();
  const h = await headers();
  const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host") ?? "gestioncarnica.com"}`;
  const url = `${origen}/blog/${a.slug}`;
  const { html, indice } = conIndice(a.body_html);
  // El llamado va antes del subtítulo de la mitad (si el artículo tiene al menos tres).
  const corte = indice.length >= 3 ? html.indexOf(`<h2 id="${indice[Math.floor(indice.length / 2)].id}"`) : -1;
  const [antes, despues] = corte > 0 ? [html.slice(0, corte), html.slice(corte)] : [html, ""];
  const compartir = [
    ["WhatsApp", `https://wa.me/?text=${encodeURIComponent(`${a.title} ${url}`)}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`],
  ];
  const datos = [
    { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.seo_description, datePublished: a.published_at, mainEntityOfPage: url,
      image: a.cover ? `${origen}${a.cover}` : undefined, author: a.author ? { "@type": "Person", name: a.author } : { "@type": "Organization", name: "GestionCarnica" },
      publisher: { "@type": "Organization", name: "GestionCarnica" } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: origen }, { "@type": "ListItem", position: 2, name: "Blog", item: `${origen}/blog` },
      { "@type": "ListItem", position: 3, name: a.title, item: url }] },
    ...(a.faqs.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: a.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : []),
  ];

  return (
    <MarcoPublico actual="blog">
      {datos.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(x) }} />)}
      <main>
        <header className="mx-auto max-w-[820px] px-5 pt-11 sm:px-7">
          <nav aria-label="Ruta" className="mb-4">
            <Link href="/blog" className={ENLACE}>Blog</Link>
            {a.category && <span className="text-muted"> / <Link href={`/blog?categoria=${encodeURIComponent(a.category)}`} className="underline-offset-4 hover:underline">{a.category}</Link></span>}
          </nav>
          <h1 className="font-display text-[clamp(40px,5vw,66px)] leading-none font-extrabold text-balance">{a.title}</h1>
          <p className="mt-4 text-[20px] text-muted">{a.excerpt}</p>
          <p className="mt-4 text-muted">
            {a.author && <><strong className="font-semibold text-ink">{a.author}</strong>{a.author_role ? `, ${a.author_role}` : ""}. </>}
            {fechaLarga(a.published_at)}, {a.reading_minutes} {a.reading_minutes === 1 ? "minuto" : "minutos"} de lectura
          </p>
        </header>
        {a.cover && (
          <div className="mx-auto mt-8 max-w-[1100px] px-5 sm:px-7">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.cover} alt={a.cover_alt ?? ""} className="block h-[260px] w-full rounded-lg object-cover sm:h-[460px]" />
          </div>
        )}

        <article className="mx-auto max-w-[776px] px-5 pt-10 pb-16 sm:px-7">
          {indice.length >= 2 && (
            <nav aria-label="En este artículo" className="mb-9 border-y border-line py-4">
              <p className="mb-1 font-bold">En este artículo</p>
              <ol>{indice.map((x) => <li key={x.id}><a href={`#${x.id}`} className="inline-block py-1 text-primary underline-offset-4 hover:underline">{x.texto}</a></li>)}</ol>
            </nav>
          )}
          <div className="articulo" dangerouslySetInnerHTML={{ __html: antes }} />
          {despues && (
            <aside className="my-10 rounded-lg bg-[var(--cabecera-web)] p-7 text-white">
              <p className="font-display text-[29px] leading-tight font-bold">¿Quieres verlo funcionando en tu negocio?</p>
              <p className="mt-1.5 mb-5 text-[#fff4e6]">Prueba GestionCarnica con tus productos y tu equipo. Sin tarjeta.</p>
              <Boton href="/registro">Pruébalo gratis</Boton>
            </aside>
          )}
          {despues && <div className="articulo" dangerouslySetInnerHTML={{ __html: despues }} />}

          <p className="mt-10 flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-5">
            <span className="font-bold">Compartir en</span>
            {compartir.map(([nombre, href]) => <a key={nombre} href={href} target="_blank" rel="noopener noreferrer" className={ENLACE}>{nombre}</a>)}
          </p>

          {a.faqs.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-4 font-display text-[36px] leading-tight font-extrabold">Preguntas frecuentes</h2>
              {a.faqs.map((f, i) => <Pregunta key={i} p={f.q} r={f.a} />)}
            </section>
          )}
        </article>

        <Banda className="grid gap-14 pt-0 pb-20">
          {a.relacionados.length > 0 && (
            <section>
              <h2 className="mb-7 font-display text-[40px] leading-tight font-extrabold">Sigue leyendo</h2>
              <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{a.relacionados.map((r) => <TarjetaArticulo key={r.slug} a={r} />)}</div>
            </section>
          )}
          <Boletin origen="articulo" />
        </Banda>
      </main>
    </MarcoPublico>
  );
}
