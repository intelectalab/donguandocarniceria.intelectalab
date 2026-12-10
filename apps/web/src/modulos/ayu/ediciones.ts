"use client";

// Manual y autoayuda: lo editado en la consola (AYU-04), pedido una vez por visita y compartido por todo el sistema.
import { useSyncExternalStore } from "react";
import { api, apiDescargar } from "@/lib/api";
import { manualEfectivo, type Ediciones, type ManualEfectivo, type ModuloConAyuda } from "./manual";
import type { DudaAyuda } from "./tipos";

let actual: ManualEfectivo = manualEfectivo();
let pedido = false;
const oyentes = new Set<() => void>();

function pedir() {
  if (pedido) return;
  pedido = true;
  // Si no llega, se sigue con el texto del sistema: la ayuda nunca deja de verse.
  api<{ ediciones: Ediciones }>("/v1/ayuda/ediciones")
    .then((r) => {
      actual = manualEfectivo(r.ediciones ?? {});
      oyentes.forEach((o) => o());
    })
    .catch(() => { pedido = false; });
}

function suscribir(o: () => void) {
  oyentes.add(o);
  pedir();
  return () => oyentes.delete(o);
}

const del_sistema = manualEfectivo();

/** El manual con lo editado en la consola (mientras llega, el texto del sistema). */
export function useManual(): ManualEfectivo {
  return useSyncExternalStore(suscribir, () => actual, () => del_sistema);
}

/** AYU-03: descarga el manual en PDF con lo que la persona ve (todo, o un módulo). La API vuelve a revisar qué puede abrir. */
export async function descargarManualPdf(modulos: ModuloConAyuda[], generales: DudaAyuda[], alcance: string): Promise<void> {
  const body = {
    alcance,
    modulos: modulos.map((m) => ({
      codigo: m.code, nombre: m.name, resumen: m.resumen || null, preguntas: m.preguntas,
      pantallas: m.pantallas.map((p) => ({
        codigo: p.code, nombre: p.name, queHaces: p.ayuda.queHaces, acciones: p.ayuda.acciones, pasos: p.ayuda.pasos, dudas: p.ayuda.dudas ?? [],
      })),
    })),
    generales,
  };
  await apiDescargar("/v1/ayuda/pdf", "manual-de-uso.pdf", body);
}
