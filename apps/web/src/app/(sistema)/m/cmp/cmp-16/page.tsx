"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, DataTable, Input, PageHeader, StatusBadge, type Column } from "@/components/ui";
import { fechaHora, numero, soles } from "@/lib/formato";
import { FiltroSelect, Sub, opcionesDe, qs, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { ESTADO_AUTOMATIZACION, type Automatizacion, type OpcionesFlujo } from "@/modulos/cmp/tipos";

/** CMP-16 Automatizaciones: los flujos por marca, qué los dispara, cuántos clientes van dentro, cuánto se mandó y su costo. */
export default function Automatizaciones() {
  const router = useRouter();
  const op = useOpcionesDe<OpcionesFlujo>("/v1/cmp/automatizaciones/opciones");
  const ops = useOpcionesDe<{ can: Record<string, boolean> }>("/v1/cmp/opciones");
  const [marca, setMarca] = useState("");
  const [estado, setEstado] = useState("");
  const [q, setQ] = useState("");
  const r = useDatos<{ data: Automatizacion[]; summary: Record<string, number> }>(`/v1/cmp/automatizaciones${qs({ brand_id: marca, status: estado, q })}`);
  const crea = Boolean(ops?.can["cmp.campaign.manage"]);

  const columnas: Column<Automatizacion>[] = [
    { key: "name", header: "Flujo", cardTitle: true, render: (a) => <div className="min-w-[200px]"><p className="font-semibold">{a.name}</p><Sub>{a.code} · {a.brand_name}</Sub></div> },
    { key: "trigger_label", header: "Se dispara cuando", render: (a) => <div>{a.trigger_label}<Sub>{a.steps_count} {a.steps_count === 1 ? "paso" : "pasos"}</Sub></div> },
    { key: "inside", header: "En el flujo", align: "right", render: (a) => <div>{numero(a.inside)}<Sub>{numero(a.entered)} entraron</Sub></div> },
    { key: "sent", header: "Mensajes", align: "right", render: (a) => <div>{numero(a.sent)}<Sub>{soles(a.cost)}</Sub></div> },
    { key: "activated_at", header: "Activa desde", hideOnMobile: true, render: (a) => a.activated_at ? fechaHora(a.activated_at) : "—" },
    { key: "status", header: "Estado", render: (a) => <StatusBadge status={a.status} labels={ESTADO_AUTOMATIZACION} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Flujos que mandan solos: cuando pasa algo, esperan, revisan una condición y escriben al cliente o le dejan una tarea a la vendedora. Respetan el consentimiento, el tope de mensajes por semana y no mandan de 21:00 a 8:00."
        actions={crea && <Button variant="primary" icon={Plus} onClick={() => router.push("/m/cmp/cmp-17")}>Nuevo flujo</Button>} />
      <div className="grid gap-3 sm:grid-cols-4">
        {Object.entries(ESTADO_AUTOMATIZACION).map(([k, [nombre]]) => (
          <button key={k} type="button" onClick={() => setEstado(estado === k ? "" : k)}
            className={`rounded-xl border bg-surface p-4 text-left transition hover:-translate-y-px ${estado === k ? "border-primary" : "border-border"}`}>
            <p className="text-[13px] text-muted">{nombre}</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">{numero(r.datos?.summary[k] ?? 0)}</p>
          </button>
        ))}
      </div>
      <DataTable columns={columnas} rows={r.datos?.data ?? []} loading={r.cargando} error={r.error} onRetry={r.recargar} onRowClick={(a) => router.push(`/m/cmp/cmp-17?id=${a.id}`)}
        empty={estado || marca || q ? "No hay flujos con esos filtros." : "Aún no hay automatizaciones. Arma la primera con «Nuevo flujo»: por ejemplo, el seguimiento a las 12 horas de cerrar un chat."}
        toolbar={<>
          <Input aria-label="Buscar" placeholder="Buscar nombre o código…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:w-[240px]" />
          <FiltroSelect label="Marca" value={marca} onChange={setMarca} options={(op?.brands ?? []).map((b) => ({ value: b.id, label: b.name }))} />
          <FiltroSelect label="Estado" value={estado} onChange={setEstado} options={opcionesDe(ESTADO_AUTOMATIZACION)} />
        </>} />
    </div>
  );
}
