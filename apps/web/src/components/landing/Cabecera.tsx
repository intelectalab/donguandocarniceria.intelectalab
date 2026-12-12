"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BarChart3, ChevronDown, Inbox, Menu, Receipt, Scale, Snowflake, Store, Truck, X, type LucideIcon } from "lucide-react";

/** El menú «Funciones», como en el prototipo: cada módulo con su línea y su fila en la página. */
export const FUNCIONES: { id: string; icono: LucideIcon; titulo: string; texto: string }[] = [
  { id: "pedidos", icono: Inbox, titulo: "Pedidos por WhatsApp", texto: "Catálogo, comanda y pago en un chat" },
  { id: "mostrador", icono: Scale, titulo: "Mostrador con peso variable", texto: "Cobro por kilo, Yape, Plin y efectivo" },
  { id: "reparto", icono: Truck, titulo: "Reparto con rutas", texto: "Mapa, Google Maps o Waze y cobro validado" },
  { id: "almacen", icono: Snowflake, titulo: "Almacén, lotes y despiece", texto: "Vencimientos, primero lo que vence y rendimiento" },
  { id: "facturacion", icono: Receipt, titulo: "Boletas, facturas y caja", texto: "Formato SUNAT, cuentas por cobrar" },
  { id: "reportes", icono: BarChart3, titulo: "Análisis de ventas", texto: "Comparativos por categoría y vendedora" },
  { id: "multicanal", icono: Store, titulo: "Tienda web y consignación", texto: "WooCommerce, bodegas y minimarkets" },
];

const ENLACES = [
  { href: "/#como-funciona", label: "Cómo funciona", clave: "" },
  { href: "/precios", label: "Precios", clave: "precios" },
];

/** «Blog» del menú: lleva a /blog (los artículos se escriben en la consola). */
function Blog({ movil = false, activo = false, onClick }: { movil?: boolean; activo?: boolean; onClick?: () => void }) {
  return (
    <Link href="/blog" onClick={onClick} aria-current={activo ? "page" : undefined}
      className={`rounded-lg font-medium transition-colors hover:bg-surface-2 ${movil ? "block px-2 py-2.5 text-[15px]" : "px-3 py-2 text-[15px]"} ${activo ? "text-primary" : "text-ink/85 hover:text-ink"}`}>
      Blog
    </Link>
  );
}

/** El ícono de GestionCarnica, el mismo de la app: el símbolo dorado sobre el cuadro vino. */
export function LogoMarca({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/marca/gestioncarnica-icono.svg" alt="" aria-hidden="true" className={`shrink-0 overflow-hidden ${className}`} />;
}

/**
 * El logotipo horizontal. «claro» es para fondos claros (texto vino) y cambia solo a la versión de fondo
 * oscuro cuando la página está en modo oscuro; «oscuro» es siempre la de fondo oscuro (texto blanco).
 */
export function Logo({ fondo = "claro" }: { fondo?: "claro" | "oscuro" }) {
  const clase = "h-8 w-auto max-w-full sm:h-10";
  /* eslint-disable @next/next/no-img-element */
  return fondo === "oscuro"
    ? <img src="/marca/gestioncarnica-logo-oscuro.svg" alt="GestionCarnica" className={clase} />
    : <>
        <img src="/marca/gestioncarnica-logo-claro.svg" alt="GestionCarnica" className={`logo-sobre-claro ${clase}`} />
        <img src="/marca/gestioncarnica-logo-oscuro.svg" alt="" aria-hidden="true" className={`logo-sobre-oscuro ${clase}`} />
      </>;
  /* eslint-enable @next/next/no-img-element */
}

/**
 * Cabecera fija de la página pública, como la del prototipo: logo a la izquierda, el menú al centro
 * («Funciones» se despliega con los módulos) e «Ingresar» y «Pruébalo gratis» a la derecha. En celular,
 * un botón abre el mismo menú.
 */
export function Cabecera({ conSesion, actual, onProbar }: { conSesion: boolean; actual: "inicio" | "precios" | "registro" | "blog" | "legal"; onProbar: () => void }) {
  const [funciones, setFunciones] = useState(false);
  const [movil, setMovil] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!funciones) return;
    const fuera = (e: MouseEvent) => !caja.current?.contains(e.target as Node) && setFunciones(false);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setFunciones(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("mousedown", fuera); document.removeEventListener("keydown", tecla); };
  }, [funciones]);

  const cerrar = () => { setFunciones(false); setMovil(false); };
  const ingresar = conSesion ? "/inicio" : "/login";

  return (
    <header className="sticky top-0 z-40 bg-surface/95 shadow-[0_1px_0_var(--line),0_8px_24px_rgba(40,8,18,.06)] backdrop-blur-md">
      {/* Línea fina vino y dorado: separa la cabecera del resto de la página. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-primary via-[#c0536e] to-gold opacity-70" />
      <div className="mx-auto grid h-20 max-w-[1200px] grid-cols-[minmax(0,auto)_1fr_auto] items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" aria-label="GestionCarnica, página de inicio" className="min-w-0" onClick={(e) => {
          // Ya en el inicio, Next solo cambia la dirección y no se mueve: se sube al principio de la página.
          if (window.location.pathname !== "/") return;
          e.preventDefault();
          cerrar();
          if (window.location.hash) history.replaceState(null, "", "/");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}><Logo /></Link>

        <nav className="hidden items-center justify-center gap-1 lg:flex" aria-label="Secciones">
          <div ref={caja} className="relative">
            <button type="button" aria-expanded={funciones} aria-haspopup="true" onClick={() => setFunciones((v) => !v)}
              className={`flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-[15px] font-medium transition-colors hover:bg-surface-2 ${funciones ? "text-primary" : "text-ink/85"}`}>
              Funciones <ChevronDown size={16} className={`transition-transform ${funciones ? "rotate-180" : ""}`} />
            </button>
            {funciones && (
              <div className="absolute top-[calc(100%+12px)] left-1/2 grid w-[620px] -translate-x-1/2 grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-3 shadow-[0_24px_60px_rgba(40,8,18,.16)]">
                {FUNCIONES.map(({ id, icono: Icono, titulo, texto }) => (
                  <Link key={id} href={`/#${id}`} onClick={cerrar} className="flex gap-3 rounded-xl p-3 transition-colors hover:bg-surface-2">
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Icono size={18} /></span>
                    <span><strong className="block text-[14px] font-semibold">{titulo}</strong><span className="text-[12.5px] leading-snug text-muted">{texto}</span></span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          {ENLACES.map((n) => (
            <Link key={n.href} href={n.href} aria-current={n.clave === actual ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-[15px] font-medium transition-colors hover:bg-surface-2 ${n.clave === actual ? "text-primary" : "text-ink/85 hover:text-ink"}`}>{n.label}</Link>
          ))}
          <Blog activo={actual === "blog"} />
          <Link href="/#preguntas" className="rounded-lg px-3 py-2 text-[15px] font-medium text-ink/85 transition-colors hover:bg-surface-2 hover:text-ink">Preguntas</Link>
        </nav>

        <div className="col-start-3 flex items-center gap-1 sm:gap-3">
          <Link href={ingresar} className="hidden rounded-[10px] px-3 py-2 text-[15px] font-medium text-ink hover:bg-surface-2 sm:block">{conSesion ? "Ir a mi sistema" : "Ingresar"}</Link>
          <button type="button" onClick={onProbar}
            className="cursor-pointer whitespace-nowrap rounded-xl bg-primary px-3 py-2.5 text-[13.5px] font-semibold text-primary-ink shadow-[0_8px_20px_rgba(110,20,35,.22)] transition-[filter] hover:brightness-110 sm:px-6 sm:py-3 sm:text-[15px]">
            Pruébalo gratis
          </button>
          <button type="button" onClick={() => setMovil((v) => !v)} aria-expanded={movil} aria-label={movil ? "Cerrar menú" : "Abrir menú"}
            className="grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-surface-2 lg:hidden">
            {movil ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {movil && (
        <nav aria-label="Menú" className="max-h-[calc(100vh-80px)] overflow-y-auto border-t border-line bg-surface px-4 pb-6 lg:hidden">
          <p className="pt-4 pb-2 text-[12px] font-semibold tracking-[.08em] text-muted uppercase">Funciones</p>
          {FUNCIONES.map(({ id, icono: Icono, titulo }) => (
            <Link key={id} href={`/#${id}`} onClick={cerrar} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-[15px] hover:bg-surface-2">
              <Icono size={18} className="text-primary" />{titulo}
            </Link>
          ))}
          <div className="mt-2 border-t border-line pt-2">
            {ENLACES.map((n) => <Link key={n.href} href={n.href} onClick={cerrar} className="block rounded-xl px-2 py-2.5 text-[15px] font-medium hover:bg-surface-2">{n.label}</Link>)}
            <Blog movil activo={actual === "blog"} onClick={cerrar} />
            <Link href="/#preguntas" onClick={cerrar} className="block rounded-xl px-2 py-2.5 text-[15px] font-medium hover:bg-surface-2">Preguntas</Link>
            <Link href={ingresar} className="block rounded-xl px-2 py-2.5 text-[15px] font-medium hover:bg-surface-2">{conSesion ? "Ir a mi sistema" : "Ingresar"}</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
