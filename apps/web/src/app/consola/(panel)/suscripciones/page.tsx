"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Building2, Plus, TrendingUp } from "lucide-react";
import { Alert, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Select, StatusBadge, Textarea, toast, type Column } from "@/components/ui";
import { DetalleSuscripcion, type DetalleSus } from "@/components/consola/DetalleSuscripcion";
import { BarraUso, ESTADOS_SUSCRIPCION, type Uso } from "@/components/consola/empresas";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { useOrdenLocal, usePaginaLocal } from "@/lib/paginas";
import { apiConsola } from "@/lib/consola";
import { fecha, porcentaje, soles } from "@/lib/formato";

type Suscripcion = {
  id: string | null; tenant_id: string; short: string; tenant_name: string; ruc: string | null; plan_code: string; plan_name: string; version: number | null;
  status: string; status_name: string; days_in_status: number; trial_ends_at: string | null; trial_days_granted: number;
  discount_pct: number; discount_reason: string | null; mrr: number; uso: Uso[]; started_at: string; transiciones: string[];
};
const ESTADOS = { ...ESTADOS_SUSCRIPCION, PILOT: ["Piloto", "neutral"] } as typeof ESTADOS_SUSCRIPCION;

/** El uso más alto respecto de su límite (como la columna del prototipo). */
const usoMasAlto = (u: Uso[]) => u.filter((x) => x.pct !== null).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))[0] ?? null;
const EN_CABECERA = ["TRIAL", "ACTIVE", "PAST_DUE", "READ_ONLY", "SUSPENDED"] as const;
const TONO_CIFRA: Record<string, "warn" | "bad" | undefined> = { PAST_DUE: "warn", READ_ONLY: "bad", SUSPENDED: "bad" };


/** SUS-11 Suscripciones de clientes: estado, días en el estado, MRR y uso; detalle con historial, extender prueba, descuento y cambio de estado. */
export default function Suscripciones() {
  const yo = useUsuarioConsola();
  const [filas, setFilas] = useState<Suscripcion[] | null>(null);
  const [error, setError] = useState("");
  const [estado, setEstado] = useState("");
  const [abierta, setAbierta] = useState<DetalleSus | null>(null);
  const [nueva, setNueva] = useState<{ tenant_id: string } | null>(null);

  const cargar = () => apiConsola<{ data: Suscripcion[] }>("/suscripciones").then((r) => { setFilas(r.data); setError(""); }).catch((e) => setError(mensajeDe(e)));
  useEffect(() => { cargar(); }, []);
  const abrir = (id: string) => apiConsola<DetalleSus>(`/suscripciones/${id}`).then(setAbierta).catch((e) => setError(mensajeDe(e)));
  const alClic = (s: Suscripcion) => (s.id ? abrir(s.id) : yo.puede["plans.manage"] ? setNueva({ tenant_id: s.tenant_id }) : undefined);
  const visibles = useMemo(() => (filas ?? []).filter((f) => !estado || f.status === estado), [filas, estado]);
  const ord = useOrdenLocal(visibles, {
    short: (s) => s.short, plan_name: (s) => s.plan_name, status: (s) => s.status_name, trial_ends_at: (s) => (s.status === "TRIAL" ? s.trial_ends_at : null),
    mrr: (s) => s.mrr, days_in_status: (s) => s.days_in_status, users: (s) => s.uso[0]?.usado ?? null, uso_alto: (s) => usoMasAlto(s.uso)?.pct ?? null,
  });
  const pagina = usePaginaLocal(ord.filas, `${estado}|${ord.orden.sort}`);

  const columnas: Column<Suscripcion>[] = [
    { key: "short", sortable: true, header: "Empresa", cardTitle: true, render: (s) => <div><p className="font-semibold text-ink">{s.short}</p><p className="text-[12.5px] text-muted">{s.ruc ? `RUC ${s.ruc}` : s.tenant_name}</p></div> },
    { key: "plan_name", sortable: true, header: "Plan", render: (s) => <>{s.plan_name}{s.version ? <span className="text-muted"> · v{s.version}</span> : null}</> },
    { key: "status", sortable: true, header: "Estado", render: (s) => <StatusBadge status={s.status} labels={ESTADOS} /> },
    { key: "days_in_status", sortable: true, header: "Días en el estado", align: "right", hideOnMobile: true, render: (s) => (s.id ? s.days_in_status : <span className="text-muted">—</span>) },
    { key: "trial_ends_at", sortable: true, header: "Fin de la prueba", hideOnMobile: true, render: (s) => s.status === "TRIAL" ? fecha(s.trial_ends_at) : "—" },
    { key: "mrr", sortable: true, header: "MRR", align: "right", render: (s) => <>{s.mrr ? soles(s.mrr) : "—"}{s.discount_pct > 0 && <span className="block text-[12px] text-muted">−{porcentaje(s.discount_pct)}</span>}</> },
    { key: "users", sortable: true, header: "Usuarios", hideOnMobile: true, render: (s) => s.uso[0] ? <BarraUso uso={s.uso[0]} /> : "—" },
    { key: "uso_alto", sortable: true, header: "Uso más alto", hideOnMobile: true, render: (s) => { const u = usoMasAlto(s.uso);
      return u ? <span className={`text-[12.5px] ${(u.pct ?? 0) >= 100 ? "font-semibold text-bad" : (u.pct ?? 0) >= 80 ? "text-warn" : ""}`}>{porcentaje(u.pct ?? 0)} de {u.nombre.toLowerCase()}</span> : <span className="text-muted">—</span>; } },
  ];
  const vivas = (filas ?? []).filter((f) => f.id && f.status !== "CANCELLED");
  const pilotos = (filas ?? []).filter((f) => f.status === "PILOT").length;
  // MRR como el prototipo: activas y con deuda (ya viene con el descuento y sin IGV).
  const mrr = (filas ?? []).filter((f) => f.status === "ACTIVE" || f.status === "PAST_DUE").reduce((t, f) => t + (f.mrr || 0), 0);

  return (
    <div className="grid gap-5">
      <PageHeader description="La suscripción de cada empresa cliente con su plan y versión, el estado y los días que lleva, su MRR y su uso. Abre una para ver su historial, extender la prueba, pactar un descuento o cambiar su estado."
        actions={yo.puede["plans.manage"] && <Button variant="primary" icon={Plus} onClick={() => setNueva({ tenant_id: "" })}>Nueva suscripción</Button>} />
      {error && <Alert tone="bad">{error}</Alert>}
      {filas && (
        <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Cifra titulo="MRR" valor={soles(mrr)} detalle="Activas y con deuda, sin IGV" icono={TrendingUp} destacada />
          <Cifra titulo="Empresas" valor={`${vivas.length}${pilotos ? ` + ${pilotos}` : ""}`} detalle={pilotos ? `Con suscripción vigente, más ${pilotos} piloto(s) sin suscripción` : "Con suscripción vigente"} icono={Building2} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {EN_CABECERA.map((k) => {
            const n = (filas ?? []).filter((f) => f.status === k).length;
            return (
              <button key={k} type="button" onClick={() => setEstado(estado === k ? "" : k)} title={`Ver solo ${ESTADOS_SUSCRIPCION[k][0].toLowerCase()}`}
                aria-pressed={estado === k} className={`grid cursor-pointer rounded-xl text-left [&>div]:h-full ${estado === k ? "cifra-elegida" : ""}`}>
                <Cifra titulo={ESTADOS_SUSCRIPCION[k][0]} valor={String(n)} tono={n ? TONO_CIFRA[k] : undefined} />
              </button>
            );
          })}
        </div>
        </div>
      )}
      <DataTable {...ord.orden} columns={columnas} rows={pagina.filas} pagination={pagina.props} loading={!filas && !error} onRowClick={alClic} rowKey={(s) => s.id ?? `piloto-${s.tenant_id}`}
        empty="Aún no hay suscripciones: las empresas que se dan de alta desde la consola aparecen aquí."
        toolbar={<FiltroSelect etiqueta="Estado" ancho={170} value={estado} onChange={setEstado}
          options={Object.entries(ESTADOS).map(([v, [l]]) => ({ value: v, label: l }))} />} />

      {abierta && <DetalleSuscripcion d={abierta} puedeEstado={yo.puede["tenant.status"]} puedePlanes={yo.puede["plans.manage"]}
        onClose={() => setAbierta(null)} onCambio={() => { cargar(); abrir(abierta.id); }} />}
      {nueva && <NuevaSuscripcion inicial={nueva.tenant_id} empresas={(filas ?? []).filter((f) => !f.id || f.status === "CANCELLED")}
        onClose={() => setNueva(null)} onCreada={(d) => { setNueva(null); cargar(); setAbierta(d); }} />}
    </div>
  );
}

type PlanPublicado = { code: string; name: string; publicada: { plan_code: string; name: string; version: number; price_pen: number; trial_days: number } | null };

/** SUS-11 «Nueva suscripción»: para una empresa piloto o con la suscripción cancelada. */
function NuevaSuscripcion({ inicial, empresas, onClose, onCreada }: { inicial: string; empresas: Suscripcion[]; onClose: () => void; onCreada: (d: DetalleSus) => void }) {
  const [planes, setPlanes] = useState<PlanPublicado[]>([]);
  const [v, setV] = useState({ tenant_id: inicial || (empresas[0]?.tenant_id ?? ""), plan_code: "", trial_days: "", reason: "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    apiConsola<{ planes: PlanPublicado[] }>("/planes").then((r) => {
      const pub = r.planes.filter((p) => p.publicada);
      setPlanes(pub);
      setV((x) => (x.plan_code || !pub[0] ? x : { ...x, plan_code: pub[0].code, trial_days: String(pub[0].publicada?.trial_days ?? 14) }));
    }).catch((e) => setGeneral(mensajeDe(e)));
  }, []);
  const elegido = planes.find((p) => p.code === v.plan_code)?.publicada;
  const empresa = empresas.find((e) => e.tenant_id === v.tenant_id);

  async function crear(e: FormEvent) {
    e.preventDefault();
    setGuardando(true); setErrores({}); setGeneral("");
    try {
      const d = await apiConsola<DetalleSus>("/suscripciones", { method: "POST", body: { tenant_id: v.tenant_id, plan_code: v.plan_code, trial_days: v.trial_days === "" ? null : Number(v.trial_days), reason: v.reason } });
      toast.ok("Suscripción creada");
      onCreada(d);
    } catch (err) {
      const c = erroresDe(err);
      setErrores(c);
      if (!Object.keys(c).length) setGeneral(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title="Nueva suscripción"
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-nueva-sus" loading={guardando} disabled={!empresas.length}>Crear suscripción</Button></>}>
      <form id="f-nueva-sus" onSubmit={crear} className="grid gap-4">
        {!empresas.length && <Alert tone="info">Todas las empresas tienen una suscripción vigente. Las nuevas se dan de alta desde Empresas.</Alert>}
        <Field label="Empresa" required error={errores.tenant_id} hint="Solo empresas piloto o con la suscripción cancelada.">
          <Select value={v.tenant_id} onChange={(e) => setV({ ...v, tenant_id: e.target.value })}
            options={empresas.map((e) => ({ value: e.tenant_id, label: `${e.short}${e.ruc ? ` · RUC ${e.ruc}` : ""}${e.status === "CANCELLED" ? " (cancelada)" : " (piloto)"}` }))} />
        </Field>
        <Field label="Plan" required error={errores.plan_code}>
          <Select value={v.plan_code} onChange={(e) => { const p = planes.find((x) => x.code === e.target.value); setV({ ...v, plan_code: e.target.value, trial_days: String(p?.publicada?.trial_days ?? 14) }); }}
            options={planes.map((p) => ({ value: p.code, label: `${p.publicada?.name} v${p.publicada?.version} · ${soles(p.publicada?.price_pen ?? 0)} al mes` }))} />
        </Field>
        <Field label="Días de prueba" error={errores.trial_days} hint={`0 = empieza activa. Por defecto, los del plan${elegido ? ` (${elegido.trial_days})` : ""}.`}>
          <Input type="number" min={0} max={90} value={v.trial_days} onChange={(e) => setV({ ...v, trial_days: e.target.value })} />
        </Field>
        {empresa?.status === "PILOT" && <Alert tone="warn" title="Deja de ser piloto">Sus módulos pasan a ser los del plan, con sus límites y cobros.</Alert>}
        <Field label="Motivo" required error={errores.reason} hint="Queda en el historial y en la bitácora de la consola.">
          <Textarea rows={2} maxLength={300} value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
        </Field>
        {general && <Alert tone="bad">{general}</Alert>}
      </form>
    </Modal>
  );
}
