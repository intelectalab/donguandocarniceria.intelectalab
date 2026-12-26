"use client";

import { useEffect, useMemo, useState } from "react";
import { Truck } from "lucide-react";
import { Alert, Badge, Button, Checkbox, MapView, Modal, toast, type MapRoute } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { kg } from "@/lib/formato";
import { Vacio } from "./comunes";

type PedidoPropuesto = { id: string; number: string; cliente: string | null; kg: number; zona: string | null; distrito: string | null; lat: number; lng: number; con_pin: boolean };
type RutaPropuesta = {
  kg: number; paradas: number; km: number; zonas: string[]; pedidos: PedidoPropuesto[];
  vehiculo: { id: string; plate: string; tipo: string; capacity_kg: number } | null; aviso: string | null;
};
type Grupo = { franja: string | null; slot_id: string | null; franja_nombre: string | null; pedidos: number; kg: number; rutas: RutaPropuesta[] };
type Propuesta = { local: [number, number]; grupos: Grupo[]; total_pedidos: number; total_rutas: number; vehiculos: number; max_paradas: number };

const COLORES = ["#7c1d38", "#1d4ed8", "#15803d", "#b45309", "#6d28d9", "#0f766e", "#be123c", "#4d7c0f"];

/**
 * DEL-01 · Propuesta de división en rutas: cuántas rutas armar con los pedidos sin ruta del día y qué pedidos van
 * en cada una (por franja, zonas juntas y capacidad de los vehículos libres). No guarda nada hasta que se acepta;
 * al aceptar, cada ruta se crea como siempre y después se puede mover todo con las herramientas del planificador.
 */
export function PropuestaRutas({ dia, local, onClose, onListo }: { dia: string; local: string; onClose: () => void; onListo: () => void }) {
  const [datos, setDatos] = useState<Propuesta | null>(null);
  const [error, setError] = useState("");
  const [fuera, setFuera] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    api<Propuesta>(`/v1/del/propuesta?fecha=${dia}&establishment_id=${local}`)
      .then((d) => { if (vigente) setDatos(d); })
      .catch((e) => { if (vigente) setError(mensajeDe(e)); });
    return () => { vigente = false; };
  }, [dia, local]);

  // Cada ruta propuesta con su clave, número y color (el mismo en la lista y en el mapa).
  const rutas = useMemo(() => {
    let n = 0;
    return (datos?.grupos ?? []).flatMap((g) => g.rutas.map((r) => {
      n++;
      return { ...r, clave: `${g.franja ?? "sin"}-${n}`, numero: n, color: COLORES[(n - 1) % COLORES.length], grupo: g };
    }));
  }, [datos]);
  const elegidas = rutas.filter((r) => !fuera.includes(r.clave));

  const mapa = useMemo(() => {
    if (!datos) return { puntos: [], lineas: [] as MapRoute[] };
    const base = { lat: datos.local[0], lng: datos.local[1] };
    return {
      puntos: [
        { id: "local", lat: base.lat, lng: base.lng, label: "Local", title: "Local", color: "#1c1917" },
        ...rutas.flatMap((r) => r.pedidos.map((p, i) => ({
          id: p.id, lat: p.lat, lng: p.lng, label: `R${r.numero}·${i + 1}`, title: `${p.number} · ${p.cliente ?? ""}`,
          color: r.color, muted: fuera.includes(r.clave),
        }))),
      ],
      lineas: rutas.filter((r) => !fuera.includes(r.clave))
        .map((r) => ({ id: r.clave, color: r.color, points: [base, ...r.pedidos.map((p) => ({ lat: p.lat, lng: p.lng })), base] })),
    };
  }, [datos, rutas, fuera]);

  const crear = async () => {
    setOcupado(true);
    let hechas = 0;
    const fallas: string[] = [];
    for (const r of elegidas) {
      try {
        await api("/v1/del/rutas", { method: "POST", body: { route_date: dia, establishment_id: local, slot_id: r.grupo.slot_id, order_ids: r.pedidos.map((p) => p.id) } });
        hechas++;
      } catch (e) {
        fallas.push(`Ruta ${r.numero}: ${mensajeDe(e)}`);
      }
    }
    setOcupado(false);
    if (hechas) toast.ok(hechas === 1 ? "Se creó 1 ruta." : `Se crearon ${hechas} rutas.`);
    if (fallas.length) { setError(fallas.join(" · ")); if (hechas) onListo(); return; }
    onListo();
  };

  return (
    <Modal open onClose={onClose} size="xl" title="Propuesta de rutas"
      description="Una sugerencia con los pedidos que aún no tienen ruta: respeta la franja de cada cliente, junta los pedidos de una misma zona y no pasa la capacidad de los vehículos libres. Nada se guarda hasta que la aceptes, y después puedes mover, quitar o agregar pedidos como siempre."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" loading={ocupado} disabled={!elegidas.length} onClick={crear}>
            {elegidas.length === 1 ? "Crear 1 ruta" : `Crear ${elegidas.length} rutas`}
          </Button>
        </>
      }>
      {error && <Alert tone="bad">{error}</Alert>}
      {!datos && !error && <p className="py-6 text-center text-[13px] text-muted">Armando la propuesta…</p>}
      {datos && !datos.total_pedidos && <Vacio>No hay pedidos sin ruta para esta fecha: no hay nada que proponer.</Vacio>}
      {datos && datos.total_pedidos > 0 && (
        <div className="space-y-4">
          <p className="text-[13.5px] text-ink">
            <strong>{datos.total_pedidos} pedido(s) sin ruta</strong> en <strong>{datos.total_rutas} ruta(s)</strong>
            {datos.vehiculos ? ` · ${datos.vehiculos} vehículo(s) activo(s) en el local` : " · el local no tiene vehículos activos"}
            {` · hasta ${datos.max_paradas} paradas por ruta`}.
          </p>
          <MapView height={300} points={mapa.puntos} routes={mapa.lineas} />
          {datos.grupos.map((g) => (
            <section key={g.franja ?? "sin"} className="space-y-2">
              <h3 className="text-[13px] font-semibold text-ink">
                {g.franja ? `Franja ${g.franja}${g.franja_nombre && g.franja_nombre.replace(/\s/g, "") !== g.franja.replace(/\s/g, "") ? ` · ${g.franja_nombre}` : ""}` : "Sin franja"}
                <span className="font-normal text-muted"> · {g.pedidos} pedido(s) · {kg(g.kg)}</span>
              </h3>
              <div className="grid gap-2 md:grid-cols-2">
                {rutas.filter((r) => r.grupo === g).map((r) => {
                  const incluida = !fuera.includes(r.clave);
                  return (
                    <div key={r.clave} className={`rounded-xl border p-3 ${incluida ? "border-line bg-surface" : "border-dashed border-line bg-surface-2 opacity-70"}`}>
                      <div className="flex items-start justify-between gap-2">
                        <Checkbox checked={incluida} onChange={(v) => setFuera((f) => (v ? f.filter((x) => x !== r.clave) : [...f, r.clave]))}
                          label={<span className="inline-flex items-center gap-2 font-semibold"><span aria-hidden className="size-3 rounded-full" style={{ background: r.color }} />Ruta {r.numero}</span>} />
                        <span className="text-right text-[13.5px] text-muted">{r.paradas} parada(s) · {kg(r.kg)} · {r.km.toLocaleString("es-PE")} km aprox.</span>
                      </div>
                      <p className="mt-1 text-[13.5px] text-muted">{r.zonas.length ? r.zonas.join(", ") : "Sin zona"}</p>
                      {r.vehiculo ? (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13.5px] text-ink">
                          <Truck size={14} aria-hidden /> Sugerido: <strong>{r.vehiculo.plate}</strong> ({r.vehiculo.tipo}, carga hasta {Math.round(r.vehiculo.capacity_kg).toLocaleString("es-PE")} kg)
                        </p>
                      ) : r.aviso ? <p className="mt-1.5 text-[13.5px] text-warn">{r.aviso}</p> : null}
                      <details className="mt-1.5 text-[13.5px]">
                        <summary className="cursor-pointer text-primary">Ver pedidos en orden</summary>
                        <ol className="mt-1 space-y-0.5">
                          {r.pedidos.map((p, i) => (
                            <li key={p.id} className="flex justify-between gap-2">
                              <span className="min-w-0 truncate"><span className="font-semibold">{i + 1}.</span> <span className="font-mono">{p.number}</span> <span className="text-muted">{p.cliente ?? ""}</span></span>
                              <span className="flex shrink-0 items-center gap-1">{!p.con_pin && <Badge tone="warn">Sin pin</Badge>}{kg(p.kg)}</span>
                            </li>
                          ))}
                        </ol>
                      </details>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <p className="text-[13.5px] text-muted">El vehículo sugerido es solo una ayuda: el vehículo y el repartidor se asignan después en «Asignar», como siempre. Los pedidos sin pin se ubican por su zona, así que su lugar en la ruta es aproximado.</p>
        </div>
      )}
    </Modal>
  );
}
