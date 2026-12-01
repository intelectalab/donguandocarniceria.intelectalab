"use client";

import { useState } from "react";
import { Download, Undo2 } from "lucide-react";
import { Badge, Button, DataTable, PageHeader, type Column } from "@/components/ui";
import { api } from "@/lib/api";
import { fecha, numero, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { useListado } from "@/lib/useListado";
import { FiltroFecha, FiltroSelect, Sub, accion, descargar, opcionesDe, qs, useAlAbrir, useOpcionesDe } from "@/modulos/canales/comunes";
import { TIPO_ASIENTO, type Opciones } from "@/modulos/csg/tipos";

type Asiento = { id: string; entry_date: string; entry_type: string; entry_label: string; point_name: string; ruc: string; variant_name: string; sku: string; lot_code: string | null;
  expiry_date: string | null; qty: string; unit_price: string; amount: string; gre: string | null; settlement_number: string | null; invoice_number: string | null;
  reason: string | null; reversal_of: string | null; reversed: boolean };

/** CSG-07 Registro de consignaciones: el libro de lo entregado, vendido, devuelto y retirado por punto, con guía, liquidación y factura. */
export default function Registro() {
  const { puede } = useSesion();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [punto, setPunto] = useState("");
  const [tipo, setTipo] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  useAlAbrir((p) => setPunto(p.get("punto") ?? ""));
  const filtros = { point_id: punto, entry_type: tipo, from: desde, to: hasta };
  const lista = useListado<Asiento>("/v1/csg/registro", { orden: "-entry_date", filtros, porPagina: 50 });
  const reversa = Boolean(op?.can["csg.point.manage"]) && puede("CSG", "E");

  const columnas: Column<Asiento>[] = [
    { key: "entry_date", header: "Fecha", sortable: true, render: (e) => <span className="whitespace-nowrap">{fecha(e.entry_date)}</span> },
    { key: "entry_type", header: "Movimiento", render: (e) => <Badge tone={TIPO_ASIENTO[e.entry_type]?.[1] ?? "neutral"}>{e.entry_label}</Badge> },
    { key: "point_name", header: "Punto", cardTitle: true, render: (e) => <div className="min-w-[150px]">{e.point_name}<Sub>RUC {e.ruc}</Sub></div> },
    { key: "variant_name", header: "Producto y lote", render: (e) => <div className="min-w-[170px]">{e.variant_name}<Sub>{e.lot_code ? `Lote ${e.lot_code} · vence ${fecha(e.expiry_date)}` : e.sku}</Sub></div> },
    { key: "qty", header: "Cantidad", align: "right", render: (e) => <span className={`tabular-nums ${Number(e.qty) < 0 ? "text-bad" : ""}`}>{Number(e.qty) > 0 ? "+" : ""}{numero(e.qty)}</span> },
    { key: "amount", header: "Importe", sortable: true, align: "right", render: (e) => <div>{soles(e.amount)}<Sub>{soles(e.unit_price)} c/u</Sub></div> },
    { key: "gre", header: "Guía", hideOnMobile: true, render: (e) => e.gre ? <span className="font-mono text-[12.5px]">{e.gre}</span> : "—" },
    { key: "settlement_number", header: "Liquidación y factura", hideOnMobile: true, render: (e) => e.settlement_number ? <div className="font-mono text-[12.5px]">{e.settlement_number}<Sub>{e.invoice_number ?? "sin facturar"}</Sub></div> : "—" },
    { key: "reason", header: "Motivo", hideOnMobile: true, render: (e) => e.reason ? <span className="line-clamp-2 max-w-[200px]">{e.reason}</span> : "—" },
    { key: "acciones", header: "", render: (e) => e.reversed ? <Badge tone="neutral">Reversado</Badge> : reversa && e.entry_type !== "REVERSAL" && !e.settlement_number
      ? <Button size="sm" variant="ghost" icon={Undo2} onClick={(x) => { x.stopPropagation(); accion({ title: "¿Reversar este movimiento?", message: "El registro no se borra: se agrega un reverso con el motivo.", confirmLabel: "Reversar", danger: true, reason: { min: 10 } },
        (m) => api(`/v1/csg/registro/${e.id}/reversar`, { method: "POST", body: { reason: m } }), "Movimiento reversado", lista.recargar); }}>Reversar</Button> : null },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Libro de consignaciones: cada entrega, venta, devolución, retiro y sobrante queda registrado. No se edita ni se borra; un error se corrige con un reverso."
        actions={op?.can["csg.register.export"] && <Button icon={Download} onClick={() => descargar(`/v1/csg/registro/exportar${qs(filtros)}`, "registro-consignaciones.csv")}>Exportar a Excel</Button>} />
      <DataTable {...lista.tabla} columns={columnas} search={{ ...lista.tabla.search, placeholder: "Buscar punto, producto, lote o motivo…" }} empty="No hay movimientos con esos filtros."
        toolbar={<>
          <FiltroSelect label="Punto" value={punto} onChange={setPunto} options={(op?.points ?? []).map((p) => ({ value: p.id, label: p.point_name }))} ancho="sm:w-[200px]" />
          <FiltroSelect label="Movimiento" value={tipo} onChange={setTipo} options={opcionesDe(TIPO_ASIENTO)} />
          <FiltroFecha label="Desde" value={desde} onChange={setDesde} />
          <FiltroFecha label="Hasta" value={hasta} onChange={setHasta} />
        </>} />
    </div>
  );
}
