// Manual y autoayuda (AYU): índice del contenido, búsqueda y qué ayuda ve cada persona.
import { GRUPOS, MODULOS, pantallaVisible, rutaPantalla, type GrupoDelMenu } from "@/lib/modulos";
import type { AreaDestacada, AyudaModulo, AyudaPantalla, DudaAyuda } from "./tipos";
import { ayudaPed } from "./contenido/ped";
import { ayudaPos } from "./contenido/pos";
import { ayudaCli } from "./contenido/cli";
import { ayudaSeg } from "./contenido/seg";
import { ayudaCat } from "./contenido/cat";
import { ayudaWeb } from "./contenido/web";
import { ayudaFac } from "./contenido/fac";
import { ayudaCaj } from "./contenido/caj";
import { ayudaGas } from "./contenido/gas";
import { ayudaTab } from "./contenido/tab";
import { ayudaAlm } from "./contenido/alm";
import { ayudaPre } from "./contenido/pre";
import { ayudaDel } from "./contenido/del";
import { ayudaPro } from "./contenido/pro";
import { ayudaDes } from "./contenido/des";
import { ayudaRec } from "./contenido/rec";
import { ayudaCal } from "./contenido/cal";
import { ayudaEqu } from "./contenido/equ";
import { ayudaEtq } from "./contenido/etq";
import { ayudaCom } from "./contenido/com";
import { ayudaGrj } from "./contenido/grj";
import { ayudaCnt } from "./contenido/cnt";
import { ayudaCsg } from "./contenido/csg";
import { ayudaB2b } from "./contenido/b2b";
import { ayudaCmp } from "./contenido/cmp";
import { ayudaCrm } from "./contenido/crm";
import { ayudaAds } from "./contenido/ads";
import { ayudaTel } from "./contenido/tel";
import { ayudaFlo } from "./contenido/flo";
import { ayudaPer } from "./contenido/per";
import { ayudaPrs } from "./contenido/prs";
import { ayudaPlt } from "./contenido/plt";
import { ayudaMae } from "./contenido/mae";
import { ayudaInt } from "./contenido/int";
import { ayudaAud } from "./contenido/aud";
import { ayudaSus } from "./contenido/sus";
import { ayudaOnb } from "./contenido/onb";
import { ayudaSep } from "./contenido/sep";
import { ayudaOps } from "./contenido/ops";
import { ayudaApi } from "./contenido/api";
import { PREGUNTAS_GENERALES } from "./contenido/generales";

/** Texto del sistema: módulos con ayuda escrita en el repositorio. Lo editado en la consola (AYU-04) manda sobre esto. */
export const AYUDAS_DEL_SISTEMA: AyudaModulo[] = [ayudaSeg, ayudaCat, ayudaCli, ayudaPed, ayudaPos, ayudaWeb, ayudaAlm, ayudaPre, ayudaDel, ayudaFac, ayudaCaj, ayudaGas, ayudaTab, ayudaPro, ayudaDes, ayudaRec, ayudaCal, ayudaEqu, ayudaEtq, ayudaCom, ayudaGrj, ayudaCnt, ayudaCsg, ayudaB2b, ayudaCmp, ayudaCrm, ayudaAds, ayudaTel, ayudaFlo, ayudaPer, ayudaPrs, ayudaPlt, ayudaMae, ayudaInt, ayudaAud, ayudaSus, ayudaOnb, ayudaSep, ayudaOps, ayudaApi];
export { PREGUNTAS_GENERALES };

/** Lo editado en la consola, por clave: «PED-02» (pantalla), «MOD-PED» (resumen y preguntas del módulo), «GENERAL». */
export type Ediciones = Record<string, unknown>;
/** El manual que se muestra: el texto del sistema con lo editado encima. */
export type ManualEfectivo = { ayudas: AyudaModulo[]; generales: DudaAyuda[] };

/** Orden del menú: grupo por grupo, cada uno con sus módulos en orden. */
const ORDEN = new Map(GRUPOS.flatMap((g) => g.mods).map((code, i) => [code, i]));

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

export type PantallaConAyuda = {
  code: string; name: string; href: string; modulo: string; moduloNombre: string; ayuda: AyudaPantalla;
  /** Por qué la persona no puede abrirla (solo al ver el manual entero o el de otro rol). */
  bloqueo?: string;
  /** Roles de la empresa que usan la pantalla (solo para quien ve el manual entero). */
  aplicaA?: string[];
};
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

/**
 * Perfiles del centro de ayuda (los da la API solo a quien administra usuarios o roles): los módulos encendidos en
 * la empresa y los que usa cada rol. Con ellos se ve el manual entero o el de un rol, y «Aplica a» en cada pantalla.
 */
export type PerfilAyuda = { code: string; name: string; modulos: string[] };
export type PerfilesAyuda = { completo: boolean; encendidos: string[]; roles: PerfilAyuda[] };
export const SIN_PERFILES: PerfilesAyuda = { completo: false, encendidos: [], roles: [] };

/** Filtros de perfil: lo que la persona puede usar, todo el manual o el código de un rol. */
export const PERFIL_MIO = "MIO";
export const PERFIL_TODOS = "TODOS";

const esDeLaCuenta = (codigo: string) => codigo in DE_LA_CUENTA;

/** Roles que usan una pantalla: el módulo encendido, con acceso del rol y la pantalla en su menú. */
function aplicaA(modulo: string, codigo: string, perfiles: PerfilesAyuda): string[] {
  if (esDeLaCuenta(codigo)) return ["Todos los roles"];
  if (!perfiles.encendidos.includes(modulo)) return [];
  const p = MODULOS.find((m) => m.code === modulo)?.screens.find((s) => s.code === codigo);
  if (!p) return [];
  return perfiles.roles.filter((r) => r.modulos.includes(modulo) && pantallaVisible(modulo, p, [r.code])).map((r) => r.name);
}

/**
 * La ayuda según el perfil elegido en el centro de ayuda:
 * - «Lo que puedo usar»: lo de su menú (como siempre).
 * - «Todos»: todo lo escrito; lo que la persona no puede abrir sale con candado y su motivo.
 * - Un rol: lo que ese rol usa en la empresa, también con candado lo que la persona no abre.
 * Sin perfiles (quien no administra usuarios ni roles) siempre es «Lo que puedo usar».
 */
export function ayudaPorPerfil(menu: GrupoDelMenu[], perfiles: PerfilesAyuda, perfil: string, manual: ManualEfectivo = DEL_SISTEMA): ModuloConAyuda[] {
  const conRoles = (ms: ModuloConAyuda[]) => perfiles.completo
    ? ms.map((m) => ({ ...m, pantallas: m.pantallas.map((p) => ({ ...p, aplicaA: aplicaA(m.code, p.code, perfiles) })) }))
    : ms;
  if (!perfiles.completo || perfil === PERFIL_MIO) return conRoles(ayudaDeLaPersona(menu, manual));

  const mias = new Set(menu.flatMap((g) => g.modulos.filter((m) => m.enabled).flatMap((m) => m.visibles.map((p) => p.code))));
  Object.keys(DE_LA_CUENTA).forEach((c) => mias.add(c));
  const rol = perfil === PERFIL_TODOS ? null : perfiles.roles.find((r) => r.code === perfil);
  if (perfil !== PERFIL_TODOS && !rol) return conRoles(ayudaDeLaPersona(menu, manual));

  return conRoles(manual.ayudas.flatMap((a) => {
    const modulo = MODULOS.find((m) => m.code === a.modulo);
    if (!modulo) return [];
    const encendido = perfiles.encendidos.includes(modulo.code);
    const pantallas = modulo.screens
      .filter((p) => a.pantallas[p.code])
      .filter((p) => rol
        ? esDeLaCuenta(p.code) || (encendido && rol.modulos.includes(modulo.code) && pantallaVisible(modulo.code, p, [rol.code]))
        : esDeLaCuenta(p.code) || pantallaVisible(modulo.code, p, ["GERENTE"]))
      .map((p): PantallaConAyuda => ({
        code: p.code, name: p.name, href: hrefDe(p.code), modulo: modulo.code, moduloNombre: modulo.name, ayuda: a.pantallas[p.code],
        bloqueo: mias.has(p.code) ? undefined
          : !encendido ? "Este módulo no está encendido en tu empresa."
          : "Tu rol no puede abrir esta pantalla.",
      }));
    return pantallas.length ? [{ code: modulo.code, name: modulo.name, resumen: a.resumen, pantallas, preguntas: a.preguntas ?? [] }] : [];
  }));
}
