"use client";

import { useState } from "react";
import { MarcoPublico } from "./MarcoPublico";
import { Banda, Boton, Portada, Pregunta } from "./piezas";
import { PREGUNTAS, TEMAS, type Tema } from "./preguntas";

export default function PaginaPreguntas() {
  const [tema, setTema] = useState<Tema | "Todas">("Todas");
  return (
    <MarcoPublico actual="preguntas">
      <main>
        <Portada titulo="Pregunta sin miedo" texto="Si no está aquí, escríbenos y te responde una persona." />
        <Banda>
          <div className="grid gap-x-[72px] gap-y-6 lg:grid-cols-[220px_1fr]">
            <div role="group" aria-label="Temas" className="flex flex-wrap content-start gap-x-6 lg:flex-col">
              {(["Todas", ...TEMAS] as const).map((t) => (
                <button key={t} type="button" aria-pressed={t === tema} onClick={() => setTema(t)}
                  className={`cursor-pointer py-2.5 text-left text-[20px] underline-offset-[7px] lg:text-[22px] ${t === tema ? "font-bold text-primary underline" : "hover:underline"}`}>{t}</button>
              ))}
            </div>
            <div aria-live="polite">{PREGUNTAS.filter((q) => tema === "Todas" || q.tema === tema).map((q) => <Pregunta key={q.p} p={q.p} r={q.r} />)}</div>
          </div>
        </Banda>
        <Banda fondo="vino" className="py-12">
          <div className="flex flex-wrap items-center justify-between gap-x-14 gap-y-6">
            <div><h2 className="font-display text-[clamp(34px,3.6vw,48px)] leading-[1.03] font-extrabold">¿No encontraste tu respuesta?</h2><p className="mt-3 text-[20px] text-[#fff4e6]">Escríbenos o déjanos tus datos.</p></div>
            <Boton href="/contacto">Ir a contacto</Boton>
          </div>
        </Banda>
      </main>
    </MarcoPublico>
  );
}
