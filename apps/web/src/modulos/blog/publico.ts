// Blog de la página: lo que lee el servidor de Next desde la API (sin sesión), para que las páginas salgan con su
// contenido para buscadores. Siempre lo último: lo que se publica o cambia en la consola se ve al recargar.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8010";

export type ArticuloResumen = {
  slug: string; title: string; excerpt: string; category: string | null; cover: string | null; cover_alt: string | null;
  author: string | null; author_role: string | null; reading_minutes: number; published_at: string; featured: boolean;
};
export type Articulo = ArticuloResumen & {
  body_html: string; faqs: { q: string; a: string }[]; seo_title: string; seo_description: string; relacionados: ArticuloResumen[];
};
export type ListaBlog = { data: ArticuloResumen[]; pagina: number; paginas: number; total: number; destacado: ArticuloResumen | null; categorias: string[] };

async function leer<T>(ruta: string): Promise<T | null> {
  try {
    const r = await fetch(`${API_URL}/api/v1/publico${ruta}`, { headers: { Accept: "application/json" }, cache: "no-store" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export function listaBlog(f: { q?: string; categoria?: string; pagina?: number }) {
  const q = new URLSearchParams();
  if (f.q) q.set("q", f.q);
  if (f.categoria) q.set("categoria", f.categoria);
  if (f.pagina && f.pagina > 1) q.set("pagina", String(f.pagina));
  return leer<ListaBlog>(`/blog${q.size ? `?${q}` : ""}`);
}

export function articulo(slug: string) {
  return /^[a-z0-9-]{1,120}$/.test(slug) ? leer<Articulo>(`/blog/articulos/${slug}`) : Promise.resolve(null);
}

export const fechaLarga = (v: string) => new Date(v).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Lima" });

/** El texto del artículo con un id en cada subtítulo, y el índice (h2) para navegar. El HTML ya viene limpio de la API. */
export function conIndice(html: string): { html: string; indice: { id: string; texto: string }[] } {
  const indice: { id: string; texto: string }[] = [];
  const usados = new Set<string>();
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, dentro: string) => {
    const texto = dentro.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
    let id = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "seccion";
    for (let n = 2; usados.has(id); n++) id = `${id}-${n}`;
    usados.add(id);
    indice.push({ id, texto });
    return `<h2 id="${id}">${dentro}</h2>`;
  });
  return { html: out, indice };
}
