"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Badge, Cifra, DataTable, FiltroFecha, FiltroSelect, MapView, PageHeader, StatusBadge, type Column, type MapRoute } from "@/components/ui";
import { fechaHora } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { Avance, Seccion, Vacio, hoyLima, useDatos, useOpciones } from "@/modulos/del/comunes";
import { PARADA, R, RUTA, hora } from "@/modulos/del/tipos";

type ParadaMapa = { id: string; seq: number; status: string; eta: string | null; pedido: string; cliente: string | null; distrito: string | null; lat: number | null; lng: number | null; atrasada: boolean; fuera_radio: boolean };
type RutaMapa = {
  id: string; code: string; status: string; mode: string; repartidor: string | null; plate: string | null; empresa: string | null; franja?: string;
  posicion: { lat: number; lng: number; at: string; fuente: string } | null; paradas: ParadaMapa[]; total: number; hechas: number; atrasadas: number; local: [number, number];
};
type Mapa = { rutas: RutaMapa[]; fuera_radio: { ruta: string; parada: number; pedido: string; distancia_m: number; hora: string }[]; radio_m: number };

const COLORES_RUTA = ["#7c1d38", "#1d4ed8", "#0f766e", "#b45309", "#6d28d9", "#be123c"];

/** Seguimiento en mapa: rutas en curso con su última posición, paradas hechas y atrasadas, entregas fuera del radio. */
export default function Seguimiento() {
  return <Suspense><Pantalla /></Suspense>;
}

function Pantalla() {
  const router = useRouter();
  const [dia, setDia] = useState(useSearchParams().get("fecha") ?? hoyLima());
  const [local, setLocal] = useState("");
  const [ruta, setRuta] = useState("");
  const [buscar, setBuscar] = useState("");
  const op = useOpciones(dia);
  const { datos, error, cargando, recargar } = useDatos<Mapa>(`/v1/del/mapa?fecha=${dia}${local ? `&establishment_id=${local}` : ""}`);
  useEffect(() => { const t = window.setInterval(recargar, 60000); return () => window.clearInterval(t); }, [recargar]);

  const todas = useMemo(() => datos?.rutas ?? [], [datos]);
  const enCurso = useMemo(() => todas.filter((r) => r.status === "IN_ROUTE").length, [todas]);
  const totalParadas = useMemo(() => todas.reduce((s, r) => s + r.total, 0), [todas]);
  const entregadas = useMemo(() => todas.reduce((s, r) => s + r.hechas, 0), [todas]);
  const atrasadas = useMemo(() => todas.reduce((s, r) => s + r.atrasadas, 0), [todas]);
  const fueraRadio = datos?.fuera_radio.length ?? 0;

  const vistas = useMemo(() => todas.filter((r) => !ruta || r.id === ruta), [todas, ruta]);
  const puntos = useMemo(() => vistas.flatMap((r) => [
    ...(r.posicion ? [{
      id: `pos-${r.id}`,
      lat: r.posicion.lat,
      lng: r.posicion.lng,
      label: `Ahora ${r.code}`,
      title: `${r.repartidor ?? r.empresa ?? ""} · ${fechaHora(r.posicion.at)}`,
      color: "#1d4ed8",
    }] : []),
    ...r.paradas.filter((p) => p.lat !== null && p.lng !== null).map((p) => ({
      id: p.id,
      lat: p.lat!,
      lng: p.lng!,
      label: `${r.code}·${p.seq}`,
      title: `${p.pedido} · ${p.cliente ?? ""}`,
      color: p.status === "DELIVERED" ? "#15803d" : p.status === "NOT_DELIVERED" ? "#dc2626" : p.atrasada ? "#d97706" : "#7c1d38",
      muted: !["PENDING", "ARRIVED"].includes(p.status),
    })),
  ]), [vistas]);

  const lineas: MapRoute[] = useMemo(() => vistas.map((r, idx) => {
    const pts: { lat: number; lng: number }[] = [];
    if (r.local?.length === 2) pts.push({ lat: r.local[0], lng: r.local[1] });
    r.paradas.forEach((p) => { if (p.lat !== null && p.lng !== null) pts.push({ lat: p.lat, lng: p.lng }); });
    return { id: r.id, color: COLORES_RUTA[idx % COLORES_RUTA.length], points: pts };
  }).filter((x) => x.points.length >= 2), [vistas]);

  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    if (!q) return todas;
    return todas.filter((r) => `${r.code} ${r.repartidor ?? ""} ${r.plate ?? ""} ${r.empresa ?? ""}`.toLowerCase().includes(q));
  }, [todas, buscar]);
  const pag = usePaginaLocal(filtradas, `${dia}|${local}|${buscar}`, 10);

  const cols: Column<RutaMapa>[] = [
    { key: "code", header: "Ruta", render: (r) => <span className="font-semibold text-ink">{r.code}</span> },
    { key: "asignado", header: "Repartidor / Empresa", render: (r) => r.mode === "THIRD_PARTY" ? (r.empresa ?? "Tercero") : `${r.plate ?? "—"} · ${r.repartidor ?? "—"}` },
    { key: "estado", header: "Estado", render: (r) => <StatusBadge status={r.status} labels={RUTA} /> },
    { key: "avance", header: "Avance", render: (r) => <span className="flex items-center gap-1.5">{r.hechas}/{r.total}{r.atrasadas > 0 && <Badge tone="warn">{r.atrasadas} atras.</Badge>}</span> },
    { key: "visto", header: "Última señal", render: (r) => r.posicion ? hora(r.posicion.at) : "—" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Dónde va cada ruta: la última posición del repartidor, las paradas hechas y las atrasadas, y las entregas tomadas lejos del pin. Se actualiza cada minuto." />
      <div className="flex flex-wrap items-end gap-3">
        <FiltroFecha etiqueta="Fecha" value={dia} onChange={(v) => setDia(v || hoyLima())} />
        {(op.datos?.locales.length ?? 0) > 1 && (
          <FiltroSelect etiqueta="Local" todos="Todos" value={local} onChange={setLocal}
            options={(op.datos?.locales ?? []).map((l) => ({ value: l.id, label: `${l.code} · ${l.name}` }))} />
        )}
      </div>
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Cifra titulo="Rutas en curso" valor={String(enCurso)} destacada detalle={`de ${todas.length} en el día`} />
        <Cifra titulo="Paradas totales" valor={String(totalParadas)} />
        <Cifra titulo="Entregadas hoy" valor={String(entregadas)} tono="ok" />
        <Cifra titulo="Atrasadas" valor={String(atrasadas)} tono={atrasadas > 0 ? "warn" : undefined} />
        <Cifra titulo="Fuera del radio" valor={String(fueraRadio)} tono={fueraRadio > 0 ? "bad" : undefined} detalle={datos ? `> ${datos.radio_m} m del pin` : undefined} />
      </div>

      {cargando ? <Vacio>Cargando…</Vacio> : !todas.length ? <Vacio>No hay rutas para esta fecha.</Vacio> : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Seccion titulo="Mapa en vivo">
              {puntos.length ? <MapView height={420} points={puntos} routes={lineas} /> : <Vacio>Aún no hay posiciones.</Vacio>}
              <div className="mt-2 flex flex-wrap gap-3 text-[11.5px] text-muted">
                <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[#1d4ed8]" /> Posición actual</span>
                <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[#7c1d38]" /> Pendiente</span>
                <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[#d97706]" /> Atrasada</span>
                <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[#15803d]" /> Entregada</span>
                <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[#dc2626]" /> No entregada</span>
              </div>
            </Seccion>
            <div className="space-y-3">
              {datos!.fuera_radio.length > 0 && (
                <Alert tone="warn" title={`Entregas a más de ${datos!.radio_m} m del pin`}>
                  {datos!.fuera_radio.map((f) => <span key={`${f.ruta}-${f.parada}`} className="block">{f.ruta} · parada {f.parada} · {f.pedido}: {Math.round(f.distancia_m)} m</span>)}
                </Alert>
              )}
              {todas.map((r) => (
                <div key={r.id} className={`rounded-xl border bg-surface p-3 shadow-card ${ruta === r.id ? "border-primary" : "border-line"}`}>
                  <button type="button" className="w-full cursor-pointer text-left" onClick={() => setRuta(ruta === r.id ? "" : r.id)}>
                    <span className="flex items-center justify-between gap-2"><span className="text-[14.5px] font-semibold text-ink">{r.code}</span><StatusBadge status={r.status} labels={RUTA} /></span>
                    <span className="block text-[12.5px] text-muted">{r.mode === "THIRD_PARTY" ? r.empresa : `${r.plate ?? ""} · ${r.repartidor ?? ""}`}{r.posicion ? ` · visto ${hora(r.posicion.at)}` : ""}</span>
                    <span className="mt-1.5 block"><Avance valor={r.total ? (r.hechas / r.total) * 100 : 0} tono={r.atrasadas ? "warn" : undefined} /></span>
                    <span className="mt-1 flex flex-wrap gap-1 text-[12px]">
                      <Badge>{r.hechas}/{r.total} hechas</Badge>{r.atrasadas > 0 && <Badge tone="warn">{r.atrasadas} atrasada(s)</Badge>}
                    </span>
                  </button>
                  {ruta === r.id && (
                    <ul className="mt-2 divide-y divide-line">
                      {r.paradas.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-2 py-1.5 text-[12.5px]">
                          <span className="min-w-0 truncate">{p.seq}. {p.cliente ?? p.pedido} · ~{hora(p.eta)}{p.atrasada ? " · atrasada" : ""}{p.fuera_radio ? " · fuera del radio" : ""}</span>
                          <StatusBadge status={p.status} labels={PARADA} />
                        </li>
                      ))}
                      <li className="pt-2"><button type="button" className="cursor-pointer text-[12.5px] font-medium text-primary" onClick={() => router.push(`${R.hoja}?id=${r.id}`)}>Abrir hoja de ruta</button></li>
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>

          <DataTable
            rows={pag.filas}
            rowKey={(r) => r.id}
            columns={cols}
            empty="Sin rutas."
            pagination={pag.props}
            search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar ruta, repartidor o placa..." }}
            onRowClick={(r) => router.push(`${R.hoja}?id=${r.id}`)}
          />
        </>
      )}
    </div>
  );
}
