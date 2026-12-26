"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Field, Input, Modal, Select, Tabs, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { numero, soles } from "@/lib/formato";
import { posicionActual } from "@/modulos/del/App";
import { Firma, Foto } from "@/modulos/del/Captura";
import { nuevoId } from "@/modulos/del/cola";
import type { Opciones, Parada } from "@/modulos/del/tipos";

type Linea = { id: string; name: string; uom: "kg" | "u"; base: number; unit_price: number; amount: number };
type Datos = { cobrar: number; cobrado: number; lineas: Linea[]; motivos: { value: string; label: string }[] };
type Marca = { qty: string; reason: string; note: string };

/**
 * DEL-05 · Entrega con rechazo parcial: el cliente se queda con parte del pedido. Se marca qué devuelve, cuánto y por qué;
 * el cobro baja en lo devuelto (se cobra lo que se queda en el mismo paso) y la mercadería vuelve al local (DEL-24).
 * Necesita señal: el cálculo del cobro lo hace el servidor.
 */
export function RechazoParcial({ p, op, onClose, onListo }: { p: Parada; op: Opciones; onClose: () => void; onListo: () => void }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [marcas, setMarcas] = useState<Record<string, Marca>>({});
  const [comentario, setComentario] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [prueba, setPrueba] = useState<"codigo" | "firma">("codigo");
  const [codigo, setCodigo] = useState("");
  const [firma, setFirma] = useState<string | null>(null);
  const [medio, setMedio] = useState(p.medio && op.medios[p.medio] ? p.medio : "CASH");
  const [ref, setRef] = useState("");
  const [tarjeta, setTarjeta] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    api<Datos>(`/v1/del/app/paradas/${p.id}/lineas`).then((r) => vigente && setDatos(r)).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [p.id]);

  const marcar = (id: string, k: keyof Marca, v: string) => setMarcas((m) => ({ ...m, [id]: { ...(m[id] ?? { qty: "", reason: "", note: "" }), [k]: v } }));
  const devuelto = useMemo(() => (datos?.lineas ?? []).reduce((t, l) => t + Math.min(l.base, Number(marcas[l.id]?.qty || 0)) * l.unit_price, 0), [datos, marcas]);
  const queda = datos ? Math.max(0, Math.round((Math.max(datos.cobrado, datos.cobrar - devuelto) - datos.cobrado) * 100) / 100) : 0;
  const pideRef = medio === "YAPE" || medio === "PLIN";
  const rechazos = Object.entries(marcas).filter(([, m]) => Number(m.qty) > 0);
  // Como en la entrega normal, el código y la firma son opcionales (el servidor tampoco los exige); lo obligatorio es qué se rechaza, el motivo y la foto.
  const falta = [
    !rechazos.length && "escribir en «Cuánto devuelve» la cantidad de al menos un producto (arriba, en la lista del pedido)",
    rechazos.some(([, m]) => !m.reason) && "el motivo de cada producto rechazado",
    !foto && "la foto del pedido entregado",
    prueba === "codigo" && codigo !== "" && !/^\d{4}$/.test(codigo) && (op?.parametros.exige_prueba ? "el código completo (4 dígitos)" : "el código completo (4 dígitos) o borrarlo"),
    // GC-10 #64: si la empresa lo exige, el código o la firma del cliente.
    !!op?.parametros.exige_prueba && (prueba === "codigo" ? codigo === "" : !firma) && "el código de entrega del cliente o su firma",
    queda > 0 && pideRef && !ref.trim() && "el n.º de operación",
    queda > 0 && medio === "CARD" && tarjeta !== "" && !/^\d{4}$/.test(tarjeta) && "los 4 últimos dígitos de la tarjeta completos (o borrarlos)",
  ].filter(Boolean) as string[];
  const listo = !falta.length;

  async function confirmar() {
    setOcupado(true); setError("");
    try {
      const pos = await posicionActual();
      const r = await api<{ amount: number }>(`/v1/del/app/paradas/${p.id}/entregar-con-rechazo`, { method: "POST", body: {
        client_event_id: nuevoId(), ...(pos ?? {}), photo_data: foto, code: prueba === "codigo" ? codigo : null, signature_data: prueba === "firma" ? firma : null,
        comment: comentario.trim() || null,
        ...(prueba === "codigo" && !codigo ? { code: null } : {}),
        rejects: rechazos.map(([line_id, m]) => ({ line_id, qty: Number(m.qty), reason: m.reason, note: m.note.trim() || null })),
        ...(queda > 0 ? { method: medio, reference: ref.trim() || null, card_last4: medio === "CARD" && tarjeta ? tarjeta : null } : {}),
      } });
      toast.ok(`Entregado con rechazo de ${soles(r.amount)}. La devolución vuelve al local.`);
      onListo();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!ocupado} size="lg" title={`Rechazo parcial · ${p.pedido}`}
      description="El cliente se queda con parte del pedido: marca qué devuelve, cuánto y por qué. El cobro baja en lo devuelto y la mercadería vuelve al local."
      footer={<><Button variant="ghost" onClick={onClose} disabled={ocupado}>Cancelar</Button><Button variant="primary" loading={ocupado} disabled={!listo} onClick={() => void confirmar()}>Entregar con rechazo</Button></>}>
      <div className="space-y-4">
        {error && <Alert tone="bad">{error}</Alert>}
        {!datos && !error && <p className="text-[13px] text-muted">Cargando el pedido…</p>}
        {datos && datos.lineas.length === 0 && <Alert tone="warn">Este pedido no tiene productos que se puedan devolver: avisa al coordinador o usa «No entregado».</Alert>}
        {datos && datos.lineas.length > 0 && <p className="text-[13px] text-muted">En cada producto que el cliente no se queda, escribe cuánto devuelve y elige el motivo. Deja en blanco lo que sí se queda.</p>}
        {datos && datos.lineas.length > 0 && (
          <div className="divide-y divide-line rounded-xl border border-line">
            {datos.lineas.map((l) => {
              const m = marcas[l.id];
              return (
                <div key={l.id} className="grid gap-2 p-3">
                  <div>
                    <p className="font-semibold text-ink">{l.name}</p>
                    <p className="text-[13.5px] text-muted">Entregado: {numero(l.base, l.uom === "kg" ? 3 : 0)} {l.uom} · {soles(l.unit_price)} por {l.uom}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <span className="text-[13.5px] font-semibold text-muted">Cuánto devuelve ({l.uom})</span>
                    <span className="text-[13.5px] font-semibold text-muted">Motivo</span>
                    <Input type="number" inputMode="decimal" min={0} max={l.base} step={l.uom === "kg" ? "0.001" : "1"} placeholder={`Rechazado (${l.uom})`}
                      aria-label={`Cantidad rechazada de ${l.name}`} value={m?.qty ?? ""} onChange={(e) => marcar(l.id, "qty", e.target.value)} />
                    <Select aria-label={`Motivo del rechazo de ${l.name}`} value={m?.reason ?? ""} onChange={(e) => marcar(l.id, "reason", e.target.value)} placeholder="Motivo" options={datos.motivos} />
                  </div>
                  {Number(m?.qty) > 0 && <Input placeholder="Detalle (opcional)" maxLength={160} value={m?.note ?? ""} onChange={(e) => marcar(l.id, "note", e.target.value)} />}
                </div>
              );
            })}
          </div>
        )}
        {devuelto > 0 && (
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-[13.5px] text-ink">Devuelve <b>{soles(devuelto)}</b>{queda > 0 ? <> · cobra <b>{soles(queda)}</b></> : " · no hay nada que cobrar"}</p>
        )}
        {queda > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Medio de cobro"><Select value={medio} onChange={(e) => setMedio(e.target.value)} options={Object.entries(op.medios).map(([value, label]) => ({ value, label }))} /></Field>
            {medio === "CARD" && <Field label="N.º de operación del voucher (opcional)"><Input inputMode="numeric" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>}
            {pideRef && <Field label="N.º de operación" required><Input inputMode="numeric" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>}
            {medio === "CARD" && <Field label="4 últimos dígitos (opcional)"><Input inputMode="numeric" maxLength={4} value={tarjeta} onChange={(e) => setTarjeta(e.target.value.replace(/\D/g, ""))} /></Field>}
          </div>
        )}
        <Field label="Comentario (opcional)"><Input value={comentario} maxLength={500} onChange={(e) => setComentario(e.target.value)} placeholder="Lo que dijo el cliente o lo que viste" /></Field>
        <Field label="Foto del pedido entregado" required><Foto valor={foto} onChange={setFoto} /></Field>
        <p className="text-[13px] font-semibold text-muted">Código o firma del cliente (opcional)</p>
        <Tabs value={prueba} onChange={setPrueba} tabs={[{ key: "codigo", label: "Código" }, { key: "firma", label: "Firma" }]} />
        {prueba === "codigo" ? (
          <Field label={op?.parametros.exige_prueba ? "Código de entrega del cliente" : "Código de entrega del cliente (opcional)"} hint="4 dígitos del mensaje «va en camino».">
            <Input inputMode="numeric" maxLength={4} autoComplete="off" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} className="text-center font-mono text-[20px] tracking-[0.4em]" />
          </Field>
        ) : <Firma onChange={setFirma} />}
        {falta.length > 0 && <Alert tone="info">Para entregar con rechazo falta: {falta.join(", ")}.</Alert>}
      </div>
    </Modal>
  );
}
