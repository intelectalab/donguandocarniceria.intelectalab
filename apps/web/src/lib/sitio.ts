import type { Metadata } from "next";
import { headers } from "next/headers";

/**
 * Dirección pública de la página de GestionCarnica, para canónicas, Open Graph, el sitemap y robots.
 * Con dos dominios (SITE_URL definida) es esa; con uno solo, la del dominio por el que llegó la petición,
 * validada para que un encabezado raro no termine escrito en la página.
 */
export async function origenPublico(): Promise<string> {
  const fija = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (fija) return fija;
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (!/^[a-z0-9.-]+(:\d{1,5})?$/.test(host)) return "http://localhost";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const proto = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim();
  return `${proto === "http" || (local && proto !== "https") ? "http" : "https"}://${host}`;
}

/** Host de una dirección, sin puerto («gestioncarnica.intelectalab.com»). */
export const hostDe = (url: string) => new URL(url).hostname.toLowerCase();

/** Imagen que se ve al compartir la página en WhatsApp, Facebook o LinkedIn (1200×630, logotipo principal). */
export const IMAGEN_COMPARTIR = { url: "/marca/gestioncarnica-compartir.png", width: 1200, height: 630, alt: "GestionCarnica, el sistema para empresas cárnicas" };

/**
 * Metadatos de una página pública: título, descripción, canónica y lo que se ve al compartirla.
 * La base de las direcciones (metadataBase) la pone el layout de (publico).
 */
export function metaPublica(m: { titulo: string; descripcion: string; ruta: string; tituloCompartir?: string }): Metadata {
  const titulo = m.tituloCompartir ?? m.titulo;
  return {
    title: m.titulo,
    description: m.descripcion,
    alternates: { canonical: m.ruta },
    openGraph: {
      type: "website", siteName: "GestionCarnica", locale: "es_PE", url: m.ruta,
      title: titulo, description: m.descripcion, images: [IMAGEN_COMPARTIR],
    },
    twitter: { card: "summary_large_image", title: titulo, description: m.descripcion, images: [IMAGEN_COMPARTIR.url] },
  };
}

/** JSON para buscadores dentro de <script>: sin «<» que pueda cerrar la etiqueta. */
export const jsonBuscadores = (x: unknown) => JSON.stringify(x).replace(/</g, "\\u003c");
