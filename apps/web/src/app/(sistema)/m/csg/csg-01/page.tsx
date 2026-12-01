"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Boxes, Plus, Store, Wallet } from "lucide-react";
import { Badge, Button, DataTable, Input, MapView, PageHeader, StatusBadge, type Column } from "@/components/ui";
import { fecha, numero, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { Cifras, CifraLink, FiltroSelect, Panel, Semaforo, Sub, n, opcionesDe, qs, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { FormPunto } from "@/modulos/csg/formularios";
import { ESTADO_PUNTO, type Opciones, type Punto } from "@/modulos/csg/tipos";

type Resp = { data: Punto[]; total: number; summary: { points: number; active: number; stock_value: number; month_sales: number; red: number; amber: number } };

/** CSG-01 Puntos de consignación: estado, visitador, stock valorizado, venta del mes, última visita y semáforo de liquidación. */
export default function Puntos() {
  const router = useRouter();
  const { puede } = useSesion();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [estado, setEstado] = useState("");
  const [visitador, setVisitador] = useState("");
  const [q, setQ] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const r = useDatos<Resp>(`/v1/csg/puntos${qs({ status: estado, visitor_user_id: visitador, q })}`);
  const s = r.datos?.summary;
  const filas = r.datos?.data ?? [];
  const crea = Boolean(op?.can["csg.point.manage"]) && puede("CSG", "C");

  const columnas: Column<Punto>[] = [
    { key: "point_name", header: "Punto", cardTitle: true, render: (p) => <div className="min-w-[180px]"><p className="font-semibold">{p.point_name}</p><Sub>{p.legal_name} · RUC {p.ruc}</Sub></div> },
    { key: "status", header: "Estado", render: (p) => <StatusBadge status={p.status} labels={ESTADO_PUNTO} /> },
    { key: "visitor_name", header: "Visitador", hideOnMobile: true, render: (p) => p.visitor_name ?? <span className="text-muted">Sin asignar</span> },
    { key: "contract", header: "Contrato", hideOnMobile: true, render: (p) => p.contract
      ? <div><p className="font-mono text-[12.5px]">{p.contract.number}</p><Sub>{p.contract.compensation_type === "COMMISSION" ? `Comisión ${numero(p.contract.commission_pct)} %` : "Margen"} · {p.contract.valid_to ? `hasta ${fecha(p.contract.valid_to)}` : "indefinido"}</Sub></div>
      : <Badge tone="warn">Sin contrato vigente</Badge> },
    { key: "stock_value", header: "Stock en el punto", align: "right", render: (p) => <div><p className="tabular-nums">{soles(p.stock_value)}</p><Sub>{numero(p.stock_units)} unid.{p.expiring ? ` · ${p.expiring} por vencer` : ""}</Sub></div> },
    { key: "month_sales", header: "Venta del mes", align: "right", render: (p) => soles(p.month_sales) },
    { key: "last_visit", header: "Última visita", render: (p) => p.last_visit
      ? <div><p>{fecha(p.last_visit)}</p><Sub>{p.days_since_visit === 0 ? "hoy" : `hace ${p.days_since_visit} d`}</Sub></div> : <span className="text-muted">Sin visitas</span> },
    { key: "light", header: "Liquidación", render: (p) => <Semaforo s={p.light} /> },
    { key: "loans", header: "Equipos", align: "right", hideOnMobile: true, render: (p) => numero(p.loans ?? 0) },
  ];

  const pines = filas.filter((p) => p.lat != null && p.lng != null).map((p) => ({ id: p.id, lat: n(p.lat), lng: n(p.lng), label: p.point_name.slice(0, 14), title: p.point_name, muted: p.status !== "ACTIVE" }));

  return (
    <div className="space-y-5">
      <PageHeader description="Bodegas, markets y minimarkets que venden nuestros productos en consignación. Cada punto tiene su almacén: lo que está ahí sigue siendo nuestro hasta que se vende."
        actions={crea && <Button variant="primary" icon={Plus} disabled={!op} onClick={() => setNuevo(true)}>Nuevo punto</Button>} />
      <Cifras>
        <CifraLink destacada titulo="Puntos activos" valor={s ? `${numero(s.active)} de ${numero(s.points)}` : undefined} detalle="Con contrato vigente" icono={Store} onClick={() => setEstado("ACTIVE")} />
        <CifraLink titulo="Stock en puntos" valor={s ? soles(s.stock_value) : undefined} detalle="A precio al punto" icono={Boxes} href="/m/csg/csg-17" />
        <CifraLink titulo="Venta del mes" valor={s ? soles(s.month_sales) : undefined} detalle="Informada en los conteos" icono={Wallet} href="/m/csg/csg-16" />
        <CifraLink titulo="Liquidaciones en riesgo" valor={s ? numero(s.red + s.amber) : undefined} detalle={s ? `${s.red} vencidas · ${s.amber} por vencer` : undefined} icono={AlertTriangle}
          tono={s?.red ? "bad" : s?.amber ? "warn" : "ok"} href="/m/csg/csg-13" />
      </Cifras>
      {pines.length > 0 && <Panel titulo="Mapa de puntos"><MapView points={pines} onSelect={(id) => router.push(`/m/csg/csg-02?id=${id}`)} height={280} /></Panel>}
      <DataTable columns={columnas} rows={filas} loading={r.cargando} error={r.error} onRetry={r.recargar} onRowClick={(p) => router.push(`/m/csg/csg-02?id=${p.id}`)}
        empty="No hay puntos con esos filtros."
        toolbar={<>
          <Input aria-label="Buscar" placeholder="Buscar punto o RUC…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:w-[220px]" />
          <FiltroSelect label="Estado" value={estado} onChange={setEstado} options={opcionesDe(ESTADO_PUNTO)} />
          <FiltroSelect label="Visitador" value={visitador} onChange={setVisitador} options={(op?.visitors ?? []).map((v) => ({ value: v.id, label: v.name }))} ancho="sm:w-[200px]" />
        </>} />
      {nuevo && op && <FormPunto op={op} onClose={() => setNuevo(false)} onGuardado={(id) => { setNuevo(false); if (id) router.push(`/m/csg/csg-02?id=${id}`); else r.recargar(); }} />}
    </div>
  );
}
