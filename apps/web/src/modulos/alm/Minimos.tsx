"use client";

import { useState } from "react";
import { PackageMinus, Plus, Scale, TrendingDown } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, Input, Modal, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { numero } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { useListado } from "@/lib/useListado";
import { Cant, FiltroSelect, qs, useDatos, useOpciones } from "@/modulos/alm/comunes";
import { unidad, type Num, type Variante } from "@/modulos/alm/tipos";

type Fila = {
  id: string; establishment_id: string; establishment_name: string; variant_id: string; sku: string; variant_name: string; sale_mode: string;
  brand_name: string | null; disponible: Num; minimo: Num; fuente: "MANUAL" | "VENTA"; minimo_manual: Num | null; venta_diaria: Num;
  cobertura_dias: number | null; bajo: boolean; falta: Num;
};
type Resumen = { bajos: number; evaluados: number; manuales: number; dias_cobertura: number; dias_venta: number; lleva_inventario: boolean };
type Editando = { establishment_id: string; variant_id: string; nombre: string; sale_mode: string; actual: Num | null; sugerido?: Num };

/**
 * ALM-11 · Stock bajo mínimo. El mínimo de cada producto en un local es el que se fija aquí; si no hay, el sistema lo
 * calcula con la venta (lo vendido en 28 días alcanza para N días). Fijar o quitar exige alm.min.manage.
 */
export function Minimos() {
  const { local, permite } = useSesion();
  const op = useOpciones();
  const [ver, setVer] = useState<"bajos" | "todos">("bajos");
  const [localF, setLocalF] = useState("");
  const site = localF || (local && local !== "ALL" ? local : "");
  const lista = useListado<Fila>("/v1/alm/minimos", { filtros: { ver, establishment_id: site } });
  const resumen = useDatos<{ resumen: Resumen }>(`/v1/alm/minimos${qs({ establishment_id: site, per_page: "1" })}`);
  const r = resumen.datos?.resumen;
  const fija = permite("PUT", "/v1/alm/minimos");
  const [editando, setEditando] = useState<Editando | null>(null);
  const [nuevo, setNuevo] = useState(false);
  const recargar = () => { lista.recargar(); resumen.recargar(); };

  const columnas: Column<Fila>[] = [
    { key: "variant_name", header: "Producto", cardTitle: true, render: (f) => <div className="min-w-[160px]"><p className="font-medium">{f.variant_name}</p><p className="font-mono text-[13.5px] text-muted">{f.sku}{f.brand_name ? ` · ${f.brand_name}` : ""}</p></div> },
    { key: "establishment_name", header: "Local", render: (f) => f.establishment_name },
    { key: "disponible", header: "Disponible", align: "right", render: (f) => <span className={f.bajo ? "text-bad" : ""}><Cant v={f.disponible} modo={f.sale_mode} /></span> },
    { key: "minimo", header: "Mínimo", align: "right", render: (f) => (
      <div><Cant v={f.minimo} modo={f.sale_mode} /><p className="mt-0.5"><Badge tone={f.fuente === "MANUAL" ? "info" : undefined}>{f.fuente === "MANUAL" ? "Fijado" : "Por venta"}</Badge></p></div>
    ) },
    { key: "cobertura_dias", header: "Alcanza para", align: "right", render: (f) => f.cobertura_dias === null ? "—" : `${numero(f.cobertura_dias, 1)} día(s)` },
    { key: "falta", header: "Falta", align: "right", render: (f) => f.bajo ? <span className="font-semibold text-bad"><Cant v={f.falta} modo={f.sale_mode} /></span> : <span className="text-ok">Al día</span> },
    ...(fija ? [{ key: "acciones", header: "", align: "right", render: (f: Fila) => (
      <span onClick={(e) => e.stopPropagation()} className="inline-flex">
        <Button size="sm" icon={Scale} onClick={() => setEditando({ establishment_id: f.establishment_id, variant_id: f.variant_id, nombre: `${f.variant_name} · ${f.establishment_name}`, sale_mode: f.sale_mode, actual: f.minimo_manual, sugerido: f.fuente === "VENTA" ? f.minimo : undefined })}>
          {f.fuente === "MANUAL" ? "Cambiar mínimo" : "Fijar mínimo"}
        </Button>
      </span>
    ) }] as Column<Fila>[] : []),
  ];

  return (
    <div className="space-y-4">
      {r && !r.lleva_inventario && (
        <Alert tone="info" title="Aún no se registra stock en estos locales">
          Cuando empiecen las recepciones y las ventas con inventario, aquí aparecerán los productos que no alcanzan su mínimo. Ya puedes fijar mínimos.
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Bajo mínimo" valor={r ? String(r.bajos) : "…"} detalle={r ? `de ${r.evaluados} producto(s) evaluados` : undefined} icono={PackageMinus} tono={r && r.bajos > 0 ? "warn" : undefined} />
        <Cifra titulo="Mínimos fijados" valor={r ? String(r.manuales) : "…"} detalle="los que se fijaron a mano" icono={Scale} />
        <Cifra titulo="Mínimo por venta" valor={r ? `${numero(r.dias_cobertura, 0)} días` : "…"} detalle={r ? `de la venta promedio de ${r.dias_venta} días, si no hay mínimo fijado` : undefined} icono={TrendingDown} />
      </div>
      <DataTable {...lista.tabla} columns={columnas} rowKey={(f) => f.id}
        search={{ ...lista.tabla.search, placeholder: "Buscar producto o SKU" }}
        onRowClick={fija ? (f) => setEditando({ establishment_id: f.establishment_id, variant_id: f.variant_id, nombre: `${f.variant_name} · ${f.establishment_name}`, sale_mode: f.sale_mode, actual: f.minimo_manual, sugerido: f.fuente === "VENTA" ? f.minimo : undefined }) : undefined}
        toolbar={<>
          <FiltroSelect label="Mostrar" value={ver} onChange={(v) => setVer((v || "bajos") as "bajos" | "todos")} options={[{ value: "bajos", label: "Solo bajo mínimo" }, { value: "todos", label: "Todos los evaluados" }]} />
          <FiltroSelect label="Local" value={localF} onChange={setLocalF} options={(op?.establishments ?? []).map((e) => ({ value: e.id, label: e.short || e.name }))} />
          {fija && <Button icon={Plus} onClick={() => setNuevo(true)}>Fijar mínimo</Button>}
        </>}
        empty={ver === "bajos" ? "Ningún producto está bajo su mínimo." : "Todavía no hay productos con mínimo fijado ni con venta en los últimos días."} />
      {editando && <EditarMinimo e={editando} onCerrar={() => setEditando(null)} onGuardado={() => { setEditando(null); recargar(); }} />}
      {nuevo && <NuevoMinimo locales={op?.establishments ?? []} localInicial={site} onCerrar={() => setNuevo(false)}
        onElegido={(e) => { setNuevo(false); setEditando(e); }} />}
    </div>
  );
}

function EditarMinimo({ e, onCerrar, onGuardado }: { e: Editando; onCerrar: () => void; onGuardado: () => void }) {
  const [valor, setValor] = useState(e.actual !== null ? String(Number(e.actual)) : "");
  const [enviando, setEnviando] = useState(false);
  async function guardar(min: number | null) {
    setEnviando(true);
    try {
      await api("/v1/alm/minimos", { method: "PUT", body: { establishment_id: e.establishment_id, variant_id: e.variant_id, min_qty: min } });
      toast.ok(min === null ? "Mínimo quitado: vuelve a calcularse por la venta" : "Mínimo guardado");
      onGuardado();
    } catch (x) { toast.error(mensajeDe(x)); } finally { setEnviando(false); }
  }
  const n = Number(valor);
  const valido = valor !== "" && n > 0 && n <= 1_000_000;
  return (
    <Modal open onClose={onCerrar} size="sm" title="Stock mínimo" description={e.nombre}
      footer={<>
        {e.actual !== null && <Button variant="ghost" disabled={enviando} onClick={() => guardar(null)}>Quitar mínimo</Button>}
        <Button variant="primary" loading={enviando} disabled={!valido} onClick={() => guardar(n)}>Guardar</Button>
      </>}>
      <Field label={`Mínimo en ${unidad(e.sale_mode)}`} required
        hint={e.sugerido !== undefined ? `Por la venta, el sistema sugiere ${numero(e.sugerido, e.sale_mode === "KG" ? 3 : 0)} ${unidad(e.sale_mode)}. Lo que fijes aquí manda.` : "Cuando lo disponible baje de este número, el producto sale como bajo mínimo."}>
        <Input type="number" inputMode="decimal" min="0" step={e.sale_mode === "KG" ? "0.001" : "1"} value={valor} onChange={(x) => setValor(x.target.value)} autoFocus />
      </Field>
    </Modal>
  );
}

function NuevoMinimo({ locales, localInicial, onCerrar, onElegido }: {
  locales: { id: string; name: string; short: string }[]; localInicial: string; onCerrar: () => void; onElegido: (e: Editando) => void;
}) {
  const [local, setLocal] = useState(localInicial || (locales.length === 1 ? locales[0].id : ""));
  const [q, setQ] = useState("");
  const { datos, cargando } = useDatos<{ data: Variante[] }>(q.trim().length >= 2 ? `/v1/alm/variantes${qs({ q: q.trim() })}` : null);
  const nombreLocal = locales.find((l) => l.id === local);
  return (
    <Modal open onClose={onCerrar} size="md" title="Fijar mínimo" description="Elige el local y busca el producto.">
      <div className="space-y-3">
        <FiltroSelect label="Local" value={local} onChange={setLocal} options={locales.map((l) => ({ value: l.id, label: l.short || l.name }))} ancho="w-full" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre, SKU o código de barras" aria-label="Buscar producto" inputMode="search" />
        {cargando && <p className="text-[13px] text-muted">Buscando…</p>}
        {!local && <p className="text-[13px] text-warn">Elige primero el local.</p>}
        <ul className="divide-y divide-line rounded-xl border border-line">
          {(datos?.data ?? []).map((v) => (
            <li key={v.id}>
              <button type="button" disabled={!local} onClick={() => onElegido({ establishment_id: local, variant_id: v.id, nombre: `${v.name} · ${nombreLocal?.short || nombreLocal?.name || ""}`, sale_mode: v.sale_mode, actual: null })}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50">
                <span className="min-w-0"><span className="block truncate text-[14px] font-medium text-ink">{v.name}</span><span className="block font-mono text-[13.5px] text-muted">{v.sku}</span></span>
                <Plus size={16} className="shrink-0 text-muted" aria-hidden="true" />
              </button>
            </li>
          ))}
          {q.trim().length >= 2 && datos?.data.length === 0 && <li className="px-3 py-3 text-[13px] text-muted">Ningún producto coincide.</li>}
        </ul>
      </div>
    </Modal>
  );
}
