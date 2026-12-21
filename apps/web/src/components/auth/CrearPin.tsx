"use client";

import { useState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { PinPad } from "@/components/auth/PinPad";
import { api, mensajeDe } from "@/lib/api";
import { guardarDispositivoPin, leerDispositivoPin, type DispositivoPin } from "@/lib/pinDispositivo";

/**
 * Crear o cambiar el PIN de 4 dígitos de este teléfono (03-app-de-campo-pwa).
 * Primero pide la contraseña de la cuenta (así nadie con una sesión abierta ajena se pone un PIN propio)
 * y después el PIN. Si el teléfono ya tenía un PIN, la API lo reemplaza.
 */
export function CrearPin({ onListo }: { onListo: (d: DispositivoPin) => void }) {
  const [clave, setClave] = useState("");
  const [paso, setPaso] = useState<"clave" | "pin">("clave");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function guardar(pin: string) {
    setCargando(true);
    setError("");
    try {
      const anterior = leerDispositivoPin();
      const r = await api<DispositivoPin>("/v1/auth/pin", {
        method: "POST",
        body: { pin, password: clave, device_token: anterior?.device_token ?? null },
      });
      guardarDispositivoPin(r);
      setClave("");
      onListo(r);
    } catch (e) {
      setError(mensajeDe(e));
      // Con la contraseña equivocada se vuelve a pedirla; con un PIN inválido se repite el PIN.
      if (/contraseña/i.test(mensajeDe(e))) setPaso("clave");
    } finally {
      setCargando(false);
    }
  }

  if (paso === "clave") {
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!clave) return;
          setError("");
          setPaso("pin");
        }}
      >
        <p className="text-[14px] text-muted">Para proteger tu cuenta, confirma primero tu contraseña.</p>
        <Field label="Tu contraseña" required error={error || undefined}>
          <Input type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} autoFocus />
        </Field>
        <Button type="submit" className="min-h-[48px] w-full" disabled={!clave}>
          Continuar
        </Button>
      </form>
    );
  }

  return (
    <PinPad
      titulo="Elige tu PIN de 4 dígitos"
      subtitulo="Son 4 números que tú eliges. Con ellos vuelves a entrar en este teléfono sin escribir tu contraseña."
      cargando={cargando}
      error={error}
      onCompletar={guardar}
    />
  );
}
