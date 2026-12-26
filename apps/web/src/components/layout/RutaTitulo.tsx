"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Home } from "lucide-react";

/** Un paso de la ruta: lleva a una página (href), abre la lista de lo que contiene (opciones) o es solo texto. */
export type Miga = { texto: string; href?: string; opciones?: { label: string; href: string }[] };

const TOCABLE = "rounded underline-offset-4 transition-colors hover:text-primary hover:underline";

/** Ruta encima del título: Inicio › grupo › módulo. La usan el sistema y la consola. */
export function RutaTitulo({ inicio, migas, ruta }: { inicio: string; migas: Miga[]; ruta: string }) {
  return (
    <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1.5 text-[14.5px] text-muted">
      {/* La casita lleva de vuelta al inicio. */}
      <Link href={inicio} className={`flex items-center gap-1 ${TOCABLE}`}><Home size={13} aria-hidden="true" />Inicio</Link>
      {/* La clave es la posición: un grupo y su módulo pueden llamarse igual. */}
      {migas.map((m, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <span aria-hidden="true">›</span>
          {m.opciones?.length ? <Lista key={ruta} texto={m.texto} opciones={m.opciones} ruta={ruta} />
            : m.href ? <Link href={m.href} className={TOCABLE}>{m.texto}</Link> : m.texto}
        </span>
      ))}
    </nav>
  );
}

function Lista({ texto, opciones, ruta }: { texto: string; opciones: { label: string; href: string }[]; ruta: string }) {
  const [abierta, setAbierta] = useState(false);
  const caja = useRef<HTMLSpanElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: MouseEvent) => caja.current && !caja.current.contains(e.target as Node) && setAbierta(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierta(false);
      boton.current?.focus();
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierta]);
  return (
    <span ref={caja} className="relative">
      <button ref={boton} type="button" onClick={() => setAbierta((v) => !v)} aria-expanded={abierta} title={`Ver lo que hay en ${texto}`}
        className={`inline-flex cursor-pointer items-center gap-0.5 ${TOCABLE} ${abierta ? "text-primary" : ""}`}>
        {texto}<ChevronDown size={13} aria-hidden="true" className={`transition-transform ${abierta ? "rotate-180" : ""}`} />
      </button>
      {abierta && (
        <span className="absolute top-[calc(100%+6px)] left-0 z-50 block max-h-[60vh] w-[250px] max-w-[70vw] overflow-y-auto rounded-lg border border-line bg-surface py-1 shadow-[0_14px_34px_rgba(40,8,18,.2)]">
          {opciones.map((o) => {
            const actual = ruta === o.href || ruta.startsWith(`${o.href}/`);
            return (
              <Link key={o.href} href={o.href} onClick={() => setAbierta(false)} aria-current={actual ? "true" : undefined}
                className={`block px-3.5 py-2 text-[15px] transition-colors hover:bg-surface-2 ${actual ? "bg-primary-soft font-semibold text-primary" : "text-ink"}`}>{o.label}</Link>
            );
          })}
        </span>
      )}
    </span>
  );
}
