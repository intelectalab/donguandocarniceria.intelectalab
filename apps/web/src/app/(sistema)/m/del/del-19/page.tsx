"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Map as MapIcon, MapPin } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, FiltroFecha, FiltroSelect, MapView, Modal, PageHeader, Select, StatusBadge, confirmAction, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { Avance, hoyLima, useDatos } from "@/modulos/del/comunes";
import { NIVEL, PEDIDO, lista } from "@/modulos/del/tipos";

type Fila = {
  order_id: string; pedido: string; cliente: string | null; status: string; franja: string | null; score: number; level: string; issues: string[];
  address: {
    id: string; line: string; reference: string | null; district: string | null; lat: number | null; lng: number | null; verified_at: string | null;
    call_signal: string | null; location_requested_at: string | null; verify_note: string | null;
  } | null;
};

const SENAL = { OK: "Contesta llamadas", WHATSAPP_ONLY: "Solo WhatsApp", NO_SIGNAL: "Sin señal en la zona" };

/** Calidad de direcciones: puntaje de cada pedido del día, confirmar con el cliente o pedirle su ubicación. */
export default function Direcciones() {
  const { can } = useSesion();
  const [fecha, setFecha] = useState(hoyLima());
  const [nivel, setNivel] = useState("");
  const [buscar, setBuscar] = useState("");
  const [verMapa, setVerMapa] = useState<Fila | null>(null);
  const { datos, error, cargando, recargar } = useDatos<{ data: Fila[] }>(`/v1/del/direcciones?fecha=${fecha}${nivel ? `&nivel=${nivel}` : ""}`);
  const planifica = can("del.route.plan");

  const post = async (url: string, body: unknown, ok: string) => {
    try { const r = await api<{ url?: string | null }>(url, { method: "POST", body }); toast.ok(ok); recargar(); return r; } catch (x) { toast.error(mensajeDe(x)); return null; }
  };

  const todas = useMemo(() => datos?.data ?? [], [datos]);
  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    if (!q) return todas;
    return todas.filter((f) => `${f.pedido} ${f.cliente ?? ""} ${f.address?.line ?? ""} ${f.address?.district ?? ""}`.toLowerCase().includes(q));
  }, [todas, buscar]);
  const pag = usePaginaLocal(filtradas, `${fecha}|${nivel}|${buscar}`, 15);

  const promedio = todas.length ? Math.round(todas.reduce((s, f) => s + f.score, 0) / todas.length) : 0;
  const riesgosas = todas.filter((f) => f.level !== "OK").length;
  const confirmadas = todas.filter((f) => !!f.address?.verified_at).length;

  const cols: Column<Fila>[] = [
    {
      key: "pedido",
      header: "Pedido / Cliente",
      render: (f) => (
        <div>
          <span className="flex items-center gap-1.5">
            <span className="font-semibold text-ink">{f.pedido}</span>
            <StatusBadge status={f.status} labels={PEDIDO} />
          </span>
          <span className="block text-[12px] text-muted">{f.cliente ?? "—"} · {f.franja ?? "Sin franja"}</span>
        </div>
      ),
    },
    {
      key: "direccion",
      header: "Dirección",
      render: (f) => {
        const a = f.address;
        return (
          <div className="max-w-[260px]">
            <span className="block text-[12.5px] text-ink">{a ? [a.line, a.district].filter(Boolean).join(", ") : "Sin dirección"}</span>
            {a?.reference && <span className="block text-[11.5px] text-muted">Ref.: {a.reference}</span>}
            {f.issues.length > 0 && <span className="block text-[11.5px] text-warn">{f.issues.join(" · ")}</span>}
          </div>
        );
      },
    },
    {
      key: "puntaje",
      header: "Calidad",
      render: (f) => (
        <div className="w-[120px] space-y-1">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-ink">{f.score}/100</span>
            <StatusBadge status={f.level} labels={NIVEL} />
          </div>
          <Avance valor={f.score} tono={f.level === "OK" ? "ok" : f.level === "REVIEW" ? "warn" : "bad"} />
        </div>
      ),
    },
    {
      key: "contacto",
      header: "Verificación",
      render: (f) => {
        const a = f.address;
        return (
          <div className="space-y-1">
            <div className="flex flex-wrap gap-1">
              {a?.verified_at && <Badge tone="ok">Confirmada</Badge>}
              {a?.location_requested_at && <Badge tone="info">Ubicación pedida</Badge>}
            </div>
            {planifica && a && (
              <div className="w-[170px]">
                <Select aria-label="Contacto en la zona" value={a.call_signal ?? ""} placeholder="Contacto: sin dato" options={lista(SENAL)}
                  onChange={(e) => post(`/v1/del/direcciones/${a.id}/senal`, { call_signal: e.target.value || null }, "Guardado.")} />
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (f) => {
        const a = f.address;
        if (!a) return null;
        return (
          <div className="flex flex-wrap justify-end gap-1">
            {a.lat != null && a.lng != null && (
              <Button size="sm" variant="ghost" icon={MapIcon} onClick={() => setVerMapa(f)}>Mapa</Button>
            )}
            {planifica && !a.verified_at && (
              <Button size="sm" icon={CheckCircle2} disabled={a.lat == null} onClick={async () => {
                const c = await confirmAction({ title: "Confirmar la dirección", confirmLabel: "Confirmada", message: "Confirmaste con el cliente la dirección y el pin.", reason: { label: "Nota", optional: true } });
                if (c) await post(`/v1/del/direcciones/${a.id}/confirmar`, { note: c.reason || null }, "Dirección confirmada.");
              }}>Confirmar</Button>
            )}
            {planifica && (
              <Button size="sm" variant="ghost" icon={MapPin} onClick={async () => {
                const r = await post(`/v1/del/pedidos/${f.order_id}/pedir-ubicacion`, {}, "Pedido de ubicación registrado.");
                if (r?.url) window.open(r.url, "_blank", "noopener");
              }}>Pedir pin</Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Revisa antes de armar las rutas: sin pin, sin referencia o sin teléfono, el repartidor pierde tiempo. Las peores salen primero." />
      <div className="flex flex-wrap items-end gap-3">
        <FiltroFecha etiqueta="Fecha de entrega" value={fecha} onChange={(v) => setFecha(v || hoyLima())} />
        <FiltroSelect etiqueta="Calidad" todos="Todas" value={nivel} onChange={setNivel} options={lista(Object.fromEntries(Object.entries(NIVEL).map(([k, v]) => [k, v[0]])))} />
      </div>
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Pedidos revisados" valor={String(todas.length)} destacada />
        <Cifra titulo="Puntaje promedio" valor={`${promedio}/100`} tono={promedio >= 80 ? "ok" : promedio >= 60 ? "warn" : "bad"} />
        <Cifra titulo="Por revisar / riesgo" valor={String(riesgosas)} tono={riesgosas > 0 ? "warn" : "ok"} />
        <Cifra titulo="Direcciones confirmadas" valor={String(confirmadas)} tono="ok" />
      </div>

      <DataTable
        rows={pag.filas}
        rowKey={(f) => f.order_id}
        columns={cols}
        loading={cargando}
        empty="No hay pedidos de delivery para esa fecha."
        pagination={pag.props}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente o dirección..." }}
      />

      {verMapa && verMapa.address?.lat != null && verMapa.address?.lng != null && (
        <Modal open onClose={() => setVerMapa(null)} title={`Pin de ${verMapa.pedido} · ${verMapa.cliente ?? ""}`} size="md">
          <div className="space-y-3">
            <p className="text-[13px] text-ink">{[verMapa.address.line, verMapa.address.district].filter(Boolean).join(", ")}</p>
            {verMapa.address.reference && <p className="text-[12.5px] text-muted">Ref.: {verMapa.address.reference}</p>}
            {verMapa.address.verified_at && <Badge tone="ok">Confirmada {fechaHora(verMapa.address.verified_at)}</Badge>}
            <MapView height={300} points={[{ id: verMapa.order_id, lat: verMapa.address.lat, lng: verMapa.address.lng, label: verMapa.pedido, title: verMapa.cliente ?? verMapa.pedido }]} />
          </div>
        </Modal>
      )}
    </div>
  );
}
