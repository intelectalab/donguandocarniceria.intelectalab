"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Refrigerator, Thermometer, Undo2, Wrench } from "lucide-react";
import { Badge, Button, DataTable, PageHeader, StatusBadge, type Column } from "@/components/ui";
import { api } from "@/lib/api";
import { fecha, fechaHora, numero, soles } from "@/lib/formato";
import { Cifras, CifraLink, FiltroSelect, Sub, accion, opciones, opcionesDe, qs, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { FormEquipo } from "@/modulos/csg/formularios";
import { ESTADO_EQUIPO, TIPO_EQUIPO, type Equipo, type Opciones } from "@/modulos/csg/tipos";

/** CSG-05 Equipos prestados en comodato: congeladoras y exhibidoras con su contrato, última revisión y temperatura. */
export default function Equipos() {
  const router = useRouter();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [punto, setPunto] = useState("");
  const [estado, setEstado] = useState("LOANED");
  const [tipo, setTipo] = useState("");
  useAlAbrir((p) => setPunto(p.get("punto") ?? ""));
  const r = useDatos<{ data: Equipo[] }>(`/v1/csg/equipos${qs({ point_id: punto, status: estado })}`);
  const [nuevo, setNuevo] = useState(false);
  const gestiona = Boolean(op?.can["csg.equipment.manage"]);
  const filas = (r.datos?.data ?? []).filter((e) => !tipo || e.equipment_type === tipo);
  const prestados = filas.filter((e) => e.status === "LOANED");
  const sinRevisar = prestados.filter((e) => (e.days_since_check ?? 99) > (op?.params.max_visit_interval ?? 7));
  const calientes = prestados.filter((e) => e.equipment_type === "FREEZER" && e.last_temp_c != null && Number(e.last_temp_c) > -15);

  const cerrar = (e: Equipo, status: "RETURNED" | "WRITTEN_OFF") => accion({
    title: status === "RETURNED" ? `¿Registrar la devolución de ${e.asset_code}?` : `¿Dar de baja ${e.asset_code}?`,
    message: status === "RETURNED" ? "El equipo vuelve a nuestro almacén." : "Usa la baja si el equipo se perdió o se dañó sin arreglo.", confirmLabel: "Confirmar",
    danger: status === "WRITTEN_OFF", reason: { min: 5, optional: status === "RETURNED" },
  }, (m) => api(`/v1/csg/equipos/${e.id}/cerrar`, { method: "POST", body: { status, reason: m } }), "Equipo actualizado", r.recargar);

  const columnas: Column<Equipo>[] = [
    { key: "asset_code", header: "Equipo", cardTitle: true, render: (e) => <div className="min-w-[170px]"><p className="font-mono font-semibold">{e.asset_code}</p><Sub>{TIPO_EQUIPO[e.equipment_type]} · {e.description ?? "—"}</Sub></div> },
    { key: "point_name", header: "Punto", render: (e) => e.point_name },
    { key: "status", header: "Estado", render: (e) => <StatusBadge status={e.status} labels={ESTADO_EQUIPO} /> },
    { key: "delivered_on", header: "Entregado", render: (e) => <div>{fecha(e.delivered_on)}<Sub>{e.loan_agreement_url}</Sub></div> },
    { key: "asset_value", header: "Valor", align: "right", hideOnMobile: true, render: (e) => soles(e.asset_value) },
    { key: "last_check_on", header: "Última revisión", render: (e) => e.last_check_on
      ? <div>{fecha(e.last_check_on)}<Sub>{e.days_since_check === 0 ? "hoy" : `hace ${e.days_since_check} d`}{e.last_photo ? ` · foto ${fechaHora(e.last_photo.taken_at)}` : ""}</Sub></div> : <Badge tone="warn">Sin revisar</Badge> },
    { key: "last_temp_c", header: "Temperatura", align: "right", render: (e) => e.last_temp_c == null ? "—"
      : <Badge tone={e.equipment_type === "FREEZER" && Number(e.last_temp_c) > -15 ? "bad" : "ok"}>{numero(e.last_temp_c, 1)} °C</Badge> },
    { key: "acciones", header: "", render: (e) => gestiona && e.status === "LOANED" ? <div className="flex gap-1.5" onClick={(x) => x.stopPropagation()}>
      <Button size="sm" icon={Undo2} onClick={() => cerrar(e, "RETURNED")}>Devuelto</Button>
      <Button size="sm" variant="ghost" icon={Wrench} onClick={() => cerrar(e, "WRITTEN_OFF")}>Baja</Button></div> : e.status_reason ? <Sub>{e.status_reason}</Sub> : null },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Equipos de la empresa en los puntos, cada uno con su comodato firmado. En cada visita se toma la foto del equipo con su temperatura."
        actions={gestiona && <Button variant="primary" icon={Plus} disabled={!op} onClick={() => setNuevo(true)}>Prestar equipo</Button>} />
      <Cifras cols={3}>
        <CifraLink destacada titulo="Equipos prestados" valor={r.datos ? numero(prestados.length) : undefined} detalle={r.datos ? soles(prestados.reduce((a, e) => a + Number(e.asset_value ?? 0), 0)) + " en activos" : undefined} icono={Refrigerator} />
        <CifraLink titulo="Sin revisar a tiempo" valor={r.datos ? numero(sinRevisar.length) : undefined} detalle={`Más de ${op?.params.max_visit_interval ?? 7} días sin foto`} icono={Wrench} tono={sinRevisar.length ? "warn" : "ok"} />
        <CifraLink titulo="Congeladoras sobre −15 °C" valor={r.datos ? numero(calientes.length) : undefined} detalle="En la última lectura" icono={Thermometer} tono={calientes.length ? "bad" : "ok"} />
      </Cifras>
      <DataTable columns={columnas} rows={filas} loading={r.cargando} error={r.error} onRetry={r.recargar} empty="No hay equipos con esos filtros." onRowClick={(e) => router.push(`/m/csg/csg-02?id=${e.point_id}`)}
        toolbar={<>
          <FiltroSelect label="Punto" value={punto} onChange={setPunto} options={(op?.points ?? []).map((p) => ({ value: p.id, label: p.point_name }))} ancho="sm:w-[220px]" />
          <FiltroSelect label="Estado" value={estado} onChange={setEstado} options={opcionesDe(ESTADO_EQUIPO)} />
          <FiltroSelect label="Tipo" value={tipo} onChange={setTipo} options={opciones(TIPO_EQUIPO)} />
        </>} />
      {nuevo && op && <FormEquipo op={op} pointId={punto || undefined} onClose={() => setNuevo(false)} onGuardado={() => { setNuevo(false); r.recargar(); }} />}
    </div>
  );
}
