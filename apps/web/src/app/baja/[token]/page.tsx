"use client";

import { use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailX } from "lucide-react";
import { Alert, Button } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";

type Datos = { marca: string | null; correo: string; dado_de_baja: boolean };

/**
 * Baja con un clic del correo de una campaña (RN-CMP-22), sin cuenta. El enlace va al pie de cada correo: muestra la
 * marca y el correo (enmascarado) y, al confirmar, deja de recibir promociones de esa marca por correo. WhatsApp no cambia.
 */
export default function DarseDeBaja({ params }: PageProps<"/baja/[token]">) {
  const { token } = use(params);
  // «/baja/prueba» es el enlace del correo de prueba (CMP-15 «Enviarme una prueba»): muestra lo que verá el cliente sin dar de baja a nadie.
  const esPrueba = token === "prueba";
  const marcaPrueba = (useSearchParams().get("marca") ?? "").slice(0, 80) || "tu marca";
  const [datos, setDatos] = useState<{ token: string; d?: Datos; error?: string } | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (esPrueba) return;
    let vigente = true;
    api<Datos>(`/v1/publico/correo/baja/${encodeURIComponent(token)}`)
      .then((d) => vigente && setDatos({ token, d }))
      .catch((e) => vigente && setDatos({ token, error: mensajeDe(e, "Este enlace no es válido.") }));
    return () => { vigente = false; };
  }, [token, esPrueba]);

  const r = esPrueba ? { token, d: { marca: marcaPrueba, correo: "tu correo", dado_de_baja: false } } : datos?.token === token ? datos : null;

  async function confirmar() {
    if (esPrueba) { setListo(true); return; }
    setEnviando(true); setError("");
    try {
      await api(`/v1/publico/correo/baja/${encodeURIComponent(token)}`, { method: "POST" });
      setListo(true);
    } catch (e) { setError(mensajeDe(e, "No se pudo registrar la baja. Inténtalo otra vez.")); } finally { setEnviando(false); }
  }

  return (
    <main className="min-h-dvh bg-bg px-4 py-6">
      <div className="mx-auto w-full max-w-[480px] space-y-4">
        <header className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-ink"><MailX size={18} aria-hidden="true" /></span>
          <div>
            <h1 className="text-[17px] font-semibold">Dejar de recibir correos</h1>
            {r?.d?.marca && <p className="text-[12.5px] text-muted">{r.d.marca}</p>}
          </div>
        </header>
        {esPrueba && (
          <Alert tone="info" title="Esto es una prueba">
            Así verá la baja tu cliente al pulsar «Darte de baja» en un correo de campaña. En esta prueba nadie queda dado de baja.
          </Alert>
        )}
        {!r ? <p className="text-[13px] text-muted">Abriendo…</p>
          : r.error ? <Alert tone="bad" title="No se puede usar este enlace">{r.error}</Alert>
          : r.d && (listo || r.d.dado_de_baja) ? (
            <section className="space-y-2 rounded-xl border border-line bg-surface p-5 text-center shadow-card">
              <CheckCircle2 size={36} className="mx-auto text-ok" aria-hidden="true" />
              <p className="text-[16px] font-semibold">Listo, ya no te enviaremos promociones por correo</p>
              <p className="text-[13.5px] text-muted">
                {r.d.correo} quedó fuera de los correos de promociones de {r.d.marca}. Si también te escribimos por WhatsApp, puedes responder BAJA en ese chat. Ya puedes cerrar esta página.
              </p>
            </section>
          ) : r.d && (
            <section className="space-y-4 rounded-xl border border-line bg-surface p-5 shadow-card">
              <p className="text-[14px]">
                ¿Quieres dejar de recibir promociones de <strong>{r.d.marca}</strong> en <strong>{r.d.correo}</strong>?
              </p>
              <p className="text-[13px] text-muted">Seguirás recibiendo los correos de tus pedidos y comprobantes. Puedes volver a aceptar promociones cuando quieras.</p>
              {error && <Alert tone="bad">{error}</Alert>}
              <Button variant="primary" className="w-full" loading={enviando} onClick={confirmar}>Sí, darme de baja</Button>
            </section>
          )}
      </div>
    </main>
  );
}
