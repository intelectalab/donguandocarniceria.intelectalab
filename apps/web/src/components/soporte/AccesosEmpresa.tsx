"use client";

import { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, Clock, ScrollText, ShieldCheck, XCircle } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, StatusBadge, confirmAction, toast, type Column, type Tone } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { usePagina, type Pagina } from "@/lib/paginas";
import { fechaHora } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { MODULOS } from "@/lib/modulos";

const nombreModulo = (c: string) => MODULOS.find((m) => m.code === c)?.name ?? c;

/** Los módulos de un acceso con su nombre: «Todos los módulos» si no se eligieron y, si son muchos, los primeros y «y N más». */
export function modulosDelAcceso(mods: string[], max = 5): string {
  if (!mods.length) return "Todos los módulos";
  const nombres = mods.map(nombreModulo);
  return nombres.length > max ? `${nombres.slice(0, max).join(", ")} y ${nombres.length - max} más` : nombres.join(", ");
}
/** Celda de módulos: el resumen y, al pasar el mouse, la lista completa. */
export function ModulosDelAcceso({ mods }: { mods: string[] }) {
  return <span title={mods.length > 5 ? mods.map(nombreModulo).join(", ") : undefined}>{modulosDelAcceso(mods)}</span>;
}
/** De qué módulo fue una consulta del soporte (la ruta técnica queda en el globo de ayuda). */
const moduloDeRuta = (ruta: string) => {
  const c = ruta.split("/")[3]?.toUpperCase() ?? "";
  return MODULOS.some((m) => m.code === c) ? nombreModulo(c) : "Sistema";
};

export type Acceso = {
  id: string; tenant_id: string; tenant_short: string | null; ticket_id: string | null; ticket_number: string | null; ticket_subject: string | null;
  platform_user_id: string; platform_user_name: string; reason: string; level: "RO" | "RW"; level_name: string; modules: string[]; can_export: boolean;
  suggested_hours: number; hours: number | null; status: string; status_name: string; decided_by_name: string | null; decided_at: string | null;
  decision_reason: string | null; expires_at: string | null; first_used_at: string | null; ended_at: string | null; ended_by_name: string | null;
  end_reason: string | null; created_at: string;
};
export type Evento = { kind: string; actor_name: string; method: string | null; path: string | null; status_code: number | null; detail: string | null; at: string };
export type AccesoDetalle = Acceso & { eventos: Evento[] | null; resumen: Record<string, number> };

export const ESTADOS_ACCESO: Record<string, [string, Tone]> = {
  PENDING: ["Por aprobar", "warn"], ACTIVE: ["Vigente", "ok"], REJECTED: ["Rechazado", "neutral"], REVOKED: ["Revocado", "bad"],
  EXPIRED: ["Vencido", "neutral"], FINISHED: ["Terminado por soporte", "neutral"], CANCELLED: ["Cancelado", "neutral"],
};
const EVENTOS: Record<string, string> = {
  REQUESTED: "Pidió el acceso", CANCELLED: "Canceló el pedido", APPROVED: "Aprobó", REJECTED: "Rechazó", REVOKED: "Revocó", EXPIRED: "Venció",
  FINISHED: "Terminó el acceso", SESSION_STARTED: "Entró a la empresa", SESSION_ENDED: "Salió", READ: "Consultó", WRITE: "Modificó", EXPORT: "Exportó", DENIED: "Intento rechazado",
};

export const quedan = (hasta: string | null) => {
  if (!hasta) return "";
  const min = Math.max(0, Math.floor((new Date(hasta).getTime() - Date.now()) / 60000));
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
};

/** Qué pide el acceso: nivel, exportación y módulos. */
export function Alcance({ a }: { a: Acceso }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge tone={a.level === "RW" ? "warn" : "info"}>{a.level_name}</Badge>
      {a.can_export && <Badge tone="warn">Puede exportar</Badge>}
      <span className="text-[12.5px] text-muted"><ModulosDelAcceso mods={a.modules} /></span>
    </span>
  );
}

/** Bitácora del acceso: cada consulta, cambio, exportación e intento rechazado del soporte (solo lectura). */
export function BitacoraAcceso({ eventos }: { eventos: Evento[] }) {
  if (!eventos.length) return <p className="text-[13px] text-muted">Todavía no hay movimientos.</p>;
  return (
    <ol className="grid max-h-[420px] gap-1.5 overflow-y-auto pr-1">
      {eventos.map((e, i) => (
        <li key={i} className="grid gap-0.5 rounded-lg border border-line px-3 py-2 text-[12.5px]">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={e.kind === "DENIED" ? "bad" : e.kind === "WRITE" || e.kind === "EXPORT" ? "warn" : "neutral"}>{EVENTOS[e.kind] ?? e.kind}</Badge>
            <span className="text-muted">{e.actor_name} · {fechaHora(e.at)}</span>
          </div>
          {e.path && <span title={`${e.method} ${e.path}`} className="text-ink">{moduloDeRuta(e.path)}{e.status_code && e.status_code >= 400 ? " · no se completó" : ""}</span>}
          {e.detail && <span className="text-muted">{e.detail}</span>}
        </li>
      ))}
    </ol>
  );
}

type ListaAccesos = Pagina<Acceso> & {
  horas_por_defecto: number; max_horas: number;
  cifras: { por_aprobar: number; vigentes: number; proximo_vence: string | null; horas_mes: number; acciones: number };
};
type AccionSoporte = { id: string; kind: string; actor_name: string; method: string | null; path: string | null; status_code: number | null; detail: string | null;
  ip: string | null; at: string; access_id: string; ticket_number: string | null };
const ACCIONES: Record<string, string> = {
  SESSION_STARTED: "Entró a la empresa", READ: "Consultó", WRITE: "Modificó", EXPORT: "Exportó", DENIED: "Intento rechazado", SESSION_ENDED: "Salió",
};

/** Una lista de accesos de un grupo (por aprobar, vigentes o historial), paginada y con buscador en el servidor. */
function useAccesos(grupo: "PENDING" | "ACTIVE" | "HISTORIAL", busqueda: string, version: number) {
  const pag = usePagina(`${grupo}|${busqueda}`, grupo === "PENDING" ? 50 : 10);
  const [datos, setDatos] = useState<ListaAccesos | null>(null);
  const [error, setError] = useState("");
  const cargar = useCallback(() => {
    const q = new URLSearchParams({ grupo, ...(busqueda ? { search: busqueda } : {}) });
    api<ListaAccesos>(`/v1/soporte/accesos?${q}&${pag.qs}`).then((r) => { setDatos(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
    // version: vuelve a cargar después de aprobar, rechazar o revocar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grupo, busqueda, pag.qs, version]);
  useEffect(() => {
    const t = setTimeout(cargar, busqueda ? 300 : 0);
    return () => clearTimeout(t);
  }, [cargar, busqueda]);
  return { datos, error, cargar, pag };
}

/**
 * OPS-14 Accesos de soporte, como el prototipo: cifras, solicitudes por aprobar, accesos vigentes (con revocar), lo que
 * hizo el soporte y el historial de accesos.
 */
export function AccesosEmpresa({ abierto, onAbrir, onCambio }: { abierto: string | null; onAbrir: (id: string | null) => void; onCambio?: () => void }) {
  const sesion = useSesion();
  const [version, setVersion] = useState(0);
  const [buscarHistorial, setBuscarHistorial] = useState("");
  const pendientes = useAccesos("PENDING", "", version);
  const vigentes = useAccesos("ACTIVE", "", version);
  const historial = useAccesos("HISTORIAL", buscarHistorial, version);
  const [aprobando, setAprobando] = useState<Acceso | null>(null);
  const cambio = () => { setVersion((v) => v + 1); onCambio?.(); };

  const aprueba = sesion.can("ops.support_access.approve");
  const revoca = sesion.can("ops.support_access.revoke");
  const verBitacora = sesion.can("ops.support_access.view_log");
  const c = pendientes.datos?.cifras;
  const datos = pendientes.datos;

  async function rechazar(a: Acceso) {
    const r = await confirmAction({ title: `¿Rechazar el acceso que pide ${a.platform_user_name}?`, confirmLabel: "Rechazar", danger: true, reason: { min: 5 } });
    if (!r) return;
    try {
      await api(`/v1/soporte/accesos/${a.id}/rechazar`, { method: "POST", body: { reason: r.reason } });
      toast.ok("Solicitud rechazada");
      cambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  async function revocar(a: Acceso) {
    const r = await confirmAction({ title: `¿Revocar el acceso de ${a.platform_user_name}?`, confirmLabel: "Revocar ahora", danger: true,
      message: "El soporte sale de inmediato de tu empresa y su usuario técnico queda inactivo.", reason: { min: 5 } });
    if (!r) return;
    try {
      await api(`/v1/soporte/accesos/${a.id}/revocar`, { method: "POST", body: { reason: r.reason } });
      toast.ok("Acceso revocado: el usuario técnico quedó inactivo");
      cambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  const columnas = (conRevocar: boolean): Column<Acceso>[] => [
    { key: "platform_user_name", header: "Soporte", cardTitle: true, render: (a) => <span className="font-semibold text-ink">{a.platform_user_name}</span> },
    { key: "reason", header: "Motivo", render: (a) => (
      <div className="max-w-[300px]"><p className="line-clamp-2 text-ink">{a.reason}</p>{a.ticket_number && <p className="text-[12px] text-muted">{a.ticket_number}</p>}</div>
    ) },
    { key: "level", header: "Nivel", render: (a) => <Badge tone={a.level === "RW" ? "warn" : "info"}>{a.level_name}</Badge> },
    { key: "modules", header: "Módulos", hideOnMobile: true, render: (a) => <ModulosDelAcceso mods={a.modules} /> },
    { key: "can_export", header: "Exportar", hideOnMobile: true, render: (a) => (a.can_export ? "Sí" : "No") },
    { key: "status", header: "Estado", render: (a) => (
      <div className="grid gap-0.5">
        <StatusBadge status={a.status} labels={ESTADOS_ACCESO} />
        {a.status === "ACTIVE" && <span className="text-[12px] text-muted">Quedan {quedan(a.expires_at)}</span>}
      </div>
    ) },
    { key: "expires_at", header: "Vence", hideOnMobile: true, render: (a) => (a.expires_at ? fechaHora(a.expires_at) : `${a.suggested_hours} h sugeridas`) },
    ...(conRevocar ? [{ key: "acciones", header: "", align: "right" as const, render: (a: Acceso) => revoca ? (
      <div className="flex justify-end" onClick={(e) => e.stopPropagation()}><Button size="sm" variant="danger" icon={Ban} onClick={() => revocar(a)}>Revocar</Button></div>
    ) : null }] : []),
  ];

  return (
    <div className="grid gap-5">
      <PageHeader description="Solicitudes de GestionCarnica para entrar a tu empresa: apruébalas o recházalas, mira el tiempo restante de las vigentes, revócalas cuando quieras y revisa todo lo que hizo el soporte." />
      {c && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Cifra titulo="Por aprobar" valor={String(c.por_aprobar)} tono={c.por_aprobar ? "warn" : "ok"} icono={ShieldCheck} destacada />
          <Cifra titulo="Vigentes" valor={String(c.vigentes)} detalle={c.vigentes && c.proximo_vence ? `Quedan ${quedan(c.proximo_vence)}` : "Ninguno"} icono={Clock} />
          <Cifra titulo="Horas de soporte del mes" valor={`${c.horas_mes.toLocaleString("es-PE")} h`} detalle="Desde que el soporte entra hasta que termina" />
          <Cifra titulo="Acciones del soporte" valor={String(c.acciones)} detalle="Bitácora que no se puede borrar" icono={ScrollText} />
        </div>
      )}
      <Alert tone="info">El equipo de GestionCarnica no entra a los datos de tu empresa sin tu aprobación. Cada acceso es temporal, personal y queda registrado.</Alert>
      {!aprueba && <Alert tone="info">Tu rol puede ver los accesos, pero solo la administración del sistema o la gerencia los aprueban.</Alert>}

      <section className="grid gap-3">
        <h2 className="text-[15px] font-semibold text-ink">Solicitudes por aprobar</h2>
        {pendientes.error ? <Alert tone="bad">{pendientes.error}</Alert> : !datos ? <p className="text-[13px] text-muted">Cargando…</p> : datos.data.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-[13px] text-muted">No hay solicitudes pendientes.</p>
        ) : datos.data.map((a) => (
          <div key={a.id} className="grid gap-2 rounded-xl border border-line bg-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={() => onAbrir(a.id)} className="cursor-pointer text-left font-semibold text-ink hover:underline">{a.platform_user_name} (GestionCarnica)</button>
              <span className="inline-flex flex-wrap gap-1.5"><Badge tone={a.level === "RW" ? "warn" : "info"}>{a.level_name}</Badge>
                {a.can_export ? <Badge tone="warn">Pide exportar</Badge> : <Badge>Sin exportar</Badge>}</span>
            </div>
            <p className="text-[13.5px] text-ink">{a.reason}</p>
            <p className="text-[12.5px] text-muted">
              Ticket {a.ticket_number ?? "—"} · módulos: {modulosDelAcceso(a.modules).toLowerCase()} · sugiere {a.suggested_hours} h · pedido {fechaHora(a.created_at)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="primary" icon={CheckCircle2} disabled={!aprueba} onClick={() => setAprobando(a)}>Aprobar</Button>
              <Button size="sm" icon={XCircle} disabled={!aprueba} onClick={() => rechazar(a)}>Rechazar</Button>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-3">
        <h2 className="text-[15px] font-semibold text-ink">Accesos vigentes</h2>
        <DataTable columns={columnas(true)} rows={vigentes.datos?.data ?? []} loading={!vigentes.datos && !vigentes.error} error={vigentes.error} onRetry={vigentes.cargar}
          onRowClick={(a) => onAbrir(a.id)} pagination={vigentes.pag.props(vigentes.datos)} empty="Ningún acceso vigente: GestionCarnica no puede entrar a tu empresa." />
      </section>

      {verBitacora && <LoQueHizoElSoporte version={version} onAbrir={onAbrir} />}

      <section className="grid gap-3">
        <h2 className="text-[15px] font-semibold text-ink">Historial de accesos</h2>
        <DataTable search={{ value: buscarHistorial, onChange: setBuscarHistorial, placeholder: "Buscar soporte, motivo o ticket…" }}
          columns={columnas(false)} rows={historial.datos?.data ?? []} loading={!historial.datos && !historial.error} error={historial.error} onRetry={historial.cargar}
          onRowClick={(a) => onAbrir(a.id)} pagination={historial.pag.props(historial.datos)} empty={buscarHistorial ? "No hay accesos con esta búsqueda." : "Todavía no hay accesos terminados."} />
      </section>

      {aprobando && datos && <Aprobar a={aprobando} porDefecto={datos.horas_por_defecto} max={datos.max_horas} onClose={() => setAprobando(null)}
        onListo={() => { setAprobando(null); cambio(); }} />}
      {abierto && <DetalleAcceso key={abierto} id={abierto} onClose={() => onAbrir(null)} />}
    </div>
  );
}

/** «Lo que hizo el soporte»: cada entrada, consulta, cambio, exportación e intento rechazado, de todos los accesos. */
function LoQueHizoElSoporte({ version, onAbrir }: { version: number; onAbrir: (id: string) => void }) {
  const [f, setF] = useState({ kind: "", search: "" });
  const pag = usePagina(JSON.stringify(f), 15);
  const [datos, setDatos] = useState<Pagina<AccionSoporte> | null>(null);
  const [error, setError] = useState("");
  const cargar = useCallback(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]);
    api<Pagina<AccionSoporte>>(`/v1/soporte/accesos/bitacora?${q}&${pag.qs}`).then((r) => { setDatos(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, pag.qs, version]);
  useEffect(() => {
    const t = setTimeout(cargar, f.search ? 300 : 0);
    return () => clearTimeout(t);
  }, [cargar, f.search]);

  const columnas: Column<AccionSoporte>[] = [
    { key: "at", sortable: true, header: "Fecha y hora", render: (e) => fechaHora(e.at) },
    { key: "actor_name", sortable: true, header: "Soporte", cardTitle: true, render: (e) => e.actor_name },
    { key: "kind", sortable: true, header: "Acción", render: (e) => (
      <Badge tone={e.kind === "DENIED" ? "bad" : e.kind === "WRITE" || e.kind === "EXPORT" ? "warn" : e.kind === "READ" ? "info" : "neutral"}>{ACCIONES[e.kind] ?? e.kind}</Badge>
    ) },
    { key: "que", header: "Qué", render: (e) => (
      <span title={e.path ? `${e.method} ${e.path}` : undefined}>{e.path ? moduloDeRuta(e.path) : e.detail ?? "—"}{e.status_code && e.status_code >= 400 ? " · no se completó" : ""}</span>
    ) },
    { key: "ip", header: "IP", hideOnMobile: true, render: (e) => <span className="font-mono text-[12px]">{e.ip ?? "—"}</span> },
    { key: "acceso", header: "Acceso", hideOnMobile: true, render: (e) => (
      <button type="button" onClick={(ev) => { ev.stopPropagation(); onAbrir(e.access_id); }} className="cursor-pointer text-primary hover:underline">{e.ticket_number ?? "Ver acceso"}</button>
    ) },
  ];

  return (
    <section className="grid gap-3">
      <h2 className="text-[15px] font-semibold text-ink">Lo que hizo el soporte</h2>
      <DataTable search={{ value: f.search, onChange: (v) => setF({ ...f, search: v }), placeholder: "Buscar soporte o lo que consultó…" }}
        toolbar={<FiltroSelect etiqueta="Acción" todos="todas" ancho={190} value={f.kind} onChange={(v) => setF({ ...f, kind: v })}
          options={Object.entries(ACCIONES).map(([value, label]) => ({ value, label }))} />}
        {...pag.orden} columns={columnas} rows={datos?.data ?? []} loading={!datos && !error} error={error} onRetry={cargar} pagination={pag.props(datos)}
        empty={f.kind || f.search ? "Nada con estos filtros." : "El soporte no hizo nada todavía."} />
    </section>
  );
}

function Aprobar({ a, porDefecto, max, onClose, onListo }: { a: Acceso; porDefecto: number; max: number; onClose: () => void; onListo: () => void }) {
  const [horas, setHoras] = useState(String(Math.min(a.suggested_hours, max)));
  const [guardando, setGuardando] = useState(false);

  async function aprobar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      await api(`/v1/soporte/accesos/${a.id}/aprobar`, { method: "POST", body: { hours: horas ? Number(horas) : null } });
      toast.ok("Acceso aprobado");
      onListo();
    } catch (err) {
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} placement="center" size="sm" title={`Aprobar el acceso de ${a.platform_user_name}`}
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-aprobar" icon={ShieldCheck} loading={guardando}>Aprobar</Button></>}>
      <form id="f-aprobar" onSubmit={aprobar} className="grid gap-4">
        <p className="text-[13.5px] text-ink">{a.reason}</p>
        <Alcance a={a} />
        <Field label="Por cuántas horas" hint={`Vacío: ${porDefecto} h. Máximo ${max} h. Se puede revocar antes.`}>
          <Input type="number" min={1} max={max} value={horas} onChange={(e) => setHoras(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function DetalleAcceso({ id, onClose }: { id: string; onClose: () => void }) {
  const [a, setA] = useState<AccesoDetalle | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<AccesoDetalle>(`/v1/soporte/accesos/${id}`).then(setA).catch((e) => setError(mensajeDe(e)));
  }, [id]);

  return (
    <Modal open onClose={onClose} size="lg" title={a ? `Acceso de ${a.platform_user_name}` : "Acceso de soporte"}
      description={a ? <span className="inline-flex flex-wrap items-center gap-2"><StatusBadge status={a.status} labels={ESTADOS_ACCESO} /><Alcance a={a} /></span> : undefined}>
      {error ? <Alert tone="bad">{error}</Alert> : !a ? <p className="text-muted">Cargando…</p> : <ContenidoAcceso a={a} />}
    </Modal>
  );
}

/** Ficha del acceso: datos, decisión, vigencia y la bitácora (si quien mira puede verla). */
export function ContenidoAcceso({ a }: { a: AccesoDetalle }) {
  const filas: [string, string | null][] = [
    ["Motivo", a.reason], ["Ticket", a.ticket_number ? `${a.ticket_number} · ${a.ticket_subject}` : null], ["Pedido", fechaHora(a.created_at)],
    ["Aprobado o rechazado por", a.decided_by_name ? `${a.decided_by_name} · ${fechaHora(a.decided_at)}${a.decision_reason ? ` · ${a.decision_reason}` : ""}` : null],
    ["Vigente hasta", a.expires_at ? `${fechaHora(a.expires_at)}${a.hours ? ` (${a.hours} h)` : ""}` : null],
    ["Primer uso", a.first_used_at ? fechaHora(a.first_used_at) : null],
    ["Terminó", a.ended_at ? `${fechaHora(a.ended_at)} · ${a.ended_by_name ?? ""}${a.end_reason ? ` · ${a.end_reason}` : ""}` : null],
  ];
  const r = a.resumen ?? {};
  return (
    <div className="grid gap-5">
      <dl className="grid gap-2 text-[13.5px] sm:grid-cols-[180px_1fr]">
        {filas.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="text-ink">{v}</dd></div>)}
      </dl>
      <div className="flex flex-wrap gap-2 text-[12.5px]">
        <Badge>{r.READ ?? 0} consultas</Badge><Badge tone="warn">{r.WRITE ?? 0} cambios</Badge><Badge tone="warn">{r.EXPORT ?? 0} exportaciones</Badge>
        <Badge tone="bad">{r.DENIED ?? 0} rechazados</Badge>
      </div>
      {a.eventos ? <BitacoraAcceso eventos={a.eventos} /> : <p className="text-[13px] text-muted">Tu rol no puede ver el detalle de lo que hizo el soporte.</p>}
    </div>
  );
}
