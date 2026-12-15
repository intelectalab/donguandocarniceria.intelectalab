import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { hostDe, origenPublico } from "@/lib/sitio";

// Lo que es del sistema (y no de la página pública) no se indexa: el ingreso, cada módulo, la consola, la API
// y los enlaces que se mandan a un cliente (ubicación, lote, seguimiento).
const PRIVADAS = [
  "/api/", "/inicio", "/m/", "/consola", "/login", "/forgot-password", "/reset-password", "/perfil", "/notificaciones",
  "/soporte", "/suscripcion", "/respaldos", "/ayuda", "/componentes", "/u/", "/l/", "/s/", "/blog/baja",
];

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origen = await origenPublico();
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  const plataforma = (process.env.PLATAFORMA_HOSTS ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  // Solo se indexa el dominio de la página: no el del sistema (con dos dominios), ni el propio de una empresa,
  // ni un ambiente de pruebas (NOINDEX=1).
  const esPagina = hostDe(origen) === host && (plataforma.length === 0 || plataforma.includes(host) || Boolean(process.env.SITE_URL));
  if (process.env.NOINDEX === "1" || !esPagina) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/", disallow: PRIVADAS }], sitemap: `${origen}/sitemap.xml` };
}
