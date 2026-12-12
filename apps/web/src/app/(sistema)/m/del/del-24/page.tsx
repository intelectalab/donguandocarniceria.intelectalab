"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PackageX } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Tabs, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, numero, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";

type Linea = { name: string; qty: number; uom: string; amount: number; motivo: string; note: string | null };
type Devolucion = {
  id: string; number: string; reported_at: string; pedido: string; ruta: string; cliente: string; lineas: Linea[]; amount: number; comment: string | null;
  status: "IN_TRANSIT" | "RECEIVED"; estado: string; con_comprobante: boolean; comprobante: string | null; nota: string | null;
  received_at: string | null; almacen: string | null; receive_note: string | null;
};
type Pantalla = {
  devoluciones: Devolucion[];
  cifras: { en_transito: number; monto_transito: number; mes: number; motivo: string | null; recibidas: number };
  motivos: { value: string; label: string }[];
  puede_recibir: boolean;
};

/** DEL-24 Devoluciones del reparto: lo que los clientes rechazaron en la entrega; se recibe en el local y, con comprobante, sale la nota de crédito. */
export default function DevolucionesDelReparto() {
  const { permite } = useSesion();
  const [datos, setDatos] = useState<Pantalla | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [estado, setEstado] = useState<"IN_TRANSIT" | "RECEIVED" | "">("IN_TRANSIT");
  const [buscar, setBuscar] = useState("");
  const [motivo, setMotivo] = useState("");
  const [ruta, setRuta] = useState("");
  const [recibir, setRecibir] = useState<Devolucion | null>(null);

  useEffect(() => {
    let vigente = true;
    api<Pantalla>("/v1/del/devoluciones").then((r) => { if (vigente) { setDatos(r); setError(""); } }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [version]);
  const cargar = useCallback(() => setVersion((n) => n + 1), []);
  const cargando = !datos && !error;

  const filas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.devoluciones ?? []).filter((x) => (!estado || x.status === estado) && (!ruta || x.ruta === ruta)
      && (!motivo || x.lineas.some((l) => l.motivo === motivo))
      && (q.length < 2 || [x.number, x.pedido, x.cliente, x.comment ?? "", ...x.lineas.map((l) => l.name)].some((s) => s.toLowerCase().includes(q))));
  }, [datos, estado, ruta, motivo, buscar]);
  const pag = usePaginaLocal(filas, `${estado}|${ruta}|${motivo}|${buscar}`, 25);
  const rutas = [...new Set((datos?.devoluciones ?? []).map((x) => x.ruta))].sort().map((r) => ({ value: r, label: r }));
  const cuenta = (s: string) => (datos?.devoluciones ?? []).filter((x) => !s || x.status === s).length;

  const columnas: Column<Devolucion>[] = [
    { key: "reported_at", header: "Fecha", render: (x) => <span className="text-[12.5px] whitespace-nowrap">{fechaHora(x.reported_at)}</span> },
    { key: "pedido", header: "Pedido", cardTitle: true, render: (x) => <div><p className="font-mono font-semibold text-ink">{x.pedido}</p><p className="text-[11.5px] text-muted">Ruta {x.ruta}</p></div> },
    { key: "cliente", header: "Cliente", render: (x) => <span className="text-[12.5px]">{x.cliente}</span> },
    { key: "lineas", header: "Qué devolvió", render: (x) => (
      <ul className="grid gap-0.5 text-[12.5px]">
        {x.lineas.map((l, i) => <li key={i}>{l.name} {numero(l.qty, l.uom === "kg" ? 3 : 0)} {l.uom} <span className="text-muted">({l.motivo}{l.note ? ` · ${l.note}` : ""})</span></li>)}
      </ul>
    ) },
    { key: "comment", header: "Comentario", hideOnMobile: true, render: (x) => <span className="text-[12.5px] text-muted">{x.comment ?? "—"}</span> },
    { key: "amount", header: "Monto", align: "right", render: (x) => <span className="tabular-nums font-semibold">{soles(x.amount)}</span> },
    { key: "status", header: "Estado", render: (x) => x.status === "RECEIVED" ? (
      <div className="grid gap-0.5"><span><Badge tone="ok">{x.nota ? `Recibida · nota ${x.nota}` : "Recibida"}</Badge></span>
        <span className="text-[11px] text-muted">{x.almacen ?? ""}{x.received_at ? ` · ${fechaHora(x.received_at)}` : ""}</span></div>
    ) : <Badge tone="warn">En tránsito</Badge> },
    ...(datos?.puede_recibir && permite("POST", "/v1/del/devoluciones/x/recibir") ? [{ key: "acciones", header: "", align: "right" as const, render: (x: Devolucion) => x.status === "IN_TRANSIT"
      ? <Button size="sm" variant="primary" onClick={() => setRecibir(x)}>{x.con_comprobante ? "Recibir y emitir nota de crédito" : "Recibir en almacén"}</Button> : null }] : []),
  ];

  const c = datos?.cifras;
  return (
    <div className="space-y-5">
      <PageHeader description="Lo que los clientes rechazaron en la entrega: recíbelo en el local para que entre al almacén de devoluciones y, si ya había comprobante, se emita la nota de crédito (devolución por ítem)." />
      {error && <Alert tone="bad">{error}</Alert>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="En tránsito" icono={PackageX} destacada valor={cargando ? undefined : numero(c?.en_transito)} detalle={c?.en_transito ? `${soles(c.monto_transito)} por recibir` : "Nada por recibir"} />
        <Cifra titulo="Devuelto este mes" valor={cargando ? undefined : soles(c?.mes)} detalle="Rechazos en la entrega" />
        <Cifra titulo="Motivo más frecuente" valor={cargando ? undefined : c?.motivo ?? "—"} detalle="Por monto devuelto" />
        <Cifra titulo="Recibidas" valor={cargando ? undefined : numero(c?.recibidas)} detalle="Con su nota de crédito si había comprobante" />
      </div>
      <Tabs value={estado} onChange={setEstado} tabs={[
        { key: "IN_TRANSIT", label: "En tránsito", count: datos ? cuenta("IN_TRANSIT") : undefined },
        { key: "RECEIVED", label: "Recibidas", count: datos ? cuenta("RECEIVED") : undefined },
        { key: "", label: "Todas", count: datos ? cuenta("") : undefined },
      ]} />
      <DataTable columns={columnas} rows={pag.filas} pagination={pag.props} rowKey={(x) => x.id} loading={cargando}
        empty={datos?.devoluciones.length ? "Ninguna devolución con estos filtros." : "Sin devoluciones."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente o producto…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Motivo" ancho={230} value={motivo} onChange={setMotivo} options={(datos?.motivos ?? []).map((m) => ({ value: m.label, label: m.label }))} />
          <FiltroSelect etiqueta="Ruta" todos="todas" ancho={170} value={ruta} onChange={setRuta} options={rutas} />
        </>} />
      {recibir && <Recibir d={recibir} onClose={() => setRecibir(null)} onListo={() => { setRecibir(null); cargar(); }} />}
    </div>
  );
}

function Recibir({ d, onClose, onListo }: { d: Devolucion; onClose: () => void; onListo: () => void }) {
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function confirmar() {
    setEnviando(true); setError("");
    try {
      const r = await api<{ credit_note: string | null; almacen: string }>(`/v1/del/devoluciones/${d.id}/recibir`, { method: "POST", body: { note: nota.trim() || null } });
      toast.ok(r.credit_note ? `Recibido en ${r.almacen} · nota de crédito ${r.credit_note}` : `Recibido en ${r.almacen}`);
      onListo();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!enviando} title={`Recibir devolución · ${d.pedido}`} description={`${d.cliente} · ${soles(d.amount)}`}
      footer={<><Button onClick={onClose} disabled={enviando}>Cancelar</Button><Button variant="primary" loading={enviando} onClick={() => void confirmar()}>{d.con_comprobante ? "Recibir y emitir nota de crédito" : "Recibir en almacén"}</Button></>}>
      <div className="grid gap-4">
        <ul className="grid gap-1 rounded-lg bg-surface-2 p-3 text-[13px]">
          {d.lineas.map((l, i) => <li key={i} className="flex justify-between gap-3"><span>{l.name} {numero(l.qty, l.uom === "kg" ? 3 : 0)} {l.uom} <span className="text-muted">({l.motivo})</span></span><b className="tabular-nums">{soles(l.amount)}</b></li>)}
        </ul>
        <p className="text-[13px] text-muted">
          Entra al almacén de devoluciones del local.{d.con_comprobante ? " Como el pedido ya tiene comprobante, se emite la nota de crédito por lo devuelto y se envía a SUNAT." : " El pedido aún no tiene comprobante: no se emite nota de crédito."}
        </p>
        {error && <Alert tone="bad">{error}</Alert>}
        <Field label="Nota (opcional)"><Input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={255} placeholder="Estado en que llegó, bolsa, quién la entregó…" /></Field>
      </div>
    </Modal>
  );
}
