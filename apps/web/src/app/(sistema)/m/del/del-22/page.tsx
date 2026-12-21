"use client";

import { useMemo, useState } from "react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { ReproductorAudio, VerArchivo, useDatos } from "@/modulos/del/comunes";
import { MENSAJE } from "@/modulos/del/tipos";

type Mensaje = {
  id: string; kind: string; text: string | null; audio_file_id: string | null; audio_sec: number | null; photo_file_id: string | null; amount: number | null; to_role: string;
  para: string; status: string; reply: string | null; confirmed_amount: number | null; ruta: string; de: string | null; seq: number | null; pedido: string | null;
  atendido_por: string | null; ack_at: string | null; created_at: string;
};
type Estado = "ABIERTOS" | "CONFIRMED" | "REJECTED" | "READ";

const TIPO_MENSAJE: Record<string, string> = { TEXT: "Texto", AUDIO: "Audio", CAPTURE: "Captura de pago" };

/** Mensajes de los repartidores: leer, confirmar capturas de pago con el monto recibido o rechazarlas. */
export default function Mensajes() {
  const { can } = useSesion();
  const [estado, setEstado] = useState<Estado>("ABIERTOS");
  const [tipo, setTipo] = useState("");
  const [buscar, setBuscar] = useState("");
  const { datos, error, cargando, recargar } = useDatos<{ data: Mensaje[]; pendientes: number }>(`/v1/del/mensajes?estado=${estado}`);
  const [abrir, setAbrir] = useState<Mensaje | null>(null);
  const atiende = can("del.route.plan") || can("del.tracking.view");

  const todos = useMemo(() => datos?.data ?? [], [datos]);
  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return todos.filter((m) => {
      if (tipo && m.kind !== tipo) return false;
      if (!q) return true;
      return `${m.ruta} ${m.de ?? ""} ${m.pedido ?? ""} ${m.text ?? ""} ${m.para}`.toLowerCase().includes(q);
    });
  }, [todos, tipo, buscar]);
  const pag = usePaginaLocal(filtrados, `${estado}|${tipo}|${buscar}`, 15);

  const capturas = useMemo(() => todos.filter((m) => m.kind === "CAPTURE").length, [todos]);
  const audios = useMemo(() => todos.filter((m) => m.kind === "AUDIO").length, [todos]);

  const cols: Column<Mensaje>[] = [
    {
      key: "origen",
      header: "Ruta / Repartidor",
      render: (m) => (
        <div>
          <span className="font-semibold text-ink">{m.ruta} · {m.de ?? "—"}</span>
          <span className="block text-[12px] text-muted">Para {m.para} · {fechaHora(m.created_at)}</span>
          {m.pedido && <span className="block text-[11.5px] text-muted">{m.pedido} (parada {m.seq})</span>}
        </div>
      ),
    },
    {
      key: "contenido",
      header: "Mensaje / Adjunto",
      render: (m) => (
        <div className="max-w-[300px]">
          <span className="block font-medium text-ink">
            {m.kind === "AUDIO" ? `Audio de ${m.audio_sec ?? "?"} s` : m.kind === "CAPTURE" ? `Captura por ${soles(m.amount)}` : "Mensaje de texto"}
          </span>
          {m.text && <span className="block text-[12.5px] text-muted">{m.text}</span>}
          <div className="mt-1 flex flex-wrap items-center gap-3">
            {m.audio_file_id && <ReproductorAudio id={m.audio_file_id} segundos={m.audio_sec} />}
            {m.photo_file_id && <VerArchivo id={m.photo_file_id} texto="Ver captura" />}
          </div>
          {m.reply && <span className="mt-1 block rounded bg-surface-2 px-2 py-0.5 text-[12px] text-ink">{m.atendido_por ?? "—"}: {m.reply}</span>}
        </div>
      ),
    },
    {
      key: "estado",
      header: "Estado",
      render: (m) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={m.status} labels={MENSAJE} />
          {m.confirmed_amount != null && <Badge tone="ok">Recibido {soles(m.confirmed_amount)}</Badge>}
        </div>
      ),
    },
    {
      key: "accion",
      header: "",
      align: "right",
      render: (m) => atiende && m.status === "SENT" ? <Button size="sm" variant="primary" onClick={() => setAbrir(m)}>Atender</Button> : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Una captura de pago se confirma solo con el monto que ves recibido en la cuenta; si no coincide, escribe el motivo." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Cifra titulo="Por atender" valor={String(datos?.pendientes ?? 0)} tono={(datos?.pendientes ?? 0) > 0 ? "warn" : "ok"} destacada />
        <Cifra titulo="Capturas de pago (vista)" valor={String(capturas)} />
        <Cifra titulo="Audios (vista)" valor={String(audios)} />
      </div>

      <Tabs
        value={estado}
        onChange={setEstado}
        tabs={[
          { key: "ABIERTOS", label: "Por atender", count: datos?.pendientes },
          { key: "READ", label: "Leídos" },
          { key: "CONFIRMED", label: "Confirmados" },
          { key: "REJECTED", label: "Rechazados" },
        ]}
      />
      {error && <Alert tone="bad">{error}</Alert>}

      <DataTable
        rows={pag.filas}
        rowKey={(m) => m.id}
        columns={cols}
        loading={cargando}
        empty="No hay mensajes aquí."
        pagination={pag.props}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar ruta, repartidor, pedido o texto..." }}
        toolbar={
          <FiltroSelect
            etiqueta="Tipo"
            value={tipo}
            onChange={setTipo}
            todos="Todos"
            options={Object.entries(TIPO_MENSAJE).map(([value, label]) => ({ value, label }))}
          />
        }
      />

      {abrir && <Responder m={abrir} onClose={() => setAbrir(null)} onListo={() => { setAbrir(null); recargar(); }} />}
    </div>
  );
}

function Responder({ m, onClose, onListo }: { m: Mensaje; onClose: () => void; onListo: () => void }) {
  const captura = m.kind === "CAPTURE";
  const [d, setD] = useState({ status: captura ? "CONFIRMED" : "READ", reply: "", confirmed_amount: captura && m.amount != null ? String(m.amount) : "" });
  const [ocupado, setOcupado] = useState(false);
  const distinto = captura && d.status === "CONFIRMED" && d.confirmed_amount !== "" && Math.abs(Number(d.confirmed_amount) - Number(m.amount ?? 0)) > 0.004;
  const falta = (d.status === "REJECTED" && !d.reply.trim()) || (captura && d.status === "CONFIRMED" && (d.confirmed_amount === "" || (distinto && !d.reply.trim())));
  const opciones = captura
    ? [{ value: "CONFIRMED", label: "Confirmar: el pago llegó" }, { value: "REJECTED", label: "Rechazar" }, { value: "READ", label: "Solo marcar leído" }]
    : [{ value: "READ", label: "Leído" }, { value: "REJECTED", label: "Rechazar" }];
  return (
    <Modal open onClose={onClose} title="Atender mensaje" size="sm" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={falta} onClick={async () => {
          setOcupado(true);
          try {
            await api(`/v1/del/mensajes/${m.id}/responder`, { method: "POST", body: { status: d.status, reply: d.reply || null,
              confirmed_amount: captura && d.status === "CONFIRMED" ? Number(d.confirmed_amount) : null } });
            toast.ok("Mensaje atendido."); onListo();
          } catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
        }}>Guardar</Button>
      </>
    }>
      <div className="space-y-3">
        {m.audio_file_id && (
          <div>
            <p className="text-[12px] font-medium text-muted">Audio del repartidor</p>
            <ReproductorAudio id={m.audio_file_id} segundos={m.audio_sec} />
          </div>
        )}
        <Field label="Respuesta"><Select value={d.status} onChange={(e) => setD({ ...d, status: e.target.value })} options={opciones} /></Field>
        {captura && d.status === "CONFIRMED" && (
          <Field label="Monto que ves recibido (S/)" required hint={`La captura dice ${soles(m.amount)}`}>
            <Input type="number" inputMode="decimal" min={0} step="0.1" value={d.confirmed_amount} onChange={(e) => setD({ ...d, confirmed_amount: e.target.value })} />
          </Field>
        )}
        <Field label={distinto ? "Motivo de la diferencia" : "Respuesta al repartidor"} required={d.status === "REJECTED" || distinto}>
          <Textarea rows={2} value={d.reply} onChange={(e) => setD({ ...d, reply: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}
