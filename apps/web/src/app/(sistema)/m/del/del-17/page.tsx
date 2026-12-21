"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { Alert, Badge, Button, Field, Input, Modal, PageHeader, Select, Textarea, confirmAction, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { BarraApp, BarraCola } from "@/modulos/del/App";
import { Foto } from "@/modulos/del/Captura";
import { enviar } from "@/modulos/del/cola";
import { Dato, Seccion, TarjetaRuta, Vacio, VerArchivo, hoyLima, useDatos, useOpciones } from "@/modulos/del/comunes";
import { GASTO, R, lista, type Esperado, type Opciones, type RutaResumen } from "@/modulos/del/tipos";

type Gasto = {
  id: string; number: string; category: string; categoria: string; amount: number; paid_with: string; pagado: string; note: string | null; photo_file_id: string | null;
  fuel_gallons: number | null; voucher_no: string | null; status: string; created_at: string;
};

/** DEL-17 Gastos de la ruta: combustible, alimentación, peajes, motorizado externo; del efectivo cobrado o con dinero propio (RN-DEL-16). */
export default function Gastos() {
  return <Suspense><Pantalla /></Suspense>;
}

function Pantalla() {
  const ruta = useSearchParams().get("ruta");
  return ruta ? <DeRuta id={ruta} /> : <Elegir />;
}

function Elegir() {
  const router = useRouter();
  const { datos, error, cargando } = useDatos<{ data: RutaResumen[] }>(`/v1/del/app/rutas?fecha=${hoyLima()}`);
  const unica = datos?.data.length === 1 ? datos.data[0] : datos?.data.filter((r) => r.status === "IN_ROUTE").length === 1 ? datos.data.find((r) => r.status === "IN_ROUTE") : null;
  if (unica) return <DeRuta id={unica.id} />;
  return (
    <div className="mx-auto max-w-[640px] space-y-4 pb-20 md:pb-6">
      <PageHeader description="Elige la ruta para ver o registrar sus gastos." />
      {error && <Alert tone="bad">{error}</Alert>}
      {cargando ? <Vacio>Cargando…</Vacio> : !datos?.data.length ? <Vacio>No tienes rutas hoy.</Vacio> : (
        <div className="space-y-3">{datos.data.map((r) => <TarjetaRuta key={r.id} r={r} onClick={() => router.push(`${R.gastos}?ruta=${r.id}`)} />)}</div>
      )}
      <BarraApp activa="gastos" />
    </div>
  );
}

function DeRuta({ id }: { id: string }) {
  const router = useRouter();
  const { can } = useSesion();
  const op = useOpciones();
  const { datos, error, cargando, recargar } = useDatos<{ data: Gasto[]; liquidacion: Esperado | null }>(`/v1/del/app/rutas/${id}/gastos`);
  const [nuevo, setNuevo] = useState(false);
  const anula = can("del.route.plan") || can("del.cost.manage");
  const e = datos?.liquidacion;
  const activos = (datos?.data ?? []).filter((g) => g.status === "ACTIVE");
  const gastadoHoy = activos.reduce((s, g) => s + Number(g.amount || 0), 0);
  return (
    <div className="mx-auto max-w-[640px] space-y-4 pb-20 md:pb-6">
      <Button variant="ghost" icon={ArrowLeft} onClick={() => router.push(`${R.app}?ruta=${id}`)}>Volver a la ruta</Button>
      <BarraCola onSincronizado={recargar} />
      {error && <Alert tone="bad">{error}</Alert>}
      <div className="grid grid-cols-2 gap-3">
        <div className="relative rounded-xl border border-line bg-surface p-3.5 shadow-card">
          <span className="absolute top-2.5 right-2.5 rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">MÍO</span>
          <p className="min-h-[28px] pr-10 text-[11.5px] font-bold tracking-wider text-muted uppercase">Gastado hoy</p>
          <p className="mt-1.5 font-display text-[22px] leading-tight font-bold text-ink tabular-nums">{soles(gastadoHoy)}</p>
          <p className="mt-0.5 text-[12px] text-muted">{activos.length} {activos.length === 1 ? "registro" : "registros"}</p>
        </div>
        <div className="relative rounded-xl border border-line border-l-[3px] border-l-warn bg-surface p-3.5 shadow-card">
          <span className="absolute top-2.5 right-2.5 rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">MÍO</span>
          <p className="min-h-[28px] pr-10 text-[11.5px] font-bold tracking-wider text-muted uppercase">Efectivo por rendir</p>
          <p className="mt-1.5 font-display text-[22px] leading-tight font-bold text-warn tabular-nums">{soles(e?.efectivo ?? 0)}</p>
          <p className="mt-0.5 text-[12px] text-muted">Cobrado {soles(e?.cobrado_efectivo ?? 0)} − gastos</p>
        </div>
      </div>
      {e && e.por_reembolsar > 0 && (
        <div className="rounded-xl border border-line bg-surface px-3.5 py-2 text-[13px]">
          <Dato label="Por reembolsarte (pagado con tu dinero)">{soles(e.por_reembolsar)}</Dato>
        </div>
      )}
      <Button className="w-full" variant="primary" icon={Plus} onClick={() => setNuevo(true)}>Registrar gasto</Button>
      <Seccion titulo="Gastos">
        {cargando ? <Vacio>Cargando…</Vacio> : !datos?.data.length ? <Vacio>Sin gastos en esta ruta.</Vacio> : (
          <ul className="divide-y divide-line">
            {datos.data.map((g) => (
              <li key={g.id} className="flex items-start justify-between gap-3 py-2.5 text-[13.5px]">
                <span className="min-w-0">
                  <span className="block font-medium text-ink">{g.categoria} · {soles(g.amount)} {g.status !== "ACTIVE" && <Badge tone={GASTO[g.status]?.[1]}>{GASTO[g.status]?.[0]}</Badge>}</span>
                  <span className="block text-[12.5px] text-muted">{g.number} · {g.pagado} · {fechaHora(g.created_at)}</span>
                  {(g.note || g.fuel_gallons) && <span className="block text-[12.5px] text-muted">{[g.note, g.fuel_gallons ? `${g.fuel_gallons} gal, vale ${g.voucher_no}` : null].filter(Boolean).join(" · ")}</span>}
                  {g.photo_file_id && <VerArchivo id={g.photo_file_id} texto="Ver comprobante" />}
                </span>
                {anula && g.status === "ACTIVE" && (
                  <Button size="sm" variant="ghost" onClick={async () => {
                    const c = await confirmAction({ title: `Anular ${g.number}`, danger: true, confirmLabel: "Anular", reason: { label: "Motivo", min: 3 } });
                    if (!c) return;
                    try { await api(`/v1/del/gastos/${g.id}/anular`, { method: "POST", body: { reason: c.reason } }); toast.ok("Gasto anulado."); recargar(); } catch (x) { toast.error(mensajeDe(x)); }
                  }}>Anular</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Seccion>
      {nuevo && op.datos && <FormGasto ruta={id} op={op.datos} onClose={() => setNuevo(false)} onListo={() => { setNuevo(false); recargar(); }} />}
      <BarraApp activa="gastos" rutaId={id} />
    </div>
  );
}

function FormGasto({ ruta, op, onClose, onListo }: { ruta: string; op: Opciones; onClose: () => void; onListo: () => void }) {
  const [d, setD] = useState({ category: "FUEL", amount: "", paid_with: "ROUTE_CASH", note: "", fuel_gallons: "", voucher_no: "" });
  const [foto, setFoto] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const comb = d.category === "FUEL";
  const pideFoto = comb || d.category === "EXT_COURIER";
  const falta = !(Number(d.amount) > 0) || (pideFoto && !foto) || (d.category === "OTHER" && !d.note.trim()) || (comb && (!(Number(d.fuel_gallons) > 0) || !d.voucher_no.trim()));
  return (
    <Modal open onClose={onClose} title="Registrar gasto" size="sm" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={falta} onClick={async () => {
          setOcupado(true);
          try {
            const r = await enviar({ type: "EXPENSE", route_id: ruta, resumen: `Gasto ${op.gastos[d.category]} ${soles(Number(d.amount))}`, payload: {
              category: d.category, amount: Number(d.amount), paid_with: d.paid_with, note: d.note || null, fuel_gallons: comb ? Number(d.fuel_gallons) : null,
              voucher_no: comb ? d.voucher_no : null, photo_data: foto } });
            toast.ok(r ? "Gasto registrado." : "Sin señal: el gasto se enviará al volver la conexión.");
            onListo();
          } catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
        }}>Registrar</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Tipo"><Select value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} options={lista(op.gastos).filter((o) => o.value !== "EXT_COURIER")} /></Field>
        <Field label="Monto (S/)" required><Input type="number" inputMode="decimal" min={0} step="0.1" value={d.amount} onChange={(e) => setD({ ...d, amount: e.target.value })} /></Field>
        <Field label="Pagado"><Select value={d.paid_with} onChange={(e) => setD({ ...d, paid_with: e.target.value })} options={lista(op.pagado_con)} /></Field>
        {comb && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Galones" required><Input type="number" inputMode="decimal" min={0} step="0.01" value={d.fuel_gallons} onChange={(e) => setD({ ...d, fuel_gallons: e.target.value })} /></Field>
            <Field label="N.º de vale" required><Input value={d.voucher_no} onChange={(e) => setD({ ...d, voucher_no: e.target.value })} /></Field>
          </div>
        )}
        <Field label="Nota" required={d.category === "OTHER"}><Textarea rows={2} value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} /></Field>
        <Field label="Foto del comprobante" required={pideFoto}><Foto valor={foto} onChange={setFoto} /></Field>
      </div>
    </Modal>
  );
}
