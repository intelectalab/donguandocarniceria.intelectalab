"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AlignCenter, AlignLeft, AlignRight, Archive, ArrowDown, ArrowUp, CheckCircle2, Copy, Heading, Image as ImagenIcono, Minus, Monitor, MousePointerClick,
  MoveVertical, Save, Send, Smartphone, Ticket, Trash2, Type, Upload,
} from "lucide-react";
import { Alert, Button, Field, Input, PageHeader, Select, StatusBadge, Textarea, toast } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { Panel, Sub, accion, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { Dialogo } from "@/modulos/cat/Dialogo";
import {
  ESTADO_PLANTILLA_CORREO, type Alineacion, type BloqueCorreo, type DocCorreo, type FichaPlantillaCorreo, type ImagenCorreo, type OpcionesConstructor,
} from "@/modulos/cmp/tipos";

type Datos = { brand_id: string; name: string; subject: string; preheader: string };

const ICONOS: Record<BloqueCorreo["tipo"], typeof Heading> = {
  titulo: Heading, texto: Type, imagen: ImagenIcono, boton: MousePointerClick, cupon: Ticket, separador: Minus, espacio: MoveVertical,
};

const NUEVO: Record<BloqueCorreo["tipo"], () => BloqueCorreo> = {
  titulo: () => ({ tipo: "titulo", texto: "", tamano: "grande", alineacion: "left" }),
  texto: () => ({ tipo: "texto", texto: "", alineacion: "left" }),
  imagen: () => ({ tipo: "imagen", imagen_id: "", alt: "", ancho: 100, enlace: null }),
  boton: () => ({ tipo: "boton", texto: "Pedir ahora", enlace: "https://", alineacion: "center" }),
  cupon: () => ({ tipo: "cupon", texto: "Usa este código en tu pedido" }),
  separador: () => ({ tipo: "separador" }),
  espacio: () => ({ tipo: "espacio", alto: 24 }),
};

/**
 * CMP-15 Constructor de correo: asunto, preencabezado y bloques (título, texto, imagen, botón, cupón, separador y espacio),
 * con la vista previa tal como llega, en computadora o celular. El HTML lo arma el servidor: aquí no se escribe código.
 */
export default function Constructor() {
  const router = useRouter();
  const op = useOpcionesDe<OpcionesConstructor>("/v1/cmp/plantillas-correo/opciones");
  const cmp = useOpcionesDe<{ can: Record<string, boolean> }>("/v1/cmp/opciones");
  const [id, setId] = useState<string | null>(null);
  useAlAbrir((p) => setId(p.get("id") ?? ""));
  const ficha = useDatos<FichaPlantillaCorreo>(id ? `/v1/cmp/plantillas-correo/${id}` : null);
  const [f, setF] = useState<Datos | null>(null);
  const [doc, setDoc] = useState<DocCorreo | null>(null);
  const [cambios, setCambios] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [previa, setPrevia] = useState<{ html: string; error?: string; avisos?: string[] } | null>(null);
  const [vista, setVista] = useState<"computadora" | "celular">("computadora");
  const [galeria, setGaleria] = useState<number | null>(null);
  const [cargadoDe, setCargadoDe] = useState<string | null>(null);

  // Arranque: la plantilla guardada, o una nueva con un título, un texto y un botón de ejemplo.
  if (op && id === "" && f === null && op.brands[0]) {
    const b = op.brands[0];
    setF({ brand_id: b.id, name: "", subject: "", preheader: "" });
    setDoc({ estilo: b.estilo, bloques: [{ tipo: "titulo", texto: "Hola {{nombre}}", tamano: "grande", alineacion: "left" },
      { tipo: "texto", texto: "Escribe aquí tu promoción. Usa **negrita** para resaltar.", alineacion: "left" }, NUEVO.boton()] });
  }
  const t = ficha.datos;
  if (t && cargadoDe !== t.id + (t.updated_at ?? "") + t.status) {
    setCargadoDe(t.id + (t.updated_at ?? "") + t.status);
    setF({ brand_id: t.brand_id, name: t.name, subject: t.subject, preheader: t.preheader ?? "" });
    setDoc(t.blocks);
    setCambios(false);
  }

  const editable = !t || t.status === "DRAFT";
  const gestiona = Boolean(cmp?.can["cmp.campaign.manage"]);
  const puede = editable && gestiona;

  // Vista previa: el servidor arma el HTML con datos de ejemplo (medio segundo después del último cambio).
  const pedido = useRef(0);
  const copia = useRef<string | null>(null);
  useEffect(() => {
    if (!f || !doc || !f.brand_id) return;
    const n = ++pedido.current;
    const h = setTimeout(() => {
      api<{ html: string; warnings: string[] }>("/v1/cmp/plantillas-correo/previa", { method: "POST", body: { brand_id: f.brand_id, subject: f.subject, preheader: f.preheader || null, blocks: doc } })
        .then((x) => n === pedido.current && setPrevia({ html: x.html, avisos: x.warnings }))
        .catch((e) => n === pedido.current && setPrevia((p) => ({ html: p?.html ?? "", error: mensajeDe(e) })));
    }, 500);
    return () => clearTimeout(h);
  }, [f, doc]);

  if (id === null || !op || !f || !doc) return <p className="text-sm text-muted">{ficha.error ?? "Cargando…"}</p>;

  const cambiar = (k: keyof Datos) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setCambios(true); };
  const ponerDoc = (d: DocCorreo) => { setDoc(d); setCambios(true); };
  const bloque = (i: number, b: BloqueCorreo) => ponerDoc({ ...doc, bloques: doc.bloques.map((x, j) => (j === i ? b : x)) });
  const mover = (i: number, d: -1 | 1) => { const xs = [...doc.bloques]; [xs[i], xs[i + d]] = [xs[i + d], xs[i]]; ponerDoc({ ...doc, bloques: xs }); };
  const quitar = (i: number) => ponerDoc({ ...doc, bloques: doc.bloques.filter((_, j) => j !== i) });
  const agregar = (tipo: BloqueCorreo["tipo"]) => { ponerDoc({ ...doc, bloques: [...doc.bloques, NUEVO[tipo]()] }); if (tipo === "imagen") setGaleria(doc.bloques.length); };

  async function guardar(): Promise<string | null> {
    setGuardando(true); setErrores({});
    try {
      const body = { ...f, preheader: f!.preheader || null, blocks: doc };
      const x = await api<{ id: string }>(id ? `/v1/cmp/plantillas-correo/${id}` : "/v1/cmp/plantillas-correo", { method: id ? "PUT" : "POST", body });
      toast.ok("Plantilla guardada"); setCambios(false);
      if (!id) { router.replace(`/m/cmp/cmp-15?id=${x.id}`); setId(x.id); } else ficha.recargar();
      return x.id;
    } catch (e) { const x = erroresDe(e); setErrores(x); if (!Object.keys(x).length) toast.error(mensajeDe(e)); return null; } finally { setGuardando(false); }
  }

  return (
    <div className="space-y-5">
      <PageHeader code={t?.code} description="Arma el correo con bloques. A la derecha lo ves como le llega al cliente, con datos de ejemplo. Al pie va siempre el enlace para darse de baja."
        actions={<>
          {t && <StatusBadge status={t.status} labels={ESTADO_PLANTILLA_CORREO} />}
          {puede && <Button icon={Save} loading={guardando} onClick={guardar} variant={t ? "secondary" : "primary"}>Guardar</Button>}
          {puede && t && <Button variant="primary" icon={CheckCircle2} disabled={cambios} title={cambios ? "Guarda los cambios antes de activarla" : undefined}
            onClick={() => accion({ title: `¿Activar ${t.code}?`, message: "Desde ahí la pueden elegir las campañas por correo y ya no se edita: para cambiarla se duplica.", confirmLabel: "Activar" },
              () => api(`/v1/cmp/plantillas-correo/${t.id}/activar`, { method: "POST" }), "Plantilla activa", ficha.recargar)}>Activar</Button>}
          {gestiona && t && <Button icon={Send} disabled={cambios || !t.has_connector} title={!t.has_connector ? "La marca no tiene un conector de correo activo" : cambios ? "Guarda los cambios antes" : undefined}
            onClick={() => accion({ title: "¿Enviarte una prueba?", message: "Llega a tu propio correo, con «[Prueba]» en el asunto y el cupón PRUEBA10.", confirmLabel: "Enviar prueba" },
              () => api<{ to: string }>(`/v1/cmp/plantillas-correo/${t.id}/prueba`, { method: "POST" }), "Prueba en camino a tu correo", () => undefined)}>Enviarme una prueba</Button>}
          {gestiona && t && t.status !== "DRAFT" && <Button icon={Copy} onClick={() => accion({ title: `¿Duplicar ${t.code}?`, message: "Se crea una copia en borrador para editarla.", confirmLabel: "Duplicar" },
            async () => { copia.current = (await api<{ id: string }>(`/v1/cmp/plantillas-correo/${t.id}/duplicar`, { method: "POST" })).id; }, "Copia creada",
            () => { if (copia.current) { setId(copia.current); router.replace(`/m/cmp/cmp-15?id=${copia.current}`); } })}>Duplicar</Button>}
          {gestiona && t && t.status !== "ARCHIVED" && <Button variant="ghost" icon={Archive} onClick={() => accion({ title: `¿Archivar ${t.code}?`, message: "Deja de aparecer para las campañas nuevas. Las enviadas no cambian.", confirmLabel: "Archivar", danger: true },
            () => api(`/v1/cmp/plantillas-correo/${t.id}/archivar`, { method: "POST" }), "Plantilla archivada", ficha.recargar)}>Archivar</Button>}
        </>} />
      {t && t.status === "ACTIVE" && <Alert tone="info">La plantilla está activa y ya no se edita. Para cambiarla, duplícala y edita la copia.</Alert>}
      {t && t.status === "ARCHIVED" && <Alert tone="info">La plantilla está archivada.</Alert>}
      {!gestiona && cmp && <Alert tone="info">Tu rol puede ver las plantillas, pero no armarlas.</Alert>}
      {t && !t.has_connector && <Alert tone="warn">La marca no tiene un conector de correo activo: puedes armar la plantilla, pero no enviarla hasta crear «Correo de campañas (Elastic Email)» en Integraciones › Conectores.</Alert>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Panel titulo="Datos del correo">
            <fieldset disabled={!puede} className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre" required error={errores.name} hint="Solo lo ve el equipo."><Input value={f.name} onChange={cambiar("name")} placeholder="Cuy de fin de semana" /></Field>
              <Field label="Marca" required error={errores.brand_id}>
                <Select value={f.brand_id} disabled={Boolean(t)} onChange={(e) => { const b = op.brands.find((x) => x.id === e.target.value); setF({ ...f, brand_id: e.target.value });
                  ponerDoc({ estilo: b?.estilo ?? doc.estilo, bloques: doc.bloques.filter((x) => x.tipo !== "imagen") }); }}
                  options={op.brands.map((b) => ({ value: b.id, label: b.name }))} />
              </Field>
              <Field label="Asunto" required error={errores.subject} className="sm:col-span-2" hint="Lo primero que ve el cliente en su bandeja. Hasta 150 caracteres.">
                <Input value={f.subject} maxLength={150} onChange={cambiar("subject")} placeholder="{{nombre}}, este fin de semana el cuy va con descuento" /></Field>
              <Field label="Preencabezado" error={errores.preheader} className="sm:col-span-2" hint="El texto gris que sale junto al asunto en la bandeja.">
                <Input value={f.preheader} maxLength={150} onChange={cambiar("preheader")} placeholder="Solo sábado y domingo, con delivery a todo Lima" /></Field>
              <Field label="Color principal" hint="Botones, enlaces y la franja de arriba.">
                <ColorInput value={doc.estilo.color} onChange={(c) => ponerDoc({ ...doc, estilo: { ...doc.estilo, color: c } })} /></Field>
              <Field label="Color de fondo"><ColorInput value={doc.estilo.fondo} onChange={(c) => ponerDoc({ ...doc, estilo: { ...doc.estilo, fondo: c } })} /></Field>
            </fieldset>
            <p className="mt-3 text-[12.5px] text-muted">Puedes usar {Object.entries(op.variables).map(([k, v], i) => <span key={k}>{i ? ", " : ""}<code className="rounded bg-surface-2 px-1 font-mono">{k}</code> ({v.toLowerCase()})</span>)}.</p>
          </Panel>
          <Panel titulo="Bloques" acciones={<Sub>{doc.bloques.length} de 40</Sub>}>
            {errores.blocks && <div className="mb-3"><Alert tone="bad">{errores.blocks}</Alert></div>}
            <ol className="space-y-3">
              {doc.bloques.map((b, i) => (
                <EditorBloque key={i} b={b} i={i} total={doc.bloques.length} tipos={op.types} brandId={f.brand_id} puede={puede}
                  onChange={(x) => bloque(i, x)} onMover={(d) => mover(i, d)} onQuitar={() => quitar(i)} onGaleria={() => setGaleria(i)} />
              ))}
            </ol>
            {doc.bloques.length === 0 && <p className="text-[13px] text-muted">Agrega el primer bloque con los botones de abajo.</p>}
            {puede && doc.bloques.length < 40 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                {(Object.keys(NUEVO) as BloqueCorreo["tipo"][]).map((k) => { const I = ICONOS[k]; return <Button key={k} size="sm" icon={I} onClick={() => agregar(k)}>{op.types[k]}</Button>; })}
              </div>
            )}
          </Panel>
          {t && t.campaigns.length > 0 && <Panel titulo="Campañas que la usan">
            <ul className="space-y-1.5 text-[13px]">{t.campaigns.map((c) => <li key={c.id}><span className="font-mono">{c.code}</span> · {c.name}</li>)}</ul>
          </Panel>}
        </div>
        <Panel titulo="Vista previa" className="xl:sticky xl:top-4 xl:self-start" acciones={
          <div role="group" aria-label="Ver en" className="inline-flex rounded-full bg-surface-2 p-1">
            {([["computadora", "Computadora", Monitor], ["celular", "Celular", Smartphone]] as const).map(([v, nombre, I]) => (
              <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${vista === v ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink"}`}>
                <I size={14} aria-hidden="true" />{nombre}</button>
            ))}
          </div>}>
          <div className="mb-3 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[13px]">
            <p className="truncate"><strong>{(f.subject || "Sin asunto").replaceAll("{{nombre}}", "María").replaceAll("{{marca}}", op.brands.find((b) => b.id === f.brand_id)?.name ?? "")}</strong></p>
            <p className="truncate text-muted">{f.preheader || "Sin preencabezado"}</p>
          </div>
          {previa?.error && <div className="mb-3"><Alert tone="warn">{previa.error}</Alert></div>}
          {previa?.avisos && previa.avisos.length > 0 && <div className="mb-3"><Alert tone="warn" title="Falta completar (no sale en la vista previa)">
            <ul className="list-disc pl-4">{previa.avisos.map((a) => <li key={a}>{a}</li>)}</ul></Alert></div>}
          <div className="flex justify-center overflow-hidden rounded-lg border border-line bg-surface-2">
            {previa?.html
              ? <iframe title="Vista previa del correo" sandbox="" srcDoc={previa.html} className="h-[720px] border-0 bg-white transition-[width]" style={{ width: vista === "celular" ? 375 : "100%" }} />
              : <p className="p-6 text-[13px] text-muted">Armando la vista previa…</p>}
          </div>
          <Sub>Ejemplo con el cliente «María» y el cupón VUELVE10. Algunos programas de correo muestran las imágenes recién cuando el cliente lo permite.</Sub>
        </Panel>
      </div>
      {galeria !== null && doc.bloques[galeria]?.tipo === "imagen" && (
        <Galeria brandId={f.brand_id} onClose={() => setGaleria(null)}
          onElegir={(img) => { const b = doc.bloques[galeria]; if (b.tipo === "imagen") bloque(galeria, { ...b, imagen_id: img.id, alt: b.alt || img.name }); setGaleria(null); }} />
      )}
    </div>
  );
}

function ColorInput({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input type="color" aria-label="Elegir color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-surface p-1" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} maxLength={7} className="font-mono" />
    </div>
  );
}

function Alinear({ value, onChange }: { value: Alineacion; onChange: (a: Alineacion) => void }) {
  return (
    <div role="group" aria-label="Alineación" className="inline-flex rounded-lg border border-line">
      {([["left", AlignLeft, "Izquierda"], ["center", AlignCenter, "Centro"], ["right", AlignRight, "Derecha"]] as const).map(([v, I, nombre]) => (
        <button key={v} type="button" aria-pressed={value === v} title={nombre} aria-label={nombre} onClick={() => onChange(v)}
          className={`cursor-pointer px-2.5 py-2 ${value === v ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"}`}><I size={15} aria-hidden="true" /></button>
      ))}
    </div>
  );
}

function EditorBloque({ b, i, total, tipos, brandId, puede, onChange, onMover, onQuitar, onGaleria }: {
  b: BloqueCorreo; i: number; total: number; tipos: Record<string, string>; brandId: string; puede: boolean;
  onChange: (b: BloqueCorreo) => void; onMover: (d: -1 | 1) => void; onQuitar: () => void; onGaleria: () => void;
}) {
  const I = ICONOS[b.tipo];
  let cuerpo: ReactNode = null;
  if (b.tipo === "titulo") cuerpo = <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
    <Input aria-label="Título" value={b.texto} maxLength={150} onChange={(e) => onChange({ ...b, texto: e.target.value })} placeholder="Hola {{nombre}}" />
    <Select aria-label="Tamaño" value={b.tamano} onChange={(e) => onChange({ ...b, tamano: e.target.value as "grande" | "chico" })} options={[{ value: "grande", label: "Grande" }, { value: "chico", label: "Chico" }]} />
    <Alinear value={b.alineacion} onChange={(a) => onChange({ ...b, alineacion: a })} />
  </div>;
  if (b.tipo === "texto") cuerpo = <div className="space-y-2">
    <Textarea aria-label="Texto" rows={4} value={b.texto} maxLength={3000} onChange={(e) => onChange({ ...b, texto: e.target.value })} />
    <div className="flex flex-wrap items-center justify-between gap-2"><Sub>**negrita** · [texto del enlace](https://…)</Sub><Alinear value={b.alineacion} onChange={(a) => onChange({ ...b, alineacion: a })} /></div>
  </div>;
  if (b.tipo === "imagen") cuerpo = <ImagenBloque b={b} brandId={brandId} onChange={onChange} onGaleria={onGaleria} />;
  if (b.tipo === "boton") cuerpo = <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
    <Input aria-label="Texto del botón" value={b.texto} maxLength={60} onChange={(e) => onChange({ ...b, texto: e.target.value })} />
    <Input aria-label="Enlace del botón" value={b.enlace} maxLength={500} onChange={(e) => onChange({ ...b, enlace: e.target.value })} placeholder="https://tutienda.pe/pedir" />
    <Alinear value={b.alineacion} onChange={(a) => onChange({ ...b, alineacion: a })} />
  </div>;
  if (b.tipo === "cupon") cuerpo = <div className="space-y-1">
    <Input aria-label="Texto sobre el cupón" value={b.texto} maxLength={120} onChange={(e) => onChange({ ...b, texto: e.target.value })} />
    <Sub>Debajo va el código del cupón de la campaña. Si la campaña no tiene cupón, queda vacío: úsalo solo en campañas con cupón.</Sub>
  </div>;
  if (b.tipo === "espacio") cuerpo = <div className="flex items-center gap-3">
    <input type="range" min={8} max={64} step={4} value={b.alto} aria-label="Alto del espacio" onChange={(e) => onChange({ ...b, alto: Number(e.target.value) })} className="w-48 accent-[var(--color-primary)]" />
    <span className="text-[13px] tabular-nums text-muted">{b.alto} px</span>
  </div>;
  return (
    <li className="rounded-xl border border-line bg-surface p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[13px] font-semibold"><I size={15} className="text-muted" aria-hidden="true" />{i + 1}. {tipos[b.tipo]}</p>
        {puede && <div className="flex gap-1">
          <Button size="sm" variant="ghost" icon={ArrowUp} aria-label="Subir" title="Subir" disabled={i === 0} onClick={() => onMover(-1)} />
          <Button size="sm" variant="ghost" icon={ArrowDown} aria-label="Bajar" title="Bajar" disabled={i === total - 1} onClick={() => onMover(1)} />
          <Button size="sm" variant="ghost" icon={Trash2} aria-label="Quitar" title="Quitar" onClick={onQuitar} />
        </div>}
      </div>
      {cuerpo && <fieldset disabled={!puede}>{cuerpo}</fieldset>}
    </li>
  );
}

function ImagenBloque({ b, brandId, onChange, onGaleria }: { b: Extract<BloqueCorreo, { tipo: "imagen" }>; brandId: string; onChange: (b: BloqueCorreo) => void; onGaleria: () => void }) {
  const lista = useDatos<{ data: ImagenCorreo[] }>(b.imagen_id ? `/v1/cmp/plantillas-correo/imagenes?brand_id=${brandId}` : null);
  const img = lista.datos?.data.find((x) => x.id === b.imagen_id);
  return (
    <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
      <button type="button" onClick={onGaleria} className="flex h-[90px] cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-line bg-surface-2 text-[12.5px] text-muted hover:border-primary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img ? <img src={img.url} alt={b.alt} className="max-h-full max-w-full object-contain" /> : "Elegir imagen"}
      </button>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input aria-label="Texto alternativo" value={b.alt} maxLength={150} onChange={(e) => onChange({ ...b, alt: e.target.value })} placeholder="Describe la imagen" />
        <Select aria-label="Ancho" value={String(b.ancho)} onChange={(e) => onChange({ ...b, ancho: Number(e.target.value) as 100 | 75 | 50 })}
          options={[{ value: "100", label: "Todo el ancho" }, { value: "75", label: "Tres cuartos" }, { value: "50", label: "La mitad" }]} />
        <Input aria-label="Enlace al tocar la imagen" className="sm:col-span-2" value={b.enlace ?? ""} maxLength={500} onChange={(e) => onChange({ ...b, enlace: e.target.value || null })} placeholder="Enlace opcional: https://…" />
      </div>
    </div>
  );
}

function Galeria({ brandId, onClose, onElegir }: { brandId: string; onClose: () => void; onElegir: (i: ImagenCorreo) => void }) {
  const lista = useDatos<{ data: ImagenCorreo[] }>(`/v1/cmp/plantillas-correo/imagenes?brand_id=${brandId}`);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  async function subir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setSubiendo(true); setError("");
    try {
      const fd = new FormData(); fd.append("brand_id", brandId); fd.append("image", archivo);
      onElegir(await api<ImagenCorreo>("/v1/cmp/plantillas-correo/imagenes", { method: "POST", body: fd }));
    } catch (x) { const er = erroresDe(x); setError(er.image ?? mensajeDe(x)); } finally { setSubiendo(false); }
  }
  return (
    <Dialogo titulo="Imágenes de la marca" boton="Cerrar" onClose={onClose} enviar={async () => onClose()}
      aviso="PNG, JPG o GIF de hasta 2 MB. Para que cargue rápido en el celular, usa imágenes de 1200 px de ancho o menos.">
      {() => <div className="space-y-3 sm:col-span-2">
        <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13.5px] font-semibold hover:bg-surface-2 ${subiendo ? "pointer-events-none opacity-60" : ""}`}>
          <Upload size={15} aria-hidden="true" />{subiendo ? "Subiendo…" : "Subir imagen"}
          <input type="file" accept="image/png,image/jpeg,image/gif" className="sr-only" onChange={subir} />
        </label>
        {error && <Alert tone="bad">{error}</Alert>}
        {lista.datos && lista.datos.data.length === 0 && <p className="text-[13px] text-muted">La marca aún no tiene imágenes: sube la primera.</p>}
        <div className="grid max-h-[50vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
          {(lista.datos?.data ?? []).map((i) => (
            <button key={i.id} type="button" onClick={() => onElegir(i)} className="cursor-pointer overflow-hidden rounded-lg border border-line text-left hover:border-primary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.url} alt={i.name} className="h-24 w-full bg-surface-2 object-contain" />
              <p className="truncate px-2 py-1 text-[12px]">{i.name}<span className="text-muted"> · {i.width}×{i.height}</span></p>
            </button>
          ))}
        </div>
      </div>}
    </Dialogo>
  );
}
