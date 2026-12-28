"use client";

import { useCallback, useEffect, useState } from "react";
import { DatabaseBackup, Download, FlaskConical, HardDrive, History, Loader2, ShieldCheck } from "lucide-react";
import {
  Alert, Badge, Button, Cifra, DataTable, DetailList, Field, FiltroFecha, FiltroSelect, Input, Modal, PageHeader, StatusBadge, confirmAction, toast, type Column, type Tone,
} from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora, numero } from "@/lib/formato";
import { usePagina, type Pagina } from "@/lib/paginas";
import { tamano } from "@/modulos/rsp/comun";

type Respaldo = {
  id: string; number: string; origin: string; origin_name: string; status: string; status_name: string; reason: string | null; requested_by: string | null;
  created_at: string; started_at: string | null; finished_at: string | null; duracion_s: number | null; db_bytes: number | null; files_bytes: number | null;
  total_bytes: number | null; database_size_bytes: number | null; tables_count: number | null; app_commit: string | null; verify_status: string | null;
  verified_at: string | null; descargas: number; puede_descargar: boolean; puede_probar: boolean;
};
type Ficha = Respaldo & {
  files: { parte: string; archivo: string; bytes: number; sha256: string }[]; error: string | null;
  verification: { pasos: { paso: string; ok: boolean; detalle: string }[]; base_prueba: boolean } | null;
  descargas_detalle: { at: string; by: string; parte: string }[];
};
type Tablero = {
  ultimo: Respaldo | null; en_curso: Respaldo | null; base: { bytes: number; tablas: number }; disco: { libre: number; total: number };
  en_servidor: { cantidad: number; bytes: number }; conservar: number; base_prueba: boolean; fallidos_7d: number; puede: { respaldar: boolean; descargar: boolean; pide_codigo: boolean };
};
type Lista = Pagina<Respaldo> & { estados: Record<string, string>; origenes: Record<string, string> };

const ESTADOS: Record<string, [string, Tone]> = {
  QUEUED: ["En cola", "info"], RUNNING: ["Respaldando", "info"], OK: ["Correcto", "ok"], FAILED: ["Falló", "bad"], DELETED: ["Borrado", "neutral"],
};
const PRUEBA: Record<string, [string, Tone]> = { RUNNING: ["Probando", "info"], OK: ["Restauración probada", "ok"], FAILED: ["Prueba con fallas", "bad"] };
const PARTES: Record<string, string> = { base: "Base de datos", archivos: "Archivos subidos" };
const duracion = (s: number | null) => (s === null ? "—" : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);

/**
 * Respaldos de la plataforma: la aplicación respalda sola cada madrugada y a pedido (base completa y archivos subidos).
 * Descargar trae los datos de todas las empresas: solo administración, con el código de su app si tiene segundo factor.
 */
export default function RespaldosPlataforma() {
  const yo = useUsuarioConsola();
  const [t, setT] = useState<Tablero | null>(null);
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const [f, setF] = useState({ estado: "", origen: "", desde: "", hasta: "", search: "" });
  const [buscar, setBuscar] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [bajar, setBajar] = useState<{ r: Respaldo; parte: string } | null>(null);
  const pag = usePagina(JSON.stringify(f));

  useEffect(() => {
    const x = setTimeout(() => setF((v) => (v.search === buscar.trim() ? v : { ...v, search: buscar.trim() })), 400);
    return () => clearTimeout(x);
  }, [buscar]);

  const cargar = useCallback(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    Promise.all([apiConsola<Tablero>("/respaldos"), apiConsola<Lista>(`/respaldos/lista?${q}&${pag.qs}`)])
      .then(([a, b]) => { setT(a); setLista(b); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [f, pag.qs]);
  useEffect(() => cargar(), [cargar]);

  // Mientras uno se hace o se prueba, se vuelve a mirar cada 10 segundos.
  const ocupado = Boolean(t?.en_curso || lista?.data.some((r) => r.verify_status === "RUNNING"));
  useEffect(() => {
    if (!ocupado) return;
    const x = setInterval(cargar, 10000);
    return () => clearInterval(x);
  }, [ocupado, cargar]);

  async function respaldar() {
    const r = await confirmAction({ title: "¿Respaldar ahora?", confirmLabel: "Respaldar", reason: { min: 10, label: "Motivo" },
      message: "Se respaldan la base completa y los archivos subidos, en el servidor. Tarda unos minutos y no detiene el sistema." });
    if (!r) return;
    try {
      const x = await apiConsola<Respaldo>("/respaldos", { method: "POST", body: { motivo: r.reason } });
      toast.ok(x.status === "OK" ? `${x.number} listo` : `${x.number} en camino`);
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  async function probar(r: Respaldo) {
    const ok = await confirmAction({ title: `¿Probar la restauración de ${r.number}?`, confirmLabel: "Probar",
      message: t?.base_prueba ? "Se revisan las huellas y se restaura en la base de prueba (nunca en la de producción)." : "Se revisan las huellas y el contenido de la base y de los archivos. No hay base de prueba configurada para restaurarlo completo." });
    if (!ok) return;
    try {
      await apiConsola(`/respaldos/${r.id}/probar`, { method: "POST" });
      toast.ok(`Probando ${r.number}`);
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  const columnas: Column<Respaldo>[] = [
    { key: "number", sortable: true, header: "N.º", cardTitle: true, render: (r) => <span className="font-mono font-semibold whitespace-nowrap text-ink">{r.number}</span> },
    { key: "created_at", sortable: true, header: "Fecha", render: (r) => <span className="whitespace-nowrap">{fechaHora(r.created_at)}</span> },
    { key: "origin", header: "Origen", render: (r) => <Badge tone={r.origin === "DAILY" ? "neutral" : "primary"}>{r.origin_name}</Badge> },
    { key: "requested_by", header: "Pedido por", hideOnMobile: true, render: (r) => r.requested_by ?? "Sistema" },
    { key: "reason", header: "Motivo", hideOnMobile: true, render: (r) => <span className="text-[12.5px]">{r.reason}</span> },
    { key: "total", sortable: true, header: "Tamaño", align: "right", render: (r) => tamano(r.total_bytes) },
    { key: "status", sortable: true, header: "Estado", render: (r) => (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        {(r.status === "RUNNING" || r.status === "QUEUED") && <Loader2 size={13} className="animate-spin text-info" aria-hidden="true" />}
        <StatusBadge status={r.status} labels={ESTADOS} />
        {r.verify_status && <StatusBadge status={r.verify_status} labels={PRUEBA} />}
      </span>
    ) },
    { key: "acciones", header: "", align: "right", render: (r) => (
      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
        {r.puede_probar && <Button size="sm" variant="ghost" icon={FlaskConical} onClick={() => probar(r)}>Probar</Button>}
        {r.puede_descargar && <Button size="sm" icon={Download} onClick={() => setBajar({ r, parte: "base" })}>Descargar</Button>}
      </div>
    ) },
  ];

  const hayFiltro = Boolean(f.search || f.estado || f.origen || f.desde || f.hasta);
  return (
    <div className="grid gap-5">
      <PageHeader description={`La plataforma se respalda sola cada madrugada y cuando ingeniería o administración lo piden: la base completa y los archivos subidos, con la huella de cada parte. Se conservan los últimos ${t?.conservar ?? 14} en el servidor. Restaurar la base de producción se hace a mano en el servidor, nunca desde aquí.`}
        actions={t?.puede.respaldar ? <Button variant="primary" icon={DatabaseBackup} disabled={Boolean(t.en_curso)} onClick={respaldar}>{t.en_curso ? "Respaldando…" : "Respaldar ahora"}</Button> : undefined} />
      {error && <Alert tone="bad">{error}</Alert>}
      {t && (
        <>
          {!t.ultimo && <Alert tone="warn" title="Todavía no hay respaldos de la plataforma">El primero se hace esta madrugada. Si quieres uno ya, pulsa «Respaldar ahora».</Alert>}
          {t.fallidos_7d > 0 && <Alert tone="bad">{t.fallidos_7d === 1 ? "Un respaldo falló" : `${t.fallidos_7d} respaldos fallaron`} en los últimos 7 días. Ábrelo para ver el error.</Alert>}
          <Alert tone="info">Los respaldos están en el mismo servidor: si el servidor se pierde, se pierden con él. Descarga uno con regularidad y guárdalo fuera, cifrado.</Alert>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra titulo="Último respaldo" valor={t.ultimo?.finished_at ? fechaHora(t.ultimo.finished_at) : "Ninguno"} detalle={t.ultimo ? `${t.ultimo.number} · ${tamano(t.ultimo.total_bytes)}` : undefined}
              icono={ShieldCheck} destacada tono={t.ultimo ? undefined : "warn"} />
            <Cifra titulo="Base de datos" valor={tamano(t.base.bytes)} detalle={`${numero(t.base.tablas)} tablas`} icono={DatabaseBackup} />
            <Cifra titulo="En el servidor" valor={`${numero(t.en_servidor.cantidad)} ${t.en_servidor.cantidad === 1 ? "respaldo" : "respaldos"}`} detalle={tamano(t.en_servidor.bytes)} icono={History} />
            <Cifra titulo="Disco libre" valor={tamano(t.disco.libre)} detalle={t.disco.total ? `de ${tamano(t.disco.total)}` : undefined} icono={HardDrive}
              tono={t.disco.total && t.disco.libre / t.disco.total < 0.15 ? "warn" : undefined} />
          </div>
        </>
      )}
      <DataTable {...pag.orden} columns={columnas} rows={lista?.data ?? []} pagination={pag.props(lista)} loading={!lista && !error} onRowClick={(r) => setAbierto(r.id)}
        empty={hayFiltro ? "Ningún respaldo coincide con la búsqueda o los filtros." : "Todavía no hay respaldos."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar número, motivo o persona…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Estado" ancho={160} value={f.estado} onChange={(v) => setF({ ...f, estado: v })} options={Object.entries(lista?.estados ?? {}).map(([value, label]) => ({ value, label }))} />
          <FiltroSelect etiqueta="Origen" ancho={150} value={f.origen} onChange={(v) => setF({ ...f, origen: v })} options={Object.entries(lista?.origenes ?? {}).map(([value, label]) => ({ value, label }))} />
          <FiltroFecha etiqueta="Desde" value={f.desde} max={f.hasta || undefined} onChange={(v) => setF({ ...f, desde: v })} />
          <FiltroFecha etiqueta="Hasta" value={f.hasta} min={f.desde || undefined} onChange={(v) => setF({ ...f, hasta: v })} />
        </>} />
      {abierto && <FichaRespaldo id={abierto} onClose={() => setAbierto(null)} onBajar={(r, parte) => setBajar({ r, parte })} onProbar={(r) => { setAbierto(null); probar(r); }} />}
      {bajar && yo && <Descargar r={bajar.r} pideCodigo={t?.puede.pide_codigo ?? true} parteInicial={bajar.parte} onClose={() => setBajar(null)} onListo={() => { setBajar(null); cargar(); }} />}
    </div>
  );
}

function FichaRespaldo({ id, onClose, onBajar, onProbar }: { id: string; onClose: () => void; onBajar: (r: Respaldo, parte: string) => void; onProbar: (r: Respaldo) => void }) {
  const [x, setX] = useState<Ficha | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let vivo = true;
    apiConsola<Ficha>(`/respaldos/${id}`).then((r) => vivo && setX(r)).catch((e) => vivo && setError(mensajeDe(e)));
    return () => { vivo = false; };
  }, [id]);

  return (
    <Modal open onClose={onClose} size="lg" title={x ? `Respaldo ${x.number}` : "Respaldo"}
      footer={x ? (
        <>
          {x.puede_probar && <Button variant="ghost" icon={FlaskConical} onClick={() => onProbar(x)}>Probar restauración</Button>}
          {x.puede_descargar && <Button variant="primary" icon={Download} onClick={() => onBajar(x, "base")}>Descargar</Button>}
        </>
      ) : undefined}>
      {error && <Alert tone="bad">{error}</Alert>}
      {x && (
        <div className="grid gap-4">
          {x.error && <Alert tone="bad" title="El respaldo falló">{x.error}</Alert>}
          <DetailList items={[
            { label: "Estado", value: <StatusBadge status={x.status} labels={ESTADOS} /> },
            { label: "Origen", value: `${x.origin_name}${x.requested_by ? ` · ${x.requested_by}` : ""}` },
            { label: "Motivo", value: x.reason ?? "—" },
            { label: "Fecha", value: fechaHora(x.created_at) },
            { label: "Duración", value: duracion(x.duracion_s) },
            { label: "Base al respaldar", value: x.database_size_bytes ? `${tamano(x.database_size_bytes)} · ${numero(x.tables_count ?? 0)} tablas` : "—" },
            { label: "Versión del sistema", value: x.app_commit ? <span className="font-mono">{x.app_commit}</span> : "—" },
            { label: "Descargas", value: x.descargas_detalle.length ? x.descargas_detalle.map((d) => `${d.by} · ${PARTES[d.parte] ?? d.parte} · ${fechaHora(d.at)}`).join("; ") : "Ninguna" },
          ]} />
          {x.files.length > 0 && (
            <div className="grid gap-2">
              <p className="text-[13px] font-semibold text-ink">Partes</p>
              {x.files.map((p) => (
                <div key={p.parte} className="grid gap-1 rounded-lg border border-line px-3 py-2.5 text-[12.5px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{PARTES[p.parte] ?? p.parte} · {tamano(p.bytes)}</span>
                    {x.puede_descargar && <Button size="sm" icon={Download} onClick={() => onBajar(x, p.parte)}>Descargar</Button>}
                  </div>
                  <span className="text-muted">Huella SHA-256: <span className="font-mono break-all">{p.sha256}</span></span>
                </div>
              ))}
            </div>
          )}
          {x.verification && (
            <div className="grid gap-2">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                Prueba de restauración {x.verify_status && <StatusBadge status={x.verify_status} labels={PRUEBA} />}
                {x.verified_at && <span className="font-normal text-muted">{fechaHora(x.verified_at)}</span>}
              </p>
              <ul className="grid gap-1.5">
                {x.verification.pasos.map((p, i) => (
                  <li key={i} className="flex gap-2 rounded-lg border border-line px-3 py-2 text-[12.5px]">
                    <Badge tone={p.ok ? "ok" : "bad"}>{p.ok ? "Bien" : "Falla"}</Badge>
                    <span><span className="font-semibold text-ink">{p.paso}.</span> <span className="text-muted">{p.detalle}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Descargar una parte: con el código de la app, cada vez (si la persona tiene segundo factor). El enlace vale pocos minutos. */
function Descargar({ r, pideCodigo, parteInicial, onClose, onListo }: { r: Respaldo; pideCodigo: boolean; parteInicial: string; onClose: () => void; onListo: () => void }) {
  const [parte, setParte] = useState(parteInicial);
  const [codigo, setCodigo] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    try {
      const x = await apiConsola<{ url: string }>(`/respaldos/${r.id}/enlace`, { method: "POST", body: { parte, codigo: pideCodigo ? codigo : undefined } });
      window.location.href = x.url;
      toast.ok("Descarga iniciada");
      onListo();
    } catch (err) {
      setErrores(erroresDe(err));
      if (!Object.keys(erroresDe(err)).length) toast.error(mensajeDe(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Descargar ${r.number}`}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" form="form-bajar-respaldo" variant="primary" icon={Download} loading={enviando}>Descargar</Button>
      </>}>
      <form id="form-bajar-respaldo" onSubmit={enviar} className="grid gap-4">
        <Alert tone="warn">Trae los datos de todas las empresas. Guárdalo cifrado y fuera de equipos compartidos. La descarga queda en la bitácora de la consola.</Alert>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(PARTES).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setParte(k)} aria-pressed={parte === k}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left text-[13px] ${parte === k ? "border-primary bg-primary-soft text-ink" : "border-line text-muted hover:bg-surface-2"}`}>
              <span className="block font-semibold text-ink">{label}</span>
              {k === "base" ? "Se restaura con pg_restore" : "Logos, adjuntos y documentos (tar.gz)"}
            </button>
          ))}
        </div>
        {pideCodigo && <Field label="Código de tu app" required error={errores.codigo} hint="Los 6 dígitos que se ven ahora en tu app autenticadora.">
          <Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/[^\d ]/g, ""))} />
        </Field>}
      </form>
    </Modal>
  );
}
