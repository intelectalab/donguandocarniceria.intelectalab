"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CopyPlus, FilePlus2, Package, XCircle } from "lucide-react";
import { Alert, Button, DataTable, PageHeader, StatusBadge, type Column } from "@/components/ui";
import { api } from "@/lib/api";
import { fecha, fechaHora, numero, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { FiltroSelect, Sub, accion, useAlAbrir, useDatos, useOpcionesDe, qs } from "@/modulos/canales/comunes";
import { FormContrato } from "@/modulos/csg/formularios";
import { ESTADO_CONTRATO, type Contrato, type Opciones } from "@/modulos/csg/tipos";

/** CSG-03 Contrato del punto: vigencia, comisión o margen, frecuencia de liquidación, archivo firmado y aprobación de gerencia. */
export default function Contratos() {
  const router = useRouter();
  const { me, puede } = useSesion();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [punto, setPunto] = useState("");
  useAlAbrir((p) => setPunto(p.get("punto") ?? ""));
  const r = useDatos<{ data: Contrato[] }>(`/v1/csg/contratos${qs({ point_id: punto })}`);
  const [form, setForm] = useState<{ base: Contrato | null; punto: string } | null>(null);
  const gestiona = Boolean(op?.can["csg.point.manage"]) && puede("CSG", "C");
  const aprueba = Boolean(op?.can["csg.contract.approve"]);
  const filas = r.datos?.data ?? [];

  const columnas: Column<Contrato>[] = [
    { key: "number", header: "Contrato", cardTitle: true, render: (c) => <div><p className="font-mono font-semibold">{c.number}</p><Sub>{c.point_name} · versión {c.version}</Sub></div> },
    { key: "status", header: "Estado", render: (c) => <StatusBadge status={c.status} labels={ESTADO_CONTRATO} /> },
    { key: "valid_from", header: "Vigencia", render: (c) => <span className="whitespace-nowrap">{fecha(c.valid_from)} – {c.valid_to ? fecha(c.valid_to) : "indefinido"}</span> },
    { key: "compensation_type", header: "Pago al punto", render: (c) => c.compensation_type === "COMMISSION"
      ? <div>Comisión {numero(c.commission_pct)} %{c.tiers?.length ? <Sub>Escala: {c.tiers.map((t) => `desde ${soles(t.from_amount)} → ${numero(t.pct)} %`).join(" · ")}</Sub> : null}</div> : "Margen" },
    { key: "settlement_frequency_days", header: "Liquida cada", hideOnMobile: true, render: (c) => `${c.settlement_frequency_days} días` },
    { key: "products", header: "Productos", align: "right", render: (c) => numero(c.products ?? 0) },
    { key: "signed_file_url", header: "Firmado", hideOnMobile: true, render: (c) => c.signed_file_url ? <span className="font-mono text-[13.5px]">{c.signed_file_url}</span> : <span className="text-warn">Falta el archivo</span> },
    { key: "approved_by_name", header: "Aprobó", hideOnMobile: true, render: (c) => c.approved_by_name ? <div>{c.approved_by_name}<Sub>{fechaHora(c.approved_at)}</Sub></div> : "—" },
    { key: "acciones", header: "", hideInCard: false, render: (c) => (
      <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
        <Button size="sm" icon={Package} onClick={() => router.push(`/m/csg/csg-04?contrato=${c.id}`)}>Productos</Button>
        {aprueba && c.status === "DRAFT" && <Button size="sm" variant="primary" icon={CheckCircle2}
          onClick={() => accion({ title: `¿Aprobar el contrato ${c.number}?`, message: "Desde su fecha de inicio el punto puede recibir mercadería con estas condiciones.", confirmLabel: "Aprobar" },
            () => api(`/v1/csg/contratos/${c.id}/aprobar`, { method: "POST" }), "Contrato aprobado", r.recargar)}>Aprobar</Button>}
        {gestiona && c.status === "ACTIVE" && <Button size="sm" icon={CopyPlus} onClick={() => setForm({ base: c, punto: c.point_id })}>Nueva versión</Button>}
        {gestiona && ["ACTIVE", "DRAFT"].includes(c.status) && <Button size="sm" variant="ghost" icon={XCircle}
          onClick={() => accion({ title: `¿Terminar el contrato ${c.number}?`, message: "Después de terminarlo no se entrega más mercadería al punto con este contrato.", confirmLabel: "Terminar", danger: true, reason: { min: 5 } },
            (m) => api(`/v1/csg/contratos/${c.id}/terminar`, { method: "POST", body: { reason: m } }), "Contrato terminado", r.recargar)}>Terminar</Button>}
      </div>) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Un contrato por vigencia: las fechas de un mismo punto no se cruzan. Lo aprueba gerencia con el archivo firmado; quien lo redacta no lo aprueba."
        actions={gestiona && <Button variant="primary" icon={FilePlus2} disabled={!op || !punto} title={punto ? undefined : "Elige un punto"} onClick={() => setForm({ base: null, punto })}>Nuevo contrato</Button>} />
      {!aprueba && filas.some((c) => c.status === "DRAFT") && <Alert tone="info">Hay contratos en borrador esperando la aprobación de gerencia.</Alert>}
      {me && <DataTable columns={columnas} rows={filas} loading={r.cargando} error={r.error} onRetry={r.recargar} empty="No hay contratos." onRowClick={(c) => router.push(`/m/csg/csg-02?id=${c.point_id}`)}
        toolbar={<FiltroSelect label="Punto" value={punto} onChange={setPunto} options={(op?.points ?? []).map((p) => ({ value: p.id, label: p.point_name }))} ancho="sm:w-[240px]" />} />}
      {form && op && <FormContrato op={op} pointId={form.punto} base={form.base} onClose={() => setForm(null)} onGuardado={() => { setForm(null); r.recargar(); }} />}
    </div>
  );
}
