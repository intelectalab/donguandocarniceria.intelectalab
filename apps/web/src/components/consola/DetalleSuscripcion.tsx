"use client";

import Link from "next/link";
import { Building2 } from "lucide-react";
import { Badge, DetailList, Modal } from "@/components/ui";
import { AccionesSuscripcion } from "@/components/consola/AccionesSuscripcion";
import { ESTADOS_SUSCRIPCION, type Uso } from "@/components/consola/empresas";
import { fecha, fechaHora, porcentaje, soles } from "@/lib/formato";

export type LimiteMedido = { clave: string; nombre: string; usado: number; limite: number | null; tipo: "HARD" | "SOFT"; pct: number | null; complementos: number };
export type DetalleSus = {
  id: string; tenant_id: string; short: string; tenant_name: string; ruc: string | null; plan_code: string; plan_name: string; version: number | null;
  status: string; status_name: string; days_in_status: number; trial_ends_at: string | null; trial_days_granted: number;
  discount_pct: number; discount_reason: string | null; mrr: number; uso: Uso[]; started_at: string; transiciones: string[];
  precio: number | null; periodo: { inicio: string; fin: string }; deuda: number; tarjeta: string | null; limites: LimiteMedido[];
  historial: { event: string; to_status: string | null; reason: string; actor_name: string; occurred_at: string }[]; efectos: Record<string, string>;
};

const EVENTOS: Record<string, string> = { CREATED: "Alta", STATUS_CHANGED: "Cambio de estado", TRIAL_EXTENDED: "Prueba extendida", DISCOUNT: "Descuento",
  PLAN_CHANGED: "Cambio de plan", PLAN_SCHEDULED: "Cambio de plan programado", ADDON_ADDED: "Complemento contratado", CANCEL_REQUESTED: "Pidió cancelar",
  CANCEL_UNDONE: "Deshizo la cancelación", PAYMENT_METHOD: "Medio de pago", BILLING_DATA: "Datos del comprobante" };

function Barra({ l }: { l: LimiteMedido }) {
  const pct = l.pct === null ? null : Math.min(100, l.pct);
  return (
    <div className="grid gap-1 text-[12.5px]">
      <div className="flex flex-wrap justify-between gap-x-2">
        <span className="text-ink">{l.nombre}{l.limite !== null && <span className={`ml-1.5 text-[11px] font-semibold ${l.tipo === "SOFT" ? "text-info" : "text-bad"}`}>{l.tipo === "SOFT" ? "Solo avisa" : "Bloquea"}</span>}</span>
        <span className="text-muted">{l.usado}{l.limite === null ? " · sin límite" : l.limite === 0 ? " · no incluido" : ` de ${l.limite}${l.complementos ? ` (+${l.complementos} de complementos)` : ""}`}</span>
      </div>
      {pct !== null && l.limite ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2"><div className={`h-full rounded-full ${pct >= 100 ? "bg-bad" : pct >= 80 ? "bg-warn" : "bg-ok"}`} style={{ width: `${pct}%` }} /></div>
      ) : null}
    </div>
  );
}

/** Detalle de una suscripción en la consola (SUS-11; también se abre desde SUS-14 Mora): datos, uso de los 9 límites, acciones e historial. */
export function DetalleSuscripcion({ d, puedeEstado, puedePlanes, onClose, onCambio }: {
  d: DetalleSus; puedeEstado: boolean; puedePlanes: boolean; onClose: () => void; onCambio: () => void;
}) {
  return (
    <Modal open onClose={onClose} size="lg" title={`${d.short} · ${d.plan_name}${d.version ? ` v${d.version}` : ""}`}
      description={<Badge tone={ESTADOS_SUSCRIPCION[d.status]?.[1] ?? "neutral"} dot>{d.status_name} · {d.days_in_status === 0 ? "desde hoy" : `hace ${d.days_in_status} días`}</Badge>}>
      <div className="grid gap-5">
        <DetailList items={[
          { label: "Empresa", value: `${d.tenant_name}${d.ruc ? ` · RUC ${d.ruc}` : ""}` },
          { label: "Precio", value: d.precio !== null ? `${soles(d.precio)} al mes + IGV${d.discount_pct > 0 ? ` · descuento ${porcentaje(d.discount_pct)} (${d.discount_reason})` : ""}` : "Por definir" },
          { label: "Período", value: `${fecha(d.periodo.inicio)} al ${fecha(d.periodo.fin)} · mensual` },
          { label: "Prueba", value: d.trial_ends_at ? `${d.status === "TRIAL" ? "Termina" : "Terminó"} el ${fecha(d.trial_ends_at)} · ${d.trial_days_granted} días en total` : "Sin prueba" },
          { label: "MRR", value: d.mrr ? soles(d.mrr) : "—" },
          { label: "Deuda", value: d.deuda > 0 ? soles(d.deuda) : "Al día" },
          { label: "Tarjeta", value: d.tarjeta ?? "Sin registrar" },
          { label: "Cliente desde", value: fecha(d.started_at) },
        ]} />
        <AccionesSuscripcion s={d} efectos={d.efectos} puedeEstado={puedeEstado} puedePlanes={puedePlanes} onCambio={onCambio} />
        <section className="grid gap-2">
          <h3 className="font-display text-[14px] font-bold text-ink">Uso del plan</h3>
          {d.limites.map((l) => <Barra key={l.clave} l={l} />)}
        </section>
        <Link href={`/consola/empresas/ficha?id=${d.tenant_id}`} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
          <Building2 size={14} /> Ver la ficha de la empresa
        </Link>
        <section>
          <h3 className="mb-2 font-display text-[14px] font-bold text-ink">Historial</h3>
          <ol className="grid gap-3">
            {d.historial.map((e, i) => (
              <li key={i} className="border-l-2 border-line pl-3">
                <p className="text-[13.5px] font-semibold text-ink">{EVENTOS[e.event] ?? e.event}{e.event === "STATUS_CHANGED" && e.to_status ? ` · ${ESTADOS_SUSCRIPCION[e.to_status]?.[0]}` : ""}</p>
                <p className="text-[13px] text-muted">{e.reason}</p>
                <p className="text-[12px] text-muted">{fechaHora(e.occurred_at)} · {e.actor_name}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Modal>
  );
}
