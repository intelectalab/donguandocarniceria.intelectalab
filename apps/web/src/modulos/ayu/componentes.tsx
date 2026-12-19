"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, CircleHelp, FileDown, ListChecks, Lock, MousePointerClick, Search, Users, Video, X } from "lucide-react";
import { Button, Field, Modal, Select, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { menuDe } from "@/lib/modulos";
import { useSesion } from "@/lib/sesion";
import { SIN_PERFILES, ayudaDeLaPersona, type ModuloConAyuda, type PantallaConAyuda, type PerfilesAyuda } from "./manual";
import { descargarManualPdf, useManual } from "./ediciones";
import type { DudaAyuda } from "./tipos";
import type { VideoAyuda } from "./videos";

/** Permisos con los que la persona puede pedir ayuda a soporte (los mismos del menú «Ayuda y soporte»). */
const PERMISOS_SOPORTE = ["ops.ticket.create", "ops.ticket.view_all"];

/** La ayuda que ve la persona con su sesión: módulos de su menú con ayuda escrita, y si puede abrir tickets. */
export function useAyuda() {
  const sesion = useSesion();
  const { me } = sesion;
  const manual = useManual();
  const menu = useMemo(() => menuDe(me.modules, me.roles, me.permissions, me.pantallas_ocultas), [me.modules, me.roles, me.permissions, me.pantallas_ocultas]);
  const modulos = useMemo(() => ayudaDeLaPersona(menu, manual), [menu, manual]);
  return { modulos, menu, manual, generales: manual.generales, soporte: PERMISOS_SOPORTE.some((p) => sesion.can(p)) };
}

/**
 * Perfiles del centro de ayuda (manual entero, por rol y «Aplica a»). La API solo los da a quien administra
 * usuarios o roles; si no llegan, el centro muestra lo que la persona puede usar, como siempre.
 */
export function usePerfilesAyuda(): PerfilesAyuda {
  const [perfiles, setPerfiles] = useState<PerfilesAyuda>(SIN_PERFILES);
  useEffect(() => {
    let vivo = true;
    api<PerfilesAyuda>("/v1/ayuda/perfiles").then((r) => { if (vivo && r?.completo) setPerfiles(r); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  return perfiles;
}

/** Abre el panel «Ayuda de esta pantalla» desde cualquier lugar (cabecera, título de la pantalla). */
export const EVENTO_AYUDA = "gc-abrir-ayuda";
export const abrirAyuda = (pantalla?: string) => window.dispatchEvent(new CustomEvent(EVENTO_AYUDA, { detail: pantalla ?? null }));

function Seccion({ icono: Icono, titulo, children }: { icono: typeof CircleHelp; titulo: string; children: ReactNode }) {
  return (
    <section className="grid gap-2.5">
      <h3 className="flex items-center gap-2 text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">
        <Icono size={14} aria-hidden="true" />
        {titulo}
      </h3>
      {children}
    </section>
  );
}

/** Video de un módulo con sus subtítulos en la imagen. Se descarga recién al darle reproducir. */
export function VideoDelModulo({ video }: { video: VideoAyuda }) {
  return (
    <figure className="grid gap-2 rounded-[10px] border border-line bg-surface p-3">
      <figcaption className="flex items-start gap-2 text-[13.5px] font-semibold text-ink">
        <Video size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <span>{video.titulo} <span className="font-normal whitespace-nowrap text-muted">· {video.duracion}</span></span>
      </figcaption>
      <video controls playsInline preload="none" poster={video.portada} src={video.archivo} aria-label={`Video: ${video.titulo}`}
        className="aspect-video w-full max-w-[720px] rounded-lg border border-line bg-surface-2" />
    </figure>
  );
}

/** Ficha de ayuda de una pantalla: qué haces, botones clave, paso a paso y dudas. Se usa en el centro y en el panel. */
export function FichaPantalla({ pantalla, compacta = false }: { pantalla: PantallaConAyuda; compacta?: boolean }) {
  const { ayuda } = pantalla;
  return (
    <div className="grid gap-6">
      {(pantalla.bloqueo || (pantalla.aplicaA && pantalla.aplicaA.length > 0)) && (
        <div className="grid gap-2">
          {pantalla.bloqueo && (
            <p className="flex items-start gap-2 rounded-[10px] border border-line bg-surface-2 px-3.5 py-2.5 text-[13px] text-muted">
              <Lock size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{pantalla.bloqueo} Puedes leer su ayuda, pero no abrirla.</span>
            </p>
          )}
          {pantalla.aplicaA && pantalla.aplicaA.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 flex items-center gap-1.5 text-[12px] text-muted"><Users size={14} aria-hidden="true" /> Aplica a:</span>
              {pantalla.aplicaA.map((r) => (
                <span key={r} className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[12px] text-ink">{r}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="rounded-[10px] border border-primary/25 bg-primary-soft px-4 py-3">
        <p className="text-[13px] font-semibold text-primary">¿Qué estás haciendo en «{pantalla.name}»?</p>
        <p className="mt-1 text-[14px] leading-relaxed text-ink">{ayuda.queHaces}</p>
      </div>

      {ayuda.acciones.length > 0 && (
        <Seccion icono={MousePointerClick} titulo="Acciones clave y botones">
          <ul className={`grid gap-2.5 ${compacta ? "" : "sm:grid-cols-2"}`}>
            {ayuda.acciones.map((a) => (
              <li key={a.boton} className="rounded-[10px] border border-line bg-surface px-3.5 py-3">
                <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
                  <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  {a.boton}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{a.hace}</p>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      {ayuda.pasos.length > 0 && (
        <Seccion icono={ListChecks} titulo="Paso a paso">
          <ol className="grid gap-2">
            {ayuda.pasos.map((p, i) => (
              <li key={i} className="flex gap-3 text-[13.5px] leading-relaxed text-ink">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[12px] font-semibold text-muted">{i + 1}</span>
                <span className="pt-0.5">{p}</span>
              </li>
            ))}
          </ol>
        </Seccion>
      )}

      {ayuda.dudas && ayuda.dudas.length > 0 && (
        <Seccion icono={CircleHelp} titulo="Dudas frecuentes de esta pantalla">
          <Preguntas preguntas={ayuda.dudas} />
        </Seccion>
      )}
    </div>
  );
}

/** Lista de preguntas que se abren al pulsarlas. */
export function Preguntas({ preguntas }: { preguntas: (DudaAyuda & { modulo?: string })[] }) {
  return (
    <div className="grid gap-2">
      {preguntas.map((p) => (
        <details key={`${p.modulo ?? ""}${p.pregunta}`} className="group rounded-[10px] border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-start gap-3 px-3.5 py-3 text-[13.5px] font-medium text-ink [&::-webkit-details-marker]:hidden">
            <CircleHelp size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              {p.pregunta}
              {p.modulo && <span className="mt-0.5 block text-[11.5px] font-normal text-muted">{p.modulo}</span>}
            </span>
            <ChevronDown size={16} className="mt-0.5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="px-3.5 pb-3.5 pl-[42px] text-[13.5px] leading-relaxed text-muted">{p.respuesta}</p>
        </details>
      ))}
    </div>
  );
}

/** Buscador del manual: filtra mientras se escribe. */
export function BuscadorAyuda({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label="Buscar en el manual"
        maxLength={80}
        className="h-10 w-full rounded-[9px] border border-line bg-surface pr-9 pl-9 text-[14px] text-ink outline-none placeholder:text-muted focus:border-primary [&::-webkit-search-cancel-button]:hidden" />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Borrar la búsqueda" title="Borrar la búsqueda"
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-ink">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

/** Mensaje cuando la búsqueda no encuentra nada. */
/**
 * Lista lateral de módulos (o grupos) del manual: con 40 módulos sería larguísima, así que tiene su propio scroll
 * y en pantallas anchas queda fija al costado mientras se lee la ficha. El elegido se deja a la vista.
 */
export function ListaLateral({ etiqueta, titulo, activo, children }: { etiqueta: string; titulo: ReactNode; activo?: string; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = caja.current;
    const el = c?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!c || !el) return;
    if (el.offsetTop < c.scrollTop || el.offsetTop + el.offsetHeight > c.scrollTop + c.clientHeight) {
      c.scrollTop = el.offsetTop - c.clientHeight / 2 + el.offsetHeight / 2;
    }
  }, [activo]);
  return (
    <nav aria-label={etiqueta} className="grid gap-1.5 lg:sticky lg:top-4">
      <h2 className="px-1 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">{titulo}</h2>
      <div ref={caja} className="relative grid max-h-[45vh] gap-1.5 overflow-y-auto overscroll-contain pr-1 lg:max-h-[calc(100vh-10rem)]">
        {children}
      </div>
    </nav>
  );
}

export function SinResultados({ q }: { q: string }) {
  return (
    <div className="rounded-[10px] border border-dashed border-line px-4 py-6 text-center text-[13.5px] text-muted">
      No encontramos ayuda para «{q}». Prueba con otra palabra, por ejemplo el nombre de un botón o de la pantalla.
    </div>
  );
}

/**
 * AYU-03 · Manual en PDF: todo lo que la persona ve o un módulo elegido, con el diseño de los PDF del sistema.
 * `todo` descarga sin preguntar (desde el panel lateral).
 */
export function BotonPdf({ modulos, generales, compacto = false }: { modulos: ModuloConAyuda[]; generales: DudaAyuda[]; compacto?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const [alcance, setAlcance] = useState("");
  const [bajando, setBajando] = useState(false);

  async function bajar() {
    setBajando(true);
    try {
      const uno = modulos.find((m) => m.code === alcance);
      await descargarManualPdf(uno ? [uno] : modulos, uno ? [] : generales, uno ? `Módulo ${uno.name}` : "Todos los módulos que usas");
      setAbierto(false);
    } catch (e) {
      toast.error(mensajeDe(e, "No se pudo armar el PDF."));
    } finally {
      setBajando(false);
    }
  }

  return (
    <>
      <Button variant="secondary" size={compacto ? "sm" : undefined} onClick={() => setAbierto(true)} disabled={modulos.length === 0}>
        <FileDown size={15} aria-hidden="true" /> Descargar en PDF
      </Button>
      <Modal open={abierto} onClose={() => setAbierto(false)} title="Manual en PDF" description="Trae solo los módulos y pantallas que puedes abrir."
        footer={<>
          <Button variant="secondary" onClick={() => setAbierto(false)}>Cancelar</Button>
          <Button onClick={bajar} loading={bajando}><FileDown size={15} aria-hidden="true" /> Descargar</Button>
        </>}>
        <Field label="Qué incluir">
          <Select value={alcance} onChange={(e) => setAlcance(e.target.value)}>
            <option value="">Todo el manual ({modulos.length} {modulos.length === 1 ? "módulo" : "módulos"} y las preguntas frecuentes)</option>
            {modulos.map((m) => <option key={m.code} value={m.code}>Solo {m.name}</option>)}
          </Select>
        </Field>
      </Modal>
    </>
  );
}
