"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { esErrorDeChunk, recargarPorVersionNueva, reportarErrorWeb } from "@/lib/erroresWeb";

/** Pantalla de recuperación para errores no controlados dentro de las rutas de la aplicación. */
export default function ErrorApp({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [requestId, setRequestId] = useState<string>("");
  const [recargando, setRecargando] = useState(false);
  const esChunk = esErrorDeChunk(error?.message || "");

  useEffect(() => {
    const id = reportarErrorWeb({
      message: error?.message || "Error inesperado al renderizar la pantalla",
      stack: error?.stack,
      digest: error?.digest,
      kind: esChunk ? "ChunkLoadError" : error?.name || "NextRouteError",
    });
    setRequestId(id);
    if (esChunk && recargarPorVersionNueva()) setRecargando(true);
  }, [error, esChunk]);

  return (
    <div className="grid min-h-[70vh] place-items-center bg-bg px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <AlertTriangle size={22} />
          </span>
          <div>
            <h1 className="font-display text-[19px] font-bold text-ink">
              {recargando ? "Actualizando el sistema…" : esChunk ? "Hay una actualización disponible" : "Ocurrió un error inesperado"}
            </h1>
            <p className="text-[13px] text-muted">
              {recargando
                ? "Hay una versión nueva: la página se recarga sola en un momento."
                : esChunk
                ? "Publicamos una nueva versión del sistema. Recarga la página para cargar los archivos actualizados."
                : "Ya registramos el problema automáticamente para que el equipo lo revise."}
            </p>
          </div>
        </div>

        {requestId && !recargando && (
          <div className="mb-5 rounded-lg border border-line bg-bg px-3.5 py-2.5 text-[13.5px] text-muted">
            Identificador de la solicitud:{" "}
            <span className="font-mono font-semibold text-ink select-all">{requestId}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          {esChunk ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-accent px-4 py-2 text-[13.5px] font-semibold text-white hover:opacity-95"
            >
              <RefreshCw size={15} /> Recargar página
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-accent px-4 py-2 text-[13.5px] font-semibold text-white hover:opacity-95"
              >
                <RefreshCw size={15} /> Reintentar
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[13.5px] font-medium text-ink hover:bg-bg"
              >
                Recargar
              </button>
            </>
          )}
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[13.5px] font-medium text-ink hover:bg-bg"
          >
            <Home size={15} /> Ir al inicio
          </a>
        </div>
      </div>
    </div>
  );
}
