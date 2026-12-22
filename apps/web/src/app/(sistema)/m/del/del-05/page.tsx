"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, Banknote, CheckCircle2, ChevronDown, ChevronRight, MapPin, MessageCircle, Navigation, PackageX, Phone, Receipt, Truck, XCircle } from "lucide-react";
import { Alert, Badge, Button, Field, Input, Modal, Select, StatusBadge, Tabs, Textarea, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, soles } from "@/lib/formato";
import { BarraApp, BarraCola, posicionActual, usePosicion } from "@/modulos/del/App";
import { Firma, Foto } from "@/modulos/del/Captura";
import { enviar, nuevoId } from "@/modulos/del/cola";
import { Avance, Seccion, Vacio, hoyLima, useDatosOffline, useOpciones } from "@/modulos/del/comunes";
import { MapaRuta } from "@/modulos/del/MapaRuta";
import { EVENTOS_RUTA, PARADA, R, conWaze, hora, horaDelEstado, lista, navegar, type Hoja, type Opciones, type Parada, type RutaResumen } from "@/modulos/del/tipos";
import { RechazoParcial } from "@/modulos/del/RechazoParcial";

/** DEL-05 App: parada. Navegar, «Llegué», llamar o escribir, cobro contra entrega, entrega con foto y código o firma, entrega con rechazo parcial, no entregado e incidencias. */
export default function ParadaApp() {
  return <Suspense><Pantalla /></Suspense>;
}

function Pantalla() {
  const q = useSearchParams();
  const id = q.get("id");
  const ruta = q.get("ruta");
  if (!id || !ruta) return <AutoParada rutaParam={ruta} />;
  return <Detalle id={id} ruta={ruta} />;
}

/** Si se entra directo a «App: parada», abre automáticamente la siguiente parada pendiente de la ruta activa. */
function AutoParada({ rutaParam }: { rutaParam: string | null }) {
  const { datos, error, cargando } = useDatosOffline<{ data: RutaResumen[] }>(rutaParam ? null : `/v1/del/app/rutas?fecha=${hoyLima()}`);
  // Rutas asignadas que aún no salen: se avisan arriba con su botón para cargar las bolsas.
  const porCargar = rutaParam ? [] : (datos?.data ?? []).filter((r) => ["PLANNED", "LOADING"].includes(r.status));
  const rutaId = rutaParam ?? datos?.data.find((r) => r.status === "IN_ROUTE")?.id ?? null;
  const hoja = useDatosOffline<Hoja>(rutaId ? `/v1/del/app/rutas/${rutaId}` : null);
  const avisos = porCargar.length ? <div className="mx-auto max-w-[640px] space-y-3 pb-3">{porCargar.map((r) => <PorCargar key={r.id} r={r} />)}</div> : null;

  if (cargando || hoja.cargando) return <div className="mx-auto max-w-[640px] pb-20"><Vacio>Buscando tu siguiente parada…</Vacio><BarraApp activa="parada" rutaId={rutaId} /></div>;
  if (error || hoja.error) return <div className="mx-auto max-w-[640px] pb-20"><Alert tone="bad">{error || hoja.error}</Alert><BarraApp activa="parada" rutaId={rutaId} /></div>;
  if (!rutaId || !hoja.datos) {
    return (
      <div className="mx-auto max-w-[640px] space-y-4 pb-20">
        {avisos}
        {!porCargar.length && <Alert tone="info">No tienes una ruta en camino. Cuando te asignen una, aparece aquí para cargar sus bolsas.</Alert>}
        <BarraApp activa="parada" />
      </div>
    );
  }
  const parada = hoja.datos.paradas.find((p) => ["PENDING", "ARRIVED"].includes(p.status)) ?? hoja.datos.paradas[0];
  if (!parada) {
    return (
      <div className="mx-auto max-w-[640px] space-y-4 pb-20">
        <Alert tone="info">La ruta {hoja.datos.ruta.code} no tiene paradas asignadas.</Alert>
        <BarraApp activa="parada" rutaId={rutaId} />
      </div>
    );
  }
  return <>{avisos}<Detalle id={parada.id} ruta={rutaId} /></>;
}

/** Aviso de una ruta asignada que aún no sale: cuántas bolsas lleva cargadas y el botón para cargar el resto. */
function PorCargar({ r }: { r: RutaResumen }) {
  const router = useRouter();
  return (
    <section aria-label={`Ruta ${r.code} por cargar`} className="rounded-2xl border border-warn/40 bg-warn-soft p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-warn"><Truck size={18} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-ink">Tienes una ruta por cargar</p>
          <p className="text-[13px] text-muted">
            {r.code}{r.franja ? ` · ${r.franja}` : ""} · {r.paradas} parada{r.paradas === 1 ? "" : "s"} · {r.cargadas} de {r.bolsas} bolsa{r.bolsas === 1 ? "" : "s"} cargada{r.bolsas === 1 ? "" : "s"}
          </p>
        </div>
      </div>
      <Button className="mt-3 w-full" variant="primary" icon={Truck} onClick={() => router.push(`${R.hoja}?id=${r.id}`)}>Cargar bolsas y salir</Button>
    </section>
  );
}

type Modo = null | "cobro" | "entrega" | "rechazo" | "falla" | "incidencia" | "derivar";

function Detalle({ id, ruta }: { id: string; ruta: string }) {
  const router = useRouter();
  const op = useOpciones();
  const { datos: h, error, cargando, recargar } = useDatosOffline<Hoja>(`/v1/del/app/rutas/${ruta}`);
  const [modo, setModo] = useState<Modo>(null);
  const [otrasAbiertas, setOtrasAbiertas] = useState(false);
  // Flujo guiado de 4 pasos (03-app-de-campo-pwa): al pulsar «Sí, entregué» pasa a cobro (si aplica) o foto.
  const [pasoEntrega, setPasoEntrega] = useState<"decidir" | "cobrar" | "foto">("decidir");
  const [cobrandoRapido, setCobrandoRapido] = useState(false);
  // Lo hecho sin señal: se muestra como hecho mientras la cola lo envía.
  const [local, setLocal] = useState<Record<string, string>>({});
  const [cobradoLocal, setCobradoLocal] = useState<Record<string, boolean>>({});
  usePosicion(ruta, h?.ruta.status === "IN_ROUTE", op.datos?.parametros.intervalo_s ?? 120);

  if (cargando || !op.datos) return <Vacio>Cargando…</Vacio>;
  if (error || !h) return <Alert tone="bad">{error || "No se encontró la ruta."}</Alert>;
  const p0 = h.paradas.find((x) => x.id === id);
  if (!p0) return <Alert tone="bad">La parada ya no está en la ruta.</Alert>;
  const p: Parada = {
    ...p0,
    status: local[p0.id] ?? p0.status,
    pendiente: cobradoLocal[p0.id] ? 0 : p0.pendiente,
  };
  const abierta = h.ruta.status === "IN_ROUTE" && ["PENDING", "ARRIVED"].includes(p.status);
  const siguiente = h.paradas.find((x) => x.seq > p.seq && ["PENDING", "ARRIVED"].includes(x.status) && !local[x.id]);
  const hechas = h.paradas.filter((x) => !["PENDING", "ARRIVED"].includes(local[x.id] ?? x.status)).length;

  function hecho(estado: string, sinSenal: boolean, texto: string, avanzar = false) {
    if (sinSenal) { setLocal((l) => ({ ...l, [p.id]: estado })); toast.info(`${texto} Sin señal: se envía al volver la conexión.`); }
    else { toast.ok(texto); recargar(); }
    setModo(null);
    if (avanzar && siguiente) {
      setPasoEntrega("decidir");
      router.push(`${R.parada}?id=${siguiente.id}&ruta=${ruta}`);
    }
  }

  async function llegue() {
    const pos = await posicionActual();
    try {
      const r = await enviar({ type: "ARRIVED", stop_id: p.id, resumen: `Llegada a la parada ${p.seq}`, payload: { ...(pos ?? {}), occurred_at: new Date().toISOString() } });
      setPasoEntrega("decidir");
      hecho("ARRIVED", r === null, "Llegada registrada.");
    } catch (e) { toast.error(mensajeDe(e)); }
  }

  async function cobrarEfectivoRapido() {
    setCobrandoRapido(true);
    try {
      const pos = await posicionActual();
      const r = await enviar({
        type: "COD_COLLECTED",
        stop_id: p.id,
        resumen: `Cobro de ${soles(p.pendiente)} (parada ${p.seq})`,
        payload: { method: "CASH", amount: p.pendiente, reference: null, card_last4: null, ...(pos ?? {}), occurred_at: new Date().toISOString() },
      });
      setCobradoLocal((c) => ({ ...c, [p.id]: true }));
      if (r === null) toast.info("Cobro guardado sin señal: se envía al volver la conexión.");
      else { toast.ok("Cobro registrado."); recargar(); }
      setPasoEntrega("foto");
      setModo("entrega");
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setCobrandoRapido(false);
    }
  }

  async function contacto(via: "CALL" | "WHATSAPP") {
    try {
      const r = await api<{ url: string }>(`/v1/del/app/paradas/${p.id}/contacto`, { method: "POST", body: { via } });
      window.location.href = r.url;
    } catch (e) { toast.error(mensajeDe(e)); }
  }

  return (
    <div className="mx-auto max-w-[640px] space-y-4 pb-24 text-[16px] md:pb-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" icon={ArrowLeft} onClick={() => router.push(`${R.app}?ruta=${ruta}`)}>Mi ruta</Button>
        <span className="text-[13.5px] font-semibold text-muted">{hechas} de {h.paradas.length} paradas</span>
      </div>
      <Avance valor={h.paradas.length ? (hechas / h.paradas.length) * 100 : 0} />
      <BarraCola onSincronizado={() => { setLocal({}); setCobradoLocal({}); recargar(); }} />
      <MapaRuta hoja={h} parada={p.id} height={180} />
      <Seccion>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-muted">{p.status === "PENDING" ? "Vas a" : `Parada ${p.seq} de ${h.paradas.length}`} · {p.pedido}</p>
            <p className="text-[20px] font-bold text-ink">{p.cliente}</p>
          </div>
          <span className="flex shrink-0 flex-col items-end gap-0.5">
            <StatusBadge status={p.status} labels={PARADA} />
            {horaDelEstado(p) && <span className="text-[12px] text-muted tabular-nums">{hora(horaDelEstado(p))}</span>}
          </span>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-[16px] font-medium text-ink"><MapPin size={18} className="mt-0.5 shrink-0 text-primary" />{p.direccion}{p.distrito ? `, ${p.distrito}` : ""}</p>
        {p.referencia && <p className="pl-6 text-[14px] text-muted">{p.referencia}</p>}
        {!p.con_pin && <p className="pl-6 text-[13px] text-warn">Sin pin: la navegación va al centro de la zona.</p>}
        <div className="mt-3 grid grid-cols-2 gap-2 text-[14px]">
          <span>Franja <b>{p.franja ?? "—"}</b></span><span>Llega ~<b>{hora(p.eta)}</b></span>
          <span>{p.bolsas.length} bolsa(s)</span><span>Tel. {p.telefono}{p.senal === "WHATSAPP_ONLY" ? " (solo WhatsApp)" : p.senal === "NO_SIGNAL" ? " (sin señal)" : ""}</span>
        </div>
        {p.pendiente > 0 ? (
          <p className="mt-3 rounded-lg bg-warn-soft px-3 py-2 text-[16px] text-ink">Cobrar <b>{soles(p.pendiente)}</b>{p.medio ? ` · ${op.datos.medios[p.medio] ?? p.medio}` : ""}</p>
        ) : p.cobrar > 0 ? <p className="mt-3 text-[14px] font-medium text-ok">Cobrado {soles(p.cobrado)}</p> : <p className="mt-3 text-[14px] text-muted">Pagado antes: no se cobra.</p>}
        {p.notas && <p className="mt-2 text-[14px] text-muted">Nota: {p.notas}</p>}
        {p.pod_distance_m !== null && <p className="mt-2 text-[13.5px] text-muted">Entregado {fechaHora(p.closed_at)} a {Math.round(p.pod_distance_m)} m del pin.</p>}
        {p.motivo && <p className="mt-2 text-[14px] text-bad">No entregado: {p.motivo}</p>}
      </Seccion>

      {/* Flujo guiado «una pantalla, una decisión» (botones principales 64 px, secundarios 56 px) */}
      {abierta && p.status === "PENDING" && (
        <div className="space-y-3">
          <a href={navegar(p.lat, p.lng)} target="_blank" rel="noopener noreferrer"
            className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-primary px-4 text-[17px] font-bold text-primary-ink shadow-sm">
            <Navigation size={22} /> Ir con Maps
          </a>
          <div className="grid grid-cols-3 gap-2">
            <a href={conWaze(p.lat, p.lng)} target="_blank" rel="noopener noreferrer"
              className="flex min-h-[56px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 text-[14px] font-semibold text-ink">
              <Navigation size={17} /> Waze
            </a>
            <button type="button" disabled={p.senal === "WHATSAPP_ONLY"} onClick={() => void contacto("CALL")}
              className="flex min-h-[56px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 text-[14px] font-semibold text-ink disabled:opacity-40">
              <Phone size={17} /> Llamar
            </button>
            <button type="button" onClick={() => void contacto("WHATSAPP")}
              className="flex min-h-[56px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 text-[14px] font-semibold text-ink">
              <MessageCircle size={17} /> WhatsApp
            </button>
          </div>
          <button type="button" onClick={() => void llegue()}
            className="flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-ok px-4 text-[18px] font-bold text-white shadow-sm active:scale-[0.99]">
            <MapPin size={22} /> Ya llegué
          </button>
        </div>
      )}

      {abierta && p.status === "ARRIVED" && pasoEntrega === "decidir" && (
        <Seccion>
          <p className="mb-3 text-center font-display text-[19px] font-bold text-ink">¿Pudiste entregar el pedido?</p>
          <div className="space-y-3">
            <button type="button"
              onClick={() => {
                if (p.pendiente > 0) setPasoEntrega("cobrar");
                else { setPasoEntrega("foto"); setModo("entrega"); }
              }}
              className="flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[18px] font-bold text-primary-ink shadow-sm active:scale-[0.99]">
              <CheckCircle2 size={22} /> Sí, entregué
            </button>
            <button type="button" onClick={() => setModo("falla")}
              className="flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-bad/50 bg-bad-soft/40 px-4 text-[16px] font-semibold text-bad">
              <XCircle size={20} /> No pude entregar
            </button>
          </div>
        </Seccion>
      )}

      {abierta && p.status === "ARRIVED" && pasoEntrega === "cobrar" && p.pendiente > 0 && (
        <Seccion>
          <p className="text-center text-[15px] font-medium text-muted">¿Cuánto cobraste?</p>
          <p className="my-2 text-center font-display text-[42px] leading-none font-extrabold text-ink tabular-nums">{soles(p.pendiente)}</p>
          {/* El botón grande registra efectivo: solo va primero si el pedido se paga en efectivo (o no dice cómo).
              Si el pedido dice Yape, Plin o tarjeta, primero va ese medio (con su número de operación). */}
          <div className={`mt-4 flex gap-2.5 ${p.medio && p.medio !== "CASH" ? "flex-col-reverse" : "flex-col"}`}>
            <button type="button" disabled={cobrandoRapido} onClick={() => void cobrarEfectivoRapido()}
              className={p.medio && p.medio !== "CASH"
                ? "flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-[15px] font-semibold text-ink disabled:opacity-60"
                : "flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[18px] font-bold text-primary-ink shadow-sm disabled:opacity-60"}>
              <Banknote size={22} /> {cobrandoRapido ? "Registrando…" : `Sí, cobré ${soles(p.pendiente)} en efectivo`}
            </button>
            <button type="button" onClick={() => setModo("cobro")}
              className={p.medio && p.medio !== "CASH"
                ? "flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[18px] font-bold text-primary-ink shadow-sm"
                : "flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-[15px] font-semibold text-ink"}>
              {p.medio && p.medio !== "CASH" ? `Pagó con ${op.datos?.medios[p.medio] ?? "otro medio"}` : "Pagó con Yape, Plin o tarjeta"}
            </button>
          </div>
        </Seccion>
      )}

      {abierta && p.status === "ARRIVED" && (pasoEntrega === "foto" || (pasoEntrega === "cobrar" && p.pendiente <= 0)) && (
        <Seccion>
          <p className="mb-3 text-center font-display text-[19px] font-bold text-ink">Toma una foto de la entrega</p>
          <button type="button" onClick={() => setModo("entrega")}
            className="flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[18px] font-bold text-primary-ink shadow-sm">
            <CheckCircle2 size={22} /> Foto y cerrar parada
          </button>
        </Seccion>
      )}

      {!abierta && h.ruta.status === "IN_ROUTE" && siguiente && (
        <button type="button" onClick={() => router.push(`${R.parada}?id=${siguiente.id}&ruta=${ruta}`)}
          className="flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[17px] font-bold text-primary-ink shadow-sm">
          Listo, siguiente parada: {siguiente.seq}. {siguiente.cliente}
        </button>
      )}

      {h.ruta.status !== "IN_ROUTE" && ["PENDING"].includes(p.status) && <Alert tone="info">La ruta aún no sale: las acciones se habilitan con la ruta EN RUTA.</Alert>}

      {/* Otras opciones secundarias plegadas para mantener 1 solo botón principal en pantalla */}
      <div className="rounded-xl border border-line bg-surface">
        <button type="button" onClick={() => setOtrasAbiertas((v) => !v)}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-between px-4 text-[15px] font-semibold text-muted hover:text-ink">
          <span className="flex items-center gap-2">{otrasAbiertas ? <ChevronDown size={18} /> : <ChevronRight size={18} />} Otras opciones</span>
          <span className="text-right text-[12.5px]">Rechazo parcial, incidencia, derivar a externo</span>
        </button>
        {otrasAbiertas && (
          <div className="grid gap-2 border-t border-line p-3">
            <Button className="min-h-[48px] w-full" icon={Receipt} onClick={() => router.push(`${R.ticket}?parada=${p.id}`)}>Ticket de entrega</Button>
            {abierta && (
              <>
                <Button className="min-h-[48px] w-full" icon={PackageX} onClick={() => setModo("rechazo")}>Entregar con rechazo parcial</Button>
                <Button className="min-h-[48px] w-full" icon={AlertTriangle} onClick={() => setModo("incidencia")}>Reportar incidencia</Button>
                <Button className="min-h-[48px] w-full" icon={Truck} onClick={() => setModo("derivar")}>Derivar a motorizado externo</Button>
              </>
            )}
          </div>
        )}
      </div>

      <HistorialParada eventos={h.eventos.filter((e) => e.stop_id === p.id && e.event_type !== "POSITION")} />

      {modo === "cobro" && <Cobro p={p} op={op.datos} onClose={() => setModo(null)} onListo={(s) => { setCobradoLocal((c) => ({ ...c, [p.id]: true })); hecho(p.status, s, "Cobro registrado."); setPasoEntrega("foto"); }} />}
      {modo === "entrega" && <Entrega p={p} exige={!!op.datos?.parametros.exige_prueba} onClose={() => setModo(null)} onListo={(s) => hecho("DELIVERED", s, "Entrega registrada.", true)} />}
      {modo === "rechazo" && <RechazoParcial p={p} op={op.datos} onClose={() => setModo(null)} onListo={() => { setModo(null); recargar(); }} />}
      {modo === "falla" && <Falla p={p} op={op.datos} onClose={() => setModo(null)} onListo={(s) => hecho("FAILED", s, "No entregado registrado.", true)} />}
      {modo === "incidencia" && <Incidencia p={p} op={op.datos} onClose={() => setModo(null)} onListo={(s) => hecho(p.status, s, "Incidencia enviada a control.")} />}
      {modo === "derivar" && <Derivar p={p} op={op.datos} onClose={() => setModo(null)} onListo={() => hecho("HANDED_OFF", false, "Pedido derivado al motorizado externo.", true)} />}
      <BarraApp activa="parada" rutaId={ruta} />
    </div>
  );
}

/** Lo que quedó registrado en la parada (incidencias, llegada, cobro, cierre), con su hora: lo ve el repartidor y control en DEL-07. */
function HistorialParada({ eventos }: { eventos: Hoja["eventos"] }) {
  if (!eventos.length) return null;
  const incidencias = eventos.filter((e) => e.event_type === "INCIDENT").length;
  return (
    <Seccion titulo={incidencias ? `Historial de la parada · ${incidencias} incidencia${incidencias > 1 ? "s" : ""}` : "Historial de la parada"}>
      <ol className="divide-y divide-line">
        {eventos.map((e) => (
          <li key={e.id} className="flex gap-3 py-2.5">
            <span className="w-11 shrink-0 text-[13px] font-semibold text-ink tabular-nums">{hora(e.occurred_at)}</span>
            <span className="min-w-0 flex-1">
              <span className={`block text-[13.5px] font-semibold ${e.event_type === "INCIDENT" ? "text-warn" : "text-ink"}`}>{EVENTOS_RUTA[e.event_type] ?? e.event_type}</span>
              {e.notes && <span className="block text-[12.5px] break-words text-muted">{e.notes}</span>}
              {e.usuario && <span className="block text-[11.5px] text-muted">{e.usuario}</span>}
            </span>
          </li>
        ))}
      </ol>
    </Seccion>
  );
}

function Cobro({ p, op, onClose, onListo }: { p: Parada; op: Opciones; onClose: () => void; onListo: (sinSenal: boolean) => void }) {
  const [medio, setMedio] = useState(p.medio && op.medios[p.medio] ? p.medio : "CASH");
  const [ref, setRef] = useState("");
  const [tarjeta, setTarjeta] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const pideRef = medio === "YAPE" || medio === "PLIN";
  return (
    <Modal open onClose={onClose} title={`Cobrar ${soles(p.pendiente)}`} description="Solo con los medios de la empresa. El monto es el de la parada." footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={(pideRef && !ref.trim()) || (medio === "CARD" && tarjeta !== "" && !/^\d{4}$/.test(tarjeta))} onClick={async () => {
          setOcupado(true);
          try {
            const pos = await posicionActual();
            const r = await enviar({ type: "COD_COLLECTED", stop_id: p.id, resumen: `Cobro de ${soles(p.pendiente)} (parada ${p.seq})`,
              payload: { method: medio, amount: p.pendiente, reference: ref.trim() || null, card_last4: medio === "CARD" && tarjeta ? tarjeta : null, ...(pos ?? {}), occurred_at: new Date().toISOString() } });
            onListo(r === null);
          } catch (e) { toast.error(mensajeDe(e)); } finally { setOcupado(false); }
        }}>Registrar cobro</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Medio"><Select value={medio} onChange={(e) => setMedio(e.target.value)} options={lista(op.medios)} /></Field>
        {pideRef && <Field label="N.º de operación" required><Input inputMode="numeric" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>}
        {medio === "CARD" && <Field label="N.º de operación del voucher (opcional)"><Input inputMode="numeric" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>}
        {medio === "CARD" && <Field label="4 últimos dígitos de la tarjeta (opcional)"><Input inputMode="numeric" maxLength={4} value={tarjeta} onChange={(e) => setTarjeta(e.target.value.replace(/\D/g, ""))} /></Field>}
        {medio === "CASH" && <p className="text-[12.5px] text-muted">El efectivo queda en tu caja de repartidor y se liquida al volver.</p>}
      </div>
    </Modal>
  );
}

function Entrega({ p, exige, onClose, onListo }: { p: Parada; exige: boolean; onClose: () => void; onListo: (sinSenal: boolean) => void }) {
  const [foto, setFoto] = useState<string | null>(null);
  const [abierto, setMostrarExtra] = useState(false);
  // GC-10 #64: si la empresa lo exige, el código o la firma se piden siempre.
  const mostrarExtra = exige || abierto;
  const [prueba, setPrueba] = useState<"codigo" | "firma">("codigo");
  const [codigo, setCodigo] = useState("");
  const [firma, setFirma] = useState<string | null>(null);
  const [recibe, setRecibe] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const codigoValido = !codigo || /^\d{4}$/.test(codigo);
  const pruebaLista = prueba === "codigo" ? /^\d{4}$/.test(codigo) : !!firma;
  const listo = !!foto && (exige ? pruebaLista : (!mostrarExtra || prueba !== "codigo" || codigoValido));
  return (
    <Modal open onClose={onClose} title="Entregar pedido" description={exige ? "Toma la foto del pedido entregado y escribe el código del cliente o pide su firma." : "Toma la foto del pedido entregado para cerrar la parada. Código y firma son opcionales."} footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={!listo} onClick={async () => {
          setOcupado(true);
          try {
            const pos = await posicionActual();
            const r = await enviar<{ outside_radius: boolean; distance_m: number | null }>({ type: "DELIVERED", stop_id: p.id, resumen: `Entrega de la parada ${p.seq}`, client_event_id: nuevoId(),
              payload: { photo_data: foto, code: mostrarExtra && prueba === "codigo" && codigo ? codigo : null, signature_data: mostrarExtra && prueba === "firma" ? firma : null, receiver: recibe.trim() || null, ...(pos ?? {}), occurred_at: new Date().toISOString() } });
            if (r?.outside_radius) toast.info(`La prueba se tomó a ${Math.round(r.distance_m ?? 0)} m del pin: control recibe el aviso.`);
            onListo(r === null);
          } catch (e) { toast.error(mensajeDe(e)); } finally { setOcupado(false); }
        }}>Listo, confirmar entrega</Button>
      </>
    }>
      <div className="space-y-4">
        <Field label="Foto del pedido entregado" required><Foto valor={foto} onChange={setFoto} /></Field>
        <Field label="Quién recibe (opcional)"><Input value={recibe} onChange={(e) => setRecibe(e.target.value)} /></Field>
        <div className="rounded-xl border border-line bg-bg/50">
          {exige ? <p className="px-3.5 pt-3 text-[13.5px] font-semibold text-ink">Código o firma del cliente (obligatorio)</p> : (
          <button type="button" onClick={() => setMostrarExtra((v) => !v)}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-between px-3.5 text-[13.5px] font-semibold text-muted hover:text-ink">
            <span className="flex items-center gap-1.5">{mostrarExtra ? <ChevronDown size={16} /> : <ChevronRight size={16} />} Agregar código o firma (opcional)</span>
          </button>)}
          {mostrarExtra && (
            <div className="space-y-3 border-t border-line p-3">
              <Tabs value={prueba} onChange={setPrueba} tabs={[{ key: "codigo", label: "Código" }, { key: "firma", label: "Firma" }]} />
              {prueba === "codigo" ? (
                <Field label={exige ? "Código de entrega" : "Código de entrega (opcional)"} hint="4 dígitos del mensaje «va en camino».">
                  <Input inputMode="numeric" maxLength={4} autoComplete="off" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} className="text-center font-mono text-[20px] tracking-[0.4em]" />
                </Field>
              ) : <Firma onChange={setFirma} />}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Falla({ p, op, onClose, onListo }: { p: Parada; op: Opciones; onClose: () => void; onListo: (sinSenal: boolean) => void }) {
  const [motivo, setMotivo] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [nota, setNota] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal open onClose={onClose} title="No entregado" description="Elige el motivo y toma una foto (fachada, timbre o producto). Las bolsas vuelven al almacén." footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="danger" loading={ocupado} disabled={!motivo || !foto || (motivo === "OTHER" && !nota.trim())} onClick={async () => {
          setOcupado(true);
          try {
            const pos = await posicionActual();
            const r = await enviar({ type: "FAILED", stop_id: p.id, resumen: `No entregado en la parada ${p.seq}`,
              payload: { reason: motivo, photo_data: foto, notes: nota.trim() || null, ...(pos ?? {}), occurred_at: new Date().toISOString() } });
            onListo(r === null);
          } catch (e) { toast.error(mensajeDe(e)); } finally { setOcupado(false); }
        }}>Registrar</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Elige el motivo" required>
          <div className="grid gap-2">
            {lista(op.motivos).map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMotivo(m.value)}
                className={`flex min-h-[56px] w-full cursor-pointer items-center rounded-xl border px-4 text-left text-[15px] font-semibold transition-colors ${
                  motivo === m.value ? "border-primary bg-primary-soft text-primary" : "border-line bg-surface text-ink hover:border-primary"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Foto" required><Foto valor={foto} onChange={setFoto} /></Field>
        {motivo === "OTHER" && <Field label="Qué pasó" required><Textarea value={nota} onChange={(e) => setNota(e.target.value)} /></Field>}
      </div>
    </Modal>
  );
}

function Incidencia({ p, op, onClose, onListo }: { p: Parada; op: Opciones; onClose: () => void; onListo: (sinSenal: boolean) => void }) {
  const [tipo, setTipo] = useState("");
  const [nota, setNota] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal open onClose={onClose} title="Incidencia" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={!tipo} onClick={async () => {
          setOcupado(true);
          try {
            const pos = await posicionActual();
            const r = await enviar({ type: "INCIDENT", stop_id: p.id, resumen: `Incidencia en la parada ${p.seq}`, payload: { type: tipo, notes: nota.trim() || null, ...(pos ?? {}) } });
            onListo(r === null);
          } catch (e) { toast.error(mensajeDe(e)); } finally { setOcupado(false); }
        }}>Enviar a control</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Tipo" required><Select value={tipo} onChange={(e) => setTipo(e.target.value)} placeholder="Elige el tipo" options={lista(op.incidencias)} /></Field>
        <Field label="Detalle"><Textarea value={nota} onChange={(e) => setNota(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function Derivar({ p, op, onClose, onListo }: { p: Parada; op: Opciones; onClose: () => void; onListo: () => void }) {
  const [d, setD] = useState({ courier_name: "", courier_phone: "", plate: "", shipping_cost: "", paid_with: "ROUTE_CASH", note: "" });
  const [fotos, setFotos] = useState<{ courier: string | null; plate: string | null; product: string | null }>({ courier: null, plate: null, product: null });
  const [ocupado, setOcupado] = useState(false);
  const falta = [!d.courier_name.trim() && "el nombre", !d.plate.trim() && "la placa", d.shipping_cost === "" && "el costo", !fotos.courier && "la foto del motorizado",
    !fotos.plate && "la foto de la placa", !fotos.product && "la foto del producto"].filter(Boolean) as string[];
  const listo = !falta.length;
  return (
    <Modal open onClose={onClose} title="Derivar a motorizado externo" description="Con el nombre, la placa y tres fotos. El costo del envío entra como gasto de la ruta." footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={!listo} onClick={async () => {
          setOcupado(true);
          try {
            await api(`/v1/del/app/paradas/${p.id}/derivar`, { method: "POST", body: { ...d, shipping_cost: Number(d.shipping_cost), client_event_id: nuevoId(),
              photo_courier_data: fotos.courier, photo_plate_data: fotos.plate, photo_product_data: fotos.product } });
            onListo();
          } catch (e) { toast.error(mensajeDe(e)); } finally { setOcupado(false); }
        }}>Derivar</Button>
      </>
    }>
      <div className="space-y-3">
        {p.pendiente > 0 && <Badge tone="warn">Cobro pendiente {soles(p.pendiente)}: lo confirma control al cerrar la derivación.</Badge>}
        {falta.length > 0 && <p className="text-[12.5px] text-muted">Para derivar falta: {falta.join(", ")}.</p>}
        <Field label="Nombre del motorizado" required><Input value={d.courier_name} onChange={(e) => setD({ ...d, courier_name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Placa" required><Input value={d.plate} onChange={(e) => setD({ ...d, plate: e.target.value.toUpperCase() })} placeholder="1234-AB" /></Field>
          <Field label="Celular"><Input inputMode="tel" value={d.courier_phone} onChange={(e) => setD({ ...d, courier_phone: e.target.value })} /></Field>
          <Field label="Costo del envío (S/)" required><Input type="number" inputMode="decimal" min={0} value={d.shipping_cost} onChange={(e) => setD({ ...d, shipping_cost: e.target.value })} /></Field>
          <Field label="Pagado con"><Select value={d.paid_with} onChange={(e) => setD({ ...d, paid_with: e.target.value })} options={lista(op.pagado_con)} /></Field>
        </div>
        <Field label="Foto del motorizado" required><Foto valor={fotos.courier} onChange={(v) => setFotos({ ...fotos, courier: v })} /></Field>
        <Field label="Foto de la placa" required><Foto valor={fotos.plate} onChange={(v) => setFotos({ ...fotos, plate: v })} /></Field>
        <Field label="Foto del producto que le entregas" required><Foto valor={fotos.product} onChange={(v) => setFotos({ ...fotos, product: v })} /></Field>
      </div>
    </Modal>
  );
}
