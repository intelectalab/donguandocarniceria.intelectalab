"use client";

/**
 * Envío ligero y seguro de errores del navegador hacia POST /api/v1/errores-web.
 * - Genera un identificador UUID por incidente para mostrarlo al usuario y ubicarlo en Consola → Errores.
 * - Deduplica el mismo error durante 30 segundos en la pestaña para evitar ráfagas.
 * - Nunca lanza excepciones ni interrumpe la experiencia del usuario.
 */

export type ReporteErrorWeb = {
  message: string;
  stack?: string;
  componentStack?: string;
  digest?: string;
  kind?: string;
  route?: string;
};

const RECIENTES = new Map<string, number>();
const VENTANA_DEDUP_MS = 30_000;

const PATRONES_IGNORADOS = [
  "ResizeObserver loop",
  "Non-Error promise rejection",
  "Script error.",
  "chrome-extension://",
  "moz-extension://",
  "safari-extension://",
];

function generarUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function esErrorDeChunk(mensaje: string): boolean {
  const m = mensaje.toLowerCase();
  return (
    m.includes("failed to load chunk")
    || m.includes("chunkloaderror")
    || m.includes("loading chunk")
    || m.includes("importing a module script failed")
    || m.includes("failed to fetch dynamically imported module")
  );
}

const CLAVE_RECARGA = "gc-recarga-version";
const ESPERA_RECARGA_MS = 60_000;

/**
 * Hay versión nueva y esta pestaña pide un archivo que ya no existe: recarga la página una sola vez.
 * Devuelve false (y queda el botón «Recargar página») si acaba de recargar, si no hay señal
 * o si el navegador no deja recordar la recarga: así nunca entra en un bucle.
 */
export function recargarPorVersionNueva(): boolean {
  if (typeof window === "undefined" || !navigator.onLine) return false;
  try {
    const previa = Number(window.sessionStorage.getItem(CLAVE_RECARGA) || 0);
    if (Date.now() - previa < ESPERA_RECARGA_MS) return false;
    window.sessionStorage.setItem(CLAVE_RECARGA, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

function debeIgnorar(mensaje: string, stack?: string): boolean {
  const texto = `${mensaje} ${stack ?? ""}`;
  return PATRONES_IGNORADOS.some((p) => texto.includes(p));
}

export function reportarErrorWeb(entrada: ReporteErrorWeb): string {
  const requestId = generarUuid();
  if (typeof window === "undefined") return requestId;

  const message = (entrada.message || "Error inesperado en la aplicación").trim().slice(0, 500);
  if (!message || debeIgnorar(message, entrada.stack)) return requestId;

  const route = (entrada.route || window.location.pathname || "/").slice(0, 300);
  const clave = `${route}|${message}`;
  const ahora = Date.now();
  const previo = RECIENTES.get(clave);
  if (previo && ahora - previo < VENTANA_DEDUP_MS) {
    return requestId;
  }
  RECIENTES.set(clave, ahora);
  if (RECIENTES.size > 40) {
    for (const [k, ts] of RECIENTES) {
      if (ahora - ts >= VENTANA_DEDUP_MS) RECIENTES.delete(k);
    }
  }

  const cuerpo = JSON.stringify({
    request_id: requestId,
    message,
    route,
    stack: entrada.stack?.slice(0, 8000),
    component_stack: entrada.componentStack?.slice(0, 4000),
    digest: entrada.digest?.slice(0, 120),
    kind: (entrada.kind || (esErrorDeChunk(message) ? "ChunkLoadError" : "WebError")).slice(0, 40),
  });

  try {
    void fetch("/api/v1/errores-web", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: cuerpo,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Nunca romper el flujo si falla el envío del reporte.
  }

  return requestId;
}
