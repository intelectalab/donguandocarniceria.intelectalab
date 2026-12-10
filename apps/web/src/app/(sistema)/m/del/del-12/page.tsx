"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Alert, Badge, Button, Checkbox, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Select, Textarea, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { useAlAbrir } from "@/modulos/alm/comunes";
import { useDatos, useOpciones } from "@/modulos/del/comunes";
import { DOC_TONO, lista, type Opciones } from "@/modulos/del/tipos";

type Vehiculo = {
  id: string; plate: string; vehicle_type: string; ownership: string; provider_id: string | null; proveedor: string | null; establishment_id: string; local: string | null;
  capacity_kg: number | null; refrigerated: boolean; status: string; fuel_type: string | null; soat_policy_no: string | null; soat_expires_on: string | null;
  tech_inspection_expires_on: string | null; odometer_km: number; rental_daily_rate: number | null; notes: string | null;
  avisos: { level: string; doc: string; msg: string }[]; rutas_mes: number; mantenimiento_mes: number;
};
type Proveedor = { id: string; trade_name: string | null; legal_name: string; supplier_type: string };

const ESTADOS = { ACTIVE: "Activo", MAINTENANCE: "En mantenimiento", INACTIVE: "De baja" };
const PROPIEDAD = { OWN: "Propio", RENTED: "Alquilado" };

/** Vehículos propios y alquilados, con SOAT, revisión técnica y kilometraje. */
export default function Vehiculos() {
  const { can } = useSesion();
  const op = useOpciones();
  const { datos, error, cargando, recargar } = useDatos<{ data: Vehiculo[]; proveedores: Proveedor[] }>("/v1/del/vehiculos");
  const [editar, setEditar] = useState<Vehiculo | "nuevo" | null>(null);
  const [buscar, setBuscar] = useState("");
  const [propiedad, setPropiedad] = useState("");
  const [estado, setEstado] = useState("");
  const gestiona = can("del.vehicle.manage");
  const router = useRouter();
  // ?nuevo=1 (desde la asignación de rutas): abre el alta con el local y la propiedad, y ?volver= regresa al terminar.
  const [desde, setDesde] = useState<{ local: string; propiedad: string; volver: string } | null>(null);
  useAlAbrir((p) => {
    if (p.get("nuevo") !== "1") return;
    const volver = p.get("volver") ?? "";
    setDesde({ local: p.get("local") ?? "", propiedad: p.get("propiedad") === "RENTED" ? "RENTED" : "OWN",
      volver: /^\/m\/[a-z0-9/-]+(\?fecha=\d{4}-\d{2}-\d{2})?$/.test(volver) ? volver : "" });
    setEditar("nuevo");
  });
  const cerrar = (guardado: boolean) => {
    setEditar(null);
    if (desde?.volver) { router.push(desde.volver); return; }
    setDesde(null);
    if (guardado) recargar();
  };

  const todos = useMemo(() => datos?.data ?? [], [datos]);
  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return todos.filter((v) => {
      if (propiedad && v.ownership !== propiedad) return false;
      if (estado && v.status !== estado) return false;
      if (!q) return true;
      return `${v.plate} ${v.local ?? ""} ${v.proveedor ?? ""} ${op.datos?.tipos_vehiculo[v.vehicle_type] ?? v.vehicle_type}`.toLowerCase().includes(q);
    });
  }, [todos, propiedad, estado, buscar, op.datos]);
  const pag = usePaginaLocal(filtrados, `${propiedad}|${estado}|${buscar}`, 15);

  const activos = useMemo(() => todos.filter((v) => v.status === "ACTIVE").length, [todos]);
  const conAlertas = useMemo(() => todos.filter((v) => v.avisos.length > 0).length, [todos]);
  const mantMes = useMemo(() => todos.reduce((s, v) => s + v.mantenimiento_mes, 0), [todos]);

  const cols: Column<Vehiculo>[] = [
    {
      key: "placa",
      header: "Vehículo",
      render: (v) => (
        <div>
          <span className="font-semibold text-ink">{v.plate}</span>
          <span className="block text-[12px] text-muted">
            {op.datos?.tipos_vehiculo[v.vehicle_type] ?? v.vehicle_type} · {PROPIEDAD[v.ownership as keyof typeof PROPIEDAD]}{v.proveedor ? ` (${v.proveedor})` : ""}
          </span>
          <span className="block text-[11.5px] text-muted">{v.local ?? "—"}{v.capacity_kg ? ` · ${v.capacity_kg} kg` : ""}{v.refrigerated ? " · refrigerado" : ""}</span>
        </div>
      ),
    },
    {
      key: "docs",
      header: "SOAT / Rev. técnica",
      render: (v) => (
        <div className="space-y-1 text-[12px]">
          <span className="block">SOAT: {v.soat_expires_on ? fecha(v.soat_expires_on) : "—"}</span>
          <span className="block">Rev. téc.: {v.tech_inspection_expires_on ? fecha(v.tech_inspection_expires_on) : "—"}</span>
          {v.avisos.length > 0 && <div className="flex flex-wrap gap-1">{v.avisos.map((a) => <Badge key={a.msg} tone={DOC_TONO(a.level)}>{a.msg}</Badge>)}</div>}
        </div>
      ),
    },
    { key: "km", header: "Odómetro", align: "right", render: (v) => `${Number(v.odometer_km).toLocaleString("es-PE")} km` },
    {
      key: "mes",
      header: "Mes actual",
      align: "right",
      render: (v) => (
        <div className="text-right text-[12.5px]">
          <span className="block text-ink">{v.rutas_mes} ruta(s)</span>
          <span className="block text-muted">Mant. {soles(v.mantenimiento_mes)}</span>
        </div>
      ),
    },
    {
      key: "estado",
      header: "Estado",
      render: (v) => <Badge tone={v.status === "ACTIVE" ? "ok" : v.status === "MAINTENANCE" ? "warn" : "neutral"}>{ESTADOS[v.status as keyof typeof ESTADOS] ?? v.status}</Badge>,
    },
    {
      key: "accion",
      header: "",
      align: "right",
      render: (v) => gestiona ? <Button size="sm" variant="ghost" onClick={() => setEditar(v)}>Editar</Button> : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Un vehículo con el SOAT o la revisión técnica vencidos no puede salir a ruta. El aviso aparece días antes del vencimiento."
        actions={gestiona && <Button variant="primary" icon={Plus} onClick={() => setEditar("nuevo")}>Vehículo</Button>} />
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Flota total" valor={String(todos.length)} detalle={`${todos.filter((v) => v.ownership === "OWN").length} propios · ${todos.filter((v) => v.ownership === "RENTED").length} alquilados`} destacada />
        <Cifra titulo="Activos" valor={String(activos)} tono="ok" />
        <Cifra titulo="Con alertas de documentos" valor={String(conAlertas)} tono={conAlertas > 0 ? "warn" : "ok"} />
        <Cifra titulo="Mantenimiento del mes" valor={soles(mantMes)} />
      </div>

      <DataTable
        rows={pag.filas}
        rowKey={(v) => v.id}
        columns={cols}
        loading={cargando}
        empty="No hay vehículos registrados."
        pagination={pag.props}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar placa, tipo, local o proveedor..." }}
        toolbar={
          <>
            <FiltroSelect etiqueta="Propiedad" value={propiedad} onChange={setPropiedad} todos="Todas" options={lista(PROPIEDAD)} />
            <FiltroSelect etiqueta="Estado" value={estado} onChange={setEstado} todos="Todos" options={lista(ESTADOS)} />
          </>
        }
      />

      {editar && op.datos && datos && (
        <FormVehiculo v={editar === "nuevo" ? null : editar} op={op.datos} proveedores={datos.proveedores}
          local={editar === "nuevo" ? desde?.local : undefined} propiedad={editar === "nuevo" ? desde?.propiedad : undefined}
          onClose={() => cerrar(false)} onListo={() => cerrar(true)} />
      )}
    </div>
  );
}

function FormVehiculo({ v, op, proveedores, local, propiedad, onClose, onListo }: {
  v: Vehiculo | null; op: Opciones; proveedores: Proveedor[]; local?: string; propiedad?: string; onClose: () => void; onListo: () => void;
}) {
  const t = (x: unknown) => (x == null ? "" : String(x));
  const [d, setD] = useState({
    plate: t(v?.plate), vehicle_type: v?.vehicle_type ?? "MOTO", ownership: v?.ownership ?? propiedad ?? "OWN", provider_id: t(v?.provider_id),
    establishment_id: v?.establishment_id ?? (op.locales.some((l) => l.id === local) ? local : undefined) ?? op.locales[0]?.id ?? "", capacity_kg: t(v?.capacity_kg), refrigerated: v?.refrigerated ?? false, status: v?.status ?? "ACTIVE",
    fuel_type: t(v?.fuel_type), soat_policy_no: t(v?.soat_policy_no), soat_expires_on: t(v?.soat_expires_on), tech_inspection_expires_on: t(v?.tech_inspection_expires_on),
    odometer_km: t(v?.odometer_km), rental_daily_rate: t(v?.rental_daily_rate), notes: t(v?.notes),
  });
  const [ocupado, setOcupado] = useState(false);
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  const num = (x: string) => (x === "" ? null : Number(x));
  return (
    <Modal open onClose={onClose} title={v ? `Editar ${v.plate}` : "Nuevo vehículo"} footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={!d.plate.trim() || !d.establishment_id || d.capacity_kg === ""} onClick={async () => {
          setOcupado(true);
          try {
            const body = { ...d, plate: d.plate.trim().toUpperCase(), provider_id: d.ownership === "RENTED" ? d.provider_id || null : null, fuel_type: d.fuel_type || null,
              capacity_kg: num(d.capacity_kg), odometer_km: num(d.odometer_km), rental_daily_rate: d.ownership === "RENTED" ? num(d.rental_daily_rate) : null,
              soat_policy_no: d.soat_policy_no || null, soat_expires_on: d.soat_expires_on || null, tech_inspection_expires_on: d.tech_inspection_expires_on || null, notes: d.notes || null };
            await api(v ? `/v1/del/vehiculos/${v.id}` : "/v1/del/vehiculos", { method: v ? "PUT" : "POST", body });
            toast.ok("Vehículo guardado.");
            onListo();
          } catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
        }}>Guardar</Button>
      </>
    }>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Placa" required><Input value={d.plate} onChange={set("plate")} maxLength={12} /></Field>
          <Field label="Tipo"><Select value={d.vehicle_type} onChange={set("vehicle_type")} options={lista(op.tipos_vehiculo)} /></Field>
          <Field label="Propiedad"><Select value={d.ownership} onChange={set("ownership")} options={lista(PROPIEDAD)} /></Field>
          <Field label="Estado"><Select value={d.status} onChange={set("status")} options={lista(ESTADOS)} /></Field>
        </div>
        {d.ownership === "RENTED" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Proveedor"><Select value={d.provider_id} onChange={set("provider_id")} placeholder="Elige" options={proveedores.map((p) => ({ value: p.id, label: p.trade_name ?? p.legal_name }))} /></Field>
            <Field label="Alquiler por día (S/)"><Input type="number" inputMode="decimal" min={0} step="0.1" value={d.rental_daily_rate} onChange={set("rental_daily_rate")} /></Field>
          </div>
        )}
        <Field label="Local" required><Select value={d.establishment_id} onChange={set("establishment_id")} options={op.locales.map((l) => ({ value: l.id, label: l.name }))} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Capacidad (kg)" required><Input type="number" inputMode="decimal" min={0} value={d.capacity_kg} onChange={set("capacity_kg")} /></Field>
          <Field label="Combustible"><Select value={d.fuel_type} onChange={set("fuel_type")} placeholder="—" options={lista(op.combustibles)} /></Field>
          <Field label="N.º de póliza SOAT"><Input value={d.soat_policy_no} onChange={set("soat_policy_no")} /></Field>
          <Field label="SOAT vence"><Input type="date" value={d.soat_expires_on} onChange={set("soat_expires_on")} /></Field>
          <Field label="Revisión técnica vence"><Input type="date" value={d.tech_inspection_expires_on} onChange={set("tech_inspection_expires_on")} /></Field>
          <Field label="Kilometraje"><Input type="number" inputMode="numeric" min={0} value={d.odometer_km} onChange={set("odometer_km")} /></Field>
        </div>
        <Checkbox label="Refrigerado" checked={d.refrigerated} onChange={(x) => setD({ ...d, refrigerated: x })} />
        <Field label="Notas"><Textarea rows={2} value={d.notes} onChange={set("notes")} /></Field>
      </div>
    </Modal>
  );
}
