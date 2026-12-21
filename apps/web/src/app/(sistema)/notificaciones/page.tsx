"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, BellRing, CheckCheck, Inbox, RefreshCw, Settings2 } from "lucide-react";
import { Button, Cifra, DataTable, FiltroSelect, PageHeader, StatusBadge, Tabs, toast, type Column, type Tone } from "@/components/ui";
import { useEnAppCampo } from "@/components/layout/AppCampoShell";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, numero } from "@/lib/formato";
import { usePagina, type Pagina } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { sincronizar, useCola } from "@/modulos/del/cola";
import { nombreModulo } from "@/modulos/int/tipos";

type Aviso = {
  id: string; title: string; body: string; module: string | null; tone: string; type: string | null; type_name: string; severity: string; severity_name: string;
  read: boolean; at: string; mia: boolean; destino: string | null; link: string | null;
};
type Lista = Pagina<Aviso> & { cifras: { sin_leer: number; criticas: number; recibidas_30: number }; ve_todas: boolean; tipos: Record<string, string>; severidades: Record<string, string> };

const SEVERIDAD: Record<string, [string, Tone]> = { CRITICAL: ["Crítica", "bad"], WARNING: ["Advertencia", "warn"], INFO: ["Información", "info"], OK: ["Correcto", "ok"] };

/**
 * Centro único de notificaciones (/notificaciones, unificado con INT-09):
 * avisos de la persona con severidad, filtros y enlace al registro; gerencia, admin y auditoría ven también todas las de la empresa.
 */
export default function Notificaciones() {
  const enAppCampo = useEnAppCampo();
  const cola = useCola();
  const [sincronizando, setSincronizando] = useState(false);
  const router = useRouter();
  const { me } = useSesion();
  const puedePreferencias = me.modules.some((m) => m.code === "INT" && m.enabled && /[LC]/.test(m.actions));
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const [f, setF] = useState({ buscar: "", severidad: "", tipo: "", lectura: "" });
  const [buscar, setBuscar] = useState("");
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const pag = usePagina(JSON.stringify({ ...f, scope }));

  useEffect(() => {
    const t = setTimeout(() => setF((x) => (x.buscar === buscar.trim() ? x : { ...x, buscar: buscar.trim() })), 350);
    return () => clearTimeout(t);
  }, [buscar]);

  const cargar = useCallback(() => {
    const q = new URLSearchParams(Object.entries({ ...f, scope, lectura: scope === "all" ? "" : f.lectura }).filter(([, v]) => v)).toString();
    api<Lista>(`/v1/int/notificaciones?${q}&${pag.qs}`).then((r) => { setLista(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [f, scope, pag.qs]);
  useEffect(() => cargar(), [cargar]);

  async function marcar(n: Aviso, leida: boolean) {
    try {
      await api(`/v1/int/notificaciones/${n.id}/leida`, { method: "POST", body: { leida } });
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }
  async function todas() {
    try {
      const r = await api<{ marcadas: number }>("/v1/int/notificaciones/leer-todas", { method: "POST" });
      toast.ok(r.marcadas ? `${r.marcadas} ${r.marcadas === 1 ? "notificación marcada" : "notificaciones marcadas"} como leídas` : "No había notificaciones sin leer");
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }
  async function abrir(n: Aviso) {
    if (n.mia && !n.read) await marcar(n, true);
    if (n.link) router.push(n.link);
  }

  const columnas: Column<Aviso>[] = [
    { key: "leida", header: "", render: (n) => (n.read || !n.mia ? <span className="sr-only">Leída</span>
      : <span title="Sin leer" className="inline-block size-2.5 rounded-full bg-primary" aria-label="Sin leer" />) },
    { key: "at", sortable: true, header: "Fecha", render: (n) => <span className="whitespace-nowrap">{fechaHora(n.at)}</span> },
    { key: "severidad", sortable: true, header: "Severidad", render: (n) => <StatusBadge status={n.severity} labels={SEVERIDAD} /> },
    { key: "title", sortable: true, header: "Aviso", cardTitle: true, render: (n) => (
      <div className="min-w-0 max-w-[520px]">
        <p className={`text-ink ${n.read || !n.mia ? "font-medium" : "font-semibold"}`}>{n.title}</p>
        <p className="text-[12.5px] text-muted">{n.body}</p>
      </div>
    ) },
    { key: "type", sortable: true, header: "Tipo", hideOnMobile: true, render: (n) => n.type_name },
    { key: "module", sortable: true, header: "Módulo", hideOnMobile: true, render: (n) => (n.module ? nombreModulo(n.module) : "—") },
    ...(scope === "all" ? [{ key: "destino", header: "Destinatario", render: (n: Aviso) => n.destino ?? "—" }] : []),
    { key: "acciones", header: "", align: "right", render: (n) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        {n.mia && <Button size="sm" variant="ghost" onClick={() => marcar(n, !n.read)}>{n.read ? "No leída" : "Leída"}</Button>}
        {n.link && <Button size="sm" variant="ghost" onClick={() => abrir(n)}>Abrir ›</Button>}
      </div>
    ) },
  ];

  const c = lista?.cifras;

  if (enAppCampo) {
    const filas = lista?.data ?? [];
    return (
      <div className="mx-auto max-w-[640px] space-y-3.5 pb-6">
        <button type="button" onClick={() => router.back()} className="inline-flex cursor-pointer items-center gap-1.5 text-[14px] font-semibold text-muted hover:text-ink">
          <ArrowLeft size={16} /> Volver
        </button>
        <div className="flex items-end justify-between gap-2">
          <div>
            <h1 className="font-display text-[19px] leading-tight font-bold text-ink">Avisos</h1>
            <p className="text-[12.5px] text-muted">Notificaciones y cola de envío</p>
          </div>
          {(c?.sin_leer ?? 0) > 0 && (
            <button type="button" onClick={todas} className="cursor-pointer text-[12.5px] font-semibold text-primary">
              Marcar leídas
            </button>
          )}
        </div>

        <div className={`rounded-xl border px-3.5 py-3 text-[13px] ${cola.length ? "border-warn/40 bg-warn-soft/50 text-ink" : "border-line bg-surface text-muted"}`}>
          {cola.length ? (
            <div className="flex items-center justify-between gap-2">
              <span><b>{cola.length} registro(s) en la cola.</b> Se envían solos al volver la señal.</span>
              <Button size="sm" icon={RefreshCw} loading={sincronizando} onClick={async () => {
                setSincronizando(true);
                try {
                  const r = await sincronizar();
                  if (!r) toast.error("Sigues sin conexión.");
                  else toast.ok(`${r.enviados} enviado(s).`);
                } finally { setSincronizando(false); }
              }}>Enviar</Button>
            </div>
          ) : (
            <span>No hay nada pendiente de enviar.</span>
          )}
        </div>

        {error && <p className="text-[13px] text-bad">{error}</p>}

        <div className="divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
          {!lista ? (
            <p className="p-4 text-[13px] text-muted">Cargando avisos…</p>
          ) : !filas.length ? (
            <p className="p-4 text-[13px] text-muted">No tienes avisos recientes.</p>
          ) : (
            filas.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => void abrir(n)}
                className="flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-3 text-left hover:bg-bg/60"
              >
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read || !n.mia ? "bg-transparent" : "bg-primary"}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className={`block text-[14px] leading-snug text-ink ${n.read ? "font-medium" : "font-bold"}`}>{n.title}</span>
                  {n.body && <span className="mt-0.5 block text-[12.5px] text-muted">{n.body}</span>}
                  <span className="mt-1 block text-[11.5px] text-muted">{fechaHora(n.at)}</span>
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <PageHeader description="Tus avisos con su severidad y el enlace al registro que los originó. Solo llegan a quien van dirigidos y respetan tus preferencias, salvo los críticos, que llegan siempre."
        actions={<>
          {puedePreferencias && <Button icon={Settings2} onClick={() => router.push("/m/int/int-10")}>Preferencias</Button>}
          <Button variant="primary" icon={CheckCheck} onClick={todas}>Marcar todas como leídas</Button>
        </>} />
      {c && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Cifra titulo="Sin leer" valor={numero(c.sin_leer)} icono={Bell} destacada />
          <Cifra titulo="Críticas sin leer" valor={numero(c.criticas)} icono={BellRing} tono={c.criticas ? "bad" : "ok"} detalle={c.criticas ? "Atiéndelas primero" : "Ninguna"} />
          <Cifra titulo="Recibidas en 30 días" valor={numero(c.recibidas_30)} icono={Inbox} />
        </div>
      )}
      {lista?.ve_todas && (
        <Tabs value={scope} onChange={setScope} tabs={[{ key: "mine", label: "Mis notificaciones" }, { key: "all", label: "Todas (por destinatario)" }]} />
      )}
      <DataTable {...pag.orden} columns={columnas} rows={lista?.data ?? []} pagination={pag.props(lista)} loading={!lista && !error} error={error} onRetry={cargar}
        onRowClick={(n) => abrir(n)} empty={scope === "mine" ? "No tienes notificaciones con estos filtros." : "No hay notificaciones con estos filtros."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar en el aviso…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Severidad" todos="todas" ancho={170} value={f.severidad} onChange={(v) => setF({ ...f, severidad: v })}
            options={Object.entries(lista?.severidades ?? {}).map(([value, label]) => ({ value, label }))} />
          <FiltroSelect etiqueta="Tipo" ancho={200} value={f.tipo} onChange={(v) => setF({ ...f, tipo: v })} options={Object.entries(lista?.tipos ?? {}).map(([value, label]) => ({ value, label }))} />
          {scope === "mine" && (
            <FiltroSelect etiqueta="Lectura" todos="todas" ancho={150} value={f.lectura} onChange={(v) => setF({ ...f, lectura: v })}
              options={[{ value: "U", label: "Sin leer" }, { value: "R", label: "Leídas" }]} />
          )}
        </>} />
    </div>
  );
}
