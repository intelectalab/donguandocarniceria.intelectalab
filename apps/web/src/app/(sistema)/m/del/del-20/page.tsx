"use client";

import { useMemo, useState } from "react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroFecha, Input, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { Vacio, VerArchivo, hoyLima, useDatos, useOpciones } from "@/modulos/del/comunes";
import { APOYO, DERIVACION, NIVEL, lista, type Opciones } from "@/modulos/del/tipos";

type RutaRiesgo = { id: string; code: string; repartidor: string | null; riesgo: { abiertas: number; atraso_min: number; nivel: string } };
type Apoyo = {
  id: string; number: string; route_id: string; ruta: string; reason: string; late_min: number | null; status: string; pedido_por: string | null; requested_at: string;
  ruta_apoyo: string | null; resuelto_por: string | null; resolved_at: string | null; note: string | null; paradas: { id: string; seq: number; status: string }[];
};
type Derivacion = {
  id: string; number: string; ruta: string; pedido: string; cliente: string | null; courier_name: string; courier_phone: string | null; plate: string; shipping_cost: number;
  cod_pending: number; status: string; note: string | null; handed_at: string; closed_at: string | null; cerrado_por: string | null;
  photo_courier: string | null; photo_plate: string | null; photo_product: string | null;
};
type Datos = { rutas: RutaRiesgo[]; pedidos: Apoyo[]; derivaciones: Derivacion[] };
type TabKey = "riesgo" | "apoyos" | "derivaciones";

/** Apoyo entre rutas y derivación a motorizado externo: la coordinación asigna otra ruta, autoriza un externo o rechaza. */
export default function ApoyoPage() {
  const { can } = useSesion();
  const op = useOpciones();
  const [fecha, setFecha] = useState(hoyLima());
  const [tab, setTab] = useState<TabKey>("riesgo");
  const [buscar, setBuscar] = useState("");
  const { datos, error, cargando, recargar } = useDatos<Datos>(`/v1/del/apoyos?fecha=${fecha}`);
  const [resolver, setResolver] = useState<Apoyo | null>(null);
  const [cerrar, setCerrar] = useState<Derivacion | null>(null);
  const planifica = can("del.route.plan");

  const rutasRiesgo = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.rutas ?? []).filter((r) => !q || `${r.code} ${r.repartidor ?? ""}`.toLowerCase().includes(q));
  }, [datos, buscar]);
  const apoyos = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.pedidos ?? []).filter((a) => !q || `${a.number} ${a.ruta} ${a.pedido_por ?? ""} ${a.reason}`.toLowerCase().includes(q));
  }, [datos, buscar]);
  const derivaciones = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.derivaciones ?? []).filter((d) => !q || `${d.pedido} ${d.cliente ?? ""} ${d.ruta} ${d.courier_name} ${d.plate}`.toLowerCase().includes(q));
  }, [datos, buscar]);

  const pagRiesgo = usePaginaLocal(rutasRiesgo, `r|${fecha}|${buscar}`, 15);
  const pagApoyos = usePaginaLocal(apoyos, `a|${fecha}|${buscar}`, 15);
  const pagDeriv = usePaginaLocal(derivaciones, `d|${fecha}|${buscar}`, 15);

  const enAlerta = (datos?.rutas ?? []).filter((r) => r.riesgo.nivel !== "OK").length;
  const apoyosPendientes = (datos?.pedidos ?? []).filter((a) => a.status === "REQUESTED").length;
  const derivAbiertas = (datos?.derivaciones ?? []).filter((d) => d.status === "HANDED").length;

  const colsRiesgo: Column<RutaRiesgo>[] = [
    { key: "ruta", header: "Ruta", render: (r) => <span className="font-semibold text-ink">{r.code}</span> },
    { key: "repartidor", header: "Repartidor", render: (r) => r.repartidor ?? "—" },
    { key: "abiertas", header: "Paradas abiertas", align: "right", render: (r) => String(r.riesgo.abiertas) },
    { key: "atraso", header: "Atraso", align: "right", render: (r) => r.riesgo.atraso_min > 0 ? `${r.riesgo.atraso_min} min` : "A tiempo" },
    { key: "nivel", header: "Nivel", render: (r) => <StatusBadge status={r.riesgo.nivel} labels={NIVEL} /> },
  ];

  const colsApoyos: Column<Apoyo>[] = [
    {
      key: "numero",
      header: "Solicitud / Ruta",
      render: (q) => (
        <div>
          <span className="font-semibold text-ink">{q.number} · {q.ruta}</span>
          <span className="block text-[13.5px] text-muted">{q.pedido_por ?? "—"} · {fechaHora(q.requested_at)}</span>
        </div>
      ),
    },
    {
      key: "motivo",
      header: "Motivo / Paradas",
      render: (q) => (
        <div>
          <span className="block text-ink">{q.reason}</span>
          <span className="block text-[13.5px] text-muted">Paradas: {q.paradas.map((p) => p.seq).join(", ") || "—"}{q.late_min ? ` · ${q.late_min} min atraso` : ""}</span>
          {q.status !== "REQUESTED" && <span className="block text-[13.5px] text-muted">{q.ruta_apoyo ? `Apoya ${q.ruta_apoyo} · ` : ""}{q.resuelto_por ?? ""}{q.note ? ` · ${q.note}` : ""}</span>}
        </div>
      ),
    },
    { key: "estado", header: "Estado", render: (q) => <StatusBadge status={q.status} labels={APOYO} /> },
    {
      key: "accion",
      header: "",
      align: "right",
      render: (q) => planifica && q.status === "REQUESTED" ? <Button size="sm" variant="primary" onClick={() => setResolver(q)}>Atender</Button> : null,
    },
  ];

  const colsDeriv: Column<Derivacion>[] = [
    {
      key: "pedido",
      header: "Pedido / Cliente",
      render: (h) => (
        <div>
          <span className="font-semibold text-ink">{h.pedido}</span>
          <span className="block text-[13.5px] text-muted">{h.cliente ?? "—"} · {h.ruta}</span>
        </div>
      ),
    },
    {
      key: "motorizado",
      header: "Motorizado externo",
      render: (h) => (
        <div>
          <span className="block text-ink">{h.courier_name} ({h.plate})</span>
          <span className="block text-[13.5px] text-muted">{h.courier_phone ?? "—"} · {fechaHora(h.handed_at)}</span>
          <span className="mt-0.5 flex flex-wrap gap-2">
            {h.photo_courier && <VerArchivo id={h.photo_courier} texto="Motorizado" />}
            {h.photo_plate && <VerArchivo id={h.photo_plate} texto="Placa" />}
            {h.photo_product && <VerArchivo id={h.photo_product} texto="Producto" />}
          </span>
        </div>
      ),
    },
    {
      key: "montos",
      header: "Envío / Cobro",
      align: "right",
      render: (h) => (
        <div className="text-right">
          <span className="block font-medium text-ink">{soles(h.shipping_cost)}</span>
          {h.cod_pending > 0 && <Badge tone="warn">Cobra {soles(h.cod_pending)}</Badge>}
        </div>
      ),
    },
    { key: "estado", header: "Estado", render: (h) => <StatusBadge status={h.status} labels={DERIVACION} /> },
    {
      key: "accion",
      header: "",
      align: "right",
      render: (h) => planifica && h.status === "HANDED" ? <Button size="sm" variant="primary" onClick={() => setCerrar(h)}>Cerrar</Button> : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Cuando una ruta va atrasada, su repartidor pide apoyo con las paradas que no llegará a cubrir. Las derivaciones a un motorizado externo se cierran aquí." />
      <FiltroFecha etiqueta="Fecha" value={fecha} onChange={(v) => setFecha(v || hoyLima())} />
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Cifra titulo="Rutas en alerta" valor={String(enAlerta)} tono={enAlerta > 0 ? "warn" : "ok"} detalle={`de ${datos?.rutas.length ?? 0} en la calle`} destacada />
        <Cifra titulo="Pedidos de apoyo pendientes" valor={String(apoyosPendientes)} tono={apoyosPendientes > 0 ? "warn" : undefined} detalle={`${datos?.pedidos.length ?? 0} en el día`} />
        <Cifra titulo="Derivaciones abiertas" valor={String(derivAbiertas)} tono={derivAbiertas > 0 ? "warn" : undefined} detalle={`${datos?.derivaciones.length ?? 0} en el día`} />
      </div>

      {cargando || !datos ? <Vacio>Cargando…</Vacio> : (
        <>
          <Tabs
            value={tab}
            onChange={(v) => { setTab(v); setBuscar(""); }}
            tabs={[
              { key: "riesgo", label: `Riesgo de tiempo (${datos.rutas.length})` },
              { key: "apoyos", label: `Pedidos de apoyo (${datos.pedidos.length})` },
              { key: "derivaciones", label: `Derivados a externos (${datos.derivaciones.length})` },
            ]}
          />

          {tab === "riesgo" && (
            <DataTable
              rows={pagRiesgo.filas} rowKey={(r) => r.id} columns={colsRiesgo} empty="No hay rutas en la calle."
              pagination={pagRiesgo.props}
              search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar ruta o repartidor..." }}
            />
          )}
          {tab === "apoyos" && (
            <DataTable
              rows={pagApoyos.filas} rowKey={(q) => q.id} columns={colsApoyos} empty="Sin pedidos de apoyo."
              pagination={pagApoyos.props}
              search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar solicitud, ruta o motivo..." }}
            />
          )}
          {tab === "derivaciones" && (
            <DataTable
              rows={pagDeriv.filas} rowKey={(h) => h.id} columns={colsDeriv} empty="Sin derivaciones a externos."
              pagination={pagDeriv.props}
              search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente o motorizado..." }}
            />
          )}
        </>
      )}

      {resolver && datos && <Resolver q={resolver} rutas={datos.rutas.filter((r) => r.id !== resolver.route_id)} onClose={() => setResolver(null)} onListo={() => { setResolver(null); recargar(); }} />}
      {cerrar && op.datos && <Cerrar h={cerrar} op={op.datos} onClose={() => setCerrar(null)} onListo={() => { setCerrar(null); recargar(); }} />}
    </div>
  );
}

function Resolver({ q, rutas, onClose, onListo }: { q: Apoyo; rutas: RutaRiesgo[]; onClose: () => void; onListo: () => void }) {
  const [d, setD] = useState({ action: "ASSIGN", to_route_id: "", note: "" });
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal open onClose={onClose} title={`Atender ${q.number}`} size="sm" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={d.action === "ASSIGN" && !d.to_route_id} onClick={async () => {
          setOcupado(true);
          try { await api(`/v1/del/apoyos/${q.id}/resolver`, { method: "POST", body: { ...d, to_route_id: d.action === "ASSIGN" ? d.to_route_id : null, note: d.note || null } }); toast.ok("Pedido de apoyo atendido."); onListo(); }
          catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
        }}>Guardar</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Decisión"><Select value={d.action} onChange={(e) => setD({ ...d, action: e.target.value })}
          options={[{ value: "ASSIGN", label: "Pasar las paradas a otra ruta" }, { value: "EXTERNAL", label: "Autorizar motorizado externo" }, { value: "REJECT", label: "Rechazar" }]} /></Field>
        {d.action === "ASSIGN" && (
          <Field label="Ruta que apoya" required><Select value={d.to_route_id} onChange={(e) => setD({ ...d, to_route_id: e.target.value })} placeholder="Elige la ruta"
            options={rutas.map((r) => ({ value: r.id, label: `${r.code} · ${r.repartidor ?? "—"} · ${r.riesgo.abiertas} abierta(s)` }))} /></Field>
        )}
        <Field label="Nota"><Textarea rows={2} value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function Cerrar({ h, op, onClose, onListo }: { h: Derivacion; op: Opciones; onClose: () => void; onListo: () => void }) {
  const [d, setD] = useState({ delivered: "1", note: "", method: "", reference: "", card_last4: "" });
  const [ocupado, setOcupado] = useState(false);
  const entrego = d.delivered === "1";
  const cobra = entrego && h.cod_pending > 0;
  return (
    <Modal open onClose={onClose} title={`Cerrar derivación ${h.pedido}`} size="sm" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={(!entrego && !d.note.trim()) || (cobra && !d.method) || (cobra && ["YAPE", "PLIN"].includes(d.method) && !d.reference.trim()) || (cobra && d.method === "CARD" && d.card_last4 !== "" && !/^\d{4}$/.test(d.card_last4))} onClick={async () => {
          setOcupado(true);
          try {
            await api(`/v1/del/derivaciones/${h.id}/cerrar`, { method: "POST", body: { delivered: entrego, note: d.note || null, method: cobra ? d.method : null, reference: cobra ? d.reference || null : null, card_last4: cobra && d.method === "CARD" && d.card_last4 ? d.card_last4 : null } });
            toast.ok("Derivación cerrada."); onListo();
          } catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
        }}>Cerrar</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Resultado"><Select value={d.delivered} onChange={(e) => setD({ ...d, delivered: e.target.value })} options={[{ value: "1", label: "Entregó" }, { value: "0", label: "No entregó" }]} /></Field>
        {cobra && (
          <>
            <Field label={`Cómo pagó el cliente (${soles(h.cod_pending)})`} required><Select value={d.method} onChange={(e) => setD({ ...d, method: e.target.value })} placeholder="Elige" options={lista(op.medios)} /></Field>
            <Field label={d.method === "CARD" ? "N.º de operación del voucher (opcional)" : "N.º de operación"} required={["YAPE", "PLIN"].includes(d.method)}><Input value={d.reference} onChange={(e) => setD({ ...d, reference: e.target.value })} /></Field>
            {d.method === "CARD" && <Field label="Últimos 4 dígitos de la tarjeta (opcional)"><Input inputMode="numeric" maxLength={4} value={d.card_last4} onChange={(e) => setD({ ...d, card_last4: e.target.value.replace(/\D/g, "") })} /></Field>}
          </>
        )}
        <Field label={entrego ? "Nota" : "Por qué no se entregó"} required={!entrego}><Textarea rows={2} value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
