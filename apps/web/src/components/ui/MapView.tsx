"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { Map as MapaIcono, MapPin, Spline } from "lucide-react";
import { capaOsm, colorPrimario, crearMapa, encuadrar, iconoEtiqueta, iconoPin, type LatLng } from "./mapa-base";

export type MapPoint = LatLng & {
  id: string;
  /** Texto corto sobre el pin (código del local). */
  label: string;
  /** Nombre completo, al pasar el mouse. */
  title?: string;
  /** Punto apagado (inactivo): se dibuja gris. */
  muted?: boolean;
  /** Color personalizado en #RRGGBB (p. ej. verde entregado, ámbar atrasado, rojo fuera de radio). */
  color?: string;
};

export type MapRoute = {
  id: string;
  color?: string;
  points: LatLng[];
};

/**
 * Mapa de solo lectura con varios puntos (todos los locales, las paradas de una ruta…) y recorridos opcionales,
 * encuadrados para que se vean todos. Con onSelect, un clic en un punto lo abre.
 * Con esquema, un botón alterna «Ver esquema / Ver calles», y si las calles no cargan (sin señal, proveedor caído)
 * pasa solo al plano esquemático: los puntos y el recorrido sobre fondo liso, que se ven igual sin internet.
 *   <MapView points={locales.map((l) => ({ id: l.id, lat: l.lat, lng: l.lng, label: l.code }))} onSelect={editar} />
 */
export function MapView({ points, routes, onSelect, height = 320, esquema = false }: { points: MapPoint[]; routes?: MapRoute[]; onSelect?: (id: string) => void; height?: number; esquema?: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  const elegir = useRef(onSelect);
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  // Plano esquemático: sin calles. «solo» cuando pasó por sí mismo porque las calles no cargaron.
  const [plano, setPlano] = useState<null | "elegido" | "solo">(null);
  const calles = plano === null;
  useEffect(() => {
    elegir.current = onSelect;
  });

  // Se redibuja cuando cambian los puntos o recorridos (filtros, un local nuevo…).
  const clave = JSON.stringify({ points, routes: routes ?? [] });

  useEffect(() => {
    let cancelado = false;
    let quitar = () => {};
    import("leaflet").then(({ default: L }) => {
      if (cancelado || !holder.current) return;
      const { points: puntos, routes: rutas }: { points: MapPoint[]; routes: MapRoute[] } = JSON.parse(clave);
      const todos = [...puntos, ...rutas.flatMap((r) => r.points)];
      // Mientras la persona no lo haya movido, al cambiar de tamaño se vuelve a encuadrar todo.
      let movido = false;
      const m = crearMapa(L, holder.current, () => { if (!movido) encuadrar(L, m, todos); });
      if (calles) {
        capaOsm(L, () => {
          if (cancelado) return;
          if (esquema) setPlano("solo");
          else setFallo(true);
        }).addTo(m);
      }
      const color = colorPrimario();
      for (const r of rutas) {
        if (r.points.length >= 2) {
          L.polyline(r.points.map((p) => [p.lat, p.lng] as [number, number]), {
            color: r.color ?? color,
            weight: 3.5,
            opacity: 0.8,
            dashArray: "6 5",
          }).addTo(m);
        }
      }
      for (const p of puntos) {
        const pinColor = p.muted ? "#8a8a8a" : (p.color ?? color);
        const marcador = L.marker([p.lat, p.lng], { icon: iconoPin(L, pinColor), title: p.title ?? p.label, keyboard: false })
          .addTo(m);
        if (elegir.current) marcador.on("click", () => elegir.current?.(p.id));
        L.marker([p.lat, p.lng], { icon: iconoEtiqueta(L, p.label, { encimaDePin: true }), interactive: false, keyboard: false }).addTo(m);
      }
      encuadrar(L, m, todos);
      m.on("dragstart zoomstart", (e) => { if ((e as { originalEvent?: Event }).originalEvent) movido = true; });
      quitar = () => m.remove();
    }).catch(() => { if (!cancelado) setFallo(true); });
    return () => {
      cancelado = true;
      quitar();
    };
  }, [clave, intento, calles, esquema]);

  if (fallo) {
    return (
      <div style={{ height }} className="flex flex-col items-center justify-center gap-2 rounded-[9px] border border-dashed border-line bg-surface-2 px-4 text-center text-[13px] text-muted">
        <MapPin size={20} aria-hidden="true" />
        <p>No se pudo cargar el mapa. Revisa la conexión.</p>
        <button type="button" onClick={() => { setFallo(false); setIntento((n) => n + 1); }} className="cursor-pointer font-medium text-primary hover:underline">Reintentar</button>
      </div>
    );
  }

  return (
    <div className="relative isolate">
      <div ref={holder} style={{ height, ...(calles ? {} : PLANO) }} className="overflow-hidden rounded-[9px] border border-line" role="img"
        aria-label={`Mapa con ${points.length} ${points.length === 1 ? "punto" : "puntos"}: ${points.map((p) => p.title ?? p.label).join(", ")}`} />
      {esquema && (
        <div className="pointer-events-none absolute inset-x-2 top-2 z-[1000] flex items-start justify-between gap-2">
          <span className="text-[11.5px] font-medium">
            {plano === "solo" && <span className="rounded-md bg-surface/90 px-2 py-1 text-muted shadow-card">No cargaron las calles: plano esquemático</span>}
          </span>
          <button type="button" onClick={() => setPlano(calles ? "elegido" : null)}
            className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12.5px] font-semibold text-ink shadow-card hover:border-primary">
            {calles ? <><Spline size={14} aria-hidden="true" /> Ver esquema</> : <><MapaIcono size={14} aria-hidden="true" /> Ver calles</>}
          </button>
        </div>
      )}
    </div>
  );
}

/** Fondo del plano esquemático: cuadrícula suave, para que se lea como un plano y no como un mapa que no cargó. */
const PLANO = {
  backgroundColor: "var(--surface-2)",
  backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
  backgroundSize: "28px 28px",
} as const;
