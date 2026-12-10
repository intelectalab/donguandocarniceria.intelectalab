"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, History, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Alert, Button, Field, IconButton, Input, PageHeader, StatusBadge, Textarea, confirmAction, toast } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora } from "@/lib/formato";
import { FichaPantalla, Preguntas } from "@/modulos/ayu/componentes";
import { ESTADOS_AYUDA, baseDe, estadoDe, nombreDe, tipoDeClave, type TipoAyuda } from "@/modulos/ayu/consola";
import { huella } from "@/modulos/ayu/manual";
import type { AccionAyuda, DudaAyuda } from "@/modulos/ayu/tipos";

type Version = { id: string; version: number; accion: "EDIT" | "REVERT"; contenido: Record<string, unknown> | null; motivo: string | null; por: string | null; fecha: string };
type Ficha = {
  clave: string; editada: boolean; contenido: Record<string, unknown> | null; base_hash: string | null; version: number | null; por: string | null;
  actualizado: string | null; historial: Version[];
};
type Form = { queHaces: string; acciones: AccionAyuda[]; pasos: string[]; dudas: DudaAyuda[]; claves: string; resumen: string; preguntas: DudaAyuda[] };

const VACIO: Form = { queHaces: "", acciones: [], pasos: [], dudas: [], claves: "", resumen: "", preguntas: [] };

/** Contenido (de la API o del sistema) → formulario. */
function aForm(c: unknown): Form {
  const x = (c ?? {}) as Partial<Record<keyof Form, unknown>>;
  const lista = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
  return {
    queHaces: String(x.queHaces ?? ""), acciones: lista<AccionAyuda>(x.acciones), pasos: lista<string>(x.pasos), dudas: lista<DudaAyuda>(x.dudas),
    claves: lista<string>(x.claves).join(", "), resumen: String(x.resumen ?? ""), preguntas: lista<DudaAyuda>(x.preguntas),
  };
}

/** Formulario → contenido para guardar: sin filas vacías. */
function aContenido(tipo: TipoAyuda, f: Form) {
  const dudas = (l: DudaAyuda[]) => l.filter((d) => d.pregunta.trim() || d.respuesta.trim());
  if (tipo === "GENERAL") return { preguntas: dudas(f.preguntas) };
  if (tipo === "MODULE") return { resumen: f.resumen, preguntas: dudas(f.preguntas) };
  return {
    queHaces: f.queHaces, acciones: f.acciones.filter((a) => a.boton.trim() || a.hace.trim()), pasos: f.pasos.filter((p) => p.trim()), dudas: dudas(f.dudas),
    claves: f.claves.split(",").map((s) => s.trim()).filter(Boolean),
  };
}

export default function EditarAyuda() {
  return <Suspense><Editor /></Suspense>;
}

function Editor() {
  const clave = (useSearchParams().get("clave") ?? "").toUpperCase();
  const tipo = tipoDeClave(clave);
  if (!tipo) return <Alert tone="info">Abre la ayuda desde la lista del contenido del manual.</Alert>;
  return <EditorDe key={clave} clave={clave} tipo={tipo} />;
}

/** Editor de la ayuda de una pantalla, del resumen de un módulo o de las preguntas generales, con vista previa e historial. */
function EditorDe({ clave, tipo }: { clave: string; tipo: TipoAyuda }) {
  const yo = useUsuarioConsola();
  const puede = Boolean(yo.puede["help.manage"]);
  const base = baseDe(clave);
  const { nombre, moduloNombre } = nombreDe(clave);
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [f, setF] = useState<Form>(VACIO);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [cambios, setCambios] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    apiConsola<Ficha>(`/ayuda/${clave}`).then((r) => {
      if (!vigente) return;
      setFicha(r);
      setF(aForm(r.contenido ?? base));
    }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [clave, base]);

  useEffect(() => {
    if (!cambios) return;
    const avisar = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [cambios]);

  const volver = <Link href="/consola/ayuda" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent"><ArrowLeft size={15} /> Contenido del manual</Link>;
  if (error) return <div className="space-y-4">{volver}<Alert tone="bad">{error}</Alert></div>;
  if (!ficha) return <p className="text-[13px] text-muted">Cargando la ayuda…</p>;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setCambios(true); };
  const cargar = (c: unknown) => { setF(aForm(c)); setCambios(true); setErrores({}); };
  const estado = estadoDe(base, ficha.editada ? { clave, tipo, version: ficha.version ?? 0, base_hash: ficha.base_hash, por: ficha.por, motivo: null, actualizado: ficha.actualizado } : null);
  const contenido = aContenido(tipo, f);

  async function guardar() {
    const r = await confirmAction({ title: "¿Guardar la ayuda?", confirmLabel: "Guardar", reason: { min: 5, label: "Qué cambiaste" },
      message: "Se ve al instante en «Manual y autoayuda» y en el PDF del manual de todas las empresas." });
    if (!r) return;
    setOcupado(true); setErrores({});
    try {
      const x = await apiConsola<Ficha>(`/ayuda/${clave}`, { method: "PUT", body: { contenido, base_hash: base ? huella(base) : null, motivo: r.reason } });
      setFicha(x); setF(aForm(x.contenido)); setCambios(false);
      toast.ok("Ayuda guardada");
    } catch (e) {
      setErrores(erroresDe(e));
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  }

  async function quitar() {
    const r = await confirmAction({ title: base ? "¿Volver al texto del sistema?" : "¿Quitar esta ayuda?", confirmLabel: base ? "Volver al texto del sistema" : "Quitar", danger: true,
      reason: { min: 5, label: "Motivo" }, message: base ? "Se deja de usar lo escrito en la consola. Queda en el historial por si lo necesitas." : "La pantalla queda sin ayuda. Lo escrito queda en el historial." });
    if (!r) return;
    setOcupado(true);
    try {
      const x = await apiConsola<Ficha>(`/ayuda/${clave}/quitar`, { method: "POST", body: { motivo: r.reason } });
      setFicha(x); setF(aForm(base)); setCambios(false);
      toast.ok(base ? "Volvió al texto del sistema" : "Ayuda quitada");
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="grid gap-5">
      {volver}
      <PageHeader description={<><strong className="font-semibold text-ink">{nombre}</strong> · {moduloNombre}</>}
        actions={puede && <>
          {ficha.editada && <Button variant="secondary" onClick={quitar} disabled={ocupado}><RotateCcw size={15} /> {base ? "Volver al texto del sistema" : "Quitar"}</Button>}
          <Button onClick={guardar} loading={ocupado} disabled={!cambios}><Save size={15} /> Guardar</Button>
        </>} />

      <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
        <StatusBadge status={estado} labels={ESTADOS_AYUDA} />
        {ficha.editada && <span>Versión {ficha.version} · {ficha.por} · {fechaHora(ficha.actualizado)}</span>}
        {cambios && <span className="font-medium text-warn">Hay cambios sin guardar</span>}
      </div>

      {estado === "CAMBIO" && (
        <Alert tone="warn" title="El texto del sistema cambió después de esta edición">
          Lo que ven las empresas es lo editado aquí. Revisa el texto nuevo del sistema por si la pantalla cambió.
          {puede && <button type="button" onClick={() => cargar(base)} className="ml-1 cursor-pointer font-semibold text-primary hover:underline">Cargar el texto del sistema</button>}
        </Alert>
      )}
      {estado === "SIN" && !ficha.editada && <Alert tone="info">Esta pantalla todavía no tiene ayuda. Lo que escribas aquí aparece en el manual de las empresas que la usan.</Alert>}
      {Object.keys(errores).length > 0 && (
        <Alert tone="bad" title="Revisa estos datos">
          <ul className="list-disc pl-4">{[...new Set(Object.values(errores))].slice(0, 8).map((m) => <li key={m}>{m}</li>)}</ul>
        </Alert>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <fieldset disabled={!puede} className="grid min-w-0 gap-5 rounded-xl border border-line bg-surface p-4 shadow-card sm:p-5">
          {tipo === "SCREEN" && <>
            <Field label="¿Qué estás haciendo en esta pantalla?" hint="Un párrafo con el propósito, en palabras de quien la usa. Sin códigos internos.">
              <Textarea rows={4} maxLength={3000} value={f.queHaces} onChange={(e) => set("queHaces", e.target.value)} />
            </Field>
            <Lista titulo="Acciones clave y botones" agregar="Agregar botón" items={f.acciones} onChange={(v) => set("acciones", v)} nuevo={{ boton: "", hace: "" }} max={30}
              render={(a, cambiar) => <>
                <Input aria-label="Nombre del botón" placeholder="Nombre del botón, como se lee en la pantalla" maxLength={200} value={a.boton} onChange={(e) => cambiar({ ...a, boton: e.target.value })} />
                <Textarea aria-label="Qué hace" placeholder="Qué hace, quién puede y qué pide" rows={2} maxLength={1500} value={a.hace} onChange={(e) => cambiar({ ...a, hace: e.target.value })} />
              </>} />
            <Lista titulo="Paso a paso" agregar="Agregar paso" items={f.pasos} onChange={(v) => set("pasos", v)} nuevo="" max={30} numerada
              render={(p, cambiar) => <Textarea aria-label="Paso" rows={2} maxLength={800} value={p} onChange={(e) => cambiar(e.target.value)} />} />
            <ListaDudas titulo="Dudas frecuentes de esta pantalla" items={f.dudas} onChange={(v) => set("dudas", v)} max={30} />
            <Field label="Palabras para el buscador" hint="Separadas por comas: otras formas en que alguien buscaría esta pantalla (ej.: boleta, factura, comprobante).">
              <Input maxLength={1200} value={f.claves} onChange={(e) => set("claves", e.target.value)} />
            </Field>
          </>}
          {tipo === "MODULE" && <>
            <Field label="Resumen del módulo" hint="Una o dos frases: para qué sirve, en palabras de quien lo usa.">
              <Textarea rows={3} maxLength={600} value={f.resumen} onChange={(e) => set("resumen", e.target.value)} />
            </Field>
            <ListaDudas titulo="Preguntas frecuentes del módulo" items={f.preguntas} onChange={(v) => set("preguntas", v)} max={50} />
          </>}
          {tipo === "GENERAL" && <ListaDudas titulo="Preguntas frecuentes del sistema" items={f.preguntas} onChange={(v) => set("preguntas", v)} max={80} />}
        </fieldset>

        <section className="grid min-w-0 gap-3 xl:sticky xl:top-4" aria-label="Vista previa">
          <h2 className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase"><Eye size={14} aria-hidden="true" /> Vista previa: así lo ven las empresas</h2>
          <div className="rounded-xl border border-line bg-surface p-4 shadow-card sm:p-5">
            {tipo === "SCREEN" ? (
              f.queHaces.trim() ? <FichaPantalla pantalla={{ code: clave, name: nombre, href: "", modulo: clave.slice(0, 3), moduloNombre, ayuda: contenido as never }} />
                : <p className="text-[13px] text-muted">Escribe «¿Qué estás haciendo?» para ver la ficha.</p>
            ) : (
              <div className="grid gap-4">
                {tipo === "MODULE" && <div><p className="text-[15px] font-semibold text-ink">{moduloNombre}</p><p className="mt-1 text-[13px] text-muted">{f.resumen || "Sin resumen."}</p></div>}
                {(contenido as { preguntas: DudaAyuda[] }).preguntas.length ? <Preguntas preguntas={(contenido as { preguntas: DudaAyuda[] }).preguntas} />
                  : <p className="text-[13px] text-muted">Sin preguntas.</p>}
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card sm:p-5" aria-label="Historial">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink"><History size={16} aria-hidden="true" /> Historial</h2>
        {ficha.historial.length === 0 ? <p className="text-[13px] text-muted">Todavía no se editó en la consola: se usa el texto del sistema.</p> : (
          <ul className="grid gap-2">
            {ficha.historial.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line px-3.5 py-2.5">
                <span className="min-w-0">
                  <span className="text-[13px] font-medium text-ink">Versión {v.version} · {v.accion === "EDIT" ? "Editada" : base ? "Volvió al texto del sistema" : "Quitada"}</span>
                  <span className="block text-[12px] text-muted">{v.por} · {fechaHora(v.fecha)}{v.motivo ? ` · ${v.motivo}` : ""}</span>
                </span>
                {puede && v.contenido && <Button size="sm" variant="ghost" onClick={() => cargar(v.contenido)}>Usar esta versión</Button>}
              </li>
            ))}
          </ul>
        )}
        {puede && base !== null && ficha.editada && <Button size="sm" variant="ghost" className="w-fit" onClick={() => cargar(base)}>Cargar el texto del sistema en el editor</Button>}
      </section>
    </div>
  );
}

/** Lista que se puede ordenar: agregar, subir, bajar y quitar filas. */
function Lista<T>({ titulo, agregar, items, onChange, nuevo, render, max, numerada = false }: {
  titulo: string; agregar: string; items: T[]; onChange: (v: T[]) => void; nuevo: T; render: (x: T, cambiar: (y: T) => void) => ReactNode; max: number; numerada?: boolean;
}) {
  const mover = (i: number, d: number) => { const l = [...items]; [l[i], l[i + d]] = [l[i + d], l[i]]; onChange(l); };
  return (
    <div className="grid gap-2.5">
      <p className="text-[13px] font-semibold text-ink">{titulo} <span className="font-normal text-muted">({items.length})</span></p>
      {items.map((x, i) => (
        <div key={i} className="flex gap-2 rounded-[10px] border border-line bg-surface-2/40 p-2.5">
          {numerada && <span className="mt-2 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[12px] font-semibold text-muted">{i + 1}</span>}
          <div className="grid min-w-0 flex-1 gap-2">{render(x, (y) => onChange(items.map((z, j) => (j === i ? y : z))))}</div>
          <div className="flex shrink-0 flex-col gap-1">
            <IconButton icon={ArrowUp} label="Subir" onClick={() => mover(i, -1)} disabled={i === 0} />
            <IconButton icon={ArrowDown} label="Bajar" onClick={() => mover(i, 1)} disabled={i === items.length - 1} />
            <IconButton icon={Trash2} label="Quitar" onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </div>
        </div>
      ))}
      {items.length < max && <Button size="sm" variant="ghost" className="w-fit" onClick={() => onChange([...items, nuevo])}><Plus size={14} /> {agregar}</Button>}
    </div>
  );
}

function ListaDudas({ titulo, items, onChange, max }: { titulo: string; items: DudaAyuda[]; onChange: (v: DudaAyuda[]) => void; max: number }) {
  return (
    <Lista titulo={titulo} agregar="Agregar pregunta" items={items} onChange={onChange} nuevo={{ pregunta: "", respuesta: "" }} max={max}
      render={(d, cambiar) => <>
        <Input aria-label="Pregunta" placeholder="Pregunta, como la haría quien usa el sistema" maxLength={300} value={d.pregunta} onChange={(e) => cambiar({ ...d, pregunta: e.target.value })} />
        <Textarea aria-label="Respuesta" placeholder="Respuesta" rows={2} maxLength={2500} value={d.respuesta} onChange={(e) => cambiar({ ...d, respuesta: e.target.value })} />
      </>} />
  );
}
