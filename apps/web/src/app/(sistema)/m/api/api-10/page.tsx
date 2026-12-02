"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, AlertOctagon, Ban, CalendarClock, Gauge, TrendingUp } from "lucide-react";
import { Alert, Cifra, DataTable, DetailList, FiltroFecha, FiltroSelect, PageHeader, type Column } from "@/components/ui";
import { usePaginaLocal } from "@/lib/paginas";
import { Entorno } from "@/modulos/api/comun";
import { api, mensajeDe } from "@/lib/api";
import { fecha, numero, porcentaje } from "@/lib/formato";
import { BarrasApiladas, LineaPorDia } from "@/modulos/int/graficos";

type Opcion = { value: string; label: string };
type ClaveUso = { id: string; name: string; prefix: string; llamadas: number; err_4xx: number; err_5xx: number; rechazadas: number; rechazadas_pct: number | null; ultimo: string | null };
type Panel = {
  desde: string; hasta: string; entorno: string; hoy: string; limite: number | null; por_minuto: number;
  cifras: { llamadas: number; hoy: number; err_4xx: number; err_5xx: number; rechazadas: number; rechazadas_pct: number | null; pico: number };
  dias: { dia: string; llamadas: number; ok: number; err_4xx: number; err_5xx: number; rechazadas: number }[]; claves: ClaveUso[];
  rutas: { ruta: string; llamadas: number }[]; opciones: { claves: Opcion[] }; puede_parametros: boolean;
  detalle: DiaClave[]; produccion: { dia: string; aceptadas: number }[];
  plan: { nombre: string; codigo: string | null; fuente: "PLAN" | "PARAMETRO" | "SIN_LIMITE"; del_plan: number | null; complementos: number; limite: number | null; por_minuto: number };
};
type DiaClave = { dia: string; key_id: string; name: string; prefix: string; environment: string; llamadas: number; ok: number; err_4xx: number; err_5xx: number; rechazadas: number; ruta: string | null };
const FUENTE = { PLAN: "Tu plan de suscripción (llamadas de API por día)", PARAMETRO: "Parámetro de la empresa (sin suscripción)", SIN_LIMITE: "Sin límite diario" };

/** API-10 Uso de la API: llamadas por día y por clave frente al límite de la empresa, errores 4xx y 5xx y rechazos por límite. */
export default function UsoDeLaApi() {
  const [f, setF] = useState({ entorno: "LIVE", clave: "", desde: "", hasta: "", buscar: "" });
  const [buscar, setBuscar] = useState("");
  const [p, setP] = useState<Panel | null>(null);
  const [error, setError] = useState("");
  const [buscarRuta, setBuscarRuta] = useState("");
  const [buscarDetalle, setBuscarDetalle] = useState("");
  const detalle = useMemo(() => {
    const t = buscarDetalle.trim().toLowerCase();
    return (p?.detalle ?? []).filter((d) => t.length < 2 || `${d.name} ${d.prefix} ${d.ruta ?? ""}`.toLowerCase().includes(t));
  }, [p, buscarDetalle]);
  const pagDetalle = usePaginaLocal(detalle, `${buscarDetalle}|${JSON.stringify(f)}`, 15);

  useEffect(() => {
    const t = setTimeout(() => setF((x) => (x.buscar === buscar.trim() ? x : { ...x, buscar: buscar.trim() })), 400);
    return () => clearTimeout(t);
  }, [buscar]);
  useEffect(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    api<Panel>(`/v1/api/uso?${q}`).then((r) => { setP(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [f]);
  const rutas = useMemo(() => {
    const t = buscarRuta.trim().toLowerCase();
    return (p?.rutas ?? []).filter((r) => t.length < 2 || r.ruta.toLowerCase().includes(t));
  }, [p, buscarRuta]);

  const c = p?.cifras;
  const usoHoy = p?.limite ? (c?.hoy ?? 0) / p.limite : null;
  const colClaves: Column<ClaveUso>[] = [
    { key: "name", header: "Clave", cardTitle: true, render: (k) => <Link href={`/m/api/api-03?id=${k.id}`} className="font-semibold text-ink hover:text-primary"><span>{k.name}</span><p className="font-mono text-[11.5px] font-normal text-muted">{k.prefix}…</p></Link> },
    { key: "llamadas", header: "Llamadas", align: "right", render: (k) => numero(k.llamadas) },
    { key: "err_4xx", header: "Errores 4xx", align: "right", render: (k) => numero(k.err_4xx) },
    { key: "err_5xx", header: "Errores 5xx", align: "right", render: (k) => k.err_5xx ? <span className="font-semibold text-bad">{numero(k.err_5xx)}</span> : "0" },
    { key: "rechazadas", header: "Rechazadas por límite", align: "right", render: (k) => k.rechazadas ? <span className="font-semibold text-warn">{numero(k.rechazadas)} ({porcentaje(k.rechazadas_pct, 2)})</span> : "0" },
    { key: "ultimo", header: "Último día con uso", hideOnMobile: true, render: (k) => k.ultimo ? fecha(k.ultimo) : "—" },
  ];
  const colDetalle: Column<DiaClave>[] = [
    { key: "dia", header: "Día", render: (d) => <span className="whitespace-nowrap">{fecha(d.dia)}</span> },
    { key: "name", header: "Clave", cardTitle: true, render: (d) => <Link href={`/m/api/api-03?id=${d.key_id}`} className="font-semibold text-ink hover:text-primary">{d.name}<p className="font-mono text-[11.5px] font-normal text-muted">{d.prefix}…</p></Link> },
    { key: "environment", header: "Entorno", hideOnMobile: true, render: (d) => <Entorno e={d.environment} /> },
    { key: "llamadas", header: "Llamadas", align: "right", render: (d) => numero(d.llamadas) },
    { key: "ok", header: "2xx", align: "right", hideOnMobile: true, render: (d) => numero(d.ok) },
    { key: "err_4xx", header: "4xx", align: "right", hideOnMobile: true, render: (d) => numero(d.err_4xx) },
    { key: "err_5xx", header: "5xx", align: "right", hideOnMobile: true, render: (d) => d.err_5xx ? <span className="font-semibold text-bad">{numero(d.err_5xx)}</span> : "0" },
    { key: "rechazadas", header: "Rechazadas", align: "right", render: (d) => d.rechazadas ? <span className="font-semibold text-bad">{numero(d.rechazadas)}</span> : "0" },
    { key: "ruta", header: "Operación más usada", hideOnMobile: true, render: (d) => d.ruta ? <span className="font-mono text-[12px]">{d.ruta}</span> : "—" },
  ];
  const colRutas: Column<{ ruta: string; llamadas: number }>[] = [
    { key: "ruta", header: "Operación", cardTitle: true, render: (r) => <span className="font-mono text-[12.5px] text-ink">{r.ruta.replace(/^(\w+) /, "$1 /api/publica/v1")}</span> },
    { key: "llamadas", header: "Llamadas", align: "right", render: (r) => numero(r.llamadas) },
    { key: "pct", header: "Del total", align: "right", render: (r) => c?.llamadas ? porcentaje((r.llamadas / c.llamadas) * 100, 1) : "—" },
  ];
  return (
    <div className="grid gap-5">
      <PageHeader description="Cuántas llamadas hace cada sistema conectado, cuántas fallan y cuántas se rechazan por pasar el límite del día de tu empresa o la ráfaga por minuto de cada clave. Las rechazadas por límite no consumen el límite del día." />
      {error && <Alert tone="bad">{error}</Alert>}
      {p && c && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Cifra titulo="Llamadas de hoy" valor={numero(c.hoy)} icono={Gauge} destacada detalle={p.limite ? `de ${numero(p.limite)} del día` : "sin límite diario"} />
            <Cifra titulo="Llamadas del período" valor={numero(c.llamadas)} icono={Activity} detalle={`${fecha(p.desde)} al ${fecha(p.hasta)}`} />
            <Cifra titulo="Día con más llamadas" valor={numero(c.pico)} icono={TrendingUp} />
            <Cifra titulo="Errores 4xx" valor={numero(c.err_4xx)} icono={AlertOctagon} tono={c.err_4xx ? "warn" : undefined} detalle="Sin contar los rechazos por límite" />
            <Cifra titulo="Errores 5xx" valor={numero(c.err_5xx)} icono={AlertOctagon} tono={c.err_5xx ? "bad" : "ok"} detalle="Fallas nuestras" />
            <Cifra titulo="Rechazadas por límite" valor={c.rechazadas_pct === null ? "—" : porcentaje(c.rechazadas_pct, 2)} icono={Ban} tono={c.rechazadas ? "warn" : "ok"} detalle={`${numero(c.rechazadas)} de ${numero(c.llamadas)}`} />
          </div>
          {usoHoy !== null && usoHoy >= 0.8 && <Alert tone="warn">Hoy ya va el {porcentaje(usoHoy * 100, 0)} del límite del día. Al llegar, las llamadas responden 429 hasta la medianoche.</Alert>}
          <Alert tone="info">
            Límite del día: {p.limite ? `${numero(p.limite)} llamadas en producción` : "sin límite"}. Ráfaga: {numero(p.por_minuto)} llamadas por minuto por clave.
            {p.puede_parametros && <> Se cambian en <Link href="/m/plt/plt-10" className="font-semibold underline">Parámetros</Link>.</>}
          </Alert>
          <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-ink">Llamadas por día</h2>
              <div className="flex flex-wrap items-center gap-2">
                <FiltroSelect etiqueta="Entorno" vacio="Producción" ancho={150} value={f.entorno === "LIVE" ? "" : f.entorno} onChange={(v) => setF({ ...f, entorno: v || "LIVE", clave: "" })} options={[{ value: "TEST", label: "Pruebas" }]} />
                <FiltroSelect etiqueta="Clave" todos="todas" ancho={240} value={f.clave} onChange={(v) => setF({ ...f, clave: v })} options={p.opciones.claves} />
                <FiltroFecha etiqueta="Desde" visible value={f.desde || p.desde} max={f.hasta || p.hasta} onChange={(v) => setF({ ...f, desde: v })} />
                <FiltroFecha etiqueta="Hasta" visible value={f.hasta || p.hasta} min={f.desde || p.desde} max={p.hoy} onChange={(v) => setF({ ...f, hasta: v })} />
              </div>
            </div>
            <BarrasApiladas titulo="Llamadas por día" dias={p.dias.map((d) => d.dia)} series={[
              { nombre: "Correctas (2xx)", clase: "bg-ok", valores: p.dias.map((d) => d.ok) },
              { nombre: "Errores 4xx", clase: "bg-warn", valores: p.dias.map((d) => d.err_4xx) },
              { nombre: "Rechazadas por límite (429)", clase: "bg-bad", valores: p.dias.map((d) => d.rechazadas) },
              { nombre: "Errores 5xx", clase: "bg-muted", valores: p.dias.map((d) => d.err_5xx) },
            ]} />
          </section>
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <section className="grid content-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
              <h2 className="text-[14px] font-semibold text-ink">Producción frente al límite{p.plan.limite ? ` (${numero(p.plan.limite)} por día)` : ""}</h2>
              {p.plan.limite ? (
                <LineaPorDia titulo="Llamadas aceptadas en producción por día" dias={p.produccion.map((d) => d.dia)} valor={(i) => p.produccion[i]?.aceptadas ?? 0}
                  meta={p.plan.limite} formato={(v) => numero(v)} />
              ) : <p className="text-[13px] text-muted">Tu empresa no tiene límite diario de llamadas: no hay línea contra la cual comparar.</p>}
            </section>
            <section className="grid content-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
              <h2 className="text-[14px] font-semibold text-ink">Plan</h2>
              <DetailList items={[
                { label: "Plan", value: p.plan.codigo ? `${p.plan.nombre} (${p.plan.codigo})` : p.plan.nombre },
                { label: "De dónde sale el límite", value: FUENTE[p.plan.fuente] },
                { label: "Llamadas por día", value: p.plan.limite === null ? "Sin límite" : `${numero(p.plan.limite)}${p.plan.complementos ? ` (incluye ${numero(p.plan.complementos)} de complementos)` : ""}` },
                { label: "Ráfaga por clave", value: `${numero(p.plan.por_minuto)} por minuto` },
                { label: "Al superar", value: "Responde 429 con Retry-After y se cuenta como rechazada" },
              ]} />
            </section>
          </div>
          <section className="grid gap-2">
            <h2 className="text-[14px] font-semibold text-ink">Por clave</h2>
            <DataTable rowKey={(k) => k.id} columns={colClaves} rows={p.claves} empty="Ninguna clave hizo llamadas en el período."
              search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar clave por nombre o prefijo…" }} />
          </section>
          <section className="grid gap-2">
            <h2 className="text-[14px] font-semibold text-ink">Detalle por día y clave</h2>
            <DataTable rowKey={(d) => `${d.dia}|${d.key_id}`} columns={colDetalle} rows={pagDetalle.filas} pagination={pagDetalle.props} empty="Sin llamadas en el período."
              search={{ value: buscarDetalle, onChange: setBuscarDetalle, placeholder: "Buscar clave u operación…" }} />
          </section>
          <section className="grid gap-2">
            <h2 className="text-[14px] font-semibold text-ink">Operaciones más usadas</h2>
            <DataTable rowKey={(r) => r.ruta} columns={colRutas} rows={rutas} empty="Sin llamadas en el período."
              search={{ value: buscarRuta, onChange: setBuscarRuta, placeholder: "Buscar operación…" }} />
          </section>
        </>
      )}
      {p && p.claves.length === 0 && c?.llamadas === 0 && <p className="flex items-center gap-2 text-[13px] text-muted"><CalendarClock size={15} />Cuando un sistema use una clave, sus llamadas aparecerán aquí.</p>}
    </div>
  );
}
