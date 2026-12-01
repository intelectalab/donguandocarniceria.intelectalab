"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Tabs, Textarea, toast, type Column } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { fecha, fechaHora, numero, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";

type PedidoPV = {
  id: string; number: string; delivery_date: string | null; cliente: string; vendedor: string; medio: string; total: number; pagado: number; por_validar: number;
  rechazado: boolean; motivo: string | null; rechazado_por: string | null; rechazado_at: string | null; puede: boolean;
};
type CobroPV = { id: string; number: string; paid_at: string; pedido: string; cliente: string; medio: string; reference: string | null; amount: number; repartidor: string; vendedor: string };
type Validado = { id: string; number: string; cliente: string; reference: string | null; amount: number; por: string | null; at: string; note: string | null };
type Pantalla = {
  activa: boolean; supervisa: boolean; pedidos: PedidoPV[]; cobros: CobroPV[]; validados: Validado[];
  cifras: { pedidos: number; rechazados: number; monto: number; cobros: number; monto_cobros: number; rechazados_hoy: number };
};

function coincide(q: string, ...xs: (string | null)[]) {
  return q.length < 2 || xs.some((x) => (x ?? "").toLowerCase().includes(q));
}

/** DEL-23 Pagos por validar: pagos a la cuenta de la empresa (transferencia, Yape, Plin) que se validan con el número de operación. */
export default function PagosPorValidar() {
  const [datos, setDatos] = useState<Pantalla | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [vista, setVista] = useState<"pedidos" | "cobros" | "validados">("pedidos");
  const [buscar, setBuscar] = useState("");
  const [medio, setMedio] = useState("");
  const [estado, setEstado] = useState("");
  const [validar, setValidar] = useState<PedidoPV | null>(null);
  const [rechazar, setRechazar] = useState<PedidoPV | null>(null);
  const [revertir, setRevertir] = useState<CobroPV | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    api<Pantalla>("/v1/del/pagos").then((r) => { if (vigente) { setDatos(r); setError(""); } }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [version]);
  const cargar = useCallback(() => setVersion((n) => n + 1), []);
  const cargando = !datos && !error;
  const q = buscar.trim().toLowerCase();

  const pedidos = useMemo(() => (datos?.pedidos ?? []).filter((o) => (!medio || o.medio === medio) && (!estado || (estado === "REJECTED") === o.rechazado)
    && coincide(q, o.number, o.cliente, o.vendedor)), [datos, medio, estado, q]);
  const cobros = useMemo(() => (datos?.cobros ?? []).filter((p) => (!medio || p.medio === medio) && coincide(q, p.number, p.pedido, p.cliente, p.reference, p.repartidor)), [datos, medio, q]);
  const validados = useMemo(() => (datos?.validados ?? []).filter((o) => coincide(q, o.number, o.cliente, o.reference, o.por)), [datos, q]);
  const clave = `${vista}|${buscar}|${medio}|${estado}`;
  const pagP = usePaginaLocal(pedidos, clave, 25);
  const pagC = usePaginaLocal(cobros, clave, 25);
  const pagV = usePaginaLocal(validados, clave, 25);
  const medios = [...new Set([...(datos?.pedidos ?? []).map((o) => o.medio), ...(datos?.cobros ?? []).map((p) => p.medio)])].sort().map((m) => ({ value: m, label: m }));

  async function llego(p: CobroPV) {
    setOcupado(p.id);
    try {
      await api(`/v1/del/pagos/cobros/${p.id}/revisar`, { method: "POST", body: { llego: true } });
      toast.ok(`${p.number} validado`);
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  const colPedidos: Column<PedidoPV>[] = [
    { key: "number", header: "Pedido", cardTitle: true, render: (o) => <span className="font-mono font-semibold text-ink">{o.number}</span> },
    { key: "delivery_date", header: "Entrega", render: (o) => <span className="text-[12.5px]">{o.delivery_date ? fecha(o.delivery_date) : "—"}</span> },
    { key: "cliente", header: "Cliente", render: (o) => <span className="text-[12.5px]">{o.cliente}</span> },
    { key: "vendedor", header: "Vendedor", hideOnMobile: true, render: (o) => <span className="text-[12.5px]">{o.vendedor}</span> },
    { key: "medio", header: "Medio", render: (o) => <span className="text-[12.5px]">{o.medio}</span> },
    { key: "por_validar", header: "Por validar", align: "right", render: (o) => <span className="tabular-nums font-semibold">{soles(o.por_validar)}</span> },
    { key: "estado", header: "Estado", render: (o) => o.rechazado
      ? <div className="grid gap-0.5"><span><Badge tone="bad">Rechazado</Badge></span><span className="max-w-[220px] text-[11.5px] text-bad">{o.motivo}</span>
        {o.rechazado_por && <span className="text-[11px] text-muted">{o.rechazado_por}{o.rechazado_at ? ` · ${fechaHora(o.rechazado_at)}` : ""}</span>}</div>
      : <Badge tone="warn">Por validar</Badge> },
    { key: "acciones", header: "", align: "right", render: (o) => o.puede ? (
      <span className="flex justify-end gap-1.5">
        <Button size="sm" variant="primary" onClick={() => setValidar(o)}>Validar</Button>
        {!o.rechazado && <Button size="sm" variant="ghost" onClick={() => setRechazar(o)}>No llegó</Button>}
      </span>
    ) : null },
  ];
  const colCobros: Column<CobroPV>[] = [
    { key: "number", header: "Cobro", cardTitle: true, render: (p) => <span className="font-mono font-semibold text-ink">{p.number}</span> },
    { key: "paid_at", header: "Hora", render: (p) => <span className="text-[12.5px] whitespace-nowrap">{fechaHora(p.paid_at)}</span> },
    { key: "pedido", header: "Pedido", render: (p) => <span className="font-mono text-[12.5px]">{p.pedido}</span> },
    { key: "cliente", header: "Cliente", render: (p) => <span className="text-[12.5px]">{p.cliente}</span> },
    { key: "repartidor", header: "Cobró", hideOnMobile: true, render: (p) => <span className="text-[12.5px]">{p.repartidor}</span> },
    { key: "medio", header: "Medio", render: (p) => <span className="text-[12.5px]">{p.medio}</span> },
    { key: "reference", header: "Operación", render: (p) => <span className="font-mono text-[12.5px]">{p.reference ?? "—"}</span> },
    { key: "amount", header: "Monto", align: "right", render: (p) => <span className="tabular-nums font-semibold">{soles(p.amount)}</span> },
    { key: "acciones", header: "", align: "right", render: (p) => (
      <span className="flex justify-end gap-1.5">
        <Button size="sm" variant="primary" loading={ocupado === p.id} onClick={() => llego(p)}>Llegó</Button>
        <Button size="sm" variant="ghost" disabled={ocupado === p.id} onClick={() => setRevertir(p)}>No llegó</Button>
      </span>
    ) },
  ];
  const colValidados: Column<Validado>[] = [
    { key: "number", header: "Pedido", cardTitle: true, render: (o) => <span className="font-mono font-semibold text-ink">{o.number}</span> },
    { key: "cliente", header: "Cliente", render: (o) => <span className="text-[12.5px]">{o.cliente}</span> },
    { key: "reference", header: "Operación", render: (o) => <span className="font-mono text-[12.5px]">{o.reference ?? "—"}</span> },
    { key: "amount", header: "Monto", align: "right", render: (o) => <span className="tabular-nums">{soles(o.amount)}</span> },
    { key: "por", header: "Validó", render: (o) => <div><p className="text-[12.5px]">{o.por ?? "—"}</p>{o.note && <p className="text-[11.5px] text-muted">{o.note}</p>}</div> },
    { key: "at", header: "Cuándo", render: (o) => <span className="text-[12.5px] whitespace-nowrap">{fechaHora(o.at)}</span> },
  ];

  const c = datos?.cifras;
  return (
    <div className="space-y-5">
      <PageHeader description={datos && !datos.supervisa
        ? "Tus pedidos pagados a la cuenta de la empresa: valida el número de operación antes de que salgan a reparto y revisa lo que cobró el repartidor."
        : "Pagos a la cuenta de la empresa que se validan con el número de operación: las transferencias y depósitos antes de despachar (la ruta no sale sin validarlos) y el Yape o Plin que el repartidor cobró en la entrega."} />
      {error && <Alert tone="bad">{error}</Alert>}
      {datos && !datos.activa && <Alert tone="info">La validación del vendedor está desactivada en los parámetros de la empresa: los pedidos salen a reparto sin validar el pago.</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Pedidos por validar" icono={BadgeCheck} destacada valor={cargando ? undefined : numero(c?.pedidos)} detalle={c?.rechazados ? `${numero(c.rechazados)} rechazados esperan` : "Antes del despacho"} />
        <Cifra titulo="Monto por validar" tono={c?.monto ? "warn" : undefined} valor={cargando ? undefined : soles(c?.monto)} detalle="Pendiente de los pedidos" />
        <Cifra titulo="Cobros de entrega por revisar" tono={c?.cobros ? "warn" : undefined} valor={cargando ? undefined : numero(c?.cobros)} detalle={c?.cobros ? soles(c.monto_cobros) : "Yape o Plin cobrados en la puerta"} />
        <Cifra titulo="Rechazados hoy" tono={c?.rechazados_hoy ? "bad" : undefined} valor={cargando ? undefined : numero(c?.rechazados_hoy)} detalle="No llegó o no cuadra" />
      </div>

      <Tabs value={vista} onChange={setVista} tabs={[
        { key: "pedidos", label: "Antes del despacho", count: datos?.pedidos.length },
        { key: "cobros", label: "Cobrados en la entrega", count: datos?.cobros.length },
        { key: "validados", label: "Validados", count: datos?.validados.length },
      ]} />

      {vista === "pedidos" && (
        <DataTable columns={colPedidos} rows={pagP.filas} pagination={pagP.props} rowKey={(o) => o.id} loading={cargando}
          empty={datos?.pedidos.length ? "Ningún pedido con estos filtros." : "No hay pagos por validar."}
          search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente o vendedor…" }}
          toolbar={<>
            <FiltroSelect etiqueta="Medio" ancho={190} value={medio} onChange={setMedio} options={medios} />
            <FiltroSelect etiqueta="Estado" ancho={170} value={estado} onChange={setEstado} options={[{ value: "PENDING", label: "Por validar" }, { value: "REJECTED", label: "Rechazados" }]} />
          </>} />
      )}
      {vista === "cobros" && (
        <DataTable columns={colCobros} rows={pagC.filas} pagination={pagC.props} rowKey={(p) => p.id} loading={cargando}
          empty={datos?.cobros.length ? "Ningún cobro con estos filtros." : "No hay cobros de entrega por revisar."}
          search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar cobro, pedido, cliente u operación…" }}
          toolbar={<FiltroSelect etiqueta="Medio" ancho={190} value={medio} onChange={setMedio} options={medios} />} />
      )}
      {vista === "validados" && (
        <DataTable columns={colValidados} rows={pagV.filas} pagination={pagV.props} rowKey={(o) => o.id} loading={cargando}
          empty={datos?.validados.length ? "Ninguno coincide." : "Aún no hay pagos validados."}
          search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente, operación o quién validó…" }} />
      )}

      {validar && <Validar pedido={validar} onClose={() => setValidar(null)} onListo={() => { setValidar(null); cargar(); }} />}
      {rechazar && <Motivo titulo={`No validar el pago · ${rechazar.number}`} texto="El pedido no sale a reparto hasta validar el pago; avisamos a coordinación." boton="No validar"
        url={`/v1/del/pagos/pedidos/${rechazar.id}/rechazar`} cuerpo={(reason) => ({ reason })} ok="Avisamos a coordinación: el pedido no sale hasta validar el pago."
        onClose={() => setRechazar(null)} onListo={() => { setRechazar(null); cargar(); }} />}
      {revertir && <Motivo titulo={`El cobro ${revertir.number} no llegó`} texto="El cobro se revierte, el pedido vuelve a quedar con saldo y cobranza recibe el aviso." boton="Revertir cobro"
        url={`/v1/del/pagos/cobros/${revertir.id}/revisar`} cuerpo={(reason) => ({ llego: false, reason })} ok="Cobro revertido y cobranza avisada."
        onClose={() => setRevertir(null)} onListo={() => { setRevertir(null); cargar(); }} />}
    </div>
  );
}

function Validar({ pedido, onClose, onListo }: { pedido: PedidoPV; onClose: () => void; onListo: () => void }) {
  const [v, setV] = useState({ reference: "", amount: String(pedido.por_validar), note: "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setGuardando(true); setError(""); setErrores({});
    try {
      await api(`/v1/del/pagos/pedidos/${pedido.id}/validar`, { method: "POST", body: { reference: v.reference.trim(), amount: Number(v.amount), note: v.note.trim() || null } });
      toast.ok(`Pago de ${pedido.number} validado: ya puede salir a reparto.`);
      onListo();
    } catch (e) {
      const porCampo = erroresDe(e);
      setErrores(porCampo);
      if (!Object.keys(porCampo).length) setError(mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title={`Validar pago · ${pedido.number}`}
      description={`${pedido.cliente} · ${pedido.medio} · pendiente ${soles(pedido.por_validar)}`}
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" loading={guardando} onClick={guardar}>Validar pago</Button></>}>
      <div className="grid gap-4">
        <p className="text-[13px] text-muted">Revisa en la app del banco o en el Yape/Plin de la empresa que el abono llegó. Un número de operación no se usa dos veces y el monto no puede ser menor a lo pendiente.</p>
        {error && <Alert tone="bad">{error}</Alert>}
        <Field label="Número de operación" required error={errores.reference}>
          <Input value={v.reference} onChange={(e) => setV((x) => ({ ...x, reference: e.target.value }))} maxLength={40} className="font-mono" placeholder="N.° de operación" />
        </Field>
        <Field label="Monto recibido" required error={errores.amount}>
          <Input type="number" min={0} step="0.01" value={v.amount} onChange={(e) => setV((x) => ({ ...x, amount: e.target.value }))} />
        </Field>
        <Field label="Nota (opcional)" error={errores.note}>
          <Input value={v.note} onChange={(e) => setV((x) => ({ ...x, note: e.target.value }))} maxLength={255} placeholder="Cuenta o banco donde llegó…" />
        </Field>
      </div>
    </Modal>
  );
}

function Motivo({ titulo, texto, boton, url, cuerpo, ok, onClose, onListo }: {
  titulo: string; texto: string; boton: string; url: string; cuerpo: (reason: string) => Record<string, unknown>; ok: string; onClose: () => void; onListo: () => void;
}) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setEnviando(true); setError("");
    try {
      await api(url, { method: "POST", body: cuerpo(motivo.trim()) });
      toast.ok(ok);
      onListo();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!enviando} title={titulo}
      footer={<><Button onClick={onClose} disabled={enviando}>Cancelar</Button><Button variant="danger" loading={enviando} disabled={motivo.trim().length < 5} onClick={enviar}>{boton}</Button></>}>
      <div className="grid gap-4">
        <p className="text-[13px] text-muted">{texto}</p>
        {error && <Alert tone="bad">{error}</Alert>}
        <Field label="Motivo" required hint="Al menos 5 letras.">
          <Textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} placeholder="No llegó, monto distinto, voucher dudoso…" />
        </Field>
      </div>
    </Modal>
  );
}
