"use client";

import { Clock, Download, Paperclip, Star } from "lucide-react";
import { Badge, StatusBadge, type Tone } from "@/components/ui";
import { fechaHora } from "@/lib/formato";

// Tickets de soporte: lo que comparten la pantalla de la empresa (Soporte) y la bandeja de la consola.

export type Plazo = { estado: "PENDIENTE" | "VENCIDO" | "CUMPLIDO" | "FUERA_DE_PLAZO" | "SIN_RESPUESTA"; vence: string };
export type TicketFila = {
  id: string; tenant_id: string; tenant_short: string | null; number: string; subject: string; category: string; category_name: string;
  priority: string; priority_name: string; status: string; status_name: string; opened_by_name: string; opened_at: string;
  assigned_platform_user: string | null; assigned_name: string | null; first_response_at: string | null; resolved_at: string | null;
  closed_at: string | null; satisfaction: number | null; incident_id?: string | null; plazo: Plazo;
};
export type Mensaje = { author_type: "CUSTOMER" | "PLATFORM" | "SYSTEM"; author_name: string; body: string; status_to: string | null; status_to_name: string | null; created_at: string };
export type Adjunto = { id: string; file_name: string; ext: string; size_bytes: number; uploaded_by: string; uploaded_at: string };
export type Ticket = TicketFila & { description: string; mensajes: Mensaje[]; plazo_horas: number | null; adjuntos: Adjunto[]; max_adjuntos: number };

const peso = (b: number) => (b >= 1048576 ? `${(b / 1048576).toLocaleString("es-PE", { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Calificación de la atención (1 a 5 estrellas) o un guion si aún no tiene. */
export function Calificacion({ n }: { n: number | null }) {
  if (!n) return <span className="text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-0.5 text-warn" title={`${n} de 5`} aria-label={`${n} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={13} fill={i <= n ? "currentColor" : "none"} aria-hidden="true" />)}
    </span>
  );
}

/** Adjuntos del ticket con su descarga (la hace cada lado con su sesión). */
export function ListaAdjuntos({ adjuntos, onDescargar }: { adjuntos: Adjunto[]; onDescargar: (a: Adjunto) => void }) {
  if (!adjuntos.length) return <span className="text-muted">Sin adjuntos</span>;
  return (
    <ul className="grid gap-1.5">
      {adjuntos.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center gap-2">
          <Paperclip size={13} className="text-muted" aria-hidden="true" />
          <button type="button" onClick={() => onDescargar(a)} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-primary hover:underline">
            {a.file_name}<Download size={12} aria-hidden="true" />
          </button>
          <span className="text-[12px] text-muted">{peso(a.size_bytes)} · {a.uploaded_by} · {fechaHora(a.uploaded_at)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Datos del ticket como el prototipo: categoría, quién lo abrió, plazo y primera respuesta, quién atiende, adjuntos y calificación. */
export function DatosTicket({ t, lado, adjuntos }: { t: Ticket; lado: "empresa" | "consola"; adjuntos: React.ReactNode }) {
  const urgente = t.priority === "URGENT";
  const filas: [string, React.ReactNode][] = [
    ...(lado === "consola" ? [["Empresa", t.tenant_short ?? "—"] as [string, React.ReactNode]] : []),
    ["Categoría", t.category_name],
    ["Abierto por", `${t.opened_by_name} · ${fechaHora(t.opened_at)}`],
    ["Plazo de 1.ª respuesta", `${t.plazo_horas ?? "—"} h ${urgente ? "(las 24 horas)" : "(horario de soporte: lunes a sábado de 9 a 18)"} · vence ${fechaHora(t.plazo.vence)}`],
    ["1.ª respuesta", t.first_response_at ? <span key="r">{fechaHora(t.first_response_at)} · <PlazoTicket p={t.plazo} /></span> : <PlazoTicket key="r" p={t.plazo} />],
    ["Atiende", t.assigned_name ?? "Sin asignar"],
    ["Adjuntos", adjuntos],
    ["Calificación", <Calificacion key="c" n={t.satisfaction} />],
  ];
  return (
    <dl className="grid gap-2 rounded-xl border border-line p-3.5 text-[13px] sm:grid-cols-[170px_1fr]">
      {filas.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="min-w-0 text-ink">{v}</dd></div>)}
    </dl>
  );
}

export const ESTADOS_TICKET: Record<string, [string, Tone]> = {
  OPEN: ["Abierto", "warn"], IN_PROGRESS: ["En proceso", "info"], WAITING_CUSTOMER: ["Espera respuesta del cliente", "neutral"],
  RESOLVED: ["Resuelto", "ok"], CLOSED: ["Cerrado", "neutral"],
};
const TONO_PRIORIDAD: Record<string, Tone> = { URGENT: "bad", HIGH: "warn", NORMAL: "neutral", LOW: "neutral" };

export function EstadoTicket({ t, paraEmpresa }: { t: Pick<TicketFila, "status">; paraEmpresa?: boolean }) {
  const labels = paraEmpresa ? { ...ESTADOS_TICKET, WAITING_CUSTOMER: ["Espera tu respuesta", "warn"] as [string, Tone] } : ESTADOS_TICKET;
  return <StatusBadge status={t.status} labels={labels} />;
}

export function PrioridadTicket({ t }: { t: Pick<TicketFila, "priority" | "priority_name"> }) {
  return <Badge tone={TONO_PRIORIDAD[t.priority] ?? "neutral"}>{t.priority_name}</Badge>;
}

/** Plazo de la primera respuesta de soporte. */
export function PlazoTicket({ p }: { p: Plazo }) {
  const texto = {
    PENDIENTE: `Responder antes del ${fechaHora(p.vence)}`, VENCIDO: `Venció el ${fechaHora(p.vence)}`, CUMPLIDO: "Respondido a tiempo",
    FUERA_DE_PLAZO: "Respondido fuera de plazo", SIN_RESPUESTA: "Cerrado sin respuesta",
  }[p.estado];
  const tono = p.estado === "VENCIDO" || p.estado === "FUERA_DE_PLAZO" ? "text-bad" : p.estado === "CUMPLIDO" ? "text-ok" : "text-muted";
  return <span className={`inline-flex items-center gap-1 text-[12px] ${tono}`}><Clock size={12} aria-hidden="true" />{texto}</span>;
}

/** Conversación del ticket: el pedido inicial y luego cada mensaje; los cambios de estado van como notas. */
export function Conversacion({ t, lado }: { t: Ticket; lado: "empresa" | "consola" }) {
  const propio = (m: Mensaje) => (lado === "empresa" ? m.author_type === "CUSTOMER" : m.author_type === "PLATFORM");
  return (
    <ol className="grid gap-3">
      <Burbuja propio={lado === "empresa"} autor={t.opened_by_name} rotulo={lado === "consola" ? t.tenant_short ?? "Cliente" : null} fecha={t.opened_at} texto={t.description} />
      {t.mensajes.map((m, i) => m.author_type === "SYSTEM" ? (
        <li key={i} className="text-center text-[12px] text-muted">{m.body} · {fechaHora(m.created_at)}</li>
      ) : (
        <Burbuja key={i} propio={propio(m)} autor={m.author_name} rotulo={m.author_type === "PLATFORM" ? "Soporte GestionCarnica" : null}
          fecha={m.created_at} texto={m.body} estado={m.status_to_name} />
      ))}
    </ol>
  );
}

function Burbuja({ propio, autor, rotulo, fecha, texto, estado }: { propio: boolean; autor: string; rotulo: string | null; fecha: string; texto: string; estado?: string | null }) {
  return (
    <li className={`flex ${propio ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[88%] rounded-xl border px-3.5 py-2.5 ${propio ? "border-primary/25 bg-primary-soft" : "border-line bg-surface-2"}`}>
        <p className="text-[12px] text-muted"><strong className="font-semibold text-ink">{autor}</strong>{rotulo ? ` · ${rotulo}` : ""} · {fechaHora(fecha)}</p>
        <p className="mt-1 text-[13.5px] whitespace-pre-wrap text-ink">{texto}</p>
        {estado && <p className="mt-1.5 text-[12px] text-muted">Pasó a: {estado}</p>}
      </div>
    </li>
  );
}
