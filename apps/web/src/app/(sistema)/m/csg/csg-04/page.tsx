"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Alert, Badge, Button, DataTable, PageHeader, Switch, StatusBadge, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { numero, porcentaje, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { FiltroSelect, Sub, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { FormProducto } from "@/modulos/csg/formularios";
import { ESTADO_CONTRATO, type Contrato, type Opciones } from "@/modulos/csg/tipos";

type Producto = { id: string; variant_id: string; variant_name: string; sku: string; std_cost: string; consignor_price: string; suggested_retail_price: string | null;
  min_qty: string; max_qty: string; active: boolean; point_margin: number | null; point_margin_pct: number | null; our_margin_pct: number | null; stock_qty: number };
type Resp = { contract: Contrato; point_name: string; data: Producto[] };

/** CSG-04 Productos permitidos y precios: precio al punto, precio sugerido, márgenes y mínimo/máximo en el punto. */
export default function Productos() {
  const { puede, permite } = useSesion();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [contrato, setContrato] = useState<string | null>(null);
  useAlAbrir((p) => setContrato(p.get("contrato") ?? ""));
  const contratos = useDatos<{ data: Contrato[] }>("/v1/csg/contratos");
  const elegido = contrato || contratos.datos?.data.find((c) => c.status === "ACTIVE")?.id || "";
  const r = useDatos<Resp>(elegido ? `/v1/csg/contratos/${elegido}/productos` : null);
  const [form, setForm] = useState<Producto | "nuevo" | null>(null);
  const gestiona = Boolean(op?.can["csg.point.manage"]) && puede("CSG", "E");
  const editable = r.datos && ["DRAFT", "ACTIVE"].includes(r.datos.contract.status);

  async function activar(p: Producto, v: boolean) {
    try {
      await api(`/v1/csg/productos/${p.id}`, { method: "PUT", body: { consignor_price: Number(p.consignor_price), max_qty: Number(p.max_qty), min_qty: Number(p.min_qty), suggested_retail_price: p.suggested_retail_price, active: v } });
      toast.ok(v ? "Producto habilitado" : "Producto deshabilitado");
      r.recargar();
    } catch (e) { toast.error(mensajeDe(e)); }
  }

  const columnas: Column<Producto>[] = [
    { key: "variant_name", header: "Producto", cardTitle: true, render: (p) => <div><p className="font-medium">{p.variant_name}</p><Sub>{p.sku} · costo {soles(p.std_cost)}</Sub></div> },
    { key: "consignor_price", header: "Precio al punto", align: "right", render: (p) => soles(p.consignor_price) },
    { key: "suggested_retail_price", header: "Sugerido al público", align: "right", render: (p) => soles(p.suggested_retail_price) },
    { key: "point_margin", header: "Gana el punto", align: "right", render: (p) => p.point_margin != null ? <div>{soles(p.point_margin)}<Sub>{porcentaje(p.point_margin_pct, 1)}</Sub></div> : "—" },
    { key: "our_margin_pct", header: "Nuestro margen", align: "right", render: (p) => p.our_margin_pct == null ? "—" : <Badge tone={p.our_margin_pct < 15 ? "bad" : p.our_margin_pct < 25 ? "warn" : "ok"}>{porcentaje(p.our_margin_pct, 1)}</Badge> },
    { key: "min_qty", header: "Mín. – máx.", align: "right", render: (p) => `${numero(p.min_qty)} – ${numero(p.max_qty)}` },
    { key: "stock_qty", header: "Hay en el punto", align: "right", render: (p) => <span className={p.stock_qty > Number(p.max_qty) ? "font-semibold text-bad" : p.stock_qty < Number(p.min_qty) ? "text-warn" : ""}>{numero(p.stock_qty)}</span> },
    { key: "active", header: "Habilitado", render: (p) => <div onClick={(e) => e.stopPropagation()}><Switch checked={p.active} disabled={!gestiona || !editable} label={`Habilitar ${p.variant_name}`} onChange={(v) => activar(p, v)} /></div> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader code={r.datos ? `${r.datos.contract.number} · ${r.datos.point_name}` : undefined}
        description="Solo se entregan al punto los productos habilitados en su contrato, al precio al punto. El máximo evita sobrestock: superarlo pide un permiso y un motivo."
        actions={<>
          {r.datos && <StatusBadge status={r.datos.contract.status} labels={ESTADO_CONTRATO} />}
          {gestiona && editable && <Button variant="primary" icon={Plus} disabled={!op} onClick={() => setForm("nuevo")}>Agregar producto</Button>}
        </>} />
      {r.datos && !editable && <Alert tone="info">Este contrato ya no está vigente: sus productos se muestran como referencia. <Link className="underline" href={`/m/csg/csg-03?punto=${r.datos.contract.point_id}`}>Ver contratos</Link></Alert>}
      <DataTable columns={columnas} rows={r.datos?.data ?? []} loading={r.cargando || contratos.cargando} error={r.error} empty="El contrato no tiene productos."
        onRowClick={gestiona && editable && permite("PUT", "/v1/csg/productos/x") ? (p) => setForm(p) : undefined}
        toolbar={<FiltroSelect label="Contrato" value={elegido} onChange={setContrato} ancho="sm:w-[300px]"
          options={(contratos.datos?.data ?? []).map((c) => ({ value: c.id, label: `${c.number} · ${c.point_name} (${ESTADO_CONTRATO[c.status]?.[0] ?? c.status})` }))} />} />
      {form && op && elegido && <FormProducto op={op} contratoId={elegido} fila={form === "nuevo" ? null : form} onClose={() => setForm(null)} onGuardado={() => { setForm(null); r.recargar(); }} />}
    </div>
  );
}
