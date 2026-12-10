"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { PageHeader, Tabs } from "@/components/ui";
import { BuscadorAyuda, FichaPantalla, Preguntas, SinResultados } from "@/modulos/ayu/componentes";
import { PREGUNTAS_CONSOLA, RESUMEN_CONSOLA, manualConsola } from "@/modulos/ayu/consola-manual";
import { filtrarAyuda, normalizar } from "@/modulos/ayu/manual";

/** Manual de la consola: la ayuda de cada pantalla de la consola, por grupo del menú, con buscador y preguntas frecuentes. */
export default function ManualDeLaConsola() {
  return <Suspense><Manual /></Suspense>;
}

function Manual() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const grupos = useMemo(() => manualConsola(), []);
  const filtrados = useMemo(() => filtrarAyuda(grupos, q), [grupos, q]);
  const preguntas = useMemo(() => {
    const ps = normalizar(q).split(/\s+/).filter(Boolean);
    return PREGUNTAS_CONSOLA.filter((p) => ps.every((x) => normalizar(`${p.pregunta} ${p.respuesta}`).includes(x)));
  }, [q]);
  const total = filtrados.reduce((n, m) => n + m.pantallas.length, 0);

  // La pantalla elegida va en la dirección (?pantalla=/consola/…), para volver o compartir el enlace.
  const pedida = params.get("pantalla");
  const todas = filtrados.flatMap((m) => m.pantallas);
  const pantalla = todas.find((p) => p.href === pedida) ?? todas[0] ?? null;
  const grupo = pantalla ? filtrados.find((m) => m.code === pantalla.modulo) : undefined;
  const elegir = (ruta: string) => router.replace(`/consola/manual?pantalla=${encodeURIComponent(ruta)}`, { scroll: false });
  const ficha = useRef<HTMLElement>(null);
  const abrir = (ruta: string) => {
    elegir(ruta);
    requestAnimationFrame(() => ficha.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="grid gap-6">
      <PageHeader description={RESUMEN_CONSOLA} />
      <BuscadorAyuda value={q} onChange={setQ} placeholder="¿Qué necesitas hacer? Busca por acción, pantalla o palabra (ej.: suspender, cobro, respaldo, ticket)" />

      {filtrados.length === 0 ? <SinResultados q={q.trim()} /> : (
        <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav aria-label="Grupos de la consola" className="grid gap-1.5">
            <h2 className="px-1 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">Grupos ({filtrados.length}) · {total === 1 ? "1 pantalla" : `${total} pantallas`}</h2>
            {filtrados.map((m) => {
              const activo = m.code === grupo?.code;
              return (
                <button key={m.code} type="button" onClick={() => abrir(m.pantallas[0].href)} aria-current={activo ? "true" : undefined}
                  className={`flex cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-3 text-left transition-colors ${
                    activo ? "border-primary bg-primary-soft text-ink" : "border-line bg-surface text-ink hover:border-primary"}`}>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13.5px] font-semibold ${activo ? "text-primary" : ""}`}>{m.name}</span>
                    <span className="line-clamp-2 text-[12px] text-muted">{m.resumen}</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 opacity-70" aria-hidden="true" />
                </button>
              );
            })}
          </nav>

          {pantalla && grupo && (
            <article ref={ficha} className="grid min-w-0 scroll-mt-4 gap-5 rounded-xl border border-line bg-surface p-4 shadow-card sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[18px] font-semibold text-ink">{grupo.name}</h2>
                  <p className="mt-0.5 text-[13px] text-muted">{grupo.pantallas.length === 1 ? "1 pantalla con ayuda" : `${grupo.pantallas.length} pantallas con ayuda`}</p>
                </div>
                {/* Las páginas internas (ficha, edición) se abren desde su lista: solo se enlazan las del menú. */}
                {!/\/(ficha|editar|nueva|estado)$/.test(pantalla.href) && (
                  <Link href={pantalla.href} className="inline-flex items-center gap-1.5 rounded-[9px] border border-line px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-surface-2">
                    Ir a esta pantalla <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>
              <Tabs value={pantalla.href} onChange={elegir} tabs={grupo.pantallas.map((p) => ({ key: p.href, label: p.name }))} />
              <FichaPantalla pantalla={pantalla} />
            </article>
          )}
        </div>
      )}

      <section className="grid gap-3" aria-label="Preguntas frecuentes">
        <div>
          <h2 className="text-[16px] font-semibold text-ink">Preguntas frecuentes</h2>
          <p className="text-[13px] text-muted">Respuestas rápidas a las dudas más comunes de la consola.</p>
        </div>
        {preguntas.length > 0 ? <Preguntas preguntas={preguntas} /> : <SinResultados q={q.trim()} />}
      </section>
    </div>
  );
}
