"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, CheckCircle2, FileText } from "lucide-react";
import { Alert, Button, DataTable, DetailList, Field, Input, PageHeader, StatusBadge, toast, type Column } from "@/components/ui";
import { api } from "@/lib/api";
import { fecha, fechaHora, numero, soles } from "@/lib/formato";
import { Cifras, CifraLink, Panel, Semaforo, Sub, accion, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { Dialogo } from "@/modulos/cat/Dialogo";
import { ESTADO_LIQ, type Luz, type Opciones } from "@/modulos/csg/tipos";

type Linea = { id: string; variant_name: string; lot_code: string | null; visit_date: string; sale_date: string; opening_qty: string; delivered_qty: string; counted_qty: string;
  returned_qty: string; expired_qty: string; qty: string; unit_price: string; amount: string };
type Detalle = { id: string; number: string; point_id: string; point_name: string; ruc: string; contract_number: string; period_from: string; period_to: string; first_sale_date: string;
  due_date: string; gross_amount: string; commission_pct: string | null; commission_amount: string; net_amount: string; status: string; approved_by_name: string | null; approved_at: string | null;
  invoiced_on: string | null; void_reason: string | null; credit_note_number: string | null; light: Luz; invoice: { number: string; sunat_status: string; total: string; issue_date: string } | null;
  lines: Linea[]; invoice_lines: { variant_id: string; description: string; qty: number; unit_price: number; total: number }[] };

/** CSG-14 Detalle de liquidación: conteo a conteo, comisión, neto a facturar, aprobación y factura. */
export default function DetalleLiquidacion() {
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [id, setId] = useState<string | null>(null);
  useAlAbrir((p) => setId(p.get("id") ?? ""));
  const r = useDatos<Detalle>(id ? `/v1/csg/liquidaciones/${id}` : null);
  const [facturar, setFacturar] = useState(false);
  const [anular, setAnular] = useState(false);
  const l = r.datos;
  if (id === null) return null;
  if (!id) return <Alert tone="warn">Elige una liquidación en <Link className="underline" href="/m/csg/csg-13">Liquidaciones</Link>.</Alert>;
  if (r.error) return <Alert tone="bad">{r.error}</Alert>;
  if (!l) return <p className="text-sm text-muted">Cargando…</p>;
  const aprueba = Boolean(op?.can["csg.settlement.approve"]);
  const factura = Boolean(op?.can["csg.settlement.invoice"]);

  const columnas: Column<Linea>[] = [
    { key: "variant_name", header: "Producto", cardTitle: true, render: (x) => <div>{x.variant_name}<Sub>{x.lot_code ? `Lote ${x.lot_code}` : ""}</Sub></div> },
    { key: "visit_date", header: "Conteo", render: (x) => <div>{fecha(x.visit_date)}<Sub>venta {fecha(x.sale_date)}</Sub></div> },
    { key: "calc", header: "Había + entregado − contado − dev./ret.", render: (x) => <span className="tabular-nums text-[12.5px]">{numero(x.opening_qty)} + {numero(x.delivered_qty)} − {numero(x.counted_qty)} − {numero(Number(x.returned_qty) + Number(x.expired_qty))}</span> },
    { key: "qty", header: "Vendido", align: "right", render: (x) => <strong>{numero(x.qty)}</strong> },
    { key: "unit_price", header: "Precio", align: "right", render: (x) => soles(x.unit_price) },
    { key: "amount", header: "Importe", align: "right", render: (x) => soles(x.amount) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader code={`${l.number} · ${l.point_name}`} description={`RUC ${l.ruc} · contrato ${l.contract_number} · período ${fecha(l.period_from)} – ${fecha(l.period_to)}.`}
        actions={<>
          <StatusBadge status={l.status} labels={ESTADO_LIQ} />
          {aprueba && l.status === "DRAFT" && <Button variant="primary" icon={CheckCircle2} onClick={() => accion({ title: `¿Aprobar ${l.number}?`, message: `Se facturará ${soles(l.net_amount)} a ${l.point_name}.`, confirmLabel: "Aprobar" },
            () => api(`/v1/csg/liquidaciones/${l.id}/aprobar`, { method: "POST" }), "Liquidación aprobada", r.recargar)}>Aprobar</Button>}
          {factura && l.status === "APPROVED" && <Button variant="primary" icon={FileText} onClick={() => setFacturar(true)}>Registrar factura</Button>}
          {(aprueba || factura) && l.status !== "VOIDED" && <Button variant="ghost" icon={Ban} onClick={() => l.status === "INVOICED" ? setAnular(true) : accion({ title: `¿Anular ${l.number}?`,
            message: "Los conteos vuelven a quedar por liquidar.", confirmLabel: "Anular", danger: true, reason: { min: 5 } },
            (m) => api(`/v1/csg/liquidaciones/${l.id}/anular`, { method: "POST", body: { reason: m } }), "Liquidación anulada", r.recargar)}>Anular</Button>}
        </>} />
      <Cifras>
        <CifraLink titulo="Vendido por el punto" valor={soles(l.gross_amount)} detalle={`${l.lines.length} líneas de conteo`} />
        <CifraLink titulo="Comisión del punto" valor={soles(l.commission_amount)} detalle={l.commission_pct ? `${numero(l.commission_pct)} % sobre lo vendido` : "Contrato a margen"} />
        <CifraLink destacada titulo="Neto a facturar" valor={soles(l.net_amount)} detalle="Precio al punto menos comisión" />
        <CifraLink titulo="Facturar hasta" valor={fecha(l.due_date)} detalle={l.light?.label} tono={l.light?.tone === "danger" ? "bad" : l.light?.tone === "warning" ? "warn" : "ok"} />
      </Cifras>
      {l.void_reason && <Alert tone="bad" title="Anulada">{l.void_reason}{l.credit_note_number ? ` · nota de crédito ${l.credit_note_number}` : ""}</Alert>}
      <DataTable columns={columnas} rows={l.lines} empty="Sin líneas." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel titulo="Factura">
          <ul className="mb-3 divide-y divide-line text-[13px]">{l.invoice_lines.map((x) => <li key={x.variant_id} className="flex justify-between gap-2 py-1.5">
            <span>{x.description}<Sub>{numero(x.qty)} × {soles(x.unit_price)}</Sub></span><span className="tabular-nums">{soles(x.total)}</span></li>)}</ul>
          <DetailList items={[
            { label: "Comprobante", value: l.invoice ? <span className="font-mono">{l.invoice.number}</span> : "Sin facturar" },
            { label: "Emitida", value: l.invoice ? fecha(l.invoice.issue_date) : fecha(l.invoiced_on) },
            { label: "Estado en SUNAT", value: l.invoice?.sunat_status ?? "—" },
            { label: "Plazo", value: <Semaforo s={l.light} /> },
          ]} />
        </Panel>
        <Panel titulo="Aprobación">
          <DetailList items={[
            { label: "Aprobó", value: l.approved_by_name ?? "Pendiente" },
            { label: "Fecha", value: fechaHora(l.approved_at) },
            { label: "Primera venta del período", value: fecha(l.first_sale_date) },
          ]} />
        </Panel>
      </div>
      {anular && <AnularFacturada id={l.id} onClose={() => setAnular(false)} onHecho={() => { setAnular(false); r.recargar(); }} />}
      {facturar && <Facturar id={l.id} hoy={op?.today ?? ""} onClose={() => setFacturar(false)} onHecho={() => { setFacturar(false); r.recargar(); }} />}
    </div>
  );
}

function Facturar({ id, hoy, onClose, onHecho }: { id: string; hoy: string; onClose: () => void; onHecho: () => void }) {
  const [n, setN] = useState("");
  const [f, setF] = useState(hoy);
  return (
    <Dialogo titulo="Registrar factura" boton="Registrar" onClose={onClose} aviso="Mientras la facturación electrónica no esté conectada, registra la factura emitida con su serie y número."
      enviar={async () => { await api(`/v1/csg/liquidaciones/${id}/facturar`, { method: "POST", body: { invoice_number: n || null, issued_on: f } }); toast.ok("Factura registrada"); onHecho(); }}>
      {(e) => <>
        <Field label="Serie y número" error={e.invoice_number}><Input value={n} onChange={(x) => setN(x.target.value)} placeholder="F001-00000052" /></Field>
        <Field label="Fecha de emisión" error={e.issued_on}><Input type="date" value={f} onChange={(x) => setF(x.target.value)} /></Field>
      </>}
    </Dialogo>
  );
}

function AnularFacturada({ id, onClose, onHecho }: { id: string; onClose: () => void; onHecho: () => void }) {
  const [m, setM] = useState("");
  const [nc, setNc] = useState("");
  return (
    <Dialogo titulo="Anular liquidación facturada" boton="Anular" onClose={onClose} aviso="Ya está facturada: se anula con la nota de crédito emitida. Los conteos vuelven a quedar por liquidar."
      enviar={async () => { await api(`/v1/csg/liquidaciones/${id}/anular`, { method: "POST", body: { reason: m, credit_note_number: nc } }); toast.ok("Liquidación anulada"); onHecho(); }}>
      {(e) => <>
        <Field label="Motivo" required error={e.reason}><Input value={m} onChange={(x) => setM(x.target.value)} /></Field>
        <Field label="Nota de crédito" required error={e.credit_note_number}><Input value={nc} onChange={(x) => setNc(x.target.value)} placeholder="FC01-00000012" /></Field>
      </>}
    </Dialogo>
  );
}
