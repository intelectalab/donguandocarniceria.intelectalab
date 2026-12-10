// Manual y autoayuda · consola (AYU-04): catálogo de lo que se puede escribir y su estado.
import type { Tone } from "@/components/ui";
import { MODULOS } from "@/lib/modulos";
import { AYUDAS_DEL_SISTEMA, PREGUNTAS_GENERALES, huella } from "./manual";

export type TipoAyuda = "SCREEN" | "MODULE" | "GENERAL";
export type EstadoAyuda = "SISTEMA" | "EDITADA" | "CAMBIO" | "SIN";
export type MetaEdicion = { clave: string; tipo: TipoAyuda; version: number; base_hash: string | null; por: string | null; motivo: string | null; actualizado: string | null };
export type ItemManual = { clave: string; tipo: TipoAyuda; nombre: string; modulo: string; moduloNombre: string; base: unknown; edicion: MetaEdicion | null; estado: EstadoAyuda };

export const ESTADOS_AYUDA: Record<EstadoAyuda, [string, Tone]> = {
  SISTEMA: ["Texto del sistema", "neutral"],
  EDITADA: ["Editada en la consola", "ok"],
  CAMBIO: ["Editada · el sistema cambió", "warn"],
  SIN: ["Sin ayuda todavía", "bad"],
};
export const TIPOS_AYUDA: Record<TipoAyuda, string> = { SCREEN: "Pantalla", MODULE: "Resumen del módulo", GENERAL: "Preguntas del sistema" };

/** Clave → tipo, igual que la API. */
export function tipoDeClave(clave: string): TipoAyuda | null {
  if (/^[A-Z0-9]{3}-\d{2}$/.test(clave)) return "SCREEN";
  if (/^MOD-[A-Z0-9]{3}$/.test(clave)) return "MODULE";
  return clave === "GENERAL" ? "GENERAL" : null;
}

/** El texto del sistema (repositorio) de una clave, o null si no tiene. */
export function baseDe(clave: string): unknown {
  const tipo = tipoDeClave(clave);
  if (tipo === "GENERAL") return { preguntas: PREGUNTAS_GENERALES };
  const code = tipo === "MODULE" ? clave.slice(4) : clave.slice(0, 3);
  const a = AYUDAS_DEL_SISTEMA.find((x) => x.modulo === code);
  if (!a) return null;
  return tipo === "MODULE" ? { resumen: a.resumen, preguntas: a.preguntas ?? [] } : a.pantallas[clave] ?? null;
}

/** Nombre y módulo de una clave, para mostrar (nunca la clave). */
export function nombreDe(clave: string): { nombre: string; moduloNombre: string } {
  const tipo = tipoDeClave(clave);
  if (tipo === "GENERAL") return { nombre: "Preguntas frecuentes del sistema", moduloNombre: "Todo el sistema" };
  const m = MODULOS.find((x) => x.code === (tipo === "MODULE" ? clave.slice(4) : clave.slice(0, 3)));
  if (tipo === "MODULE") return { nombre: `Resumen y preguntas de ${m?.name ?? "el módulo"}`, moduloNombre: m?.name ?? "—" };
  return { nombre: m?.screens.find((p) => p.code === clave)?.name ?? "Pantalla", moduloNombre: m?.name ?? "—" };
}

export function estadoDe(base: unknown, edicion: MetaEdicion | null): EstadoAyuda {
  if (edicion) return base && edicion.base_hash && edicion.base_hash !== huella(base) ? "CAMBIO" : "EDITADA";
  return base ? "SISTEMA" : "SIN";
}

/** Todo lo que se puede escribir: las preguntas generales, y por módulo su resumen y cada pantalla. */
export function catalogoDelManual(ediciones: MetaEdicion[]): ItemManual[] {
  const porClave = new Map(ediciones.map((e) => [e.clave, e]));
  const item = (clave: string, tipo: TipoAyuda, nombre: string, modulo: string, moduloNombre: string): ItemManual => {
    const base = baseDe(clave);
    const edicion = porClave.get(clave) ?? null;
    return { clave, tipo, nombre, modulo, moduloNombre, base, edicion, estado: estadoDe(base, edicion) };
  };
  return [
    item("GENERAL", "GENERAL", "Preguntas frecuentes del sistema", "", "Todo el sistema"),
    ...MODULOS.flatMap((m) => [
      item(`MOD-${m.code}`, "MODULE", `Resumen y preguntas de ${m.name}`, m.code, m.name),
      ...m.screens.map((p) => item(p.code, "SCREEN", p.name, m.code, m.name)),
    ]),
  ];
}
