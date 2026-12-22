"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Input, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora } from "@/lib/formato";
import type { EtiquetaCliente } from "@/modulos/cli/tipos";

/**
 * Etiquetas del cliente: las ponen los flujos de Automatizaciones (Campañas) o una persona con permiso de editar clientes.
 * Sirven de condición en otros flujos y como regla de un segmento.
 */
export function EtiquetasCliente({ clienteId, etiquetas, puedeEditar, onCambio }: {
  clienteId: string; etiquetas: EtiquetaCliente[]; puedeEditar: boolean; onCambio: () => void;
}) {
  const [nueva, setNueva] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function hacer(fn: () => Promise<unknown>, ok: string) {
    setOcupado(true);
    try { await fn(); toast.ok(ok); setNueva(""); onCambio(); } catch (e) { toast.error(mensajeDe(e)); } finally { setOcupado(false); }
  }

  if (!etiquetas.length && !puedeEditar) return null;
  return (
    <div className="mt-3 border-t border-line pt-3">
      <h3 className="mb-2 text-[13px] font-semibold">Etiquetas</h3>
      {etiquetas.length === 0 && <p className="text-[12.5px] text-muted">Sin etiquetas.</p>}
      <ul className="flex flex-wrap gap-1.5">
        {etiquetas.map((t) => (
          <li key={t.id} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 py-0.5 pr-1 pl-2.5 text-[12.5px]"
            title={`${t.source === "AUTOMATION" ? `Puesta por el flujo ${t.automation_code ?? ""}` : `Puesta por ${t.created_by_name ?? "una persona"}`} · ${fechaHora(t.created_at)}`}>
            {t.tag}
            {puedeEditar && <button type="button" aria-label={`Quitar la etiqueta ${t.tag}`} disabled={ocupado}
              className="rounded-full p-0.5 text-muted hover:bg-surface hover:text-ink"
              onClick={() => hacer(() => api(`/v1/cli/clientes/${clienteId}/etiquetas/${t.id}`, { method: "DELETE" }), "Etiqueta quitada")}><X size={12} aria-hidden="true" /></button>}
          </li>
        ))}
      </ul>
      {puedeEditar && (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (nueva.trim()) hacer(() => api(`/v1/cli/clientes/${clienteId}/etiquetas`, { method: "POST", body: { tag: nueva.trim() } }), "Etiqueta puesta"); }}>
          <Input aria-label="Nueva etiqueta" value={nueva} maxLength={40} placeholder="Compra por mayor" onChange={(e) => setNueva(e.target.value)} className="max-w-[240px]" />
          <Button type="submit" size="sm" icon={Plus} loading={ocupado} disabled={!nueva.trim()}>Agregar</Button>
        </form>
      )}
    </div>
  );
}
