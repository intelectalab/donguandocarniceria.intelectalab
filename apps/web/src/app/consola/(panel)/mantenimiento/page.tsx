"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Eraser, HardDrive, Layers, ListRestart, Megaphone, RotateCcw, Server, Trash2, TriangleAlert } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, DetailList, FiltroFecha, FiltroSelect, Modal, PageHeader, buttonClass, confirmAction, toast, type Column } from "@/components/ui";
import { mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora, numero } from "@/lib/formato";
import { useOrdenLocal, usePagina, usePaginaLocal, type Pagina } from "@/lib/paginas";
import { tamano } from "@/modulos/rsp/comun";

type Tarea = { comando: string; expresion: string; descripcion: string | null; proxima: string | null; sin_solapar: boolean };
type Estado = {
  aplicacion: { entorno: string; depuracion: boolean; php: string; laravel: string; zona: string; cache: string; cola: string; config_en_cache: boolean; rutas_en_cache: boolean; eventos_en_cache: boolean };
  disco: { libre: number; total: number };
  cola: { pendientes: number; por_cola: { cola: string; pendientes: number; en_proceso: number; mas_antiguo: string | null }[] } | null;
  fallidos: number; fallidos_24h: number; tareas: Tarea[]; ultima_limpieza: { actor_name: string; occurred_at: string; reason: string } | null;
  caches: Record<string, string>; puede: boolean;
};
type Fallido = { uuid: string; cola: string; trabajo: string; failed_at: string; error: string };
type ListaFallidos = Pagina<Fallido> & { colas: string[] };

const CACHE_TEXTO: Record<string, string> = {
  datos: "Vacía parámetros, menús y contadores guardados en caché. Se vuelven a calcular solos. Útil si un cambio de parámetros no se ve.",
  aplicacion: "Borra y vuelve a armar las cachés de configuración, rutas, eventos y vistas (como en un despliegue), y también la de datos. Útil después de cambiar el .env en el servidor.",
};

/** Mantenimiento de la plataforma: estado de la aplicación, cola de trabajos, fallidos, tareas programadas y caché. */
export default function Mantenimiento() {
  const [e, setE] = useState<Estado | null>(null);
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);

  const cargar = useCallback(() => {
    // La lista de fallidos se vuelve a pedir junto con el estado.
    apiConsola<Estado>("/mantenimiento").then((r) => { setE(r); setError(""); setRecarga((n) => n + 1); }).catch((x) => setError(mensajeDe(x)));
  }, []);
  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 60000);
    return () => clearInterval(t);
  }, [cargar]);

  async function limpiar(tipo: string) {
    if (!e) return;
    const r = await confirmAction({ title: `¿Limpiar la ${e.caches[tipo].toLowerCase()}?`, confirmLabel: "Limpiar", danger: tipo === "aplicacion",
      message: `${CACHE_TEXTO[tipo]} Afecta a toda la plataforma.`, reason: { min: 10, label: "Motivo" } });
    if (!r) return;
    try {
      const x = await apiConsola<{ hecho: string[] }>("/mantenimiento/cache", { method: "POST", body: { tipo, motivo: r.reason } });
      toast.ok(x.hecho.join(" "));
      cargar();
    } catch (err) {
      toast.error(mensajeDe(err));
    }
  }

  async function reintentarTodos() {
    if (!e) return;
    const ok = await confirmAction({ title: `¿Reintentar los ${e.fallidos} trabajos fallidos?`, confirmLabel: "Reintentar todos",
      message: "Vuelven a la cola y se procesan de nuevo. Si un trabajo envía mensajes o cobra, podría repetirse: revísalos antes." });
    if (!ok) return;
    try {
      const x = await apiConsola<{ reintentados: number }>("/mantenimiento/reintentar", { method: "POST", body: {} });
      toast.ok(`${x.reintentados} trabajos de vuelta en la cola`);
      cargar();
    } catch (err) {
      toast.error(mensajeDe(err));
    }
  }

  const a = e?.aplicacion;
  return (
    <div className="grid gap-5">
      <PageHeader description="Cómo está la aplicación, la cola de trabajos y las tareas programadas. Limpiar la caché o reintentar trabajos afecta a toda la plataforma: queda en la bitácora con tu motivo."
        actions={<Link href="/consola/anuncios" className={buttonClass("secondary")}><Megaphone size={16} /> Avisar un mantenimiento</Link>} />
      {error && <Alert tone="bad">{error}</Alert>}
      {a && (
        <>
          {a.entorno === "production" && a.depuracion && <Alert tone="bad" title="El modo de depuración está encendido en producción">Muestra detalles internos en los errores. Apágalo en el .env del servidor (APP_DEBUG=false).</Alert>}
          {a.entorno === "production" && !a.config_en_cache && <Alert tone="warn">La configuración no está en caché: la aplicación va más lenta. «Limpiar la caché de la aplicación» la vuelve a armar.</Alert>}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra titulo="Aplicación" valor={({ production: "Producción", local: "Desarrollo", staging: "Pruebas" } as Record<string, string>)[a.entorno] ?? a.entorno} detalle={`PHP ${a.php} · Laravel ${a.laravel}`} icono={Server} destacada />
            <Cifra titulo="Trabajos en cola" valor={e.cola ? numero(e.cola.pendientes) : "—"} detalle={e.cola ? "Por procesar" : `Cola: ${a.cola}`} icono={Layers} />
            <Cifra titulo="Trabajos fallidos" valor={numero(e.fallidos)} detalle={e.fallidos_24h ? `${e.fallidos_24h} en las últimas 24 h` : "Ninguno en 24 h"} icono={TriangleAlert} tono={e.fallidos ? "bad" : "ok"} />
            <Cifra titulo="Disco libre" valor={tamano(e.disco.libre)} detalle={e.disco.total ? `de ${tamano(e.disco.total)}` : undefined} icono={HardDrive}
              tono={e.disco.total && e.disco.libre / e.disco.total < 0.15 ? "warn" : undefined} />
          </div>

          <section className="grid gap-3 rounded-xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">Caché</h2>
                <p className="text-[13px] text-muted">
                  Configuración {a.config_en_cache ? "en caché" : "sin caché"} · rutas {a.rutas_en_cache ? "en caché" : "sin caché"} · eventos {a.eventos_en_cache ? "en caché" : "sin caché"} · datos en «{a.cache}».
                  {e.ultima_limpieza && ` Última limpieza: ${e.ultima_limpieza.actor_name}, ${fechaHora(e.ultima_limpieza.occurred_at)}.`}
                </p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {Object.entries(e.caches).map(([k, label]) => (
                <div key={k} className="flex items-start gap-3 rounded-lg border border-line p-3.5">
                  <Eraser size={18} className="mt-0.5 shrink-0 text-muted" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold text-ink">{label}</div>
                    <p className="text-[12.5px] text-muted">{CACHE_TEXTO[k]}</p>
                  </div>
                  {e.puede && <Button size="sm" variant={k === "aplicacion" ? "danger" : "secondary"} onClick={() => limpiar(k)}>Limpiar</Button>}
                </div>
              ))}
            </div>
          </section>

          {e.cola && e.cola.por_cola.length > 0 && (
            <section className="grid gap-2">
              <h2 className="text-[15px] font-semibold text-ink">Cola de trabajos</h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {e.cola.por_cola.map((c) => (
                  <div key={c.cola} className="rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[12.5px]">
                    <div className="font-semibold text-ink">{c.cola}</div>
                    <div className="text-muted">{numero(c.pendientes)} pendientes · {numero(c.en_proceso)} en proceso{c.mas_antiguo ? ` · el más antiguo desde ${fechaHora(c.mas_antiguo)}` : ""}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">Trabajos fallidos</h2>
          {e?.puede && e.fallidos > 0 && <Button size="sm" icon={ListRestart} onClick={reintentarTodos}>Reintentar todos</Button>}
        </div>
        {e && !e.puede
          ? <Alert tone="info">El detalle de los trabajos fallidos lleva datos de las empresas: lo ve solo quien maneja la cola (Ingeniería o Administración de plataforma).</Alert>
          : <Fallidos recarga={recarga} puede={Boolean(e?.puede)} onAbrir={setAbierto} onCambio={cargar} />}
      </section>

      <section className="grid gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink"><CalendarClock size={16} aria-hidden="true" />Tareas programadas</h2>
        <Tareas tareas={e?.tareas ?? []} cargando={!e && !error} />
      </section>

      {abierto && <FichaFallido uuid={abierto} puede={Boolean(e?.puede)} onClose={() => setAbierto(null)} onCambio={() => { setAbierto(null); cargar(); }} />}
    </div>
  );
}

function Fallidos({ recarga, puede, onAbrir, onCambio }: { recarga: number; puede: boolean; onAbrir: (u: string) => void; onCambio: () => void }) {
  const [f, setF] = useState({ cola: "", desde: "", hasta: "", search: "" });
  const [buscar, setBuscar] = useState("");
  const [lista, setLista] = useState<ListaFallidos | null>(null);
  const [error, setError] = useState("");
  const pag = usePagina(JSON.stringify(f));

  useEffect(() => {
    const t = setTimeout(() => setF((x) => (x.search === buscar.trim() ? x : { ...x, search: buscar.trim() })), 400);
    return () => clearTimeout(t);
  }, [buscar]);
  useEffect(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    apiConsola<ListaFallidos>(`/mantenimiento/fallidos?${q}&${pag.qs}`).then((r) => { setLista(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [f, pag.qs, recarga]);

  async function reintentar(x: Fallido) {
    try {
      await apiConsola("/mantenimiento/reintentar", { method: "POST", body: { uuid: x.uuid } });
      toast.ok(`${x.trabajo} de vuelta en la cola`);
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  const columnas: Column<Fallido>[] = [
    { key: "trabajo", header: "Trabajo", cardTitle: true, render: (x) => <span className="font-semibold text-ink">{x.trabajo}</span> },
    { key: "queue", sortable: true, header: "Cola", render: (x) => <Badge tone="neutral">{x.cola}</Badge> },
    { key: "failed_at", sortable: true, header: "Falló", render: (x) => <span className="whitespace-nowrap">{fechaHora(x.failed_at)}</span> },
    { key: "error", header: "Error", render: (x) => <span className="line-clamp-2 text-[12.5px] text-muted">{x.error}</span> },
    { key: "acciones", header: "", align: "right", render: (x) => (puede ? (
      <div className="flex justify-end" onClick={(e) => e.stopPropagation()}><Button size="sm" icon={RotateCcw} onClick={() => reintentar(x)}>Reintentar</Button></div>
    ) : null) },
  ];
  const hayFiltro = Boolean(f.search || f.cola || f.desde || f.hasta);
  return (
    <DataTable {...pag.orden} columns={columnas} rows={lista?.data ?? []} rowKey={(x) => x.uuid} pagination={pag.props(lista)} loading={!lista && !error} error={error}
      onRowClick={(x) => onAbrir(x.uuid)} empty={hayFiltro ? "Ningún trabajo coincide con la búsqueda o los filtros." : "No hay trabajos fallidos."}
      search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar trabajo o error…" }}
      toolbar={<>
        <FiltroSelect etiqueta="Cola" ancho={150} value={f.cola} onChange={(v) => setF({ ...f, cola: v })} options={(lista?.colas ?? []).map((c) => ({ value: c, label: c }))} />
        <FiltroFecha etiqueta="Desde" value={f.desde} max={f.hasta || undefined} onChange={(v) => setF({ ...f, desde: v })} />
        <FiltroFecha etiqueta="Hasta" value={f.hasta} min={f.desde || undefined} onChange={(v) => setF({ ...f, hasta: v })} />
      </>} />
  );
}

function Tareas({ tareas, cargando }: { tareas: Tarea[]; cargando: boolean }) {
  const [buscar, setBuscar] = useState("");
  const filtradas = useMemo(() => {
    const t = buscar.trim().toLowerCase();
    return t ? tareas.filter((x) => `${x.comando} ${x.descripcion ?? ""} ${x.expresion}`.toLowerCase().includes(t)) : tareas;
  }, [tareas, buscar]);
  const ord = useOrdenLocal(filtradas, { comando: (x) => x.comando, proxima: (x) => x.proxima, expresion: (x) => x.expresion });
  const pag = usePaginaLocal(ord.filas, buscar);
  const columnas: Column<Tarea>[] = [
    { key: "comando", sortable: true, header: "Tarea", cardTitle: true, render: (x) => <span className="font-mono text-[12.5px] text-ink">{x.comando}</span> },
    { key: "expresion", sortable: true, header: "Cuándo", render: (x) => <span className="font-mono text-[12px] text-muted">{x.expresion}</span> },
    { key: "proxima", sortable: true, header: "Próxima vez", render: (x) => (x.proxima ? <span className="whitespace-nowrap">{fechaHora(x.proxima)}</span> : "—") },
    { key: "sin_solapar", header: "Sin solaparse", hideOnMobile: true, render: (x) => (x.sin_solapar ? "Sí" : "No") },
  ];
  return (
    <DataTable {...ord.orden} columns={columnas} rows={pag.filas} rowKey={(x) => `${x.comando}-${x.expresion}`} pagination={pag.props} loading={cargando}
      empty={buscar ? "Ninguna tarea coincide con la búsqueda." : "No hay tareas programadas."}
      search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar tarea…" }} />
  );
}

function FichaFallido({ uuid, puede, onClose, onCambio }: { uuid: string; puede: boolean; onClose: () => void; onCambio: () => void }) {
  const [x, setX] = useState<(Fallido & { conexion: string; intentos: number | null }) | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let vivo = true;
    apiConsola<Fallido & { conexion: string; intentos: number | null }>(`/mantenimiento/fallidos/${uuid}`).then((r) => vivo && setX(r)).catch((e) => vivo && setError(mensajeDe(e)));
    return () => { vivo = false; };
  }, [uuid]);

  async function accion(reintentar: boolean) {
    if (!x) return;
    const r = reintentar
      ? await confirmAction({ title: `¿Reintentar ${x.trabajo}?`, confirmLabel: "Reintentar", message: "Vuelve a la cola y se procesa de nuevo." })
      : await confirmAction({ title: `¿Descartar ${x.trabajo}?`, confirmLabel: "Descartar", danger: true, message: "Se borra de los fallidos y no se vuelve a procesar.", reason: { min: 10, label: "Motivo" } });
    if (!r) return;
    try {
      if (reintentar) await apiConsola("/mantenimiento/reintentar", { method: "POST", body: { uuid: x.uuid } });
      else await apiConsola(`/mantenimiento/fallidos/${x.uuid}/descartar`, { method: "POST", body: { motivo: r.reason } });
      toast.ok(reintentar ? "De vuelta en la cola" : "Descartado");
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={x ? x.trabajo : "Trabajo fallido"}
      footer={x && puede ? (
        <>
          <Button variant="ghost" icon={Trash2} onClick={() => accion(false)}>Descartar</Button>
          <Button variant="primary" icon={RotateCcw} onClick={() => accion(true)}>Reintentar</Button>
        </>
      ) : undefined}>
      {error && <Alert tone="bad">{error}</Alert>}
      {x && (
        <div className="grid gap-4">
          <DetailList items={[
            { label: "Cola", value: `${x.cola} · ${x.conexion}` }, { label: "Falló", value: fechaHora(x.failed_at) },
            { label: "Intentos", value: x.intentos !== null ? String(x.intentos) : "—" },
          ]} />
          <pre className="max-h-[420px] overflow-auto rounded-lg border border-line bg-bg p-3 font-mono text-[11.5px] whitespace-pre-wrap text-ink">{x.error}</pre>
        </div>
      )}
    </Modal>
  );
}
