"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, Badge, Button, Cifra, DataTable, FiltroFecha, FiltroSelect, PageHeader, Tabs, toast, type Column, type Tone } from "@/components/ui";
import { api, apiDescargar, mensajeDe } from "@/lib/api";
import { fecha, kg, numero, porcentaje, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { Seccion } from "@/modulos/tab/comunes";

type Opcion = { value: string; label: string };
type Totales = { net: number; cost: number; margin: number; margin_pct: number | null; kg: number; units: number; docs: number; ticket: number | null; customers: number };
type Fila = { key: string; name: string; a: Totales; b: Totales | null; delta: number | null; delta_pct: number | null; nuevo: boolean; share: number };
type Abc = { key: string; name: string; net: number; margin_pct: number | null; kg: number; cum: number; cls: "A" | "B" | "C" };
type Analisis = {
  desde: string; hasta: string; comparacion: { desde: string; hasta: string } | null;
  filtros: { rango: string; comparar: string; dim: string; canal: string | null; marca: string | null; local: string | null };
  alcance: { marca: string; local: string; solo_mias: boolean };
  A: Totales; B: Totales | null;
  tendencia: { semanal: boolean; etiquetas: string[]; a: number[]; b: number[] | null };
  filas: Fila[]; total_filas: number;
  cambios: { sube?: { name: string; d: number }[]; baja?: { name: string; d: number }[] };
  abc: Abc[];
  opciones: { rangos: Opcion[]; comparar: Opcion[]; canales: Opcion[]; dimensiones: Opcion[]; marcas: Opcion[]; locales: Opcion[] };
};

const COLOR_A = "var(--primary)";
const COLOR_B = "var(--accent)";
const TONO_ABC: Record<string, Tone> = { A: "ok", B: "info", C: "warn" };

function variacion(a: number | null | undefined, b: number | null | undefined) {
  return a != null && b ? Math.round(((a - b) / Math.abs(b)) * 1000) / 10 : null;
}

function Delta({ v, pts }: { v: number | null; pts?: boolean }) {
  if (v == null) return <span className="text-[11.5px] text-muted">sin base</span>;
  const tono: Tone = v > 0 ? "ok" : v < 0 ? "bad" : "neutral";
  return <Badge tone={tono}>{v > 0 ? "▲" : v < 0 ? "▼" : "="} {numero(Math.abs(v), 1)}{pts ? " pts" : " %"}</Badge>;
}

function detalle(a: number | null, b: number | null | undefined, fmt: (x: number) => string, hay: boolean): string {
  if (!hay || b == null) return "Sin período de comparación";
  const v = variacion(a ?? 0, b);
  return `${v == null ? "sin base" : `${v > 0 ? "▲" : v < 0 ? "▼" : "="} ${numero(Math.abs(v), 1)} %`} · antes ${fmt(b)}`;
}

/**
 * TAB-11 Análisis de ventas: ventas sin IGV de boletas y facturas (menos notas de crédito), con costo y margen. Compara un
 * período con el anterior o con el mismo del año pasado y lo abre por categoría, marca, local, canal, vendedora, cliente,
 * producto, zona, día u hora.
 */
export default function AnalisisDeVentas() {
  const { can } = useSesion();
  const [f, setF] = useState({ rango: "MONTH", desde: "", hasta: "", comparar: "PREV", dim: "CAT", canal: "", marca: "", local: "" });
  const [datos, setDatos] = useState<Analisis | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [buscar, setBuscar] = useState("");
  const [buscarAbc, setBuscarAbc] = useState("");
  const [clase, setClase] = useState("");
  const [exportando, setExportando] = useState(false);

  const consulta = useMemo(() => {
    const p = { ...f, desde: f.rango === "CUSTOM" ? f.desde : "", hasta: f.rango === "CUSTOM" ? f.hasta : "" };
    return new URLSearchParams(Object.entries(p).filter(([, v]) => v)).toString();
  }, [f]);

  useEffect(() => {
    let vigente = true;
    api<Analisis>(`/v1/tab/analisis?${consulta}`)
      .then((r) => { if (vigente) { setDatos(r); setError(""); } })
      .catch((e) => vigente && setError(mensajeDe(e)))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [consulta]);

  const cambiar = (k: keyof typeof f) => (v: string) => {
    setCargando(true);
    setF((x) => {
      const n = { ...x, [k]: v };
      if (k === "rango" && v === "CUSTOM" && datos && !x.desde) { n.desde = datos.desde; n.hasta = datos.hasta; }
      return n;
    });
  };

  const hayB = !!(datos?.B && datos.B.docs);
  const nombreDim = datos?.opciones.dimensiones.find((d) => d.value === datos.filtros.dim)?.label ?? "Categoría";
  const filas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.filas ?? []).filter((x) => q.length < 2 || x.name.toLowerCase().includes(q));
  }, [datos, buscar]);
  const abc = useMemo(() => {
    const q = buscarAbc.trim().toLowerCase();
    return (datos?.abc ?? []).filter((x) => (!clase || x.cls === clase) && (q.length < 2 || x.name.toLowerCase().includes(q)));
  }, [datos, buscarAbc, clase]);
  const pag = usePaginaLocal(filas, `${buscar}|${consulta}`, 25);
  const pagAbc = usePaginaLocal(abc, `${buscarAbc}|${clase}|${consulta}`, 15);

  const tendencia = useMemo(() => (datos?.tendencia.etiquetas ?? []).map((e, i) => ({ e, a: datos?.tendencia.a[i] ?? 0, b: datos?.tendencia.b?.[i] ?? null })), [datos]);
  const top = useMemo(() => (datos?.filas ?? []).filter((x) => x.a.net > 0).slice(0, 12).map((x) => ({ n: x.name, a: x.a.net, b: x.b?.net ?? 0 })), [datos]);

  async function exportar() {
    setExportando(true);
    try {
      await apiDescargar(`/v1/tab/analisis/exportar?${consulta}`, "analisis-ventas.xlsx");
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setExportando(false);
    }
  }

  const columnas: Column<Fila>[] = [
    { key: "name", header: nombreDim, cardTitle: true, render: (x) => <span className="font-semibold text-ink">{x.name}</span> },
    { key: "net", header: "Venta neta", align: "right", render: (x) => <span className="tabular-nums">{soles(x.a.net)}</span> },
    ...(hayB ? [
      { key: "b", header: "Comparación", align: "right" as const, hideOnMobile: true, render: (x: Fila) => <span className="tabular-nums text-muted">{x.b ? soles(x.b.net) : "—"}</span> },
      { key: "delta", header: "Variación", align: "right" as const, render: (x: Fila) => x.nuevo ? <span className="text-[11.5px] text-muted">nuevo</span>
        : <span className={`tabular-nums ${(x.delta ?? 0) >= 0 ? "text-ok" : "text-bad"}`}>{(x.delta ?? 0) >= 0 ? "+" : ""}{soles(x.delta)}</span> },
      { key: "delta_pct", header: "%", align: "right" as const, render: (x: Fila) => <Delta v={x.delta_pct} /> },
    ] : []),
    { key: "share", header: "Participación", align: "right", render: (x) => <span className="tabular-nums">{porcentaje(x.share, 1)}</span> },
    { key: "margin", header: "Margen %", align: "right", hideOnMobile: true, render: (x) => <span className="tabular-nums">{x.a.margin_pct == null ? "—" : porcentaje(x.a.margin_pct, 1)}</span> },
    { key: "kg", header: "Kg", align: "right", hideOnMobile: true, render: (x) => <span className="tabular-nums">{numero(x.a.kg, 1)}</span> },
    { key: "docs", header: "Comprobantes", align: "right", hideOnMobile: true, render: (x) => <span className="tabular-nums">{numero(x.a.docs)}</span> },
    { key: "ticket", header: "Ticket", align: "right", hideOnMobile: true, render: (x) => <span className="tabular-nums">{x.a.ticket == null ? "—" : soles(x.a.ticket)}</span> },
  ];
  const colAbc: Column<Abc>[] = [
    { key: "cls", header: "Clase", render: (x) => <Badge tone={TONO_ABC[x.cls]}>{x.cls}</Badge> },
    { key: "name", header: "Producto", cardTitle: true, render: (x) => <span className="text-ink">{x.name}</span> },
    { key: "net", header: "Venta neta", align: "right", render: (x) => <span className="tabular-nums">{soles(x.net)}</span> },
    { key: "cum", header: "Acumulado", align: "right", render: (x) => <span className="tabular-nums">{porcentaje(x.cum, 1)}</span> },
    { key: "margin", header: "Margen %", align: "right", hideOnMobile: true, render: (x) => <span className="tabular-nums">{x.margin_pct == null ? "—" : porcentaje(x.margin_pct, 1)}</span> },
    { key: "kg", header: "Kg", align: "right", hideOnMobile: true, render: (x) => <span className="tabular-nums">{numero(x.kg, 1)}</span> },
  ];

  const A = datos?.A;
  const B = datos?.B;
  const conteoAbc = { A: datos?.abc.filter((x) => x.cls === "A").length ?? 0, B: datos?.abc.filter((x) => x.cls === "B").length ?? 0, C: datos?.abc.filter((x) => x.cls === "C").length ?? 0 };
  const sinVentas = datos && !datos.A.docs && !(datos.B && datos.B.docs);

  return (
    <div className="space-y-5">
      <PageHeader description="Ventas sin IGV de boletas y facturas (menos notas de crédito), con costo y margen. Compara un período con el anterior o con el mismo del año pasado y ábrelo por categoría, marca, local, canal, vendedora, cliente, producto, zona, día u hora."
        actions={can("tab.dashboard.view") && <Button icon={Download} loading={exportando} disabled={!datos || !!sinVentas} onClick={exportar}>Exportar a Excel</Button>} />

      <div className="grid gap-3 rounded-xl border border-line bg-surface p-3 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <FiltroSelect etiqueta="Período" todos="este mes" ancho={190} value={f.rango === "MONTH" ? "" : f.rango} onChange={(v) => cambiar("rango")(v || "MONTH")}
            options={(datos?.opciones.rangos ?? []).filter((r) => r.value !== "MONTH")} />
          {f.rango === "CUSTOM" && <>
            <FiltroFecha etiqueta="Desde" value={f.desde} onChange={cambiar("desde")} max={f.hasta || undefined} />
            <FiltroFecha etiqueta="Hasta" value={f.hasta} onChange={cambiar("hasta")} min={f.desde || undefined} />
          </>}
          <FiltroSelect etiqueta="Comparar con" todos="período anterior" ancho={260} value={f.comparar === "PREV" ? "" : f.comparar} onChange={(v) => cambiar("comparar")(v || "PREV")}
            options={(datos?.opciones.comparar ?? []).filter((r) => r.value !== "PREV")} />
          <FiltroSelect etiqueta="Canal" ancho={200} value={f.canal} onChange={cambiar("canal")} options={datos?.opciones.canales ?? []} />
          <FiltroSelect etiqueta="Marca" todos="todas" ancho={190} value={f.marca} onChange={cambiar("marca")} options={datos?.opciones.marcas ?? []} />
          <FiltroSelect etiqueta="Local" ancho={190} value={f.local} onChange={cambiar("local")} options={datos?.opciones.locales ?? []} />
        </div>
        {datos && (
          <p className="text-[12.5px] text-muted">
            Del {fecha(datos.desde)} al {fecha(datos.hasta)}{datos.comparacion && <> frente al {fecha(datos.comparacion.desde)} al {fecha(datos.comparacion.hasta)}</>} · {datos.alcance.marca} · {datos.alcance.local}{datos.alcance.solo_mias && " · solo tus ventas"}.
          </p>
        )}
      </div>

      {error && <Alert tone="bad">{error}</Alert>}
      {sinVentas && <Alert tone="info">No hay comprobantes en este período.</Alert>}
      {datos && datos.comparacion && datos.B && !datos.B.docs && datos.A.docs > 0 && (
        <Alert tone="info">{datos.filtros.comparar === "YEAR" ? "No hay ventas registradas en el mismo período del año pasado: la comparación aparecerá cuando tengas un año de historia." : "No hay ventas en el período de comparación."}</Alert>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Venta neta (sin IGV)" icono={BarChart3} destacada valor={cargando && !datos ? undefined : soles(A?.net)} detalle={A ? detalle(A.net, B?.net, (x) => soles(x), hayB) : undefined} />
        <Cifra titulo="Margen bruto" valor={cargando && !datos ? undefined : soles(A?.margin)} detalle={A ? detalle(A.margin, B?.margin, (x) => soles(x), hayB) : undefined} />
        <Cifra titulo="Margen %" valor={cargando && !datos ? undefined : A?.margin_pct == null ? "—" : porcentaje(A.margin_pct, 1)}
          detalle={hayB && A?.margin_pct != null && B?.margin_pct != null ? `${A.margin_pct - B.margin_pct >= 0 ? "▲" : "▼"} ${numero(Math.abs(A.margin_pct - B.margin_pct), 1)} pts · antes ${porcentaje(B.margin_pct, 1)}` : "Sin período de comparación"} />
        <Cifra titulo="Comprobantes" valor={cargando && !datos ? undefined : numero(A?.docs)} detalle={A ? detalle(A.docs, B?.docs, (x) => numero(x), hayB) : undefined} />
        <Cifra titulo="Ticket promedio" valor={cargando && !datos ? undefined : A?.ticket == null ? "—" : soles(A.ticket)} detalle={A ? detalle(A.ticket, B?.ticket, (x) => soles(x), hayB) : undefined} />
        <Cifra titulo="Clientes que compraron" valor={cargando && !datos ? undefined : numero(A?.customers)} detalle={A ? detalle(A.customers, B?.customers, (x) => numero(x), hayB) : undefined} />
        <Cifra titulo="Kilos vendidos" valor={cargando && !datos ? undefined : kg(A?.kg)} detalle={A ? detalle(A.kg, B?.kg, (x) => kg(x), hayB) : undefined} />
      </div>

      {datos && !sinVentas && (
        <Seccion titulo={`Venta neta por ${datos.tendencia.semanal ? "semana" : "día"}`}>
          <div className="w-full min-w-0 overflow-x-auto">
            <div className="h-[260px] w-full" style={{ minWidth: `${Math.max(480, tendencia.length * 22)}px` }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tendencia} margin={{ top: 8, right: 12, bottom: 4, left: 8 }}>
                  <CartesianGrid stroke="var(--line)" strokeDasharray="3 4" vertical={false} />
                  <XAxis dataKey="e" tickLine={false} axisLine={{ stroke: "var(--line)" }} tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => numero(Number(v), 0)} tickLine={false} axisLine={false} width={64} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v, n) => [soles(Number(v)), String(n)]} contentStyle={{ borderRadius: 8, borderColor: "var(--line)", backgroundColor: "var(--surface)" }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Line type="monotone" dataKey="a" name="Período actual" stroke={COLOR_A} strokeWidth={2} dot={false} isAnimationActive={false} />
                  {hayB && datos.tendencia.b && <Line type="monotone" dataKey="b" name="Comparación" stroke={COLOR_B} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Seccion>
      )}

      {datos && !sinVentas && (
        <Seccion titulo={`Ventas por ${nombreDim.toLowerCase()}`}>
          <div className="grid gap-4">
            <Tabs value={datos.filtros.dim} onChange={(v) => cambiar("dim")(v)} tabs={datos.opciones.dimensiones.map((d) => ({ key: d.value, label: d.label }))} />
            {top.length > 0 && (
              <div className="w-full min-w-0 overflow-x-auto">
                <div className="h-[260px] w-full" style={{ minWidth: `${Math.max(480, top.length * 70)}px` }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={top} margin={{ top: 8, right: 12, bottom: 4, left: 8 }}>
                      <CartesianGrid stroke="var(--line)" strokeDasharray="3 4" vertical={false} />
                      <XAxis dataKey="n" tickLine={false} axisLine={{ stroke: "var(--line)" }} tick={{ fontSize: 10 }} interval={0} tickFormatter={(v: string) => (v.length > 14 ? v.slice(0, 13) + "…" : v)} />
                      <YAxis tickFormatter={(v) => numero(Number(v), 0)} tickLine={false} axisLine={false} width={64} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v, n) => [soles(Number(v)), String(n)]} contentStyle={{ borderRadius: 8, borderColor: "var(--line)", backgroundColor: "var(--surface)" }} />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                      <Bar dataKey="a" name="Actual" fill={COLOR_A} radius={2} isAnimationActive={false} />
                      {hayB && <Bar dataKey="b" name="Comparación" fill={COLOR_B} radius={2} isAnimationActive={false} />}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
            <DataTable columns={columnas} rows={pag.filas} pagination={pag.props} rowKey={(x) => x.key} loading={cargando}
              empty={datos.filas.length ? "Nada coincide con la búsqueda." : "Sin ventas en el período."}
              search={{ value: buscar, onChange: setBuscar, placeholder: `Buscar ${nombreDim.toLowerCase()}…` }} />
            {datos.total_filas > datos.filas.length && <p className="text-[12px] text-muted">Se muestran las {numero(datos.filas.length)} con más venta de {numero(datos.total_filas)}.</p>}
          </div>
        </Seccion>
      )}

      {datos && hayB && (
        <div className="grid gap-4 lg:grid-cols-2">
          {([["Lo que más sube", datos.cambios.sube ?? [], "text-ok"], ["Lo que más baja", datos.cambios.baja ?? [], "text-bad"]] as const).map(([t, lista, color]) => (
            <Seccion key={t} titulo={t}>
              {lista.length ? (
                <ul className="grid gap-1.5 text-[13px]">
                  {lista.map((x) => <li key={x.name} className="flex justify-between gap-3"><span className="truncate">{x.name}</span><b className={`tabular-nums ${color}`}>{x.d > 0 ? "+" : ""}{soles(x.d)}</b></li>)}
                </ul>
              ) : <p className="text-[12.5px] text-muted">Nada</p>}
            </Seccion>
          ))}
        </div>
      )}

      {datos && datos.abc.length > 0 && (
        <Seccion titulo="Productos ABC">
          <div className="grid gap-3">
            <p className="text-[12.5px] text-muted">A: {conteoAbc.A} productos hacen el 80 % de la venta · B: {conteoAbc.B} el siguiente 15 % · C: {conteoAbc.C} el último 5 %. Los C son candidatos a revisar precio, exhibición o retirarlos.</p>
            <DataTable columns={colAbc} rows={pagAbc.filas} pagination={pagAbc.props} rowKey={(x) => x.key} empty="Ningún producto con estos filtros."
              search={{ value: buscarAbc, onChange: setBuscarAbc, placeholder: "Buscar producto…" }}
              toolbar={<FiltroSelect etiqueta="Clase" todos="todas" ancho={140} value={clase} onChange={setClase} options={["A", "B", "C"].map((c) => ({ value: c, label: c }))} />} />
          </div>
        </Seccion>
      )}
    </div>
  );
}
