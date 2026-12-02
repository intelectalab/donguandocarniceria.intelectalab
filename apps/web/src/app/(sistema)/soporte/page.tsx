"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, LifeBuoy, Paperclip, Plus, Send, Star } from "lucide-react";
import { Alert, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Select, Tabs, Textarea, toast, type Column } from "@/components/ui";
import { AccesosEmpresa } from "@/components/soporte/AccesosEmpresa";
import { Calificacion, Conversacion, DatosTicket, EstadoTicket, ListaAdjuntos, PlazoTicket, PrioridadTicket, type Adjunto, type Ticket, type TicketFila } from "@/components/soporte/tickets";
import { api, apiDescargar, erroresDe, mensajeDe } from "@/lib/api";
import { usePagina } from "@/lib/paginas";
import { fechaHora } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";

type Lista = {
  data: TicketFila[]; current_page: number; last_page: number; per_page: number; total: number;
  categorias: Record<string, string>; prioridades: Record<string, string>; estados: Record<string, string>; plazos: Record<string, number>;
  cifras: { abiertos: number; esperan_respuesta: number; por_calificar: number; mediana_resolucion: number | null };
};

/** Soporte: la empresa pide ayuda al equipo de GestionCarnica, sigue la conversación y califica la atención. */
export default function Soporte() {
  return <Suspense><Contenido /></Suspense>;
}

/** Dos pestañas: los tickets y los accesos de soporte (OPS-14), cada una con sus permisos. */
function Contenido() {
  const sesion = useSesion();
  const router = useRouter();
  const params = useSearchParams();
  const tickets = sesion.can("ops.ticket.create") || sesion.can("ops.ticket.view_all");
  const accesos = ["approve", "revoke", "view_log"].some((p) => sesion.can(`ops.support_access.${p}`));
  const tab = (params.get("tab") === "accesos" && accesos) || !tickets ? "accesos" : "tickets";
  const ir = (t: "tickets" | "accesos", extra = "") => router.replace(`/soporte?tab=${t}${extra}`, { scroll: false });

  if (!tickets && !accesos) return <Alert tone="info">Tu rol no abre tickets de soporte. Pide ayuda a quien administra el sistema en tu empresa.</Alert>;
  return (
    <div className="grid gap-5">
      {tickets && accesos && (
        <Tabs value={tab} onChange={(t) => ir(t)} tabs={[{ key: "tickets", label: "Tickets" }, { key: "accesos", label: "Accesos de soporte" }]} />
      )}
      {tab === "accesos"
        ? <AccesosEmpresa abierto={params.get("acceso")} onAbrir={(id) => ir("accesos", id ? `&acceso=${id}` : "")} />
        : <MisTickets />}
    </div>
  );
}

function MisTickets() {
  const sesion = useSesion();
  const router = useRouter();
  const abierto = useSearchParams().get("ticket");
  const [f, setF] = useState({ status: "", priority: "", search: "" });
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const pag = usePagina(JSON.stringify(f));

  const cargar = useCallback(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]);
    api<Lista>(`/v1/soporte/tickets?${q}&${pag.qs}`).then((r) => { setLista(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [f, pag.qs]);
  useEffect(() => {
    const t = setTimeout(cargar, f.search ? 300 : 0);
    return () => clearTimeout(t);
  }, [cargar, f.search]);

  const puedeAbrir = Boolean(sesion.can("ops.ticket.create"));
  const todos = Boolean(sesion.can("ops.ticket.view_all"));
  const ver = (id: string | null) => router.replace(id ? `/soporte?ticket=${id}` : "/soporte", { scroll: false });
  const opciones = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }));
  const c = lista?.cifras;

  const columnas: Column<TicketFila>[] = [
    { key: "subject", sortable: true, header: "Ticket", cardTitle: true, render: (t) => (
      <div><p className="font-semibold text-ink">{t.subject}</p><p className="text-[12.5px] text-muted">{t.number} · {t.category_name}</p></div>
    ) },
    ...(todos ? [{ key: "opened_by_name", header: "Lo abrió", hideOnMobile: true, render: (t: TicketFila) => t.opened_by_name }] : []),
    { key: "priority", sortable: true, header: "Prioridad", hideOnMobile: true, render: (t) => <PrioridadTicket t={t} /> },
    { key: "status", sortable: true, header: "Estado", render: (t) => <EstadoTicket t={t} paraEmpresa /> },
    { key: "opened_at", sortable: true, header: "Abierto", hideOnMobile: true, render: (t) => fechaHora(t.opened_at) },
    { key: "plazo", header: "1.ª respuesta", hideOnMobile: true, render: (t) => <PlazoTicket p={t.plazo} /> },
    { key: "satisfaction", sortable: true, header: "Calificación", hideOnMobile: true, render: (t) => <Calificacion n={t.satisfaction} /> },
  ];

  return (
    <div className="grid gap-5">
      <PageHeader
        description="Abre un ticket a GestionCarnica con categoría, prioridad y adjuntos; sigue la respuesta y califica la atención."
        actions={puedeAbrir ? <Button variant="primary" icon={Plus} onClick={() => setNuevo(true)}>Nuevo ticket</Button> : undefined} />
      {c && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Cifra titulo="Abiertos" valor={String(c.abiertos)} icono={LifeBuoy} destacada />
          <Cifra titulo="Esperan tu respuesta" valor={String(c.esperan_respuesta)} tono={c.esperan_respuesta ? "warn" : undefined} />
          <Cifra titulo="Por calificar" valor={String(c.por_calificar)} icono={Star} />
          <Cifra titulo="Tiempo de resolución" valor={c.mediana_resolucion === null ? "—" : `${c.mediana_resolucion.toLocaleString("es-PE")} h`} detalle="Mediana de este mes" icono={Clock} />
        </div>
      )}
      <DataTable search={{ value: f.search, onChange: (v) => setF({ ...f, search: v }), placeholder: "Buscar asunto o número…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Estado" ancho={180} value={f.status} onChange={(v) => setF({ ...f, status: v })}
            options={[{ value: "ACTIVOS", label: "Abiertos (sin resolver)" }, ...opciones({ ...(lista?.estados ?? {}), ...(lista?.estados?.WAITING_CUSTOMER ? { WAITING_CUSTOMER: "Espera tu respuesta" } : {}) })]} />
          <FiltroSelect etiqueta="Prioridad" todos="todas" ancho={160} value={f.priority} onChange={(v) => setF({ ...f, priority: v })} options={opciones(lista?.prioridades ?? {})} />
        </>}
        {...pag.orden} columns={columnas} rows={lista?.data ?? []} loading={!lista && !error} error={error} onRetry={cargar} onRowClick={(t) => ver(t.id)} pagination={pag.props(lista)}
        empty={f.search || f.status || f.priority ? "No hay tickets con estos filtros."
          : <span className="inline-flex items-center gap-2"><LifeBuoy size={16} aria-hidden="true" />Aún no hay tickets. Si algo no funciona o tienes una duda, abre uno.</span>} />
      {!todos && <p className="text-[12.5px] text-muted">Ves solo tus tickets; los de toda la empresa los ve quien tiene el permiso de ver todos los tickets.</p>}
      {nuevo && lista && <NuevoTicket lista={lista} onClose={() => setNuevo(false)} onCreado={(t) => { setNuevo(false); cargar(); ver(t.id); }} />}
      {abierto && <DetalleTicket key={abierto} id={abierto} onClose={() => ver(null)} onCambio={cargar} />}
    </div>
  );
}

/** Sube los archivos elegidos uno por uno; devuelve el ticket con los que entraron y avisa los que no. */
async function subirAdjuntos(id: string, archivos: File[]): Promise<Ticket | null> {
  let ultimo: Ticket | null = null;
  for (const a of archivos) {
    const fd = new FormData();
    fd.append("file", a);
    try {
      ultimo = await api<Ticket>(`/v1/soporte/tickets/${id}/adjuntos`, { method: "POST", body: fd });
    } catch (e) {
      toast.error(`${a.name}: ${mensajeDe(e)}`);
    }
  }
  return ultimo;
}

function NuevoTicket({ lista, onClose, onCreado }: { lista: Lista; onClose: () => void; onCreado: (t: Ticket) => void }) {
  const [f, setF] = useState({ subject: "", description: "", category: "", priority: "NORMAL" });
  const [archivos, setArchivos] = useState<File[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const plazos = lista.plazos;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      const t = await api<Ticket>("/v1/soporte/tickets", { method: "POST", body: f });
      if (archivos.length) await subirAdjuntos(t.id, archivos);
      toast.ok(`Ticket ${t.number} enviado a GestionCarnica`);
      onCreado(t);
    } catch (err) {
      setErrores(erroresDe(err));
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title="Nuevo ticket a GestionCarnica" description="Cuéntanos qué pasa. Te avisamos en la campana cuando soporte responda."
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-ticket" icon={Send} loading={guardando}>Enviar</Button></>}>
      <form id="f-ticket" onSubmit={enviar} className="grid gap-4">
        <Field label="Asunto" required error={errores.subject}>
          <Input value={f.subject} maxLength={150} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder="Ej.: no sale la boleta del pedido de ayer" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoría" required error={errores.category}>
            <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="Elige una categoría"
              options={Object.entries(lista.categorias).map(([value, label]) => ({ value, label }))} />
          </Field>
          <Field label="Prioridad" required error={errores.priority} hint="Urgente: el negocio está detenido.">
            <Select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}
              options={Object.entries(lista.prioridades).map(([value, label]) => ({
                value, label: plazos?.[value] ? `${label} · primera respuesta en ${plazos[value]} h${value === "URGENT" ? " (las 24 horas)" : " hábiles"}` : label,
              }))} />
          </Field>
        </div>
        <Field label="Qué pasó" required error={errores.description} hint="Pasos, pantalla, número de pedido o comprobante, y desde cuándo.">
          <Textarea rows={6} maxLength={5000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </Field>
        <Field label="Adjuntos" hint="Capturas, XML o archivos del error. Se revisa que cada archivo sea lo que dice ser.">
          <input type="file" multiple aria-label="Adjuntos" onChange={(e) => setArchivos(Array.from(e.target.files ?? []).slice(0, 10))}
            className="block w-full cursor-pointer rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-surface-2 file:px-3 file:py-1 file:text-[12.5px] file:font-semibold" />
        </Field>
      </form>
    </Modal>
  );
}

function DetalleTicket({ id, onClose, onCambio }: { id: string; onClose: () => void; onCambio: () => void }) {
  const [t, setT] = useState<Ticket | null>(null);
  const [error, setError] = useState("");
  const [texto, setTexto] = useState("");
  const [estrellas, setEstrellas] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<Ticket>(`/v1/soporte/tickets/${id}`).then(setT).catch((e) => setError(mensajeDe(e)));
  }, [id]);

  async function enviar(ruta: "responder" | "cerrar", body: object, aviso: string) {
    setEnviando(true);
    try {
      setT(await api<Ticket>(`/v1/soporte/tickets/${id}/${ruta}`, { method: "POST", body }));
      setTexto("");
      toast.ok(aviso);
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  }

  async function adjuntar(archivos: File[]) {
    if (!archivos.length) return;
    setEnviando(true);
    const r = await subirAdjuntos(id, archivos);
    if (r) { setT(r); toast.ok("Adjunto agregado"); }
    if (archivo.current) archivo.current.value = "";
    setEnviando(false);
  }

  const descargar = (a: Adjunto) => apiDescargar(`/v1/soporte/tickets/${id}/adjuntos/${a.id}`, a.file_name).catch((e) => toast.error(mensajeDe(e)));
  const cerrado = t?.status === "CLOSED";
  const resuelto = t?.status === "RESOLVED";
  return (
    <Modal open onClose={onClose} size="lg" title={t ? `${t.number} · ${t.subject}` : "Ticket"}
      description={t ? <span className="inline-flex flex-wrap items-center gap-2"><EstadoTicket t={t} paraEmpresa /><PrioridadTicket t={t} /><span>{t.category_name}</span></span> : undefined}>
      {error ? <Alert tone="bad">{error}</Alert> : !t ? <p className="text-muted">Cargando…</p> : (
        <div className="grid gap-5">
          <DatosTicket t={t} lado="empresa" adjuntos={
            <div className="grid gap-2">
              <ListaAdjuntos adjuntos={t.adjuntos} onDescargar={descargar} />
              {!cerrado && t.adjuntos.length < t.max_adjuntos && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 justify-self-start text-[12.5px] font-semibold text-primary hover:underline">
                  <Paperclip size={13} aria-hidden="true" />Agregar adjunto
                  <input ref={archivo} type="file" multiple className="sr-only" disabled={enviando}
                    onChange={(e) => adjuntar(Array.from(e.target.files ?? []).slice(0, t.max_adjuntos - t.adjuntos.length))} />
                </label>
              )}
            </div>
          } />
          <h3 className="text-[14px] font-semibold text-ink">Conversación</h3>
          <Conversacion t={t} lado="empresa" />
          {(resuelto || (cerrado && !t.satisfaction)) && (
            <div className="grid gap-2 rounded-xl border border-line p-3.5">
              <p className="text-[13.5px] font-semibold text-ink">{resuelto ? "¿Quedó resuelto? Califica la atención y cierra el ticket." : "¿Cómo te atendimos?"}</p>
              <div className="flex gap-1" role="radiogroup" aria-label="Calificación">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={estrellas === n} aria-label={`${n} de 5`} onClick={() => setEstrellas(n)}
                    className="cursor-pointer rounded p-0.5 text-warn transition-transform hover:scale-110">
                    <Star size={22} fill={n <= estrellas ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
              <Button variant="primary" icon={CheckCircle2} disabled={enviando || (cerrado && !estrellas)} className="justify-self-start"
                onClick={() => enviar("cerrar", { satisfaction: estrellas || null }, cerrado ? "Gracias por calificar" : "Ticket cerrado")}>
                {cerrado ? "Enviar calificación" : "Cerrar ticket"}
              </Button>
            </div>
          )}
          {cerrado ? (
            <p className="text-[13px] text-muted">Este ticket está cerrado{t.satisfaction ? ` · calificaste ${t.satisfaction} de 5` : ""}. Si vuelve a pasar, abre uno nuevo.</p>
          ) : (
            <div className="grid gap-2">
              <Field label={resuelto ? "¿Sigue sin funcionar? Escríbenos y lo reabrimos" : "Responder"}>
                <Textarea rows={3} maxLength={5000} value={texto} onChange={(e) => setTexto(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" icon={Send} disabled={enviando || texto.trim().length < 2} onClick={() => enviar("responder", { body: texto }, "Mensaje enviado")}>Enviar</Button>
                {!resuelto && <Button disabled={enviando} onClick={() => enviar("cerrar", {}, "Ticket cerrado")}>Ya no necesito ayuda</Button>}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
