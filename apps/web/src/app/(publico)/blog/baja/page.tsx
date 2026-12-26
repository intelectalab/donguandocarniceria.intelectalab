"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, mensajeDe } from "@/lib/api";
import { claseBoton } from "@/components/landing/piezas";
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
    <main className="mx-auto min-h-[50vh] max-w-[720px] px-5 py-16 sm:px-7">
      <div>
        <h1 className="font-display text-[clamp(40px,5vw,60px)] leading-none font-extrabold">Boletín de GestionCarnica</h1>
        {estado === "listo" ? (
          <p role="status" className="mt-4 text-[20px] text-muted">Listo: ya no recibirás el boletín. Si fue un error, puedes volver a suscribirte desde el <Link href="/blog" className="font-semibold text-primary hover:underline">blog</Link>.</p>
        ) : valido ? (
          <>
            <p className="mt-4 text-[20px] text-muted">¿Quieres dejar de recibir el boletín en tu correo?</p>
            {error && <p role="alert" className="mt-3 text-bad">{error}</p>}
            <button type="button" onClick={() => void confirmar()} disabled={estado === "enviando"}
              className={claseBoton("vino", "mt-6")}>
              {estado === "enviando" ? "Procesando…" : "Darme de baja"}
            </button>
          </>
        ) : (
          <p className="mt-4 text-[20px] text-muted">El enlace de baja no es válido o está incompleto. Ábrelo de nuevo desde el último correo del boletín.</p>
        )}
      </div>
    </main>
  );
}
