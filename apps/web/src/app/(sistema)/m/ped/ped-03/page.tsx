"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Ban, CalendarClock, Check, CheckCircle2, Lock, MessageCircle, Pencil, Scale, Undo2, Wallet } from "lucide-react";
import { Alert, Badge, Button, DetailList, Input, Modal, StatusBadge, Tabs, buttonClass, confirmAction, toast } from "@/components/ui";
import { HistoriaRegistro } from "@/modulos/aud/comunes";
import { api, mensajeDe } from "@/lib/api";
import { fecha, fechaHora, kg, numero, porcentaje, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { BuscarPedido } from "@/modulos/ped/BuscarPedido";
import { FormCancelar, FormReprogramar, FormSaldo } from "@/modulos/ped/Formularios";
import { Seccion, Vacio } from "@/modulos/ped/Seccion";
import { usePedido } from "@/modulos/ped/usePedido";
import {
  ACCION_ESTADO, CANALES, COMPROBANTES, DESCUENTO, ENTREGAS, ESTADOS, PESO, RESPUESTAS, SALDOS, celular, etiqueta, franjaTexto, nombreEstado,
  type Detalle, type Linea,
} from "@/modulos/ped/tipos";

/** Estados que se cambian con un botón directo (los demás tienen su propio formulario). */
const DIRECTOS = ["IN_PREPARATION", "WEIGHED", "READY", "IN_ROUTE", "DELIVERED"];
/** Camino normal del pedido, como la barra de pasos del prototipo. */
const PASOS = ["DRAFT", "CONFIRMED", "IN_PREPARATION", "WEIGHED", "READY", "IN_ROUTE", "DELIVERED", "CLOSED"];
const TOLERANCIA_POR_DEFECTO = 10;

/** PED-03 Detalle del pedido: datos, productos, pesos, pagos, comprobantes, historial y las acciones según su estado. */
export default function DetallePedido() {
  return <Suspense><Pantalla /></Suspense>;
}

function Pantalla() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  if (!id) {
    return (
      <Seccion titulo="Elige un pedido">
        <BuscarPedido estados={["CONFIRMED", "IN_PREPARATION", "WEIGHED", "READY", "IN_ROUTE", "NOT_DELIVERED", "DELIVERED"]} onElegir={(x) => router.push(`/m/ped/ped-03?id=${x}`)} />
      </Seccion>
    );
  }
  return <Ficha id={id} />;
}

const porKg = (l: Linea) => l.price_basis === "KG";
const toleranciaDe = (l: Linea) => (l.tolerance_pct != null ? Number(l.tolerance_pct) : TOLERANCIA_POR_DEFECTO);
const difPct = (real: number, est: number) => (est > 0 ? ((real - est) / est) * 100 : 0);
/** Descuento del pedido en soles y su estado: uno automático (web, promoción) no pasa por aprobación y se muestra como «Aplicado». */
function descuentoDe(o: Detalle["pedido"]): { monto: number; estado: string } {
  const monto = Number(o.discount_total) || Number(o.order_discount) || 0;
  return { monto, estado: monto > 0 && o.discount_status === "NONE" ? "APPLIED" : o.discount_status };
}
const conSigno = (n: number) => `${n > 0 ? "+" : ""}${porcentaje(n, 1)}`;

function Ficha({ id }: { id: string }) {
  const router = useRouter();
  const { puede, can } = useSesion();
  const { detalle: d, error, cargando, reemplazar } = usePedido(id);
  const [modal, setModal] = useState<"" | "cancelar" | "reprogramar" | "saldo" | "peso">("");
  const [ocupado, setOcupado] = useState("");
  const [pestana, setPestana] = useState<"detalle" | "historia">("detalle");
  const puedeHistoria = can("aud.record_history.view");

  if (cargando) return <Vacio>Cargando el pedido…</Vacio>;
  if (error || !d) return <Alert tone="bad">{error || "No se encontró el pedido."}</Alert>;
  const o = d.pedido;
  const editar = puede("PED", "E");

  async function accion(clave: string, ruta: string, body?: unknown, ok?: string) {
    setOcupado(clave);
    try {
      const r = await api<Detalle & { sin_stock?: boolean }>(`/v1/ped/pedidos/${o.id}/${ruta}`, { method: "POST", body });
      reemplazar(r);
      toast.ok(ok ?? "Listo");
      if (r.sin_stock) toast.info("Se confirmó sin stock suficiente: quedó marcado para reponer.");
      return true;
    } catch (e) {
      toast.error(mensajeDe(e));
      return false;
    } finally {
      setOcupado("");
    }
  }

  async function aBorrador() {
    const r = await confirmAction({ title: `¿Volver ${o.number} a borrador?`, message: "Se liberan sus reservas y se puede editar de nuevo.", confirmLabel: "Volver a borrador", reason: { label: "Motivo (opcional)", optional: true } });
    if (r) await accion("borrador", "borrador", { reason: r.reason || null }, "El pedido volvió a borrador");
  }

  const lineasKg = d.lineas.filter(porKg);
  const siguientes = d.siguientes.filter((s) => DIRECTOS.includes(s));
  const puedeCancelar = editar && (d.siguientes.includes("CANCELLED") || d.siguientes.includes("NOT_DELIVERED"));
  const cierra = d.siguientes.includes("CLOSED");
  const cliente = d.cliente ? (d.cliente.trade_name || d.cliente.full_name) : "—";
  const abierto = !["DRAFT", "CANCELLED", "CLOSED"].includes(o.status);

  // Acciones en el orden del prototipo; la principal es la que hace avanzar el pedido.
  const acciones: ReactNode[] = [];
  if (editar && o.status === "DRAFT") {
    acciones.push(<Button key="editar" icon={Pencil} onClick={() => router.push(`/m/ped/ped-02?id=${o.id}`)}>Editar</Button>);
    if (can("ped.order.confirm")) acciones.push(<Button key="confirmar" variant="primary" icon={CheckCircle2} loading={ocupado === "confirmar"} onClick={() => accion("confirmar", "confirmar", undefined, "Pedido confirmado")}>Confirmar</Button>);
  }
  if (["DRAFT", "CONFIRMED"].includes(o.status)) acciones.push(<Button key="resumen" icon={MessageCircle} onClick={() => router.push(`/m/ped/ped-05?id=${o.id}`)}>Resumen al cliente</Button>);
  else if (abierto) acciones.push(<Button key="mensaje" icon={MessageCircle} onClick={() => router.push(`/m/ped/ped-05?id=${o.id}`)}>Mensaje al cliente</Button>);
  if (editar && o.status === "CONFIRMED") acciones.push(<Button key="borrador" icon={Undo2} loading={ocupado === "borrador"} onClick={aBorrador}>Volver a borrador</Button>);
  if (editar && ["IN_PREPARATION", "WEIGHED"].includes(o.status) && lineasKg.length > 0) acciones.push(<Button key="peso" icon={Scale} onClick={() => setModal("peso")}>Registrar peso</Button>);
  if (editar) siguientes.forEach((s, i) => acciones.push(
    <Button key={s} variant={i === 0 ? "primary" : "secondary"} loading={ocupado === s} onClick={() => accion(s, "estado", { to: s }, `Pedido ${nombreEstado(s).toLowerCase()}`)}>{ACCION_ESTADO[s] ?? nombreEstado(s)}</Button>,
  ));
  if (["NOTICE_REQUIRED", "NOTICE_SENT"].includes(o.weight_diff_status)) acciones.push(<Button key="aviso" icon={Scale} variant={o.weight_diff_status === "NOTICE_REQUIRED" ? "primary" : "secondary"} onClick={() => router.push(`/m/ped/ped-07?id=${o.id}`)}>Avisar diferencia de peso</Button>);
  if (editar && ["CONFIRMED", "NOT_DELIVERED"].includes(o.status) && can("ped.order.reschedule")) acciones.push(<Button key="reprogramar" icon={CalendarClock} onClick={() => setModal("reprogramar")}>Reprogramar</Button>);
  if (abierto && d.saldo.tipo === "POR_COBRAR" && puede("CAJ", "C") && o.status !== "DELIVERED") acciones.push(<Link key="pago" href={`/m/caj/caj-02?cliente=${o.customer_id}`} className={buttonClass("secondary", "md", "gap-2")}><Wallet size={16} /> Registrar pago</Link>);
  if (editar && !["DRAFT", "CANCELLED"].includes(o.status) && (d.saldo.tipo !== "CUADRA" || o.balance_mode) && ["DELIVERED", "CLOSED", "NOT_DELIVERED"].includes(o.status)) acciones.push(<Button key="saldo" icon={Wallet} onClick={() => setModal("saldo")}>Saldo</Button>);
  if (editar && cierra && (d.saldo.tipo === "CUADRA" || o.balance_mode)) acciones.push(<Button key="cerrar" variant="primary" icon={Lock} loading={ocupado === "cerrar"} onClick={() => accion("cerrar", "cerrar", undefined, "Pedido cerrado")}>Cerrar</Button>);
  if (puedeCancelar) acciones.push(<Button key="cancelar" variant="danger" icon={Ban} onClick={() => setModal("cancelar")}>{o.status === "IN_ROUTE" ? "No entregado" : "Cancelar"}</Button>);

  return (
    <div className="space-y-4">
      {/* Encabezado como el prototipo: número del pedido, de quién y por dónde, y sus acciones. */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => router.push("/m/ped/ped-01")} className="cursor-pointer rounded-lg p-1 text-muted hover:bg-surface-2" aria-label="Volver a pedidos">
              <ArrowLeft size={18} />
            </button>
            <h2 className="text-[22px] leading-tight font-bold text-ink">Pedido {o.number}</h2>
          </div>
          <p className="mt-1 text-[14px] text-muted">
            {cliente} · {d.marca?.name ?? "—"} · {etiqueta(CANALES, o.channel)} · {etiqueta(ENTREGAS, o.fulfillment)}
          </p>
        </div>
        {acciones.length > 0 && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <BarraPasos estado={o.status} />
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={o.status} labels={ESTADOS} />
          <StatusBadge status={descuentoDe(o).estado} labels={DESCUENTO} />
          {lineasKg.length > 0 && <StatusBadge status={o.weight_diff_status} labels={PESO} />}
        </div>
      </div>

      {o.status === "DRAFT" && d.faltan.length > 0 && (
        <Alert tone="warn" title="Para confirmar falta:">
          <ul className="list-disc pl-4">{d.faltan.map((f) => <li key={f.codigo}>{f.texto}</li>)}</ul>
        </Alert>
      )}
      {o.needs_stock && <Alert tone="bad">Se confirmó sin stock suficiente: quedó marcado para producir o comprar.</Alert>}
      {o.weight_diff_status === "NOTICE_REQUIRED" && <Alert tone="warn">La diferencia de peso pasa la tolerancia: el pedido no pasa a «Listo» hasta avisar al cliente.</Alert>}
      {o.status === "CANCELLED" && <Alert tone="bad" title={`Cancelado el ${fechaHora(o.cancelled_at)}`}>{o.cancel_reason ?? "—"}{o.cancel_note ? ` · ${o.cancel_note}` : ""}</Alert>}
      {o.status === "NOT_DELIVERED" && (
        <Alert tone="bad" title="No entregado">
          {d.historial.slice().reverse().find((h) => h.to_status === "NOT_DELIVERED")?.reason ?? "—"}. Reprográmalo o cancélalo con su motivo.
        </Alert>
      )}

      {puedeHistoria && (
        <Tabs value={pestana} onChange={setPestana} tabs={[
          { key: "detalle", label: "Detalle del pedido" },
          { key: "historia", label: "Historia" },
        ]} />
      )}

      {pestana === "historia" && puedeHistoria ? (
        <HistoriaRegistro tabla="sales_orders" id={o.id} />
      ) : (<>
      <div className="grid gap-4 lg:grid-cols-2">
        <Seccion titulo="Cliente y entrega">
          <DetailList items={[
            { label: "Cliente", value: d.cliente ? `${cliente}${d.cliente.doc_number ? ` · ${d.cliente.doc_type} ${d.cliente.doc_number}` : ""}` : "—" },
            { label: "Celular de contacto", value: celular(o.contact_phone || d.cliente?.phone) },
            { label: "Entrega", value: etiqueta(ENTREGAS, o.fulfillment) },
            d.recojo
              ? { label: "Local de recojo", value: d.recojo }
              : { label: "Dirección", value: d.direccion ? `${d.direccion.address_line}, ${d.direccion.district}${d.direccion.reference ? ` · Ref.: ${d.direccion.reference}` : ""}` : "—" },
            { label: "Zona y local", value: `${d.zona?.name ?? "—"} · ${d.local ?? "—"}` },
            { label: "Fecha y franja", value: o.delivery_date ? `${fecha(o.delivery_date)} · ${franjaTexto(o.slot_from, o.slot_to)}` : "—" },
            { label: "Comprobante", value: etiqueta(COMPROBANTES, o.requested_doc_type) },
            { label: "Forma de pago", value: d.forma_pago?.name ?? "—" },
            { label: "Notas de preparación", value: o.notes || "—" },
            ...(o.fulfillment === "PROVINCE_SHIPPING" ? [
              { label: "Provincia", value: `${d.agencia ?? "—"} · ${o.province_destination ?? "—"} · ${o.thermal_packaging ? "con embalaje térmico" : "sin embalaje térmico"}` },
              { label: "Guía y seguimiento", value: `${o.dispatch_guide_number ?? "—"} · ${o.tracking_number ?? "—"}` },
            ] : []),
          ]} />
        </Seccion>
        <Seccion titulo="Origen y venta">
          <DetailList items={[
            { label: "Canal", value: etiqueta(CANALES, o.channel) },
            { label: "Vendedora", value: d.vendedora ?? (o.channel === "WEB" ? "Tienda web" : "—") },
            { label: "WhatsApp de origen", value: o.origin_wa_number || "—" },
            { label: "Anuncio", value: o.origin_ad_code || "—" },
            { label: "UTM", value: textoUtm(o.origin_utm) },
            { label: "Referencia externa", value: o.external_ref || "—" },
            { label: "Creado", value: fechaHora(o.created_at) },
            { label: "Confirmado", value: o.confirmed_at ? fechaHora(o.confirmed_at) : "—" },
            { label: "Confirmó el cliente", value: o.customer_confirmed_at ? `${fechaHora(o.customer_confirmed_at)} · ${etiqueta(CANALES, o.confirmation_channel)}` : "Pendiente" },
            { label: "Repartidor", value: d.repartidor || "—" },
          ]} />
        </Seccion>
      </div>

      <TablaProductos d={d} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Seccion titulo="Totales">
          <Totales d={d} />
        </Seccion>
        <Seccion titulo="Pagos, comprobantes y guía">
          <div className="space-y-3 text-[13.5px]">
            {d.pagos.length ? (
              <ul className="space-y-1.5">
                {d.pagos.map((p) => (
                  <li key={p.id} className="flex justify-between gap-3">
                    <span>{p.number} · {p.forma ?? "—"}{p.reference ? ` · op. ${p.reference}` : ""} · {fechaHora(p.paid_at)}</span>
                    <b className="tabular-nums">{soles(p.amount)}</b>
                  </li>
                ))}
              </ul>
            ) : <Vacio>Sin pagos aplicados.</Vacio>}
            {d.comprobantes.length ? (
              <ul className="space-y-1.5">
                {d.comprobantes.map((c) => (
                  <li key={c.id} className="flex justify-between gap-3">
                    <span>{c.doc_type === "INVOICE" ? "Factura" : c.doc_type === "CREDIT_NOTE" ? "Nota de crédito" : "Boleta"} {c.full_number} · {fecha(c.issue_date)}</span>
                    <b className="tabular-nums">{soles(c.total)}</b>
                  </li>
                ))}
              </ul>
            ) : <Vacio>Sin comprobante: se emite al entregar.</Vacio>}
            {d.guias.map((g) => <p key={g.id}>Guía de remisión {g.full_number}</p>)}
            {!d.guias.length && o.dispatch_guide_number && <p>Guía de remisión {o.dispatch_guide_number}</p>}
          </div>
        </Seccion>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Seccion titulo="Historial de estados">
          <ol className="relative space-y-3 border-l border-line pl-4 text-[13.5px]">
            {d.historial.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-surface bg-primary" />
                <b className="text-ink">{h.from_status ? `${nombreEstado(h.from_status)} → ${nombreEstado(h.to_status)}` : `Creado en ${nombreEstado(h.to_status).toLowerCase()}`}</b>
                <span className="block text-[12.5px] text-muted">{fechaHora(h.changed_at)} · {h.changed_by_name}{h.reason ? ` · ${h.reason}` : ""}</span>
              </li>
            ))}
          </ol>
        </Seccion>
        <Seccion titulo="Reprogramaciones, descuentos y avisos al cliente">
          <div className="space-y-2.5 text-[13.5px]">
            <p>Reprogramado {o.reschedule_count} de {d.max_reprogramaciones} veces que puede la vendedora.</p>
            {d.reprogramaciones.map((r) => (
              <p key={r.id} className="text-[12.5px] text-muted">
                {fechaHora(r.at)} · {fecha(r.old_date)} {r.old_slot_from?.slice(0, 5) ?? ""} → {fecha(r.new_date)} {r.new_slot_from?.slice(0, 5)} · {r.reason} · {r.rescheduled_by_name}
              </p>
            ))}
            {d.descuentos.map((x) => (
              <p key={x.id} className="text-[12.5px]">
                Descuento {Number(x.requested_pct) > 0 ? porcentaje(x.requested_pct, 1) : ""} ({soles(x.requested_amount)}) pedido por {x.requested_by_name} · {x.reason} ·{" "}
                <span className={x.status === "APPROVED" ? "text-ok" : x.status === "REJECTED" ? "text-bad" : "text-warn"}>
                  {x.status === "PENDING" ? "pendiente" : `${x.status === "APPROVED" ? "aprobó" : "rechazó"} ${x.decided_by_name ?? ""}`}
                </span>
                {x.decision_note ? ` · ${x.decision_note}` : ""}
              </p>
            ))}
            {d.avisos.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span>Aviso de peso {fechaHora(a.sent_at)} por {a.channel === "PHONE" ? "teléfono" : "WhatsApp"} · {conSigno(Number(a.diff_pct))} · {soles(a.estimated_total)} → {soles(a.final_total)}</span>
                <StatusBadge status={a.customer_response} labels={RESPUESTAS} />
              </div>
            ))}
            {d.mensajes?.length ? (
              <ul className="space-y-2 pt-1">
                {d.mensajes.map((m) => (
                  <li key={m.id} className="ml-auto max-w-[90%] rounded-[12px] rounded-br-[4px] bg-primary-soft px-3 py-2 text-[13px] whitespace-pre-line text-ink">
                    {m.body || "(plantilla)"}
                    <span className="mt-1 block text-right text-[11px] text-muted">
                      {fechaHora(m.sent_at)} · {Number(m.cost) > 0 ? `plantilla de utilidad ${soles(m.cost)}` : "mensaje gratis"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <Vacio>Sin mensajes enviados desde el pedido.</Vacio>}
          </div>
        </Seccion>
      </div>
      </>)}

      <Modal open={modal === "peso"} onClose={() => setModal("")} title={`Registrar peso real · ${o.number}`} size="md">
        <FormPeso d={d} ocupado={ocupado === "pesos"} onGuardar={async (pesos) => { if (await accion("pesos", "pesos", { pesos, fuente: "MANUAL" }, "Peso registrado")) setModal(""); }} />
      </Modal>
      <Modal open={modal === "cancelar"} onClose={() => setModal("")} title={o.status === "IN_ROUTE" ? "Registrar no entrega" : `Cancelar ${o.number}`}>
        <FormCancelar d={d} onListo={(r) => { reemplazar(r); setModal(""); }} />
      </Modal>
      <Modal open={modal === "reprogramar"} onClose={() => setModal("")} title={`Reprogramar ${o.number}`}>
        <FormReprogramar d={d} onListo={(r) => { reemplazar(r); setModal(""); }} />
      </Modal>
      <Modal open={modal === "saldo"} onClose={() => setModal("")} title={`Saldo de ${o.number}`}>
        <FormSaldo d={d} onListo={(r) => { reemplazar(r); if (r.pedido.status === "CLOSED") setModal(""); }} />
      </Modal>
    </div>
  );
}

function textoUtm(u: unknown): string {
  if (!u) return "—";
  let v = u as { source?: string; medium?: string; campaign?: string } | string;
  if (typeof v === "string") {
    try { v = JSON.parse(v); } catch { return v as string; }
  }
  if (typeof v !== "object" || !v) return "—";
  const partes = [v.source, v.medium, v.campaign].filter(Boolean);
  return partes.length ? partes.join(" / ") : "—";
}

/** Los 8 pasos del pedido: los hechos en verde, el actual resaltado y los que faltan en gris. */
function BarraPasos({ estado }: { estado: string }) {
  // No entregado y cancelado salen del camino: se marca hasta donde llegó.
  const actual = estado === "NOT_DELIVERED" ? PASOS.indexOf("IN_ROUTE") : PASOS.indexOf(estado);
  return (
    <ol className="flex flex-wrap gap-1.5" aria-label="Avance del pedido">
      {PASOS.map((p, i) => {
        const hecho = actual >= 0 && i < actual;
        const ahora = i === actual && estado !== "NOT_DELIVERED";
        const tono = estado === "CANCELLED" ? "bg-surface-2 text-muted"
          : ahora ? "bg-primary-soft text-primary font-semibold" : hecho ? "bg-ok-soft text-ok" : "bg-surface-2 text-muted";
        return (
          <li key={p} aria-current={ahora ? "step" : undefined} className={`inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-1.5 text-[13px] ${tono}`}>
            {hecho ? <Check size={13} /> : <span className="tabular-nums">{i + 1}</span>}
            {nombreEstado(p)}
          </li>
        );
      })}
    </ol>
  );
}

/** Productos en tabla, con pesos, diferencia y descuento por línea; el pie suma solo los productos. */
function TablaProductos({ d }: { d: Detalle }) {
  const lineas = d.lineas;
  const kgLineas = lineas.filter(porKg);
  const estKg = kgLineas.reduce((a, l) => a + Number(l.est_weight_kg ?? 0), 0);
  const pesadas = kgLineas.filter((l) => l.weighed_kg != null);
  const realKg = pesadas.reduce((a, l) => a + Number(l.weighed_kg), 0);
  const estPesadas = pesadas.reduce((a, l) => a + Number(l.est_weight_kg ?? 0), 0);
  const conFinal = lineas.every((l) => l.final_amount != null);
  const sumaFinal = lineas.reduce((a, l) => a + Number(l.final_amount ?? 0), 0);
  const th = "px-3 py-2.5 text-[12px] font-semibold tracking-wide whitespace-nowrap text-muted uppercase";
  const td = "px-3 py-2.5 align-middle tabular-nums";

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <h2 className="px-4 pt-4 pb-3 text-[14.5px] font-semibold text-ink">Productos</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-[13.5px] text-ink">
          <thead className="border-y border-line bg-surface-2">
            <tr>
              <th className={`${th} text-left`}>Producto</th>
              <th className={`${th} text-right`}>Cant.</th>
              <th className={`${th} text-right`}>Precio</th>
              <th className={`${th} text-right`}>Peso est.</th>
              <th className={`${th} text-right`}>Peso real</th>
              <th className={`${th} text-right`}>Dif.</th>
              <th className={`${th} text-right`}>Desc.</th>
              <th className={`${th} text-right`}>Importe est.</th>
              <th className={`${th} text-right`}>Importe final</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {lineas.map((l) => {
              const kgL = porKg(l);
              const dif = kgL && l.weighed_kg != null ? difPct(Number(l.weighed_kg), Number(l.est_weight_kg ?? 0)) : null;
              const excede = dif != null && Math.abs(dif) > toleranciaDe(l);
              const reserva = d.reservas.filter((r) => r.order_line_id === l.id && r.lote).map((r) => r.lote);
              return (
                <tr key={l.id}>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{l.name}</div>
                    <div className="text-[12px] text-muted">
                      <span className="font-mono">{l.sku}</span>
                      {l.corte ? ` · ${l.corte}` : ""}{l.cut_notes ? ` · Corte: ${l.cut_notes}` : ""}{reserva.length ? ` · Lote ${reserva.join(", ")}` : ""}
                    </div>
                  </td>
                  <td className={`${td} text-right`}>{numero(l.qty, kgL && l.sale_mode === "KG" ? 3 : 0)}{kgL && l.sale_mode === "KG" ? " kg" : ""}</td>
                  <td className={`${td} text-right`}>{soles(l.unit_price)}{kgL ? "/kg" : ""}</td>
                  <td className={`${td} text-right`}>{kgL ? kg(l.est_weight_kg) : "—"}</td>
                  <td className={`${td} text-right`}>{kgL ? (l.weighed_kg != null ? kg(l.weighed_kg) : <Badge>Sin pesar</Badge>) : "—"}</td>
                  <td className={`${td} text-right ${excede ? "font-semibold text-warn" : ""}`}>{dif != null ? conSigno(dif) : "—"}</td>
                  <td className={`${td} text-right`}>{Number(l.discount_pct ?? 0) > 0 ? porcentaje(l.discount_pct, 1) : "—"}</td>
                  <td className={`${td} text-right`}>{soles(l.est_amount)}</td>
                  <td className={`${td} text-right`}>{l.final_amount != null ? soles(l.final_amount) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t border-line bg-surface-2 font-semibold">
            <tr>
              <td className="px-3 py-2.5">Suma de productos</td>
              <td /><td />
              <td className={`${td} text-right`}>{kgLineas.length ? kg(estKg) : ""}</td>
              <td className={`${td} text-right`}>{pesadas.length ? kg(realKg) : ""}</td>
              <td className={`${td} text-right`}>{pesadas.length ? conSigno(difPct(realKg, estPesadas)) : ""}</td>
              <td />
              <td className={`${td} text-right`}>{soles(d.subtotal)}</td>
              <td className={`${td} text-right`}>{conFinal ? soles(sumaFinal) : "—"}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="px-4 py-2.5 text-[12.5px] text-muted">
        {lineas.length} {lineas.length === 1 ? "producto" : "productos"} · el descuento del pedido y el delivery van en «Totales».
      </p>
    </section>
  );
}

/** De la suma de productos al total, paso a paso, para que se entienda de dónde sale cada número. */
function Totales({ d }: { d: Detalle }) {
  const o = d.pedido;
  const s = d.saldo;
  const { monto: descuento, estado: estadoDescuento } = descuentoDe(o);
  const items: { label: string; value: ReactNode }[] = [
    { label: "Suma de productos", value: soles(d.subtotal) },
    {
      label: "Descuento del pedido",
      value: descuento > 0 ? (
        <span className="inline-flex flex-wrap items-center gap-2">
          −{soles(descuento)}{Number(o.order_discount_pct) > 0 ? ` (${porcentaje(o.order_discount_pct, 1)})` : ""}
          <StatusBadge status={estadoDescuento} labels={DESCUENTO} />
        </span>
      ) : "—",
    },
    ...(o.fulfillment === "DELIVERY" ? [{ label: "Delivery", value: Number(o.delivery_fee) > 0 ? soles(o.delivery_fee) : "Gratis" }] : []),
    { label: "Total estimado", value: soles(o.estimated_total) },
    { label: "Total final", value: o.final_total != null ? <b>{soles(o.final_total)}</b> : "Cuando se pesen todos los productos por kg" },
    { label: "Pagado", value: soles(o.paid_amount) },
    {
      label: "Saldo",
      value: s.tipo === "CUADRA" ? "Sin saldo"
        : <b className={s.tipo === "A_FAVOR" ? "text-ok" : "text-bad"}>{s.tipo === "A_FAVOR" ? "A favor del cliente" : "Por cobrar"} {soles(Math.abs(s.diferencia))}</b>,
    },
  ];
  if (o.balance_mode) items.push({ label: "Qué se hizo con el saldo", value: `${SALDOS[o.balance_mode] ?? o.balance_mode} · ${o.balance_decided_by_name ?? ""} ${fechaHora(o.balance_decided_at)}` });
  return <DetailList items={items} />;
}

/** Peso real de cada producto por kg, con su diferencia y si pasa la tolerancia, antes de guardar. */
function FormPeso({ d, ocupado, onGuardar }: { d: Detalle; ocupado: boolean; onGuardar: (pesos: { line_id: string; weighed_kg: number }[]) => void }) {
  const [pesos, setPesos] = useState<Record<string, string>>({});
  const lineas = d.lineas.filter(porKg);
  const lista = Object.entries(pesos).filter(([, v]) => Number(v) > 0).map(([line_id, v]) => ({ line_id, weighed_kg: Number(v) }));
  return (
    <div className="space-y-3">
      <Alert tone="info">El importe es peso real × precio por kg. Si la diferencia pasa la tolerancia de la línea, hay que avisar al cliente antes de marcarlo listo.</Alert>
      {lineas.map((l) => {
        const v = Number(pesos[l.id] ?? 0);
        const est = Number(l.est_weight_kg ?? 0);
        const tol = toleranciaDe(l);
        const dif = v > 0 ? difPct(v, est) : null;
        const fuera = dif != null && Math.abs(dif) > tol;
        const importe = v > 0 ? v * Number(l.unit_price) * (1 - Number(l.discount_pct ?? 0) / 100) : null;
        return (
          <div key={l.id} className="rounded-[10px] border border-line p-3">
            <div className="font-medium text-ink">{l.name}</div>
            <div className="text-[12.5px] text-muted">
              {numero(l.qty, l.sale_mode === "KG" ? 3 : 0)} {l.sale_mode === "KG" ? "kg pedidos" : "u"} · estimado {kg(est)} · {soles(l.unit_price)}/kg · tolerancia {porcentaje(tol)}
              {l.weighed_kg != null ? ` · ya registrado ${kg(l.weighed_kg)}` : ""}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="w-[130px]">
                <Input type="number" inputMode="decimal" step="0.001" min="0" aria-label={`Peso real de ${l.name}`} placeholder={l.weighed_kg ?? "kg"}
                  value={pesos[l.id] ?? ""} onChange={(e) => setPesos({ ...pesos, [l.id]: e.target.value })} className="!h-9 text-right" />
              </div>
              <span className="text-[13px] text-muted">kg</span>
              {dif != null && (
                <span className={`text-[12.5px] font-medium ${fuera ? "text-warn" : "text-ok"}`}>
                  {conSigno(dif)} · {soles(importe)} · {fuera ? "pasa la tolerancia: habrá que avisar" : "dentro de la tolerancia"}
                </span>
              )}
            </div>
          </div>
        );
      })}
      <Button variant="primary" icon={Scale} loading={ocupado} disabled={!lista.length} onClick={() => onGuardar(lista)}>Guardar pesos</Button>
    </div>
  );
}
