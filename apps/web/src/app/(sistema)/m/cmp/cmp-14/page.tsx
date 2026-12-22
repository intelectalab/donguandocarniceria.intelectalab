"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, DataTable, Input, PageHeader, StatusBadge, type Column } from "@/components/ui";
import { fechaHora, numero } from "@/lib/formato";
import { FiltroSelect, Sub, opcionesDe, qs, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { ESTADO_PLANTILLA_CORREO, type OpcionesConstructor, type PlantillaCorreo } from "@/modulos/cmp/tipos";

/** CMP-14 Plantillas de correo: las que se arman con el constructor, por marca y estado, y en cuántas campañas se usan. */
export default function PlantillasCorreo() {
  const router = useRouter();
  const op = useOpcionesDe<OpcionesConstructor>("/v1/cmp/plantillas-correo/opciones");
  const ops = useOpcionesDe<{ can: Record<string, boolean> }>("/v1/cmp/opciones");
  const [marca, setMarca] = useState("");
  const [estado, setEstado] = useState("");
  const [q, setQ] = useState("");
  const r = useDatos<{ data: PlantillaCorreo[]; summary: Record<string, number> }>(`/v1/cmp/plantillas-correo${qs({ brand_id: marca, status: estado, q })}`);
  const crea = Boolean(ops?.can["cmp.campaign.manage"]);

  const columnas: Column<PlantillaCorreo>[] = [
    { key: "name", header: "Plantilla", cardTitle: true, render: (t) => <div className="min-w-[200px]"><p className="font-semibold">{t.name}</p><Sub>{t.code} · {t.brand_name}</Sub></div> },
    { key: "subject", header: "Asunto", render: (t) => <div className="max-w-[360px]">{t.subject}{t.preheader && <Sub>{t.preheader}</Sub>}</div> },
    { key: "campaigns", header: "Campañas", align: "right", render: (t) => numero(t.campaigns) },
    { key: "updated_at", header: "Actualizada", hideOnMobile: true, render: (t) => <div>{fechaHora(t.updated_at ?? t.created_at)}<Sub>{t.created_name ?? "—"}</Sub></div> },
    { key: "status", header: "Estado", render: (t) => <StatusBadge status={t.status} labels={ESTADO_PLANTILLA_CORREO} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Correos de promoción armados con bloques, sin escribir código. Una plantilla activa ya la puede elegir una campaña por correo; para cambiarla se duplica."
        actions={crea && <Button variant="primary" icon={Plus} onClick={() => router.push("/m/cmp/cmp-15")}>Nueva plantilla</Button>} />
      <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries(ESTADO_PLANTILLA_CORREO).map(([k, [nombre]]) => (
          <button key={k} type="button" onClick={() => setEstado(estado === k ? "" : k)}
            className={`rounded-xl border bg-surface p-4 text-left transition hover:-translate-y-px ${estado === k ? "border-primary" : "border-border"}`}>
            <p className="text-[13px] text-muted">{nombre}</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">{numero(r.datos?.summary[k] ?? 0)}</p>
          </button>
        ))}
      </div>
      <DataTable columns={columnas} rows={r.datos?.data ?? []} loading={r.cargando} error={r.error} onRetry={r.recargar} onRowClick={(t) => router.push(`/m/cmp/cmp-15?id=${t.id}`)}
        empty={estado || marca || q ? "No hay plantillas con esos filtros." : "Aún no hay plantillas de correo. Arma la primera con «Nueva plantilla»."}
        toolbar={<>
          <Input aria-label="Buscar" placeholder="Buscar nombre, asunto o código…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:w-[240px]" />
          <FiltroSelect label="Marca" value={marca} onChange={setMarca} options={(op?.brands ?? []).map((b) => ({ value: b.id, label: b.name }))} />
          <FiltroSelect label="Estado" value={estado} onChange={setEstado} options={opcionesDe(ESTADO_PLANTILLA_CORREO)} />
        </>} />
    </div>
  );
}
