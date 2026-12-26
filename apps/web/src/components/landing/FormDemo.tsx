"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { evento } from "./Analitica";
import { campo, casilla, claseBoton, errorCaja, errorCampo, etiqueta } from "./piezas";
import type { PlanPublico } from "./Planes";

const TIPOS = [
  { value: "CARNICERIA", label: "Carnicería o puesto de mercado" },
  { value: "DISTRIBUIDORA", label: "Distribuidora de carne" },
  { value: "AVICOLA", label: "Avícola" },
  { value: "GRANJA", label: "Granja (cerdo, cuy, res)" },
  { value: "PLANTA", label: "Planta de desposte o camal" },
  { value: "OTRO", label: "Otro" },
];

const INTERESES = [
  { value: "PEDIDOS", label: "Pedidos por WhatsApp" },
  { value: "MOSTRADOR", label: "Mostrador" },
  { value: "REPARTO", label: "Reparto" },
  { value: "COMPROBANTES", label: "Boletas SUNAT" },
  { value: "DESPIECE", label: "Despiece" },
  { value: "CONSIGNACION", label: "Consignación" },
];

/**
 * Pedido de demo, con los campos de la página del prototipo: nombre, WhatsApp, correo (opcional), rubro,
 * qué quiere ver y el consentimiento. La API valida todo de nuevo, limita los envíos por IP
 * y guarda el pedido sin que la app lo pueda leer. «sitio_web» es una trampa para robots: no se ve ni se enfoca.
 */
export function FormDemo({ planes, plan, onPlan }: { planes: PlanPublico[]; plan: string; onPlan: (p: string) => void }) {
  const [v, setV] = useState({ name: "", phone: "", email: "", business_type: "", sitio_web: "" });
  const [intereses, setIntereses] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState("");
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  const elegido = planes.find((p) => p.code === plan);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    setError("");
    setEnviando(true);
    try {
      const telefono = v.phone.trim() && !v.phone.trim().startsWith("+") ? `+51 ${v.phone.trim()}` : v.phone.trim();
      const r = await api<{ message: string }>("/v1/publico/demo", {
        method: "POST",
        body: { ...v, phone: telefono, email: v.email || null, interests: intereses, plan_code: plan || null, consent,
          source: `${window.location.pathname}${window.location.search}`.slice(0, 200) },
      });
      setListo(r.message);
      // Para medir cuántos piden demo: solo el rubro, el plan y cuántos intereses, nunca lo que escribió.
      evento("enviar_demo", { rubro: v.business_type, plan: plan || undefined, intereses: intereses.length });
    } catch (err) {
      const porCampo = erroresDe(err);
      setErrores(porCampo);
      if (!Object.keys(porCampo).length) setError(mensajeDe(err, "No pudimos enviar tu pedido. Intenta de nuevo en un momento."));
    } finally {
      setEnviando(false);
    }
  }

  if (listo) {
    return (
      <div role="status">
        <h3 className="font-display text-[27px] font-bold text-ok">Recibimos tu pedido</h3>
        <p className="mt-2 text-muted">{listo}</p>
      </div>
    );
  }

  const err = (k: string) => errores[k] && <p role="alert" className={errorCampo}>{errores[k]}</p>;
  return (
    <form onSubmit={enviar} noValidate className="relative grid gap-[18px]">
      {elegido && (
        <p className="flex items-center justify-between rounded-lg bg-primary-soft px-3.5 py-2.5 text-[16px] text-primary">
          <span>Plan elegido: <strong>{elegido.name}</strong></span>
          <button type="button" onClick={() => onPlan("")} className="cursor-pointer underline">Quitar</button>
        </p>
      )}
      <div>
        <label htmlFor="demo-nombre" className={etiqueta}>¿Cómo te llamas?</label>
        <input id="demo-nombre" className={campo} value={v.name} onChange={set("name")} maxLength={80} autoComplete="name" placeholder="Ej. Carlos Ramos" required />
        {err("name")}
      </div>
      <div>
        <label htmlFor="demo-whatsapp" className={etiqueta}>Tu WhatsApp</label>
        <div className="flex">
          <span className="mt-1.5 grid min-h-[50px] place-items-center rounded-l-lg border border-r-0 border-muted bg-surface-2 px-3 text-muted">+51</span>
          <input id="demo-whatsapp" type="tel" inputMode="tel" className={`${campo} rounded-l-none`} value={v.phone} onChange={set("phone")} maxLength={20} autoComplete="tel-national" placeholder="987 654 321" required />
        </div>
        {err("phone")}
      </div>
      <div>
        <label htmlFor="demo-correo" className={etiqueta}>Correo <span className="font-normal text-muted">(opcional)</span></label>
        <input id="demo-correo" type="email" className={campo} value={v.email} onChange={set("email")} maxLength={120} autoComplete="email" />
        {err("email")}
      </div>
      <div>
        <label htmlFor="demo-tipo" className={etiqueta}>Tipo de negocio</label>
        <select id="demo-tipo" className={campo} value={v.business_type} onChange={set("business_type")} required>
          <option value="">Elige tu rubro</option>
          {TIPOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        {err("business_type")}
      </div>
      <fieldset>
        <legend className={`${etiqueta} mb-1`}>¿Qué quieres ver?</legend>
        <div className="grid gap-x-5 sm:grid-cols-2">
          {INTERESES.map((i) => (
            <label key={i.value} className="flex cursor-pointer items-start gap-2.5 py-1.5">
              <input type="checkbox" className={casilla} checked={intereses.includes(i.value)}
                onChange={(e) => setIntereses((x) => (e.target.checked ? [...x, i.value] : x.filter((y) => y !== i.value)))} />{i.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-start gap-2.5 text-[17px] leading-snug">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className={casilla} />
        Acepto que GestionCarnica me escriba por WhatsApp o correo sobre esta solicitud.
      </label>
      {err("consent")}
      {/* Trampa para robots: fuera de la vista y del teclado. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="demo-sitio">No llenar</label>
        <input id="demo-sitio" tabIndex={-1} autoComplete="off" value={v.sitio_web} onChange={set("sitio_web")} />
      </div>
      {error && <p role="alert" className={errorCaja}>{error}</p>}
      <button type="submit" disabled={enviando} className={claseBoton("vino", "gap-2")}>
        {enviando ? <><Loader2 size={18} className="animate-spin" /> Enviando…</> : "Quiero mi demo"}
      </button>
    </form>
  );
}
