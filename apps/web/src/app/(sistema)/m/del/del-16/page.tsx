"use client";

import { useMemo, useState } from "react";
import { PackageCheck, RotateCcw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Select, StatusBadge, Tabs, confirmAction, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, fechaHora } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { Seccion, VerArchivo, hoyLima, sumarDias, useDatos, useOpciones } from "@/modulos/del/comunes";
import { PARADA, PEDIDO, type Opciones } from "@/modulos/del/tipos";

type Fila = {
  id: string; seq: number; status: string; motivo: string | null; nota: string | null; foto_id: string | null; closed_at: string | null; bolsas_devueltas: boolean;
  bags_returned_at: string | null; reprogramado_a: string | null; order_id: string; pedido: string; order_status: string; reprogramaciones: number; cliente: string | null;
  direccion: string | null; distrito: string | null; route_id: string; ruta: string; route_date: string; repartidor: string | null; establishment_id: string;
};

/** No entregados: recibir las bolsas de vuelta (el stock regresa) y reprogramar con fecha y franja nuevas. */
export default function NoEntregados() {
  const { can } = useSesion();
  const op = useOpciones();
  const [estado, setEstado] = useState<"PENDIENTES" | "TODOS">("PENDIENTES");
  const [buscar, setBuscar] = useState("");
  const [motivoFiltro, setMotivoFiltro] = useState("");
  const { datos, error, cargando, recargar } = useDatos<{ data: Fila[] }>(`/v1/del/no-entregados?estado=${estado}`);
  const [reprog, setReprog] = useState<Fila | null>(null);
  const planifica = can("del.route.plan");

  const recibir = async (f: Fila) => {
    const c = await confirmAction({
      title: `Recibir las bolsas de ${f.pedido}`, confirmLabel: "Recibidas",
      message: "Confirma que las bolsas volvieron completas al local. El producto regresa al stock y la preparación se cierra.", reason: { label: "Nota", optional: true },
    });
    if (!c) return;
    try { await api(`/v1/del/paradas/${f.id}/recibir-bolsas`, { method: "POST", body: { note: c.reason || null } }); toast.ok("Bolsas recibidas."); recargar(); } catch (x) { toast.error(mensajeDe(x)); }
  };

  const todas = useMemo(() => datos?.data ?? [], [datos]);
  const motivos = useMemo(() => [...new Set(todas.map((f) => f.motivo).filter(Boolean))] as string[], [todas]);

  const serieMotivos = useMemo(() => {
    const conteo = new Map<string, number>();
    todas.forEach((f) => {
      const m = f.motivo ?? "Sin motivo";
      conteo.set(m, (conteo.get(m) ?? 0) + 1);
    });
    return [...conteo.entries()]
      .map(([motivo, cantidad]) => ({ motivo: motivo.length > 26 ? `${motivo.slice(0, 25)}…` : motivo, completo: motivo, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 8);
  }, [todas]);

  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return todas.filter((f) => {
      if (motivoFiltro && f.motivo !== motivoFiltro) return false;
      if (!q) return true;
      return `${f.pedido} ${f.cliente ?? ""} ${f.ruta} ${f.repartidor ?? ""} ${f.motivo ?? ""}`.toLowerCase().includes(q);
    });
  }, [todas, motivoFiltro, buscar]);
  const pag = usePaginaLocal(filtradas, `${estado}|${motivoFiltro}|${buscar}`, 15);

  const porRecibir = useMemo(() => todas.filter((f) => !f.bolsas_devueltas).length, [todas]);
  const porReprogramar = useMemo(() => todas.filter((f) => f.bolsas_devueltas && f.order_status === "NOT_DELIVERED").length, [todas]);
  const reprogramados = useMemo(() => todas.filter((f) => !!f.reprogramado_a).length, [todas]);

  const cols: Column<Fila>[] = [
    {
      key: "pedido",
      header: "Pedido / Cliente",
      render: (f) => (
        <div>
          <span className="flex items-center gap-1.5">
            <span className="font-semibold text-ink">{f.pedido}</span>
            <StatusBadge status={f.status} labels={PARADA} />
          </span>
          <span className="block text-[12px] text-muted">{f.cliente ?? "—"}</span>
          <span className="block text-[11.5px] text-muted">{[f.direccion, f.distrito].filter(Boolean).join(", ") || "—"}</span>
        </div>
      ),
    },
    {
      key: "motivo",
      header: "Motivo",
      render: (f) => (
        <div>
          <span className="block font-medium text-bad">{f.motivo ?? "Sin motivo"}</span>
          {f.nota && <span className="block text-[12px] text-muted">{f.nota}</span>}
          {f.foto_id && <VerArchivo id={f.foto_id} texto="Ver foto" />}
        </div>
      ),
    },
    {
      key: "ruta",
      header: "Ruta",
      render: (f) => (
        <div className="text-[12.5px]">
          <span className="block text-ink">{f.ruta} · #{f.seq}</span>
          <span className="block text-muted">{f.repartidor ?? "—"} · {fechaHora(f.closed_at)}</span>
        </div>
      ),
    },
    {
      key: "estado",
      header: "Seguimiento",
      render: (f) => (
        <div className="flex flex-wrap gap-1">
          <StatusBadge status={f.order_status} labels={PEDIDO} />
          {f.bolsas_devueltas ? <Badge tone="ok">Bolsas recibidas</Badge> : <Badge tone="warn">Bolsas por recibir</Badge>}
          {f.reprogramado_a && <Badge tone="info">Al {fecha(f.reprogramado_a)}</Badge>}
        </div>
      ),
    },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (f) => planifica && f.status === "FAILED" && f.order_status === "NOT_DELIVERED" ? (
        <div className="flex justify-end gap-1.5">
          {!f.bolsas_devueltas && <Button size="sm" icon={PackageCheck} onClick={() => recibir(f)}>Recibir bolsas</Button>}
          <Button size="sm" variant="primary" icon={RotateCcw} disabled={!f.bolsas_devueltas} onClick={() => setReprog(f)}>Reprogramar</Button>
        </div>
      ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Primero se reciben las bolsas de vuelta; después se reprograma el pedido (vuelve a preparación con la fecha y franja nuevas)." />
      <Tabs value={estado} onChange={setEstado} tabs={[{ key: "PENDIENTES", label: "Por atender" }, { key: "TODOS", label: "Últimos 30 días" }]} />
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="No entregados" valor={String(todas.length)} destacada />
        <Cifra titulo="Bolsas por recibir" valor={String(porRecibir)} tono={porRecibir > 0 ? "warn" : "ok"} />
        <Cifra titulo="Listos para reprogramar" valor={String(porReprogramar)} />
        <Cifra titulo="Reprogramados" valor={String(reprogramados)} tono="ok" />
      </div>

      {serieMotivos.length > 0 && (
        <Seccion titulo="No entregados por motivo">
          <div style={{ height: Math.max(180, serieMotivos.length * 36) }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serieMotivos} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                <YAxis type="category" dataKey="motivo" width={170} tick={{ fontSize: 11.5, fill: "var(--color-ink)" }} />
                <Tooltip
                  formatter={(val: unknown) => [String(val), "Pedidos"]}
                  labelFormatter={(_label, payload) => payload?.[0]?.payload?.completo ?? ""}
                  contentStyle={{ background: "var(--color-surface)", borderColor: "var(--color-line)", borderRadius: 10, fontSize: 12 }}
                />
                <Bar dataKey="cantidad" fill="#be123c" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Seccion>
      )}

      <DataTable
        rows={pag.filas}
        rowKey={(f) => f.id}
        columns={cols}
        loading={cargando}
        empty="No hay pedidos no entregados."
        pagination={pag.props}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente, ruta o repartidor..." }}
        toolbar={
          <FiltroSelect
            etiqueta="Motivo"
            value={motivoFiltro}
            onChange={setMotivoFiltro}
            todos="Todos"
            options={motivos.map((m) => ({ value: m, label: m }))}
          />
        }
      />

      {reprog && op.datos && <Reprogramar f={reprog} op={op.datos} onClose={() => setReprog(null)} onListo={() => { setReprog(null); recargar(); }} />}
    </div>
  );
}

function Reprogramar({ f, op, onClose, onListo }: { f: Fila; op: Opciones; onClose: () => void; onListo: () => void }) {
  const manana = sumarDias(hoyLima(), 1);
  const siguiente = sumarDias(f.route_date, 1);
  const [d, setD] = useState({ date: siguiente > manana ? siguiente : manana, slot_id: "", reason: "" });
  const [ocupado, setOcupado] = useState(false);
  const franjas = op.franjas.filter((x) => x.establishment_id === f.establishment_id);
  return (
    <Modal open onClose={onClose} title={`Reprogramar ${f.pedido}`} size="sm" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={!d.slot_id || d.reason.trim().length < 3} onClick={async () => {
          setOcupado(true);
          try { await api(`/v1/del/paradas/${f.id}/reprogramar`, { method: "POST", body: d }); toast.ok("Pedido reprogramado: vuelve a preparación."); onListo(); }
          catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
        }}>Reprogramar</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Fecha nueva" required><Input type="date" min={hoyLima()} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></Field>
        <Field label="Franja" required><Select value={d.slot_id} onChange={(e) => setD({ ...d, slot_id: e.target.value })} placeholder="Elige la franja"
          options={franjas.map((x) => ({ value: x.id, label: `${x.name} (${x.slot_from.slice(0, 5)}–${x.slot_to.slice(0, 5)})` }))} /></Field>
        <Field label="Motivo" required><Input value={d.reason} onChange={(e) => setD({ ...d, reason: e.target.value })} placeholder="Ej.: el cliente pidió para mañana" /></Field>
      </div>
    </Modal>
  );
}
