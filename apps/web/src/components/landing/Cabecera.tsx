"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export type Pagina = "inicio" | "funciones" | "precios" | "videos" | "blog" | "preguntas" | "contacto" | "registro" | "legal";

const PAGINAS: { href: string; label: string; clave: Pagina }[] = [
  { href: "/funciones", label: "Funciones", clave: "funciones" },
  { href: "/precios", label: "Precios", clave: "precios" },
  { href: "/videos", label: "Videos", clave: "videos" },
  { href: "/blog", label: "Blog", clave: "blog" },
  { href: "/preguntas", label: "Preguntas", clave: "preguntas" },
  { href: "/contacto", label: "Contacto", clave: "contacto" },
];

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

/** Cabecera fija: el logotipo sobre vino, las páginas, «Ingresar» y «Pruébalo gratis». En celular, un botón abre el mismo menú. */
export function Cabecera({ conSesion, actual }: { conSesion: boolean; actual: Pagina }) {
  const [movil, setMovil] = useState(false);
  const cerrar = () => setMovil(false);
  const ingresar = { href: conSesion ? "/inicio" : "/login", texto: conSesion ? "Ir a mi sistema" : "Ingresar" };
  const color = (clave: Pagina) => (clave === actual ? "text-gold" : "text-[#fff4e6] hover:text-white");

  return (
    <header className="sticky top-0 z-40 bg-[var(--cabecera-web)] text-white">
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center gap-3 px-5 sm:h-[82px] sm:px-7 lg:gap-9">
        <Link href="/" aria-label="GestionCarnica, inicio" className="min-w-0 shrink" onClick={(e) => {
          cerrar();
          // Ya en el inicio, Next solo cambia la dirección y no se mueve: se sube al principio de la página.
          if (window.location.pathname !== "/") return;
          e.preventDefault();
          if (window.location.hash) history.replaceState(null, "", "/");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}><Logo fondo="oscuro" /></Link>

        <nav aria-label="Páginas" className="hidden flex-1 gap-6 text-[17px] lg:flex">
          {PAGINAS.map((n) => <Link key={n.href} href={n.href} aria-current={n.clave === actual ? "page" : undefined} className={`py-2.5 underline-offset-[6px] hover:underline ${color(n.clave)}`}>{n.label}</Link>)}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-5">
          <Link href={ingresar.href} className="hidden py-2.5 text-[17px] font-semibold underline-offset-[6px] hover:underline sm:block">{ingresar.texto}</Link>
          <Link href="/registro" className="rounded-lg bg-gold px-3.5 py-2.5 text-[16px] font-bold whitespace-nowrap text-[#2a0912] hover:brightness-105 sm:px-5 sm:text-[17px]">Pruébalo gratis</Link>
          <button type="button" onClick={() => setMovil((v) => !v)} aria-expanded={movil} aria-label={movil ? "Cerrar menú" : "Abrir menú"}
            className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-white/10 lg:hidden">
            {movil ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {movil && (
        <nav aria-label="Menú" className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-white/25 px-5 pt-1 pb-5 text-[20px] sm:px-7 lg:hidden">
          {PAGINAS.map((n) => <Link key={n.href} href={n.href} onClick={cerrar} aria-current={n.clave === actual ? "page" : undefined} className={`block border-b border-white/15 py-3 ${color(n.clave)}`}>{n.label}</Link>)}
          <Link href={ingresar.href} className="block py-3 font-semibold">{ingresar.texto}</Link>
        </nav>
      )}
    </header>
  );
}
