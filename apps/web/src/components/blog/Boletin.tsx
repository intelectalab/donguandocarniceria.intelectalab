"use client";

import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { api, erroresDe, mensajeDe } from "@/lib/api";

/** Suscripción al boletín del blog: correo y consentimiento; un campo oculto frena a los robots. */
export function Boletin({ origen, oscuro = false }: { origen: "blog" | "articulo" | "inicio"; oscuro?: boolean }) {
  const [email, setEmail] = useState("");
  const [acepto, setAcepto] = useState(false);
  const [trampa, setTrampa] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "listo">("");
  const [error, setError] = useState("");

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEstado("enviando"); setError("");
    try {
      await api("/v1/publico/boletin", { method: "POST", body: { email: email.trim(), acepto, origen, website: trampa } });
      setEstado("listo");
    } catch (err) {
      setError(Object.values(erroresDe(err))[0] ?? mensajeDe(err));
      setEstado("");
    }
  }

  const texto = oscuro ? "text-white" : "text-ink";
  const suave = oscuro ? "text-white/75" : "text-muted";
  return (
    <section className={`rounded-2xl p-6 sm:p-8 ${oscuro ? "bg-[#6e1423] text-white" : "border border-line bg-surface shadow-card"}`}>
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${oscuro ? "bg-white/15 text-gold" : "bg-primary-soft text-primary"}`}><Mail size={20} /></span>
        <div>
          <h2 className={`font-display text-[20px] font-bold ${texto}`}>Recibe lo nuevo del blog</h2>
          <p className={`mt-1 text-[14px] ${suave}`}>Un correo de vez en cuando con guías para vender más y perder menos en tu negocio de carne. Sin spam.</p>
        </div>
      </div>
      {estado === "listo" ? (
        <p role="status" className={`mt-5 rounded-xl px-4 py-3 text-[14px] font-medium ${oscuro ? "bg-white/15 text-white" : "bg-ok-soft text-ok"}`}>¡Listo! Te escribiremos cuando publiquemos algo nuevo.</p>
      ) : (
        <form onSubmit={enviar} noValidate className="mt-5 grid gap-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor={`boletin-${origen}`}>Tu correo</label>
            <input id={`boletin-${origen}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@empresa.pe" autoComplete="email"
              className="min-h-11 flex-1 rounded-xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-primary" />
            <button type="submit" disabled={estado === "enviando" || !acepto || !email.trim()}
              className="min-h-11 cursor-pointer rounded-xl bg-gold px-5 text-[15px] font-semibold text-[#3b2a06] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60">
              {estado === "enviando" ? "Enviando…" : "Suscribirme"}
            </button>
          </div>
          {/* Campo oculto: una persona no lo ve ni lo llena. */}
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trampa} onChange={(e) => setTrampa(e.target.value)} className="hidden" name="website" />
          <label className={`flex items-start gap-2 text-[12.5px] ${suave}`}>
            <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
            Acepto recibir el boletín de GestionCarnica por correo. Puedo darme de baja cuando quiera.
          </label>
          {error && <p role="alert" className={`text-[13px] font-medium ${oscuro ? "text-gold" : "text-bad"}`}>{error}</p>}
        </form>
      )}
    </section>
  );
}
