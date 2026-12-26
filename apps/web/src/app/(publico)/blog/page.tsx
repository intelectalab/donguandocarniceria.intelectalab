import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import Link from "next/link";
import { MarcoPublico } from "@/components/landing/MarcoPublico";
import { Banda, ENLACE, Portada, claseBoton } from "@/components/landing/piezas";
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
        <Portada titulo="Guías para vender más y perder menos carne" texto="Mermas, despiece, reparto, WhatsApp y facturación, con ejemplos de carnicerías del Perú.">
          <form action="/blog" method="get" role="search" className="mt-7 flex max-w-[560px] flex-wrap gap-2.5">
            {categoria && <input type="hidden" name="categoria" value={categoria} />}
            <label htmlFor="buscar-blog" className="sr-only">Buscar en el blog</label>
            <input id="buscar-blog" name="q" type="search" defaultValue={q} placeholder="Busca un tema" maxLength={80}
              className="h-[54px] min-w-0 flex-[1_1_240px] rounded-lg border border-[#fff4e6] bg-surface px-4 text-ink outline-none placeholder:text-muted focus:outline-2 focus:outline-offset-2 focus:outline-gold" />
            <button type="submit" className={claseBoton("dorado")}>Buscar</button>
          </form>
        </Portada>

        <Banda className="grid gap-12 py-12">
          {d && d.categorias.length > 0 && (
            <nav aria-label="Temas" className="flex flex-wrap gap-x-7 gap-y-1 text-[19px]">
              {["", ...d.categorias].map((c) => (
                <Link key={c} href={enlace({ q, categoria: c })} aria-current={categoria === c ? "page" : undefined}
                  className={`py-2 underline-offset-8 ${categoria === c ? "font-bold text-primary underline decoration-[3px]" : "hover:underline"}`}>{c || "Todos"}</Link>
              ))}
            </nav>
          )}
          {!d && <p className="text-[20px] text-muted">El blog no está disponible en este momento. Vuelve a intentarlo en unos minutos.</p>}
          {d && !filtrando && d.destacado && <TarjetaArticulo a={d.destacado} grande />}
          {d && filtrando && (
            <p className="text-muted">
              {d.total === 1 ? "1 artículo" : `${d.total} artículos`}{q ? ` para «${q}»` : ""}{categoria ? ` en ${categoria}` : ""}. <Link href="/blog" className={ENLACE}>Ver todos</Link>
            </p>
          )}
          {d && lista.length > 0 && <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{lista.map((a) => <TarjetaArticulo key={a.slug} a={a} />)}</div>}
          {d && d.total === 0 && <p className="text-[20px] text-muted">{filtrando ? "No encontramos artículos con esa búsqueda." : "Muy pronto publicaremos los primeros artículos."}</p>}
          {d && d.paginas > 1 && (
            <nav aria-label="Páginas" className="flex flex-wrap items-center gap-2">
              {d.pagina > 1 && <Link href={enlace({ q, categoria, pagina: d.pagina - 1 })} className="rounded-lg border border-muted bg-surface px-4 py-2.5 hover:border-primary">Anterior</Link>}
              {Array.from({ length: d.paginas }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={enlace({ q, categoria, pagina: n })} aria-current={n === d.pagina ? "page" : undefined}
                  className={`grid size-12 place-items-center rounded-lg ${n === d.pagina ? "bg-primary font-semibold text-primary-ink" : "border border-muted bg-surface hover:border-primary"}`}>{n}</Link>
              ))}
              {d.pagina < d.paginas && <Link href={enlace({ q, categoria, pagina: d.pagina + 1 })} className="rounded-lg border border-muted bg-surface px-4 py-2.5 hover:border-primary">Siguiente</Link>}
            </nav>
          )}
          <Boletin origen="blog" />
        </Banda>
      </main>
    </MarcoPublico>
  );
}
