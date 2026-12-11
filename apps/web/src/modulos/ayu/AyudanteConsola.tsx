"use client";

import { useMemo } from "react";
import { apiConsola } from "@/lib/consola";
import { PanelAyudante, type FuenteAyudante } from "./Ayudante";
import { PREGUNTAS_CONSOLA, manualConsola } from "./consola-manual";

/** Ayudante de la consola (Alt+K): datos de control de la plataforma y el manual de la consola. No guarda las preguntas. */
export function AyudanteConsola() {
  const fuente = useMemo<FuenteAyudante>(() => {
    const modulos = manualConsola();
    const rutas = new Set(modulos.flatMap((m) => m.pantallas.map((p) => p.code)));
    return {
      llamar: (ruta, opciones) => apiConsola(`/asistente${ruta}`, opciones),
      modulos, generales: PREGUNTAS_CONSOLA,
      pantallaDe: (ruta) => (rutas.has(ruta) ? ruta : null),
      enElManual: (p) => `/consola/manual?pantalla=${encodeURIComponent(p.href)}`, manual: "/consola/manual", soporte: null,
      subtitulo: "Datos de control y manual de la consola · Alt+K",
      bienvenida: "Pregúntame por tickets, pruebas por vencer, mora, una empresa o cómo hacer algo en la consola.",
      ejemplo: "Por ejemplo: ¿qué empresas están en mora?",
      guardado: "gc-ayudante-consola",
    };
  }, []);
  return <PanelAyudante fuente={fuente} />;
}
