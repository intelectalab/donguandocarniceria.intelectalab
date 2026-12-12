"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, CalendarClock, FileText, Pause, Pencil, Play, Truck, Wallet } from "lucide-react";
import { Alert, Badge, Button, DataTable, DetailList, PageHeader, StatusBadge, Tabs, type Column } from "@/components/ui";
import { api } from "@/lib/api";
import { fecha, numero, porcentaje, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { Cifras, CifraLink, Panel, Sub, accion, diasTexto, n, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { FormPunto } from "@/modulos/csg/formularios";
import { ESTADO_CONTRATO, ESTADO_EQUIPO, ESTADO_PUNTO, ESTADO_VISITA, TIPO_EQUIPO, type Contrato, type Equipo, type Opciones, type Punto, type StockLinea } from "@/modulos/csg/tipos";

type Mes = { sales: number; sold_units: number; commission: number; net_margin: number; net_margin_pct: number; target: number | null; target_pct: number | null; visits: number; planned_visits: number; rotation_days: number | null };
type Ficha = Punto & {
  warehouse: { code: string; name: string }; supply_establishment: string; zone_name: string | null;
  address: { address_line: string; reference: string | null; contact_name: string | null; contact_phone: string | null } | null;
  contract: Contrato | null; contracts: Contrato[]; equipment: Equipo[]; stock: StockLinea[]; month: Mes;
  visits: { id: string; planned_date: string; status: string; checkin_distance_m: string | null; miss_reason: string | null }[];
  next_visit: string | null; overdue_days: number; visit_cost_effective: number; visit_weekdays: number[];
};

/** CSG-02 Ficha del punto: datos, contrato vigente, stock por lote, visitas, equipos y venta del mes. */
export default function FichaPunto() {
  const router = useRouter();
  const { puede, permite } = useSesion();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [id, setId] = useState<string | null>(null);
  useAlAbrir((p) => setId(p.get("id") ?? ""));
  const r = useDatos<Ficha>(id ? `/v1/csg/puntos/${id}` : null);
  const [tab, setTab] = useState<"stock" | "visitas" | "equipos" | "contratos">("stock");
  const [editar, setEditar] = useState(false);
  const p = r.datos;
  const gestiona = Boolean(op?.can["csg.point.manage"]) && puede("CSG", "E");

  if (id === null) return null;
  if (!id) return <Alert tone="warn">Elige un punto desde la <Link className="underline" href="/m/csg/csg-01">lista de puntos</Link>.</Alert>;
  if (r.error) return <Alert tone="bad">{r.error}</Alert>;
  if (!p) return <p className="text-sm text-muted">Cargando…</p>;

  const cambiarEstado = (status: string, titulo: string, motivo: boolean) => accion({ title: titulo, message: motivo ? "Escribe el motivo; queda en la ficha del punto." : undefined,
    confirmLabel: "Confirmar", danger: status === "CLOSED", reason: motivo ? { min: 5 } : undefined },
  (m) => api(`/v1/csg/puntos/${p.id}/estado`, { method: "POST", body: { status, reason: m } }), "Estado actualizado", r.recargar);

  const stockCols: Column<StockLinea>[] = [
    { key: "variant_name", header: "Producto", cardTitle: true, render: (s) => <div><p className="font-medium">{s.variant_name}</p><Sub>{s.sku} · lote {s.lot_code ?? "—"}</Sub></div> },
    { key: "qty", header: "Cantidad", align: "right", render: (s) => numero(s.qty) },
    { key: "expiry_date", header: "Vence", render: (s) => <div>{fecha(s.expiry_date)}{s.days_left !== null && <Sub>{s.days_left < 0 ? `vencido hace ${-s.days_left} d` : `en ${s.days_left} d`}</Sub>}</div> },
    { key: "estado", header: "Alerta", render: (s) => s.recalled ? <Badge tone="bad">Lote retirado</Badge> : s.days_left !== null && s.days_left <= (op?.params.withdraw_days ?? 3) ? <Badge tone="warn">Retirar</Badge> : <Badge tone="ok">En vida útil</Badge> },
    { key: "value", header: "Valor", align: "right", render: (s) => soles(s.value) },
  ];
  const visitaCols: Column<Ficha["visits"][number]>[] = [
    { key: "planned_date", header: "Fecha", cardTitle: true, render: (v) => fecha(v.planned_date) },
    { key: "status", header: "Estado", render: (v) => <StatusBadge status={v.status} labels={ESTADO_VISITA} /> },
    { key: "checkin_distance_m", header: "Llegada", render: (v) => v.checkin_distance_m != null ? `a ${numero(v.checkin_distance_m, 0)} m` : "—" },
    { key: "miss_reason", header: "Motivo", render: (v) => v.miss_reason ?? "—" },
  ];
  const equipoCols: Column<Equipo>[] = [
    { key: "asset_code", header: "Equipo", cardTitle: true, render: (e) => <div><p className="font-mono font-semibold">{e.asset_code}</p><Sub>{TIPO_EQUIPO[e.equipment_type]} · {e.description ?? ""}</Sub></div> },
    { key: "status", header: "Estado", render: (e) => <StatusBadge status={e.status} labels={ESTADO_EQUIPO} /> },
    { key: "delivered_on", header: "Entregado", render: (e) => fecha(e.delivered_on) },
    { key: "last_check_on", header: "Última revisión", render: (e) => e.last_check_on ? `${fecha(e.last_check_on)} · ${numero(e.last_temp_c, 1)} °C` : "—" },
  ];
  const contratoCols: Column<Contrato>[] = [
    { key: "number", header: "Contrato", cardTitle: true, render: (c) => <div><p className="font-mono font-semibold">{c.number}</p><Sub>Versión {c.version}</Sub></div> },
    { key: "status", header: "Estado", render: (c) => <StatusBadge status={c.status} labels={ESTADO_CONTRATO} /> },
    { key: "valid_from", header: "Vigencia", render: (c) => `${fecha(c.valid_from)} – ${c.valid_to ? fecha(c.valid_to) : "indefinido"}` },
    { key: "compensation_type", header: "Pago al punto", render: (c) => c.compensation_type === "COMMISSION" ? `Comisión ${numero(c.commission_pct)} %` : "Margen" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader code={`${p.point_name} · RUC ${p.ruc}`} description={`${p.legal_name}. Almacén ${p.warehouse.code} · abastece ${p.supply_establishment}.`}
        actions={<>
          <StatusBadge status={p.status} labels={ESTADO_PUNTO} />
          {gestiona && permite("PUT", `/v1/csg/puntos/${p.id}`) && <Button icon={Pencil} disabled={!op} onClick={() => setEditar(true)}>Editar</Button>}
          {gestiona && p.status === "PROSPECT" && <Button variant="primary" icon={Play} onClick={() => cambiarEstado("ACTIVE", "¿Activar el punto?", false)}>Activar</Button>}
          {gestiona && p.status === "ACTIVE" && <Button icon={Pause} onClick={() => cambiarEstado("SUSPENDED", "¿Suspender el punto?", true)}>Suspender</Button>}
          {gestiona && p.status === "SUSPENDED" && <Button icon={Play} onClick={() => cambiarEstado("ACTIVE", "¿Reactivar el punto?", false)}>Reactivar</Button>}
          {gestiona && p.status !== "CLOSED" && <Button variant="danger" icon={Ban} onClick={() => cambiarEstado("CLOSED", "¿Cerrar el punto?", true)}>Cerrar</Button>}
          {p.status === "ACTIVE" && <Button variant="primary" icon={Truck} onClick={() => router.push(`/m/csg/csg-06?punto=${p.id}`)}>Nueva entrega</Button>}
        </>} />
      {p.overdue_days > 0 && <Alert tone={p.overdue_days > (op?.params.block_overdue_days ?? 15) ? "bad" : "warn"} title={`Cliente con ${p.overdue_days} días de mora`}>
        {p.overdue_days > (op?.params.block_overdue_days ?? 15) ? "No se le puede entregar más mercadería hasta que pague." : "Cobra antes de la próxima entrega."}</Alert>}
      {!p.contract && <Alert tone="warn" title="Sin contrato vigente">No se puede entregar mercadería. <Link className="underline" href={`/m/csg/csg-03?punto=${p.id}`}>Ver contratos</Link></Alert>}
      <Cifras>
        <CifraLink destacada titulo="Venta del mes" valor={soles(p.month.sales)} detalle={`${numero(p.month.sold_units)} unidades vendidas`} icono={Wallet} />
        <CifraLink titulo="Margen neto" valor={soles(p.month.net_margin)} detalle={`${porcentaje(p.month.net_margin_pct, 1)} · comisión ${soles(p.month.commission)}`} href="/m/csg/csg-16" />
        <CifraLink titulo="Meta del mes" valor={p.month.target ? porcentaje(p.month.target_pct, 1) : "Sin meta"} detalle={p.month.target ? `de ${soles(p.month.target)}` : undefined} href="/m/csg/csg-15" />
        <CifraLink titulo="Próxima visita" valor={p.next_visit ? fecha(p.next_visit) : "Sin programar"} detalle={p.days_since_visit != null ? `Última hace ${p.days_since_visit} días` : "Sin visitas cerradas"} icono={CalendarClock}
          tono={p.days_since_visit != null && p.days_since_visit > (op?.params.max_visit_interval ?? 7) ? "warn" : undefined} href="/m/csg/csg-08" />
      </Cifras>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel titulo="Datos del punto">
          <DetailList items={[
            { label: "Dirección", value: p.address ? <>{p.address.address_line}{p.address.reference && <Sub>{p.address.reference}</Sub>}</> : "—" },
            { label: "Contacto", value: p.address?.contact_name ? `${p.address.contact_name} · ${p.address.contact_phone ?? ""}` : p.phone },
            { label: "Zona", value: p.zone_name ?? "—" },
            { label: "Visitador", value: p.visitor_name ?? "Sin asignar" },
            { label: "Visita", value: `Cada ${p.visit_frequency_days} días · ${diasTexto(p.visit_weekdays)}` },
            { label: "Costo por visita", value: soles(p.visit_cost_effective) },
            { label: "Abierto desde", value: fecha(p.opened_on) },
            { label: "Ubicación", value: p.lat != null ? `${n(p.lat).toFixed(5)}, ${n(p.lng).toFixed(5)}` : "Sin ubicación" },
          ]} />
          {p.close_reason && <p className="mt-3 text-[13px] text-muted">Motivo del último cambio: {p.close_reason}</p>}
        </Panel>
        <Panel titulo="Contrato vigente" acciones={<>
          <Button size="sm" icon={FileText} onClick={() => router.push(`/m/csg/csg-03?punto=${p.id}`)}>Contratos</Button>
          {p.contract && <Button size="sm" onClick={() => router.push(`/m/csg/csg-04?contrato=${p.contract!.id}`)}>Productos y precios</Button>}
        </>}>
          {p.contract ? <DetailList items={[
            { label: "Número", value: <span className="font-mono">{p.contract.number} · v{p.contract.version}</span> },
            { label: "Vigencia", value: `${fecha(p.contract.valid_from)} – ${p.contract.valid_to ? fecha(p.contract.valid_to) : "indefinido"}` },
            { label: "Pago al punto", value: p.contract.compensation_type === "COMMISSION" ? `Comisión ${numero(p.contract.commission_pct)} % sobre lo vendido` : "Margen: el punto compra al precio al punto" },
            { label: "Liquidación", value: `Cada ${p.contract.settlement_frequency_days} días` },
            { label: "Retiro antes de vencer", value: `${p.contract.withdraw_days_before_expiry} días` },
            { label: "Contrato firmado", value: p.contract.signed_file_url ?? "—" },
          ]} /> : <p className="text-[13px] text-muted">El punto no tiene un contrato vigente hoy.</p>}
        </Panel>
      </div>
      <div className="space-y-3">
        <Tabs value={tab} onChange={setTab} tabs={[
          { key: "stock", label: "Stock en el punto", count: p.stock.length }, { key: "visitas", label: "Visitas", count: p.visits.length },
          { key: "equipos", label: "Equipos", count: p.equipment.length }, { key: "contratos", label: "Contratos", count: p.contracts.length },
        ]} />
        {tab === "stock" && <DataTable columns={stockCols} rows={p.stock} rowKey={(s) => s.key} empty="El punto no tiene stock." />}
        {tab === "visitas" && <DataTable columns={visitaCols} rows={p.visits} empty="Sin visitas." onRowClick={(v) => router.push(`/m/csg/csg-09?id=${v.id}`)} />}
        {tab === "equipos" && <DataTable columns={equipoCols} rows={p.equipment} empty="Sin equipos prestados." onRowClick={() => router.push(`/m/csg/csg-05?punto=${p.id}`)} />}
        {tab === "contratos" && <DataTable columns={contratoCols} rows={p.contracts} empty="Sin contratos." onRowClick={() => router.push(`/m/csg/csg-03?punto=${p.id}`)} />}
      </div>
      {editar && op && <FormPunto op={op} punto={p} onClose={() => setEditar(false)} onGuardado={() => { setEditar(false); r.recargar(); }} />}
    </div>
  );
}
