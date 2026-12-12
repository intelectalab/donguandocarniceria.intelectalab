"use client";

import { MapView, type MapPoint, type MapRoute } from "@/components/ui";
import type { Hoja } from "./tipos";

/** Colores por estado de la parada (el resto, el primario del tema). */
const COLOR: Record<string, string> = {
  DELIVERED: "#16a34a", FAILED: "#dc2626", RESCHEDULED: "#d97706", HANDED_OFF: "#d97706",
};
const LOCAL = "#3f3f46";
const YO = "#2563eb";
const ABIERTA = ["PENDING", "ARRIVED"];

/**
 * Mapa de la app del repartidor (DEL-04 y DEL-05): el local, las paradas numeradas por su orden y la última posición
 * del teléfono. Sin parada, toda la ruta con el recorrido de las que faltan; con parada, solo esa, el local y la posición.
 * Si las calles no cargan, pasa solo al plano esquemático.
 */
export function MapaRuta({ hoja, parada, onParada, height = 210 }: { hoja: Hoja; parada?: string; onParada?: (id: string) => void; height?: number }) {
  const [latLocal, lngLocal] = hoja.local;
  const local = { lat: latLocal, lng: lngLocal };
  const yo = hoja.ruta.status === "IN_ROUTE" && hoja.posicion ? { lat: hoja.posicion.lat, lng: hoja.posicion.lng } : null;
  const paradas = parada ? hoja.paradas.filter((p) => p.id === parada) : hoja.paradas.filter((p) => p.status !== "CANCELLED");

  const puntos: MapPoint[] = [
    { id: "local", ...local, label: "Local", title: hoja.ruta.local_nombre ?? "Local", color: LOCAL },
    ...paradas.map((p) => ({
      id: p.id, lat: p.lat, lng: p.lng, label: String(p.seq), title: `${p.seq}. ${p.cliente ?? p.pedido}`,
      color: COLOR[p.status], muted: !parada && !ABIERTA.includes(p.status) && !COLOR[p.status],
    })),
    ...(yo ? [{ id: "yo", ...yo, label: "Tú", title: "Tu última posición", color: YO }] : []),
  ];

  const abiertas = paradas.filter((p) => ABIERTA.includes(p.status)).sort((a, b) => a.seq - b.seq);
  const recorrido: MapRoute[] = abiertas.length ? [{ id: "recorrido", points: [yo ?? local, ...abiertas.map((p) => ({ lat: p.lat, lng: p.lng }))] }] : [];

  return (
    <MapView esquema height={height} points={puntos} routes={recorrido}
      onSelect={onParada ? (id) => { if (id !== "local" && id !== "yo") onParada(id); } : undefined} />
  );
}
