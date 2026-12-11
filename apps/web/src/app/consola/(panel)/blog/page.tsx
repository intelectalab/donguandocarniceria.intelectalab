"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Mail, Newspaper, Plus } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, StatusBadge, Tabs, type Column, type Tone } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fecha, fechaHora, numero } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";

type Post = {
  id: string; slug: string; title: string; excerpt: string; category: string | null; cover: string | null; author_name: string | null; featured: boolean;
  reading_minutes: number; status: "DRAFT" | "SCHEDULED" | "PUBLISHED"; estado: string; published_at: string | null; updated_at: string;
};
type Lista = { data: Post[]; categorias: string[]; cifras: { total: number; publicados: number; programados: number; borradores: number; suscriptores: number }; puede: boolean };
type Suscriptor = { email: string; consent_at: string; unsubscribed_at: string | null; source: string; created_at: string };

const ESTADOS: Record<string, [string, Tone]> = { DRAFT: ["Borrador", "neutral"], SCHEDULED: ["Programado", "info"], PUBLISHED: ["Publicado", "ok"] };

/** Blog de la página de GestionCarnica: artículos (borradores, programados y publicados) y suscriptores del boletín. */
export default function BlogConsola() {
  const router = useRouter();
  const yo = useUsuarioConsola();
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const [estado, setEstado] = useState("");
  const [categoria, setCategoria] = useState("");
  const [buscar, setBuscar] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const [suscriptores, setSuscriptores] = useState(false);

  const cargar = useCallback(() => {
    apiConsola<Lista>("/blog").then((r) => { setLista(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, []);
  useEffect(() => cargar(), [cargar]);
  const puede = lista?.puede ?? Boolean(yo.puede["blog.manage"]);

  const filas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (lista?.data ?? []).filter((p) => (!estado || p.status === estado) && (!categoria || p.category === categoria)
      && (q.length < 2 || [p.title, p.excerpt, p.author_name ?? "", p.slug].some((x) => x.toLowerCase().includes(q))));
  }, [lista, estado, categoria, buscar]);
  const pag = usePaginaLocal(filas, `${estado}|${categoria}|${buscar}`, 15);

  const columnas: Column<Post>[] = [
    { key: "title", header: "Artículo", cardTitle: true, render: (p) => (
      <div className="flex items-start gap-3">
        {p.cover ? <img src={p.cover} alt="" className="size-12 shrink-0 rounded-lg object-cover" /> : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted"><Newspaper size={18} /></span>}
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">{p.title}{p.featured && <Badge tone="primary">Destacado</Badge>}</p>
          <p className="line-clamp-2 text-[12.5px] text-muted">{p.excerpt || "Sin resumen"}</p>
        </div>
      </div>
    ) },
    { key: "category", header: "Categoría", render: (p) => <span className="text-[12.5px]">{p.category ?? "—"}</span> },
    { key: "author_name", header: "Autor", hideOnMobile: true, render: (p) => <span className="text-[12.5px]">{p.author_name ?? "—"}</span> },
    { key: "reading_minutes", header: "Lectura", align: "right", hideOnMobile: true, render: (p) => <span className="text-[12.5px] tabular-nums">{p.reading_minutes} min</span> },
    { key: "status", header: "Estado", render: (p) => (
      <div className="grid gap-0.5"><span><StatusBadge status={p.status} labels={ESTADOS} /></span>
        {p.published_at && p.status !== "DRAFT" && <span className="text-[11.5px] text-muted">{p.status === "SCHEDULED" ? "Sale el " : ""}{fechaHora(p.published_at)}</span>}</div>
    ) },
    { key: "updated_at", header: "Editado", hideOnMobile: true, render: (p) => <span className="text-[12.5px] whitespace-nowrap">{fecha(p.updated_at)}</span> },
    { key: "ver", header: "", align: "right", render: (p) => p.status === "PUBLISHED"
      ? <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent hover:underline">Ver <ExternalLink size={13} /></a> : null },
  ];

  const c = lista?.cifras;
  return (
    <div className="space-y-5">
      <PageHeader description="Los artículos del blog de la página de GestionCarnica. Se escriben aquí y aparecen en /blog al publicarlos (o en la fecha programada). Las empresas no ven esta sección."
        actions={<>
          {puede && <Button icon={Mail} onClick={() => setSuscriptores(true)}>Suscriptores</Button>}
          {puede && <Button variant="primary" icon={Plus} onClick={() => setNuevo(true)}>Nuevo artículo</Button>}
        </>} />
      {error && <Alert tone="bad">{error}</Alert>}
      {lista && !puede && <Alert tone="info">Tu rol puede ver el blog; escribir y publicar es de la administración de la plataforma.</Alert>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Publicados" icono={Newspaper} destacada valor={lista ? numero(c?.publicados) : undefined} detalle={`${numero(c?.total ?? 0)} artículos en total`} />
        <Cifra titulo="Programados" valor={lista ? numero(c?.programados) : undefined} detalle="Salen solos en su fecha" />
        <Cifra titulo="Borradores" valor={lista ? numero(c?.borradores) : undefined} detalle="No se ven en la página" />
        <Cifra titulo="Suscriptores del boletín" valor={lista ? numero(c?.suscriptores) : undefined} detalle="Activos, con su consentimiento" />
      </div>
      <Tabs value={estado} onChange={setEstado} tabs={[{ key: "", label: "Todos", count: lista?.data.length }, { key: "PUBLISHED", label: "Publicados", count: c?.publicados },
        { key: "SCHEDULED", label: "Programados", count: c?.programados }, { key: "DRAFT", label: "Borradores", count: c?.borradores }]} />
      <DataTable columns={columnas} rows={pag.filas} pagination={pag.props} rowKey={(p) => p.id} loading={!lista && !error}
        onRowClick={(p) => router.push(`/consola/blog/editar?id=${p.id}`)}
        empty={lista?.data.length ? "Ningún artículo con estos filtros." : "Aún no hay artículos."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar título, resumen o autor…" }}
        toolbar={<FiltroSelect etiqueta="Categoría" todos="todas" ancho={200} value={categoria} onChange={setCategoria} options={(lista?.categorias ?? []).map((x) => ({ value: x, label: x }))} />} />
      {nuevo && <NuevoArticulo onClose={() => setNuevo(false)} onCreado={(id) => router.push(`/consola/blog/editar?id=${id}`)} />}
      {suscriptores && <Suscriptores onClose={() => setSuscriptores(false)} />}
    </div>
  );
}

function NuevoArticulo({ onClose, onCreado }: { onClose: () => void; onCreado: (id: string) => void }) {
  const [titulo, setTitulo] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  async function crear(e: FormEvent) {
    e.preventDefault();
    setGuardando(true); setError("");
    try {
      const r = await apiConsola<{ id: string }>("/blog", { method: "POST", body: { title: titulo.trim() } });
      onCreado(r.id);
    } catch (err) {
      const x = erroresDe(err);
      setError(x.title ?? mensajeDe(err));
      setGuardando(false);
    }
  }
  return (
    <Modal open onClose={onClose} dismissable={!guardando} title="Nuevo artículo"
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button type="submit" form="f-nuevo" variant="primary" loading={guardando}>Crear y escribir</Button></>}>
      <form id="f-nuevo" onSubmit={crear} noValidate className="grid gap-3">
        <Field label="Título" required error={error}><Input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={160} placeholder="Cómo medir las mermas de tu carnicería" autoFocus /></Field>
        <p className="text-[12.5px] text-muted">Se crea como borrador; luego escribes el texto, eliges la portada y lo publicas.</p>
      </form>
    </Modal>
  );
}

function Suscriptores({ onClose }: { onClose: () => void }) {
  const [d, setD] = useState<{ data: Suscriptor[]; activos: number; bajas: number } | null>(null);
  const [error, setError] = useState("");
  const [buscar, setBuscar] = useState("");
  const [estado, setEstado] = useState("");
  useEffect(() => {
    apiConsola<{ data: Suscriptor[]; activos: number; bajas: number }>("/blog/suscriptores").then(setD).catch((e) => setError(mensajeDe(e)));
  }, []);
  const filas = useMemo(() => (d?.data ?? []).filter((s) => (!estado || (estado === "ACTIVO") === !s.unsubscribed_at) && (buscar.trim().length < 2 || s.email.includes(buscar.trim().toLowerCase()))), [d, buscar, estado]);
  const pag = usePaginaLocal(filas, `${buscar}|${estado}`, 10);
  const columnas: Column<Suscriptor>[] = [
    { key: "email", header: "Correo", cardTitle: true, render: (s) => <span className="text-ink">{s.email}</span> },
    { key: "consent_at", header: "Desde", render: (s) => <span className="text-[12.5px]">{fecha(s.consent_at)}</span> },
    { key: "source", header: "Origen", render: (s) => <span className="text-[12.5px]">{s.source === "blog" ? "Blog" : s.source === "articulo" ? "Artículo" : s.source === "inicio" ? "Inicio" : s.source}</span> },
    { key: "estado", header: "Estado", render: (s) => s.unsubscribed_at ? <Badge tone="neutral">De baja · {fecha(s.unsubscribed_at)}</Badge> : <Badge tone="ok">Activo</Badge> },
  ];
  return (
    <Modal open onClose={onClose} size="lg" title="Suscriptores del boletín" description={d ? `${numero(d.activos)} activos · ${numero(d.bajas)} de baja` : undefined}
      footer={<Button onClick={onClose}>Cerrar</Button>}>
      {error ? <Alert tone="bad">{error}</Alert> : (
        <DataTable columns={columnas} rows={pag.filas} pagination={pag.props} rowKey={(s) => s.email} loading={!d} empty="Aún no hay suscriptores."
          search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar correo…" }}
          toolbar={<FiltroSelect etiqueta="Estado" ancho={150} value={estado} onChange={setEstado} options={[{ value: "ACTIVO", label: "Activos" }, { value: "BAJA", label: "De baja" }]} />} />
      )}
    </Modal>
  );
}
