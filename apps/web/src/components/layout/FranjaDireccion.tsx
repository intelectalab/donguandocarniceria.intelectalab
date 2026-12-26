"use client";

import { useEffect, useState } from "react";
import { Globe, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

/** La dirección propia de la empresa (carronero.gestioncarnica.com) cuando se está en la general. */
export type DireccionPropia = { host: string; url: string; lista: boolean };

const LUEGO = "gc-direccion-luego";
const CADA = 60_000;

/**
 * Quien se registra entra enseguida por la dirección general, antes de que el servidor termine de preparar su subdominio.
 * Cuando ya abre, esta franja lo invita a pasarse. No lo mueve sola: perdería lo que esté escribiendo.
 */
export function FranjaDireccion({ inicial, email, onIr }: { inicial: DireccionPropia; email: string; onIr: (url: string) => Promise<void> }) {
  const [d, setD] = useState<DireccionPropia | null>(inicial);
  const [yendo, setYendo] = useState(false);
  const [luego, setLuego] = useState(() => {
    try { return sessionStorage.getItem(LUEGO) === inicial.host; } catch { return false; }
  });
  const esperando = Boolean(d && !d.lista) && !luego;

  useEffect(() => {
    if (!esperando) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      api<{ direccion: DireccionPropia | null }>("/v1/me/direccion").then((r) => setD(r.direccion)).catch(() => {});
    }, CADA);
    return () => clearInterval(t);
  }, [esperando]);

  if (!d?.lista || luego) return null;
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-primary-soft px-4 py-2 text-[14px] text-ink sm:px-6">
      <Globe size={16} aria-hidden="true" className="shrink-0 text-primary" />
      <span className="min-w-[200px] flex-1">
        La dirección de tu empresa ya está lista: <b className="break-all">{d.host}</b>. Te pedirá tu contraseña una vez.
      </span>
      <button type="button" disabled={yendo} onClick={() => { setYendo(true); void onIr(`${d.url}/login?email=${encodeURIComponent(email)}`); }}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[13.5px] font-semibold text-primary-ink hover:brightness-110 disabled:opacity-60">
        {yendo && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}Ir a mi dirección
      </button>
      <button type="button" disabled={yendo} className="cursor-pointer rounded-md px-2 py-1.5 text-[13.5px] font-medium text-muted hover:text-ink"
        onClick={() => { setLuego(true); try { sessionStorage.setItem(LUEGO, d.host); } catch { /* sin almacenamiento: vuelve a salir al recargar */ } }}>
        Más tarde
      </button>
    </div>
  );
}
