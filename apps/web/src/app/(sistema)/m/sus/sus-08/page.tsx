"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, CreditCard, Lock, Minus, Receipt, ShieldOff } from "lucide-react";
import { Alert, Badge, Cifra, DataTable, PageHeader, buttonClass, type Column, type Tone } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, numero, soles } from "@/lib/formato";

type Paso = { paso: string; fecha: string; estado: "HECHO" | "HOY" | "PENDIENTE"; detalle: string };
type Mora = {
  sin_suscripcion: boolean; status: string | null; status_name?: string; efecto?: string; prorroga_hasta?: string | null;
  deuda?: { total: number; comprobantes: number; vence: string | null; dias: number };
  medio_pago?: { brand: string; last4: string; auto_pay: boolean } | null;
  pasos?: Paso[]; parametros?: { reintentos: number[]; gracia: number; solo_lectura: number };
  estados: { value: string; label: string }[];
  que_puede: { accion: string; en: Record<string, boolean> }[];
  franjas: Record<"PAST_DUE" | "READ_ONLY" | "SUSPENDED", string>;
  puede: { pagar: boolean };
};

const TONO_ESTADO: Record<string, Tone> = { TRIAL: "info", ACTIVE: "ok", PAST_DUE: "warn", READ_ONLY: "bad", SUSPENDED: "bad", CANCELLED: "neutral" };
const FRANJA: Record<string, [string, typeof Lock]> = {
  PAST_DUE: ["bg-warn text-black", AlertTriangle], READ_ONLY: ["bg-bad text-white", Lock], SUSPENDED: ["bg-ink text-bg", ShieldOff],
};

/** SUS-08 Aviso de mora y solo lectura: lo que ve hoy la empresa, los pasos de la mora con sus fechas y qué se puede hacer en cada estado. */
export default function AvisoDeMora() {
  const [d, setD] = useState<Mora | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    api<Mora>("/v1/suscripcion/mora").then((r) => { if (vigente) { setD(r); setError(""); } }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, []);
  const cargando = !d && !error;
  const conDeuda = !!d?.deuda && d.deuda.total > 0;

  const columnas: Column<{ accion: string; en: Record<string, boolean> }>[] = [
    { key: "accion", header: "Qué puede hacer", cardTitle: true, render: (f) => <span className="text-ink">{f.accion}</span> },
    ...(d?.estados ?? []).map((e) => ({
      key: e.value, header: e.label, align: "center" as const,
      render: (f: { en: Record<string, boolean> }) => f.en[e.value]
        ? <Check size={16} className="mx-auto text-ok" aria-label="Sí" />
        : <Minus size={16} className="mx-auto text-bad" aria-label="No" />,
    })),
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Qué pasa cuando un comprobante de GestionCarnica vence: los reintentos de cobro, el paso a solo lectura y la suspensión, con sus fechas. Pagar en cualquier momento devuelve la cuenta a activa al instante." />
      {error && <Alert tone="bad">{error}</Alert>}
      {d?.sin_suscripcion && <Alert tone="info">Tu empresa opera sin suscripción (piloto): no tiene cobros ni mora. Aquí ves cómo funcionaría.</Alert>}

      {d && !d.sin_suscripcion && (
        <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Lo que ve hoy tu empresa</h2>
            {d.status && <Badge tone={TONO_ESTADO[d.status] ?? "neutral"}>{d.status_name}</Badge>}
          </div>
          <p className="text-[13.5px] text-ink">{d.efecto}</p>
          {d.prorroga_hasta && <Alert tone="info">GestionCarnica te dio una prórroga hasta el {fecha(d.prorroga_hasta)}: hasta esa fecha no avanzan los pasos de la mora.</Alert>}
          {d.puede.pagar && (
            <div className="flex flex-wrap gap-2">
              {conDeuda && <Link href="/suscripcion?tab=comprobantes" className={buttonClass("primary", "md")}><Receipt size={16} className="mr-1.5" />Pagar ahora</Link>}
              <Link href="/suscripcion?tab=pago" className={buttonClass("secondary", "md")}><CreditCard size={16} className="mr-1.5" />Actualizar tarjeta</Link>
            </div>
          )}
        </section>
      )}

      {d && !d.sin_suscripcion && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Cifra titulo="Deuda vencida" destacada icono={Receipt} valor={soles(d.deuda?.total ?? 0)} detalle={d.deuda?.comprobantes ? `${numero(d.deuda.comprobantes)} comprobante(s)` : "Sin comprobantes por pagar"} />
          <Cifra titulo="Días de mora" tono={(d.deuda?.dias ?? 0) > 0 ? "warn" : undefined} valor={numero(d.deuda?.dias ?? 0)} detalle={d.deuda?.vence ? `Venció el ${fecha(d.deuda.vence)}` : "Al día"} />
          <Cifra titulo="Reintentos de cobro" valor={(d.parametros?.reintentos ?? []).map((n) => `día ${n}`).join(", ")} detalle="A la tarjeta registrada" />
          <Cifra titulo="Tarjeta" valor={d.medio_pago ? `${d.medio_pago.brand} ···· ${d.medio_pago.last4}` : "Sin registrar"} detalle={d.medio_pago?.auto_pay ? "Cobro automático" : "Sin cobro automático"} />
        </div>
      )}

      <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
        <h2 className="text-[15px] font-semibold text-ink">Pasos de la mora</h2>
        {d?.pasos && d.pasos.length > 0 ? (
          <ol className="grid gap-0">
            {d.pasos.map((p, i) => (
              <li key={p.paso} className="relative grid grid-cols-[24px_1fr] gap-3 pb-4 last:pb-0">
                {i < d.pasos!.length - 1 && <span aria-hidden="true" className="absolute top-6 left-[11px] h-[calc(100%-18px)] w-px bg-line" />}
                <span aria-hidden="true" className={`mt-0.5 flex size-6 items-center justify-center rounded-full border text-[11px] font-bold ${p.estado === "HECHO" ? "border-bad bg-bad text-white" : p.estado === "HOY" ? "border-warn bg-warn text-black" : "border-line bg-surface text-muted"}`}>{i + 1}</span>
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">{p.paso} <span className="font-normal text-muted">· {fecha(p.fecha)}{p.estado === "HOY" ? " · hoy" : p.estado === "HECHO" ? " · ya pasó" : ""}</span></p>
                  <p className="text-[12.5px] text-muted">{p.detalle}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="grid gap-1.5 text-[13px] text-ink">
            <p className="text-muted">{cargando ? "Cargando…" : "No tienes comprobantes vencidos. Si uno vence, estos son los pasos:"}</p>
            {d?.parametros && (
              <ol className="grid list-decimal gap-1 pl-5">
                <li>Vence el comprobante: la cuenta queda con deuda y sigues operando con normalidad.</li>
                <li>Se reintenta el cobro a la tarjeta los días {d.parametros.reintentos.join(", ")} de mora.</li>
                <li>Al día {d.parametros.gracia} de mora pasa a solo lectura: puedes consultar, exportar y pagar.</li>
                <li>Al día {d.parametros.gracia + d.parametros.solo_lectura} de mora se suspende: nadie de la empresa puede ingresar.</li>
              </ol>
            )}
          </div>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-[15px] font-semibold text-ink">Qué se puede hacer en cada estado</h2>
        <DataTable columns={columnas} rows={d?.que_puede ?? []} rowKey={(f) => f.accion} loading={cargando} empty="—" />
      </section>

      <section className="grid gap-3">
        <h2 className="text-[15px] font-semibold text-ink">Así se ve el aviso en toda la aplicación</h2>
        <div className="grid gap-2 overflow-hidden rounded-xl border border-line">
          {d && (["PAST_DUE", "READ_ONLY", "SUSPENDED"] as const).map((k) => {
            const [tono, Icono] = FRANJA[k];
            return (
              <div key={k} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-[13px] font-semibold ${tono}`}>
                <Icono size={16} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 flex-1">{d.franjas[k]}</span>
                <span className="rounded-md bg-black/10 px-2.5 py-1 text-[12.5px]">Pagar</span>
              </div>
            );
          })}
        </div>
        <p className="text-[12.5px] text-muted">Con deuda, solo lectura y suspendida: la franja aparece arriba de todas las pantallas para quien puede pagar, con el botón de pago.</p>
      </section>
    </div>
  );
}
