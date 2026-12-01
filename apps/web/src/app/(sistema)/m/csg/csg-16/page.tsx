"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, DataTable, Field, Input, PageHeader, Select, type Column, type Tone } from "@/components/ui";
import { numero, porcentaje, soles } from "@/lib/formato";
import { Sub, qs, useDatos } from "@/modulos/canales/comunes";

type Mes = { month: string; sales: number; sold_units: number; delivered_units: number; returned_units: number; expired_units: number; expired_cost: number; visits: number;
  visit_cost: number; commission: number; net_margin: number; net_margin_pct: number | null; sold_pct: number | null; returned_pct: number | null; rotation_days: number | null };
type Fila = { point_id: string; point_name: string; months: Mes[]; recommendation: { code: string; label: string; tone: string } };

const TONO: Record<string, Tone> = { success: "ok", warning: "warn", danger: "bad", info: "info" };
const NOMBRE_MES = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("es-PE", { month: "short", year: "numeric" });

/** CSG-16 Rentabilidad por punto: venta, comisión, mermas por vencimiento y costo de visitas, con la recomendación de seguir, ajustar o cerrar. */
export default function Rentabilidad() {
  const router = useRouter();
  const [mes, setMes] = useState("");
  const [meses, setMeses] = useState("3");
  const r = useDatos<{ data: Fila[]; default_visit_cost: number }>(`/v1/csg/rentabilidad${qs({ month: mes, months: meses })}`);
  const ultimo = (f: Fila) => f.months.at(-1);

  const columnas: Column<Fila>[] = [
    { key: "point_name", header: "Punto", cardTitle: true, render: (f) => <span className="font-medium">{f.point_name}</span> },
    ...((r.datos?.data[0]?.months ?? []).map((m, i) => ({ key: `m${i}`, header: NOMBRE_MES(m.month), align: "right" as const,
      render: (f: Fila) => { const x = f.months[i]; return x ? <div><p className={x.net_margin < 0 ? "text-bad" : ""}>{soles(x.net_margin)}</p><Sub>venta {soles(x.sales)}</Sub></div> : "—"; } }))),
    { key: "desglose", header: "Último mes", render: (f) => { const x = ultimo(f); return x ? <div className="text-[12.5px]">
      <p>Comisión {soles(x.commission)} · mermas {soles(x.expired_cost)} · visitas {soles(x.visit_cost)}</p>
      <Sub>Vendido {porcentaje(x.sold_pct, 0)} de lo entregado · rotación {x.rotation_days != null ? `${numero(x.rotation_days, 0)} d` : "—"}</Sub></div> : "—"; } },
    { key: "net_margin_pct", header: "Margen", align: "right", render: (f) => porcentaje(ultimo(f)?.net_margin_pct, 1) },
    { key: "recommendation", header: "Recomendación", render: (f) => <Badge tone={TONO[f.recommendation.tone] ?? "neutral"}>{f.recommendation.label}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description={`Margen neto = venta − costo de lo vendido − comisión − mermas por vencimiento − visitas (S/ ${numero(r.datos?.default_visit_cost ?? 15, 2)} por visita si el punto no tiene otro costo).`}
        actions={<div className="flex gap-2">
          <Field label="Hasta el mes"><Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} /></Field>
          <Field label="Meses"><Select value={meses} onChange={(e) => setMeses(e.target.value)} options={[{ value: "3", label: "3" }, { value: "6", label: "6" }, { value: "12", label: "12" }]} /></Field>
        </div>} />
      <DataTable columns={columnas} rows={r.datos?.data ?? []} rowKey={(f) => f.point_id} loading={r.cargando} error={r.error} onRowClick={(f) => router.push(`/m/csg/csg-02?id=${f.point_id}`)} empty="Sin puntos." />
    </div>
  );
}
