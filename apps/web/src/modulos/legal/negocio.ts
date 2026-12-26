// Datos del negocio (Consola → Datos del negocio): los lee el servidor de Next desde la API en cada página pública, así
// un cambio se ve al recargar, sin compilar. Lo que no está puesto llega vacío y no se muestra.
import { cache } from "react";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8010";

export type Negocio = {
  razon_social: string | null; ruc: string | null; direccion: string | null; telefono: string | null; whatsapp: string | null; horario: string | null;
  correo_soporte: string | null; correo_privacidad: string | null; facebook: string | null; instagram: string | null; tiktok: string | null; youtube: string | null;
};

const VACIO: Negocio = { razon_social: null, ruc: null, direccion: null, telefono: null, whatsapp: null, horario: null, correo_soporte: null, correo_privacidad: null,
  facebook: null, instagram: null, tiktok: null, youtube: null };

// Si la API no responde un momento, se usa lo último que se leyó.
let ultimo = VACIO;

/** Una sola lectura por página, aunque la pidan el armazón y el documento legal. */
export const datosDelNegocio = cache(async (): Promise<Negocio> => {
  try {
    const r = await fetch(`${API_URL}/api/v1/publico/negocio`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (r.ok) ultimo = (await r.json()) as Negocio;
  } catch { /* se queda lo último */ }
  return ultimo;
});
