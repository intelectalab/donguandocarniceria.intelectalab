"use client";

/**
 * Estado local del dispositivo registrado con PIN de 4 dígitos (App de campo PWA).
 * Nunca se guarda el PIN en el teléfono: solo el device_token emitido por el servidor, el nombre y el correo.
 */
export type DispositivoPin = {
  device_token: string;
  device_id?: string;
  user_name: string;
  user_email: string;
};

const CLAVE = "gc-pin-dispositivo";

export function leerDispositivoPin(): DispositivoPin | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CLAVE);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<DispositivoPin>;
    if (!d.device_token || !d.user_email || !d.user_name) return null;
    return { device_token: d.device_token, device_id: d.device_id, user_name: d.user_name, user_email: d.user_email };
  } catch {
    return null;
  }
}

export function guardarDispositivoPin(d: DispositivoPin) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch {}
}

export function borrarDispositivoPin() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {}
}
