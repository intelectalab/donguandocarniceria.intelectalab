"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Gauge } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, Badge, Cifra, DataTable, FiltroSelect, PageHeader, Tabs, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { numero, porcentaje } from "@/lib/formato";

type Limite = {
  clave: string; nombre: string; usado: number; del_plan: number | null; complementos: number; limite: number | null;
  tipo: "HARD" | "SOFT"; pct: number | null; avisos: number[];
};
type Serie = { clave: string; nombre: string; limite: number | null; tipo: string; meses: { periodo: string; valor: number }[] };
type Uso = {
  sin_suscripcion: boolean; plan_name: string | null; limites: Limite[]; series: Serie[];
  cifras: { mas_usado: { nombre: string; pct: number; usado: number; limite: number } | null; avisos: number[]; exceso: string; tolerancia: number; avisos_del_mes: number };
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const mes = (p: string) => `${MESES[Number(p.slice(5, 7)) - 1]} ${p.slice(2, 4)}`;

function Barra({ pct, limite }: { pct: number | null; limite: number | null }) {
  if (limite === 0 && !pct) return <span className="text-[13.5px] text-muted">No incluido en el plan</span>;
  if (pct === null) return <span className="text-[13.5px] text-muted">Sin límite</span>;
  const v = Math.min(100, pct);
  return (
    <span className="flex min-w-[130px] items-center gap-2">
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
        <span className={`block h-full rounded-full ${pct >= 100 ? "bg-bad" : pct >= 80 ? "bg-warn" : "bg-ok"}`} style={{ width: `${v}%` }} />
      </span>
      <span className="w-12 text-right text-[13.5px] tabular-nums">{porcentaje(pct, 0)}</span>
    </span>
  );
}

/** SUS-04 Uso del plan: cada límite con lo del plan, los complementos, el límite efectivo, si bloquea o solo avisa, y su historial. */
export default function UsoDelPlan() {
  const [d, setD] = useState<Uso | null>(null);
  const [error, setError] = useState("");
  const [buscar, setBuscar] = useState("");
  const [tipo, setTipo] = useState("");
  const [serie, setSerie] = useState("orders_month");

  useEffect(() => {
    let vigente = true;
    api<Uso>("/v1/suscripcion/uso").then((r) => { if (vigente) { setD(r); setError(""); } }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, []);
  const cargando = !d && !error;

  const filas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (d?.limites ?? []).filter((l) => (!tipo || l.tipo === tipo) && (q.length < 2 || l.nombre.toLowerCase().includes(q)));
  }, [d, buscar, tipo]);
  const s = d?.series.find((x) => x.clave === serie);
  const datos = (s?.meses ?? []).map((m) => ({ m: mes(m.periodo), v: m.valor }));
  const umbral = s?.limite ? s.limite * ((d?.cifras.avisos[0] ?? 80) / 100) : null;

  const columnas: Column<Limite>[] = [
    { key: "nombre", header: "Límite", cardTitle: true, render: (l) => <span className="font-semibold text-ink">{l.nombre}</span> },
    { key: "usado", header: "Usado", align: "right", render: (l) => <span className="tabular-nums">{numero(l.usado, l.clave === "storage_gb" ? 1 : 0)}</span> },
    { key: "del_plan", header: "Del plan", align: "right", hideOnMobile: true, render: (l) => <span className="tabular-nums">{l.del_plan === null ? "—" : numero(l.del_plan)}</span> },
    { key: "complementos", header: "Complementos", align: "right", hideOnMobile: true, render: (l) => <span className="tabular-nums">{l.complementos ? `+${numero(l.complementos)}` : "—"}</span> },
    { key: "limite", header: "Límite efectivo", align: "right", render: (l) => <span className="font-semibold tabular-nums">{l.limite === null ? "Sin límite" : l.limite === 0 ? "No incluido" : numero(l.limite)}</span> },
    { key: "tipo", header: "Tipo", render: (l) => l.tipo === "HARD" ? <Badge tone="bad">Bloquea</Badge> : <Badge tone="info">Solo avisa</Badge> },
    { key: "pct", header: "Uso", render: (l) => <Barra pct={l.pct} limite={l.limite} /> },
    { key: "avisos", header: "Avisos del mes", hideOnMobile: true, render: (l) => l.avisos.length ? <span className="text-[13.5px]">{l.avisos.map((a) => `${a} %`).join(" y ")}</span> : <span className="text-muted">—</span> },
  ];

  const c = d?.cifras;
  return (
    <div className="space-y-5">
      <PageHeader description="Cuánto usa tu empresa de cada límite del plan, con lo que suman los complementos. Los límites que bloquean no dejan agregar más al llegar al 100 %; los que solo avisan te avisan y puedes seguir operando." />
      {error && <Alert tone="bad">{error}</Alert>}
      {d?.sin_suscripcion && <Alert tone="info">Tu empresa opera sin suscripción (piloto): no tiene límites. Aquí ves cuánto usa de cada uno.</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Límite más usado" icono={Gauge} destacada valor={cargando ? undefined : c?.mas_usado ? porcentaje(c.mas_usado.pct, 0) : "—"}
          detalle={c?.mas_usado ? `${c.mas_usado.nombre}: ${numero(c.mas_usado.usado)} de ${numero(c.mas_usado.limite)}` : "Sin límites"} />
        <Cifra titulo="Avisos" valor={cargando ? undefined : (c?.avisos ?? []).map((a) => `${a} %`).join(" y ")} detalle="Una vez por mes y límite" />
        <Cifra titulo="Avisos este mes" tono={c?.avisos_del_mes ? "warn" : undefined} valor={cargando ? undefined : numero(c?.avisos_del_mes)} detalle="Enviados a la administración" />
        <Cifra titulo="Exceso de pedidos" valor={cargando ? undefined : c?.exceso} detalle={c ? `Más de ${c.tolerancia} % sobre el límite` : undefined} />
      </div>

      <DataTable columns={columnas} rows={filas} rowKey={(l) => l.clave} loading={cargando}
        empty="Ningún límite con estos filtros."
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar límite…" }}
        toolbar={<FiltroSelect etiqueta="Tipo" ancho={170} value={tipo} onChange={setTipo} options={[{ value: "HARD", label: "Bloquea" }, { value: "SOFT", label: "Solo avisa" }]} />} />
      {!d?.sin_suscripcion && <p className="text-[13.5px] text-muted">¿Te falta espacio? <Link href="/suscripcion?tab=planes" className="font-semibold text-accent hover:underline">Cambia de plan</Link> o <Link href="/suscripcion?tab=complementos" className="font-semibold text-accent hover:underline">contrata un complemento</Link>.</p>}

      <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">Últimos 12 meses</h2>
          {s?.limite ? <span className="text-[13.5px] text-muted">Límite {numero(s.limite)} · aviso al {d?.cifras.avisos[0] ?? 80} %</span> : null}
        </div>
        <Tabs value={serie} onChange={setSerie} tabs={(d?.series ?? []).map((x) => ({ key: x.clave, label: x.nombre }))} />
        <div className="h-64">
          {datos.length > 0 && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={datos} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="m" tickLine={false} axisLine={{ stroke: "var(--line)" }} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={44} />
                <Tooltip formatter={(v) => [numero(Number(v), serie === "storage_gb" ? 1 : 0), s?.nombre ?? ""]} contentStyle={{ borderRadius: 8, borderColor: "var(--line)", backgroundColor: "var(--surface)" }} />
                <Bar dataKey="v" name={s?.nombre} fill="var(--primary)" radius={2} isAnimationActive={false} />
                {umbral !== null && <ReferenceLine y={umbral} stroke="var(--warn)" strokeDasharray="5 4" label={{ value: `Aviso ${d?.cifras.avisos[0] ?? 80} %`, position: "insideTopRight", fontSize: 11, fill: "var(--warn)" }} />}
                {s?.limite ? <ReferenceLine y={s.limite} stroke="var(--bad)" label={{ value: "Límite", position: "insideTopRight", fontSize: 11, fill: "var(--bad)" }} /> : null}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  );
}
