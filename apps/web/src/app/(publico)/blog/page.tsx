import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import Link from "next/link";
import { Search } from "lucide-react";
import { MarcoPublico } from "@/components/landing/MarcoPublico";
import { Boletin } from "@/components/blog/Boletin";
import { TarjetaArticulo } from "@/components/blog/Tarjeta";
import { listaBlog } from "@/modulos/blog/publico";

export const metadata: Metadata = metaPublica({
  titulo: "Blog · GestionCarnica",
  descripcion:
    "Guías para carnicerías, avícolas y distribuidoras de carne: mermas, despiece, reparto, ventas por WhatsApp y facturación electrónica.",
  ruta: "/blog",
});

type Filtros = { q?: string; categoria?: string; pagina?: string };

function enlace(f: { q?: string; categoria?: string; pagina?: number }) {
  const q = new URLSearchParams();
  if (f.q) q.set("q", f.q);
  if (f.categoria) q.set("categoria", f.categoria);
  if (f.pagina && f.pagina > 1) q.set("pagina", String(f.pagina));
  return `/blog${q.size ? `?${q}` : ""}`;
}

/** Blog de la página: artículo destacado, búsqueda, filtro por categoría, paginación y suscripción al boletín. */
export default async function Blog({ searchParams }: { searchParams: Promise<Filtros> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80).trim();
  const categoria = (sp.categoria ?? "").slice(0, 40);
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const d = await listaBlog({ q, categoria, pagina });
  const filtrando = Boolean(q || categoria || pagina > 1);
  const lista = (d?.data ?? []).filter((a) => filtrando || a.slug !== d?.destacado?.slug);

  return (
    <MarcoPublico actual="blog">
      <main>
        <section className="bg-gradient-to-b from-primary-soft/60 to-bg">
          <div className="mx-auto max-w-[1200px] px-4 pt-14 pb-10 sm:px-6">
            <p className="text-[13px] font-semibold tracking-[.12em] text-primary uppercase">Blog</p>
            <h1 className="mt-2 max-w-[22ch] font-display text-[36px] font-bold leading-tight text-ink sm:text-[46px]">Ideas para vender más y perder menos en tu negocio de carne</h1>
            <p className="mt-3 max-w-[60ch] text-[16px] text-muted">Mermas, despiece, reparto, ventas por WhatsApp y facturación electrónica, explicados con ejemplos de carnicerías del Perú.</p>
            <form action="/blog" method="get" role="search" className="mt-6 flex max-w-xl gap-2">
              {categoria && <input type="hidden" name="categoria" value={categoria} />}
              <label htmlFor="buscar-blog" className="sr-only">Buscar en el blog</label>
              <div className="relative flex-1">
                <Search size={17} aria-hidden="true" className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
                <input id="buscar-blog" name="q" defaultValue={q} placeholder="Buscar artículos…" maxLength={80}
                  className="min-h-11 w-full rounded-xl border border-line bg-surface pr-4 pl-10 text-[15px] text-ink outline-none focus:border-primary" />
              </div>
              <button type="submit" className="min-h-11 cursor-pointer rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-ink hover:brightness-110">Buscar</button>
            </form>
            {d && d.categorias.length > 0 && (
              <nav aria-label="Categorías" className="mt-5 flex flex-wrap gap-2">
                <Link href={enlace({ q })} aria-current={!categoria ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-[13.5px] font-medium ${!categoria ? "bg-primary text-primary-ink" : "border border-line bg-surface text-ink hover:border-primary"}`}>Todas</Link>
                {d.categorias.map((c) => (
                  <Link key={c} href={enlace({ q, categoria: c })} aria-current={categoria === c ? "page" : undefined}
                    className={`rounded-full px-3.5 py-1.5 text-[13.5px] font-medium ${categoria === c ? "bg-primary text-primary-ink" : "border border-line bg-surface text-ink hover:border-primary"}`}>{c}</Link>
                ))}
              </nav>
            )}
          </div>
        </section>

        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 pb-16 sm:px-6">
          {!d && <p className="rounded-xl border border-line bg-surface p-6 text-center text-muted">El blog no está disponible en este momento. Vuelve a intentarlo en unos minutos.</p>}
          {d && !filtrando && d.destacado && <TarjetaArticulo a={d.destacado} grande />}
          {d && filtrando && (
            <p className="text-[14px] text-muted">
              {d.total === 1 ? "1 artículo" : `${d.total} artículos`}{q ? ` para «${q}»` : ""}{categoria ? ` en ${categoria}` : ""}. <Link href="/blog" className="font-semibold text-primary hover:underline">Ver todos</Link>
            </p>
          )}
          {d && lista.length > 0 && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{lista.map((a) => <TarjetaArticulo key={a.slug} a={a} />)}</div>}
          {d && d.total === 0 && <p className="rounded-xl border border-line bg-surface p-8 text-center text-muted">{filtrando ? "No encontramos artículos con esa búsqueda." : "Muy pronto publicaremos los primeros artículos."}</p>}
          {d && d.paginas > 1 && (
            <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-2">
              {d.pagina > 1 && <Link href={enlace({ q, categoria, pagina: d.pagina - 1 })} className="rounded-lg border border-line bg-surface px-3 py-2 text-[14px] hover:border-primary">Anterior</Link>}
              {Array.from({ length: d.paginas }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={enlace({ q, categoria, pagina: n })} aria-current={n === d.pagina ? "page" : undefined}
                  className={`grid size-10 place-items-center rounded-lg text-[14px] ${n === d.pagina ? "bg-primary font-semibold text-primary-ink" : "border border-line bg-surface hover:border-primary"}`}>{n}</Link>
              ))}
              {d.pagina < d.paginas && <Link href={enlace({ q, categoria, pagina: d.pagina + 1 })} className="rounded-lg border border-line bg-surface px-3 py-2 text-[14px] hover:border-primary">Siguiente</Link>}
            </nav>
          )}
          <Boletin origen="blog" oscuro />
        </div>
      </main>
    </MarcoPublico>
  );
}
