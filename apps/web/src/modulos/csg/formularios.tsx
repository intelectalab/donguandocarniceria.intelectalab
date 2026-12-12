"use client";

import { useState } from "react";
import { Button, Field, Input, Modal, Select, Textarea, toast } from "@/components/ui";
import { api } from "@/lib/api";
import { useSesion } from "@/lib/sesion";
import { Dialogo } from "@/modulos/cat/Dialogo";
import { DiasSemana, n, num, opciones, olvidarOpcionesDe } from "@/modulos/canales/comunes";
import { COMPENSACION, TIPO_EQUIPO, type Contrato, type Opciones, type Punto } from "./tipos";

/** Dialogo que, sin permiso para guardar, muestra los datos con solo «Cerrar». */
function Ventana({ soloLectura, ...p }: Parameters<typeof Dialogo>[0] & { soloLectura: boolean }) {
  if (!soloLectura) return <Dialogo {...p} />;
  return (
    <Modal open onClose={p.onClose} title={p.titulo} footer={<Button onClick={p.onClose}>Cerrar</Button>}>
      <fieldset disabled className="grid gap-4 sm:grid-cols-2">
        <p className="text-[13px] text-muted sm:col-span-2">Tu rol puede ver estos datos, pero no editarlos.</p>
        {p.children({})}
      </fieldset>
    </Modal>
  );
}

const dias = (v: Punto["visit_weekdays"] | undefined): number[] => (Array.isArray(v) ? v : v ? (JSON.parse(v) as number[]) : []).map(Number);

/** Alta o edición de un punto de consignación (CSG-01 y CSG-02). */
export function FormPunto({ op, punto, onClose, onGuardado }: { op: Opciones; punto?: Punto | null; onClose: () => void; onGuardado: (id: string) => void }) {
  const [f, setF] = useState({
    customer_id: punto?.customer_id ?? "", supply_establishment_id: punto?.supply_establishment_id ?? op.establishments[0]?.id ?? "",
    zone_id: punto?.zone_id ?? "", visitor_user_id: punto?.visitor_user_id ?? "", visit_frequency_days: String(punto?.visit_frequency_days ?? 7),
    visit_weekdays: dias(punto?.visit_weekdays), visit_cost: punto?.visit_cost != null ? String(punto.visit_cost) : "",
    lat: punto?.lat != null ? String(punto.lat) : "", lng: punto?.lng != null ? String(punto.lng) : "",
  });
  const cambia = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const zonas = op.zones.filter((z) => !f.supply_establishment_id || z.establishment_id === f.supply_establishment_id);
  // Editar un punto exige CSG,E y csg.point.manage (crearlo solo pide CSG,C).
  const { permite } = useSesion();
  const soloLectura = Boolean(punto) && !permite("PUT", `/v1/csg/puntos/${punto?.id}`);
  return (
    <Ventana soloLectura={soloLectura} titulo={punto ? `Editar ${punto.point_name}` : "Nuevo punto de consignación"} boton={punto ? "Guardar cambios" : "Crear punto"} onClose={onClose}
      aviso={punto ? undefined : "El punto se crea como prospecto con su almacén de consignación. Se activa cuando tenga un contrato vigente."}
      enviar={async () => {
        const body = { ...f, visit_frequency_days: Number(f.visit_frequency_days), visit_cost: num(f.visit_cost), lat: num(f.lat), lng: num(f.lng), zone_id: f.zone_id || null, visitor_user_id: f.visitor_user_id || null };
        const r = await api<{ id: string }>(punto ? `/v1/csg/puntos/${punto.id}` : "/v1/csg/puntos", { method: punto ? "PUT" : "POST", body });
        olvidarOpcionesDe("/v1/csg/opciones");
        toast.ok(punto ? "Punto actualizado" : "Punto creado");
        onGuardado(r.id ?? punto?.id ?? "");
      }}>
      {(e) => <>
        {!punto && <Field label="Cliente (bodega, market o minimarket)" required error={e.customer_id} className="sm:col-span-2">
          <Select value={f.customer_id} onChange={cambia("customer_id")} placeholder="Elige el cliente"
            options={op.candidates.map((c) => ({ value: c.id, label: `${c.trade_name ?? c.full_name} · ${c.doc_type} ${c.doc_number}` }))} />
        </Field>}
        <Field label="Local que lo abastece" required error={e.supply_establishment_id}>
          <Select value={f.supply_establishment_id} onChange={(x) => setF({ ...f, supply_establishment_id: x.target.value, zone_id: "" })} options={op.establishments.map((s) => ({ value: s.id, label: s.name }))} />
        </Field>
        <Field label="Zona" error={e.zone_id}><Select value={f.zone_id} onChange={cambia("zone_id")} placeholder="Sin zona" options={zonas.map((z) => ({ value: z.id, label: z.name }))} /></Field>
        <Field label="Visitador" error={e.visitor_user_id}><Select value={f.visitor_user_id} onChange={cambia("visitor_user_id")} placeholder="Sin asignar" options={op.visitors.map((v) => ({ value: v.id, label: v.name }))} /></Field>
        <Field label="Visita cada (días)" required error={e.visit_frequency_days} hint={`Máximo ${op.params.max_visit_interval} días entre visitas.`}>
          <Input inputMode="numeric" value={f.visit_frequency_days} onChange={cambia("visit_frequency_days")} />
        </Field>
        <Field label="Días de visita" error={e.visit_weekdays} className="sm:col-span-2"><DiasSemana value={f.visit_weekdays} onChange={(v) => setF({ ...f, visit_weekdays: v })} /></Field>
        <Field label="Costo por visita" error={e.visit_cost} hint={`Vacío usa el de la empresa (S/ ${n(op.params.default_visit_cost).toFixed(2)}).`}>
          <Input inputMode="decimal" prefix="S/" value={f.visit_cost} onChange={cambia("visit_cost")} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Latitud" error={e.lat}><Input inputMode="decimal" value={f.lat} onChange={cambia("lat")} placeholder="-12.1109" /></Field>
          <Field label="Longitud" error={e.lng}><Input inputMode="decimal" value={f.lng} onChange={cambia("lng")} placeholder="-76.9924" /></Field>
        </div>
      </>}
    </Ventana>
  );
}

/** Contrato nuevo o nueva versión (CSG-03). */
export function FormContrato({ op, pointId, base, onClose, onGuardado }: { op: Opciones; pointId: string; base?: Contrato | null; onClose: () => void; onGuardado: () => void }) {
  const [f, setF] = useState({
    valid_from: base?.valid_to ?? op.today, valid_to: "", compensation_type: base?.compensation_type ?? "COMMISSION",
    commission_pct: base?.commission_pct != null ? String(base.commission_pct) : "20", settlement_frequency_days: String(base?.settlement_frequency_days ?? 7),
    withdraw_days_before_expiry: String(base?.withdraw_days_before_expiry ?? op.params.withdraw_days), signed_file_url: "",
  });
  const cambia = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <Dialogo titulo={base ? `Nueva versión de ${base.number}` : "Nuevo contrato"} boton="Guardar borrador" onClose={onClose}
      aviso="El contrato queda en borrador hasta que lo apruebe gerencia. Las vigencias de un mismo punto no se pueden cruzar."
      enviar={async () => {
        await api("/v1/csg/contratos", { method: "POST", body: { ...f, point_id: pointId, valid_to: f.valid_to || null, commission_pct: f.compensation_type === "COMMISSION" ? num(f.commission_pct) : null,
          settlement_frequency_days: Number(f.settlement_frequency_days), withdraw_days_before_expiry: Number(f.withdraw_days_before_expiry), signed_file_url: f.signed_file_url || null,
          previous_id: base?.id ?? null } });
        toast.ok("Contrato guardado en borrador");
        onGuardado();
      }}>
      {(e) => <>
        <Field label="Vigente desde" required error={e.valid_from}><Input type="date" value={f.valid_from} onChange={cambia("valid_from")} /></Field>
        <Field label="Vigente hasta" error={e.valid_to} hint="Vacío: indefinido."><Input type="date" value={f.valid_to} onChange={cambia("valid_to")} /></Field>
        <Field label="Cómo gana el punto" required error={e.compensation_type}><Select value={f.compensation_type} onChange={cambia("compensation_type")} options={opciones(COMPENSACION)} /></Field>
        {f.compensation_type === "COMMISSION"
          ? <Field label="Comisión" required error={e.commission_pct} hint={`Hasta ${n(op.params.max_commission)} %.`}><Input inputMode="decimal" suffix="%" value={f.commission_pct} onChange={cambia("commission_pct")} /></Field>
          : <p className="self-end pb-2 text-[12.5px] text-muted">El punto gana la diferencia entre su precio de venta y el precio al punto de cada producto.</p>}
        <Field label="Liquidar cada (días)" required error={e.settlement_frequency_days}><Input inputMode="numeric" value={f.settlement_frequency_days} onChange={cambia("settlement_frequency_days")} /></Field>
        <Field label="Retirar antes de vencer (días)" required error={e.withdraw_days_before_expiry}><Input inputMode="numeric" value={f.withdraw_days_before_expiry} onChange={cambia("withdraw_days_before_expiry")} /></Field>
        <Field label="Contrato firmado (archivo)" error={e.signed_file_url} className="sm:col-span-2" hint="Ruta del PDF escaneado. Es obligatorio para aprobarlo.">
          <Input value={f.signed_file_url} onChange={cambia("signed_file_url")} placeholder="contratos/CC-2026-010.pdf" />
        </Field>
      </>}
    </Dialogo>
  );
}

/** Producto permitido en un contrato con su precio al punto y mínimos y máximos (CSG-04). */
export function FormProducto({ op, contratoId, fila, onClose, onGuardado }: {
  op: Opciones; contratoId: string; fila?: { id: string; variant_id: string; consignor_price: string; suggested_retail_price: string | null; min_qty: string; max_qty: string; active: boolean } | null;
  onClose: () => void; onGuardado: () => void;
}) {
  const [f, setF] = useState({ variant_id: fila?.variant_id ?? "", consignor_price: fila?.consignor_price ? String(Number(fila.consignor_price)) : "",
    suggested_retail_price: fila?.suggested_retail_price ? String(Number(fila.suggested_retail_price)) : "", min_qty: fila ? String(Number(fila.min_qty)) : "0",
    max_qty: fila ? String(Number(fila.max_qty)) : "", active: fila?.active ?? true });
  const cambia = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const v = op.variants.find((x) => x.id === f.variant_id);
  // Editar un producto del contrato exige CSG,E y csg.point.manage.
  const { permite } = useSesion();
  const soloLectura = Boolean(fila) && !permite("PUT", `/v1/csg/productos/${fila?.id}`);
  return (
    <Ventana soloLectura={soloLectura} titulo={fila ? "Editar producto del contrato" : "Agregar producto"} boton="Guardar" onClose={onClose}
      enviar={async () => {
        await api(fila ? `/v1/csg/productos/${fila.id}` : "/v1/csg/productos", { method: fila ? "PUT" : "POST", body: { ...f, contract_id: contratoId,
          consignor_price: num(f.consignor_price), suggested_retail_price: num(f.suggested_retail_price), min_qty: num(f.min_qty) ?? 0, max_qty: num(f.max_qty) } });
        toast.ok("Producto guardado");
        onGuardado();
      }}>
      {(e) => <>
        <Field label="Producto" required error={e.variant_id} className="sm:col-span-2">
          <Select value={f.variant_id} onChange={cambia("variant_id")} disabled={Boolean(fila)} placeholder="Elige el producto" options={op.variants.map((x) => ({ value: x.id, label: `${x.name} · ${x.sku}` }))} />
        </Field>
        <Field label="Precio al punto" required error={e.consignor_price} hint={v ? `Costo estándar S/ ${n(v.std_cost).toFixed(2)}` : undefined}>
          <Input inputMode="decimal" prefix="S/" value={f.consignor_price} onChange={cambia("consignor_price")} />
        </Field>
        <Field label="Precio sugerido al público" error={e.suggested_retail_price}><Input inputMode="decimal" prefix="S/" value={f.suggested_retail_price} onChange={cambia("suggested_retail_price")} /></Field>
        <Field label="Mínimo en el punto" error={e.min_qty}><Input inputMode="numeric" value={f.min_qty} onChange={cambia("min_qty")} /></Field>
        <Field label="Máximo en el punto" required error={e.max_qty}><Input inputMode="numeric" value={f.max_qty} onChange={cambia("max_qty")} /></Field>
      </>}
    </Ventana>
  );
}

/** Préstamo de un equipo en comodato (CSG-05). */
export function FormEquipo({ op, pointId, onClose, onGuardado }: { op: Opciones; pointId?: string; onClose: () => void; onGuardado: () => void }) {
  const [f, setF] = useState({ point_id: pointId ?? "", equipment_type: "FREEZER", asset_code: "", serial_number: "", description: "", asset_value: "", loan_agreement_url: "", delivered_on: op.today });
  const cambia = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <Dialogo titulo="Prestar equipo" boton="Registrar préstamo" onClose={onClose} aviso="El comodato firmado es obligatorio. El equipo sigue siendo un activo de la empresa."
      enviar={async () => {
        await api("/v1/csg/equipos", { method: "POST", body: { ...f, asset_value: num(f.asset_value), serial_number: f.serial_number || null, description: f.description || null } });
        toast.ok("Préstamo registrado");
        onGuardado();
      }}>
      {(e) => <>
        <Field label="Punto" required error={e.point_id} className="sm:col-span-2">
          <Select value={f.point_id} onChange={cambia("point_id")} disabled={Boolean(pointId)} placeholder="Elige el punto" options={op.points.filter((p) => p.status !== "CLOSED").map((p) => ({ value: p.id, label: p.point_name }))} />
        </Field>
        <Field label="Tipo" required error={e.equipment_type}><Select value={f.equipment_type} onChange={cambia("equipment_type")} options={opciones(TIPO_EQUIPO)} /></Field>
        <Field label="Código de activo" required error={e.asset_code}><Input value={f.asset_code} onChange={cambia("asset_code")} placeholder="EQ-CSG-004" /></Field>
        <Field label="Serie" error={e.serial_number}><Input value={f.serial_number} onChange={cambia("serial_number")} /></Field>
        <Field label="Valor del equipo" error={e.asset_value}><Input inputMode="decimal" prefix="S/" value={f.asset_value} onChange={cambia("asset_value")} /></Field>
        <Field label="Descripción" error={e.description} className="sm:col-span-2"><Textarea rows={2} value={f.description} onChange={cambia("description")} /></Field>
        <Field label="Comodato firmado (archivo)" required error={e.loan_agreement_url}><Input value={f.loan_agreement_url} onChange={cambia("loan_agreement_url")} placeholder="comodatos/EQ-CSG-004.pdf" /></Field>
        <Field label="Entregado el" required error={e.delivered_on}><Input type="date" value={f.delivered_on} onChange={cambia("delivered_on")} /></Field>
      </>}
    </Dialogo>
  );
}
