"use client";

import Link from "next/link";
import { CircleHelp, Star } from "lucide-react";
import type { Momento } from "@/lib/tareas";
import { abrirAyuda } from "@/modulos/ayu/componentes";
import { tieneAyuda } from "@/modulos/ayu/manual";

/**
 * «Tu día, paso a paso»: las herramientas del puesto dichas como tareas, en el orden en que se usan. Cada una lleva a su pantalla,
 * dice para qué sirve y abre su «Cómo se hace» (el paso a paso del manual) sin salir del inicio.
 */
export function TuDia({ momentos, campo = false, onElegir }: { momentos: Momento[]; campo?: boolean; onElegir?: () => void }) {
  if (!momentos.length) return null;
  return (
    <section aria-labelledby="tu-dia">
      <h2 id="tu-dia" className="border-b-2 border-ink pb-2 text-[25px] leading-tight font-bold">Tu día, paso a paso</h2>
      <p className="mt-3 max-w-[60ch] text-[16px] text-muted">Toca una tarea para hacerla. Si es tu primera vez, abre «Cómo se hace».</p>
      <div className={`mt-6 grid gap-x-12 gap-y-9 ${campo ? "" : "lg:grid-cols-2"}`}>
        {momentos.map((m) => (
          <div key={m.momento}>
            <h3 className="font-display text-[22px] leading-tight font-bold text-primary">{m.momento}</h3>
            <ul className="mt-1.5">
              {m.tareas.map((t) => (
                <li key={t.code} className="border-t border-line py-3 first:border-t-0">
                  <Link href={t.href} onClick={onElegir} className="inline-flex items-center gap-1.5 text-[18px] leading-snug font-semibold text-ink underline-offset-4 hover:text-primary hover:underline">
                    {t.tarea}{t.fijada && <Star size={15} className="shrink-0 fill-gold text-warn" aria-label="Fijada por ti" />}
                  </Link>
                  {t.paraQue && <p className="mt-0.5 text-[16px] leading-snug text-muted">{t.paraQue}</p>}
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 text-[15px] text-muted">
                    {t.tarea !== t.label && <span>En el menú: {t.label}</span>}
                    {tieneAyuda(t.code) && (
                      <button type="button" onClick={() => { onElegir?.(); abrirAyuda(t.code); }} aria-label={`Cómo se hace: ${t.tarea}`}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline">
                        <CircleHelp size={16} aria-hidden="true" /> Cómo se hace
                      </button>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
