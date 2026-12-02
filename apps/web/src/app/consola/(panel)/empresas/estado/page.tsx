"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Power } from "lucide-react";
import { Alert, Button, DataTable, DetailList, Field, FiltroSelect, PageHeader, Select, StatusBadge, Textarea, toast, type Column } from "@/components/ui";
import { ESTADOS_SUSCRIPCION } from "@/components/consola/empresas";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe, type Pagina } from "@/lib/api";
import { usePagina } from "@/lib/paginas";
import { apiConsola } from "@/lib/consola";
import { fechaHora, soles } from "@/lib/formato";

type Fila = { id: string | null; tenant_id: string; short: string; tenant_name: string; status: string; status_name: string; days_in_status: number; mrr: number; transiciones: string[] };
type Detalle = Fila & { efectos: Record<string, string>; dias_mora: number; deuda: number; admins_a_avisar: number; categorias_motivo: Record<string, string> };
type Cambio = { id: string; tenant_id: string; tenant_short: string; from_status: string | null; to_status: string; from_name: string | null; to_name: string;
  reason: string; category: string | null; category_name: string | null; actor_name: string; occurred_at: string };
type Historial = Pagina<Cambio> & { empresas: { id: string; short: string }[]; estados: Record<string, string>; categorias: Record<string, string> };

/** Los estados que se ponen desde aquí, como el prototipo (el resto de transiciones están en Suscripciones). */
const DESTINOS: Record<string, string> = { READ_ONLY: "Solo lectura", SUSPENDED: "Suspensión total", ACTIVE: "Reactivar" };
const CONTACTO = "soporte@gestioncarnica.com · +51 1 640 2200";

/** OPS-04 Suspender o reactivar: cambio de estado con tipo de motivo, el efecto y lo que verá el cliente, y el historial. */
export default function SuspenderOReactivar() {
  return <Suspense><Contenido /></Suspense>;
}

function Contenido() {
  const yo = useUsuarioConsola();
  const router = useRouter();
  const inicial = useSearchParams().get("empresa") ?? "";
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [empresa, setEmpresa] = useState(inicial);
  const [d, setD] = useState<Detalle | null>(null);
  const [v, setV] = useState({ to: "", category: "PAYMENT", reason: "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    apiConsola<{ data: Fila[] }>("/suscripciones").then((r) => setFilas(r.data.filter((f) => f.id && f.status !== "CANCELLED"))).catch((e) => setError(mensajeDe(e)));
  }, [version]);
  const fila = filas?.find((f) => f.tenant_id === empresa) ?? null;
  useEffect(() => {
    if (!fila?.id) return;
    apiConsola<Detalle>(`/suscripciones/${fila.id}`).then((r) => {
      setD(r);
      // El primer destino posible de los que se ponen aquí.
      setV((x) => ({ ...x, to: Object.keys(DESTINOS).find((k) => r.transiciones.includes(k)) ?? "" }));
    }).catch((e) => setError(mensajeDe(e)));
  }, [fila?.id, version]);

  const opcionesDestino = Object.entries(DESTINOS).filter(([k]) => d?.transiciones.includes(k)).map(([value, label]) => ({ value, label }));
  const puede = Boolean(yo.puede["tenant.status"]);

  async function aplicar(e: React.FormEvent) {
    e.preventDefault();
    if (!fila?.id) return;
    setGuardando(true);
    setErrores({});
    try {
      await apiConsola(`/suscripciones/${fila.id}/estado`, { method: "POST", body: { status: v.to, category: v.category, reason: v.reason.trim() } });
      toast.ok(`Estado cambiado a «${DESTINOS[v.to]}» y cliente avisado`);
      router.push(`/consola/empresas/ficha?id=${fila.tenant_id}`);
    } catch (err) {
      setErrores(erroresDe(err));
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  const tono = v.to === "ACTIVE" ? "ok" : v.to === "SUSPENDED" ? "bad" : "warn";
  return (
    <div className="grid gap-5">
      <Link href={empresa ? `/consola/empresas/ficha?id=${empresa}` : "/consola/empresas"} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
        <ArrowLeft size={14} />{empresa && fila ? fila.short : "Empresas"}
      </Link>
      <PageHeader description="Cambio de estado con motivo obligatorio y aviso al cliente. Lo hacen administración de plataforma y cobranza." />
      {error && <Alert tone="bad">{error}</Alert>}
      {!puede && <Alert tone="info">Tu rol puede ver los cambios de estado, pero no hacerlos.</Alert>}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="grid content-start gap-4 rounded-xl border border-line bg-surface p-4">
          <h2 className="text-[15px] font-semibold text-ink">Cambio de estado</h2>
          <form id="f-estado" onSubmit={aplicar} className="grid gap-4">
            <Field label="Empresa" required>
              <Select value={empresa} placeholder={filas ? "Elige una empresa" : "Cargando…"} onChange={(e) => { setEmpresa(e.target.value); setD(null); }}
                options={(filas ?? []).map((f) => ({ value: f.tenant_id, label: `${f.short} · ${f.status_name}` }))} />
            </Field>
            <Field label="Nuevo estado" required error={errores.status} hint={d && !opcionesDestino.length ? "Desde su estado actual no se pasa a ninguno de estos." : undefined}>
              <Select value={v.to} onChange={(e) => setV({ ...v, to: e.target.value })} disabled={!d} placeholder="Elige el estado" options={opcionesDestino} />
            </Field>
            <Field label="Tipo de motivo" required error={errores.category}>
              <Select value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}
                options={Object.entries(d?.categorias_motivo ?? { PAYMENT: "Pago / mora" }).map(([value, label]) => ({ value, label }))} />
            </Field>
            <Field label="Motivo (lo ve el cliente)" required error={errores.reason} hint="Entre 5 y 300 caracteres.">
              <Textarea rows={3} maxLength={300} value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
            </Field>
            <Button variant={v.to === "ACTIVE" ? "primary" : "danger"} type="submit" icon={Power} loading={guardando} className="justify-self-start"
              disabled={!puede || !d || !v.to || v.reason.trim().length < 5}>Aplicar cambio</Button>
          </form>
        </section>

        <section className="grid content-start gap-4 rounded-xl border border-line bg-surface p-4">
          <h2 className="text-[15px] font-semibold text-ink">Efecto</h2>
          {!d ? <p className="text-[13px] text-muted">Elige una empresa para ver su estado y lo que cambia.</p> : (
            <>
              <DetailList items={[
                { label: "Estado actual", value: <StatusBadge status={d.status} labels={ESTADOS_SUSCRIPCION} /> },
                { label: "Días en el estado", value: `${d.days_in_status} ${d.days_in_status === 1 ? "día" : "días"}` },
                { label: "MRR", value: soles(d.mrr) },
                { label: "Mora", value: `${d.dias_mora} ${d.dias_mora === 1 ? "día" : "días"}${d.deuda ? ` · ${soles(d.deuda)}` : ""}` },
              ]} />
              {v.to && <Alert tone={tono}><strong>Efecto de pasar a «{DESTINOS[v.to]}»:</strong> {d.efectos[v.to]}</Alert>}
              {v.to && v.to !== "ACTIVE" && (
                <div className="grid gap-1.5">
                  <p className="text-[12.5px] text-muted">Página que verá el cliente:</p>
                  <div className="grid gap-1.5 rounded-xl border border-line p-4 text-center">
                    <strong className="text-ink">{v.to === "READ_ONLY" ? "Tu cuenta está en modo solo lectura" : "Tu cuenta está suspendida"}</strong>
                    <span className="text-[13px] text-ink">{d.tenant_name}: {v.reason.trim() || "(motivo)"}</span>
                    <span className="text-[12.5px] text-muted">{CONTACTO}</span>
                  </div>
                </div>
              )}
              <p className="text-[12.5px] text-muted">
                Se avisará a {d.admins_a_avisar} {d.admins_a_avisar === 1 ? "administrador" : "administradores"} de la empresa y quedará en el historial de la suscripción y en la bitácora de la consola.
              </p>
            </>
          )}
        </section>
      </div>

      <HistorialEstados version={version} onVer={(t) => { setEmpresa(t); setD(null); setVersion((x) => x + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </div>
  );
}

/** «Cambios de estado de todas las empresas»: lo más reciente primero, con buscador y filtros en el servidor. */
function HistorialEstados({ version, onVer }: { version: number; onVer: (tenant: string) => void }) {
  const [f, setF] = useState({ tenant: "", to_status: "", category: "", search: "" });
  const pag = usePagina(JSON.stringify(f), 25);
  const [h, setH] = useState<Historial | null>(null);
  const [error, setError] = useState("");
  const cargar = useCallback(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, x]) => x) as [string, string][]);
    apiConsola<Historial>(`/suscripciones/cambios-estado?${q}&${pag.qs}`).then((r) => { setH(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
    // version: vuelve a cargar al elegir otra empresa desde la tabla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, pag.qs, version]);
  useEffect(() => {
    const t = setTimeout(cargar, f.search ? 300 : 0);
    return () => clearTimeout(t);
  }, [cargar, f.search]);

  const columnas: Column<Cambio>[] = [
    { key: "occurred_at", sortable: true, header: "Fecha", render: (c) => fechaHora(c.occurred_at) },
    { key: "tenant_short", sortable: true, header: "Empresa", cardTitle: true, render: (c) => (
      <button type="button" onClick={() => onVer(c.tenant_id)} className="cursor-pointer font-semibold text-primary hover:underline">{c.tenant_short}</button>
    ) },
    { key: "from_status", header: "De", render: (c) => (c.from_status ? <StatusBadge status={c.from_status} labels={ESTADOS_SUSCRIPCION} /> : "—") },
    { key: "to_status", sortable: true, header: "A", render: (c) => <StatusBadge status={c.to_status} labels={ESTADOS_SUSCRIPCION} /> },
    { key: "reason", header: "Motivo", render: (c) => (
      <div className="max-w-[340px]"><p className="text-ink">{c.reason}</p>{c.category_name && <p className="text-[12px] text-muted">{c.category_name}</p>}</div>
    ) },
    { key: "actor_name", sortable: true, header: "Por", hideOnMobile: true, render: (c) => c.actor_name },
  ];
  const opciones = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }));

  return (
    <section className="grid gap-3">
      <h2 className="text-[15px] font-semibold text-ink">Cambios de estado de todas las empresas</h2>
      <DataTable search={{ value: f.search, onChange: (x) => setF({ ...f, search: x }), placeholder: "Buscar empresa, motivo o quién…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Empresa" todos="todas" ancho={170} value={f.tenant} onChange={(x) => setF({ ...f, tenant: x })}
            options={(h?.empresas ?? []).map((e) => ({ value: e.id, label: e.short }))} />
          <FiltroSelect etiqueta="Pasó a" ancho={160} value={f.to_status} onChange={(x) => setF({ ...f, to_status: x })} options={opciones(h?.estados ?? {})} />
          <FiltroSelect etiqueta="Tipo de motivo" ancho={190} value={f.category} onChange={(x) => setF({ ...f, category: x })} options={opciones(h?.categorias ?? {})} />
        </>}
        {...pag.orden} columns={columnas} rows={h?.data ?? []} loading={!h && !error} error={error} onRetry={cargar} pagination={pag.props(h)}
        empty={Object.values(f).some(Boolean) ? "No hay cambios con estos filtros." : "Todavía no hay cambios de estado."} />
    </section>
  );
}
