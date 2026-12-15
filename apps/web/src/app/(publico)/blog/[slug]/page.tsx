import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Share2 } from "lucide-react";
import { MarcoPublico } from "@/components/landing/MarcoPublico";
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
      <main className="mx-auto max-w-[1200px] px-4 pt-10 pb-16 sm:px-6">
        <nav aria-label="Ruta" className="text-[13px] text-muted">
          <Link href="/" className="hover:text-primary">Inicio</Link> <span aria-hidden="true">/</span> <Link href="/blog" className="hover:text-primary">Blog</Link>
          {a.category && <> <span aria-hidden="true">/</span> <Link href={`/blog?categoria=${encodeURIComponent(a.category)}`} className="hover:text-primary">{a.category}</Link></>}
        </nav>
        <header className="mx-auto mt-6 max-w-[780px] text-center">
          {a.category && <span className="rounded-full bg-primary-soft px-3 py-1 text-[12.5px] font-semibold text-primary">{a.category}</span>}
          <h1 className="mt-4 font-display text-[32px] font-bold leading-tight text-ink sm:text-[44px]">{a.title}</h1>
          <p className="mt-4 text-[17px] text-muted">{a.excerpt}</p>
          <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13.5px] text-muted">
            {a.author && <span><strong className="font-semibold text-ink">{a.author}</strong>{a.author_role ? ` · ${a.author_role}` : ""}</span>}
            <span>{fechaLarga(a.published_at)}</span>
            <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden="true" /> {a.reading_minutes} min de lectura</span>
          </p>
        </header>
        {a.cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={a.cover} alt={a.cover_alt ?? ""} className="mx-auto mt-8 aspect-[16/8] w-full max-w-[1000px] rounded-2xl object-cover" />
        )}

        <div className={`mx-auto mt-10 grid max-w-[1000px] gap-10 ${indice.length >= 2 ? "lg:grid-cols-[220px_minmax(0,1fr)]" : ""}`}>
          {indice.length >= 2 && (
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <nav aria-label="En este artículo" className="rounded-xl border border-line bg-surface p-4">
                <p className="text-[12px] font-semibold tracking-[.08em] text-muted uppercase">En este artículo</p>
                <ol className="mt-3 grid gap-2 text-[14px]">
                  {indice.map((x) => <li key={x.id}><a href={`#${x.id}`} className="text-ink/85 hover:text-primary">{x.texto}</a></li>)}
                </ol>
              </nav>
            </aside>
          )}
          <article className="min-w-0">
            <div className="articulo" dangerouslySetInnerHTML={{ __html: antes }} />
            {despues && (
              <aside className="my-10 flex flex-col items-start gap-4 rounded-2xl bg-[#6e1423] p-6 text-white sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-[20px] font-bold">¿Quieres verlo funcionando en tu negocio?</p>
                  <p className="mt-1 text-[14.5px] text-white/80">Prueba GestionCarnica 14 días con tus productos y tu equipo. Sin tarjeta.</p>
                </div>
                <Link href="/registro" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gold px-5 py-3 text-[15px] font-semibold text-[#3b2a06] hover:brightness-105">Empezar prueba gratis <ArrowRight size={16} aria-hidden="true" /></Link>
              </aside>
            )}
            {despues && <div className="articulo" dangerouslySetInnerHTML={{ __html: despues }} />}

            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-line pt-6">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink"><Share2 size={16} aria-hidden="true" /> Compartir:</span>
              {compartir.map(([nombre, href]) => (
                <a key={nombre} href={href} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[13.5px] font-medium text-ink hover:border-primary">{nombre}</a>
              ))}
            </div>

            {a.faqs.length > 0 && (
              <section className="mt-10">
                <h2 className="font-display text-[24px] font-bold text-ink">Preguntas frecuentes</h2>
                <div className="mt-4 grid gap-3">
                  {a.faqs.map((f, i) => (
                    <details key={i} className="group rounded-xl border border-line bg-surface p-4 open:shadow-card">
                      <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">{f.q}</summary>
                      <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
            <div className="mt-10"><Boletin origen="articulo" /></div>
          </article>
        </div>

        {a.relacionados.length > 0 && (
          <section className="mt-16">
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-display text-[26px] font-bold text-ink">También te puede interesar</h2>
              <Link href="/blog" className="inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:underline"><ArrowLeft size={15} aria-hidden="true" /> Todo el blog</Link>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{a.relacionados.map((r) => <TarjetaArticulo key={r.slug} a={r} />)}</div>
          </section>
        )}
      </main>
    </MarcoPublico>
  );
}
