"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Minus, Plus, RotateCcw } from "lucide-react";
import { Alert, Badge, Button, DataTable, Field, FiltroSelect, Input, Modal, confirmAction, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, soles } from "@/lib/formato";

type Plan = {
  id: string; plan_code: string; name: string; version: number; description: string | null; price_pen: number; precio_actual: number;
  users_max: number | null; brands_max: number | null; sites_max: number | null;
  limites: { clave: string; nombre: string; valor: number | null; tipo: "HARD" | "SOFT" }[];
  highlights: string[]; is_featured: boolean; tipo: "ACTUAL" | "SUBE" | "BAJA"; modulos: string[];
  prorrateo: { monto: number; dias: number; dias_periodo: number } | null; excede: { nombre: string; usado: number; limite: number }[];
};
type Comparador = { actual: string | null; pendiente: string | null; pendiente_desde: string | null; en_prueba: boolean; planes: Plan[] };
type Complemento = {
  code: string; name: string; description: string | null; kind: "MODULE" | "LIMIT"; unit_qty: number; price_pen: number | null; publicado: boolean;
  contratado: { quantity: number; unit_price: number; desde: string } | null; incluido_en_plan: boolean; faltan: string[];
  que_hace: string; efecto_actual: string | null;
};

/** SUS-02 Cambiar de plan: comparador con prorrateo al subir y lo que excedería al bajar (RN-SUS-18). */
export function CambiarPlan({ puede, onCambio }: { puede: boolean; onCambio: () => void }) {
  const [c, setC] = useState<Comparador | null>(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const cargar = useCallback(() => {
    api<Comparador>("/v1/suscripcion/planes").then((x) => { setC(x); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, []);
  useEffect(() => cargar(), [cargar]);

  async function elegir(p: Plan) {
    const sube = p.tipo === "SUBE";
    const mensaje = c?.en_prueba ? "Estás en prueba: el cambio es inmediato y sin cobro." : sube
      ? `El cambio es inmediato. Se cobra la diferencia de los días que quedan del mes: ${soles(p.prorrateo?.monto ?? 0)} + IGV, en un comprobante aparte.`
      : "El cambio se aplica al empezar el próximo mes. Hasta entonces sigues con tu plan actual.";
    if (!(await confirmAction({ title: `¿Cambiar al plan ${p.name}?`, message: mensaje, confirmLabel: "Cambiar de plan" }))) return;
    setEnviando(true);
    try {
      setC(await api<Comparador>("/v1/suscripcion/plan", { method: "POST", body: { plan_version_id: p.id } }));
      toast.ok(sube || c?.en_prueba ? `Ya estás en el plan ${p.name}` : `Pasas al plan ${p.name} el próximo mes`);
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  }

  async function deshacer() {
    try {
      setC(await api<Comparador>("/v1/suscripcion/plan/deshacer", { method: "POST" }));
      toast.ok("Te quedas en tu plan");
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  if (error) return <Alert tone="bad">{error}</Alert>;
  if (!c) return <p className="text-muted">Cargando…</p>;
  const pendiente = c.planes.find((p) => p.id === c.pendiente);
  return (
    <div className="grid gap-4">
      {pendiente && (
        <Alert tone="info" title={`Pasas al plan ${pendiente.name} el ${fecha(c.pendiente_desde)}`}>
          {puede && <Button size="sm" icon={RotateCcw} className="mt-2" onClick={deshacer}>Quedarme en mi plan</Button>}
        </Alert>
      )}
      <p className="text-[12.5px] text-muted">Precios propuestos, sin IGV: pueden cambiar antes de su versión final. Subir es inmediato y se cobra la diferencia de los días que quedan; bajar se aplica el próximo mes.</p>
      <div className="grid gap-3 md:grid-cols-3">
        {c.planes.map((p) => (
          <div key={p.id} className={`grid content-start gap-3 rounded-xl border bg-surface p-4 shadow-card ${p.tipo === "ACTUAL" ? "border-primary" : "border-line"}`}>
            <div className="flex items-start justify-between gap-2">
              <div><p className="text-[17px] font-semibold text-ink">{p.name} <span className="text-[12.5px] font-normal text-muted">v{p.version}</span></p><p className="text-[13px] text-muted">{p.description}</p></div>
              {p.tipo === "ACTUAL" ? <Badge tone="primary">Tu plan</Badge> : p.is_featured ? <Badge tone="info">Recomendado</Badge> : null}
            </div>
            <p className="text-[22px] font-semibold text-ink">{soles(p.price_pen)}<span className="text-[13px] font-normal text-muted"> al mes + IGV</span></p>
            <ul className="grid gap-1 text-[13px] text-ink">
              {p.limites.map((l) => (
                <li key={l.clave} className="flex justify-between gap-2">
                  <span className="text-muted">{l.nombre}</span>
                  <span className="tabular-nums">{l.valor === null ? "Sin límite" : l.valor === 0 ? "No incluido" : l.valor.toLocaleString("es-PE")}{l.tipo === "SOFT" && l.valor ? <span className="text-muted"> (avisa)</span> : null}</span>
                </li>
              ))}
              {p.highlights.slice(0, 4).map((h) => <li key={h} className="flex gap-1.5"><Check size={14} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />{h}</li>)}
            </ul>
            <details className="text-[12.5px] text-muted"><summary className="cursor-pointer">{p.modulos.length} módulos</summary><p className="mt-1">{p.modulos.join(", ")}</p></details>
            {p.tipo === "SUBE" && p.prorrateo && (
              <p className="text-[12.5px] text-muted">Hoy pagarías {soles(p.prorrateo.monto)} + IGV: ({soles(p.price_pen)} − {soles(p.precio_actual)}) × {p.prorrateo.dias} de {p.prorrateo.dias_periodo} días que quedan del mes.</p>
            )}
            {p.excede.length > 0 && <p className="text-[12.5px] text-bad">No entras con tu uso actual: {p.excede.map((e) => `${e.nombre.charAt(0).toLowerCase()}${e.nombre.slice(1)} ${e.usado} de ${e.limite}`).join("; ")}.</p>}
            {puede && p.tipo !== "ACTUAL" && p.id !== c.pendiente && (
              <Button variant={p.tipo === "SUBE" ? "primary" : "secondary"} icon={p.tipo === "SUBE" ? ArrowUp : ArrowDown} disabled={enviando || p.excede.length > 0}
                className="justify-self-start" onClick={() => elegir(p)}>{p.tipo === "SUBE" ? "Subir a este plan" : "Bajar a este plan"}</Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** SUS-03 Complementos: qué hace cada uno, su precio, lo contratado y su efecto actual; contratar con cantidad o quitar. */
export function Complementos({ puede, onCambio }: { puede: boolean; onCambio: () => void }) {
  const [lista, setLista] = useState<Complemento[] | null>(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState<string | null>(null);
  const [contratar, setContratar] = useState<Complemento | null>(null);
  const [cantidad, setCantidad] = useState("1");
  const [buscar, setBuscar] = useState("");
  const [tipo, setTipo] = useState("");
  const cargar = useCallback(() => {
    api<{ data: Complemento[] }>("/v1/suscripcion/complementos").then((x) => { setLista(x.data); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, []);
  useEffect(() => cargar(), [cargar]);
  const filas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (lista ?? []).filter((c) => (!tipo || (tipo === "CONTRATADO" ? !!c.contratado : c.kind === tipo))
      && (q.length < 2 || [c.name, c.que_hace, c.description ?? ""].some((x) => x.toLowerCase().includes(q))));
  }, [lista, buscar, tipo]);

  async function enviar(c: Complemento, quitar: boolean, n = 1) {
    if (quitar && !(await confirmAction({ title: `¿Quitar ${c.name}${c.kind === "LIMIT" && (c.contratado?.quantity ?? 0) > 1 ? " (uno)" : ""}?`, confirmLabel: "Quitar", danger: true }))) return;
    setEnviando(c.code);
    try {
      const r = await api<{ data: Complemento[] }>(`/v1/suscripcion/complementos/${c.code}`, { method: quitar ? "DELETE" : "POST", body: { quantity: n } });
      setLista(r.data);
      setContratar(null);
      toast.ok(quitar ? "Complemento quitado" : "Complemento contratado: se cobra desde el próximo comprobante");
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setEnviando(null);
    }
  }

  const columnas: Column<Complemento>[] = [
    { key: "name", header: "Complemento", cardTitle: true, render: (c) => <div><p className="font-semibold text-ink">{c.name}</p>{c.description && <p className="text-[12px] text-muted">{c.description}</p>}</div> },
    { key: "que_hace", header: "Qué hace", render: (c) => <span className="text-[12.5px]">{c.que_hace}</span> },
    { key: "price_pen", header: "Precio c/u", align: "right", render: (c) => <span className="tabular-nums">{c.price_pen !== null ? `${soles(c.contratado?.unit_price ?? c.price_pen)} al mes` : "Por definir"}</span> },
    { key: "contratado", header: "Contratado", render: (c) => c.contratado ? <Badge tone="ok" dot>{c.kind === "LIMIT" ? `× ${c.contratado.quantity}` : "Sí"}</Badge> : c.incluido_en_plan ? <Badge>En tu plan</Badge> : <span className="text-muted">—</span> },
    { key: "efecto_actual", header: "Efecto actual", render: (c) => (
      <div className="grid gap-0.5"><span className="text-[12.5px]">{c.efecto_actual ?? "—"}</span>
        {c.faltan.length > 0 && !c.contratado && <span className="text-[11.5px] text-warn">Necesita {c.faltan.join(", ")}</span>}</div>
    ) },
    ...(puede ? [{ key: "acciones", header: "", align: "right" as const, render: (c: Complemento) => (
      <span className="flex justify-end gap-1.5">
        {c.publicado && !c.incluido_en_plan && (c.kind === "LIMIT" || !c.contratado) && c.faltan.length === 0 && (
          <Button size="sm" variant="primary" icon={Plus} loading={enviando === c.code} onClick={() => c.kind === "LIMIT" ? (setCantidad("1"), setContratar(c)) : enviar(c, false)}>{c.contratado ? "Más" : "Contratar"}</Button>
        )}
        {c.contratado && <Button size="sm" variant="ghost" icon={Minus} disabled={enviando === c.code} onClick={() => enviar(c, true)}>Quitar{c.kind === "LIMIT" && c.contratado.quantity > 1 ? " uno" : ""}</Button>}
      </span>
    ) }] : []),
  ];

  if (error) return <Alert tone="bad">{error}</Alert>;
  const n = Math.max(1, Math.min(50, Number(cantidad) || 1));
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-muted">Los complementos se cobran desde el siguiente comprobante, por mes y sin IGV. Quitar uno no puede dejar tu uso por encima del límite.</p>
      <DataTable columns={columnas} rows={filas} rowKey={(c) => c.code} loading={!lista}
        empty={lista?.length ? "Ningún complemento con estos filtros." : "Todavía no hay complementos disponibles."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar complemento…" }}
        toolbar={<FiltroSelect etiqueta="Tipo" ancho={200} value={tipo} onChange={setTipo}
          options={[{ value: "MODULE", label: "Encienden un módulo" }, { value: "LIMIT", label: "Suben un límite" }, { value: "CONTRATADO", label: "Contratados" }]} />} />
      {contratar && (
        <Modal open onClose={() => setContratar(null)} title={`Contratar ${contratar.name}`}
          footer={<><Button onClick={() => setContratar(null)}>Cancelar</Button><Button variant="primary" loading={enviando === contratar.code} onClick={() => enviar(contratar, false, n)}>Contratar {n}</Button></>}>
          <div className="grid gap-3">
            <p className="text-[13.5px]">{contratar.que_hace}. {contratar.efecto_actual ? `Hoy: ${contratar.efecto_actual}.` : ""}</p>
            <Field label="Cantidad" hint={contratar.price_pen !== null ? `${soles(contratar.price_pen * n)} al mes + IGV, desde el siguiente comprobante.` : undefined}>
              <Input type="number" min={1} max={50} step={1} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            </Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
