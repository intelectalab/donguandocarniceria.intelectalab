"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Printer, RotateCcw, XCircle } from "lucide-react";
import { Alert, Badge, Button, Checkbox, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Select, Tabs, Textarea, confirmAction, toast, type Column, type Tone } from "@/components/ui";
import { PasarelaPrueba, type TarjetaTokenizada } from "@/components/suscripcion/PasarelaPrueba";
import { CambiarPlan, Complementos } from "@/components/suscripcion/CambiarPlan";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { usePagina, type Pagina } from "@/lib/paginas";
import { fecha, fechaHora, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";

type Uso = { clave: string; nombre: string; usado: number; limite: number | null; tipo?: "HARD" | "SOFT"; complementos?: number; avisos?: number[] };
type Medio = { brand: string; last4: string; exp_month: number; exp_year: number; auto_pay: boolean; billing_email: string | null; gateway_name?: string; cliente_pasarela?: string | null; token?: string };
type DatosComprobante = { doc_type: "RUC" | "DNI"; doc_number: string | null; name: string | null; propios: boolean };
type Cancelacion = { plan: string; fecha_efectiva: string; en_prueba: boolean; solo_lectura_hasta: string; dias_conservacion: number; motivo: string | null; comentario: string | null; probabilidad_volver: number | null };
type Resumen = {
  sin_suscripcion: boolean; status: string; status_name: string; efecto: string; plan_name: string; plan_version: number | null; plan_description: string | null;
  price_pen: number | null; discount_pct: number; cuota: number | null; igv_rate: number; started_at: string; trial_ends_at: string | null; proximo_cobro: string | null;
  cancel_at_period_end: boolean; cancel_effective_on: string | null; conservacion_hasta: string | null; uso: Uso[]; pedidos_mes: number;
  deuda: { total: number; comprobantes: number; vence: string | null; dias: number }; medio_pago: Medio | null;
  historial: { period: string; users: number; brands: number; sites: number; users_limit: number | null; brands_limit: number | null; sites_limit: number | null }[];
  puede: { facturas: boolean; pagar: boolean; cancelar: boolean; cambiar: boolean }; encuesta: Record<string, string>;
  estado_desde: string | null; periodo: { inicio: string; fin: string }; dias_prueba: number | null; datos_comprobante: DatosComprobante; cancelacion: Cancelacion;
  cambio_programado: { plan: string; desde: string } | null;
  complementos: { name: string; cantidad: number; precio: number; al_mes: number; desde: string }[];
  modulos: { code: string; name: string; origen: "CORE" | "PLAN" | "ADDON"; origen_nombre: string }[];
};
type Piloto = {
  sin_suscripcion: true; uso: (Uso & { tipo: "HARD" | "SOFT" })[];
  planes_que_alcanzan: { plan: string; version: number; price_pen: number; alcanza: boolean; se_pasa: { nombre: string; usado: number; limite: number }[] }[];
};
type Comprobante = {
  id: string; doc_type: string; doc_type_name: string; number: string; payment_status: string; payment_status_name: string; sunat_status_name: string;
  period: string | null; period_start: string | null; period_end: string | null; issue_date: string; due_date: string | null; vencido: boolean;
  customer_doc_type: string; customer_doc_number: string; customer_name: string; customer_address: string | null; subtotal: number; igv: number; total: number; saldo: number;
  reason: string | null; paid_at?: string | null;
  lineas: { description: string; quantity?: number; unit_price?: number; subtotal: number; igv: number; total: number }[];
  cobros: { amount: number; status: string; error: string | null; created_at: string; gateway_ref?: string }[];
  notas: { number: string; total: number; reason: string }[]; original: string | null; emisor?: { ruc: string; nombre: string };
};

const TONO_ESTADO: Record<string, Tone> = { TRIAL: "info", ACTIVE: "ok", PAST_DUE: "warn", READ_ONLY: "bad", SUSPENDED: "bad", CANCELLED: "neutral" };
type Tab = "resumen" | "planes" | "complementos" | "comprobantes" | "pago" | "cancelar";

/** Mi suscripción: plan, uso, comprobantes de GestionCarnica, tarjeta y cancelación. */
export default function MiSuscripcion() {
  return <Suspense><Contenido /></Suspense>;
}

function Contenido() {
  const sesion = useSesion();
  const router = useRouter();
  const pedida = useSearchParams().get("tab") as Tab | null;
  const [r, setR] = useState<Resumen | Piloto | null>(null);
  const [error, setError] = useState("");

  const cargar = useCallback(() => {
    api<Resumen | Piloto>("/v1/suscripcion").then((x) => { setR(x); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, []);
  useEffect(() => cargar(), [cargar]);
  const cambiar = () => { cargar(); sesion.recargar(); };

  if (error) return <Alert tone="bad">{error}</Alert>;
  if (!r) return <p className="text-muted">Cargando…</p>;
  if (r.sin_suscripcion) return <VistaPiloto p={r as Piloto} />;

  const cambia = r.status !== "CANCELLED";
  const tabs = [{ key: "resumen" as Tab, label: "Plan y uso" }, ...(cambia ? [{ key: "planes" as Tab, label: "Cambiar de plan" }, { key: "complementos" as Tab, label: "Complementos" }] : []), ...(r.puede.facturas ? [{ key: "comprobantes" as Tab, label: "Comprobantes", count: r.deuda.comprobantes || undefined }] : []),
    ...(r.puede.pagar ? [{ key: "pago" as Tab, label: "Medio de pago" }] : []), ...(r.puede.cancelar ? [{ key: "cancelar" as Tab, label: "Cancelar" }] : [])];
  const tab = tabs.some((t) => t.key === pedida) ? pedida! : "resumen";
  const ir = (t: Tab) => router.replace(`/suscripcion?tab=${t}`, { scroll: false });

  return (
    <div className="grid gap-5">
      <PageHeader description="Tu plan de GestionCarnica, lo que usas de él, tus comprobantes y tu medio de pago." />
      <Tabs value={tab} onChange={ir} tabs={tabs} />
      {tab === "resumen" && <PlanYUso r={r} onPagar={() => ir("comprobantes")} />}
      {tab === "planes" && <CambiarPlan puede={r.puede.cambiar} onCambio={cambiar} />}
      {tab === "complementos" && <Complementos puede={r.puede.cambiar} onCambio={cambiar} />}
      {tab === "comprobantes" && <Comprobantes puedePagar={r.puede.pagar} tieneTarjeta={Boolean(r.medio_pago)} onCambio={cambiar} />}
      {tab === "pago" && <MedioDePago medio={r.medio_pago} datos={r.datos_comprobante} onCambio={cambiar} />}
      {tab === "cancelar" && <Cancelar r={r} onCambio={cambiar} />}
    </div>
  );
}

function PlanYUso({ r, onPagar }: { r: Resumen; onPagar: () => void }) {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Plan" destacada valor={`${r.plan_name}${r.plan_version ? ` v${r.plan_version}` : ""}`} detalle={r.cuota !== null ? `${soles(r.cuota)} al mes + IGV` : "Precio por definir"} />
        <Cifra titulo="Estado" valor={r.status_name} detalle={r.estado_desde ? `Desde el ${fecha(r.estado_desde)}` : undefined} />
        {r.status === "TRIAL"
          ? <Cifra titulo="Prueba" tono={(r.dias_prueba ?? 99) <= 5 ? "warn" : undefined} valor={r.dias_prueba !== null ? `${r.dias_prueba} día(s)` : "—"} detalle={r.trial_ends_at ? `Termina el ${fecha(r.trial_ends_at)}` : undefined} />
          : <Cifra titulo="Período" valor={`${fecha(r.periodo.inicio)} – ${fecha(r.periodo.fin)}`} detalle={r.proximo_cobro ? `Próximo cobro el ${fecha(r.proximo_cobro)}` : "Mensual"} />}
        <Cifra titulo="Deuda vencida" tono={r.deuda.dias > 0 ? "bad" : r.deuda.total > 0 ? "warn" : undefined} valor={soles(r.deuda.total)}
          detalle={r.deuda.total > 0 ? (r.puede.pagar ? "Pagar en Comprobantes" : `${r.deuda.comprobantes} comprobante(s)`) : "Al día"} />
      </div>
      {r.cambio_programado && <Alert tone="info" title={`Cambio de plan programado: pasas a ${r.cambio_programado.plan} el ${fecha(r.cambio_programado.desde)}`}>Hasta entonces sigues con tu plan actual. Puedes deshacerlo en «Cambiar de plan».</Alert>}
      {r.deuda.total > 0 && (
        <Alert tone={r.deuda.dias > 0 ? "bad" : "warn"} title={r.deuda.dias > 0 ? `Tienes un pago vencido hace ${r.deuda.dias} día(s)` : "Tienes un comprobante por pagar"}>
          Debes {soles(r.deuda.total)}{r.deuda.vence ? `; vence el ${fecha(r.deuda.vence)}` : ""}. {r.puede.pagar && <button type="button" onClick={onPagar} className="cursor-pointer font-semibold underline">Pagar ahora</button>}
        </Alert>
      )}
      {r.cancel_at_period_end && r.cancel_effective_on && <Alert tone="warn" title="Pediste cancelar tu suscripción">Se cancela el {fecha(r.cancel_effective_on)}. Hasta entonces sigues operando normal.</Alert>}
      {r.conservacion_hasta && <Alert tone="info" title="Suscripción cancelada">Puedes consultar y exportar tus datos hasta el {fecha(r.conservacion_hasta)}.</Alert>}
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid content-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[18px] font-semibold text-ink">Plan {r.plan_name}</p>
            <Badge tone={TONO_ESTADO[r.status] ?? "neutral"} dot>{r.status_name}</Badge>
          </div>
          {r.plan_description && <p className="text-[13.5px] text-muted">{r.plan_description}</p>}
          <p className="text-[13.5px] text-ink">{r.efecto}</p>
          <dl className="grid gap-x-6 gap-y-2 text-[13.5px] sm:grid-cols-2">
            <div><dt className="text-muted">Cuota mensual</dt><dd className="font-semibold text-ink">{r.cuota !== null ? `${soles(r.cuota)} + IGV` : "Por definir"}{r.discount_pct > 0 ? ` (descuento ${r.discount_pct} %)` : ""}</dd></div>
            <div><dt className="text-muted">{r.status === "TRIAL" ? "Fin de la prueba" : "Próximo cobro"}</dt><dd className="text-ink">{r.status === "TRIAL" ? (r.trial_ends_at ? fecha(r.trial_ends_at) : "—") : r.proximo_cobro ? fecha(r.proximo_cobro) : "—"}</dd></div>
            <div><dt className="text-muted">Cliente desde</dt><dd className="text-ink">{fecha(r.started_at)}</dd></div>
            <div><dt className="text-muted">Tarjeta</dt><dd className="text-ink">{r.medio_pago ? `${r.medio_pago.brand} ···· ${r.medio_pago.last4}${r.medio_pago.auto_pay ? " · cobro automático" : ""}` : "Sin registrar"}</dd></div>
          </dl>
        </div>
        <div className="grid content-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="font-semibold text-ink">Uso del plan</p>
          {r.uso.map((u) => {
            const pct = u.limite ? Math.min(100, Math.round((u.usado / u.limite) * 100)) : 0;
            return (
              <div key={u.clave} className="grid gap-1 text-[13px]">
                <div className="flex flex-wrap justify-between gap-x-2">
                  <span className="text-ink">{u.nombre}{u.limite !== null && <span className={`ml-1.5 text-[11px] font-semibold ${u.tipo === "SOFT" ? "text-info" : "text-bad"}`}>{u.tipo === "SOFT" ? "Solo avisa" : "Bloquea"}</span>}</span>
                  <span className="text-muted">{u.usado}{u.limite !== null ? ` de ${u.limite} · ${pct} %` : " · sin límite"}{u.complementos ? ` · incluye +${u.complementos} de complementos` : ""}{u.avisos?.length ? ` · avisado al ${u.avisos.join(" y ")} %` : ""}</span>
                </div>
                {u.limite !== null && (
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={u.nombre}>
                    <div className={`h-full rounded-full ${pct >= 100 ? "bg-bad" : pct >= 80 ? "bg-warn" : "bg-ok"}`} style={{ width: `${pct}%` }} />
                  </div>
                )}
              </div>
            );
          })}
          <p className="text-[12.5px] text-muted">Pedidos de este mes: {r.pedidos_mes}. Al llegar a un límite que bloquea, la alta se rechaza hasta cambiar de plan o contratar más; los que solo avisan no frenan nada. <Link href="/m/sus/sus-04" className="font-semibold text-accent hover:underline">Ver el detalle del uso</Link>.</p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="grid content-start gap-2 rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="font-semibold text-ink">Complementos contratados</p>
          {r.complementos.length === 0 ? <p className="text-[13px] text-muted">No tienes complementos. Se contratan en la pestaña «Complementos».</p> : (
            <ul className="grid gap-1.5 text-[13px]">
              {r.complementos.map((c) => (
                <li key={c.name} className="flex flex-wrap justify-between gap-x-3">
                  <span className="text-ink">{c.name}{c.cantidad > 1 ? ` × ${c.cantidad}` : ""}</span>
                  <span className="text-muted">{soles(c.al_mes)} al mes + IGV</span>
                </li>
              ))}
              <li className="flex justify-between border-t border-line pt-1.5 font-semibold"><span>Total complementos</span><span>{soles(r.complementos.reduce((a, c) => a + c.al_mes, 0))} al mes + IGV</span></li>
            </ul>
          )}
        </section>
        <section className="grid content-start gap-2 rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="font-semibold text-ink">Módulos <span className="text-[12.5px] font-normal text-muted">({r.modulos.length})</span></p>
          <div className="flex flex-wrap gap-1.5">
            {r.modulos.map((m) => <Badge key={m.code} tone={m.origen === "ADDON" ? "info" : m.origen === "PLAN" ? "primary" : "neutral"}>{m.name} · {m.origen_nombre}</Badge>)}
          </div>
          <p className="text-[12px] text-muted">Núcleo: viene en todos los planes. Del plan: incluido en tu plan. Complemento: contratado aparte.</p>
        </section>
      </div>
      {r.historial.length > 0 && (
        <section className="overflow-x-auto rounded-xl border border-line bg-surface shadow-card">
          <p className="px-4 pt-3 font-semibold text-ink">Uso de los últimos 12 meses</p>
          <table className="w-full min-w-[480px] text-left text-[13px]">
            <thead className="text-[11.5px] text-muted uppercase"><tr className="border-b border-line">
              <th className="px-4 py-2">Mes</th><th className="px-4 py-2 text-right">Usuarios</th><th className="px-4 py-2 text-right">Marcas</th><th className="px-4 py-2 text-right">Locales</th></tr></thead>
            <tbody>{r.historial.map((h) => (
              <tr key={h.period} className="border-b border-line last:border-0">
                <td className="px-4 py-2">{h.period}</td>
                {(["users", "brands", "sites"] as const).map((k) => {
                  const lim = h[`${k}_limit` as const];
                  return <td key={k} className={`px-4 py-2 text-right ${lim !== null && h[k] >= lim ? "font-semibold text-warn" : ""}`}>{h[k]}{lim !== null ? ` de ${lim}` : ""}</td>;
                })}
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}
    </div>
  );
}

type ListaComprobantes = Pagina<Comprobante> & {
  cifras: { por_cobrar: number; dias_mora: number; pagado_anio: number; costo_por_pedido: number | null; costo_mes: number; pedidos_entregados: number };
  estados: { value: string; label: string }[];
};

/** SUS-05 Comprobantes del SaaS: cifras, filtro por estado, pago de uno pendiente y detalle con líneas e intentos de cobro. */
function Comprobantes({ puedePagar, tieneTarjeta, onCambio }: { puedePagar: boolean; tieneTarjeta: boolean; onCambio: () => void }) {
  const [lista, setLista] = useState<ListaComprobantes | null>(null);
  const pag = usePagina();
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [estado, setEstado] = useState("");
  const [buscar, setBuscar] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(buscar.trim()), 300);
    return () => clearTimeout(t);
  }, [buscar]);
  const cargar = useCallback(() => {
    const extra = new URLSearchParams(Object.entries({ estado, buscar: q.length >= 2 ? q : "" }).filter(([, v]) => v)).toString();
    api<ListaComprobantes>(`/v1/suscripcion/comprobantes?${pag.qs}${extra ? `&${extra}` : ""}`).then((x) => { setLista(x); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [pag.qs, estado, q]);
  useEffect(() => cargar(), [cargar]);

  const columnas: Column<Comprobante>[] = [
    { key: "number", header: "Comprobante", cardTitle: true, render: (c) => <span className="font-mono font-semibold text-ink">{c.number}</span> },
    { key: "doc_type", header: "Tipo", render: (c) => <span className="text-[12.5px]">{c.doc_type_name}</span> },
    { key: "period", header: "Período", hideOnMobile: true, render: (c) => <span className="text-[12.5px]">{c.period_start && c.period_end ? `${fecha(c.period_start)} – ${fecha(c.period_end)}` : "—"}</span> },
    { key: "total", header: "Importe", align: "right", render: (c) => <span className="tabular-nums">{soles(c.total)}</span> },
    { key: "issue_date", header: "Emitido", hideOnMobile: true, render: (c) => <span className="text-[12.5px]">{fecha(c.issue_date)}</span> },
    { key: "due_date", header: "Vence", render: (c) => <span className={`text-[12.5px] ${c.vencido ? "font-semibold text-bad" : ""}`}>{c.due_date ? fecha(c.due_date) : "—"}</span> },
    { key: "payment_status", header: "Pago", render: (c) => c.doc_type === "CREDIT_NOTE" ? <Badge tone="info">Nota de crédito</Badge>
      : <Badge tone={c.payment_status === "PAID" ? "ok" : c.vencido ? "bad" : c.payment_status === "UNPAID" ? "warn" : "neutral"} dot>{c.vencido ? "Vencido" : c.payment_status_name}</Badge> },
    { key: "sunat", header: "SUNAT", hideOnMobile: true, render: (c) => <span className="text-[12.5px] text-muted">{c.sunat_status_name}</span> },
    { key: "acciones", header: "", align: "right", render: (c) => c.doc_type !== "CREDIT_NOTE" && c.saldo > 0 && puedePagar
      ? <Button size="sm" variant="primary" icon={CreditCard} onClick={(e) => { e.stopPropagation(); setAbierto(c.id); }}>Pagar</Button> : null },
  ];

  const k = lista?.cifras;
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Por cobrar" destacada valor={k ? soles(k.por_cobrar) : undefined} detalle="Lo que falta pagar" />
        <Cifra titulo="Días de mora" tono={k?.dias_mora ? "bad" : undefined} valor={k ? String(k.dias_mora) : undefined} detalle={k?.dias_mora ? "Desde el vencimiento más antiguo" : "Al día"} />
        <Cifra titulo="Pagado en el año" valor={k ? soles(k.pagado_anio) : undefined} detalle="Comprobantes pagados" />
        <Cifra titulo="Costo del SaaS por pedido" valor={k ? (k.costo_por_pedido !== null ? soles(k.costo_por_pedido) : "—") : undefined}
          detalle={k ? `${soles(k.costo_mes)} sin IGV / ${k.pedidos_entregados} pedidos entregados este mes` : undefined} />
      </div>
      <DataTable columns={columnas} rows={lista?.data ?? []} loading={!lista && !error} error={error} onRetry={cargar} onRowClick={(c) => setAbierto(c.id)} pagination={pag.props(lista)}
        empty={estado || q ? "Ningún comprobante con estos filtros." : "Todavía no hay comprobantes de GestionCarnica."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar número o período…" }}
        toolbar={<FiltroSelect etiqueta="Estado" ancho={190} value={estado} onChange={setEstado} options={lista?.estados ?? []} />} />
      {abierto && <DetalleComprobante key={abierto} id={abierto} puedePagar={puedePagar} tieneTarjeta={tieneTarjeta} onClose={() => setAbierto(null)}
        onPagado={() => { cargar(); onCambio(); }} />}
    </div>
  );
}

function DetalleComprobante({ id, puedePagar, tieneTarjeta, onClose, onPagado }: { id: string; puedePagar: boolean; tieneTarjeta: boolean; onClose: () => void; onPagado: () => void }) {
  const [c, setC] = useState<Comprobante | null>(null);
  const [pagando, setPagando] = useState(false);
  useEffect(() => {
    api<Comprobante>(`/v1/suscripcion/comprobantes/${id}`).then(setC).catch((e) => toast.error(mensajeDe(e)));
  }, [id]);

  async function pagar() {
    if (!c || !(await confirmAction({ title: `¿Pagar ${soles(c.saldo)} con tu tarjeta?`, confirmLabel: "Pagar" }))) return;
    setPagando(true);
    try {
      const r = await api<{ status: string; error: string | null; comprobante: Comprobante }>(`/v1/suscripcion/comprobantes/${id}/pagar`, { method: "POST" });
      setC(r.comprobante);
      if (r.status === "APPROVED") toast.ok("Pago aprobado. ¡Gracias!");
      else toast.error(r.error ?? "La pasarela no aprobó el pago");
      onPagado();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setPagando(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={c ? `${c.doc_type_name} ${c.number}` : "Comprobante"}>
      {!c ? <p className="text-muted">Cargando…</p> : (
        <div className="grid gap-4 text-[13.5px]">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <div><dt className="text-muted">Emitido por</dt><dd className="text-ink">{c.emisor?.nombre} · RUC {c.emisor?.ruc}</dd></div>
            <div><dt className="text-muted">Para</dt><dd className="text-ink">{c.customer_name} · {c.customer_doc_type} {c.customer_doc_number}</dd></div>
            <div><dt className="text-muted">Período</dt><dd className="text-ink">{c.period_start && c.period_end ? `${fecha(c.period_start)} al ${fecha(c.period_end)}` : "—"}</dd></div>
            <div><dt className="text-muted">Emitido</dt><dd className="text-ink">{fecha(c.issue_date)}</dd></div>
            <div><dt className="text-muted">Vence</dt><dd className={c.vencido ? "font-semibold text-bad" : "text-ink"}>{c.due_date ? fecha(c.due_date) : "—"}</dd></div>
            <div><dt className="text-muted">Estado</dt><dd className="text-ink">{c.doc_type === "CREDIT_NOTE" ? "Nota de crédito" : c.vencido ? "Vencido" : c.payment_status_name}</dd></div>
            <div><dt className="text-muted">Pagado</dt><dd className="text-ink">{c.paid_at ? fechaHora(c.paid_at) : "—"}</dd></div>
            {c.original && <div><dt className="text-muted">Referencia</dt><dd className="text-ink">{c.original}{c.reason ? ` · ${c.reason}` : ""}</dd></div>}
          </dl>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[13px]">
              <thead className="text-[11.5px] text-muted uppercase"><tr className="border-b border-line">
                <th className="py-1.5 pr-2">Concepto</th><th className="text-right">Cant.</th><th className="text-right">Valor unit.</th><th className="text-right">Subtotal</th><th className="text-right">IGV</th><th className="text-right">Total</th></tr></thead>
              <tbody>{c.lineas.map((l, i) => (
                <tr key={i} className="border-b border-line"><td className="py-1.5 pr-2">{l.description}</td><td className="text-right tabular-nums">{Number(l.quantity ?? 1)}</td>
                  <td className="text-right tabular-nums">{soles(l.unit_price ?? l.subtotal)}</td><td className="text-right tabular-nums">{soles(l.subtotal)}</td>
                  <td className="text-right tabular-nums">{soles(l.igv)}</td><td className="text-right tabular-nums">{soles(l.total)}</td></tr>
              ))}</tbody>
              <tfoot><tr className="font-semibold"><td className="pt-2">Total</td><td /><td /><td className="pt-2 text-right">{soles(c.subtotal)}</td><td className="pt-2 text-right">{soles(c.igv)}</td><td className="pt-2 text-right">{soles(c.total)}</td></tr></tfoot>
            </table>
          </div>
          {c.cobros.length > 0 && (
            <div className="grid gap-1.5">
              <p className="font-semibold text-ink">Intentos de cobro</p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-[12.5px]">
                  <thead className="text-[11px] text-muted uppercase"><tr className="border-b border-line"><th className="py-1 pr-2">#</th><th>Fecha</th><th className="text-right">Monto</th><th className="pl-3">Resultado</th><th>Motivo</th><th>Referencia</th></tr></thead>
                  <tbody>{[...c.cobros].reverse().map((p, i) => (
                    <tr key={i} className="border-b border-line last:border-0">
                      <td className="py-1.5 pr-2 tabular-nums">{i + 1}</td><td>{fechaHora(p.created_at)}</td><td className="text-right tabular-nums">{soles(p.amount)}</td>
                      <td className="pl-3"><Badge tone={p.status === "APPROVED" ? "ok" : p.status === "DECLINED" ? "bad" : "neutral"}>{p.status === "APPROVED" ? "Aprobado" : p.status === "DECLINED" ? "Rechazado" : "Esperando"}</Badge></td>
                      <td>{p.error ?? "—"}</td><td className="font-mono text-[11.5px]">{p.gateway_ref ?? "—"}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          )}
          <p className="text-[12.5px] text-muted">SUNAT: {c.sunat_status_name}. El XML («Ver XML») estará disponible cuando GestionCarnica envíe sus comprobantes al OSE.</p>
          <div className="flex flex-wrap gap-2">
            {c.doc_type !== "CREDIT_NOTE" && c.saldo > 0 && puedePagar && (tieneTarjeta
              ? <Button variant="primary" icon={CreditCard} loading={pagando} onClick={pagar}>Pagar {soles(c.saldo)}</Button>
              : <span className="text-[13px] text-muted">Registra una tarjeta en «Medio de pago» para pagarlo.</span>)}
            <Button icon={Printer} onClick={() => imprimir(c)}>Imprimir o guardar en PDF</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Representación impresa del comprobante en una ventana aparte (Imprimir → Guardar como PDF). */
function imprimir(c: Comprobante) {
  const esc = (t: string | null | undefined) => (t ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
  const filas = c.lineas.map((l) => `<tr><td>${esc(l.description)}</td><td class="n">${soles(l.subtotal)}</td><td class="n">${soles(l.igv)}</td><td class="n">${soles(l.total)}</td></tr>`).join("");
  const w = window.open("", "_blank", "width=800,height=900");
  if (!w) return toast.error("El navegador bloqueó la ventana: permite las ventanas emergentes.");
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(c.number)}</title><style>
    body{font-family:Arial,sans-serif;color:#222;margin:32px;font-size:13px} h1{font-size:18px;margin:0} .caja{border:1px solid #333;padding:10px 14px;text-align:center;float:right}
    table{width:100%;border-collapse:collapse;margin-top:18px} th,td{border-bottom:1px solid #ccc;padding:6px;text-align:left} .n{text-align:right} .t td{font-weight:bold;border:0}
    .muted{color:#666} @media print{button{display:none}}</style></head><body>
    <div class="caja"><b>RUC ${esc(c.emisor?.ruc)}</b><br>${esc(c.doc_type_name).toUpperCase()} ELECTRÓNICA<br><b>${esc(c.number)}</b></div>
    <h1>${esc(c.emisor?.nombre)}</h1><p class="muted">GestionCarnica · Intelectalab</p><br style="clear:both">
    <p><b>Cliente:</b> ${esc(c.customer_name)}<br><b>${esc(c.customer_doc_type)}:</b> ${esc(c.customer_doc_number)}<br>${c.customer_address ? `<b>Dirección:</b> ${esc(c.customer_address)}<br>` : ""}
    <b>Emisión:</b> ${fecha(c.issue_date)}${c.due_date ? ` · <b>Vence:</b> ${fecha(c.due_date)}` : ""}${c.original ? `<br><b>Modifica a:</b> ${esc(c.original)} · ${esc(c.reason)}` : ""}</p>
    <table><thead><tr><th>Descripción</th><th class="n">Valor</th><th class="n">IGV</th><th class="n">Importe</th></tr></thead><tbody>${filas}</tbody>
    <tfoot><tr class="t"><td class="n" colspan="3">Total</td><td class="n">${soles(c.total)}</td></tr></tfoot></table>
    <p class="muted">Representación impresa. Estado ante SUNAT: ${esc(c.sunat_status_name)}.</p><button onclick="print()">Imprimir</button></body></html>`);
  w.document.close();
}

function MedioDePago({ medio, datos, onCambio }: { medio: Medio | null; datos: DatosComprobante; onCambio: () => void }) {
  const [cambiar, setCambiar] = useState(!medio);
  const [guardando, setGuardando] = useState(false);
  const [pref, setPref] = useState({ auto_pay: medio?.auto_pay ?? true, billing_email: medio?.billing_email ?? "" });
  const [errores, setErrores] = useState<Record<string, string>>({});

  async function guardar(t: TarjetaTokenizada, extra: { auto_pay: boolean; billing_email: string }) {
    setGuardando(true);
    try {
      await api("/v1/suscripcion/medio-de-pago", { method: "PUT", body: { ...t, ...extra, billing_email: extra.billing_email || null } });
      toast.ok("Tarjeta guardada");
      setCambiar(false);
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  }

  async function guardarPref(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/v1/suscripcion/medio-de-pago/preferencias", { method: "PUT", body: { ...pref, billing_email: pref.billing_email || null } });
      toast.ok("Preferencias guardadas");
      setErrores({});
      onCambio();
    } catch (err) {
      setErrores(erroresDe(err));
      toast.error(mensajeDe(err));
    }
  }

  return (
    <div className="grid max-w-xl gap-4">
      {medio && (
        <div className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-2 font-semibold text-ink"><CreditCard size={18} aria-hidden="true" />{medio.brand} ···· {medio.last4}</p>
          <p className="text-[13px] text-muted">Vence {String(medio.exp_month).padStart(2, "0")}/{medio.exp_year}</p>
          <dl className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
            <div><dt className="text-muted">Pasarela</dt><dd className="text-ink">{medio.gateway_name ?? "—"}</dd></div>
            <div><dt className="text-muted">Cliente en la pasarela</dt><dd className="font-mono text-[12px] text-ink">{medio.cliente_pasarela ?? "—"}</dd></div>
            <div><dt className="text-muted">Token</dt><dd className="font-mono text-[12px] text-ink">{medio.token ?? "—"}</dd></div>
            <div><dt className="text-muted">Cobro automático</dt><dd className="text-ink">{medio.auto_pay ? "Sí" : "No"}</dd></div>
          </dl>
          <p className="text-[12px] text-muted">La tarjeta se tokeniza en la pasarela: GestionCarnica solo guarda el token, la marca y los 4 últimos dígitos.</p>
          <form onSubmit={guardarPref} className="grid gap-3">
            <Checkbox checked={pref.auto_pay} onChange={(v) => setPref({ ...pref, auto_pay: v })} label="Cobrar automáticamente cada mes" />
            <Field label="Correo para los comprobantes" error={errores.billing_email}><Input type="email" value={pref.billing_email} onChange={(e) => setPref({ ...pref, billing_email: e.target.value })} /></Field>
            <div className="flex gap-2"><Button type="submit">Guardar preferencias</Button>{!cambiar && <Button variant="ghost" onClick={() => setCambiar(true)}>Cambiar tarjeta</Button>}</div>
          </form>
        </div>
      )}
      {cambiar && <PasarelaPrueba correo={medio?.billing_email} guardando={guardando} onTokenizada={guardar} />}
      <DatosDelComprobante datos={datos} onCambio={onCambio} />
    </div>
  );
}

/** SUS-06: a nombre de quién sale el comprobante del SaaS (RUC para factura o DNI para boleta). */
function DatosDelComprobante({ datos, onCambio }: { datos: DatosComprobante; onCambio: () => void }) {
  const [v, setV] = useState({ doc_type: datos.doc_type, doc_number: datos.doc_number ?? "", name: datos.name ?? "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true); setErrores({});
    try {
      await api("/v1/suscripcion/datos-comprobante", { method: "PUT", body: v });
      toast.ok("Datos del comprobante guardados: se usan desde el próximo comprobante");
      onCambio();
    } catch (err) {
      setErrores(erroresDe(err));
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card sm:grid-cols-2">
      <div className="sm:col-span-2">
        <p className="font-semibold text-ink">Datos del comprobante</p>
        <p className="text-[12.5px] text-muted">{datos.propios ? "Los comprobantes de GestionCarnica salen a nombre de estos datos." : "Hoy salen con el RUC y la razón social de tu empresa. Cámbialos si quieres otro documento."}</p>
      </div>
      <Field label="Documento" required error={errores.doc_type}>
        <Select value={v.doc_type} onChange={(e) => setV({ ...v, doc_type: e.target.value as "RUC" | "DNI" })} options={[{ value: "RUC", label: "RUC (factura)" }, { value: "DNI", label: "DNI (boleta)" }]} />
      </Field>
      <Field label="Número" required error={errores.doc_number}>
        <Input inputMode="numeric" maxLength={v.doc_type === "RUC" ? 11 : 8} value={v.doc_number} onChange={(e) => setV({ ...v, doc_number: e.target.value.replace(/\D/g, "") })} />
      </Field>
      <Field label="Razón social o nombre" required error={errores.name} className="sm:col-span-2">
        <Input maxLength={200} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <div className="sm:col-span-2"><Button type="submit" loading={guardando}>Guardar datos del comprobante</Button></div>
    </form>
  );
}

/** SUS-07 Cancelar suscripción: al fin del período; los datos quedan en solo lectura con exportación y luego se purgan. */
function Cancelar({ r, onCambio }: { r: Resumen; onCambio: () => void }) {
  const [f, setF] = useState({ survey: "", score: "", reason: "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState<string | null>(null);
  const c = r.cancelacion;

  if (r.status === "CANCELLED") return <Alert tone="info">La suscripción ya está cancelada{r.conservacion_hasta ? `: tus datos se conservan en solo lectura hasta el ${fecha(r.conservacion_hasta)}` : ""}.</Alert>;

  async function deshacer() {
    try {
      await api("/v1/suscripcion/cancelar/deshacer", { method: "POST" });
      toast.ok("Sigues con GestionCarnica");
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  const resumen = (
    <dl className="grid gap-x-6 gap-y-2 rounded-xl border border-line bg-surface p-4 text-[13.5px] shadow-card sm:grid-cols-2">
      <div><dt className="text-muted">Plan</dt><dd className="font-semibold text-ink">{c.plan}</dd></div>
      <div><dt className="text-muted">Fecha efectiva</dt><dd className="text-ink">{c.en_prueba && !r.cancel_at_period_end ? `Al terminar la prueba (${fecha(c.fecha_efectiva)})` : fecha(c.fecha_efectiva)}</dd></div>
      <div><dt className="text-muted">Datos en solo lectura hasta</dt><dd className="text-ink">{fecha(c.solo_lectura_hasta)}</dd></div>
      <div><dt className="text-muted">Después</dt><dd className="text-ink">Se purgan y queda constancia en la bitácora de GestionCarnica</dd></div>
    </dl>
  );

  if (r.cancel_at_period_end) {
    return (
      <div className="grid max-w-2xl gap-3">
        <Alert tone="warn" title={`Cancelación programada para el ${fecha(r.cancel_effective_on)}`}>
          {c.motivo ? `Motivo: ${c.motivo}${c.comentario ? ` · ${c.comentario}` : ""}. ` : ""}Hasta entonces sigues operando normal.
        </Alert>
        {resumen}
        <Button icon={RotateCcw} className="justify-self-start" onClick={deshacer}>Mantener mi suscripción</Button>
      </div>
    );
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!(await confirmAction({ title: "¿Programar la cancelación?", confirmLabel: "Programar cancelación", danger: true,
      message: `Se cancela el ${fecha(c.fecha_efectiva)}. Puedes deshacerlo antes de esa fecha.` }))) return;
    setEnviando(true);
    try {
      const x = await api<Resumen>("/v1/suscripcion/cancelar", { method: "POST", body: { survey: f.survey, score: f.score ? Number(f.score) : null, reason: f.reason || null } });
      setListo(x.cancel_effective_on);
      onCambio();
    } catch (err) {
      setErrores(erroresDe(err));
      toast.error(mensajeDe(err));
    } finally {
      setEnviando(false);
    }
  }

  if (listo) return <Alert tone="info" title="Cancelación programada">Tu suscripción se cancela el {fecha(listo)}.</Alert>;
  return (
    <div className="grid max-w-2xl gap-4">
      {resumen}
      <Alert tone="info" title="Antes de cancelar, exporta tus datos">
        La exportación completa (pedidos, clientes, comprobantes y kárdex) queda disponible durante los {c.dias_conservacion} días de conservación.{" "}
        <Link href="/m/sep/sep-10" className="font-semibold underline">Ir a la exportación</Link>
      </Alert>
      <form onSubmit={enviar} className="grid gap-4 rounded-xl border border-line bg-surface p-4 shadow-card sm:grid-cols-2">
        <p className="font-semibold text-ink sm:col-span-2">Cancelar</p>
        <Field label="Motivo" required error={errores.survey}>
          <Select value={f.survey} onChange={(e) => setF({ ...f, survey: e.target.value })} placeholder="Elige una opción" options={Object.entries(r.encuesta).map(([value, label]) => ({ value, label }))} />
        </Field>
        <Field label="¿Qué tan probable es que vuelvas? (1 a 5)" required error={errores.score}>
          <Select value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} placeholder="Elige de 1 a 5"
            options={["1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n === "1" ? "1 · Nada probable" : n === "5" ? "5 · Muy probable" : n }))} />
        </Field>
        <Field label="Comentario" error={errores.reason} className="sm:col-span-2"><Textarea rows={3} maxLength={300} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Button type="submit" variant="danger" icon={XCircle} loading={enviando}>Programar cancelación</Button></div>
      </form>
    </div>
  );
}

/** Piloto (sin suscripción): el uso medido de cada límite y qué planes le alcanzarían si dejara de ser piloto. */
function VistaPiloto({ p }: { p: Piloto }) {
  return (
    <div className="grid gap-5">
      <PageHeader description="Tu plan de GestionCarnica, lo que usas de él, tus comprobantes y tu medio de pago." />
      <Alert tone="info" title="Tu empresa opera sin suscripción (piloto)">No tiene plan, límites ni cobros de GestionCarnica. Abajo ves cuánto usa y qué planes le alcanzarían.</Alert>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="grid content-start gap-2 rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="font-semibold text-ink">Uso medido</p>
          <ul className="grid gap-1.5 text-[13px]">
            {p.uso.map((u) => <li key={u.clave} className="flex justify-between gap-3"><span className="text-ink">{u.nombre}</span><span className="tabular-nums text-muted">{u.usado}</span></li>)}
          </ul>
        </section>
        <section className="grid content-start gap-2 rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="font-semibold text-ink">Si dejara de ser piloto</p>
          <ul className="grid gap-2 text-[13px]">
            {p.planes_que_alcanzan.map((x) => (
              <li key={x.plan} className="grid gap-0.5">
                <span className="flex flex-wrap items-center gap-2"><b className="text-ink">{x.plan} v{x.version}</b><span className="text-muted">{soles(x.price_pen)} al mes + IGV</span>
                  {x.alcanza ? <Badge tone="ok">Le alcanza</Badge> : <Badge tone="warn">No le alcanza</Badge>}</span>
                {!x.alcanza && <span className="text-[12.5px] text-muted">Se pasa en {x.se_pasa.map((e) => `${e.nombre.charAt(0).toLowerCase()}${e.nombre.slice(1)} (${e.usado} de ${e.limite})`).join(", ")}.</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
