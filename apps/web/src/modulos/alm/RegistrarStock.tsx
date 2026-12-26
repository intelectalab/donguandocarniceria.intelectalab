"use client";

import { useState } from "react";
import { Save, Store } from "lucide-react";
import { Alert, Badge, Button, DataTable, Input, Switch, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { useSesion } from "@/lib/sesion";
import { useListado } from "@/lib/useListado";
import { Cant, FiltroSelect, qs, useDatos } from "@/modulos/alm/comunes";
import { unidad, type Num } from "@/modulos/alm/tipos";

type Local = { id: string; nombre: string; stock_control: boolean; almacen: { id: string; name: string } | null; tiene_stock: boolean };
type Producto = { id: string; variant_id: string; sku: string; name: string; sale_mode: string; brand_name: string | null; requires_lot: boolean; actual: Num };

/**
 * Registrar stock sencillo: se elige el local y se escribe cuánto hay de cada producto (stock inicial o corrección).
 * Aquí también se elige si el local vende con control de stock o sin inventario (el que sacrifica y vende ahí mismo).
 */
export function RegistrarStock({ localInicial = "" }: { localInicial?: string }) {
  const { local: localSesion, permite } = useSesion();
  const [elegido, setElegido] = useState(localInicial);
  const pedido = elegido || (localSesion && localSesion !== "ALL" ? localSesion : "");
  const info = useDatos<{ locales: Local[]; establishment_id: string | null }>(`/v1/alm/stock-local${qs({ establishment_id: pedido, per_page: "1" })}`);
  const locales = info.datos?.locales ?? [];
  // Sin local elegido, el primero que todavía no registra stock (el que avisa el Inicio).
  const porDefecto = info.datos?.establishment_id ?? locales.find((l) => l.stock_control && !l.tiene_stock)?.id;
  const local = locales.find((l) => l.id === (pedido || porDefecto)) ?? null;
  const lista = useListado<Producto>("/v1/alm/stock-local", { porPagina: 50, filtros: { establishment_id: local?.id ?? "" } });
  const [conteo, setConteo] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const puedeRegistrar = permite("POST", "/v1/alm/stock-local");
  const puedeModo = permite("PUT", "/v1/alm/stock-local/control");

  const cambios = Object.entries(conteo).filter(([, v]) => v.trim() !== "" && Number(v) >= 0);
  const elegir = (id: string) => { setElegido(id); setConteo({}); };

  async function guardar() {
    if (!local) return;
    setGuardando(true);
    try {
      const r = await api<{ cambios: number; almacen: { name: string } }>("/v1/alm/stock-local", {
        method: "POST", body: { establishment_id: local.id, lines: cambios.map(([variant_id, qty]) => ({ variant_id, qty: Number(qty) })) },
      });
      toast.ok(r.cambios ? `Stock guardado en ${r.almacen.name}: ${r.cambios} producto(s)` : "No había cambios que guardar");
      setConteo({});
      lista.recargar();
      info.recargar();
    } catch (x) { toast.error(mensajeDe(x)); } finally { setGuardando(false); }
  }

  async function cambiarModo(controla: boolean) {
    if (!local) return;
    try {
      await api("/v1/alm/stock-local/control", { method: "PUT", body: { establishment_id: local.id, stock_control: controla } });
      toast.ok(controla ? `${local.nombre} vende con control de stock` : `${local.nombre} vende sin control de stock`);
      info.recargar();
      lista.recargar();
    } catch (x) { toast.error(mensajeDe(x)); }
  }

  const columnas: Column<Producto>[] = [
    { key: "name", header: "Producto", cardTitle: true, render: (p) => (
      <div className="min-w-[150px]"><p className="font-medium">{p.name}</p>
        <p className="font-mono text-[13.5px] text-muted">{p.sku}{p.brand_name ? ` · ${p.brand_name}` : ""}{p.requires_lot ? " · con lote" : ""}</p></div>
    ) },
    { key: "actual", header: "Hay ahora", align: "right", render: (p) => <Cant v={p.actual} modo={p.sale_mode} /> },
    { key: "conteo", header: "Cantidad que hay", align: "right", render: (p) => (
      <span onClick={(e) => e.stopPropagation()} className="inline-flex items-center justify-end gap-1.5">
        <Input type="number" inputMode="decimal" min="0" step={p.sale_mode === "KG" ? "0.001" : "1"} aria-label={`Cantidad de ${p.name}`}
          className="h-11 w-[110px] text-right tabular-nums" placeholder={String(Number(p.actual ?? 0))} disabled={!puedeRegistrar}
          value={conteo[p.variant_id] ?? ""} onChange={(e) => setConteo((c) => ({ ...c, [p.variant_id]: e.target.value }))} />
        <span className="w-6 text-[13.5px] text-muted">{unidad(p.sale_mode)}</span>
      </span>
    ) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted"><Store size={18} aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink">{local ? local.nombre : "Elige un local"}</p>
            <p className="text-[13px] text-muted">
              {!local ? "El stock se registra por local." : !local.stock_control ? "Vende sin control de stock: no revisa ni descuenta inventario."
                : local.almacen ? `Se registra en ${local.almacen.name}.` : "Aún no tiene almacén de venta: se crea al guardar."}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {locales.length > 1 && <FiltroSelect label="Local" value={local?.id ?? ""} onChange={elegir} options={locales.map((l) => ({ value: l.id, label: l.nombre }))} ancho="sm:w-[200px]" />}
          {local && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
              <span className="text-[13.5px] text-ink">Vender con control de stock</span>
              <Switch checked={local.stock_control} onChange={cambiarModo} label="Vender con control de stock" disabled={!puedeModo} />
            </div>
          )}
        </div>
      </div>

      {local && !local.stock_control ? (
        <Alert tone="info" title="Este local trabaja sin inventario">
          La caja y los pedidos venden sin revisar ni descontar stock, y no piden lote. Sirve, por ejemplo, para el local que sacrifica y vende ahí mismo.
          Si más adelante quieren llevar inventario, enciende «Vender con control de stock» y registra lo que hay.
        </Alert>
      ) : local && (
        <>
          {!local.tiene_stock && (
            <Alert tone="warn" title="Primer paso: registra lo que hay en el local">
              Mientras el local no tenga stock, la caja no deja cobrar («stock insuficiente»). Escribe cuánto hay de cada producto y guarda; lo que dejes vacío no cambia. El costo sale del costo estándar del producto.
            </Alert>
          )}
          <DataTable {...lista.tabla} columns={columnas} rowKey={(p) => p.id}
            search={{ ...lista.tabla.search, placeholder: "Buscar producto, SKU o código de barras" }}
            empty="No hay productos vendibles en tus marcas."
            toolbar={puedeRegistrar ? <Badge tone={cambios.length ? "warn" : undefined}>{cambios.length ? `${cambios.length} por guardar` : "Sin cambios"}</Badge> : undefined} />
          {puedeRegistrar && (
            <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 rounded-2xl border border-line bg-surface/95 p-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
              <p className="hidden text-[13px] text-muted sm:block">La cantidad que escribas reemplaza lo que hay. El costo sale del costo estándar del producto.</p>
              <Button variant="primary" icon={Save} loading={guardando} disabled={!cambios.length} onClick={guardar} className="h-12 sm:h-10">
                Guardar {cambios.length ? `${cambios.length} producto(s)` : "stock"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
