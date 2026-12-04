"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Alert, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Select, StatusBadge, Textarea, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { Vacio, hoyLima, useDatos } from "@/modulos/del/comunes";
import { FACTURA, LINEA } from "@/modulos/del/tipos";

type Factura = {
  id: string; supplier_id: string; empresa: string; invoice_number: string; issue_date: string; period_from: string; period_to: string; amount: number;
  expected_amount: number; difference: number; status: string; shipments: number; conciliado_por: string | null; reconciled_at: string | null;
};
type Linea = { id: string; external_ref: string; billed_amount: number; expected_amount: number; match_status: string; estado: string; ruta: string | null; route_date: string | null };

/** Conciliación de terceros: factura contra envíos entregados o fallidos × tarifa vigente. */
export default function Conciliacion() {
  const { can } = useSesion();
  const { datos, error, cargando, recargar } = useDatos<{ data: Factura[]; tolerancia: number }>("/v1/del/facturas");
  const [nueva, setNueva] = useState(false);
  const [ver, setVer] = useState<string | null>(null);
  const [buscar, setBuscar] = useState("");
  const [estado, setEstado] = useState("");

  const todas = useMemo(() => datos?.data ?? [], [datos]);
  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return todas.filter((f) => {
      if (estado && f.status !== estado) return false;
      if (!q) return true;
      return `${f.invoice_number} ${f.empresa}`.toLowerCase().includes(q);
    });
  }, [todas, estado, buscar]);
  const pag = usePaginaLocal(filtradas, `${estado}|${buscar}`, 15);

  const totalFacturado = useMemo(() => todas.reduce((s, f) => s + f.amount, 0), [todas]);
  const totalEsperado = useMemo(() => todas.reduce((s, f) => s + f.expected_amount, 0), [todas]);
  const totalDif = totalFacturado - totalEsperado;
  const observadas = useMemo(() => todas.filter((f) => f.status !== "RECONCILED").length, [todas]);

  const cols: Column<Factura>[] = [
    {
      key: "factura",
      header: "Factura / Empresa",
      render: (f) => (
        <div>
          <span className="font-semibold text-ink">{f.invoice_number}</span>
          <span className="block text-[12px] text-muted">{f.empresa}</span>
        </div>
      ),
    },
    { key: "periodo", header: "Período", render: (f) => `${fecha(f.period_from)} al ${fecha(f.period_to)}` },
    { key: "envios", header: "Envíos", align: "right", render: (f) => String(f.shipments) },
    { key: "facturado", header: "Facturado", align: "right", render: (f) => <span className="font-medium text-ink">{soles(f.amount)}</span> },
    { key: "esperado", header: "Esperado", align: "right", render: (f) => soles(f.expected_amount) },
    { key: "dif", header: "Diferencia", align: "right", render: (f) => <span className={Math.abs(f.difference) > (datos?.tolerancia ?? 2) ? "font-semibold text-warn" : "text-ok"}>{soles(f.difference)}</span> },
    { key: "estado", header: "Estado", render: (f) => <StatusBadge status={f.status} labels={FACTURA} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Registra la factura de la empresa de delivery: se compara con sus envíos del período por la tarifa vigente. Queda conciliada si la diferencia no pasa la tolerancia; si no, observada."
        actions={can("del.carrier_invoice.reconcile") && <Button variant="primary" icon={Plus} onClick={() => setNueva(true)}>Conciliar factura</Button>} />
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Facturas" valor={String(todas.length)} detalle={observadas > 0 ? `${observadas} observada(s)` : "Todas conciliadas"} destacada />
        <Cifra titulo="Total facturado" valor={soles(totalFacturado)} />
        <Cifra titulo="Total esperado" valor={soles(totalEsperado)} />
        <Cifra titulo="Diferencia neta" valor={soles(totalDif)} tono={Math.abs(totalDif) <= (datos?.tolerancia ?? 2) ? "ok" : "warn"} detalle={`Tolerancia ${soles(datos?.tolerancia ?? 2)}`} />
      </div>

      <DataTable
        rows={pag.filas}
        rowKey={(f) => f.id}
        columns={cols}
        loading={cargando}
        empty="Aún no hay facturas conciliadas."
        pagination={pag.props}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar N.º de factura o empresa..." }}
        toolbar={
          <FiltroSelect
            etiqueta="Estado"
            value={estado}
            onChange={setEstado}
            todos="Todos"
            options={Object.entries(FACTURA).map(([k, [label]]) => ({ value: k, label }))}
          />
        }
        onRowClick={(f) => setVer(f.id)}
      />

      {nueva && <Nueva tolerancia={datos?.tolerancia ?? 2} onClose={() => setNueva(false)} onListo={(id) => { setNueva(false); recargar(); setVer(id); }} />}
      {ver && <Ver id={ver} onClose={() => setVer(null)} />}
    </div>
  );
}

function Nueva({ tolerancia, onClose, onListo }: { tolerancia: number; onClose: () => void; onListo: (id: string) => void }) {
  const empresas = useDatos<{ data: { id: string; trade_name: string | null; legal_name: string }[] }>("/v1/del/empresas");
  const hoy = hoyLima();
  const [d, setD] = useState({ supplier_id: "", invoice_number: "", issue_date: hoy, period_from: `${hoy.slice(0, 7)}-01`, period_to: hoy, amount: "", lineas: "" });
  const previa = useDatos<{ total: number; envios: number }>(d.supplier_id && d.period_from && d.period_to ? `/v1/del/facturas/envios?supplier_id=${d.supplier_id}&period_from=${d.period_from}&period_to=${d.period_to}` : null);
  const [ocupado, setOcupado] = useState(false);
  const lineas = d.lineas.split("\n").map((l) => l.split(/[;,\t]/).map((x) => x.trim())).filter((x) => x[0]).map(([ref, monto]) => ({ ref, amount: Number((monto ?? "0").replace(",", ".")) || 0 }));
  const dif = d.amount !== "" && previa.datos ? Number(d.amount) - previa.datos.total : null;
  return (
    <Modal open onClose={onClose} title="Conciliar factura" size="lg" footer={
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={ocupado} disabled={!d.supplier_id || !d.invoice_number.trim() || d.amount === ""} onClick={async () => {
          setOcupado(true);
          try {
            const f = await api<{ id: string; status: string }>("/v1/del/facturas", { method: "POST", body: { supplier_id: d.supplier_id, invoice_number: d.invoice_number, issue_date: d.issue_date,
              period_from: d.period_from, period_to: d.period_to, amount: Number(d.amount), lines: lineas.length ? lineas : null } });
            toast.ok(f.status === "RECONCILED" ? "Factura conciliada." : "Factura observada: revisa las diferencias.");
            onListo(f.id);
          } catch (x) { toast.error(mensajeDe(x)); } finally { setOcupado(false); }
        }}>Conciliar</Button>
      </>
    }>
      <div className="space-y-3">
        <Field label="Empresa" required>
          <Select value={d.supplier_id} onChange={(e) => setD({ ...d, supplier_id: e.target.value })} placeholder="Elige la empresa"
            options={(empresas.datos?.data ?? []).map((e) => ({ value: e.id, label: e.trade_name ?? e.legal_name }))} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="N.º de factura" required><Input value={d.invoice_number} onChange={(e) => setD({ ...d, invoice_number: e.target.value.toUpperCase() })} placeholder="F001-000123" /></Field>
          <Field label="Emisión"><Input type="date" value={d.issue_date} onChange={(e) => setD({ ...d, issue_date: e.target.value })} /></Field>
          <Field label="Período desde" required><Input type="date" value={d.period_from} onChange={(e) => setD({ ...d, period_from: e.target.value })} /></Field>
          <Field label="Período hasta" required><Input type="date" value={d.period_to} onChange={(e) => setD({ ...d, period_to: e.target.value })} /></Field>
          <Field label="Importe facturado (S/)" required><Input type="number" inputMode="decimal" min={0} step="0.01" value={d.amount} onChange={(e) => setD({ ...d, amount: e.target.value })} /></Field>
        </div>
        {previa.datos && (
          <div className="grid grid-cols-2 gap-3">
            <Cifra titulo="Esperado" valor={soles(previa.datos.total)} detalle={`${previa.datos.envios} envío(s) × tarifa`} />
            <Cifra titulo="Diferencia" valor={dif === null ? "—" : soles(dif)} tono={dif === null ? undefined : Math.abs(dif) <= tolerancia ? "ok" : "warn"} detalle={`Tolerancia ${soles(tolerancia)}`} />
          </div>
        )}
        <Field label="Detalle de la factura (opcional)" hint="Una línea por envío: número de pedido y monto, separados por coma o punto y coma.">
          <Textarea rows={5} value={d.lineas} onChange={(e) => setD({ ...d, lineas: e.target.value })} placeholder={"DG-26-000123; 9\nDG-26-000124; 9"} />
        </Field>
      </div>
    </Modal>
  );
}

function Ver({ id, onClose }: { id: string; onClose: () => void }) {
  const { datos } = useDatos<{ factura: Factura; lineas: Linea[] }>(`/v1/del/facturas/${id}`);
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState("");
  const lineas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.lineas ?? []).filter((l) => {
      if (filtro && l.match_status !== filtro) return false;
      if (!q) return true;
      return `${l.external_ref} ${l.ruta ?? ""}`.toLowerCase().includes(q);
    });
  }, [datos, filtro, buscar]);
  const pag = usePaginaLocal(lineas, `${id}|${filtro}|${buscar}`, 10);

  const cols: Column<Linea>[] = [
    { key: "ref", header: "Referencia / Pedido", render: (l) => <span className="font-medium text-ink">{l.external_ref}</span> },
    { key: "ruta", header: "Ruta / Fecha", render: (l) => l.ruta ? `${l.ruta} · ${fecha(l.route_date)}` : <span className="text-muted">Sin envío registrado</span> },
    { key: "facturado", header: "Facturado", align: "right", render: (l) => soles(l.billed_amount) },
    { key: "esperado", header: "Esperado", align: "right", render: (l) => soles(l.expected_amount) },
    { key: "estado", header: "Cruce", render: (l) => <StatusBadge status={l.match_status} labels={LINEA} /> },
  ];

  return (
    <Modal open onClose={onClose} title={datos ? `Factura ${datos.factura.invoice_number}` : "Factura"} size="lg">
      {!datos ? <Vacio>Cargando…</Vacio> : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Cifra titulo="Facturado" valor={soles(datos.factura.amount)} />
            <Cifra titulo="Esperado" valor={soles(datos.factura.expected_amount)} />
            <Cifra titulo="Diferencia" valor={soles(datos.factura.difference)} tono={datos.factura.status === "RECONCILED" ? "ok" : "warn"} />
          </div>
          <DataTable
            rows={pag.filas}
            rowKey={(l) => l.id}
            columns={cols}
            empty="Sin líneas registradas."
            pagination={pag.props}
            search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido o ruta..." }}
            toolbar={
              <FiltroSelect
                etiqueta="Cruce"
                value={filtro}
                onChange={setFiltro}
                todos="Todos"
                options={Object.entries(LINEA).map(([k, [label]]) => ({ value: k, label }))}
              />
            }
          />
        </div>
      )}
    </Modal>
  );
}
