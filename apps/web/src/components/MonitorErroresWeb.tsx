"use client";

import { useEffect } from "react";
import { reportarErrorWeb } from "@/lib/erroresWeb";

/**
 * Escucha errores globales no controlados del navegador (incluyendo fallos de carga de chunks
 * de Next.js tras un despliegue) y los reporta en silencio a Consola → Errores.
 */
export function MonitorErroresWeb() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const err = event.error instanceof Error ? event.error : null;
      const message = err?.message || event.message || "Error de ejecución en la web";
      reportarErrorWeb({
        message,
        stack: err?.stack || (event.filename ? `${event.filename}:${event.lineno}:${event.colno}` : undefined),
        kind: err?.name || "WindowError",
      });
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message = reason instanceof Error
        ? reason.message
        : typeof reason === "string"
          ? reason
          : "";
      if (!message) return;
      reportarErrorWeb({
        message,
        stack: reason instanceof Error ? reason.stack : undefined,
        kind: reason instanceof Error ? reason.name : "UnhandledRejection",
      });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
