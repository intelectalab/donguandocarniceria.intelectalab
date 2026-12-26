"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Alert, Field, Input, Select, toast } from "@/components/ui";
import { api } from "@/lib/api";
import { Dialogo } from "@/modulos/mae/Dialogo";
import { CampoSecreto, type ConectorPide, type WebhookEntrada } from "@/modulos/int/tipos";

/**
 * Cargar las credenciales de un conector: se elige el conector y salen las que pide, con su nombre en español y de dónde
 * se sacan. El nombre técnico lo pone el sistema; solo se escribe a mano si el conector no tiene una lista.
 */
export function CargarCredencial({ conectores, conector, fijo, onClose, onListo }: {
  conectores: ConectorPide[]; conector: string; fijo?: boolean; onClose: () => void; onListo: () => void;
}) {
  const [id, setId] = useState(conector);
  const [secretos, setSecretos] = useState<Record<string, string>>({});
  const [vencen, setVencen] = useState<Record<string, string>>({});
  const [otra, setOtra] = useState({ name: "", secret: "", expires_at: "" });
  const c = conectores.find((x) => x.id === id);
  const pide = c?.credenciales ?? [];
  const escritas = Object.entries(secretos).filter(([, v]) => v);
  const completa = pide.length > 0 && pide.every((k) => k.vigente);

  async function enviar() {
    if (pide.length) {
      await api("/v1/int/credenciales/varias", { method: "POST", body: { connector_id: id, secretos: Object.fromEntries(escritas),
        vencen: Object.fromEntries(escritas.filter(([k]) => vencen[k]).map(([k]) => [k, vencen[k]])) } });
    } else {
      await api("/v1/int/credenciales", { method: "POST", body: { connector_id: id, ...otra, expires_at: otra.expires_at || null } });
    }
    toast.ok(escritas.length > 1 ? "Credenciales cifradas y guardadas" : "Credencial cifrada y guardada");
    onListo();
  }

  return (
    <Dialogo titulo={fijo && c ? `Credenciales de ${c.name}` : "Cargar credencial"} boton="Cifrar y guardar" onClose={onClose} enviar={enviar}
      deshabilitado={!c || (pide.length ? !escritas.length : !otra.name || !otra.secret)}
      aviso="Se cifran al guardarlas; después solo se ven sus últimos 4 caracteres.">
      {(errores) => (
        <>
          {!fijo && (
            <Field label="Conector" required error={errores.connector_id} className="sm:col-span-2">
              <Select value={id} onChange={(e) => { setId(e.target.value); setSecretos({}); setVencen({}); }} placeholder="Elige el conector"
                options={conectores.map((x) => ({ value: x.id, label: x.name }))} />
            </Field>
          )}
          {!c && <p className="text-[13.5px] text-muted sm:col-span-2">Al elegirlo verás qué claves pide y de dónde se sacan.</p>}
          {c && pide.length > 0 && (
            <p className="text-[13.5px] text-muted sm:col-span-2">
              {completa ? "Este conector ya tiene todo lo que pide." : pide.length === 1 ? "Este conector pide una sola clave." : `Este conector pide ${pide.length} claves. Pega las que tengas; puedes completar las demás después.`}{" "}
              {!fijo && <Link href={`/m/int/int-02?id=${c.id}`} className="font-medium text-primary hover:underline">Ver los pasos en su ficha</Link>}
            </p>
          )}
          {pide.map((k) => (
            <div key={`${id}-${k.name}`} className="grid gap-3 rounded-lg border border-line p-3.5 sm:col-span-2 sm:grid-cols-[1fr_170px]">
              <div className="sm:col-span-2">
                <p className="text-[14px] font-semibold text-ink">{k.titulo}</p>
                <p className="text-[13px] text-muted">{k.ayuda}</p>
              </div>
              {k.vigente ? (
                <p className="flex items-start gap-2 text-[13.5px] text-ink sm:col-span-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
                  <span>Ya está cargada (<span className="font-mono">{k.vigente}</span>). Para cambiarla usa «Rotar» en la lista de Credenciales.</span>
                </p>
              ) : (
                <>
                  <Field label="Pégala aquí" error={errores[`secretos.${k.name}`]}>
                    <CampoSecreto value={secretos[k.name] ?? ""} onChange={(v) => setSecretos((x) => ({ ...x, [k.name]: v }))} />
                  </Field>
                  <Field label="Vence (opcional)" error={errores[`vencen.${k.name}`]}>
                    <Input type="date" value={vencen[k.name] ?? ""} onChange={(e) => setVencen((x) => ({ ...x, [k.name]: e.target.value }))} />
                  </Field>
                </>
              )}
            </div>
          ))}
          {c && !pide.length && (
            <>
              <div className="sm:col-span-2"><Alert tone="info" title="Otra credencial">Este conector no pide claves aquí. Úsalo solo si soporte te indicó cargar una con un nombre exacto. Si recibe avisos del proveedor, su secreto va en Webhooks de entrada.</Alert></div>
              <Field label="Nombre" required error={errores.name} hint="El que te indicaron, en minúsculas y sin espacios.">
                <Input name="nombre-credencial" autoComplete="off" data-1p-ignore data-lpignore="true" spellCheck={false} value={otra.name} onChange={(e) => setOtra({ ...otra, name: e.target.value.toLowerCase().replace(/\s+/g, "_") })} maxLength={80} />
              </Field>
              <Field label="Secreto" required error={errores.secret} hint="Al menos 8 caracteres."><CampoSecreto value={otra.secret} onChange={(v) => setOtra({ ...otra, secret: v })} /></Field>
              <Field label="Vence (opcional)" error={errores.expires_at}><Input type="date" value={otra.expires_at} onChange={(e) => setOtra({ ...otra, expires_at: e.target.value })} /></Field>
            </>
          )}
        </>
      )}
    </Dialogo>
  );
}

/** Secreto con el que el proveedor firma sus avisos (webhook de entrada). */
export function CargarSecreto({ e, onClose, onListo }: { e: Pick<WebhookEntrada, "id" | "name" | "signature_scheme" | "con_secreto">; onClose: () => void; onListo: () => void }) {
  const [secret, setSecret] = useState("");
  return (
    <Dialogo titulo={`Secreto de firma · ${e.name}`} boton="Cifrar y guardar" onClose={onClose}
      aviso={`Es el secreto que muestra el panel del proveedor para firmar sus avisos (${e.signature_scheme}). Se guarda cifrado y no vuelve a mostrarse.${e.con_secreto ? " Reemplaza al actual." : ""}`}
      enviar={async () => { await api(`/v1/int/webhooks/${e.id}/secreto`, { method: "POST", body: { secret } }); toast.ok("Secreto cifrado y guardado"); onListo(); }}>
      {(errores) => (
        <Field label="Secreto" required error={errores.secret} hint="Al menos 8 caracteres."><CampoSecreto value={secret} onChange={setSecret} /></Field>
      )}
    </Dialogo>
  );
}

export async function copiarDireccion(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    toast.ok("Dirección copiada: pégala en el proveedor");
  } catch {
    toast.error("No se pudo copiar: selecciónala y cópiala a mano.");
  }
}
