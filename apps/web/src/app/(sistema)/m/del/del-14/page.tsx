"use client";

import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, Button, Cifra, DataTable, Field, Input, PageHeader, Tabs, confirmAction, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, kg, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { Seccion, Vacio, useDatos } from "@/modulos/del/comunes";
import { mesLima } from "@/modulos/del/tipos";

type Fila = {
  clave: string; nombre: string; entregas: number; costo: number; por_entrega: number | null; kg: number; por_kg: number | null; km: number | null; por_km: number | null;
  subsidio: number; cobrado: number; grupos: { direct: number; vehicle: number; driver: number; carrier: number; other: number };
};
type Datos = {
  period: string; run_no: number | null; filas: Fila[];
  total: { entregas: number; costo: number; por_entrega: number | null; por_kg: number | null; km: number; por_km: number | null; subsidio: number; metodo: string | null; at: string | null; por: string | null } | null;
  corridas: { run_no: number; at: string; por: string; costo: number; entregas: number }[];
};
type Por = "zone" | "mode" | "vehicle" | "driver" | "route";

const s = (v: number | null | undefined) => (v == null ? "—" : soles(v));
const ETIQUETA_POR: Record<Por, string> = { zone: "Zona", mode: "Modalidad", vehicle: "Vehículo", driver: "Repartidor", route: "Ruta" };

/** Costo por entrega: reparte los costos del mes entre las entregas (por kg o por entrega) y los agrupa. */
export default function CostoEntrega() {
  const { can } = useSesion();
  const [mes, setMes] = useState(mesLima());
  const [por, setPor] = useState<Por>("zone");
  const [buscar, setBuscar] = useState("");
  const { datos, error, cargando, recargar } = useDatos<Datos>(`/v1/del/costo-entrega?mes=${mes}&por=${por}`);
  const [ocupado, setOcupado] = useState(false);

  const calcular = async () => {
    const c = await confirmAction({
      title: "Calcular el costo por entrega", confirmLabel: "Calcular",
      message: "Se hace una corrida nueva con los costos y entregas registrados hasta ahora. Las corridas anteriores se conservan.",
    });
    if (!c) return;
    setOcupado(true);
    try {
      const r = await api<{ entregas: number; costo_total: number }>("/v1/del/costo-entrega/calcular", { method: "POST", body: { mes } });
      toast.ok(`Corrida lista: ${r.entregas} entrega(s), ${soles(r.costo_total)}.`);
      recargar();
    } catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
  };

  const t = datos?.total;
  const filas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.filas ?? []).filter((f) => !q || f.nombre.toLowerCase().includes(q));
  }, [datos, buscar]);
  const pag = usePaginaLocal(filas, `${mes}|${por}|${buscar}`, 15);

  const serieGrafico = useMemo(() =>
    (datos?.filas ?? [])
      .filter((f) => f.por_entrega != null)
      .slice(0, 12)
      .map((f) => ({
        nombre: f.nombre.length > 16 ? `${f.nombre.slice(0, 15)}…` : f.nombre,
        completo: f.nombre,
        por_entrega: Number((f.por_entrega ?? 0).toFixed(2)),
        subsidio: Number(f.subsidio.toFixed(2)),
      })),
  [datos]);

  const cols: Column<Fila>[] = [
    { key: "nombre", header: ETIQUETA_POR[por], render: (f) => <span className="font-semibold text-ink">{f.nombre}</span> },
    { key: "entregas", header: "Entregas", align: "right", render: (f) => String(f.entregas) },
    { key: "kg", header: "Peso", align: "right", render: (f) => kg(f.kg) },
    { key: "costo", header: "Costo total", align: "right", render: (f) => soles(f.costo) },
    { key: "por_entrega", header: "Costo / entrega", align: "right", render: (f) => <span className="font-semibold text-ink">{s(f.por_entrega)}</span> },
    { key: "por_kg", header: "Costo / kg", align: "right", render: (f) => s(f.por_kg) },
    { key: "por_km", header: "Costo / km", align: "right", render: (f) => s(f.por_km) },
    { key: "cobrado", header: "Cobrado", align: "right", render: (f) => soles(f.cobrado) },
    { key: "subsidio", header: "Subsidio", align: "right", render: (f) => <span className={f.subsidio > 0 ? "font-medium text-warn" : "text-ok"}>{soles(f.subsidio)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Cada costo va primero a su destino (ruta, vehículo, repartidor, empresa o zona) y se reparte entre sus entregas. Con delivery gratis, el costo entero es subsidio."
        actions={can("del.cost.manage") && <Button variant="primary" icon={Calculator} loading={ocupado} onClick={calcular}>Calcular</Button>} />
      <Field label="Mes" className="max-w-[200px]"><Input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} /></Field>
      {error && <Alert tone="bad">{error}</Alert>}
      {cargando ? <Vacio>Cargando…</Vacio> : !datos?.run_no ? <Vacio>Aún no se calculó el costo por entrega de este mes.</Vacio> : (
        <>
          <p className="text-[12.5px] text-muted">Corrida {datos.run_no}{t?.at ? ` · ${fechaHora(t.at)}` : ""}{t?.por ? ` · ${t.por}` : ""}{t?.metodo ? ` · reparto ${t.metodo === "KG" ? "por kg" : "por entrega"}` : ""}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <Cifra titulo="Por entrega" valor={s(t?.por_entrega)} detalle={`${t?.entregas ?? 0} entrega(s)`} destacada />
            <Cifra titulo="Costo total" valor={s(t?.costo)} />
            <Cifra titulo="Por kg" valor={s(t?.por_kg)} />
            <Cifra titulo="Costo por km" valor={s(t?.por_km)} detalle={t?.km ? `${t.km.toFixed(1)} km` : undefined} />
            <Cifra titulo="Subsidio" valor={s(t?.subsidio)} tono={(t?.subsidio ?? 0) > 0 ? "warn" : undefined} detalle="Costo menos lo cobrado" />
          </div>

          <Tabs value={por} onChange={setPor} tabs={[{ key: "zone", label: "Zona" }, { key: "mode", label: "Modalidad" }, { key: "vehicle", label: "Vehículo" }, { key: "driver", label: "Repartidor" }, { key: "route", label: "Ruta" }]} />

          {serieGrafico.length > 0 && (
            <Seccion titulo={`Costo por entrega por ${ETIQUETA_POR[por].toLowerCase()}`}>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serieGrafico} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                    <XAxis dataKey="nombre" tick={{ fontSize: 11, fill: "var(--color-muted)" }} angle={-15} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--color-muted)" }} tickFormatter={(v) => `S/ ${v}`} />
                    <Tooltip
                      formatter={(val: unknown) => [soles(Number(val)), "Costo / entrega"]}
                      labelFormatter={(_label, payload) => payload?.[0]?.payload?.completo ?? ""}
                      contentStyle={{ background: "var(--color-surface)", borderColor: "var(--color-line)", borderRadius: 10, fontSize: 12 }}
                    />
                    <Bar dataKey="por_entrega" radius={[6, 6, 0, 0]}>
                      {serieGrafico.map((entry, idx) => (
                        <Cell key={`${entry.nombre}-${idx}`} fill={entry.por_entrega > (t?.por_entrega ?? 0) ? "#b45309" : "#7c1d38"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Seccion>
          )}

          <DataTable
            rows={pag.filas}
            rowKey={(f) => f.clave ?? f.nombre}
            columns={cols}
            empty="Sin entregas en esta corrida."
            pagination={pag.props}
            search={{ value: buscar, onChange: setBuscar, placeholder: `Buscar ${ETIQUETA_POR[por].toLowerCase()}...` }}
          />

          {datos.corridas.length > 1 && (
            <Seccion titulo="Corridas del mes">
              <ul className="divide-y divide-line text-[13px]">
                {datos.corridas.map((c) => <li key={c.run_no} className="py-1.5">Corrida {c.run_no} · {fechaHora(c.at)} · {c.por} · {c.entregas} entrega(s) · {soles(c.costo)}</li>)}
              </ul>
            </Seccion>
          )}
        </>
      )}
    </div>
  );
}
