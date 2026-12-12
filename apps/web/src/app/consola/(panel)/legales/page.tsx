"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, ExternalLink, FilePlus2, PencilLine, Scale, UserCheck } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, FiltroSelect, Modal, PageHeader, StatusBadge, Tabs, confirmAction, toast, type Column, type Tone } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fecha, fechaHora, numero } from "@/lib/formato";
import { usePagina } from "@/lib/paginas";

type Pagina = "terminos" | "privacidad";
type Version = {
  id: string; version: number; title: string; change_summary: string | null; status: "DRAFT" | "PUBLISHED" | "REPLACED"; estado: string;
  legal_reviewed: boolean; reviewed_at: string | null; reviewed_by_name: string | null; published_at: string | null; published_by_name: string | null;
  replaced_at: string | null; updated_at: string; aceptaciones: number;
};
type Lista = {
  nombre: string; pagina: Pagina; data: Version[]; vigente: Version | null; borrador: Version | null;
  cifras: { versiones: number; aceptaciones: number; aceptaciones_vigente: number }; puede: boolean;
};
type Aceptacion = {
  id: string; version: number; email: string; ip: string | null; user_agent: string | null; accepted_at: string;
  trade_name: string | null; ruc: string | null; signup_status: string | null; tenant_short: string | null;
};
type Meta = { current_page: number; last_page: number; total: number; per_page: number };

const ESTADOS: Record<string, [string, Tone]> = { DRAFT: ["Borrador", "neutral"], PUBLISHED: ["Publicada", "ok"], REPLACED: ["Reemplazada", "neutral"] };
const REGISTRO: Record<string, [string, Tone]> = { PENDING: ["Sin verificar", "warn"], PROVISIONED: ["Empresa creada", "ok"], EXPIRED: ["Venció", "neutral"], REJECTED: ["Rechazado", "bad"] };

export default function Legales() {
  return <Suspense><Contenido /></Suspense>;
}

/** Términos del servicio y política de privacidad: la versión publicada, el borrador de la siguiente, el historial y quién aceptó cada versión. */
function Contenido() {
  const router = useRouter();
  const yo = useUsuarioConsola();
  const inicial = useSearchParams().get("tipo") === "privacidad" ? "privacidad" : "terminos";
  const [tipo, setTipo] = useState<Pagina>(inicial);
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aceptaciones, setAceptaciones] = useState<number | "todas" | null>(null);

  const cargar = useCallback(() => {
    apiConsola<Lista>(`/legales/${tipo}`).then((r) => { setLista(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, [tipo]);
  useEffect(() => cargar(), [cargar]);
  const puede = lista?.puede ?? Boolean(yo.puede["legal.manage"]);

  async function nuevaVersion() {
    setOcupado("nueva");
    try {
      const v = await apiConsola<{ id: string }>(`/legales/${tipo}/versiones`, { method: "POST" });
      router.push(`/consola/legales/editar?id=${v.id}`);
    } catch (e) {
      toast.error(mensajeDe(e));
      setOcupado(null);
    }
  }

  async function revisada(v: Version) {
    if (!(await confirmAction({ title: `¿El abogado ya revisó la versión ${v.version}?`, message: "La página deja de mostrar el aviso de borrador. Queda en la bitácora y no se deshace.", confirmLabel: "Sí, está revisada" }))) return;
    setOcupado("revisada");
    try {
      await apiConsola(`/legales/versiones/${v.id}/revisado`, { method: "POST" });
      toast.ok("Marcada como revisada");
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  const columnas: Column<Version>[] = [
    { key: "version", header: "Versión", cardTitle: true, render: (v) => (
      <div className="grid gap-0.5"><span className="font-semibold text-ink">Versión {v.version}</span><span className="line-clamp-2 text-[12.5px] text-muted">{v.change_summary || "Sin resumen de cambios"}</span></div>
    ) },
    { key: "status", header: "Estado", render: (v) => <span><StatusBadge status={v.status} labels={ESTADOS} /></span> },
    { key: "published_at", header: "Vigencia", render: (v) => v.published_at
      ? <span className="text-[12.5px] whitespace-nowrap">{fecha(v.published_at)}{v.replaced_at ? ` → ${fecha(v.replaced_at)}` : " → hoy"}</span>
      : <span className="text-[12.5px] text-muted">Sin publicar</span> },
    { key: "legal_reviewed", header: "Revisión legal", render: (v) => v.status === "DRAFT" ? <span className="text-muted">—</span>
      : v.legal_reviewed ? <Badge tone="ok">Revisada · {fecha(v.reviewed_at)}</Badge> : <Badge tone="warn">Pendiente</Badge> },
    { key: "published_by_name", header: "Publicó", hideOnMobile: true, render: (v) => <span className="text-[12.5px]">{v.published_by_name ?? (v.published_at ? "Sistema" : "—")}</span> },
    { key: "aceptaciones", header: "Aceptaciones", align: "right", render: (v) => v.status === "DRAFT" ? <span className="text-muted">—</span>
      : puede && v.aceptaciones > 0
        ? <button type="button" onClick={(e) => { e.stopPropagation(); setAceptaciones(v.version); }} className="cursor-pointer font-semibold text-accent tabular-nums hover:underline">{numero(v.aceptaciones)}</button>
        : <span className="tabular-nums">{numero(v.aceptaciones)}</span> },
  ];

  const vig = lista?.vigente;
  return (
    <div className="space-y-5">
      <PageHeader description="Los términos del servicio y la política de privacidad que se ven en la página y que acepta cada empresa al registrarse. Cada cambio es una versión nueva: lo publicado no se modifica, para poder demostrar qué texto aceptó cada una."
        actions={puede && lista && (lista.borrador
          ? <Button variant="primary" icon={PencilLine} onClick={() => router.push(`/consola/legales/editar?id=${lista.borrador!.id}`)}>Seguir con el borrador</Button>
          : <Button variant="primary" icon={FilePlus2} loading={ocupado === "nueva"} onClick={() => void nuevaVersion()}>Nueva versión</Button>)} />
      <Tabs value={tipo} onChange={(k) => { setLista(null); setTipo(k); router.replace(`/consola/legales?tipo=${k}`); }}
        tabs={[{ key: "terminos", label: "Términos del servicio" }, { key: "privacidad", label: "Política de privacidad" }]} />
      {error && <Alert tone="bad">{error}</Alert>}
      {lista && !puede && <Alert tone="info">Puedes ver las versiones. Prepararlas y publicarlas es de la administración de la plataforma.</Alert>}
      {lista && !vig && <Alert tone="bad">No hay una versión publicada: el registro de empresas no funciona hasta publicar una.</Alert>}
      {vig && !vig.legal_reviewed && (
        <Alert tone="warn">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>La versión {vig.version} se ve en la página con el aviso «Borrador pendiente de revisión legal» hasta que el abogado la revise.</span>
            {puede && <Button size="sm" icon={BadgeCheck} loading={ocupado === "revisada"} onClick={() => void revisada(vig)}>Marcar revisada</Button>}
          </div>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Versión vigente" icono={Scale} destacada valor={lista ? (vig ? `Versión ${vig.version}` : "Ninguna") : undefined}
          detalle={vig?.published_at ? `Desde el ${fecha(vig.published_at)}` : undefined} />
        <Cifra titulo="Revisión legal" valor={lista ? (vig ? (vig.legal_reviewed ? "Revisada" : "Pendiente") : "—") : undefined} tono={vig && !vig.legal_reviewed ? "warn" : undefined}
          detalle={vig?.legal_reviewed ? `El ${fecha(vig.reviewed_at)}${vig.reviewed_by_name ? ` · ${vig.reviewed_by_name}` : ""}` : "La página muestra el aviso de borrador"} />
        <Cifra titulo="Aceptaciones de la vigente" icono={UserCheck} valor={lista ? numero(lista.cifras.aceptaciones_vigente) : undefined} detalle="Registros que la aceptaron" />
        <Cifra titulo="Aceptaciones en total" valor={lista ? numero(lista.cifras.aceptaciones) : undefined} detalle={lista ? `${numero(lista.cifras.versiones)} versión(es) publicadas` : undefined} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-ink">Versiones</h2>
        <div className="flex flex-wrap items-center gap-3">
          {puede && (lista?.cifras.aceptaciones ?? 0) > 0 && <Button size="sm" icon={UserCheck} onClick={() => setAceptaciones("todas")}>Ver aceptaciones</Button>}
          {lista && vig && <a href={`/${lista.pagina}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">Ver en la página <ExternalLink size={14} /></a>}
        </div>
      </div>
      <DataTable columns={columnas} rows={lista?.data ?? []} rowKey={(v) => v.id} loading={!lista && !error}
        onRowClick={(v) => router.push(`/consola/legales/editar?id=${v.id}`)} empty="Aún no hay versiones." />

      {aceptaciones !== null && lista && (
        <Aceptaciones tipo={tipo} nombre={lista.nombre} versiones={lista.data.filter((v) => v.status !== "DRAFT").map((v) => v.version)}
          inicial={aceptaciones === "todas" ? "" : String(aceptaciones)} onClose={() => setAceptaciones(null)} />
      )}
    </div>
  );
}

/** Quién aceptó cada versión: correo, empresa, fecha, IP y navegador (con buscador en el servidor y por páginas). */
function Aceptaciones({ tipo, nombre, versiones, inicial, onClose }: { tipo: Pagina; nombre: string; versiones: number[]; inicial: string; onClose: () => void }) {
  const [version, setVersion] = useState(inicial);
  const [buscar, setBuscar] = useState("");
  const [r, setR] = useState<{ data: Aceptacion[]; meta: Meta } | null>(null);
  const [error, setError] = useState("");
  const q = buscar.trim().length >= 2 ? buscar.trim() : "";
  const pag = usePagina(`${version}|${q}`, 15);

  useEffect(() => {
    let vigente = true;
    const p = new URLSearchParams();
    if (version) p.set("version", version);
    if (q) p.set("q", q);
    apiConsola<{ data: Aceptacion[]; meta: Meta }>(`/legales/${tipo}/aceptaciones?${p}${p.size ? "&" : ""}${pag.qs}`)
      .then((x) => { if (vigente) { setR(x); setError(""); } }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [tipo, version, q, pag.qs]);

  const columnas: Column<Aceptacion>[] = [
    { key: "email", header: "Quién", cardTitle: true, render: (a) => (
      <div className="grid gap-0.5"><span className="text-ink">{a.email}</span>
        <span className="text-[12px] text-muted">{a.trade_name ?? "Registro borrado"}{a.ruc ? ` · RUC ${a.ruc}` : ""}</span></div>
    ) },
    { key: "signup_status", header: "Registro", render: (a) => a.signup_status ? <StatusBadge status={a.signup_status} labels={REGISTRO} /> : <span className="text-muted">—</span> },
    { key: "version", header: "Versión", align: "right", render: (a) => <span className="tabular-nums">{a.version}</span> },
    { key: "accepted_at", header: "Aceptó", render: (a) => <span className="text-[12.5px] whitespace-nowrap">{fechaHora(a.accepted_at)}</span> },
    { key: "ip", header: "Desde", hideOnMobile: true, render: (a) => (
      <div className="grid gap-0.5"><span className="font-mono text-[12px]">{a.ip ?? "—"}</span>
        {a.user_agent && <span className="line-clamp-1 max-w-[240px] text-[11.5px] text-muted" title={a.user_agent}>{a.user_agent}</span>}</div>
    ) },
  ];

  return (
    <Modal open onClose={onClose} size="lg" title={`Aceptaciones · ${nombre}`} description={r ? `${numero(r.meta.total)} aceptación(es)` : undefined}
      footer={<Button onClick={onClose}>Cerrar</Button>}>
      {error ? <Alert tone="bad">{error}</Alert> : (
        <DataTable columns={columnas} rows={r?.data ?? []} rowKey={(a) => a.id} loading={!r} pagination={pag.props(r?.meta)}
          empty="Nadie aceptó con estos filtros."
          search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar correo, empresa o RUC…" }}
          toolbar={<FiltroSelect etiqueta="Versión" todos="todas" ancho={150} value={version} onChange={setVersion} options={versiones.map((v) => ({ value: String(v), label: `Versión ${v}` }))} />} />
      )}
    </Modal>
  );
}
