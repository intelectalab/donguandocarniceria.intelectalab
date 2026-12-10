// Manual y autoayuda (AYU): índice del contenido, búsqueda y qué ayuda ve cada persona.
import { MODULOS, rutaPantalla, type GrupoDelMenu } from "@/lib/modulos";
import type { AreaDestacada, AyudaModulo, AyudaPantalla, DudaAyuda } from "./tipos";
import { ayudaPed } from "./contenido/ped";
import { ayudaPos } from "./contenido/pos";
import { ayudaCli } from "./contenido/cli";
import { ayudaSeg } from "./contenido/seg";
import { PREGUNTAS_GENERALES } from "./contenido/generales";

/** Texto del sistema: módulos con ayuda escrita en el repositorio. Lo editado en la consola (AYU-04) manda sobre esto. */
export const AYUDAS_DEL_SISTEMA: AyudaModulo[] = [ayudaSeg, ayudaCli, ayudaPed, ayudaPos];
export { PREGUNTAS_GENERALES };

/** Lo editado en la consola, por clave: «PED-02» (pantalla), «MOD-PED» (resumen y preguntas del módulo), «GENERAL». */
export type Ediciones = Record<string, unknown>;
/** El manual que se muestra: el texto del sistema con lo editado encima. */
export type ManualEfectivo = { ayudas: AyudaModulo[]; generales: DudaAyuda[] };

const ORDEN = new Map(MODULOS.map((m, i) => [m.code, i]));

/** Junta el texto del sistema con lo editado en la consola (lo editado manda), en el orden del menú. */
export function manualEfectivo(ediciones: Ediciones = {}): ManualEfectivo {
  const porModulo = new Map(AYUDAS_DEL_SISTEMA.map((a) => [a.modulo, { ...a, pantallas: { ...a.pantallas } }]));
  const modulo = (code: string) => {
    if (!porModulo.has(code)) porModulo.set(code, { modulo: code, resumen: "", pantallas: {} });
    return porModulo.get(code)!;
  };
  let generales = PREGUNTAS_GENERALES;
  for (const [clave, valor] of Object.entries(ediciones)) {
    if (!valor || typeof valor !== "object") continue;
    if (clave === "GENERAL") generales = (valor as { preguntas: DudaAyuda[] }).preguntas ?? [];
    else if (clave.startsWith("MOD-")) Object.assign(modulo(clave.slice(4)), valor as Pick<AyudaModulo, "resumen" | "preguntas">);
    else if (/^[A-Z0-9]{3}-\d{2}$/.test(clave)) modulo(clave.slice(0, 3)).pantallas[clave] = valor as AyudaPantalla;
  }
  const ayudas = [...porModulo.values()].sort((a, b) => (ORDEN.get(a.modulo) ?? 999) - (ORDEN.get(b.modulo) ?? 999));
  return { ayudas, generales };
}

const DEL_SISTEMA = manualEfectivo();

/** Huella corta de un texto del sistema (para avisar en la consola si cambió después de editarlo). */
export function huella(x: unknown): string {
  const s = JSON.stringify(x ?? null);
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x5bd1e995);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

/** Pantallas de la cuenta de cada persona: las ve todo el que entra, tenga o no el módulo. */
const DE_LA_CUENTA: Record<string, string> = { "SEG-06": "/perfil", "SEG-07": "/perfil/sesiones" };

/** Accesos directos del centro de ayuda; solo salen si la persona ve esa pantalla. */
export const DESTACADAS: AreaDestacada[] = [
  { pantalla: "PED-02", titulo: "Tomar un pedido", texto: "Cliente, entrega, franja, productos y pago en una sola pantalla." },
  { pantalla: "POS-02", titulo: "Vender en el mostrador", texto: "Venta por peso, cobro con varios medios y comprobante al instante." },
  { pantalla: "CLI-06", titulo: "Fijar la dirección en el mapa", texto: "Pin, referencia y zona de reparto para que el pedido llegue." },
  { pantalla: "SEG-08", titulo: "Usuarios y accesos", texto: "Alta de usuarios, roles, marcas y locales que puede ver cada uno." },
];

export type PantallaConAyuda = { code: string; name: string; href: string; modulo: string; moduloNombre: string; ayuda: AyudaPantalla };
export type ModuloConAyuda = { code: string; name: string; resumen: string; pantallas: PantallaConAyuda[]; preguntas: DudaAyuda[] };

/** Dirección real de una pantalla: las de la cuenta viven en /perfil. */
export const hrefDe = (pantalla: string) =>
  DE_LA_CUENTA[pantalla] ?? rutaPantalla(pantalla.slice(0, 3), pantalla);

/** Código de la pantalla abierta según la dirección (/m/ped/ped-03/… → PED-03), o null. */
export function pantallaDeRuta(pathname: string): string | null {
  const cuenta = Object.entries(DE_LA_CUENTA).sort((a, b) => b[1].length - a[1].length).find(([, href]) => pathname === href || pathname.startsWith(`${href}/`));
  if (cuenta) return cuenta[0];
  const m = /^\/m\/[a-z0-9]+\/([a-z0-9]+-\d+)/.exec(pathname);
  return m ? m[1].toUpperCase() : null;
}

/**
 * La ayuda que ve una persona: solo de los módulos de su menú (activos en la empresa y con acceso de su rol)
 * y de las pantallas que puede abrir, más las de su cuenta. Así no se le explica lo que no puede usar.
 */
export function ayudaDeLaPersona(menu: GrupoDelMenu[], manual: ManualEfectivo = DEL_SISTEMA): ModuloConAyuda[] {
  const visibles = new Set(menu.flatMap((g) => g.modulos.filter((m) => m.enabled).flatMap((m) => m.visibles.map((p) => p.code))));
  Object.keys(DE_LA_CUENTA).forEach((c) => visibles.add(c));
  return manual.ayudas.flatMap((a) => {
    const modulo = MODULOS.find((m) => m.code === a.modulo);
    if (!modulo) return [];
    const pantallas = modulo.screens
      .filter((p) => visibles.has(p.code) && a.pantallas[p.code])
      .map((p) => ({ code: p.code, name: p.name, href: hrefDe(p.code), modulo: modulo.code, moduloNombre: modulo.name, ayuda: a.pantallas[p.code] }));
    return pantallas.length ? [{ code: modulo.code, name: modulo.name, resumen: a.resumen, pantallas, preguntas: a.preguntas ?? [] }] : [];
  });
}

/** La ayuda de una pantalla, si la persona la puede ver. */
export const ayudaDePantalla = (modulos: ModuloConAyuda[], codigo: string | null) =>
  codigo ? modulos.flatMap((m) => m.pantallas).find((p) => p.code === codigo) ?? null : null;

/** Hay ayuda escrita para esa pantalla (sin mirar quién la ve). */
export const tieneAyuda = (codigo: string | null, manual: ManualEfectivo = DEL_SISTEMA) =>
  Boolean(codigo && manual.ayudas.find((a) => a.modulo === codigo.slice(0, 3))?.pantallas[codigo]);

/** Texto sin mayúsculas ni tildes, para buscar como en el resto del sistema. */
export const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const palabras = (q: string) => normalizar(q).split(/\s+/).filter(Boolean);
const contiene = (texto: string, ps: string[]) => {
  const t = normalizar(texto);
  return ps.every((p) => t.includes(p));
};
const textoDe = (p: PantallaConAyuda) => [
  p.name, p.moduloNombre, p.ayuda.queHaces, ...p.ayuda.pasos, ...(p.ayuda.claves ?? []),
  ...p.ayuda.acciones.flatMap((a) => [a.boton, a.hace]), ...(p.ayuda.dudas ?? []).flatMap((d) => [d.pregunta, d.respuesta]),
].join(" ");

/** Filtra módulos y pantallas por lo que se escribe: todas las palabras, en cualquier parte de la ayuda. */
export function filtrarAyuda(modulos: ModuloConAyuda[], q: string): ModuloConAyuda[] {
  const ps = palabras(q);
  if (!ps.length) return modulos;
  return modulos.flatMap((m) => {
    if (contiene(`${m.name} ${m.resumen}`, ps)) return [m];
    const pantallas = m.pantallas.filter((p) => contiene(textoDe(p), ps));
    return pantallas.length ? [{ ...m, pantallas }] : [];
  });
}

/** Preguntas frecuentes: las generales del sistema y las de los módulos que ve la persona, filtradas por la búsqueda. */
export function preguntasFrecuentes(modulos: ModuloConAyuda[], q: string, generales: DudaAyuda[] = PREGUNTAS_GENERALES): (DudaAyuda & { modulo?: string })[] {
  const todas: (DudaAyuda & { modulo?: string })[] = [...generales, ...modulos.flatMap((m) => m.preguntas.map((p) => ({ ...p, modulo: m.name })))];
  const ps = palabras(q);
  return ps.length ? todas.filter((p) => contiene(`${p.pregunta} ${p.respuesta} ${p.modulo ?? ""}`, ps)) : todas;
}
