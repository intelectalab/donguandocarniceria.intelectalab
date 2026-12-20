"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bug, CheckCircle2, Copy, EyeOff, Globe, Mail, RefreshCw, RotateCcw, Search, Server, Settings2, Zap } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, StatusBadge, Textarea, toast, type Column, type Tone } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora } from "@/lib/formato";
import { usePagina } from "@/lib/paginas";

type ErrorFila = {
  id: string;
  source: "WEB" | "API";
  source_name: string;
  status: "OPEN" | "RESOLVED" | "IGNORED";
  status_name: string;
  request_id: string;
  message: string;
  exception_class: string | null;
  route: string | null;
  host: string | null;
  tenant_id: string | null;
  tenant_short: string | null;
  http_status: number | null;
  occurrences: number;
  first_seen_at: string;
  last_seen_at: string;
  last_notified_at: string | null;
  resolved_at: string | null;
  resolved_by_name: string | null;
  resolution_note: string | null;
};

type ErrorDetalle = ErrorFila & {
  user_agent: string | null;
  stack: string | null;
  context: Record<string, unknown>;
};

type Lista = {
  data: ErrorFila[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  cifras: { abiertos: number; web_abiertos: number; api_abiertos: number; ocurrencias_hoy: number };
  alertas: { correos: string[]; activo: boolean; cooldown_minutos: number };
};

const ESTADOS: Record<string, [string, Tone]> = {
  OPEN: ["Abierto", "bad"],
  RESOLVED: ["Resuelto", "ok"],
  IGNORED: ["Ignorado", "neutral"],
};

const ORIGEN_TONO: Record<string, Tone> = {
  WEB: "info",
  API: "warn",
};

/** Consola → Errores: registro centralizado de errores del navegador (Next.js) y la API (Laravel). */
export default function ErroresPlataformaPage() {
  return (
    <Suspense>
      <Contenido />
    </Suspense>
  );
}

function Contenido() {
  const router = useRouter();
  const abierto = useSearchParams().get("error");
  const [f, setF] = useState({ status: "OPEN", source: "", search: "" });
  const [buscar, setBuscar] = useState("");
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const pag = usePagina(JSON.stringify(f));

  useEffect(() => {
    const t = setTimeout(() => setF((prev) => (prev.search === buscar.trim() ? prev : { ...prev, search: buscar.trim() })), 250);
    return () => clearTimeout(t);
  }, [buscar]);

  const cargar = useCallback(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]);
    apiConsola<Lista>(`/errores?${q}&${pag.qs}`)
      .then((r) => {
        setLista(r);
        setError("");
      })
      .catch((e) => setError(mensajeDe(e)));
  }, [f, pag.qs]);

  useEffect(() => cargar(), [cargar]);

  const ver = (id: string | null) => router.replace(id ? `/consola/errores?error=${id}` : "/consola/errores", { scroll: false });

  const columnas: Column<ErrorFila>[] = [
    {
      key: "message",
      sortable: true,
      header: "Error",
      cardTitle: true,
      render: (e) => (
        <div className="min-w-0">
          <p className="line-clamp-2 font-semibold text-ink">{e.message}</p>
          <p className="truncate font-mono text-[12px] text-muted">
            {e.route ?? "/"}
            {e.host ? ` · ${e.host}` : ""}
            {e.tenant_short ? ` (${e.tenant_short})` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "source",
      sortable: true,
      header: "Origen",
      render: (e) => (
        <div className="flex items-center gap-1.5">
          <Badge tone={ORIGEN_TONO[e.source] ?? "neutral"}>{e.source_name}</Badge>
          {e.http_status ? <span className="font-mono text-[11.5px] text-muted">{e.http_status}</span> : null}
        </div>
      ),
    },
    {
      key: "occurrences",
      sortable: true,
      header: "Veces",
      align: "right",
      render: (e) => <span className="font-mono font-semibold text-ink">{e.occurrences}</span>,
    },
    {
      key: "last_seen_at",
      sortable: true,
      header: "Última vez",
      hideOnMobile: true,
      render: (e) => <span className="whitespace-nowrap">{fechaHora(e.last_seen_at)}</span>,
    },
    {
      key: "status",
      sortable: true,
      header: "Estado",
      render: (e) => <StatusBadge status={e.status} labels={ESTADOS} />,
    },
  ];

  const c = lista?.cifras;
  const alertas = lista?.alertas;

  return (
    <div className="grid gap-5">
      <PageHeader
        description="Errores capturados automáticamente desde el navegador (fallos de carga de chunks, excepciones en pantalla) y desde la API (errores 500). Los errores idénticos se agrupan para mantener el historial limpio."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button icon={RefreshCw} onClick={cargar}>Actualizar</Button>
            <Link href="/consola/parametros">
              <Button icon={Settings2}>Alertas por correo</Button>
            </Link>
          </div>
        }
      />

      {alertas && (
        <Alert tone={alertas.activo ? "ok" : "info"}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[13px]">
              <Mail size={15} className="shrink-0" />
              {alertas.activo ? (
                <>
                  Alertas por correo activas hacia <strong>{alertas.correos.join(", ")}</strong> (máximo 1 aviso cada {alertas.cooldown_minutos} min por error).
                </>
              ) : (
                <>
                  Alertas por correo desactivadas: los errores solo se guardan en esta consola y no llegan a ningún buzón. Cuando quieras recibir avisos en un correo dedicado, configúralo en{" "}
                  <Link href="/consola/parametros" className="font-semibold underline">
                    Parámetros de plataforma
                  </Link>{" "}
                  (<code className="font-mono text-[12px]">ops_error_alert_emails</code>).
                </>
              )}
            </span>
          </div>
        </Alert>
      )}

      {c && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Cifra titulo="Errores abiertos" valor={String(c.abiertos)} tono={c.abiertos ? "bad" : "ok"} icono={Bug} destacada={c.abiertos > 0} />
          <Cifra titulo="Web abiertos" valor={String(c.web_abiertos)} icono={Globe} />
          <Cifra titulo="API abiertos" valor={String(c.api_abiertos)} icono={Server} />
          <Cifra titulo="Ocurrencias hoy" valor={String(c.ocurrencias_hoy)} icono={Zap} />
        </div>
      )}

      <DataTable
        toolbar={
          <>
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-muted" />
              <Input
                aria-label="Buscar error"
                placeholder="Mensaje, ruta, dominio o identificador…"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                className="pl-9"
              />
            </div>
            <FiltroSelect
              etiqueta="Estado"
              ancho={150}
              value={f.status}
              onChange={(v) => setF({ ...f, status: v })}
              options={[
                { value: "OPEN", label: "Abiertos" },
                { value: "RESOLVED", label: "Resueltos" },
                { value: "IGNORED", label: "Ignorados" },
                { value: "TODOS", label: "Todos" },
              ]}
            />
            <FiltroSelect
              etiqueta="Origen"
              todos="todos"
              ancho={130}
              value={f.source}
              onChange={(v) => setF({ ...f, source: v })}
              options={[
                { value: "WEB", label: "Web" },
                { value: "API", label: "API" },
              ]}
            />
          </>
        }
        {...pag.orden}
        columns={columnas}
        rows={lista?.data ?? []}
        loading={!lista && !error}
        error={error}
        onRetry={cargar}
        onRowClick={(e) => ver(e.id)}
        pagination={pag.props(lista)}
        empty="No hay errores registrados con estos filtros."
      />

      {abierto && <DetalleErrorModal key={abierto} id={abierto} onClose={() => ver(null)} onCambio={cargar} />}
    </div>
  );
}

function DetalleErrorModal({ id, onClose, onCambio }: { id: string; onClose: () => void; onCambio: () => void }) {
  const yo = useUsuarioConsola();
  const [detalle, setDetalle] = useState<ErrorDetalle | null>(null);
  const [error, setError] = useState("");
  const [nota, setNota] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(() => {
    apiConsola<ErrorDetalle>(`/errores/${id}`)
      .then((d) => {
        setDetalle(d);
        setNota(d.resolution_note ?? "");
        setError("");
      })
      .catch((e) => setError(mensajeDe(e)));
  }, [id]);

  useEffect(() => cargar(), [cargar]);

  async function cambiarEstado(status: "OPEN" | "RESOLVED" | "IGNORED") {
    setGuardando(true);
    try {
      const actualizado = await apiConsola<ErrorDetalle>(`/errores/${id}/estado`, {
        method: "POST",
        body: { status, note: nota.trim() || null },
      });
      setDetalle(actualizado);
      toast.ok(status === "RESOLVED" ? "Error marcado como resuelto" : status === "IGNORED" ? "Error ignorado" : "Error reabierto");
      onCambio();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  }

  function copiar(texto: string) {
    navigator.clipboard?.writeText(texto).then(() => toast.ok("Identificador copiado")).catch(() => undefined);
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={detalle ? `Error ${detalle.source_name}` : "Detalle del error"}
      description={detalle?.route ?? undefined}
      footer={
        detalle && yo.puede["incident.manage"] ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {detalle.status !== "RESOLVED" && (
              <Button variant="primary" icon={CheckCircle2} loading={guardando} onClick={() => cambiarEstado("RESOLVED")}>
                Marcar resuelto
              </Button>
            )}
            {detalle.status !== "IGNORED" && (
              <Button icon={EyeOff} disabled={guardando} onClick={() => cambiarEstado("IGNORED")}>
                Ignorar
              </Button>
            )}
            {detalle.status !== "OPEN" && (
              <Button icon={RotateCcw} disabled={guardando} onClick={() => cambiarEstado("OPEN")}>
                Reabrir
              </Button>
            )}
            <Button onClick={onClose} disabled={guardando}>Cerrar</Button>
          </div>
        ) : (
          <Button onClick={onClose}>Cerrar</Button>
        )
      }
    >
      {error && <Alert tone="bad">{error}</Alert>}
      {!detalle && !error && <p className="text-[13.5px] text-muted">Cargando detalle…</p>}
      {detalle && (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={detalle.status} labels={ESTADOS} />
            <Badge tone={ORIGEN_TONO[detalle.source] ?? "neutral"}>{detalle.source_name}</Badge>
            {detalle.exception_class && <Badge>{detalle.exception_class}</Badge>}
            {detalle.http_status && <Badge tone="bad">HTTP {detalle.http_status}</Badge>}
            <span className="ml-auto text-[12.5px] text-muted">
              {detalle.occurrences} {detalle.occurrences === 1 ? "ocurrencia" : "ocurrencias"}
            </span>
          </div>

          <div className="rounded-xl border border-line bg-bg p-3.5">
            <p className="text-[11.5px] font-semibold tracking-wide text-muted uppercase">Mensaje</p>
            <p className="mt-1 font-mono text-[13px] break-words text-ink">{detalle.message}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-surface p-3">
              <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Identificador de la solicitud</p>
              <div className="mt-1 flex items-center gap-2">
                <code className="truncate font-mono text-[12px] text-ink">{detalle.request_id}</code>
                <button
                  type="button"
                  onClick={() => copiar(detalle.request_id)}
                  className="shrink-0 cursor-pointer rounded p-1 text-muted hover:bg-bg hover:text-ink"
                  title="Copiar identificador"
                >
                  <Copy size={13} />
                </button>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface p-3">
              <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Sitio / Empresa</p>
              <p className="mt-1 text-[13px] text-ink">
                {detalle.host ?? "—"}
                {detalle.tenant_short ? ` · ${detalle.tenant_short}` : ""}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-3">
              <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Primera / Última vez</p>
              <p className="mt-1 text-[12.5px] text-ink">
                {fechaHora(detalle.first_seen_at)} → {fechaHora(detalle.last_seen_at)}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-3">
              <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Última alerta por correo</p>
              <p className="mt-1 text-[12.5px] text-ink">
                {detalle.last_notified_at ? fechaHora(detalle.last_notified_at) : "No enviada"}
              </p>
            </div>
          </div>

          {detalle.user_agent && (
            <div className="text-[12px] text-muted">
              <span className="font-semibold text-ink">Navegador:</span> {detalle.user_agent}
            </div>
          )}

          {detalle.stack && (
            <div>
              <p className="mb-1.5 text-[11.5px] font-semibold tracking-wide text-muted uppercase">Traza técnica (stack)</p>
              <pre className="max-h-64 overflow-auto rounded-xl border border-line bg-[#181214] p-3.5 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-[#F4EAEB]">
                {detalle.stack}
              </pre>
            </div>
          )}

          {detalle.resolved_at && (
            <p className="text-[12.5px] text-muted">
              Cerrado el {fechaHora(detalle.resolved_at)}
              {detalle.resolved_by_name ? ` por ${detalle.resolved_by_name}` : ""}.
            </p>
          )}

          {yo.puede["incident.manage"] && (
            <Field label="Nota de resolución (opcional)" hint="Ej.: corregido en el despliegue de hoy o ruido por caché antiguo.">
              <Textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} maxLength={400} />
            </Field>
          )}
        </div>
      )}
    </Modal>
  );
}
