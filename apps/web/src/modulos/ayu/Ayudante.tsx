"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, Bot, ChevronRight, LifeBuoy, Lock, SendHorizontal, ThumbsDown, ThumbsUp, Trash2, X } from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { pantallaDeRuta } from "./manual";
import { useAyuda } from "./componentes";
import { buscarEnElManual, sugerenciasDelManual } from "./buscarEnManual";

type Tono = "info" | "ok" | "alerta" | "peligro" | null;
type Fila = { texto: string; detalle: string | null; valor: string | null; tono: Tono; enlace: string | null };
type Tarjeta = { titulo: string; texto: string | null; filas: Fila[]; enlace: string | null; enlace_texto: string | null };
type Respuesta = {
  id: string | null;
  tipo: "respuesta" | "sin_permiso" | "manual" | "saludo" | "capacidades";
  consulta: string | null;
  tarjeta?: Tarjeta;
  bloqueo?: "rol" | "plan";
  como_hago?: boolean;
  sugerencias?: string[];
};
type Mensaje =
  | { id: number; de: "persona"; texto: string }
  | { id: number; de: "ayudante"; pregunta: string; pantalla: string | null; respuesta: Respuesta; util?: boolean }
  | { id: number; de: "error"; texto: string };

const TONOS: Record<Exclude<Tono, null>, string> = {
  info: "border-info/30 bg-info-soft text-info",
  ok: "border-ok/30 bg-ok-soft text-ok",
  alerta: "border-warn/30 bg-warn-soft text-warn",
  peligro: "border-bad/30 bg-bad-soft text-bad",
};

/** La conversación vive solo en esta pestaña del navegador (no se guarda en el servidor). */
const GUARDADO = "gc-ayudante";

/**
 * Ayudante (botón redondo abajo a la derecha, Alt+K): preguntas con palabras propias. Los «¿cómo hago…?» los
 * responde el manual de la persona (solo lo de su menú); las consultas con datos, la API con sus permisos y alcance.
 */
export function Ayudante() {
  const router = useRouter();
  const pathname = usePathname();
  const { modulos, generales, soporte } = useAyuda();
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [deDatos, setDeDatos] = useState<string[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const siguiente = useRef(1);
  const cargado = useRef(false);
  const sugerencias = useMemo(() => [...deDatos, ...sugerenciasDelManual(modulos)].slice(0, 4), [deDatos, modulos]);

  useEffect(() => {
    try {
      const guardada = sessionStorage.getItem(GUARDADO);
      if (guardada) {
        const l = JSON.parse(guardada) as Mensaje[];
        // eslint-disable-next-line react-hooks/set-state-in-effect -- la conversación guardada solo existe en el navegador
        setMensajes(l);
        siguiente.current = Math.max(0, ...l.map((m) => m.id)) + 1;
      }
    } catch { /* sin conversación guardada */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(GUARDADO, JSON.stringify(mensajes.slice(-40))); } catch { /* almacenamiento lleno o bloqueado */ }
  }, [mensajes]);

  const alternar = useCallback(() => setAbierto((v) => !v), []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyK") {
        e.preventDefault();
        alternar();
      } else if (e.key === "Escape" && abierto && !document.querySelector('[role="dialog"][aria-modal="true"]')) {
        setAbierto(false);
      }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [abierto, alternar]);

  useEffect(() => {
    if (!abierto) return;
    setTimeout(() => campo.current?.focus(), 50);
    if (cargado.current) return;
    cargado.current = true;
    api<{ sugerencias: string[] }>("/v1/asistente").then((r) => setDeDatos(r.sugerencias ?? [])).catch(() => setDeDatos([]));
  }, [abierto]);

  useEffect(() => {
    if (abierto && lista.current) lista.current.scrollTop = lista.current.scrollHeight;
  }, [mensajes, pensando, abierto]);

  async function preguntar(pregunta: string) {
    const valor = pregunta.trim();
    if (!valor || pensando) return;
    const pantalla = pantallaDeRuta(pathname);
    setTexto("");
    setMensajes((l) => [...l, { id: siguiente.current++, de: "persona", texto: valor }]);
    setPensando(true);
    try {
      const enManual = buscarEnElManual(modulos, generales, valor, pantalla).length;
      const respuesta = await api<Respuesta>("/v1/asistente/preguntar", { method: "POST", body: { pregunta: valor, en_manual: enManual } });
      setMensajes((l) => [...l, { id: siguiente.current++, de: "ayudante", pregunta: valor, pantalla, respuesta }]);
    } catch (err) {
      const texto = err instanceof ApiError && err.status === 429
        ? "Hiciste muchas preguntas seguidas. Espera un minuto e inténtalo de nuevo."
        : "No pude responder ahora. Inténtalo de nuevo en un momento.";
      setMensajes((l) => [...l, { id: siguiente.current++, de: "error", texto }]);
    } finally {
      setPensando(false);
    }
  }

  async function opinar(m: Extract<Mensaje, { de: "ayudante" }>, util: boolean) {
    setMensajes((l) => l.map((x) => (x.id === m.id ? { ...x, util } : x)));
    if (!m.respuesta.id) return;
    try {
      await api(`/v1/asistente/preguntas/${m.respuesta.id}/opinion`, { method: "POST", body: { util } });
    } catch { /* la marca es opcional */ }
  }

  // Al abrir un enlace el panel se cierra, para que se vea la pantalla (aunque ya se esté en ella).
  function ir(href: string) {
    setAbierto(false);
    router.push(href);
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    void preguntar(texto);
  }

  const icono = "grid size-8 cursor-pointer place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink";

  return (
    <>
      {!abierto && (
        <button type="button" onClick={alternar} title="Ayudante (Alt+K)" aria-label="Abrir el ayudante (Alt+K)"
          className="fixed right-4 bottom-4 z-[250] grid size-12 cursor-pointer place-items-center rounded-full bg-primary text-white shadow-[0_10px_25px_rgba(8,25,55,.28)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary print:hidden">
          <Bot size={24} aria-hidden="true" />
        </button>
      )}
      {abierto && (
        <section role="complementary" aria-label="Ayudante"
          className="fixed inset-0 z-[250] flex flex-col bg-bg text-[13.5px] text-ink sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(640px,calc(100dvh-5rem))] sm:w-[420px] sm:rounded-2xl sm:border sm:border-line sm:shadow-[0_20px_50px_rgba(8,25,55,.28)] print:hidden">
          <header className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2.5 sm:rounded-t-2xl">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <Bot size={17} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">Ayudante</span>
              <span className="block text-[11.5px] text-muted">Responde con el manual de lo que usas · Alt+K</span>
            </span>
            {mensajes.length > 0 && (
              <button type="button" onClick={() => setMensajes([])} title="Borrar la conversación" aria-label="Borrar la conversación" className={icono}>
                <Trash2 size={16} />
              </button>
            )}
            <button type="button" onClick={() => setAbierto(false)} title="Cerrar (Esc)" aria-label="Cerrar el ayudante" className={icono}>
              <X size={18} />
            </button>
          </header>

          <div ref={lista} className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
            {mensajes.length === 0 && (
              <div className="rounded-xl border border-dashed border-line bg-surface p-3">
                <p className="font-semibold">Hola, ¿en qué te ayudo?</p>
                <p className="mt-0.5 text-[12.5px] text-muted">Pregúntame con tus palabras cómo hacer algo en el sistema. Te respondo con el manual de las pantallas que usas.</p>
                <Sugerencias lista={sugerencias} onElegir={preguntar} />
              </div>
            )}
            {mensajes.map((m) => {
              if (m.de === "persona") {
                return (
                  <div key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-[13px] text-white">{m.texto}</p>
                  </div>
                );
              }
              if (m.de === "error") {
                return <p key={m.id} role="alert" className="rounded-xl border border-bad/30 bg-bad-soft px-3 py-2 text-[12.5px] text-bad">{m.texto}</p>;
              }
              return (
                <RespuestaDelAyudante key={m.id} mensaje={m} modulos={modulos} generales={generales} soporte={soporte} sugerencias={sugerencias}
                  onIr={ir} onElegir={preguntar} onOpinar={(util) => opinar(m, util)} />
              );
            })}
            {pensando && (
              <p className="flex items-center gap-1.5 px-1 text-[12.5px] text-muted" role="status">
                <span className="inline-flex gap-0.5" aria-hidden="true">
                  <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-current" />
                </span>
                Buscando…
              </p>
            )}
          </div>

          <form onSubmit={enviar} className="flex items-center gap-2 border-t border-line bg-surface p-2.5 sm:rounded-b-2xl">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Escribe tu pregunta</span>
              <input ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={200}
                placeholder="Por ejemplo: ¿cómo anulo un pedido?"
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none focus:border-primary" />
            </label>
            <button type="submit" disabled={!texto.trim() || pensando} aria-label="Enviar pregunta"
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl bg-primary text-white disabled:cursor-not-allowed disabled:opacity-40">
              <SendHorizontal size={17} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

function Sugerencias({ lista, onElegir }: { lista: string[]; onElegir: (pregunta: string) => void }) {
  if (!lista.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {lista.map((q) => (
        <button key={q} type="button" onClick={() => onElegir(q)}
          className="cursor-pointer rounded-full border border-line bg-surface px-2.5 py-1 text-left text-[12px] text-ink hover:border-primary hover:text-primary">
          {q}
        </button>
      ))}
    </div>
  );
}

function RespuestaDelAyudante({ mensaje, modulos, generales, soporte, sugerencias, onIr, onElegir, onOpinar }: {
  mensaje: Extract<Mensaje, { de: "ayudante" }>;
  modulos: ReturnType<typeof useAyuda>["modulos"];
  generales: ReturnType<typeof useAyuda>["generales"];
  soporte: boolean;
  sugerencias: string[];
  onIr: (href: string) => void;
  onElegir: (pregunta: string) => void;
  onOpinar: (util: boolean) => void;
}) {
  const { respuesta, pregunta, pantalla } = mensaje;
  // Lo que no es una consulta de datos se busca en el manual de la persona.
  const hallados = useMemo(() => (respuesta.tipo === "manual" ? buscarEnElManual(modulos, generales, pregunta, pantalla) : []),
    [respuesta.tipo, modulos, generales, pregunta, pantalla]);
  const preguntarSiSirvio = respuesta.tipo === "respuesta" || (respuesta.tipo === "manual" && hallados.length > 0);
  const enlace = "inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-primary hover:underline";

  return (
    <div className="space-y-2">
      {respuesta.tipo === "saludo" && (
        <div className="rounded-xl border border-line bg-surface p-3">
          <p className="text-[13px]">Hola. Pregúntame con tus palabras; por ejemplo:</p>
          <Sugerencias lista={[...(respuesta.sugerencias ?? []), ...sugerencias].slice(0, 4)} onElegir={onElegir} />
        </div>
      )}

      {respuesta.tarjeta && <TarjetaDeRespuesta tarjeta={respuesta.tarjeta} bloqueada={respuesta.tipo === "sin_permiso"} onIr={onIr} />}

      {respuesta.tipo === "manual" && (hallados.length > 0 ? (
        <div className="rounded-xl border border-line bg-surface p-3">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold"><BookOpen size={14} aria-hidden="true" /> En el manual</p>
          <div className="mt-2 space-y-2.5">
            {hallados.map((h) => h.tipo === "pantalla" ? (
              <div key={h.pantalla.code} className="rounded-lg border border-line p-2.5">
                <p className="text-[10.5px] font-semibold tracking-[.06em] text-muted uppercase">{h.pantalla.moduloNombre}</p>
                <p className="text-[13px] font-semibold">{h.pantalla.name}</p>
                <p className="mt-0.5 text-[12.5px] text-muted">{h.pantalla.ayuda.queHaces}</p>
                {h.pantalla.ayuda.pasos.length > 0 && (
                  <ol className="mt-1.5 list-decimal space-y-0.5 pl-4 text-[12.5px]">
                    {h.pantalla.ayuda.pasos.slice(0, 5).map((p) => <li key={p}>{p}</li>)}
                  </ol>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => onIr(h.pantalla.href)} className={enlace}>Ir a la pantalla <ArrowUpRight size={13} /></button>
                  <button type="button" onClick={() => onIr(`/ayuda?pantalla=${h.pantalla.code.toLowerCase()}`)} className={enlace}>Ver en el manual <ArrowUpRight size={13} /></button>
                </div>
              </div>
            ) : (
              <div key={h.duda.pregunta} className="rounded-lg border border-line p-2.5">
                {h.modulo && <p className="text-[10.5px] font-semibold tracking-[.06em] text-muted uppercase">{h.modulo}</p>}
                <p className="text-[13px] font-semibold">{h.duda.pregunta}</p>
                <p className="mt-0.5 text-[12.5px]">{h.duda.respuesta}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-surface p-3">
          <p className="text-[13px]">No encontré eso en el manual de lo que usas. Prueba con otras palabras o con una de estas:</p>
          <Sugerencias lista={sugerencias} onElegir={onElegir} />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => onIr("/ayuda")} className={enlace}>Buscar en el manual <ArrowUpRight size={13} /></button>
            {soporte && <button type="button" onClick={() => onIr("/soporte")} className={enlace}><LifeBuoy size={13} aria-hidden="true" /> Pedir ayuda a soporte</button>}
          </div>
        </div>
      ))}

      {preguntarSiSirvio && (
        <div className="flex items-center gap-1.5 px-1 text-[11.5px] text-muted">
          {mensaje.util === undefined ? (
            <>
              <span>¿Te sirvió?</span>
              <button type="button" onClick={() => onOpinar(true)} aria-label="Sí, me sirvió" className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-surface-2 hover:text-ok"><ThumbsUp size={13} /></button>
              <button type="button" onClick={() => onOpinar(false)} aria-label="No me sirvió" className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-surface-2 hover:text-bad"><ThumbsDown size={13} /></button>
            </>
          ) : (
            <span>{mensaje.util ? "Gracias." : "Gracias: lo usaremos para mejorar las respuestas."}</span>
          )}
        </div>
      )}
    </div>
  );
}

function TarjetaDeRespuesta({ tarjeta, bloqueada, onIr }: { tarjeta: Tarjeta; bloqueada: boolean; onIr: (href: string) => void }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <p className="flex items-center gap-1.5 text-[13px] font-semibold">
        {bloqueada && <Lock size={14} className="text-warn" aria-hidden="true" />}
        {tarjeta.titulo}
      </p>
      {tarjeta.texto && <p className="mt-0.5 text-[12.5px] text-muted">{tarjeta.texto}</p>}
      {tarjeta.filas.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {tarjeta.filas.map((f, i) => {
            const cuerpo = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium">{f.texto}</span>
                  {f.detalle && <span className="block truncate text-[11.5px] text-muted">{f.detalle}</span>}
                </span>
                {f.valor && <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[11.5px] font-semibold ${f.tono ? TONOS[f.tono] : "border-line"}`}>{f.valor}</span>}
                {f.enlace && <ChevronRight size={15} className="shrink-0 text-muted" aria-hidden="true" />}
              </>
            );
            return (
              <li key={`${f.texto}-${i}`}>
                {f.enlace ? (
                  <button type="button" onClick={() => onIr(f.enlace as string)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-left hover:border-primary">{cuerpo}</button>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-1.5">{cuerpo}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {tarjeta.enlace && (
        <button type="button" onClick={() => onIr(tarjeta.enlace as string)} className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-primary hover:underline">
          {tarjeta.enlace_texto ?? "Ver en el módulo"} <ArrowUpRight size={13} />
        </button>
      )}
    </div>
  );
}
