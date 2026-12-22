"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Camera, CheckCircle2, ClipboardCheck, MapPin, PackageMinus, Refrigerator, Truck } from "lucide-react";
import { Alert, Badge, Button, Field, Input, StatusBadge, Textarea, confirmAction, toast } from "@/components/ui";
import { api, apiImagen, mensajeDe } from "@/lib/api";
import { fecha, fechaHora, numero, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { Panel, Sub, n, num, useDatos } from "@/modulos/canales/comunes";
import type { Num } from "@/modulos/canales/comunes";
import { ESTADO_VISITA, TIPO_EQUIPO } from "./tipos";

type Conteo = { counted?: string | number | null; returned?: string | number | null; expired?: string | number | null; surplus_reason?: string; return_reason?: string; expire_reason?: string };
type Linea = { key: string; variant_id: string; variant_name: string; sku: string; lot_code: string | null; expiry_date: string | null; days_left: number | null; recalled: boolean;
  opening: number; delivered: number; theo: number; price: number; entry: Conteo | null };
type Propuesta = Linea & { propose: number; reason: string };
type Sugerencia = { variant_id: string; variant_name: string; counted: number; sold_window: number; daily: number; days_to_next: number; max_qty: number; suggested: number; qty: number; reason: string; unit_price: number };
type Contado = { id: string; variant_name: string; lot_code: string | null; opening_qty: string; delivered_qty: string; counted_qty: string; returned_qty: string; expired_qty: string; surplus_qty: string; sold_qty: string; unit_price: string; return_reason: string | null };
type Foto = { id: string; kind: string; photo_url: string; equipment_loan_id: string | null; temp_c: Num; taken_at: string };
type Equipo = { id: string; asset_code: string; equipment_type: string; description: string | null };
export type VisitaApp = {
  id: string; status: string; planned_date: string; started_at: string | null; finished_at: string | null; checkin_distance_m: Num; checkin_reason: string | null; sale_date: string | null;
  urgent: boolean; notes: string | null; visitor_name: string | null; min_photos: number; radius_m: number;
  point: { id: string; point_name: string; legal_name: string; lat: Num; lng: Num };
  draft: { counts: Record<string, Conteo>; sugg: Record<string, { qty: number; reason: string }>; reported_sale_date: string | null };
  lines: Linea[]; counts: Contado[]; proposals: Propuesta[]; suggestions: Sugerencia[]; photos: Foto[]; equipment: Equipo[];
  deliveries: { id: string; number: string; status: string; gre_series: string | null; gre_number: number | null }[];
  unsettled_amount?: Num;
  settle?: { due: boolean; next: string | null; every: number };
  settlement?: { id: string; number: string; status: string; gross_amount: Num; commission_amount: Num; net_amount: Num; due_date: string } | null;
};
export type Paso = "conteo" | "retiros" | "fotos" | "reposicion";

const PASOS: { key: Paso; code: string; label: string; icon: typeof ClipboardCheck }[] = [
  { key: "conteo", code: "csg-09", label: "Conteo", icon: ClipboardCheck }, { key: "retiros", code: "csg-10", label: "Retiros", icon: PackageMinus },
  { key: "fotos", code: "csg-11", label: "Fotos y equipo", icon: Camera }, { key: "reposicion", code: "csg-12", label: "Reposición", icon: Truck },
];
const val = (x: string | number | null | undefined) => (x === null || x === undefined || x === "" ? null : Number(x));

/** Cálculo de la app, igual al del servidor: vendido = teórico − contado − devuelto − retirado; si sale negativo es sobrante. */
export function calcular(l: Linea, c: Conteo | undefined) {
  const contado = val(c?.counted);
  const resto = l.theo - (val(c?.returned) ?? 0) - (val(c?.expired) ?? 0);
  if (contado === null) return { sold: null, surplus: 0 };
  const d = Math.round((resto - contado) * 1000) / 1000;
  return d >= 0 ? { sold: d, surplus: 0 } : { sold: 0, surplus: -d };
}

/** «Por liquidar» del prototipo: lo vendido según este conteo más la venta de visitas anteriores que aún no se liquida. */
function PorLiquidar({ v, cuenta }: { v: VisitaApp; cuenta: (k: string) => Conteo }) {
  const ahora = v.lines.reduce((t, l) => t + (calcular(l, cuenta(l.key)).sold ?? 0) * l.price, 0);
  const antes = n(v.unsettled_amount);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
      <div><p className="text-[15px] font-semibold">Por liquidar</p>
        <Sub>{antes > 0 ? `${soles(ahora)} de este conteo + ${soles(antes)} de visitas anteriores sin liquidar` : "lo vendido desde la última visita, según tu conteo"}</Sub></div>
      <p className="text-[22px] font-bold tabular-nums">{soles(ahora + antes)}</p>
    </div>
  );
}

/** App del visitador (CSG-09 a CSG-12): una visita, en el celular, paso a paso. */
export function AppVisita({ paso }: { paso: Paso }) {
  return <Suspense><Visita paso={paso} /></Suspense>;
}

/** Lee el ?id= con useSearchParams: así, al tocar un punto de la lista (misma pantalla, otra dirección), se abre su visita. */
function Visita({ paso }: { paso: Paso }) {
  const id = useSearchParams().get("id") ?? "";
  const hoy = useDatos<{ data: { id: string; point_name: string; planned_date: string; status: string; urgent: boolean }[]; today: string }>(id === "" ? "/v1/csg/visitas/hoy" : null);
  const r = useDatos<VisitaApp>(id ? `/v1/csg/visitas/${id}` : null);
  const [local, setLocal] = useState<Record<string, Conteo>>({});
  const { permite } = useSesion();
  // Llegada, borrador, fotos y cierre exigen csg.visit.perform; la reposición, csg.delivery.dispatch.
  // Sin ellos la visita se ve en solo lectura.
  const trabaja = permite("POST", "/v1/csg/visitas/x/cerrar");
  const repone = permite("POST", "/v1/csg/visitas/x/reponer");
  const v = r.datos;

  if (id === "") return (
    <div className="mx-auto max-w-xl space-y-3">
      <p className="text-[13.5px] text-muted">Visitas de hoy{hoy.datos ? `, ${fecha(hoy.datos.today)}` : ""}. Elige una para empezar.</p>
      {hoy.cargando && <p className="text-sm text-muted">Cargando…</p>}
      {hoy.datos?.data.length === 0 && <Alert tone="info">No tienes visitas para hoy. Revisa el <Link className="underline" href="/m/csg/csg-08">plan de visitas</Link>.</Alert>}
      {hoy.datos?.data.map((x) => (
        <Link key={x.id} href={`/m/csg/csg-09?id=${x.id}`} className="flex items-center justify-between rounded-xl border border-line bg-surface p-4 shadow-card hover:border-primary">
          <div><p className="font-semibold">{x.point_name}</p><Sub>{fecha(x.planned_date)}</Sub></div>
          <div className="flex gap-1.5">{x.urgent && <Badge tone="bad">Urgente</Badge>}<StatusBadge status={x.status} labels={ESTADO_VISITA} /></div>
        </Link>
      ))}
    </div>
  );
  if (r.error) return <Alert tone="bad">{r.error}</Alert>;
  if (!v) return <p className="text-sm text-muted">Cargando…</p>;

  const enCurso = v.status === "IN_PROGRESS" && trabaja;
  const cuenta = (k: string): Conteo => ({ ...(v.draft.counts[k] ?? {}), ...(local[k] ?? {}) });
  async function guardar(k: string, cambio: Conteo) {
    setLocal((o) => ({ ...o, [k]: { ...(o[k] ?? {}), ...cambio } }));
    try { await api(`/v1/csg/visitas/${v!.id}/borrador`, { method: "PUT", body: { counts: { [k]: cambio } } }); } catch (e) { toast.error(mensajeDe(e)); }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><p className="text-[16px] font-semibold">{v.point.point_name}</p><Sub>{v.point.legal_name} · {fecha(v.planned_date)}{v.visitor_name ? ` · ${v.visitor_name}` : ""}</Sub></div>
          <div className="flex gap-1.5">{v.urgent && <Badge tone="bad">Urgente</Badge>}<StatusBadge status={v.status} labels={ESTADO_VISITA} /></div>
        </div>
        {v.urgent && v.notes && <p className="mt-2 text-[13px] text-bad">{v.notes}</p>}
        <nav className="mt-3 grid grid-cols-4 gap-1.5" aria-label="Pasos de la visita">
          {PASOS.map((p) => (
            <Link key={p.key} href={`/m/csg/${p.code}?id=${v.id}`} aria-current={p.key === paso ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center text-[12px] font-medium ${p.key === paso ? "border-primary bg-primary-soft text-primary" : "border-line text-muted hover:text-ink"}`}>
              <p.icon size={17} aria-hidden="true" />{p.label}
            </Link>
          ))}
        </nav>
      </div>
      {v.status === "PLANNED" && trabaja && <Llegada v={v} onHecho={r.recargar} />}
      {v.status === "IN_PROGRESS" && v.started_at && <p className="text-[12.5px] text-muted"><MapPin size={13} className="mr-1 inline" />Llegada {fechaHora(v.started_at)}{v.checkin_distance_m != null ? ` a ${numero(v.checkin_distance_m, 0)} m del punto` : ""}{v.checkin_reason ? ` · ${v.checkin_reason}` : ""}.</p>}
      {["MISSED", "CANCELLED"].includes(v.status) && <Alert tone="warn">Esta visita no se puede trabajar: está {ESTADO_VISITA[v.status]?.[0].toLowerCase()}.</Alert>}

      {paso === "conteo" && v.status !== "DONE" && <PorLiquidar v={v} cuenta={cuenta} />}
      {paso === "conteo" && (v.status === "DONE" ? <Resultado v={v} /> : <Panel titulo="Cuenta lo que hay en el anaquel y la congeladora">
        <div className="space-y-3">
          {v.lines.map((l) => {
            const c = cuenta(l.key);
            const k = calcular(l, c);
            return (
              <div key={l.key} className="rounded-lg border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <div><p className="font-medium">{l.variant_name}</p><Sub>{l.lot_code ? `Lote ${l.lot_code} · vence ${fecha(l.expiry_date)}` : l.sku}</Sub></div>
                  <div className="text-right text-[12.5px] text-muted">Había {numero(l.opening)}{l.delivered ? ` + entregado ${numero(l.delivered)}` : ""}<br /><strong className="text-ink">Teórico {numero(l.theo)}</strong></div>
                </div>
                <div className="mt-2 grid grid-cols-[1fr_auto] items-end gap-3">
                  <Field label="Contado"><Input inputMode="numeric" disabled={!enCurso} defaultValue={c.counted ?? ""} onBlur={(e) => guardar(l.key, { counted: e.target.value })} /></Field>
                  <div className="pb-2 text-right text-[13px]">{k.sold === null ? <span className="text-muted">Sin contar</span> : k.surplus > 0
                    ? <Badge tone="warn">Sobran {numero(k.surplus)}</Badge> : <span>Vendió <strong>{numero(k.sold)}</strong> · {soles(k.sold * l.price)}</span>}</div>
                </div>
                {k.surplus > 0 && <Field label="Motivo del sobrante" required className="mt-2">
                  <Input disabled={!enCurso} defaultValue={c.surplus_reason ?? ""} onBlur={(e) => guardar(l.key, { surplus_reason: e.target.value })} placeholder="El punto devolvió lo que tenía en su depósito" />
                </Field>}
              </div>
            );
          })}
          {!v.lines.length && <p className="text-[13px] text-muted">El punto no tiene stock para contar.</p>}
        </div>
        {enCurso && <FechaVenta v={v} />}
      </Panel>)}

      {paso === "retiros" && (v.status === "DONE" ? <Resultado v={v} /> : <>
        {v.proposals.length > 0 && <Alert tone="warn" title="Retiros que propone el sistema">Lotes por vencer o retirados por calidad. Aplica la propuesta o registra otra cantidad.</Alert>}
        <Panel titulo="Devoluciones y retiros">
          <div className="space-y-3">
            {v.lines.map((l) => {
              const c = cuenta(l.key);
              const prop = v.proposals.find((p) => p.key === l.key);
              return (
                <div key={l.key} className={`rounded-lg border p-3 ${prop ? "border-warn" : "border-line"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div><p className="font-medium">{l.variant_name}</p><Sub>{l.lot_code ? `Lote ${l.lot_code} · vence ${fecha(l.expiry_date)}` : l.sku}</Sub></div>
                    {l.recalled ? <Badge tone="bad">Lote retirado</Badge> : l.days_left !== null && l.days_left <= 3 ? <Badge tone="warn">{l.days_left < 0 ? "Vencido" : `Vence en ${l.days_left} d`}</Badge> : null}
                  </div>
                  {prop && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warn-soft px-3 py-2 text-[13px]">
                    <span>{prop.reason}: retirar {numero(prop.propose)}</span>
                    <Button size="sm" disabled={!enCurso} onClick={() => guardar(l.key, { expired: prop.propose, expire_reason: prop.reason })}>Aplicar</Button>
                  </div>}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Field label="Retiro por vencer"><Input inputMode="numeric" disabled={!enCurso} key={`e${c.expired}`} defaultValue={c.expired ?? ""} onBlur={(e) => guardar(l.key, { expired: e.target.value })} /></Field>
                    <Field label="Devolución en buen estado"><Input inputMode="numeric" disabled={!enCurso} defaultValue={c.returned ?? ""} onBlur={(e) => guardar(l.key, { returned: e.target.value })} /></Field>
                  </div>
                  {n(val(c.returned)) > 0 && <Field label="Motivo de la devolución" required className="mt-2"><Input disabled={!enCurso} defaultValue={c.return_reason ?? ""} onBlur={(e) => guardar(l.key, { return_reason: e.target.value })} placeholder="Baja rotación" /></Field>}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[12.5px] text-muted">Lo devuelto y retirado vuelve al almacén de devoluciones del local; lo vencido no se vuelve a vender.</p>
        </Panel>
      </>)}

      {paso === "fotos" && <Fotos v={v} enCurso={enCurso} onCambio={r.recargar} />}
      {paso === "reposicion" && <Reposicion v={v} puede={repone} onCambio={r.recargar} />}

      {enCurso && paso !== "reposicion" && <Cerrar v={v} onHecho={() => { setLocal({}); r.recargar(); }} />}
    </div>
  );
}

function Llegada({ v, onHecho }: { v: VisitaApp; onHecho: () => void }) {
  const [enviando, setEnviando] = useState(false);
  async function enviar(lat: number, lng: number, reason?: string) {
    try {
      await api(`/v1/csg/visitas/${v.id}/llegada`, { method: "POST", body: { lat, lng, reason } });
      toast.ok("Llegada registrada");
      onHecho();
    } catch (e) {
      const msg = mensajeDe(e);
      if (!reason && /del pin|radio/i.test(msg)) {
        const r = await confirmAction({ title: "Estás lejos del punto", message: msg, confirmLabel: "Registrar con motivo", reason: { min: 5, label: "Motivo" } });
        if (r) return enviar(lat, lng, r.reason);
      } else toast.error(msg);
    }
  }
  function llegar() {
    setEnviando(true);
    const fin = () => setEnviando(false);
    if (!navigator.geolocation) { toast.error("Este equipo no da la ubicación."); fin(); return; }
    navigator.geolocation.getCurrentPosition((p) => enviar(p.coords.latitude, p.coords.longitude).finally(fin),
      () => { toast.error("No se pudo leer la ubicación. Activa el GPS y vuelve a intentar."); fin(); }, { enableHighAccuracy: true, timeout: 15000 });
  }
  return (
    <Alert tone="info" title="Registra tu llegada">
      <p>Se toma tu ubicación: debes estar a menos de {v.radius_m} m del punto para contar.</p>
      <Button className="mt-2" variant="primary" icon={MapPin} loading={enviando} onClick={llegar}>Llegué al punto</Button>
    </Alert>
  );
}

function FechaVenta({ v }: { v: VisitaApp }) {
  return (
    <Field label="Fecha de la venta (si el punto la informa)" className="mt-4" hint="Vacío: se toma el día siguiente a la visita anterior. Define el plazo de facturación.">
      <Input type="date" defaultValue={v.draft.reported_sale_date ?? ""} onBlur={(e) => api(`/v1/csg/visitas/${v.id}/borrador`, { method: "PUT", body: { reported_sale_date: e.target.value || null } }).catch((x) => toast.error(mensajeDe(x)))} />
    </Field>
  );
}

function Resultado({ v }: { v: VisitaApp }) {
  const vendido = v.counts.reduce((a, c) => a + Number(c.sold_qty) * Number(c.unit_price), 0);
  return (
    <Panel titulo={`Conteo cerrado · venta del ${fecha(v.sale_date)}`}>
      <table className="w-full text-[13px]">
        <thead><tr className="text-left text-muted"><th className="py-1">Producto</th><th className="text-right">Había</th><th className="text-right">Contó</th><th className="text-right">Dev./Ret.</th><th className="text-right">Vendió</th></tr></thead>
        <tbody>{v.counts.map((c) => <tr key={c.id} className="border-t border-line"><td className="py-1.5">{c.variant_name}<Sub>{c.lot_code}</Sub></td>
          <td className="text-right">{numero(Number(c.opening_qty) + Number(c.delivered_qty))}</td><td className="text-right">{numero(c.counted_qty)}</td>
          <td className="text-right">{numero(Number(c.returned_qty) + Number(c.expired_qty))}</td><td className="text-right font-semibold">{numero(c.sold_qty)}{Number(c.surplus_qty) > 0 && <Sub>sobrante {numero(c.surplus_qty)}</Sub>}</td></tr>)}</tbody>
      </table>
      <p className="mt-3 text-right text-[13.5px]">Venta informada: <strong>{soles(vendido)}</strong></p>
      {v.settlement ? <div className="mt-3"><Alert tone="ok" title={`Liquidación ${v.settlement.number} en borrador`}>
        Venta {soles(n(v.settlement.gross_amount))} − comisión {soles(n(v.settlement.commission_amount))} = <strong>{soles(n(v.settlement.net_amount))}</strong> que paga el punto hasta el {fecha(v.settlement.due_date)}. Gerencia la aprueba y factura.
      </Alert></div> : vendido > 0 && v.settle?.next && <p className="mt-2 text-right text-[12.5px] text-muted">Queda por liquidar: la liquidación toca el {fecha(v.settle.next)} (cada {v.settle.every} días).</p>}
    </Panel>
  );
}

function Fotos({ v, enCurso, onCambio }: { v: VisitaApp; enCurso: boolean; onCambio: () => void }) {
  const archivo = useRef<HTMLInputElement>(null);
  const [tipo, setTipo] = useState<{ kind: string; equipo?: string }>({ kind: "EXHIBITION" });
  const [temp, setTemp] = useState<Record<string, string>>({});
  const [subiendo, setSubiendo] = useState(false);
  const exhib = v.photos.filter((f) => f.kind === "EXHIBITION");
  function pedir(kind: string, equipo?: string) {
    if (kind === "EQUIPMENT" && num(temp[equipo!] ?? "") === null) { toast.error("Escribe la temperatura que marca el termómetro."); return; }
    setTipo({ kind, equipo });
    archivo.current?.click();
  }
  async function subir(f: File) {
    setSubiendo(true);
    const fd = new FormData();
    fd.append("kind", tipo.kind);
    fd.append("photo", f);
    if (tipo.equipo) { fd.append("equipment_loan_id", tipo.equipo); fd.append("temp_c", String(num(temp[tipo.equipo] ?? ""))); }
    try { await api(`/v1/csg/visitas/${v.id}/fotos`, { method: "POST", body: fd }); toast.ok("Foto guardada"); onCambio(); } catch (e) { toast.error(mensajeDe(e)); } finally { setSubiendo(false); }
  }
  return (
    <>
      <input ref={archivo} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) subir(f); }} />
      <Panel titulo="Fotos de la exhibición" acciones={enCurso && <Button size="sm" icon={Camera} loading={subiendo && tipo.kind === "EXHIBITION"} onClick={() => pedir("EXHIBITION")}>Tomar foto</Button>}>
        <p className="mb-2 text-[13px]">{exhib.length >= v.min_photos ? <Badge tone="ok">{exhib.length} de {v.min_photos} mínimo</Badge> : <Badge tone="warn">Falta{v.min_photos - exhib.length > 1 ? "n" : ""} {v.min_photos - exhib.length}</Badge>}</p>
        <Galeria v={v} fotos={exhib} />
      </Panel>
      {v.equipment.map((e) => {
        const fotos = v.photos.filter((f) => f.equipment_loan_id === e.id);
        return (
          <Panel key={e.id} titulo={<><Refrigerator size={15} className="mr-1 inline" />{e.asset_code} · {TIPO_EQUIPO[e.equipment_type]}</>}>
            {fotos.length ? <p className="mb-2 text-[13px]"><Badge tone={e.equipment_type === "FREEZER" && Number(fotos.at(-1)!.temp_c) > -15 ? "bad" : "ok"}>{numero(fotos.at(-1)!.temp_c, 1)} °C</Badge></p>
              : <p className="mb-2 text-[13px] text-warn">Falta la foto del equipo con su temperatura.</p>}
            {enCurso && <div className="flex items-end gap-2">
              <Field label="Temperatura (°C)"><Input inputMode="decimal" value={temp[e.id] ?? ""} onChange={(x) => setTemp({ ...temp, [e.id]: x.target.value })} placeholder="-18.5" /></Field>
              <Button icon={Camera} loading={subiendo && tipo.equipo === e.id} onClick={() => pedir("EQUIPMENT", e.id)}>Foto del equipo</Button>
            </div>}
            <Galeria v={v} fotos={fotos} />
          </Panel>
        );
      })}
    </>
  );
}

function Galeria({ v, fotos }: { v: VisitaApp; fotos: Foto[] }) {
  const [urls, setUrls] = useState<Record<string, string | null>>({});
  if (!fotos.length) return null;
  return (
    <ul className="mt-2 grid grid-cols-3 gap-2">
      {fotos.map((f) => (
        <li key={f.id} className="overflow-hidden rounded-lg border border-line bg-surface-2 text-[11.5px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- foto subida en la visita (URL local del navegador). */}
          {urls[f.id] ? <img src={urls[f.id]!} alt="Foto de la visita" className="aspect-square w-full object-cover" />
            : <button type="button" className="flex aspect-square w-full cursor-pointer items-center justify-center text-muted" onClick={async () => setUrls({ ...urls, [f.id]: await apiImagen(`/v1/csg/visitas/${v.id}/fotos/${f.id}`) })}>
              {urls[f.id] === null ? "Sin archivo" : "Ver foto"}</button>}
          <p className="px-1.5 py-1 text-muted">{fechaHora(f.taken_at)}</p>
        </li>
      ))}
    </ul>
  );
}

function Cerrar({ v, onHecho }: { v: VisitaApp; onHecho: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const liquida = !!v.settle?.due;
  const etiqueta = liquida ? "Cerrar visita y liquidar" : "Cerrar visita";
  async function cerrar() {
    const ok = await confirmAction({ title: liquida ? "¿Cerrar la visita y liquidar?" : "¿Cerrar la visita?", confirmLabel: etiqueta,
      message: `Se registran la venta, las devoluciones y los retiros con lo contado. Después no se edita.${liquida ? " Toca liquidar: se arma la liquidación en borrador con lo vendido y lo pendiente; gerencia la aprueba y factura." : ""}` });
    if (!ok) return;
    setEnviando(true);
    try { await api(`/v1/csg/visitas/${v.id}/cerrar`, { method: "POST", body: {} }); toast.ok(liquida ? "Visita cerrada y liquidación en borrador. Revisa la reposición sugerida." : "Visita cerrada. Revisa la reposición sugerida."); onHecho(); }
    catch (e) { toast.error(mensajeDe(e)); } finally { setEnviando(false); }
  }
  return <div className="sticky bottom-3 flex justify-end"><Button variant="primary" icon={CheckCircle2} loading={enviando} onClick={cerrar}>{etiqueta}</Button></div>;
}

function Reposicion({ v, puede, onCambio }: { v: VisitaApp; puede: boolean; onCambio: () => void }) {
  const [qty, setQty] = useState<Record<string, string>>({});
  const [motivo, setMotivo] = useState<Record<string, string>>({});
  const [sobre, setSobre] = useState("");
  const [enviando, setEnviando] = useState(false);
  const cant = (s: Sugerencia) => (qty[s.variant_id] !== undefined ? Number(qty[s.variant_id] || 0) : s.qty);
  const total = v.suggestions.reduce((a, s) => a + cant(s) * s.unit_price, 0);
  const pasa = v.suggestions.some((s) => s.counted + cant(s) > s.max_qty);
  async function reponer() {
    setEnviando(true);
    try {
      const body = { qty: Object.fromEntries(v.suggestions.map((s) => [s.variant_id, cant(s)])), reason: Object.fromEntries(v.suggestions.map((s) => [s.variant_id, motivo[s.variant_id] ?? s.reason])), override_max_reason: pasa ? sobre : null };
      const e = await api<{ number: string }>(`/v1/csg/visitas/${v.id}/reponer`, { method: "POST", body });
      toast.ok(`Entrega ${e.number} creada en borrador. Falta la guía para despacharla.`);
      onCambio();
    } catch (x) { toast.error(mensajeDe(x)); } finally { setEnviando(false); }
  }
  return (
    <Panel titulo="Reposición sugerida" acciones={v.deliveries.length > 0 && <Link className="text-[13px] text-primary underline" href="/m/csg/csg-06">{v.deliveries.map((d) => d.number).join(", ")}</Link>}>
      <p className="mb-3 text-[12.5px] text-muted">Sugerido = venta diaria de las últimas semanas × días hasta la próxima visita, más seguridad, menos lo contado, sin pasar el máximo del punto.</p>
      <div className="space-y-3">
        {v.suggestions.map((s) => {
          const cambia = Math.abs(cant(s) - s.suggested) > 0.0005;
          return (
            <div key={s.variant_id} className="rounded-lg border border-line p-3">
              <div className="flex items-start justify-between gap-2"><div><p className="font-medium">{s.variant_name}</p>
                <Sub>Hay {numero(s.counted)} · vende {numero(s.daily, 2)}/día · próxima visita en {s.days_to_next} d · máx. {numero(s.max_qty)}</Sub></div>
                <Badge tone={s.suggested > 0 ? "info" : "neutral"}>Sugerido {numero(s.suggested)}</Badge></div>
              <div className="mt-2 grid grid-cols-[110px_1fr] gap-2">
                <Field label="Llevar"><Input inputMode="numeric" disabled={!puede || v.status !== "DONE" || v.deliveries.length > 0} value={qty[s.variant_id] ?? String(s.qty)} onChange={(e) => setQty({ ...qty, [s.variant_id]: e.target.value })} /></Field>
                {cambia && <Field label="Motivo del cambio" required><Input disabled={!puede} value={motivo[s.variant_id] ?? s.reason} onChange={(e) => setMotivo({ ...motivo, [s.variant_id]: e.target.value })} /></Field>}
              </div>
            </div>
          );
        })}
        {!v.suggestions.length && <p className="text-[13px] text-muted">El contrato no tiene productos habilitados.</p>}
      </div>
      {pasa && puede && <Field label="Motivo para superar el máximo del punto" required className="mt-3"><Textarea rows={2} value={sobre} onChange={(e) => setSobre(e.target.value)} /></Field>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13.5px]">A precio al punto: <strong>{soles(total)}</strong></p>
        {v.status !== "DONE" ? (puede ? <p className="text-[13px] text-muted">Cierra la visita para crear la reposición.</p> : null)
          : v.deliveries.length ? <Badge tone="ok">Reposición creada</Badge>
          : !puede ? null
          : <Button variant="primary" icon={Truck} loading={enviando} disabled={total <= 0} onClick={reponer}>Crear entrega de reposición</Button>}
      </div>
    </Panel>
  );
}

