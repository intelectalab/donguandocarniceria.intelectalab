import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CONSOLA_COOKIE, tokenDe } from "@/lib/auth";

// Solo decide a dónde llevar a cada quien según tenga o no sesión: los permisos reales
// los valida la API en cada petición.
//  - «/» es la página pública de GestionCarnica (landing): se ve con o sin sesión, como en erp-saas.
//  - El inicio del sistema es «/inicio».
const PUBLICAS = ["/login", "/forgot-password", "/reset-password"];
// Páginas públicas de GestionCarnica (landing): se ven con o sin sesión; con dos dominios, en el de la página.
const PAGINAS = ["/", "/funciones", "/precios", "/videos", "/preguntas", "/contacto", "/registro", "/terminos", "/privacidad", "/cookies", "/cancelacion", "/derechos-arco", "/libro-de-reclamaciones"];
// El blog de la página y cada artículo (/blog/…): públicos, como las páginas de arriba.
const PAGINAS_CON_HIJAS = ["/blog"];
const INICIO = "/inicio";
// Lo que abre un cliente sin cuenta (el enlace de ubicación de CLI-07, el QR de un lote de ETQ-08 y el seguimiento de DEL-08)
// y la página para instalar la app (/instalar, el enlace que se manda por WhatsApp): con o sin sesión, en el dominio del sistema.
const ABIERTAS = ["/u", "/l", "/s", "/baja", "/instalar"];
// Consola de Intelectalab: lo que se abre sin su sesión (ingreso y activación de la cuenta).
const CONSOLA_PUBLICAS = ["/consola/ingreso", "/consola/activar"];

// Dos dominios, como «gestioncarnica.com» (página pública) y «app.gestioncarnica.com» (el sistema), igual que erp-saas.
// Se activa al definir SITE_URL y APP_URL; sin ellas todo vive en un solo dominio.
const SITE_URL = process.env.SITE_URL?.replace(/\/+$/, "");
const APP_URL = process.env.APP_URL?.replace(/\/+$/, "");
const hostOf = (url?: string) => (url ? new URL(url).host.toLowerCase() : null);
const SITE_HOST = hostOf(SITE_URL);
const APP_HOST = hostOf(APP_URL);
const DOS_DOMINIOS = Boolean(SITE_HOST && APP_HOST && SITE_HOST !== APP_HOST);

// Dominio propio de una empresa (p. ej. sistema.donguando.pe): solo el sistema de esa empresa, sin la página
// comercial ni la consola de GestionCarnica. Se activa al definir PLATAFORMA_HOSTS (las direcciones de la
// plataforma, separadas por coma); cualquier otro dominio que llegue al servidor es el de una empresa.
const PLATAFORMA_HOSTS = (process.env.PLATAFORMA_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
const esDominioPropio = (host: string | null) => {
  if (!host || PLATAFORMA_HOSTS.length === 0) return false;
  const h = host.replace(/:\d+$/, "");
  if (h === "localhost" || h.endsWith(".localhost") || /^[\d.]+$/.test(h)) return false;
  return ![...PLATAFORMA_HOSTS, SITE_HOST, APP_HOST].includes(h);
};

const coincide = (pathname: string, rutas: string[]) => rutas.some((r) => pathname === r || pathname.startsWith(`${r}/`));
const esPagina = (pathname: string) => PAGINAS.includes(pathname) || coincide(pathname, PAGINAS_CON_HIJAS);

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = DOS_DOMINIOS ? request.headers.get("host")?.toLowerCase() : null;
  const conSesion = Boolean(tokenDe(request.cookies));

  // En el dominio público solo vive la página: lo demás se abre en el del sistema.
  if (DOS_DOMINIOS && host === SITE_HOST && !esPagina(pathname)) {
    return NextResponse.redirect(new URL(`${pathname}${search}`, APP_URL));
  }
  // En el dominio del sistema no hay páginas públicas: la raíz lleva al ingreso o al inicio, y las
  // demás páginas públicas se abren en el dominio de la página.
  if (DOS_DOMINIOS && host === APP_HOST && pathname === "/") {
    return NextResponse.redirect(new URL(conSesion ? INICIO : "/login", APP_URL));
  }
  if (DOS_DOMINIOS && host === APP_HOST && esPagina(pathname)) {
    return NextResponse.redirect(new URL(`${pathname}${search}`, SITE_URL));
  }
  // En el dominio propio de una empresa: la raíz es el ingreso o el inicio, y la página comercial y la consola no se abren.
  if (esDominioPropio(request.headers.get("host")?.toLowerCase() ?? null)) {
    if (pathname === "/" || esPagina(pathname) || coincide(pathname, ["/consola"])) {
      return NextResponse.redirect(new URL(conSesion ? INICIO : "/login", request.url));
    }
  }
  // Consola de Intelectalab: su propia sesión (otra cookie), sin relación con la de las empresas.
  if (coincide(pathname, ["/consola"])) {
    const conConsola = Boolean(request.cookies.get(CONSOLA_COOKIE)?.value);
    const abierta = coincide(pathname, CONSOLA_PUBLICAS);
    if (!conConsola && !abierta) return NextResponse.redirect(new URL("/consola/ingreso", request.url));
    if (conConsola && pathname === "/consola/ingreso") return NextResponse.redirect(new URL("/consola", request.url));
    return NextResponse.next();
  }
  if (coincide(pathname, ABIERTAS)) return NextResponse.next();
  // Las páginas públicas, con o sin sesión.
  if (esPagina(pathname)) return NextResponse.next();

  const publica = coincide(pathname, PUBLICAS);
  if (!conSesion && !publica) {
    const url = new URL("/login", request.url);
    if (pathname !== INICIO) url.searchParams.set("volver", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (conSesion && publica) {
    return NextResponse.redirect(new URL(INICIO, request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Todo menos la API (va a Laravel), los archivos de Next y los estáticos. El manifiesto y el service worker
  // también quedan fuera: el celular los pide sin sesión y, si redirigen al ingreso, no ofrece instalar la app.
  // Los videos (mp4) igual que las imágenes: el de la caja se ve en /videos sin sesión.
  // robots.txt y sitemap.xml igual: los piden los buscadores, sin sesión.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|aviso-sw.js|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|ico|webp|mp4)$).*)"],
};
