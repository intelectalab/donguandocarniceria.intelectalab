"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Ban, Check, Download, Hourglass, Loader2, PackageCheck } from "lucide-react";
import { Alert, Button, Cifra, DataTable, DetailList, FiltroFecha, FiltroSelect, Modal, PageHeader, StatusBadge, buttonClass, confirmAction, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora, numero } from "@/lib/formato";
import { usePagina, type Pagina } from "@/lib/paginas";
import { ESTADOS_COPIA, descargarCopia, tamano, type Copia } from "@/modulos/rsp/comun";

type Lista = Pagina<Copia> & {
  cifras: { por_aprobar: number; preparando: number; listas: number; descargadas: number }; estados: Record<string, string>; horas_enlace: number;
};
type Ficha = Copia & {
  descargas_detalle: { at: string; by: string }[]; tablas: number; archivos: number; archivos_fuera: number; reject_reason: string | null; rejected_by: string | null;
};

/** Copias descargadas: el historial de las copias completas, quién las pidió, aprobó y descargó. */
function Copias() {
  const params = useSearchParams();
  const [f, setF] = useState({ estado: params.get("estado") ?? "", desde: "", hasta: "", search: "" });
  const [buscar, setBuscar] = useState("");
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const pag = usePagina(JSON.stringify(f));

  useEffect(() => {
    const t = setTimeout(() => setF((x) => (x.search === buscar.trim() ? x : { ...x, search: buscar.trim() })), 400);
    return () => clearTimeout(t);
  }, [buscar]);

  const cargar = useCallback(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    api<Lista>(`/v1/rsp/copias?${q}&${pag.qs}`).then((r) => { setLista(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [f, pag.qs]);
  useEffect(() => cargar(), [cargar]);

  // Mientras alguna se prepara, se vuelve a mirar cada 15 segundos.
  const preparando = Boolean(lista?.data.some((x) => x.status === "GENERATING"));
  useEffect(() => {
    if (!preparando) return;
    const t = setInterval(cargar, 15000);
    return () => clearInterval(t);
  }, [preparando, cargar]);

  const columnas: Column<Copia>[] = [
    { key: "number", sortable: true, header: "N.º", cardTitle: true, render: (x) => <span className="font-mono font-semibold whitespace-nowrap text-ink">{x.number}</span> },
    { key: "requested_at", sortable: true, header: "Pedida", render: (x) => <span className="whitespace-nowrap">{fechaHora(x.requested_at)}</span> },
    { key: "requested_by", sortable: true, header: "Pedida por", render: (x) => x.requested_by },
    { key: "approved_by", header: "Aprobada por", hideOnMobile: true, render: (x) => x.approved_by ?? <span className="text-muted">—</span> },
    { key: "reason", header: "Motivo", hideOnMobile: true, render: (x) => <span className="text-[12.5px]">{x.reason}</span> },
    { key: "size_bytes", sortable: true, header: "Tamaño", align: "right", render: (x) => tamano(x.size_bytes) },
    { key: "descargas", header: "Descargas", align: "right", render: (x) => numero(x.descargas) },
    { key: "status", sortable: true, header: "Estado", render: (x) => (
      <span className="inline-flex items-center gap-1.5">
        {x.status === "GENERATING" && <Loader2 size={13} className="animate-spin text-info" aria-hidden="true" />}
        <StatusBadge status={x.status} labels={ESTADOS_COPIA} />
      </span>
    ) },
    { key: "acciones", header: "", align: "right", render: (x) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        {x.puede_aprobar && <Button size="sm" variant="primary" icon={Check} onClick={() => setAbierta(x.id)}>Revisar</Button>}
        {x.puede_descargar && <Button size="sm" icon={Download} onClick={() => descargarCopia(x)}>Descargar</Button>}
      </div>
    ) },
  ];

  const c = lista?.cifras;
  const hayFiltro = Boolean(f.search || f.estado || f.desde || f.hasta);
  return (
    <div className="grid gap-5">
      <PageHeader description={`Cada copia completa de los datos: quién la pidió, quién la aprobó, cuándo se descargó y su huella. El enlace dura ${lista?.horas_enlace ?? 24} horas; después el archivo se borra del servidor y el registro queda aquí.`}
        actions={<Link href="/respaldos" className={buttonClass("secondary")}><ArrowLeft size={16} /> Respaldos</Link>} />
      {c && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Cifra titulo="Por aprobar" valor={numero(c.por_aprobar)} icono={Hourglass} destacada tono={c.por_aprobar ? "warn" : undefined} />
          <Cifra titulo="Preparando" valor={numero(c.preparando)} icono={Loader2} />
          <Cifra titulo="Listas para descargar" valor={numero(c.listas)} icono={Download} tono={c.listas ? "ok" : undefined} />
          <Cifra titulo="Descargadas" valor={numero(c.descargadas)} icono={PackageCheck} detalle="Al menos una vez" />
        </div>
      )}
      <DataTable {...pag.orden} columns={columnas} rows={lista?.data ?? []} pagination={pag.props(lista)} loading={!lista && !error} error={error} onRetry={cargar}
        onRowClick={(x) => setAbierta(x.id)} empty={hayFiltro ? "Ninguna copia coincide con la búsqueda o los filtros." : "Todavía no se pidió ninguna copia completa."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar número, persona o motivo…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Estado" ancho={190} value={f.estado} onChange={(v) => setF({ ...f, estado: v })} options={Object.entries(lista?.estados ?? {}).map(([value, label]) => ({ value, label }))} />
          <FiltroFecha etiqueta="Desde" value={f.desde} max={f.hasta || undefined} onChange={(v) => setF({ ...f, desde: v })} />
          <FiltroFecha etiqueta="Hasta" value={f.hasta} min={f.desde || undefined} onChange={(v) => setF({ ...f, hasta: v })} />
        </>} />
      {abierta && <FichaCopia id={abierta} horas={lista?.horas_enlace ?? 24} onClose={() => setAbierta(null)} onCambio={() => { setAbierta(null); cargar(); }} />}
    </div>
  );
}

function FichaCopia({ id, horas, onClose, onCambio }: { id: string; horas: number; onClose: () => void; onCambio: () => void }) {
  const [x, setX] = useState<Ficha | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let vivo = true;
    api<Ficha>(`/v1/rsp/copias/${id}`).then((r) => vivo && setX(r)).catch((e) => vivo && setError(mensajeDe(e)));
    return () => { vivo = false; };
  }, [id]);

  async function resolver(aprobar: boolean) {
    if (!x) return;
    const r = await confirmAction(aprobar
      ? { title: `¿Aprobar ${x.number}?`, confirmLabel: "Aprobar", message: `Se prepara la copia completa de los datos de la empresa, con datos personales, y ${x.requested_by} podrá descargarla durante ${horas} horas. Motivo: ${x.reason}` }
      : { title: `¿Rechazar ${x.number}?`, confirmLabel: "Rechazar", danger: true, message: "Se avisa a quien la pidió con tu motivo.", reason: { min: 10, label: "Motivo del rechazo" } });
    if (!r) return;
    try {
      await api(`/v1/rsp/copias/${x.id}/${aprobar ? "aprobar" : "rechazar"}`, { method: "POST", body: aprobar ? undefined : { motivo: r.reason } });
      toast.ok(aprobar ? `${x.number} aprobada: se está preparando` : `${x.number} rechazada`);
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={x ? `Copia completa ${x.number}` : "Copia completa"}
      footer={x ? (
        <>
          {x.puede_aprobar && <Button variant="ghost" icon={Ban} onClick={() => resolver(false)}>Rechazar</Button>}
          {x.puede_aprobar && <Button variant="primary" icon={Check} onClick={() => resolver(true)}>Aprobar</Button>}
          {x.puede_descargar && <Button variant="primary" icon={Download} onClick={() => descargarCopia(x)}>Descargar</Button>}
        </>
      ) : undefined}>
      {error && <Alert tone="bad">{error}</Alert>}
      {x && (
        <div className="grid gap-4">
          {x.status === "PENDING_APPROVAL" && x.mia && <Alert tone="info">Quien pide la copia no la aprueba: espera a que la apruebe otra persona con permiso de aprobar exportaciones.</Alert>}
          {x.status === "GENERATING" && <Alert tone="info">Se está preparando. Te llega un aviso cuando esté lista.</Alert>}
          {x.status === "FAILED" && <Alert tone="bad">No se pudo preparar. Pide otra copia; si vuelve a pasar, avisa a soporte.</Alert>}
          <DetailList items={[
            { label: "Estado", value: <StatusBadge status={x.status} labels={ESTADOS_COPIA} /> },
            { label: "Motivo", value: x.reason },
            { label: "Pedida por", value: `${x.requested_by} · ${fechaHora(x.requested_at)}` },
            { label: "Aprobada por", value: x.approved_by ? `${x.approved_by} · ${fechaHora(x.approved_at!)}` : "—" },
            ...(x.reject_reason ? [{ label: "Rechazo", value: `${x.rejected_by ?? ""}: ${x.reject_reason}` }] : []),
            ...(x.tablas ? [{ label: "Contenido", value: `${numero(x.tablas)} tablas · ${numero(x.filas)} filas · ${numero(x.archivos)} archivos adjuntos${x.archivos_fuera ? ` (${numero(x.archivos_fuera)} no incluidos)` : ""}` }] : []),
            { label: "Tamaño", value: tamano(x.size_bytes) },
            { label: "Enlace hasta", value: x.link_expires_at ? fechaHora(x.link_expires_at) : "—" },
            ...(x.sha256 ? [{ label: "Huella SHA-256", value: <span className="font-mono text-[11.5px] break-all">{x.sha256}</span> }] : []),
            { label: "Descargas", value: x.descargas_detalle.length ? x.descargas_detalle.map((d) => `${d.by} · ${fechaHora(d.at)}`).join("; ") : "Ninguna" },
          ]} />
        </div>
      )}
    </Modal>
  );
}

export default function Page() {
  return <Suspense><Copias /></Suspense>;
}
