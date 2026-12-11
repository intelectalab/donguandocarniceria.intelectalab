// Ayudante (Alt+K): busca la respuesta en el manual de la persona (solo los módulos y pantallas de su menú).
import { normalizar, type ModuloConAyuda, type PantallaConAyuda } from "./manual";
import type { DudaAyuda } from "./tipos";

/** Lo que se encontró en el manual: la ayuda de una pantalla o una pregunta frecuente. */
export type HalladoEnManual =
  | { tipo: "pantalla"; pantalla: PantallaConAyuda }
  | { tipo: "duda"; duda: DudaAyuda; modulo?: string };

/** Palabras que no ayudan a encontrar el tema («¿cómo hago para…?»). */
const VACIAS = new Set([
  "como", "donde", "que", "cual", "cuales", "cuando", "quien", "para", "por", "una", "uno", "unos", "unas", "los", "las", "del", "con",
  "sin", "puedo", "puede", "pueden", "hago", "hace", "hacer", "quiero", "tengo", "tiene", "mis", "esta", "este", "esto", "estos", "estas",
  "ver", "veo", "hay", "son", "sus", "nos", "les", "algo", "aqui", "alli", "ahi", "pantalla", "sistema", "favor", "porfa", "ayuda",
  "ayudame", "dime", "debo", "sirve", "creo", "crear", "agrego", "agregar", "hacerlo", "significa", "pasos", "paso", "manera", "forma", "mas", "muy", "pero", "solo", "cada",
]);

/** «Esta pantalla», «aquí»: la pregunta es sobre la pantalla abierta. */
const DE_ESTA_PANTALLA = /\b(aqui|esta pantalla|en esta|que hago|para que sirve esto)\b/;

// Con un espacio delante: así una palabra se busca desde su inicio («caja» no encuentra «encajar»).
const plano = (s: string) => ` ${normalizar(s).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim()}`;

/** Palabras con peso de la pregunta: sin las vacías y, las largas, sin la última letra («pedidos» → «pedido»). */
export function palabrasDe(pregunta: string): string[] {
  return plano(pregunta).trim().split(" ")
    .filter((p) => p.length > 2 && !VACIAS.has(p))
    .map((p) => (p.length > 4 ? p.slice(0, -1) : p));
}

const textoDePantalla = (p: PantallaConAyuda) => plano([
  p.ayuda.queHaces, ...p.ayuda.pasos, ...p.ayuda.acciones.flatMap((a) => [a.boton, a.hace]),
  ...(p.ayuda.dudas ?? []).flatMap((d) => [d.pregunta, d.respuesta]),
].join(" "));

/**
 * Lo más parecido a la pregunta en el manual de la persona. Cada palabra suma según dónde aparece: en el nombre de la
 * pantalla o en la pregunta frecuente 3, en las palabras clave o el nombre del módulo 2, en el resto del texto 1; y
 * según lo rara que es: «anular» pesa más que «pedido», que sale en casi todo el manual. Se queda con lo que suma al
 * menos 2 y el 60 % de lo mejor, para no mostrar temas que solo comparten una palabra común.
 */
export function buscarEnElManual(modulos: ModuloConAyuda[], generales: DudaAyuda[], pregunta: string, pantallaAbierta: string | null, limite = 3): HalladoEnManual[] {
  const texto = plano(pregunta);
  const abierta = pantallaAbierta ? modulos.flatMap((m) => m.pantallas).find((p) => p.code === pantallaAbierta) : undefined;
  const palabras = palabrasDe(pregunta).map((p) => ` ${p}`);
  if (abierta && DE_ESTA_PANTALLA.test(texto) && palabras.length <= 1) return [{ tipo: "pantalla", pantalla: abierta }];
  if (!palabras.length) return [];

  type Candidato = { hallado: HalladoEnManual; fuerte: string; medio: string; resto: string; extra: number };
  const candidatos: Candidato[] = [];
  for (const m of modulos) {
    for (const p of m.pantallas) {
      candidatos.push({ hallado: { tipo: "pantalla", pantalla: p }, fuerte: plano(p.name), medio: plano(`${(p.ayuda.claves ?? []).join(" ")} ${m.name}`),
        resto: textoDePantalla(p), extra: abierta && p.code === abierta.code ? 0.5 : 0 });   // a igualdad, la pantalla en la que está
    }
    for (const d of m.preguntas) candidatos.push({ hallado: { tipo: "duda", duda: d, modulo: m.name }, fuerte: plano(d.pregunta), medio: plano(m.name), resto: plano(d.respuesta), extra: 0 });
  }
  for (const d of generales) candidatos.push({ hallado: { tipo: "duda", duda: d }, fuerte: plano(d.pregunta), medio: "", resto: plano(d.respuesta), extra: 0 });

  // Peso de cada palabra: cuanto menos temas la tienen, más dice.
  const total = candidatos.length || 1;
  const peso = new Map(palabras.map((p) => {
    const conLa = candidatos.filter((c) => c.fuerte.includes(p) || c.medio.includes(p) || c.resto.includes(p)).length;
    return [p, conLa ? Math.min(1.5, Math.max(0.4, Math.log2(total / conLa) / 3)) : 0];
  }));

  const puntuados = candidatos.map((c) => ({
    hallado: c.hallado,
    puntaje: c.extra + palabras.reduce((s, p) =>
      s + (peso.get(p) ?? 0) * (c.fuerte.includes(p) ? 3 : c.medio.includes(p) ? 2 : c.resto.includes(p) ? 1 : 0), 0),
  }));
  const ordenados = puntuados.filter((c) => c.puntaje >= 2).sort((a, b) => b.puntaje - a.puntaje);
  if (!ordenados.length) return [];
  const piso = Math.max(2, ordenados[0].puntaje * 0.6);
  return ordenados.filter((c) => c.puntaje >= piso).slice(0, limite).map((c) => c.hallado);
}

/** Preguntas de ejemplo con las pantallas que la persona usa (las primeras de su manual). */
export function sugerenciasDelManual(modulos: ModuloConAyuda[], limite = 3): string[] {
  return modulos.flatMap((m) => m.pantallas.filter((p) => !p.code.startsWith("SEG-0")).slice(0, 1))
    .slice(0, limite).map((p) => `¿Cómo uso «${p.name}»?`);
}
