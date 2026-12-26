import type { MetadataRoute } from "next";
import { listaBlog } from "@/modulos/blog/publico";
import { origenPublico } from "@/lib/sitio";

// Solo la página pública (con un dominio, el sistema comparte dirección y no se lista): las páginas fijas y cada
// artículo publicado del blog. Si la API no responde, quedan las páginas fijas.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origen = await origenPublico();
  const ahora = new Date();
  const fijas: MetadataRoute.Sitemap = [
    { url: `${origen}/`, lastModified: ahora, changeFrequency: "weekly", priority: 1 },
    { url: `${origen}/precios`, lastModified: ahora, changeFrequency: "monthly", priority: 0.9 },
    { url: `${origen}/funciones`, lastModified: ahora, changeFrequency: "monthly", priority: 0.9 },
    { url: `${origen}/videos`, lastModified: ahora, changeFrequency: "monthly", priority: 0.7 },
    { url: `${origen}/preguntas`, lastModified: ahora, changeFrequency: "monthly", priority: 0.7 },
    { url: `${origen}/contacto`, changeFrequency: "yearly", priority: 0.7 },
    { url: `${origen}/registro`, lastModified: ahora, changeFrequency: "monthly", priority: 0.8 },
    { url: `${origen}/blog`, lastModified: ahora, changeFrequency: "daily", priority: 0.8 },
    { url: `${origen}/terminos`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${origen}/privacidad`, changeFrequency: "yearly", priority: 0.3 },
    ...["cookies", "cancelacion", "derechos-arco", "libro-de-reclamaciones"].map((p) => ({ url: `${origen}/${p}`, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
  const articulos: MetadataRoute.Sitemap = [];
  for (let pagina = 1, paginas = 1; pagina <= paginas && pagina <= 50; pagina++) {
    const lista = await listaBlog({ pagina });
    if (!lista) break;
    paginas = lista.paginas;
    for (const a of lista.data) {
      articulos.push({ url: `${origen}/blog/${a.slug}`, lastModified: new Date(a.published_at), changeFrequency: "monthly", priority: 0.7 });
    }
  }
  return [...fijas, ...articulos];
}
