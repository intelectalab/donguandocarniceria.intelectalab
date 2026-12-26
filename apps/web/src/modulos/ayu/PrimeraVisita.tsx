"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { tareaDe } from "@/lib/tareas";
import { clavePorUsuario } from "@/lib/usuarioLocal";
import { abrirAyuda, useAyuda } from "./componentes";
import { ayudaDePantalla, pantallaDeRuta } from "./manual";

// Pantallas cuya explicación ya leyó esta persona en este navegador.
const CLAVE = "gc-primera-visita";
const AVISO = "gc-primera-visita-leida";
const leer = () => { try { return localStorage.getItem(clavePorUsuario(CLAVE)) ?? ""; } catch { return "*"; } };
const suscribir = (fn: () => void) => { window.addEventListener(AVISO, fn); return () => window.removeEventListener(AVISO, fn); };
const marcar = (codigo: string) => {
  try { localStorage.setItem(clavePorUsuario(CLAVE), [...new Set([...leer().split(",").filter(Boolean), codigo])].join(",")); } catch {}
  window.dispatchEvent(new Event(AVISO));
};

/** Primera oración de un texto (el manual empieza diciendo para qué es la pantalla). */
const primera = (t: string) => /^[\s\S]+?[.!?](?=\s|$)/.exec(t)?.[0] ?? t;

/**
 * La primera vez que alguien abre una pantalla: para qué sirve, en una frase, y su paso a paso. Se va con «Entendido» y no
 * vuelve a salir; la ayuda sigue en el botón de siempre. Si el navegador no guarda datos, no sale (sería en cada visita).
 */
export function PrimeraVisita() {
  const codigo = pantallaDeRuta(usePathname());
  const leidas = useSyncExternalStore(suscribir, leer, () => "*");
  const { modulos } = useAyuda();
  const pantalla = ayudaDePantalla(modulos, codigo);
  if (!codigo || !pantalla || leidas === "*" || leidas.split(",").includes(codigo)) return null;
  const tarea = tareaDe(codigo);
  return (
    <aside aria-label="Para qué sirve esta pantalla" className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-l-4 border-gold bg-surface-2 px-5 py-4 print:hidden">
      <div className="min-w-0 flex-[1_1_320px]">
        <p className="text-[17px] font-bold">{tarea ? `Aquí puedes: ${tarea.tarea.charAt(0).toLowerCase()}${tarea.tarea.slice(1)}` : "¿Para qué sirve esta pantalla?"}</p>
        <p className="mt-0.5 max-w-[70ch] text-[16px] leading-snug text-muted">{tarea?.paraQue ?? primera(pantalla.ayuda.queHaces)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => { abrirAyuda(codigo); marcar(codigo); }} className="min-h-11 cursor-pointer rounded-lg bg-primary px-4 text-[15px] font-semibold text-primary-ink hover:brightness-110">Ver paso a paso</button>
        <button type="button" onClick={() => marcar(codigo)} className="min-h-11 cursor-pointer rounded-lg px-4 text-[15px] font-semibold text-ink hover:bg-line">Entendido</button>
      </div>
    </aside>
  );
}
