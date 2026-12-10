"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field, Input, Textarea, toast, type Tone } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { Dialogo } from "@/modulos/mae/Dialogo";

/** Una copia completa de los datos de la empresa (RSP-01 y RSP-02). */
export type Copia = {
  id: string; number: string; requested_at: string; requested_by: string; reason: string; status: string; status_name: string;
  approved_by: string | null; approved_at: string | null; link_expires_at: string | null; size_bytes: number | null; sha256: string | null;
  filas: number; descargas: number; ultima_descarga: string | null; mia: boolean; puede_aprobar: boolean; puede_descargar: boolean;
};

export const ESTADOS_COPIA: Record<string, [string, Tone]> = {
  PENDING_APPROVAL: ["Por aprobar", "warn"], GENERATING: ["Preparando", "info"], READY: ["Lista para descargar", "ok"],
  REJECTED: ["Rechazada", "bad"], EXPIRED: ["Vencida", "neutral"], FAILED: ["No se pudo preparar", "bad"],
};

/** Tamaño legible: 1,2 MB. */
export function tamano(bytes: number | null | undefined): string {
  if (bytes == null) return "—";
  const u = ["B", "KB", "MB", "GB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toLocaleString("es-PE", { maximumFractionDigits: i ? 1 : 0 })} ${u[i]}`;
}

/** Pide el enlace firmado (dura poco) y descarga el ZIP. */
export async function descargarCopia(x: Pick<Copia, "id">) {
  try {
    const r = await api<{ url: string }>(`/v1/rsp/copias/${x.id}/enlace`, { method: "POST" });
    window.location.href = r.url;
  } catch (e) {
    toast.error(mensajeDe(e));
  }
}

function Clave({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <Input type={ver ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="current-password" maxLength={200} className="pr-10" />
      <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? "Ocultar la contraseña" : "Ver la contraseña"} title={ver ? "Ocultar" : "Ver"}
        className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-1 text-muted hover:text-ink">
        {ver ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

/** Pedir la copia completa: motivo y confirmar la identidad (contraseña y, si lo tiene, código de la app). */
export function PedirCopia({ segundoFactor, horas, onClose, onListo }: { segundoFactor: boolean; horas: number; onClose: () => void; onListo: () => void }) {
  const [d, setD] = useState({ motivo: "", password: "", codigo: "" });
  return (
    <Dialogo titulo="Pedir la copia completa" boton="Pedir copia" onClose={onClose}
      aviso={`Trae todos los datos de la empresa, también los personales: otra persona con permiso de aprobar exportaciones debe aprobarla. Luego se prepara y tendrás ${horas} horas para descargarla.`}
      enviar={async () => {
        const x = await api<Copia>("/v1/rsp/copias", { method: "POST", body: { motivo: d.motivo, password: d.password, codigo: d.codigo || undefined } });
        toast.ok(`${x.number} enviada a aprobación`);
        onListo();
      }}>
      {(errores) => (
        <>
          <Field label="Motivo" required error={errores.motivo} hint="Para qué la necesitas (al menos 10 caracteres). Lo ve quien aprueba." className="sm:col-span-2">
            <Textarea rows={3} maxLength={300} value={d.motivo} onChange={(e) => setD({ ...d, motivo: e.target.value })} />
          </Field>
          <Field label="Tu contraseña" required error={errores.password} hint="Para confirmar que eres tú." className={segundoFactor ? "" : "sm:col-span-2"}>
            <Clave value={d.password} onChange={(v) => setD({ ...d, password: v })} />
          </Field>
          {segundoFactor && (
            <Field label="Código de tu app" required error={errores.codigo} hint="Los 6 dígitos de la app autenticadora.">
              <Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={d.codigo} onChange={(e) => setD({ ...d, codigo: e.target.value.replace(/[^\d ]/g, "") })} />
            </Field>
          )}
        </>
      )}
    </Dialogo>
  );
}

/** Pedir una restauración: la empresa no restaura por su cuenta; va un ticket a soporte. */
export function PedirRestauracion({ onClose, onListo }: { onClose: () => void; onListo: () => void }) {
  const [d, setD] = useState({ fecha: "", alcance: "", motivo: "" });
  // Tope del selector: ahora, en la hora local (se calcula una vez al abrir).
  const [ahora] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  return (
    <Dialogo titulo="Pedir una restauración" boton="Enviar a soporte" onClose={onClose}
      aviso="Restaurar devuelve los datos a como estaban en una fecha y puede borrar lo que se registró después. Soporte revisa el pedido y te confirma antes de hacer cualquier cambio."
      enviar={async () => {
        const t = await api<{ number?: string }>("/v1/rsp/restauracion", { method: "POST", body: d });
        toast.ok(t.number ? `Pedido enviado a soporte: ticket ${t.number}` : "Pedido enviado a soporte");
        onListo();
      }}>
      {(errores) => (
        <>
          <Field label="Volver a la fecha y hora" required error={errores.fecha} className="sm:col-span-2">
            <Input type="datetime-local" max={ahora} value={d.fecha} onChange={(e) => setD({ ...d, fecha: e.target.value })} />
          </Field>
          <Field label="Qué hay que recuperar" required error={errores.alcance} hint="Por ejemplo: los precios de una marca, los pedidos de un día." className="sm:col-span-2">
            <Input maxLength={500} value={d.alcance} onChange={(e) => setD({ ...d, alcance: e.target.value })} />
          </Field>
          <Field label="Qué pasó" required error={errores.motivo} hint="Al menos 10 caracteres." className="sm:col-span-2">
            <Textarea rows={3} maxLength={1000} value={d.motivo} onChange={(e) => setD({ ...d, motivo: e.target.value })} />
          </Field>
        </>
      )}
    </Dialogo>
  );
}
