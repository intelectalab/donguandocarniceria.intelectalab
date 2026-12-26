import Link from "next/link";
import type { ReactNode } from "react";

// Piezas de la página pública: títulos angostos, bandas de color liso, fotos y líneas finas. Sin tarjetas con
// sombra, sin íconos en cuadritos y sin rótulos en mayúsculas: lo que separa una cosa de otra es el espacio y la línea.

const ANCHO = "mx-auto max-w-[1240px] px-5 sm:px-7";
const FONDOS = { papel: "", crema: "bg-surface-2", vino: "bg-[var(--cabecera-web)] text-white" };

/** Una franja de la página. */
export function Banda({ fondo = "papel", id, className = "py-14 sm:py-[72px]", children }: { fondo?: keyof typeof FONDOS; id?: string; className?: string; children: ReactNode }) {
  return <section id={id} className={`scroll-mt-24 ${FONDOS[fondo]}`}><div className={`${ANCHO} ${className}`}>{children}</div></section>;
}

export const T1 = "font-display text-[clamp(44px,6vw,84px)] leading-[0.98] font-extrabold tracking-[-0.01em] text-balance";
export const T2 = "font-display text-[clamp(34px,4.2vw,58px)] leading-[1.03] font-extrabold text-balance";
export const T3 = "font-display text-[27px] leading-[1.12] font-bold";
export const ENLACE = "font-semibold text-primary underline underline-offset-[5px] hover:text-ink";

const BOTON = {
  dorado: "bg-gold text-[#2a0912] hover:brightness-105",
  vino: "bg-primary text-primary-ink hover:brightness-110",
  suave: "bg-primary-soft text-primary hover:brightness-95",
  linea: "border border-[#e3b9c1] text-white hover:bg-white/10",
};
export const claseBoton = (tipo: keyof typeof BOTON = "dorado", extra = "") =>
  `inline-flex min-h-[54px] cursor-pointer items-center justify-center rounded-lg px-6 py-3 text-center text-[18px] font-bold disabled:cursor-not-allowed disabled:opacity-60 ${BOTON[tipo]} ${extra}`;

export function Boton({ href, tipo, className, children }: { href: string; tipo?: keyof typeof BOTON; className?: string; children: ReactNode }) {
  return <Link href={href} className={claseBoton(tipo, className)}>{children}</Link>;
}

/** Foto de /public/fotos. Las de ahora son de banco (Unsplash, uso libre): se cambian reemplazando el archivo. */
export function Foto({ src, alt, className = "", pos, pronto = false }: { src: string; alt: string; className?: string; pos?: string; pronto?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/fotos/${src}.jpg`} alt={alt} loading={pronto ? "eager" : "lazy"} style={pos ? { objectPosition: pos } : undefined} className={`block w-full rounded-lg object-cover ${className}`} />;
}

/** Portada de las páginas interiores: título, una frase y, si hay, una foto. */
export function Portada({ titulo, texto, foto, children }: { titulo: string; texto: string; foto?: { src: string; alt: string; pos?: string }; children?: ReactNode }) {
  return (
    <Banda fondo="vino" className="py-12 sm:py-16">
      <div className={`grid items-center gap-9 ${foto ? "lg:grid-cols-[1.4fr_1fr] lg:gap-16" : ""}`}>
        <div>
          <h1 className={`${T1} max-w-[17em]`}>{titulo}</h1>
          <p className="mt-5 max-w-[32em] text-[20px] leading-normal text-[#fff4e6]">{texto}</p>
          {children}
        </div>
        {foto && <Foto {...foto} pronto className="h-[260px] sm:h-[340px]" />}
      </div>
    </Banda>
  );
}

/** Una pregunta que se despliega. */
export function Pregunta({ p, r }: { p: string; r: string }) {
  return (
    <details className="group border-t border-line [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-5 py-4 text-[19px] leading-snug font-semibold sm:text-[20px]">
        {p}<span aria-hidden="true" className="text-[28px] leading-none text-primary group-open:rotate-45">+</span>
      </summary>
      <p className="mb-5 max-w-[36em] text-[18px] leading-normal text-muted">{r}</p>
    </details>
  );
}

/** Cierre de una página: una frase y dos botones. */
export function Cierre({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <Banda>
      <div className="flex flex-wrap items-center justify-between gap-x-16 gap-y-7">
        <div className="min-w-0 flex-[2_1_440px]"><h2 className={T2}>{titulo}</h2><p className="mt-3 max-w-[34em] text-[20px] text-muted">{texto}</p></div>
        <div className="flex flex-wrap gap-3.5"><Boton href="/registro">Pruébalo gratis</Boton><Boton href="/precios" tipo="suave">Ver precios</Boton></div>
      </div>
    </Banda>
  );
}

/** Campos de los formularios de la página. */
export const campo = "mt-1.5 block min-h-[50px] w-full rounded-lg border border-muted bg-surface px-3.5 py-2.5 text-[17px] font-normal text-ink placeholder:text-muted/80 focus:border-primary focus:shadow-[0_0_0_1px_var(--primary)] focus:outline-none";
export const etiqueta = "block text-[17px] font-semibold text-ink";
export const casilla = "mt-0.5 size-5 shrink-0 accent-[var(--primary)]";
export const errorCampo = "mt-1 text-[15.5px] text-bad";
export const errorCaja = "rounded-lg border border-bad/40 bg-bad-soft px-3.5 py-3 text-[16px] text-bad";
