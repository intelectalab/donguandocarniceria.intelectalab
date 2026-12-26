"use client";

import { useEffect, useState } from "react";
import { esErrorDeChunk, recargarPorVersionNueva, reportarErrorWeb } from "@/lib/erroresWeb";

/** Pantalla de recuperación de último recurso cuando falla el layout raíz. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [requestId, setRequestId] = useState("");
  const [recargando, setRecargando] = useState(false);
  const esChunk = esErrorDeChunk(error?.message || "");

  useEffect(() => {
    const id = reportarErrorWeb({
      message: error?.message || "Error crítico en el layout raíz",
      stack: error?.stack,
      digest: error?.digest,
      kind: esChunk ? "ChunkLoadError" : error?.name || "NextGlobalError",
    });
    setRequestId(id);
    if (esChunk && recargarPorVersionNueva()) setRecargando(true);
  }, [error, esChunk]);

  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, sans-serif", background: "#FAF7F5", color: "#23191B" }}>
        <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px" }}>
          <div style={{ maxWidth: 480, width: "100%", background: "#FFFFFF", border: "1px solid #E8DFDC", borderRadius: 16, padding: 28, boxShadow: "0 6px 24px rgba(0,0,0,.06)" }}>
            <div style={{ height: 4, background: "#6E1423", borderRadius: 4, marginBottom: 20 }} />
            <h1 style={{ margin: "0 0 8px", fontSize: 20 }}>
              {recargando ? "Actualizando el sistema…" : esChunk ? "Hay una actualización disponible" : "Ocurrió un error en la web"}
            </h1>
            <p style={{ margin: "0 0 16px", fontSize: 14, color: "#6B5B5E", lineHeight: 1.5 }}>
              {recargando
                ? "Hay una versión nueva: la página se recarga sola en un momento."
                : esChunk
                ? "Publicamos una nueva versión de GestionCarnica. Recarga la página para continuar."
                : "Ya registramos el problema automáticamente para revisarlo en la consola de la plataforma."}
            </p>
            {requestId && !recargando && (
              <p style={{ margin: "0 0 20px", padding: "10px 12px", background: "#FAF7F5", border: "1px solid #E8DFDC", borderRadius: 8, fontSize: 12.5, color: "#6B5B5E" }}>
                Identificador de la solicitud: <strong style={{ color: "#23191B", fontFamily: "monospace" }}>{requestId}</strong>
              </p>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => (esChunk ? window.location.reload() : reset())}
                style={{ background: "#6E1423", color: "#fff", border: 0, borderRadius: 8, padding: "9px 16px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
              >
                {esChunk ? "Recargar página" : "Reintentar"}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{ background: "#fff", color: "#23191B", border: "1px solid #D9CECB", borderRadius: 8, padding: "9px 16px", fontSize: 14, cursor: "pointer" }}
              >
                Recargar
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
