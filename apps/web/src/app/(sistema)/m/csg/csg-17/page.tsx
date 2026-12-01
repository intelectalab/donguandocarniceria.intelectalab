"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Boxes, PackageX, ShieldAlert } from "lucide-react";
import { Badge, DataTable, PageHeader, type Column } from "@/components/ui";
import { fecha, numero, soles } from "@/lib/formato";
import { Cifras, CifraLink, FiltroSelect, Sub, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import type { Opciones, StockLinea } from "@/modulos/csg/tipos";

const ALERTAS = [{ value: "RETIRAR", label: "Retirar en la visita" }, { value: "VENCIDO", label: "Vencido" }, { value: "RECALL", label: "Lote retirado" }];

/** CSG-17 Stock en puntos y vencimientos: lo nuestro en cada punto, por lote, con lo que hay que retirar. */
export default function StockPuntos() {
  const router = useRouter();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const r = useDatos<{ data: StockLinea[]; summary: { lots: number; value: number; expiring: number; recalled: number } }>("/v1/csg/stock");
  const [punto, setPunto] = useState("");
  const [alerta, setAlerta] = useState("");
  const dias = op?.params.withdraw_days ?? 3;
  const tipo = (s: StockLinea) => s.recalled ? "RECALL" : s.days_left !== null && s.days_left < 0 ? "VENCIDO" : s.days_left !== null && s.days_left <= dias ? "RETIRAR" : "";
  const filas = (r.datos?.data ?? []).filter((s) => (!punto || s.point_id === punto) && (!alerta || tipo(s) === alerta));
  const s = r.datos?.summary;

  const columnas: Column<StockLinea>[] = [
    { key: "point_name", header: "Punto", render: (x) => x.point_name },
    { key: "variant_name", header: "Producto", cardTitle: true, render: (x) => <div>{x.variant_name}<Sub>{x.sku} · lote {x.lot_code ?? "—"}</Sub></div> },
    { key: "qty", header: "Cantidad", align: "right", render: (x) => numero(x.qty) },
    { key: "expiry_date", header: "Vence", render: (x) => <div>{fecha(x.expiry_date)}<Sub>{x.days_left === null ? "" : x.days_left < 0 ? `hace ${-x.days_left} d` : `en ${x.days_left} d`}</Sub></div> },
    { key: "alerta", header: "Alerta", render: (x) => { const t = tipo(x); return t === "RECALL" ? <Badge tone="bad">Lote retirado: visita urgente</Badge> : t === "VENCIDO" ? <Badge tone="bad">Vencido</Badge> : t === "RETIRAR" ? <Badge tone="warn">Retirar</Badge> : <Badge tone="ok">En vida útil</Badge>; } },
    { key: "value", header: "Valor", align: "right", render: (x) => <div>{soles(x.value)}<Sub>costo {soles(x.cost)}</Sub></div> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description={`Lo que hay en los puntos es nuestro hasta que se vende. Se retira lo que vence en ${dias} días o menos y, de inmediato, todo lote que calidad haya retirado.`} />
      <Cifras>
        <CifraLink destacada titulo="Valor en puntos" valor={s ? soles(s.value) : undefined} detalle={s ? `${s.lots} lotes` : undefined} icono={Boxes} />
        <CifraLink titulo="Por retirar" valor={s ? numero(s.expiring) : undefined} detalle={`Vencen en ${dias} días o menos`} icono={AlertTriangle} tono={s?.expiring ? "warn" : "ok"} onClick={() => setAlerta("RETIRAR")} />
        <CifraLink titulo="Vencidos en el punto" valor={r.datos ? numero(r.datos.data.filter((x) => tipo(x) === "VENCIDO").length) : undefined} detalle="Retiro y merma" icono={PackageX} onClick={() => setAlerta("VENCIDO")} />
        <CifraLink titulo="Lotes retirados" valor={s ? numero(s.recalled) : undefined} detalle="Generan visita urgente" icono={ShieldAlert} tono={s?.recalled ? "bad" : "ok"} onClick={() => setAlerta("RECALL")} />
      </Cifras>
      <DataTable columns={columnas} rows={filas} rowKey={(x) => `${x.point_id}|${x.key}`} loading={r.cargando} error={r.error} empty="Sin stock con esos filtros." onRowClick={(x) => router.push(`/m/csg/csg-02?id=${x.point_id}`)}
        toolbar={<>
          <FiltroSelect label="Punto" value={punto} onChange={setPunto} options={(op?.points ?? []).map((p) => ({ value: p.id, label: p.point_name }))} ancho="sm:w-[220px]" />
          <FiltroSelect label="Alerta" value={alerta} onChange={setAlerta} options={ALERTAS} />
        </>} />
    </div>
  );
}
