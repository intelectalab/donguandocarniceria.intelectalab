"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button, DataTable, Input, Modal, PageHeader, StatusBadge, type Column } from "@/components/ui";
import { fechaHora, numero, soles } from "@/lib/formato";
import { FiltroSelect, Sub, opcionesDe, qs, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import {
  ESTADO_AUTOMATIZACION, ESTADO_EN_FLUJO, MOTIVO_SALIDA, TONO_RESULTADO, type ClienteEnFlujo, type FichaAutomatizacion, type OpcionesFlujo,
} from "@/modulos/cmp/tipos";

type Pagina = { data: ClienteEnFlujo[]; current_page: number; last_page: number; total: number; per_page: number };

/** CMP-18 Seguimiento del flujo: cada cliente que entró, en qué paso va, cuándo le toca y qué se le mandó o por qué se frenó. */
export default function SeguimientoFlujo() {
  const router = useRouter();
  const op = useOpcionesDe<OpcionesFlujo>("/v1/cmp/automatizaciones/opciones");
  const [id, setId] = useState<string | null>(null);
  useAlAbrir((p) => setId(p.get("id") ?? ""));
  const [estado, setEstado] = useState("");
  const [q, setQ] = useState("");
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState<ClienteEnFlujo | null>(null);
  const ficha = useDatos<FichaAutomatizacion>(id ? `/v1/cmp/automatizaciones/${id}` : null);
  const r = useDatos<Pagina>(id ? `/v1/cmp/automatizaciones/${id}/clientes${qs({ status: estado, q, page: pagina > 1 ? String(pagina) : "" })}` : null);
  const a = ficha.datos;

  if (id === "") return <p className="text-sm text-muted">Abre esta pantalla desde un flujo de Automatizaciones.</p>;

  const nombrePaso = (i: number) => {
    const p = a?.steps[i];
    return p ? `${i + 1}. ${op?.step_types[p.tipo] ?? p.tipo}` : "Fin";
  };
  const dondeVa = (c: ClienteEnFlujo) => {
    if (c.status === "WAITING") return <div>{nombrePaso(c.step_index)}<Sub>{c.next_at ? `Le toca: ${fechaHora(c.next_at)}` : ""}</Sub></div>;
    if (c.status === "STOPPED") return <div>{c.stop_reason ? MOTIVO_SALIDA[c.stop_reason] ?? c.stop_reason : "Salió"}<Sub>en el paso {c.step_index + 1}</Sub></div>;
    return <div>Hizo todos los pasos<Sub>{c.finished_at ? fechaHora(c.finished_at) : ""}</Sub></div>;
  };

  const columnas: Column<ClienteEnFlujo>[] = [
    { key: "full_name", header: "Cliente", cardTitle: true, render: (c) => <div className="min-w-[180px]"><p className="font-semibold">{c.full_name}</p><Sub>Entró {fechaHora(c.entered_at)}</Sub></div> },
    { key: "step_index", header: "Dónde va", render: dondeVa },
    { key: "actions", header: "Lo último", render: (c) => {
      const x = c.actions[c.actions.length - 1];
      return x ? <StatusBadge status={x.status} labels={{ [x.status]: [op?.results[x.status] ?? x.status, TONO_RESULTADO[x.status] ?? "neutral"] as const }} /> : <span className="text-muted">—</span>;
    } },
    { key: "status", header: "Estado", render: (c) => <StatusBadge status={c.status} labels={ESTADO_EN_FLUJO} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader code={a?.code} description={a ? `${a.name} · ${a.brand_name}. Cada cliente que entró al flujo, dónde va y qué se le hizo. Pulsa uno para ver el detalle.` : "Cargando…"}
        actions={<>
          {a && <StatusBadge status={a.status} labels={ESTADO_AUTOMATIZACION} />}
          <Button icon={ArrowLeft} onClick={() => router.push(`/m/cmp/cmp-17?id=${id}`)}>Ver el flujo</Button>
        </>} />
      {a && <div className="grid gap-3 sm:grid-cols-3">
        {(Object.entries(ESTADO_EN_FLUJO)).map(([k, [nombre]]) => (
          <button key={k} type="button" onClick={() => { setEstado(estado === k ? "" : k); setPagina(1); }}
            className={`rounded-xl border bg-surface p-4 text-left transition hover:-translate-y-px ${estado === k ? "border-primary" : "border-border"}`}>
            <p className="text-[13px] text-muted">{nombre}</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">{numero(a.runs[k] ?? 0)}</p>
          </button>
        ))}
      </div>}
      <DataTable columns={columnas} rows={r.datos?.data ?? []} loading={r.cargando} error={r.error} onRetry={r.recargar} onRowClick={setAbierto}
        empty={estado || q ? "No hay clientes con esos filtros." : "Todavía no entró ningún cliente. Entran cuando pasa lo que dispara el flujo, desde que se activó."}
        pagination={r.datos ? { page: r.datos.current_page, lastPage: r.datos.last_page, total: r.datos.total, perPage: r.datos.per_page, onPageChange: setPagina } : undefined}
        toolbar={<>
          <Input aria-label="Buscar" placeholder="Buscar cliente o teléfono…" value={q} onChange={(e) => { setQ(e.target.value); setPagina(1); }} className="sm:w-[240px]" />
          <FiltroSelect label="Estado" value={estado} onChange={(v) => { setEstado(v); setPagina(1); }} options={opcionesDe(ESTADO_EN_FLUJO)} />
        </>} />
      <Modal open={abierto !== null} onClose={() => setAbierto(null)} title={abierto?.full_name ?? ""} description={abierto ? `Entró el ${fechaHora(abierto.entered_at)}` : undefined}>
        {abierto && <ol className="space-y-3">
          {abierto.actions.length === 0 && <li className="text-[13px] text-muted">Todavía no pasó por ningún paso que haga algo (está esperando).</li>}
          {abierto.actions.map((x, i) => (
            <li key={i} className="rounded-lg border border-line p-3 text-[13px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{nombrePaso(x.step_index)}{x.channel ? ` · ${x.channel === "EMAIL" ? "Correo" : "WhatsApp"}` : ""}</p>
                <StatusBadge status={x.status} labels={{ [x.status]: [op?.results[x.status] ?? x.status, TONO_RESULTADO[x.status] ?? "neutral"] as const }} />
              </div>
              {x.detail && <p className="mt-1 text-muted">{x.detail}</p>}
              <Sub>{fechaHora(x.created_at)}{Number(x.cost) > 0 ? ` · ${soles(x.cost)}` : ""}</Sub>
            </li>
          ))}
          {abierto.status === "WAITING" && abierto.next_at && <li className="text-[13px] text-muted">Sigue en «{nombrePaso(abierto.step_index)}» el {fechaHora(abierto.next_at)}.</li>}
        </ol>}
      </Modal>
    </div>
  );
}
