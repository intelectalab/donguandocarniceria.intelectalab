"use client";

import { useState, type FormEvent } from "react";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { campo, casilla, claseBoton, errorCampo, etiqueta } from "@/components/landing/piezas";

/** Suscripción al boletín del blog: correo y consentimiento; un campo oculto frena a los robots. */
export function Boletin({ origen }: { origen: "blog" | "articulo" | "inicio" }) {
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

  return (
    <section aria-labelledby={`boletin-${origen}-titulo`} className="grid items-center gap-x-14 gap-y-6 rounded-lg bg-surface-2 p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <h2 id={`boletin-${origen}-titulo`} className="font-display text-[36px] leading-[1.03] font-extrabold">Recibe lo nuevo del blog</h2>
        <p className="mt-2 text-muted">Un correo de vez en cuando con guías para vender más y perder menos.</p>
      </div>
      {estado === "listo" ? (
        <p role="status" className="text-[19px] font-semibold text-ok">Listo. Te escribiremos cuando publiquemos algo nuevo.</p>
      ) : (
        <form onSubmit={enviar} noValidate>
          <div className="flex flex-wrap items-end gap-2.5">
            <div className="min-w-0 flex-[1_1_240px]">
              <label className={etiqueta} htmlFor={`boletin-${origen}`}>Tu correo</label>
              <input id={`boletin-${origen}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@empresa.pe" autoComplete="email" className={campo} />
            </div>
            <button type="submit" disabled={estado === "enviando" || !acepto || !email.trim()} className={claseBoton("vino", "!min-h-[50px] !py-2")}>{estado === "enviando" ? "Enviando…" : "Suscribirme"}</button>
          </div>
          {/* Campo oculto: una persona no lo ve ni lo llena. */}
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trampa} onChange={(e) => setTrampa(e.target.value)} className="hidden" name="website" />
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[17px] leading-snug">
            <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} className={casilla} />
            Acepto recibir el boletín de GestionCarnica por correo. Puedo darme de baja cuando quiera.
          </label>
          {error && <p role="alert" className={errorCampo}>{error}</p>}
        </form>
      )}
    </section>
  );
}
