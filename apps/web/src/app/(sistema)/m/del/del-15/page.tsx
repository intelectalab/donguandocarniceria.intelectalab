"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, Badge, Cifra, DataTable, Field, FiltroSelect, Input, PageHeader, type Column } from "@/components/ui";
import { soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { Seccion, Vacio, useDatos } from "@/modulos/del/comunes";
import { R, mesLima } from "@/modulos/del/tipos";

type SugerenciaKey = "EVALUAR_TERCERIZAR" | "MANTENER_PROPIO" | "SIMILAR" | "SIN_DATOS";
type Zona = {
  zone_id: string; zona: string; entregas: number; propia: number | null; alquilada: number | null; tercero: number | null; tarifa: number | null;
  diferencia: number | null; sugerencia: SugerenciaKey;
};

const SUGERENCIA: Record<SugerenciaKey, readonly [string, "warn" | "ok" | "info" | "neutral"]> = {
  EVALUAR_TERCERIZAR: ["Evaluar tercerizar", "warn"],
  MANTENER_PROPIO: ["Mantener propio", "ok"],
  SIMILAR: ["Similar", "info"],
  SIN_DATOS: ["Sin datos para comparar", "neutral"],
};
const s = (v: number | null) => (v == null ? "—" : soles(v));

/** Comparativo por zona: costo por entrega propio y alquilado frente a la tarifa de la empresa de delivery. */
export default function Comparativo() {
  const [mes, setMes] = useState(mesLima());
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState("");
  const { datos, error, cargando } = useDatos<{ period: string; run_no: number | null; zonas: Zona[] }>(`/v1/del/comparativo?mes=${mes}`);

  const todas = useMemo(() => datos?.zonas ?? [], [datos]);
  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return todas.filter((z) => {
      if (filtro && z.sugerencia !== filtro) return false;
      if (!q) return true;
      return z.zona.toLowerCase().includes(q);
    });
  }, [todas, filtro, buscar]);
  const pag = usePaginaLocal(filtradas, `${mes}|${filtro}|${buscar}`, 15);

  const evaluar = useMemo(() => todas.filter((z) => z.sugerencia === "EVALUAR_TERCERIZAR").length, [todas]);
  const mantener = useMemo(() => todas.filter((z) => z.sugerencia === "MANTENER_PROPIO").length, [todas]);
  const totalEntregas = useMemo(() => todas.reduce((acc, z) => acc + z.entregas, 0), [todas]);

  const serieGrafico = useMemo(() =>
    todas
      .filter((z) => z.propia != null || z.alquilada != null || z.tarifa != null)
      .slice(0, 12)
      .map((z) => ({
        zona: z.zona.length > 14 ? `${z.zona.slice(0, 13)}…` : z.zona,
        completo: z.zona,
        propia: z.propia != null ? Number(z.propia.toFixed(2)) : 0,
        alquilada: z.alquilada != null ? Number(z.alquilada.toFixed(2)) : 0,
        tarifa: z.tarifa != null ? Number(z.tarifa.toFixed(2)) : 0,
      })),
  [todas]);

  const cols: Column<Zona>[] = [
    { key: "zona", header: "Zona", render: (z) => <span className="font-semibold text-ink">{z.zona}</span> },
    { key: "entregas", header: "Entregas", align: "right", render: (z) => String(z.entregas) },
    { key: "propia", header: "Propia", align: "right", render: (z) => s(z.propia) },
    { key: "alquilada", header: "Alquilada", align: "right", render: (z) => s(z.alquilada) },
    { key: "tercero", header: "Tercero (real)", align: "right", render: (z) => s(z.tercero) },
    { key: "tarifa", header: "Tarifa vigente", align: "right", render: (z) => s(z.tarifa) },
    {
      key: "dif",
      header: "Diferencia",
      align: "right",
      render: (z) => z.diferencia == null ? "—" : <span className={z.diferencia > 0 ? "font-semibold text-warn" : "font-semibold text-ok"}>{z.diferencia > 0 ? "+" : ""}{soles(z.diferencia)}</span>,
    },
    {
      key: "sug",
      header: "Sugerencia",
      render: (z) => {
        const [txt, tono] = SUGERENCIA[z.sugerencia] ?? SUGERENCIA.SIN_DATOS;
        return <Badge tone={tono}>{txt}</Badge>;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Usa la última corrida del costo por entrega. Si el reparto propio cuesta más que la tarifa vigente del tercero, conviene evaluar tercerizar esa zona." />
      <Field label="Mes" className="max-w-[200px]"><Input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} /></Field>
      {error && <Alert tone="bad">{error}</Alert>}
      {cargando ? <Vacio>Cargando…</Vacio> : !datos?.run_no ? (
        <Vacio>Calcula primero el <Link className="text-primary underline" href={R.costoEntrega}>costo por entrega</Link> de este mes.</Vacio>
      ) : !todas.length ? <Vacio>No hay entregas por zona en este mes.</Vacio> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra titulo="Zonas analizadas" valor={String(todas.length)} detalle={`${totalEntregas} entrega(s)`} destacada />
            <Cifra titulo="Mantener propio" valor={String(mantener)} tono="ok" detalle="Más económico que tercero" />
            <Cifra titulo="Evaluar tercerizar" valor={String(evaluar)} tono={evaluar > 0 ? "warn" : undefined} detalle="Supera tarifa de tercero" />
            <Cifra titulo="Corrida base" valor={`#${datos.run_no}`} detalle={`Período ${datos.period}`} />
          </div>

          {serieGrafico.length > 0 && (
            <Seccion titulo="Propio / alquilado vs tarifa de tercero por zona">
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serieGrafico} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                    <XAxis dataKey="zona" tick={{ fontSize: 11, fill: "var(--color-muted)" }} angle={-15} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--color-muted)" }} tickFormatter={(v) => `S/ ${v}`} />
                    <Tooltip
                      formatter={(val: unknown, name: unknown) => [soles(Number(val)), String(name)]}
                      labelFormatter={(_label, payload) => payload?.[0]?.payload?.completo ?? ""}
                      contentStyle={{ background: "var(--color-surface)", borderColor: "var(--color-line)", borderRadius: 10, fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="propia" name="Propia" fill="#7c1d38" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="alquilada" name="Alquilada" fill="#d97706" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="tarifa" name="Tarifa tercero" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Seccion>
          )}

          <DataTable
            rows={pag.filas}
            rowKey={(z) => z.zone_id ?? z.zona}
            columns={cols}
            empty="Sin zonas."
            pagination={pag.props}
            search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar zona..." }}
            toolbar={
              <FiltroSelect
                etiqueta="Sugerencia"
                value={filtro}
                onChange={setFiltro}
                todos="Todas"
                options={Object.entries(SUGERENCIA).map(([k, [label]]) => ({ value: k, label }))}
              />
            }
          />
        </>
      )}
    </div>
  );
}
