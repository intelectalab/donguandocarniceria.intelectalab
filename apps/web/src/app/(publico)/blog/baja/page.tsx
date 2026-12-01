"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, mensajeDe } from "@/lib/api";
import { MarcoPublico } from "@/components/landing/MarcoPublico";

export default function BajaBoletin() {
  return <MarcoPublico actual="blog"><Suspense><Baja /></Suspense></MarcoPublico>;
}

/** Baja del boletín con el enlace de cada correo: se confirma con un botón (un enlace solo no da de baja). */
function Baja() {
  const token = useSearchParams().get("token") ?? "";
  const [estado, setEstado] = useState<"" | "enviando" | "listo">("");
  const [error, setError] = useState("");
  const valido = /^[A-Za-z0-9]{48}$/.test(token);

  async function confirmar() {
    setEstado("enviando"); setError("");
    try {
      await api("/v1/publico/boletin/baja", { method: "POST", body: { token } });
      setEstado("listo");
    } catch (e) {
      setError(mensajeDe(e));
      setEstado("");
    }
  }

  return (
    <main className="mx-auto grid min-h-[60vh] max-w-[560px] place-items-center px-4 py-16">
      <div className="w-full rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="font-display text-[26px] font-bold text-ink">Boletín de GestionCarnica</h1>
        {estado === "listo" ? (
          <p role="status" className="mt-4 text-[15px] text-muted">Listo: ya no recibirás el boletín. Si fue un error, puedes volver a suscribirte desde el <Link href="/blog" className="font-semibold text-primary hover:underline">blog</Link>.</p>
        ) : valido ? (
          <>
            <p className="mt-4 text-[15px] text-muted">¿Quieres dejar de recibir el boletín en tu correo?</p>
            {error && <p role="alert" className="mt-3 text-[14px] text-bad">{error}</p>}
            <button type="button" onClick={() => void confirmar()} disabled={estado === "enviando"}
              className="mt-6 cursor-pointer rounded-xl bg-primary px-6 py-3 text-[15px] font-semibold text-primary-ink hover:brightness-110 disabled:opacity-60">
              {estado === "enviando" ? "Procesando…" : "Darme de baja"}
            </button>
          </>
        ) : (
          <p className="mt-4 text-[15px] text-muted">El enlace de baja no es válido o está incompleto. Ábrelo de nuevo desde el último correo del boletín.</p>
        )}
      </div>
    </main>
  );
}
