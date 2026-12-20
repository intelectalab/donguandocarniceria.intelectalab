"use client";

import { useState } from "react";
import { Delete, Loader2, Lock } from "lucide-react";

/**
 * Teclado numérico de PIN de 4 dígitos con teclas de 64 px (03-app-de-campo-pwa).
 * Sirve tanto para ingresar con PIN como para crear uno nuevo.
 */
export function PinPad({
  titulo,
  subtitulo,
  cargando = false,
  error = "",
  onCompletar,
  pie,
}: {
  titulo: string;
  subtitulo?: string;
  cargando?: boolean;
  error?: string;
  onCompletar: (pin: string) => void | Promise<void>;
  pie?: React.ReactNode;
}) {
  const [pin, setPin] = useState("");

  function pulsar(digito: string) {
    if (cargando || pin.length >= 4) return;
    const siguiente = pin + digito;
    setPin(siguiente);
    if (siguiente.length === 4) {
      Promise.resolve(onCompletar(siguiente)).finally(() => setPin(""));
    }
  }

  function borrar() {
    if (cargando || !pin.length) return;
    setPin((p) => p.slice(0, -1));
  }

  return (
    <div className="space-y-5 text-center">
      <div className="space-y-1">
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
          <Lock size={20} aria-hidden="true" />
        </span>
        <h2 className="font-display text-[20px] font-bold text-ink">{titulo}</h2>
        {subtitulo && <p className="text-[14px] text-muted">{subtitulo}</p>}
      </div>

      {/* Indicador de 4 dígitos */}
      <div className="flex items-center justify-center gap-4 py-1" aria-label={`${pin.length} de 4 dígitos ingresados`}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`size-4 rounded-full border-2 transition-colors ${
              i < pin.length ? "border-primary bg-primary" : "border-line bg-surface"
            }`}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-[13.5px] font-medium text-bad">
          {error}
        </p>
      )}

      {cargando ? (
        <div className="flex h-[280px] items-center justify-center text-muted">
          <Loader2 size={28} className="animate-spin" />
        </div>
      ) : (
        <div className="mx-auto grid max-w-[280px] grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => pulsar(n)}
              className="flex h-16 cursor-pointer items-center justify-center rounded-2xl border border-line bg-surface font-display text-[24px] font-bold text-ink shadow-xs active:scale-95 active:bg-primary-soft"
            >
              {n}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => pulsar("0")}
            className="flex h-16 cursor-pointer items-center justify-center rounded-2xl border border-line bg-surface font-display text-[24px] font-bold text-ink shadow-xs active:scale-95 active:bg-primary-soft"
          >
            0
          </button>
          <button
            type="button"
            onClick={borrar}
            aria-label="Borrar último dígito"
            className="flex h-16 cursor-pointer items-center justify-center rounded-2xl border border-line bg-surface-2 text-ink active:scale-95"
          >
            <Delete size={22} />
          </button>
        </div>
      )}

      {pie && <div className="pt-1">{pie}</div>}
    </div>
  );
}
