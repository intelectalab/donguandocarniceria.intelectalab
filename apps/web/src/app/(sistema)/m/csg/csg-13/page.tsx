"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlarmClock, FilePlus2, Receipt, Timer } from "lucide-react";
import { Button, DataTable, PageHeader, StatusBadge, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, numero, porcentaje, soles } from "@/lib/formato";
import { Cifras, CifraLink, FiltroSelect, Panel, Semaforo, Sub, opcionesDe, qs, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { ESTADO_LIQ, type Luz, type Opciones } from "@/modulos/csg/tipos";

type Liq = { id: string; number: string; point_id: string; point_name: string; period_from: string; period_to: string; first_sale_date: string; due_date: string;
  gross_amount: string; commission_pct: string | null; commission_amount: string; net_amount: string; status: string; invoice_number: string | null; light: Luz };
type Pendiente = { point_id: string; point_name: string; counts: number; first_sale_date: string; due_date: string; gross_amount: number; light: Luz };
type Resp = { data: Liq[]; pending: Pendiente[]; deadlines: { invoiced: number; avg_business_days: number | null; late_pct: number | null } };

const LUCES = [{ value: "RED", label: "Vencida" }, { value: "AMBER", label: "Por vencer" }, { value: "GREEN", label: "A tiempo" }, { value: "ON_TIME", label: "Facturada a tiempo" }, { value: "LATE", label: "Facturada tarde" }];

/** CSG-13 Liquidaciones: lo vendido por punto y período, con semáforo del plazo de facturación desde la primera venta. */
export default function Liquidaciones() {
  const router = useRouter();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [estado, setEstado] = useState("");
  const [punto, setPunto] = useState("");
  const [luz, setLuz] = useState("");
  const r = useDatos<Resp>(`/v1/csg/liquidaciones${qs({ status: estado, point_id: punto, light: luz })}`);
  const [creando, setCreando] = useState<string | null>(null);
  const aprueba = Boolean(op?.can["csg.settlement.approve"]);
  const d = r.datos;
  const rojas = (d?.data ?? []).filter((x) => x.light?.code === "RED").length + (d?.pending ?? []).filter((x) => x.light?.code === "RED").length;

  async function crear(p: Pendiente) {
    setCreando(p.point_id);
    try {
      const x = await api<{ id: string }>("/v1/csg/liquidaciones", { method: "POST", body: { point_id: p.point_id } });
      toast.ok("Liquidación creada por aprobar");
      router.push(`/m/csg/csg-14?id=${x.id}`);
    } catch (e) { toast.error(mensajeDe(e)); } finally { setCreando(null); }
  }

  const columnas: Column<Liq>[] = [
    { key: "number", header: "Liquidación", cardTitle: true, render: (x) => <div><p className="font-mono font-semibold">{x.number}</p><Sub>{x.point_name}</Sub></div> },
    { key: "period_from", header: "Período", render: (x) => <div className="whitespace-nowrap">{fecha(x.period_from)} – {fecha(x.period_to)}<Sub>1.ª venta {fecha(x.first_sale_date)}</Sub></div> },
    { key: "status", header: "Estado", render: (x) => <StatusBadge status={x.status} labels={ESTADO_LIQ} /> },
    { key: "gross_amount", header: "Vendido", align: "right", render: (x) => soles(x.gross_amount) },
    { key: "commission_amount", header: "Comisión", align: "right", render: (x) => <div>{soles(x.commission_amount)}{x.commission_pct && <Sub>{numero(x.commission_pct)} %</Sub>}</div> },
    { key: "net_amount", header: "A facturar", align: "right", render: (x) => <strong>{soles(x.net_amount)}</strong> },
    { key: "due_date", header: "Facturar hasta", render: (x) => <div>{fecha(x.due_date)}{x.invoice_number && <Sub>{x.invoice_number}</Sub>}</div> },
    { key: "light", header: "Plazo", render: (x) => <Semaforo s={x.light} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description={`Se factura lo vendido, no lo entregado. El plazo corre desde la primera venta del período: ${op?.params.invoice_days ?? 9} días hábiles, sin contar domingos ni feriados.`} />
      <Cifras>
        <CifraLink destacada titulo="Por facturar" valor={d ? soles(d.data.filter((x) => x.status !== "INVOICED").reduce((a, x) => a + Number(x.net_amount), 0)) : undefined}
          detalle={d ? `${d.data.filter((x) => x.status !== "INVOICED").length} liquidaciones` : undefined} icono={Receipt} />
        <CifraLink titulo="Vencidas o en rojo" valor={d ? numero(rojas) : undefined} detalle="Pasaron el plazo de facturación" icono={AlarmClock} tono={rojas ? "bad" : "ok"} onClick={() => setLuz("RED")} />
        <CifraLink titulo="Días hábiles promedio" valor={d?.deadlines.avg_business_days != null ? numero(d.deadlines.avg_business_days, 1) : "—"} detalle={`De la venta a la factura (${d?.deadlines.invoiced ?? 0} en el mes)`} icono={Timer} />
        <CifraLink titulo="Facturadas tarde" valor={d ? porcentaje(d.deadlines.late_pct, 0) : undefined} detalle="En el mes" tono={d?.deadlines.late_pct ? "warn" : "ok"} />
      </Cifras>
      {d && d.pending.length > 0 && <Panel titulo="Ventas por liquidar">
        <ul className="divide-y divide-line">
          {d.pending.map((p) => (
            <li key={p.point_id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13.5px]">
              <div><p className="font-medium">{p.point_name}</p><Sub>{p.counts} conteos · 1.ª venta {fecha(p.first_sale_date)} · facturar hasta {fecha(p.due_date)}</Sub></div>
              <div className="flex items-center gap-3"><Semaforo s={p.light} /><span className="tabular-nums">{soles(p.gross_amount)}</span>
                {aprueba && <Button size="sm" variant="primary" icon={FilePlus2} loading={creando === p.point_id} onClick={() => crear(p)}>Liquidar</Button>}</div>
            </li>
          ))}
        </ul>
      </Panel>}
      <DataTable columns={columnas} rows={d?.data ?? []} loading={r.cargando} error={r.error} onRetry={r.recargar} empty="No hay liquidaciones con esos filtros." onRowClick={(x) => router.push(`/m/csg/csg-14?id=${x.id}`)}
        toolbar={<>
          <FiltroSelect label="Estado" value={estado} onChange={setEstado} options={opcionesDe(ESTADO_LIQ)} />
          <FiltroSelect label="Plazo" value={luz} onChange={setLuz} options={LUCES} />
          <FiltroSelect label="Punto" value={punto} onChange={setPunto} options={(op?.points ?? []).map((p) => ({ value: p.id, label: p.point_name }))} ancho="sm:w-[200px]" />
        </>} />
    </div>
  );
}
