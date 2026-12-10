"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronRight, LifeBuoy, Sparkles } from "lucide-react";
import { PageHeader, Tabs } from "@/components/ui";
import { BotonPdf, BuscadorAyuda, FichaPantalla, Preguntas, SinResultados, useAyuda } from "@/modulos/ayu/componentes";
import { DESTACADAS, ayudaDePantalla, filtrarAyuda, preguntasFrecuentes } from "@/modulos/ayu/manual";

/** Manual y autoayuda: el centro de ayuda con los módulos que usa la persona, su ayuda por pantalla y las preguntas frecuentes. */
export default function CentroDeAyuda() {
  return <Suspense><Centro /></Suspense>;
}

function Centro() {
  const router = useRouter();
  const params = useSearchParams();
  const { modulos, generales, soporte } = useAyuda();
  const [q, setQ] = useState("");

  const filtrados = useMemo(() => filtrarAyuda(modulos, q), [modulos, q]);
  const preguntas = useMemo(() => preguntasFrecuentes(modulos, q, generales), [modulos, q, generales]);
  const destacadas = DESTACADAS.filter((d) => ayudaDePantalla(modulos, d.pantalla));

  // La pantalla elegida va en la dirección (?pantalla=…), para volver o compartir el enlace. Si la búsqueda la deja
  // fuera, se muestra la primera que coincide.
  const pedida = params.get("pantalla")?.toUpperCase() ?? null;
  const todas = filtrados.flatMap((m) => m.pantallas);
  const pantalla = todas.find((p) => p.code === pedida) ?? todas[0] ?? null;
  const modulo = pantalla ? filtrados.find((m) => m.code === pantalla.modulo) : undefined;
  const elegir = (codigo: string) => router.replace(`/ayuda?pantalla=${codigo.toLowerCase()}`, { scroll: false });
  // Desde la lista o las destacadas, la ficha se trae a la vista (en el celular queda debajo de la lista).
  const ficha = useRef<HTMLElement>(null);
  const abrir = (codigo: string) => {
    elegir(codigo);
    requestAnimationFrame(() => ficha.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="grid gap-6">
      <PageHeader description="Guía de los módulos que usas: qué hace cada pantalla, sus botones, el paso a paso y las dudas más comunes."
        actions={<BotonPdf modulos={modulos} generales={generales} />} />

      <BuscadorAyuda value={q} onChange={setQ} placeholder="¿Qué necesitas hacer? Busca por acción, pantalla o palabra (ej.: franja, cobro, pin, contraseña)" />

      {!q.trim() && destacadas.length > 0 && (
        <section className="grid gap-2.5" aria-label="Áreas de ayuda destacadas">
          <h2 className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">
            <Sparkles size={14} aria-hidden="true" /> Áreas destacadas
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {destacadas.map((d) => (
              <button key={d.pantalla} type="button" onClick={() => abrir(d.pantalla)}
                className="cursor-pointer rounded-xl border border-line bg-surface p-4 text-left shadow-card transition-colors hover:border-primary">
                <p className="text-[14px] font-semibold text-primary">{d.titulo}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{d.texto}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {modulos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-[14px] text-muted">
          Todavía no hay ayuda escrita para los módulos que usas. La estamos preparando por grupos; mientras tanto, revisa las preguntas frecuentes.
        </div>
      ) : filtrados.length === 0 ? (
        <SinResultados q={q.trim()} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav aria-label="Módulos con ayuda" className="grid gap-1.5">
            <h2 className="px-1 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">Módulos ({filtrados.length})</h2>
            {filtrados.map((m) => {
              const activo = m.code === modulo?.code;
              return (
                <button key={m.code} type="button" onClick={() => abrir(m.pantallas[0].code)} aria-current={activo ? "true" : undefined}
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

          {pantalla && modulo && (
            <article ref={ficha} className="grid min-w-0 scroll-mt-4 gap-5 rounded-xl border border-line bg-surface p-4 shadow-card sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[18px] font-semibold text-ink">{modulo.name}</h2>
                  <p className="mt-0.5 text-[13px] text-muted">{modulo.pantallas.length === 1 ? "1 pantalla con ayuda" : `${modulo.pantallas.length} pantallas con ayuda`}</p>
                </div>
                <Link href={pantalla.href} className="inline-flex items-center gap-1.5 rounded-[9px] border border-line px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-surface-2">
                  Ir a esta pantalla <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
              <Tabs value={pantalla.code} onChange={elegir} tabs={modulo.pantallas.map((p) => ({ key: p.code, label: p.name }))} />
              <FichaPantalla pantalla={pantalla} />
            </article>
          )}
        </div>
      )}

      <section className="grid gap-3" aria-label="Preguntas frecuentes">
        <div>
          <h2 className="text-[16px] font-semibold text-ink">Preguntas frecuentes</h2>
          <p className="text-[13px] text-muted">Respuestas rápidas a las dudas más comunes.</p>
        </div>
        {preguntas.length > 0 ? <Preguntas preguntas={preguntas} /> : <SinResultados q={q.trim()} />}
        {soporte && (
          <Link href="/soporte" className="inline-flex w-fit items-center gap-2 text-[13.5px] font-medium text-primary hover:underline">
            <LifeBuoy size={15} aria-hidden="true" /> ¿No encontraste la respuesta? Pide ayuda a soporte
          </Link>
        )}
      </section>
    </div>
  );
}
