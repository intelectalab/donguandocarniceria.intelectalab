"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Plus, Route as RutaIcono, Split } from "lucide-react";
import { Alert, Badge, Button, Checkbox, Cifra, DataTable, Field, FiltroFecha, FiltroSelect, MapView, Modal, PageHeader, Select, StatusBadge, toast, type Column, type MapRoute } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { kg, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useAlAbrir } from "@/modulos/alm/comunes";
import { Avance, Seccion, TarjetaRuta, Vacio, hoyLima, useDatos, useOpciones } from "@/modulos/del/comunes";
import { PEDIDO, R, type RutaResumen } from "@/modulos/del/tipos";
import { PropuestaRutas } from "@/modulos/del/PropuestaRutas";

type PedidoPlan = {
  id: string; number: string; status: string; cliente: string | null; customer_id: string | null; address_id: string | null; establishment_id: string; zona: string | null; franja: string | null; slot_id: string | null;
  direccion: string | null; distrito: string | null; lat: number; lng: number; con_pin: boolean; kg: number; cobrar: number; preparacion: string | null;
  ruta: { id: string; code: string; seq: number } | null;
};
type Plan = { pedidos: PedidoPlan[]; rutas: RutaResumen[] };

const PALETA_RUTAS = ["#7c1d38", "#1d4ed8", "#15803d", "#b45309", "#6d28d9", "#0f766e", "#be123c"];

/** Planificador: pedidos de delivery del día por zona y franja, en el mapa; crear rutas y agregar pedidos. */
export default function Planificador() {
  const router = useRouter();
  const [dia, setDia] = useState(hoyLima());
  // ?fecha= al volver del mapa de la dirección («Poner pin»), para seguir en el mismo día.
  useAlAbrir((p) => { const f = p.get("fecha"); if (f && /^\d{4}-\d{2}-\d{2}$/.test(f)) setDia(f); });
  const op = useOpciones(dia);
  const [local, setLocal] = useState("");
  const localId = local || op.datos?.locales[0]?.id || "";
  const plan = useDatos<Plan>(localId ? `/v1/del/planificador?fecha=${dia}&establishment_id=${localId}` : null);
  const [zona, setZona] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const [buscar, setBuscar] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const [crear, setCrear] = useState(false);
  const [agregar, setAgregar] = useState(false);
  const [proponer, setProponer] = useState(false);

  const todosPedidos = useMemo(() => plan.datos?.pedidos ?? [], [plan.datos]);
  const pedidos = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return todosPedidos.filter((p) => {
      if (zona && p.zona !== zona) return false;
      if (estadoFiltro === "LIBRES" && (p.ruta || ["DELIVERED", "IN_ROUTE"].includes(p.status))) return false;
      if (estadoFiltro === "EN_RUTA" && !p.ruta) return false;
      if (estadoFiltro && estadoFiltro !== "LIBRES" && estadoFiltro !== "EN_RUTA" && p.status !== estadoFiltro) return false;
      if (!q) return true;
      return `${p.number} ${p.cliente ?? ""} ${p.direccion ?? ""} ${p.distrito ?? ""} ${p.zona ?? ""} ${p.ruta?.code ?? ""}`.toLowerCase().includes(q);
    });
  }, [todosPedidos, zona, estadoFiltro, buscar]);

  const pag = usePaginaLocal(pedidos, `${dia}|${localId}|${zona}|${estadoFiltro}|${buscar}`, 15);
  const libres = useMemo(() => todosPedidos.filter((p) => !p.ruta && p.status !== "DELIVERED" && p.status !== "IN_ROUTE"), [todosPedidos]);
  const listosSinRuta = useMemo(() => libres.filter((p) => p.status === "READY").length, [libres]);
  const porPrepararSinRuta = useMemo(() => libres.filter((p) => p.status !== "READY").length, [libres]);
  const zonas = useMemo(() => [...new Set(todosPedidos.map((p) => p.zona).filter(Boolean))] as string[], [todosPedidos]);
  const elegidos = libres.filter((p) => sel.includes(p.id));
  const editables = (plan.datos?.rutas ?? []).filter((r) => ["PLANNED", "LOADING"].includes(r.status));
  const puede = op.datos?.puede.planificar;

  const { coloresRuta, lineasMapa } = useMemo(() => {
    const mapaColores = new Map<string, string>();
    const porRuta = new Map<string, { seq: number; pos: { lat: number; lng: number } }[]>();
    (plan.datos?.rutas ?? []).forEach((r, idx) => mapaColores.set(r.id, PALETA_RUTAS[idx % PALETA_RUTAS.length]));
    todosPedidos.forEach((p) => {
      if (!p.ruta) return;
      if (!mapaColores.has(p.ruta.id)) mapaColores.set(p.ruta.id, PALETA_RUTAS[mapaColores.size % PALETA_RUTAS.length]);
      const arr = porRuta.get(p.ruta.id) ?? [];
      arr.push({ seq: p.ruta.seq, pos: { lat: p.lat, lng: p.lng } });
      porRuta.set(p.ruta.id, arr);
    });
    const routes: MapRoute[] = [];
    porRuta.forEach((pts, rId) => {
      if (pts.length < 2) return;
      pts.sort((a, b) => a.seq - b.seq);
      routes.push({ id: rId, color: mapaColores.get(rId), points: pts.map((x) => x.pos) });
    });
    return { coloresRuta: mapaColores, lineasMapa: routes };
  }, [plan.datos?.rutas, todosPedidos]);

  const cols: Column<PedidoPlan>[] = [
    {
      key: "sel",
      header: "",
      render: (p) => (
        <Checkbox
          checked={sel.includes(p.id)}
          disabled={!puede || !!p.ruta || ["IN_ROUTE", "DELIVERED"].includes(p.status)}
          onChange={(v) => setSel((s) => (v ? [...s, p.id] : s.filter((x) => x !== p.id)))}
          label=""
        />
      ),
    },
    {
      key: "pedido",
      header: "Pedido",
      render: (p) => (
        <div>
          <span className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => router.push(`/m/ped/ped-03?id=${p.id}`)}
              className="cursor-pointer font-mono font-semibold text-primary underline underline-offset-2"
            >
              {p.number}
            </button>
            <StatusBadge status={p.status} labels={PEDIDO} />
            {!p.con_pin && (p.address_id
              ? <button type="button" title="Marcar en el mapa la ubicación de esta dirección del cliente"
                  onClick={() => router.push(`/m/cli/cli-06?direccion=${p.address_id}&volver=${encodeURIComponent(`/m/del/del-01?fecha=${dia}`)}`)}
                  className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-warn-soft px-2 py-0.5 text-[12px] font-semibold text-warn underline-offset-2 hover:underline">
                  <MapPin size={12} aria-hidden /> Poner pin
                </button>
              : <Badge tone="warn">Sin pin</Badge>)}
          </span>
          <span className="block text-[12px] text-muted">{p.cliente ?? "—"}</span>
        </div>
      ),
    },
    {
      key: "destino",
      header: "Zona / Dirección",
      render: (p) => (
        <div className="max-w-[220px]">
          <span className="block truncate text-[12.5px] text-ink">{p.direccion ?? "Sin dirección"}{p.distrito ? `, ${p.distrito}` : ""}</span>
          <span className="block text-[12px] text-muted">{p.zona ?? "Sin zona"} · {p.franja ?? "sin franja"}</span>
        </div>
      ),
    },
    {
      key: "carga",
      header: "Peso / Cobro",
      align: "right",
      render: (p) => (
        <div className="text-right">
          <span className="block font-medium text-ink">{kg(p.kg)}</span>
          {p.cobrar > 0 && <span className="block text-[12px] text-muted">Cobrar {soles(p.cobrar)}</span>}
        </div>
      ),
    },
    {
      key: "ruta",
      header: "Ruta",
      render: (p) => p.ruta ? <Badge tone="primary">{p.ruta.code} · #{p.ruta.seq}</Badge> : <span className="text-[12px] text-muted">Sin asignar</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Arma las rutas del día: pide una propuesta de rutas o elige los pedidos (por zona y franja, mirando el mapa) y crea la ruta. El orden de las paradas se calcula solo para que el recorrido sea corto."
        actions={puede && libres.length > 0 && dia >= hoyLima() ? <Button variant="primary" icon={Split} onClick={() => setProponer(true)}>Proponer rutas</Button> : undefined} />
      <div className="flex flex-wrap items-end gap-3">
        <FiltroFecha etiqueta="Fecha de entrega" value={dia} onChange={(v) => { setDia(v || hoyLima()); setSel([]); }} />
        {(op.datos?.locales.length ?? 0) > 1 && (
          <FiltroSelect etiqueta="Local" todos="" value={localId} onChange={(v) => { setLocal(v); setSel([]); }}
            options={(op.datos?.locales ?? []).map((l) => ({ value: l.id, label: `${l.code} · ${l.name}` }))} />
        )}
        <FiltroSelect etiqueta="Zona" value={zona} onChange={setZona} todos="Todas" options={zonas.map((z) => ({ value: z, label: z }))} />
      </div>
      {(op.error || plan.error) && <Alert tone="bad">{op.error || plan.error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Pedidos del día" valor={String(todosPedidos.length)} detalle={`${kg(todosPedidos.reduce((s, p) => s + p.kg, 0))} en total`} destacada />
        <Cifra titulo="Listos sin ruta" valor={String(listosSinRuta)} tono={listosSinRuta > 0 ? "ok" : undefined} detalle="Preparados para despachar" />
        <Cifra titulo="Por preparar sin ruta" valor={String(porPrepararSinRuta)} tono={porPrepararSinRuta > 0 ? "warn" : undefined} detalle="Pendientes de preparación" />
        <Cifra titulo="Rutas del día" valor={String(plan.datos?.rutas.length ?? 0)} detalle={`${editables.length} editable(s)`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {pedidos.length > 0 && (
            <Seccion titulo="Mapa de pedidos y rutas">
              <MapView
                height={320}
                routes={lineasMapa}
                points={pedidos.map((p) => ({
                  id: p.id,
                  lat: p.lat,
                  lng: p.lng,
                  label: p.ruta ? `${p.ruta.code}·${p.ruta.seq}` : p.number.slice(-4),
                  title: `${p.number} · ${p.cliente ?? ""}`,
                  color: p.ruta ? coloresRuta.get(p.ruta.id) : sel.includes(p.id) ? "#15803d" : "#7c1d38",
                  muted: !!p.ruta,
                }))}
                onSelect={(id) => setSel((s) => (s.includes(id) || !libres.some((p) => p.id === id) ? s : [...s, id]))}
              />
              <p className="mt-2 flex items-center gap-1 text-[12px] text-muted"><MapPin size={13} /> Toca un pin libre para marcarlo (en verde los seleccionados). Cada ruta tiene su color y recorrido.</p>
            </Seccion>
          )}
          <DataTable
            rows={pag.filas}
            rowKey={(p) => p.id}
            columns={cols}
            loading={plan.cargando}
            empty="No hay pedidos de delivery para esta fecha."
            pagination={pag.props}
            search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente o dirección..." }}
            toolbar={
              <>
                <FiltroSelect
                  etiqueta="Estado"
                  value={estadoFiltro}
                  onChange={setEstadoFiltro}
                  todos="Todos"
                  options={[
                    { value: "LIBRES", label: "Sin ruta" },
                    { value: "EN_RUTA", label: "Ya en ruta" },
                    { value: "READY", label: "Listos" },
                    { value: "PREPARING", label: "En preparación" },
                    { value: "CONFIRMED", label: "Confirmados" },
                  ]}
                />
                {puede && (
                  <>
                    <Button size="sm" variant="primary" icon={Plus} disabled={!elegidos.length} onClick={() => setCrear(true)}>Crear ruta{elegidos.length ? ` (${elegidos.length})` : ""}</Button>
                    <Button size="sm" variant="secondary" disabled={!elegidos.length || !editables.length} onClick={() => setAgregar(true)}>Agregar a ruta</Button>
                  </>
                )}
              </>
            }
          />
        </div>
        <Seccion titulo={`Rutas (${plan.datos?.rutas.length ?? 0})`}>
          {!plan.datos?.rutas.length ? <Vacio>Aún no hay rutas para esta fecha.</Vacio> : (
            <div className="space-y-3">
              {plan.datos.rutas.map((r) => {
                const capKg = op.datos?.vehiculos.find((v) => v.id === r.vehicle_id)?.capacity_kg ?? null;
                const cap = capKg && capKg > 0 ? (r.kg / capKg) * 100 : null;
                const paradasRuta = todosPedidos
                  .filter((p) => p.ruta?.id === r.id)
                  .sort((a, b) => (a.ruta?.seq ?? 0) - (b.ruta?.seq ?? 0));
                return (
                  <TarjetaRuta key={r.id} r={r} onClick={() => router.push(`${R.hoja}?id=${r.id}`)}>
                    <div className="space-y-2.5">
                      {cap !== null && capKg !== null ? (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11.5px] text-muted">
                            <span>Capacidad usada</span>
                            <span className={cap > 100 ? "font-semibold text-bad" : ""}>{kg(r.kg)} / {kg(capKg)} ({Math.round(cap)}%)</span>
                          </div>
                          <Avance valor={cap} tono={cap > 100 ? "bad" : cap > 85 ? "warn" : undefined} />
                        </div>
                      ) : r.paradas > 0 ? (
                        <Avance valor={(r.entregadas / r.paradas) * 100} />
                      ) : null}

                      {paradasRuta.length > 0 && (
                        <ol className="space-y-1.5 text-[12.5px]">
                          {paradasRuta.map((p) => (
                            <li key={p.id} className="flex items-center justify-between gap-2">
                              <span className="min-w-0 truncate">
                                <span className="font-semibold text-ink">{p.ruta?.seq}.</span>{" "}
                                <button
                                  type="button"
                                  onClick={() => router.push(`/m/ped/ped-03?id=${p.id}`)}
                                  className="cursor-pointer font-mono font-medium text-primary underline underline-offset-2"
                                >
                                  {p.number}
                                </button>{" "}
                                <span className="text-muted">{p.zona ?? p.distrito ?? p.cliente ?? ""}</span>
                              </span>
                              <StatusBadge status={p.status} labels={PEDIDO} />
                            </li>
                          ))}
                        </ol>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        {["PLANNED", "LOADING"].includes(r.status) && puede && (
                          <Button size="sm" variant="primary" onClick={() => router.push(`${R.asignacion}?fecha=${dia}`)}>Asignar</Button>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => router.push(`${R.hoja}?id=${r.id}`)}>Hoja de ruta</Button>
                      </div>
                    </div>
                  </TarjetaRuta>
                );
              })}
            </div>
          )}
        </Seccion>
      </div>

      {crear && op.datos && (
        <CrearRuta dia={dia} local={localId} franjas={op.datos.franjas.filter((f) => f.establishment_id === localId && !f.zone_id)}
          franjaSugerida={elegidos[0]?.slot_id ?? ""} pedidos={elegidos.map((p) => p.id)}
          onClose={() => setCrear(false)} onListo={(id) => { setCrear(false); setSel([]); router.push(`${R.hoja}?id=${id}`); }} />
      )}
      {proponer && localId && (
        <PropuestaRutas dia={dia} local={localId} onClose={() => setProponer(false)} onListo={() => { setProponer(false); setSel([]); plan.recargar(); }} />
      )}
      {agregar && (
        <Modal open onClose={() => setAgregar(false)} title={`Agregar ${elegidos.length} pedido(s)`} size="sm">
          <div className="space-y-2">
            {editables.map((r) => (
              <Button key={r.id} className="w-full justify-start" icon={RutaIcono} onClick={async () => {
                try {
                  await api(`/v1/del/rutas/${r.id}/paradas`, { method: "POST", body: { order_ids: elegidos.map((p) => p.id) } });
                  toast.ok(`Agregados a ${r.code}.`);
                  setAgregar(false); setSel([]); plan.recargar();
                } catch (e) { toast.error(mensajeDe(e)); }
              }}>{r.code} · {r.paradas} parada(s)</Button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function CrearRuta({ dia, local, franjas, franjaSugerida, pedidos, onClose, onListo }: {
  dia: string; local: string; franjas: { id: string; name: string; slot_from: string; slot_to: string }[]; franjaSugerida: string; pedidos: string[];
  onClose: () => void; onListo: (id: string) => void;
}) {
  const [franja, setFranja] = useState(franjas.some((f) => f.id === franjaSugerida) ? franjaSugerida : "");
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal open onClose={onClose} title="Nueva ruta" size="sm" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} onClick={async () => {
          setOcupado(true);
          try {
            const h = await api<{ ruta: { id: string; code: string } }>("/v1/del/rutas", { method: "POST", body: { route_date: dia, establishment_id: local, slot_id: franja || null, order_ids: pedidos } });
            toast.ok(`Ruta ${h.ruta.code} creada.`);
            onListo(h.ruta.id);
          } catch (e) { toast.error(mensajeDe(e)); } finally { setOcupado(false); }
        }}>Crear con {pedidos.length} pedido(s)</Button>
      </>
    }>
      <Field label="Franja de la ruta" hint="Da el código de la ruta y la hora de salida para las horas estimadas.">
        <Select value={franja} onChange={(e) => setFranja(e.target.value)} placeholder="Sin franja"
          options={franjas.map((f) => ({ value: f.id, label: `${f.name} (${f.slot_from.slice(0, 5)}–${f.slot_to.slice(0, 5)})` }))} />
      </Field>
    </Modal>
  );
}
