"use client";

import { useState, type FormEvent } from "react";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { Alert, Badge, Button, Field, Input, Modal, toast } from "@/components/ui";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { PasoQr, soloCodigo, type Preparado } from "@/modulos/seg/SegundoFactor";

/** El segundo factor de la propia cuenta de la consola: desactivarlo con un código de la app o volver a activarlo con el QR. */
export function MiSegundoFactor({ activo, onCambio }: { activo: boolean; onCambio: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [preparado, setPreparado] = useState<Preparado | null>(null);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function abrir() {
    setCodigo("");
    setError("");
    if (activo) return setAbierto(true);
    setEnviando(true);
    try {
      setPreparado(await apiConsola<Preparado>("/mi-segundo-factor/preparar", { method: "POST" }));
      setAbierto(true);
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  }

  async function confirmar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      await apiConsola(`/mi-segundo-factor/${activo ? "desactivar" : "activar"}`, { method: "POST", body: { codigo } });
      toast.ok(activo ? "Segundo factor desactivado" : "Segundo factor activado");
      setAbierto(false);
      onCambio();
    } catch (x) {
      setError(erroresDe(x).codigo ?? mensajeDe(x));
      setCodigo("");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
      <div className="min-w-0 flex-1 basis-64">
        <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">Tu segundo factor <Badge tone={activo ? "ok" : "neutral"}>{activo ? "Activo" : "Desactivado"}</Badge></p>
        <p className="mt-0.5 text-[13px] text-muted">{activo ? "Al ingresar se pide tu contraseña y el código de tu app." : "Al ingresar solo se pide tu contraseña."}</p>
      </div>
      {activo ? <Button icon={ShieldOff} onClick={abrir}>Desactivar</Button> : <Button icon={ShieldCheck} loading={enviando && !abierto} onClick={abrir}>Activar</Button>}
      {abierto && (
        <Modal open onClose={() => setAbierto(false)} dismissable={!enviando} size={activo ? "sm" : "md"} title={activo ? "Desactivar tu segundo factor" : "Activar tu segundo factor"}
          footer={<>
            <Button onClick={() => setAbierto(false)} disabled={enviando}>Cancelar</Button>
            <Button variant={activo ? "danger" : "primary"} type="submit" form="f-mi-2fa" loading={enviando} disabled={codigo.length !== 6}>{activo ? "Desactivar" : "Activar"}</Button>
          </>}>
          <form id="f-mi-2fa" onSubmit={confirmar} noValidate className="grid gap-3">
            {activo ? <>
              <Alert tone="warn">Entrarás solo con tu correo y tu contraseña. Quien consiga tu contraseña podrá entrar a la consola con tu rol.</Alert>
              <Field label="Código de tu app" required error={error} hint="Los 6 dígitos que se ven ahora. ¿Perdiste el celular? Pide a otro administrador que lo desactive.">
                <Input inputMode="numeric" autoComplete="one-time-code" placeholder="123456" maxLength={6} autoFocus value={codigo} onChange={(e) => setCodigo(soloCodigo(e.target.value))}
                  className="font-mono tracking-[0.3em]" />
              </Field>
            </> : preparado && <PasoQr p={preparado} codigo={codigo} onCodigo={setCodigo} error={error} />}
          </form>
        </Modal>
      )}
    </section>
  );
}
