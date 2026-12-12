"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, Download, ListChecks, RotateCcw } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, Modal, PageHeader, Select, Textarea, toast } from "@/components/ui";
import { api, apiDescargar, mensajeDe, type Pagina } from "@/lib/api";
import { usePagina } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { fechaHora, numero, porcentaje, soles } from "@/lib/formato";
import { CabeceraPaso, ESTADOS_IMPORTACION } from "@/modulos/onb/comun";

type LoteEjecucion = {
  n: number;
  rows: number;
  imported: number;
  skipped: number;
  failed: number;
  status: string;
  error?: string | null;
};

type ResumenImp = {
  id: string;
  import_type: string;
  type_label: string;
  file_name: string;
  status: string;
  total_rows: number;
  imported_rows: number;
  skipped_rows: number;
  error_rows: number;
  batches: LoteEjecucion[];
  started_at: string | null;
  finished_at: string | null;
  reverted_at: string | null;
  reverted_by: string | null;
  revert_reason: string | null;
  created_at: string;
};

type DetalleImp = {
  import: ResumenImp;
  stock_summary: {
    total_lots: number;
    quarantine_lots: number;
    released_lots: number;
    inventory_value: number;
  } | null;
};

function ContenidoOnb13() {
  const sp = useSearchParams();
  const { permite } = useSesion();
  const impParam = sp.get("imp") || "";

  const [lista, setLista] = useState<ResumenImp[]>([]);
  const [impId, setImpId] = useState(impParam);
  const [detalle, setDetalle] = useState<DetalleImp | null>(null);
  const [cargando, setCargando] = useState(true);
  const [liberando, setLiberando] = useState(false);

  const [modalRevertir, setModalRevertir] = useState(false);
  const [verCreado, setVerCreado] = useState(false);
  const [motivoReversion, setMotivoReversion] = useState("");
  const [revirtiendo, setRevirtiendo] = useState(false);

  function cargarLista(preferId?: string) {
    api<{ imports: ResumenImp[] }>("/v1/onb/importaciones")
      .then((r) => {
        setLista(r.imports);
        const target = preferId || impId || r.imports[0]?.id || "";
        if (target) {
          setImpId(target);
          cargarDetalle(target);
        } else {
          setCargando(false);
        }
      })
      .catch((e) => {
        toast.error(mensajeDe(e));
        setCargando(false);
      });
  }

  function cargarDetalle(id: string) {
    setCargando(true);
    api<DetalleImp>(`/v1/onb/importaciones/${id}`)
      .then(setDetalle)
      .catch((e) => toast.error(mensajeDe(e)))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargarLista(impParam);
  }, [impParam]);

  async function bajarErrores() {
    if (!detalle) return;
    try {
      // Excel gerencial con la columna de errores (nunca CSV plano).
      await apiDescargar(`/v1/onb/importaciones/${detalle.import.id}/errores`, "errores-importacion.xlsx");
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  async function liberarStock() {
    if (!detalle) return;
    setLiberando(true);
    try {
      const r = await api<DetalleImp & { released_lots: number }>(`/v1/onb/importaciones/${detalle.import.id}/liberar-stock`, {
        method: "POST",
      });
      setDetalle(r);
      toast.ok(`${r.released_lots} lotes liberados por Calidad.`);
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setLiberando(false);
    }
  }

  async function revertir(e: React.FormEvent) {
    e.preventDefault();
    if (!detalle) return;
    setRevirtiendo(true);
    try {
      const r = await api<DetalleImp>(`/v1/onb/importaciones/${detalle.import.id}/revertir`, {
        method: "POST",
        body: { reason: motivoReversion },
      });
      setDetalle(r);
      setModalRevertir(false);
      setMotivoReversion("");
      toast.ok("Importación revertida: puedes volver a subir el archivo.");
    } catch (err) {
      toast.error(mensajeDe(err));
    } finally {
      setRevirtiendo(false);
    }
  }

  const imp = detalle?.import;
  const tot = Math.max(1, imp?.total_rows ?? 1);
  const pct = imp ? Math.round(((imp.imported_rows + (imp.skipped_rows || 0)) / tot) * 100) : 0;
  const stStock = detalle?.stock_summary;

  return (
    <div className="space-y-5">
      <PageHeader
        description="Avance por lotes de 500 filas en transacción: importadas, omitidas y fallidas, liberación del stock inicial y reversión."
        actions={
          <Link
            href="/m/onb/onb-11"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium hover:bg-surface-2"
          >
            Nueva importación
          </Link>
        }
      />
      <CabeceraPaso />

      {lista.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
          <label className="text-[13px] font-medium text-muted">Importación:</label>
          <Select
            value={impId}
            onChange={(e) => {
              setImpId(e.target.value);
              cargarDetalle(e.target.value);
            }}
            className="max-w-xl flex-1"
          >
            {lista.map((i) => (
              <option key={i.id} value={i.id}>
                {fechaHora(i.created_at)} · {i.type_label} · {i.file_name} ({ESTADOS_IMPORTACION[i.status]?.label ?? i.status})
              </option>
            ))}
          </Select>
        </div>
      )}

      {imp && !["COMPLETED", "CANCELLED", "IMPORTING"].includes(imp.status) && (
        <Alert tone="warn" title="Importación aún sin ejecutar">
          La importación está en estado {(ESTADOS_IMPORTACION[imp.status]?.label ?? imp.status).toLowerCase()}: revísala y ejecútala en{" "}
          <Link href={`/m/onb/onb-12?imp=${imp.id}`} className="font-semibold underline">
            Validación de importación
          </Link>
          .
        </Alert>
      )}

      {imp && ["COMPLETED", "CANCELLED", "IMPORTING"].includes(imp.status) && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Cifra titulo="Importadas" valor={numero(imp.imported_rows)} tono="ok" />
            <Cifra
              titulo="Omitidas (duplicados)"
              valor={numero(imp.skipped_rows || 0)}
              tono={imp.skipped_rows > 0 ? "warn" : undefined}
            />
            <Cifra titulo="Fallidas" valor={numero(imp.error_rows)} tono={imp.error_rows > 0 ? "bad" : undefined} />
            <Cifra titulo="Lotes procesados" valor={String(imp.batches?.length ?? 0)} detalle="de 500 filas" />
          </div>

          <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
            <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-ok transition-[width]" style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            <div className="mt-1.5 text-[12.5px] text-muted">
              {porcentaje(pct, 0)} de las filas procesadas · {fechaHora(imp.started_at)} → {fechaHora(imp.finished_at)}
            </div>
          </div>

          {imp.status === "CANCELLED" && (
            <Alert tone="warn" title="Importación revertida o cancelada">
              {imp.reverted_at ? `Revertida el ${fechaHora(imp.reverted_at)} por ${imp.reverted_by || ""}: ` : "Cancelada: "}
              {imp.revert_reason || "—"}
            </Alert>
          )}

          {stStock && (
            <div className="space-y-3 rounded-xl border border-line bg-surface p-5 shadow-card">
              <div className="grid gap-3 sm:grid-cols-2">
                <Cifra
                  titulo="Valor del inventario inicial"
                  valor={soles(stStock.inventory_value)}
                  detalle="Σ cantidad × costo unitario del archivo"
                />
                <Cifra
                  titulo="Lotes en cuarentena"
                  valor={`${stStock.quarantine_lots} de ${stStock.total_lots}`}
                  detalle="Esperando liberación de Calidad"
                  tono={stStock.quarantine_lots > 0 ? "warn" : "ok"}
                />
              </div>
              {stStock.quarantine_lots > 0 && imp.status === "COMPLETED" && permite("POST", `/v1/onb/importaciones/${imp.id}/liberar-stock`) && (
                <div>
                  <Button icon={CheckCircle2} loading={liberando} onClick={liberarStock}>
                    Liberar {stStock.quarantine_lots} lotes (Calidad)
                  </Button>
                </div>
              )}
            </div>
          )}

          <DataTable<LoteEjecucion>
            rows={imp.batches ?? []}
            rowKey={(r) => String(r.n)}
            empty="Sin lotes registrados."
            columns={[
              { key: "n", header: "Lote", align: "right", render: (r) => r.n },
              { key: "rows", header: "Filas", align: "right", render: (r) => numero(r.rows) },
              { key: "imported", header: "Importadas", align: "right", render: (r) => numero(r.imported) },
              { key: "skipped", header: "Omitidas", align: "right", render: (r) => numero(r.skipped) },
              { key: "failed", header: "Fallidas", align: "right", render: (r) => numero(r.failed) },
              {
                key: "status",
                header: "Resultado",
                render: (r) => (
                  <Badge tone={r.status === "OK" ? "ok" : "bad"}>{r.status === "OK" ? "Confirmado" : "Revertido"}</Badge>
                ),
              },
              { key: "error", header: "Detalle", render: (r) => r.error || "—" },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" icon={ListChecks} disabled={imp.imported_rows === 0} onClick={() => setVerCreado(true)}>
              Ver lo creado ({numero(imp.imported_rows)})
            </Button>
            <Button variant="secondary" icon={Download} disabled={imp.error_rows === 0} onClick={bajarErrores}>
              Descargar Excel con errores
            </Button>
            {imp.status === "COMPLETED" && (
              <Button variant="danger" icon={RotateCcw} onClick={() => setModalRevertir(true)}>
                Revertir importación
              </Button>
            )}
          </div>
        </>
      )}

      {verCreado && detalle && <LoCreado id={detalle.import.id} archivo={detalle.import.file_name} onClose={() => setVerCreado(false)} />}

      <Modal open={modalRevertir} onClose={() => setModalRevertir(false)} title="Revertir importación">
        <form onSubmit={revertir} className="space-y-4">
          <Field label="Motivo de la reversión" required>
            <Textarea
              rows={3}
              value={motivoReversion}
              onChange={(e) => setMotivoReversion(e.target.value)}
              placeholder="Indica por qué se revierte la importación…"
              required
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalRevertir(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger" loading={revirtiendo}>
              Revertir
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

type Creado = { fila: number; tabla: string; tabla_nombre: string; id: string; nombre: string };

/** ONB-13 «Ver lo creado»: cada fila importada con el registro que creó (como el prototipo), con buscador y páginas. */
function LoCreado({ id, archivo, onClose }: { id: string; archivo: string; onClose: () => void }) {
  const [buscar, setBuscar] = useState("");
  const pag = usePagina(buscar, 20);
  const [datos, setDatos] = useState<Pagina<Creado> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(buscar.trim() ? { search: buscar.trim() } : {}).toString();
    const t = setTimeout(() => api<Pagina<Creado>>(`/v1/onb/importaciones/${id}/creados?${q}${q ? "&" : ""}${pag.qs}`)
      .then((r) => { setDatos(r); setError(""); }).catch((e) => setError(mensajeDe(e))), buscar ? 300 : 0);
    return () => clearTimeout(t);
  }, [id, buscar, pag.qs]);
  return (
    <Modal open onClose={onClose} size="lg" title={`Creado por ${archivo}`} description="Cada fila importada y el registro que creó en tu empresa.">
      <DataTable rowKey={(c) => `${c.fila}|${c.id}`} rows={datos?.data ?? []} loading={!datos && !error} error={error} pagination={pag.props(datos)}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar por nombre, código o almacén…" }}
        empty={buscar ? "Nada con esa búsqueda." : "Esta importación no creó registros."}
        columns={[
          { key: "fila", header: "Fila", align: "right", render: (c) => numero(c.fila) },
          { key: "tabla_nombre", header: "Qué es", render: (c) => <Badge>{c.tabla_nombre}</Badge> },
          { key: "nombre", header: "Registro", cardTitle: true, render: (c) => <span className="text-ink">{c.nombre}</span> },
        ]} />
    </Modal>
  );
}

export default function Onb13ImportarEjecucionPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-surface-2" />}>
      <ContenidoOnb13 />
    </Suspense>
  );
}
