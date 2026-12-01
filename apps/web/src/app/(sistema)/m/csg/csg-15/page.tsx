"use client";

import { useState } from "react";
import { Plus, Target, Trash2, Trophy } from "lucide-react";
import { Badge, Button, DataTable, Field, IconButton, Input, PageHeader, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { numero, porcentaje, soles } from "@/lib/formato";
import { Panel, Sub, num, qs, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { Dialogo } from "@/modulos/cat/Dialogo";
import type { Opciones } from "@/modulos/csg/tipos";

type Fila = { point_id: string; point_name: string; sales: number; sold_units: number; delivered_units: number; commission: number; commission_pct: number; tier_from: number | null;
  net_margin: number; target: number | null; target_pct: number | null; sold_pct: number | null; returned_pct: number | null; visits_pct: number | null; rotation_days: number | null };
type Contrato = { id: string; number: string; compensation_type: string; commission_pct: string | null; point_id: string; point_name: string; tiers: { id: string; from_amount: string; pct: string }[] };
type Resp = { month: string; contracts: Contrato[]; ranking: Fila[]; tier_mode: string };

/** CSG-15 Incentivos: metas de venta por punto, escalas de comisión por tramo y ranking del mes. */
export default function Incentivos() {
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [mes, setMes] = useState("");
  const r = useDatos<Resp>(`/v1/csg/incentivos${qs({ month: mes })}`);
  const [meta, setMeta] = useState<Fila | null>(null);
  const [tramo, setTramo] = useState<Contrato | null>(null);
  const edita = Boolean(op?.can["csg.contract.approve"]);
  const d = r.datos;

  async function quitar(id: string) {
    try { await api(`/v1/csg/tramos/${id}`, { method: "DELETE" }); toast.ok("Tramo quitado"); r.recargar(); } catch (e) { toast.error(mensajeDe(e)); }
  }

  const columnas: Column<Fila>[] = [
    { key: "pos", header: "#", render: (x) => { const i = d!.ranking.indexOf(x); return i < 3 ? <Badge tone={i === 0 ? "ok" : "info"}><Trophy size={12} className="mr-0.5 inline" />{i + 1}</Badge> : i + 1; } },
    { key: "point_name", header: "Punto", cardTitle: true, render: (x) => <span className="font-medium">{x.point_name}</span> },
    { key: "sales", header: "Venta", align: "right", render: (x) => soles(x.sales) },
    { key: "target", header: "Meta", align: "right", render: (x) => x.target ? <div>{soles(x.target)}<div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-surface-2"><span className="block h-full bg-primary" style={{ width: `${Math.min(100, x.target_pct ?? 0)}%` }} /></div><Sub>{porcentaje(x.target_pct, 1)}</Sub></div> : <span className="text-muted">Sin meta</span> },
    { key: "commission", header: "Comisión", align: "right", render: (x) => <div>{soles(x.commission)}<Sub>{numero(x.commission_pct)} %{x.tier_from ? ` · tramo desde ${soles(x.tier_from)}` : ""}</Sub></div> },
    { key: "sold_pct", header: "Vendido / entregado", align: "right", render: (x) => porcentaje(x.sold_pct, 1) },
    { key: "visits_pct", header: "Visitas cumplidas", align: "right", hideOnMobile: true, render: (x) => porcentaje(x.visits_pct, 0) },
    { key: "rotation_days", header: "Rotación", align: "right", hideOnMobile: true, render: (x) => x.rotation_days != null ? `${numero(x.rotation_days, 1)} d` : "—" },
    { key: "net_margin", header: "Margen neto", align: "right", render: (x) => soles(x.net_margin) },
    { key: "acc", header: "", render: (x) => edita ? <Button size="sm" variant="ghost" icon={Target} onClick={(e) => { e.stopPropagation(); setMeta(x); }}>Meta</Button> : null },
  ];

  return (
    <div className="space-y-5">
      <PageHeader code={d ? `Mes ${d.month}` : undefined} description={`La escala sube la comisión cuando la venta del mes pasa un tramo. ${d?.tier_mode === "WHOLE" ? "El porcentaje del tramo alcanzado se aplica a toda la venta del mes." : "Cada tramo paga su porcentaje sobre la parte de la venta que cae en él."}`}
        actions={<Field label="Mes"><Input type="month" value={mes || d?.month || ""} onChange={(e) => setMes(e.target.value)} /></Field>} />
      <DataTable columns={columnas} rows={d?.ranking ?? []} rowKey={(x) => x.point_id} loading={r.cargando} error={r.error} empty="Sin ventas en el mes." />
      <Panel titulo="Escalas de comisión por contrato">
        <div className="grid gap-3 md:grid-cols-2">
          {(d?.contracts ?? []).filter((c) => c.compensation_type === "COMMISSION").map((c) => (
            <div key={c.id} className="rounded-lg border border-line p-3">
              <div className="flex items-center justify-between"><div><p className="font-medium">{c.point_name}</p><Sub>{c.number} · base {numero(c.commission_pct)} %</Sub></div>
                {edita && <Button size="sm" icon={Plus} onClick={() => setTramo(c)}>Tramo</Button>}</div>
              {c.tiers.length ? <ul className="mt-2 space-y-1 text-[13px]">{c.tiers.map((t) => <li key={t.id} className="flex items-center justify-between">
                <span>Desde {soles(t.from_amount)} → <strong>{numero(t.pct)} %</strong></span>{edita && <IconButton icon={Trash2} label="Quitar tramo" onClick={() => quitar(t.id)} />}</li>)}</ul>
                : <p className="mt-2 text-[12.5px] text-muted">Sin escala: paga la comisión base.</p>}
            </div>
          ))}
        </div>
      </Panel>
      {meta && <Dialogo titulo={`Meta de ${meta.point_name}`} boton="Guardar meta" onClose={() => setMeta(null)}
        enviar={async () => {
          const v = (document.getElementById("meta-monto") as HTMLInputElement).value;
          await api("/v1/csg/metas", { method: "POST", body: { point_id: meta.point_id, period: d!.month, target_amount: num(v) } });
          toast.ok("Meta guardada"); setMeta(null); r.recargar();
        }}>
        {(e) => <Field label={`Venta meta de ${d!.month}`} required error={e.target_amount}><Input id="meta-monto" inputMode="decimal" prefix="S/" defaultValue={meta.target ?? ""} /></Field>}
      </Dialogo>}
      {tramo && <Dialogo titulo={`Nuevo tramo · ${tramo.number}`} boton="Agregar" onClose={() => setTramo(null)}
        enviar={async () => {
          const desde = (document.getElementById("tramo-desde") as HTMLInputElement).value;
          const pct = (document.getElementById("tramo-pct") as HTMLInputElement).value;
          await api(`/v1/csg/contratos/${tramo.id}/tramos`, { method: "POST", body: { from_amount: num(desde), pct: num(pct) } });
          toast.ok("Tramo agregado"); setTramo(null); r.recargar();
        }}>
        {(e) => <>
          <Field label="Desde una venta mensual de" required error={e.from_amount}><Input id="tramo-desde" inputMode="decimal" prefix="S/" /></Field>
          <Field label="Comisión" required error={e.pct} hint={`Hasta ${numero(op?.params.max_commission)} %.`}><Input id="tramo-pct" inputMode="decimal" suffix="%" /></Field>
        </>}
      </Dialogo>}
    </div>
  );
}
