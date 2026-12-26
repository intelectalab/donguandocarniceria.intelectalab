"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarClock, HeartPulse, Headset, KeyRound, Layers, Loader2, Pencil, Power, RefreshCw, TrendingUp } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, DetailList, FiltroSelect, PageHeader, StatusBadge, Tabs, toast } from "@/components/ui";
import { usePagina, usePaginaLocal } from "@/lib/paginas";
import { PedirAcceso } from "@/components/consola/PedirAcceso";
import { AdministradoresDeLaEmpresa, EditarEmpresa, type AdministradorEmpresa } from "@/components/consola/DatosEmpresa";
import { ESTADOS_ACCESO, ModulosDelAcceso, type Acceso } from "@/components/soporte/AccesosEmpresa";
import { EstadoTicket, PrioridadTicket, type TicketFila } from "@/components/soporte/tickets";
import { AccionesSuscripcion } from "@/components/consola/AccionesSuscripcion";
import { BarraUso, ESTADOS_SUSCRIPCION, TONO_SALUD, type Empresa, type Salud, type Uso } from "@/components/consola/empresas";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fecha, fechaHora, soles } from "@/lib/formato";

type Evento = { event: string; from_status: string | null; to_status: string | null; reason: string; actor_name: string; occurred_at: string };
type Ficha = Empresa & {
  hostname: string; razon_social_facturo: boolean; address: string | null; phone: string | null; email: string | null; website: string | null; administradores: AdministradorEmpresa[];
  contact_name: string | null; contact_email: string | null; contact_phone: string | null; creada_por: string | null;
  dominios: { hostname: string; is_primary: boolean; status: string }[];
  suscripcion: null | { id: string; plan_code: string; status: string; status_name: string; started_at: string; status_changed_at: string;
    trial_ends_at: string | null; trial_days_granted: number; historial: Evento[];
    discount_pct: number; discount_reason: string | null; tenant_status: string; transiciones: string[]; efectos: Record<string, string> };
  modulos_encendidos: { module_code: string; name: string; phase: number; sus_source: string | null }[];
  acciones_consola: { action: string; action_name: string; actor_name: string; reason: string | null; occurred_at: string;
    detail?: { antes?: Record<string, unknown>; despues?: Record<string, unknown> } | null }[];
  salud_evolucion: { day: string; score: number; level: Salud["level"] }[]; salud_cortes: [number, number];
  limites: (Uso & { tipo?: string; complementos?: number })[]; volumen: { pedidos_mes: number; mensajes_mes: number };
};
type AccionSoporte = { id: string; kind: string; actor_name: string; method: string | null; path: string | null; status_code: number | null; detail: string | null; ip: string | null; at: string; ticket_number: string | null };
const ACCIONES_SOPORTE: Record<string, string> = { SESSION_STARTED: "Entró a la empresa", READ: "Consultó", WRITE: "Modificó", EXPORT: "Exportó", DENIED: "Intento rechazado", SESSION_ENDED: "Salió" };

type ComprobanteFila = { id: string; number: string | null; doc_type_name: string; period_start: string | null; period_end: string | null; total: number; saldo: number;
  due_date: string | null; status: string; payment_status_name: string; vencido: boolean; sunat_status_name: string };
type IncidenteFila = { id: string; number: string; title: string; severity_name: string; started_at: string; status_name: string };
type Pestana = "suscripcion" | "uso" | "salud" | "comprobantes" | "tickets" | "incidentes" | "accesos" | "acciones";
const BARRA: Record<Salud["level"], string> = { HEALTHY: "bg-ok", AT_RISK: "bg-warn", CRITICAL: "bg-bad" };
const colorParte = (n: number) => (n < 40 ? "bg-bad" : n < 70 ? "bg-warn" : "bg-ok");
const diasDeMora = (v: string | null) => (v ? Math.max(0, Math.floor((Date.now() - new Date(v).getTime()) / 86400000)) : 0);

/** Lista de una pestaña de la ficha: se pide al abrirla, filtrada por la empresa. */
function Lista<T>({ ruta, children }: { ruta: string; children: (filas: T[] | null, error: string) => ReactNode }) {
  const [filas, setFilas] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { apiConsola<{ data: T[] }>(ruta).then((r) => setFilas(r.data)).catch((e) => setError(mensajeDe(e))); }, [ruta]);
  return <>{children(filas, error)}</>;
}
const EVENTOS: Record<string, string> = { CREATED: "Alta", STATUS_CHANGED: "Cambio de estado", TRIAL_EXTENDED: "Prueba extendida", DISCOUNT: "Descuento", PLAN_CHANGED: "Cambio de plan" };

function Tarjeta({ titulo, children, extra }: { titulo: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-card">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-[15px] font-bold text-ink">{titulo}</h2>
        {extra}
      </div>
      {children}
    </section>
  );
}

/** OPS-03 Ficha de la empresa: suscripción e historial, uso por límite, módulos y acciones de la consola sobre ella. */
/** «Acciones de la consola»: lo que la consola hizo sobre la empresa, con buscador. */
function AccionesConsola({ filas }: { filas: Ficha["acciones_consola"] }) {
  const [buscar, setBuscar] = useState("");
  const vis = filas.filter((a) => buscar.trim().length < 2 || `${a.action_name} ${a.actor_name} ${a.reason ?? ""}`.toLowerCase().includes(buscar.trim().toLowerCase()));
  const pag = usePaginaLocal(vis, buscar, 15);
  return (
    <DataTable rowKey={(a) => `${a.occurred_at}|${a.action}`} rows={pag.filas} pagination={pag.props} empty={buscar ? "Nada con esa búsqueda." : "La consola no ha hecho cambios sobre esta empresa."}
      search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar acción, persona o motivo…" }}
      columns={[
        { key: "occurred_at", header: "Fecha y hora", render: (a) => fechaHora(a.occurred_at) },
        { key: "actor_name", header: "Usuario", render: (a) => a.actor_name },
        { key: "action_name", header: "Acción", cardTitle: true, render: (a) => <span className="font-semibold text-ink">{a.action_name}</span> },
        { key: "reason", header: "Motivo", render: (a) => a.reason ?? <span className="text-muted">—</span> },
        { key: "cambio", header: "Antes → después", render: (a) => <AntesDespues d={a.detail} /> },
      ]} />
  );
}

const CAMPOS: Record<string, string> = { name: "Nombre", short: "Nombre comercial", ruc: "RUC", business_type: "Rubro", address: "Dirección", phone: "Teléfono",
  email: "Correo", website: "Sitio web", status: "Acceso" };
const ESTADOS_USUARIO: Record<string, string> = { INVITED: "Sin contraseña", ACTIVE: "Activo", LOCKED: "Bloqueado", INACTIVE: "Deshabilitado" };
const valor = (k: string, v: unknown) => (v === null || v === undefined || v === "" ? "—" : k === "status" ? ESTADOS_USUARIO[String(v)] ?? String(v) : String(v));

/** El antes y el después de una corrección de la consola (los demás cambios no lo guardan). */
function AntesDespues({ d }: { d?: { antes?: Record<string, unknown>; despues?: Record<string, unknown> } | null }) {
  const campos = Object.keys(d?.despues ?? {});
  if (!d || !campos.length) return <span className="text-muted">—</span>;
  return (
    <ul className="grid gap-0.5 text-[12.5px]">
      {campos.map((k) => (
        <li key={k} className="break-words"><span className="text-muted">{CAMPOS[k] ?? k}:</span> <s className="text-muted">{valor(k, d.antes?.[k])}</s> → <b className="font-semibold text-ink">{valor(k, d.despues?.[k])}</b></li>
      ))}
    </ul>
  );
}

/** «Lo que hizo el soporte (bitácora del cliente)»: cada entrada, consulta, cambio y exportación en esta empresa. */
function BitacoraSoporte({ tenant }: { tenant: string }) {
  const [f, setF] = useState({ kind: "", search: "" });
  const pag = usePagina(JSON.stringify(f), 15);
  const [datos, setDatos] = useState<{ data: AccionSoporte[]; current_page: number; last_page: number; per_page: number; total: number } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const q = new URLSearchParams({ tenant, ...(f.kind ? { kind: f.kind } : {}), ...(f.search ? { search: f.search } : {}) });
    const t = setTimeout(() => apiConsola<typeof datos>(`/accesos/bitacora?${q}&${pag.qs}`).then((r) => { setDatos(r); setError(""); }).catch((e) => setError(mensajeDe(e))), f.search ? 300 : 0);
    return () => clearTimeout(t);
  }, [tenant, f, pag.qs]);
  return (
    <section className="grid gap-2">
      <h2 className="font-display text-[15px] font-bold text-ink">Lo que hizo el soporte (bitácora del cliente)</h2>
      <DataTable rowKey={(e) => e.id} rows={datos?.data ?? []} loading={!datos && !error} error={error} pagination={pag.props(datos)}
        empty={f.kind || f.search ? "Nada con estos filtros." : "El soporte no hizo nada en esta empresa todavía."}
        search={{ value: f.search, onChange: (v) => setF({ ...f, search: v }), placeholder: "Buscar soporte o lo que consultó…" }}
        toolbar={<FiltroSelect etiqueta="Acción" todos="todas" ancho={190} value={f.kind} onChange={(v) => setF({ ...f, kind: v })}
          options={Object.entries(ACCIONES_SOPORTE).map(([value, label]) => ({ value, label }))} />}
        columns={[
          { key: "at", header: "Fecha y hora", render: (e) => fechaHora(e.at) },
          { key: "actor_name", header: "Soporte", cardTitle: true, render: (e) => e.actor_name },
          { key: "kind", header: "Acción", render: (e) => <Badge tone={e.kind === "DENIED" ? "bad" : e.kind === "WRITE" || e.kind === "EXPORT" ? "warn" : "neutral"}>{ACCIONES_SOPORTE[e.kind] ?? e.kind}</Badge> },
          { key: "que", header: "Qué", render: (e) => <span className="font-mono text-[12px] break-all">{e.path ? `${e.method} ${e.path}` : e.detail ?? "—"}</span> },
          { key: "ip", header: "IP", hideOnMobile: true, render: (e) => <span className="font-mono text-[12px]">{e.ip ?? "—"}</span> },
          { key: "ticket", header: "Acceso", hideOnMobile: true, render: (e) => e.ticket_number ?? "—" },
        ]} />
    </section>
  );
}

function FichaEmpresa() {
  const id = useSearchParams().get("id");
  const yo = useUsuarioConsola();
  const [f, setF] = useState<Ficha | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();
  const [tab, setTab] = useState<Pestana>("suscripcion");
  const [pedir, setPedir] = useState(false);
  const [editar, setEditar] = useState(false);
  const cargar = () => { if (id) apiConsola<Ficha>(`/empresas/${id}`).then(setF).catch((e) => setError(mensajeDe(e))); };

  useEffect(cargar, [id]);

  const volver = <Link href="/consola/empresas" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"><ArrowLeft size={14} />Empresas</Link>;
  if (!id || error) return <div className="grid gap-4">{volver}<Alert tone="bad">{error || "Falta la empresa."}</Alert></div>;
  if (!f) return <div className="grid place-items-center py-20 text-muted"><Loader2 className="animate-spin" /></div>;
  const s = f.suscripcion;

  return (
    <div className="grid gap-5">
      {volver}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-[22px] font-bold text-ink">{f.short}</h2>
        {s ? <StatusBadge status={s.status} labels={ESTADOS_SUSCRIPCION} /> : <Badge>Sin suscripción · piloto</Badge>}
        {f.tenant_status === "SUSPENDED" && <Badge tone="bad" dot>Acceso suspendido</Badge>}
      </div>
      <PageHeader description={`${f.name}${f.ruc ? ` · RUC ${f.ruc}` : ""}. La consola ve su suscripción, su uso y los módulos encendidos; sus datos de negocio, solo con un acceso de soporte (el de solo lectura queda vigente al pedirlo y la empresa recibe el aviso; el resto lo aprueba ella).`}
        actions={<div className="flex flex-wrap gap-2">
          {s && s.status !== "CANCELLED" && yo.puede["tenant.status"] && <Button icon={Power} onClick={() => router.push(`/consola/empresas/estado?empresa=${id}`)}>Suspender o reactivar</Button>}
          {(yo.puede["access.request_ro"] || yo.puede["access.request_rw"]) && <Button variant="primary" icon={KeyRound} onClick={() => setPedir(true)}>Entrar como supervisor</Button>}
        </div>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Cifra titulo="Plan" valor={f.plan_name ?? "Piloto"} icono={Layers} detalle={s ? (s.discount_pct > 0 ? `Mensual · −${s.discount_pct} %` : "Mensual") : "Sin suscripción"} />
        <Cifra titulo="Estado" valor={s ? s.status_name : "Sin suscripción"} icono={CalendarClock}
          tono={s ? (["PAST_DUE"].includes(s.status) ? "warn" : ["READ_ONLY", "SUSPENDED"].includes(s.status) ? "bad" : s.status === "ACTIVE" ? "ok" : undefined) : undefined}
          detalle={f.days_in_status !== null ? (f.days_in_status === 0 ? "Desde hoy" : `${f.days_in_status} ${f.days_in_status === 1 ? "día" : "días"} en el estado`) : undefined} />
        <Cifra titulo="MRR" valor={soles(f.mrr)} detalle="Sin IGV, con descuento" icono={TrendingUp} destacada />
        <button type="button" onClick={() => setTab("salud")} className="grid cursor-pointer rounded-xl text-left [&>div]:h-full" title="Ver su salud">
          <Cifra titulo="Salud" valor={f.salud ? `${f.salud.score} / 100` : "—"} detalle={f.salud?.level_name} tono={f.salud ? TONO_SALUD[f.salud.level] : undefined} icono={HeartPulse} />
        </button>
        <button type="button" onClick={() => setTab("tickets")} className="cursor-pointer rounded-xl text-left [&>div]:h-full" title="Ver sus tickets">
          <Cifra titulo="Tickets abiertos" valor={String(f.tickets_abiertos)} tono={f.tickets_abiertos ? "warn" : undefined} icono={Headset} />
        </button>
        <button type="button" onClick={() => setTab("accesos")} className="cursor-pointer rounded-xl text-left [&>div]:h-full" title="Ver sus accesos de soporte">
          <Cifra titulo="Accesos de soporte vigentes" valor={String(f.accesos_vigentes)} icono={KeyRound} />
        </button>
      </div>

      {s && ["READ_ONLY", "SUSPENDED"].includes(s.status) && (
        <Alert tone="warn" title="Lo que ve el cliente">
          <span className="grid gap-1 text-center">
            <strong>{s.status === "READ_ONLY" ? "Tu cuenta está en modo solo lectura" : "Tu cuenta está suspendida"}</strong>
            <span>{f.name}: {s.historial.find((e) => e.event === "STATUS_CHANGED" && e.to_status === s.status)?.reason ?? "(sin motivo)"}</span>
            <span className="text-[12.5px] text-muted">soporte@gestioncarnica.com · +51 1 640 2200</span>
          </span>
        </Alert>
      )}

      <Tabs value={tab} onChange={setTab} tabs={[
        { key: "suscripcion", label: "Suscripción" }, { key: "uso", label: "Uso" }, { key: "salud", label: "Salud" }, { key: "comprobantes", label: "Comprobantes del SaaS" },
        { key: "tickets", label: "Tickets", count: f.tickets_abiertos || undefined }, { key: "incidentes", label: "Incidentes" }, { key: "accesos", label: "Accesos de soporte" },
        { key: "acciones", label: "Acciones de la consola" },
      ]} />

      {tab === "salud" && f.salud && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Tarjeta titulo={`Puntaje ${f.salud.score} · ${f.salud.level_name}`} extra={yo.puede["health.recompute"] ? <Button size="sm" icon={RefreshCw} onClick={async () => {
            try { await apiConsola("/empresas/salud", { method: "POST" }); toast.ok("Lectura de salud guardada"); cargar(); } catch (e) { toast.error(mensajeDe(e)); }
          }}>Guardar lectura de salud</Button> : undefined}>
            <div className="grid gap-4">
              {f.salud.parts.map((p) => (
                <div key={p.label} className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13.5px]"><b className="text-ink">{p.label} <span className="font-normal text-muted">(peso {p.weight})</span></b><span className="tabular-nums text-ink">{p.score}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className={`h-full rounded-full ${colorParte(p.score)}`} style={{ width: `${p.score}%` }} /></div>
                  <p className="text-[12.5px] text-muted">{p.detail}</p>
                </div>
              ))}
              <p className="text-[12px] text-muted">El OSE y WhatsApp se sumarán cuando existan esas integraciones; mientras tanto, su peso se reparte entre estas partes.</p>
            </div>
          </Tarjeta>
          <Tarjeta titulo="Evolución" extra={<span className="text-[12px] text-muted">Últimos 90 días</span>}>
            {f.salud_evolucion.length < 2 ? (
              <p className="text-[13.5px] text-muted">{f.salud_evolucion.length ? "Hay una sola lectura: la evolución se ve desde la segunda." : "Aún sin lecturas guardadas. La tarea diaria guarda una cada mañana."}</p>
            ) : (
              <div className="relative h-44">
                <div className="absolute inset-x-0 border-t border-dashed border-warn/70" style={{ bottom: `${f.salud_cortes[0]}%` }} title={`En riesgo bajo ${f.salud_cortes[0]}`} />
                <div className="flex h-full items-end gap-[3px]">
                  {f.salud_evolucion.map((x) => (
                    <div key={x.day} className="group relative flex h-full flex-1 items-end" title={`${fecha(x.day)}: ${x.score}`}>
                      <div className={`w-full rounded-t-[3px] ${BARRA[x.level]}`} style={{ height: `${Math.max(2, x.score)}%` }} />
                    </div>
                  ))}
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-muted"><span>{fecha(f.salud_evolucion[0].day)}</span><span>{fecha(f.salud_evolucion[f.salud_evolucion.length - 1].day)}</span></div>
              </div>
            )}
          </Tarjeta>
        </div>
      )}
      {tab === "comprobantes" && (
        <Lista<ComprobanteFila> ruta={`/facturacion?tenant=${f.id}&per_page=100`}>{(filas, err) => (
          <DataTable rows={filas ?? []} loading={!filas && !err} error={err} empty="Todavía no tiene comprobantes del SaaS." columns={[
            { key: "number", header: "Comprobante", cardTitle: true, render: (c) => <div><p className="font-mono text-[12.5px] font-semibold text-ink">{c.number ?? "Borrador"}</p><p className="text-[12px] text-muted">{c.doc_type_name}</p></div> },
            { key: "period_start", header: "Período", render: (c) => (c.period_start && c.period_end ? `${fecha(c.period_start)} – ${fecha(c.period_end)}` : "—") },
            { key: "total", header: "Total", align: "right", render: (c) => soles(c.total) },
            { key: "due_date", header: "Vence", render: (c) => (c.due_date ? fecha(c.due_date) : "—") },
            { key: "status", header: "Estado", render: (c) => (
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={c.status === "DRAFT" ? "neutral" : c.vencido ? "bad" : c.saldo > 0 ? "warn" : "ok"} dot>{c.status === "DRAFT" ? "Borrador" : c.vencido ? "Vencido" : c.payment_status_name}</Badge>
                {c.vencido && <span className="text-[12px] text-bad">{diasDeMora(c.due_date)} días de mora</span>}
              </div>
            ) },
            { key: "sunat_status_name", header: "SUNAT", hideOnMobile: true, render: (c) => (c.status === "ISSUED" ? c.sunat_status_name : "—") },
          ]} />
        )}</Lista>
      )}
      {tab === "tickets" && (
        <Lista<TicketFila> ruta={`/tickets?tenant=${f.id}&per_page=100`}>{(filas, err) => (
          <DataTable rows={filas ?? []} loading={!filas && !err} error={err} empty="No tiene tickets." onRowClick={(t) => router.push(`/consola/tickets?ticket=${t.id}`)} columns={[
            { key: "subject", header: "Ticket", cardTitle: true, render: (t) => <div><p className="font-semibold text-ink">{t.subject}</p><p className="text-[12px] text-muted">{t.number} · {t.category_name}</p></div> },
            { key: "priority", header: "Prioridad", render: (t) => <PrioridadTicket t={t} /> },
            { key: "status", header: "Estado", render: (t) => <EstadoTicket t={t} /> },
            { key: "assigned_name", header: "Atiende", hideOnMobile: true, render: (t) => t.assigned_name ?? <span className="text-muted">Sin asignar</span> },
            { key: "opened_at", header: "Abierto", hideOnMobile: true, render: (t) => fechaHora(t.opened_at) },
          ]} />
        )}</Lista>
      )}
      {tab === "incidentes" && (
        <Lista<IncidenteFila> ruta={`/incidentes?tenant=${f.id}&per_page=100`}>{(filas, err) => (
          <DataTable rows={filas ?? []} loading={!filas && !err} error={err} empty="No la afectó ningún incidente." onRowClick={(i) => router.push(`/consola/incidentes?incidente=${i.id}`)} columns={[
            { key: "title", header: "Incidente", cardTitle: true, render: (i) => <div><p className="font-semibold text-ink">{i.title}</p><p className="text-[12px] text-muted">{i.number}</p></div> },
            { key: "severity_name", header: "Severidad" },
            { key: "started_at", header: "Inicio", render: (i) => fechaHora(i.started_at) },
            { key: "status_name", header: "Estado" },
          ]} />
        )}</Lista>
      )}
      {tab === "accesos" && (
        <div className="grid gap-5">
        <Lista<Acceso> ruta={`/accesos?tenant=${f.id}&per_page=100`}>{(filas, err) => (
          <DataTable rows={filas ?? []} loading={!filas && !err} error={err} empty="La consola no ha pedido accesos a esta empresa." onRowClick={(a) => router.push(`/consola/accesos?acceso=${a.id}`)} columns={[
            { key: "reason", header: "Motivo", cardTitle: true, render: (a) => <div><p className="text-ink">{a.reason}</p><p className="text-[12px] text-muted">{a.platform_user_name}{a.ticket_number ? ` · ${a.ticket_number}` : ""}</p></div> },
            { key: "level_name", header: "Nivel" },
            { key: "modules", header: "Módulos", hideOnMobile: true, render: (a) => <ModulosDelAcceso mods={a.modules} /> },
            { key: "can_export", header: "Exportar", hideOnMobile: true, render: (a) => (a.can_export ? "Sí" : "No") },
            { key: "status", header: "Estado", render: (a) => <StatusBadge status={a.status} labels={ESTADOS_ACCESO} /> },
            { key: "expires_at", header: "Vence", hideOnMobile: true, render: (a) => (a.expires_at ? fechaHora(a.expires_at) : "—") },
            { key: "created_at", header: "Pedido", hideOnMobile: true, render: (a) => fechaHora(a.created_at) },
          ]} />
        )}</Lista>
        <BitacoraSoporte tenant={f.id} />
        </div>
      )}
      {tab === "acciones" && <AccionesConsola filas={f.acciones_consola} />}
      {editar && <EditarEmpresa e={f} onClose={() => setEditar(false)} onGuardado={() => { setEditar(false); cargar(); }} />}
      {pedir && <PedirAcceso empresa={f.id} onClose={() => setPedir(false)} onPedido={() => { setPedir(false); cargar(); setTab("accesos"); }} />}

      {tab === "suscripcion" && <>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="grid content-start gap-5">
        <Tarjeta titulo="Datos de la empresa" extra={yo.puede["tenant.edit"] ? <Button size="sm" icon={Pencil} onClick={() => setEditar(true)} title="Corregir la razón social, el RUC, la dirección y los datos de contacto">Editar datos</Button> : undefined}>
          <DetailList items={[
            { label: "Razón social", value: f.name },
            { label: "Nombre comercial", value: f.short },
            { label: "RUC", value: f.ruc },
            { label: "Rubro", value: f.business_type_name },
            { label: "Dirección", value: f.address },
            { label: "Teléfono", value: f.phone },
            { label: "Correo", value: f.email ? <span className="break-all">{f.email}</span> : null },
            { label: "Sitio web", value: f.website ? <a href={f.website} target="_blank" rel="noopener noreferrer" className="break-all text-primary hover:underline">{f.website.replace(/^https?:\/\//, "")}</a> : null },
            { label: "Dominio", value: f.dominios.length ? f.dominios.map((d) => d.status === "PUBLISHING" ? `${d.hostname} (en preparación)` : d.hostname).join(", ") : "Sin dominio propio" },
            { label: "Alta", value: `${fecha(f.created_at)}${f.creada_por ? ` · por ${f.creada_por}` : ""}` },
            { label: "Último ingreso de sus usuarios", value: f.last_login ? fechaHora(f.last_login) : "Nadie ingresó todavía" },
          ]} />
        </Tarjeta>
        </div>

        <div id="suscripcion" className="scroll-mt-20"><Tarjeta titulo="Suscripción">
          {s ? (
            <div className="grid gap-4">
            <DetailList items={[
              { label: "Plan", value: f.plan_name },
              { label: "Estado", value: `${s.status_name} desde el ${fecha(s.status_changed_at)}` },
              { label: "Fin de la prueba", value: s.trial_ends_at ? `${fecha(s.trial_ends_at)} (${s.trial_days_granted} días)` : "—" },
              { label: "MRR", value: f.mrr ? soles(f.mrr) : "No suma mientras está en prueba" },
              { label: "Desde", value: fecha(s.started_at) },
              { label: "Descuento pactado", value: s.discount_pct > 0 ? `${s.discount_pct} % · ${s.discount_reason ?? ""}` : "Sin descuento" },
            ]} />
            <AccionesSuscripcion s={s} efectos={s.efectos} puedeEstado={yo.puede["tenant.status"]} puedePlanes={yo.puede["plans.manage"]} onCambio={cargar} />
            </div>
          ) : (
            <p className="text-[13.5px] text-muted">Opera sin suscripción (piloto o empresa interna): no tiene límites, cobros ni bloqueos.</p>
          )}
        </Tarjeta></div>
      </div>

      <Tarjeta titulo="Administradores de la empresa" extra={<span className="text-[12.5px] text-muted">{f.administradores.length} · Gerente o Administrador del sistema</span>}>
        <AdministradoresDeLaEmpresa empresa={f.id} filas={f.administradores} puede={Boolean(yo.puede["tenant.edit"])} puedeReenviar={Boolean(yo.puede["tenant.resend_access"])} onCambio={cargar} />
      </Tarjeta>
      </>}

      {tab === "uso" && <>
      <Tarjeta titulo="Uso por límite del plan">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(f.limites?.length ? f.limites : f.uso).map((u) => (
            <div key={u.clave} className="grid gap-1.5">
              <p className="text-[12.5px] text-muted">{u.nombre}{"tipo" in u && u.tipo === "SOFT" ? " · solo avisa" : ""}</p>
              <BarraUso uso={u} />
            </div>
          ))}
        </div>
        {f.volumen && (
          <p className="mt-4 text-[12.5px] text-muted">
            Volumen del mes: {f.volumen.pedidos_mes.toLocaleString("es-PE")} pedidos procesados · {f.volumen.mensajes_mes.toLocaleString("es-PE")} mensajes enviados · medido en vivo
          </p>
        )}
      </Tarjeta>

      <Tarjeta titulo="Módulos encendidos" extra={<span className="text-[12.5px] text-muted">{f.modulos_encendidos.length}</span>}>
        <div className="flex flex-wrap gap-1.5">
          {f.modulos_encendidos.map((m) => (
            <span key={m.module_code} title={m.sus_source === "CORE" ? "Núcleo de la plataforma" : m.sus_source === "PLAN" ? "Incluido en el plan" : undefined}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-2 px-2 py-1 text-[12.5px] text-ink">
              {m.name.split(":")[0]}
            </span>
          ))}
        </div>
      </Tarjeta>
      </>}

      {tab === "suscripcion" && <>
      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Historial de la suscripción">
          {s?.historial.length ? (
            <ol className="grid gap-3">
              {s.historial.map((e, i) => (
                <li key={i} className="border-l-2 border-line pl-3">
                  <p className="text-[13.5px] font-semibold text-ink">{EVENTOS[e.event] ?? e.event}{e.to_status ? ` · ${ESTADOS_SUSCRIPCION[e.to_status]?.[0] ?? e.to_status}` : ""}</p>
                  <p className="text-[13px] text-muted">{e.reason}</p>
                  <p className="text-[12px] text-muted">{fechaHora(e.occurred_at)} · {e.actor_name}</p>
                </li>
              ))}
            </ol>
          ) : <p className="text-[13.5px] text-muted">Sin movimientos.</p>}
        </Tarjeta>

      </div>
      </>}
    </div>
  );
}

export default function Page() {
  return <Suspense><FichaEmpresa /></Suspense>;
}
