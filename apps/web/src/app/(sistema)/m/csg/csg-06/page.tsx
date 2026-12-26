"use client";

import { useEffect, useState } from "react";
import { FileCheck2, Plus, Send, Trash2, Truck, XCircle } from "lucide-react";
import { Alert, Badge, Button, DataTable, Field, Input, Modal, PageHeader, Select, StatusBadge, Textarea, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, numero, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { FiltroSelect, Panel, Sub, accion, num, opcionesDe, qs, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { Dialogo } from "@/modulos/cat/Dialogo";
import { ESTADO_ENTREGA, type Opciones } from "@/modulos/csg/tipos";

type Entrega = { id: string; number: string; point_id: string; point_name: string; delivery_date: string; status: string; total: string; units: string; gre: string | null;
  gre_series: string | null; gre_number: number | null; received_by_name: string | null; void_reason: string | null; override_max_reason: string | null };
type Detalle = Entrega & { contract_number: string; from_warehouse_name: string; created_by_name: string;
  lines: { id: string; variant_name: string; sku: string; lot_code: string | null; expiry_date: string | null; qty: string; unit_price: string; amount: string }[] };
type Producto = { variant_id: string; variant_name: string; sku: string; consignor_price: string; max_qty: string; active: boolean; stock_qty: number };
type Lotes = { warehouse_name: string; allowed: boolean; unit_price: string | null; max_qty: string | null; at_point: number; requires_lot?: boolean; free_without_lot?: number;
  lots: { lot_id: string; code: string; expiry_date: string; free: number; days_left: number; eligible: boolean }[] };
type Linea = { variant_id: string; lot_id: string; qty: string };

/** CSG-06 Nueva entrega a consignación: productos del contrato, lotes FEFO con vida útil mínima, tope por punto y guía de remisión. */
export default function Entregas() {
  const { puede } = useSesion();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [punto, setPunto] = useState("");
  const [estado, setEstado] = useState("");
  const [abrir, setAbrir] = useState(false);
  const [ver, setVer] = useState<string | null>(null);
  useAlAbrir((p) => { if (p.get("punto")) { setPunto(p.get("punto")!); setAbrir(true); } });
  const r = useDatos<{ data: Entrega[] }>(`/v1/csg/entregas${qs({ point_id: punto, status: estado, per_page: 50 })}`);
  const crea = Boolean(op?.can["csg.delivery.dispatch"] || op?.can["csg.point.manage"]) && puede("CSG", "L");

  const columnas: Column<Entrega>[] = [
    { key: "number", header: "Entrega", cardTitle: true, render: (e) => <div><p className="font-mono font-semibold">{e.number}</p><Sub>{e.point_name}</Sub></div> },
    { key: "delivery_date", header: "Fecha", render: (e) => fecha(e.delivery_date) },
    { key: "status", header: "Estado", render: (e) => <StatusBadge status={e.status} labels={ESTADO_ENTREGA} /> },
    { key: "units", header: "Unidades", align: "right", render: (e) => numero(e.units) },
    { key: "total", header: "Valor", align: "right", render: (e) => soles(e.total) },
    { key: "gre", header: "Guía", render: (e) => e.gre ? <span className="font-mono">{e.gre}</span> : e.status === "DRAFT" ? <Badge tone="warn">Sin guía</Badge> : "—" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="La mercadería sale del local con su guía de remisión (motivo 05, consignación) y entra al almacén del punto. Se eligen lotes por vencimiento con la vida útil mínima."
        actions={crea && <Button variant="primary" icon={Plus} disabled={!op} onClick={() => setAbrir(true)}>Nueva entrega</Button>} />
      <DataTable columns={columnas} rows={r.datos?.data ?? []} loading={r.cargando} error={r.error} onRetry={r.recargar} empty="No hay entregas." onRowClick={(e) => setVer(e.id)}
        toolbar={<>
          <FiltroSelect label="Punto" value={punto} onChange={setPunto} options={(op?.points ?? []).map((p) => ({ value: p.id, label: p.point_name }))} ancho="sm:w-[220px]" />
          <FiltroSelect label="Estado" value={estado} onChange={setEstado} options={opcionesDe(ESTADO_ENTREGA)} />
        </>} />
      {abrir && op && <NuevaEntrega op={op} punto={punto} onClose={() => setAbrir(false)} onCreada={(id) => { setAbrir(false); r.recargar(); setVer(id); }} />}
      {ver && op && <VerEntrega id={ver} op={op} onClose={() => setVer(null)} onCambio={r.recargar} />}
    </div>
  );
}

function NuevaEntrega({ op, punto, onClose, onCreada }: { op: Opciones; punto: string; onClose: () => void; onCreada: (id: string) => void }) {
  const [pid, setPid] = useState(punto);
  const [fechaE, setFechaE] = useState(op.today);
  const [lineas, setLineas] = useState<Linea[]>([{ variant_id: "", lot_id: "", qty: "" }]);
  const [motivo, setMotivo] = useState("");
  const ficha = useDatos<{ contract: { id: string } | null; overdue_days: number }>(pid ? `/v1/csg/puntos/${pid}` : null);
  const prods = useDatos<{ data: Producto[] }>(ficha.datos?.contract ? `/v1/csg/contratos/${ficha.datos.contract.id}/productos` : null);
  const [lotes, setLotes] = useState<Record<string, Lotes>>({});
  const permitidos = (prods.datos?.data ?? []).filter((p) => p.active);

  useEffect(() => {
    let vigente = true;
    for (const v of new Set(lineas.map((l) => l.variant_id).filter(Boolean))) {
      const clave = `${pid}|${v}|${fechaE}`;
      if (lotes[clave]) continue;
      api<Lotes>(`/v1/csg/entregas/lotes${qs({ point_id: pid, variant_id: v, delivery_date: fechaE })}`).then((x) => vigente && setLotes((o) => ({ ...o, [clave]: x }))).catch(() => {});
    }
    return () => { vigente = false; };
  }, [lineas, pid, fechaE, lotes]);

  const infoDe = (v: string) => lotes[`${pid}|${v}|${fechaE}`];
  const excede = lineas.some((l) => { const i = infoDe(l.variant_id); return i && i.max_qty != null && i.at_point + Number(l.qty || 0) > Number(i.max_qty); });
  const total = lineas.reduce((a, l) => a + Number(l.qty || 0) * Number(infoDe(l.variant_id)?.unit_price ?? 0), 0);
  const set = (i: number, k: keyof Linea, v: string) => setLineas(lineas.map((l, j) => (j === i ? { ...l, [k]: v, ...(k === "variant_id" ? { lot_id: "" } : {}) } : l)));

  return (
    <Dialogo titulo="Nueva entrega a consignación" boton="Guardar borrador" onClose={onClose}
      enviar={async () => {
        const x = await api<{ id: string }>("/v1/csg/entregas", { method: "POST", body: { point_id: pid, delivery_date: fechaE, override_max_reason: excede ? motivo : null,
          lines: lineas.filter((l) => l.variant_id).map((l) => ({ variant_id: l.variant_id, lot_id: l.lot_id || null, qty: num(l.qty) ?? 0 })) } });
        toast.ok("Entrega guardada. Falta la guía para despacharla.");
        onCreada(x.id);
      }}>
      {(e) => <>
        <Field label="Punto" required error={e.point_id}>
          <Select value={pid} onChange={(x) => { setPid(x.target.value); setLineas([{ variant_id: "", lot_id: "", qty: "" }]); }} placeholder="Elige el punto"
            options={op.points.filter((p) => p.status === "ACTIVE").map((p) => ({ value: p.id, label: p.point_name }))} />
        </Field>
        <Field label="Fecha de entrega" required error={e.delivery_date}><Input type="date" value={fechaE} onChange={(x) => setFechaE(x.target.value)} /></Field>
        {pid && ficha.datos && !ficha.datos.contract && <div className="sm:col-span-2"><Alert tone="bad">El punto no tiene contrato vigente: no se le puede entregar.</Alert></div>}
        {ficha.datos && ficha.datos.overdue_days > op.params.block_overdue_days && <div className="sm:col-span-2"><Alert tone="bad">El cliente tiene {ficha.datos.overdue_days} días de mora: no se le entrega hasta que pague.</Alert></div>}
        <div className="space-y-3 sm:col-span-2">
          {lineas.map((l, i) => {
            const info = infoDe(l.variant_id);
            return (
              <div key={i} className="rounded-lg border border-line p-3">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_90px_auto]">
                  <Select aria-label="Producto" value={l.variant_id} onChange={(x) => set(i, "variant_id", x.target.value)} placeholder="Producto del contrato"
                    options={permitidos.map((p) => ({ value: p.variant_id, label: `${p.variant_name} · ${soles(p.consignor_price)}` }))} />
                  <Select aria-label="Lote" value={l.lot_id} onChange={(x) => set(i, "lot_id", x.target.value)} placeholder="Lote por vencimiento (automático)" disabled={!info}
                    options={(info?.lots ?? []).map((t) => ({ value: t.lot_id, disabled: !t.eligible, label: `${t.code} · vence ${fecha(t.expiry_date)} · ${numero(t.free)} libres${t.eligible ? "" : " · poca vida útil"}` }))} />
                  <Input aria-label="Cantidad" inputMode="numeric" value={l.qty} onChange={(x) => set(i, "qty", x.target.value)} placeholder="Cant." />
                  <Button variant="ghost" icon={Trash2} aria-label="Quitar línea" onClick={() => setLineas(lineas.length > 1 ? lineas.filter((_, j) => j !== i) : [{ variant_id: "", lot_id: "", qty: "" }])} />
                </div>
                {info && <p className="mt-1.5 text-[13.5px] text-muted">Sale de {info.warehouse_name}. En el punto hay {numero(info.at_point)} de un máximo de {numero(info.max_qty)}.
                  {!info.requires_lot && (info.free_without_lot ?? 0) > 0 && <> Sin lote: {numero(info.free_without_lot ?? 0)} libres.</>}
                  {info.requires_lot !== false && info.lots.every((t) => !t.eligible) && <span className="text-bad"> Ningún lote cumple los {op.params.min_shelf_days} días de vida útil.</span>}
                  {info.requires_lot === false && !info.lots.some((t) => t.eligible) && !(info.free_without_lot ?? 0) && <span className="text-bad"> No hay stock libre en {info.warehouse_name}.</span>}</p>}
              </div>
            );
          })}
          <div className="flex items-center justify-between">
            <Button size="sm" icon={Plus} disabled={!permitidos.length} onClick={() => setLineas([...lineas, { variant_id: "", lot_id: "", qty: "" }])}>Agregar producto</Button>
            <p className="text-[13.5px]">Valor a precio al punto: <strong>{soles(total)}</strong></p>
          </div>
          {e.lines && <p className="text-[13px] text-bad">{e.lines}</p>}
        </div>
        {excede && <Field label="Motivo para superar el máximo" required error={e.override_max_reason} className="sm:col-span-2" hint="Una o más líneas dejan al punto sobre su máximo; requiere permiso.">
          <Textarea rows={2} value={motivo} onChange={(x) => setMotivo(x.target.value)} />
        </Field>}
      </>}
    </Dialogo>
  );
}

function VerEntrega({ id, op, onClose, onCambio }: { id: string; op: Opciones; onClose: () => void; onCambio: () => void }) {
  const r = useDatos<Detalle>(`/v1/csg/entregas/${id}`);
  const [guia, setGuia] = useState("");
  const [recibe, setRecibe] = useState("");
  const [enviando, setEnviando] = useState(false);
  const e = r.datos;
  const despacha = Boolean(op.can["csg.delivery.dispatch"]);
  const hecho = () => { r.recargar(); onCambio(); };

  async function hacer(url: string, body: object, ok: string) {
    setEnviando(true);
    try { await api(url, { method: "POST", body }); toast.ok(ok); hecho(); } catch (x) { toast.error(mensajeDe(x)); } finally { setEnviando(false); }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={e ? `Entrega ${e.number}` : "Entrega"} description={e ? `${e.point_name} · contrato ${e.contract_number}` : undefined}>
      {!e ? <p className="text-sm text-muted">Cargando…</p> : <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2"><StatusBadge status={e.status} labels={ESTADO_ENTREGA} />
          <span className="text-[13px] text-muted">{fecha(e.delivery_date)} · sale de {e.from_warehouse_name} · preparó {e.created_by_name}</span></div>
        <table className="w-full text-[13px]"><thead><tr className="text-left text-muted"><th className="py-1">Producto</th><th>Lote</th><th className="text-right">Cant.</th><th className="text-right">Importe</th></tr></thead>
          <tbody>{e.lines.map((l) => <tr key={l.id} className="border-t border-line"><td className="py-1.5">{l.variant_name}<Sub>{l.sku}</Sub></td><td>{l.lot_code ?? "Sin lote"}{l.expiry_date && <Sub>vence {fecha(l.expiry_date)}</Sub>}</td>
            <td className="text-right tabular-nums">{numero(l.qty)}</td><td className="text-right tabular-nums">{soles(l.amount)}</td></tr>)}</tbody>
          <tfoot><tr className="border-t border-line font-semibold"><td colSpan={3} className="py-1.5">Total</td><td className="text-right">{soles(e.total)}</td></tr></tfoot></table>
        {e.override_max_reason && <Alert tone="warn">Supera el máximo del punto: {e.override_max_reason}</Alert>}
        {e.void_reason && <Alert tone="bad">Anulada: {e.void_reason}</Alert>}
        {e.status === "DRAFT" && despacha && <Panel titulo={e.gre ? `Guía ${e.gre}` : "1. Guía de remisión"}>
          {!e.gre ? <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Field label="Serie y número de la guía emitida" hint={`Motivo de traslado ${op.params.gre_reason} (consignación).`}><Input value={guia} onChange={(x) => setGuia(x.target.value)} placeholder="T001-00000031" /></Field>
            <Button icon={FileCheck2} loading={enviando} onClick={() => hacer(`/v1/csg/entregas/${id}/guia`, { guide_number: guia, transfer_reason: op.params.gre_reason }, "Guía registrada")}>Registrar guía</Button>
          </div> : <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Field label="Recibe en el punto"><Input value={recibe} onChange={(x) => setRecibe(x.target.value)} placeholder="Nombre de quien recibe" /></Field>
            <Button variant="primary" icon={Truck} loading={enviando} onClick={() => hacer(`/v1/csg/entregas/${id}/despachar`, { received_by_name: recibe || null }, "Entrega despachada: el stock ya está en el punto")}>Despachar</Button>
          </div>}
        </Panel>}
        {e.status === "DISPATCHED" && <p className="text-[13px]"><Send size={14} className="mr-1 inline" />Despachada con la guía <span className="font-mono">{e.gre}</span>{e.received_by_name ? `, recibió ${e.received_by_name}` : ""}.</p>}
        {e.status === "DRAFT" && <div className="flex justify-end"><Button variant="ghost" icon={XCircle} onClick={() => accion({ title: `¿Anular la entrega ${e.number}?`, confirmLabel: "Anular", danger: true, reason: { min: 5 } },
          (m) => api(`/v1/csg/entregas/${id}/anular`, { method: "POST", body: { reason: m } }), "Entrega anulada", hecho)}>Anular</Button></div>}
      </div>}
    </Modal>
  );
}
