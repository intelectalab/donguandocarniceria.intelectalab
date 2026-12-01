"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Copy, FileInput, Pause, Play, Plus, Trash2 } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, IconButton, Input, Modal, PageHeader, Select, confirmAction, toast, type Column, type Tone } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { fechaHora, numero } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";

type Opcion = { value: string; label: string };
type Formulario = { id: string; name: string; brand_id: string; marca: string; url: string; status: "ACTIVE" | "PAUSED"; received: number; last_at: string | null; created_at: string };
type LeadWeb = {
  id: string; full_name: string; phone: string | null; email: string | null; form_name: string | null; marca: string | null; campana: string | null;
  page_url: string | null; status: string; status_name: string; first_contact_at: string; forms_count: number;
};
type Pantalla = {
  formularios: Formulario[];
  cifras: { formularios: number; activos: number; leads_30: number; sin_atender: number; sin_atender_vencidos: number; convertidos: number };
  ultimos: LeadWeb[];
  marcas: Opcion[];
  limites: { por_ip: number; minutos_ip: number; por_hora: number };
};

const TONO_LEAD: Record<string, Tone> = { NEW: "warn", CONTACTED: "info", QUALIFIED: "info", WON: "ok", LOST: "neutral", DISCARDED: "neutral" };

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    toast.ok("Dirección copiada");
  } catch {
    toast.info(texto);
  }
}

function Seccion({ titulo, children, accion }: { titulo: string; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <section className="grid content-start gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-ink">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

/**
 * CRM-19 Formularios y popups de la web: cada popup o formulario de las tiendas WordPress manda sus datos a una dirección
 * propia y entra como lead en Leads, con la página y la campaña de donde vino. Así no hacen falta plugins de CRM.
 */
export default function FormulariosWeb() {
  const { can } = useSesion();
  const router = useRouter();
  const puede = can("crm.lead.manage");
  const [datos, setDatos] = useState<Pantalla | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [nuevo, setNuevo] = useState(false);
  const [creado, setCreado] = useState<{ name: string; url: string } | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  // Formularios
  const [buscarF, setBuscarF] = useState("");
  const [estadoF, setEstadoF] = useState("");
  const [marcaF, setMarcaF] = useState("");
  // Últimos leads
  const [buscarL, setBuscarL] = useState("");
  const [estadoL, setEstadoL] = useState("");
  const [formL, setFormL] = useState("");

  useEffect(() => {
    let vigente = true;
    api<Pantalla>("/v1/crm/formularios").then((r) => { if (vigente) { setDatos(r); setError(""); } }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [version]);
  const cargar = useCallback(() => setVersion((n) => n + 1), []);
  const cargando = !datos && !error;

  const forms = useMemo(() => {
    const q = buscarF.trim().toLowerCase();
    return (datos?.formularios ?? []).filter((f) => (!estadoF || f.status === estadoF) && (!marcaF || f.brand_id === marcaF)
      && (q.length < 2 || f.name.toLowerCase().includes(q) || f.marca.toLowerCase().includes(q)));
  }, [datos, buscarF, estadoF, marcaF]);
  const leads = useMemo(() => {
    const q = buscarL.trim().toLowerCase();
    return (datos?.ultimos ?? []).filter((l) => (!estadoL || l.status === estadoL) && (!formL || l.form_name === formL)
      && (q.length < 2 || [l.full_name, l.phone ?? "", l.email ?? "", l.campana ?? "", l.form_name ?? ""].some((x) => x.toLowerCase().includes(q))));
  }, [datos, buscarL, estadoL, formL]);
  const pagF = usePaginaLocal(forms, `${buscarF}|${estadoF}|${marcaF}`, 10);
  const pagL = usePaginaLocal(leads, `${buscarL}|${estadoL}|${formL}`, 10);

  async function cambiarEstado(f: Formulario) {
    setOcupado(f.id);
    try {
      await api(`/v1/crm/formularios/${f.id}`, { method: "PUT", body: { status: f.status === "ACTIVE" ? "PAUSED" : "ACTIVE" } });
      toast.ok(f.status === "ACTIVE" ? `${f.name}: pausado` : `${f.name}: activo`);
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  async function quitar(f: Formulario) {
    if (!(await confirmAction({ title: `Quitar ${f.name}`, message: "La dirección deja de recibir. Los leads que ya entraron se quedan.", confirmLabel: "Quitar", danger: true }))) return;
    setOcupado(f.id);
    try {
      await api(`/v1/crm/formularios/${f.id}`, { method: "DELETE" });
      toast.ok("Formulario quitado");
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  const colForms: Column<Formulario>[] = [
    { key: "name", header: "Formulario", cardTitle: true, render: (f) => <div><p className="font-semibold text-ink">{f.name}</p><p className="text-[12px] text-muted">{f.marca}</p></div> },
    { key: "url", header: "Dirección para el webhook", render: (f) => (
      <span className="flex items-start gap-1">
        <code className="font-mono text-[11.5px] break-all text-ink">{f.url}</code>
        <IconButton icon={Copy} label={`Copiar la dirección de ${f.name}`} onClick={(e) => { e.stopPropagation(); copiar(f.url); }} />
      </span>
    ) },
    { key: "received", header: "Recibidos", align: "right", render: (f) => <span className="tabular-nums">{numero(f.received)}</span> },
    { key: "last_at", header: "Último", hideOnMobile: true, render: (f) => <span className="text-[12.5px]">{f.last_at ? fechaHora(f.last_at) : "—"}</span> },
    { key: "status", header: "Estado", render: (f) => f.status === "ACTIVE" ? <Badge tone="ok">Activo</Badge> : <Badge tone="warn">Pausado</Badge> },
    ...(puede ? [{ key: "acciones", header: "", align: "right" as const, render: (f: Formulario) => (
      <span className="flex justify-end gap-0.5">
        <IconButton icon={f.status === "ACTIVE" ? Pause : Play} label={f.status === "ACTIVE" ? `Pausar ${f.name}` : `Activar ${f.name}`} disabled={ocupado === f.id} onClick={() => cambiarEstado(f)} />
        <IconButton icon={Trash2} label={`Quitar ${f.name}`} disabled={ocupado === f.id} onClick={() => quitar(f)} className="hover:text-bad" />
      </span>
    ) }] : []),
  ];

  const colLeads: Column<LeadWeb>[] = [
    { key: "first_contact_at", header: "Llegó", render: (l) => <span className="text-[12.5px] whitespace-nowrap">{fechaHora(l.first_contact_at)}</span> },
    { key: "full_name", header: "Contacto", cardTitle: true, render: (l) => (
      <div>
        <p className="font-semibold text-ink">{l.full_name}{l.forms_count > 1 && <span className="ml-1.5 text-[11.5px] font-normal text-muted">({l.forms_count} envíos)</span>}</p>
        <p className="text-[12px] text-muted">{[l.phone, l.email].filter(Boolean).join(" · ")}</p>
      </div>
    ) },
    { key: "form_name", header: "Formulario", render: (l) => <div><p className="text-[12.5px]">{l.form_name ?? "—"}</p>{l.marca && <p className="text-[11.5px] text-muted">{l.marca}</p>}</div> },
    { key: "campana", header: "Campaña", render: (l) => <span className="text-[12.5px]">{l.campana ?? "—"}</span> },
    { key: "page_url", header: "Página", hideOnMobile: true, render: (l) => l.page_url
      ? <span className="block max-w-[220px] truncate text-[12px] text-muted" title={l.page_url}>{l.page_url.replace(/^https?:\/\//, "")}</span> : <span className="text-muted">—</span> },
    { key: "status", header: "Estado", render: (l) => <Badge tone={TONO_LEAD[l.status] ?? "neutral"}>{l.status_name}</Badge> },
  ];

  const c = datos?.cifras;
  const nombresForm = [...new Set((datos?.ultimos ?? []).map((l) => l.form_name).filter((x): x is string => !!x))].sort();
  return (
    <div className="space-y-6">
      <PageHeader description="Cada popup o formulario de tus tiendas WordPress manda sus datos a una dirección propia y entra como lead en Leads, con la página y la campaña de donde vino. Así ya no necesitas plugins de CRM en WordPress."
        actions={puede && <Button variant="primary" icon={Plus} onClick={() => setNuevo(true)}>Nuevo formulario</Button>} />
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Formularios" icono={FileInput} destacada valor={cargando ? undefined : numero(c?.formularios)} detalle={c ? `${numero(c.activos)} activos` : undefined} />
        <Cifra titulo="Leads de la web (30 días)" valor={cargando ? undefined : numero(c?.leads_30)} detalle="Entraron por un formulario" />
        <Cifra titulo="Sin atender" tono={c?.sin_atender_vencidos ? "bad" : c?.sin_atender ? "warn" : "ok"} valor={cargando ? undefined : numero(c?.sin_atender)}
          detalle={c?.sin_atender_vencidos ? `${numero(c.sin_atender_vencidos)} con más de un día` : "Nuevos, sin contactar"} />
        <Cifra titulo="Convertidos en cliente" valor={cargando ? undefined : numero(c?.convertidos)} detalle="Ganados o ya clientes" />
      </div>
      {!!c?.sin_atender && (
        <Alert tone={c.sin_atender_vencidos ? "bad" : "warn"}>
          {numero(c.sin_atender)} lead(s) de formularios de la web sin atender. <button type="button" className="font-semibold underline" onClick={() => router.push("/m/crm/crm-05")}>Ir a Leads</button>
        </Alert>
      )}

      <Seccion titulo="Formularios">
        <DataTable columns={colForms} rows={pagF.filas} pagination={pagF.props} rowKey={(f) => f.id} loading={cargando}
          empty={datos?.formularios.length ? "Ningún formulario con estos filtros." : "Aún no tienes formularios. Crea uno por cada popup o formulario de la web."}
          search={{ value: buscarF, onChange: setBuscarF, placeholder: "Buscar formulario o marca…" }}
          toolbar={<>
            <FiltroSelect etiqueta="Estado" ancho={150} value={estadoF} onChange={setEstadoF} options={[{ value: "ACTIVE", label: "Activos" }, { value: "PAUSED", label: "Pausados" }]} />
            <FiltroSelect etiqueta="Marca" todos="todas" ancho={180} value={marcaF} onChange={setMarcaF} options={datos?.marcas ?? []} />
          </>} />
      </Seccion>

      <Seccion titulo="Cómo conectarlo en WordPress">
        <ol className="grid list-decimal gap-2 rounded-xl border border-line bg-surface p-4 pl-9 text-[13px] text-ink shadow-card">
          <li><b>Elementor Pro (formularios y popups):</b> en el formulario, «Acciones después del envío» → agrega «Webhook» y pega la dirección. Nombra los campos nombre, telefono, email y mensaje.</li>
          <li><b>Contact Form 7:</b> instala un complemento de webhook (por ejemplo «CF7 to Webhook») y pega la dirección. Los campos your-name, your-email, your-phone y your-message se reconocen solos.</li>
          <li><b>OptinMonster, Popup Maker u otro:</b> usa su integración «Webhook» o «Zapier/Webhook» con la misma dirección.</li>
          <li><b>Formulario HTML propio:</b> pon la dirección en action=&quot;…&quot; con method=&quot;post&quot;. Agrega un campo oculto vacío llamado website para frenar robots, y _redirect con la página de gracias (https).</li>
          <li>Si la página tiene utm_source o utm_campaign, mándalos como campos ocultos: el lead queda con la campaña y lo ves en Publicidad.</li>
          <li>Si el mismo teléfono o correo vuelve a escribir en 24 horas, se suma al lead abierto en vez de duplicarlo.</li>
          {datos && <li>Cada dirección acepta hasta {numero(datos.limites.por_hora)} envíos por hora, y cada visitante hasta {datos.limites.por_ip} cada {datos.limites.minutos_ip} minutos.</li>}
        </ol>
      </Seccion>

      <Seccion titulo="Últimos leads de la web">
        <DataTable columns={colLeads} rows={pagL.filas} pagination={pagL.props} rowKey={(l) => l.id} loading={cargando}
          onRowClick={() => router.push("/m/crm/crm-05")}
          empty={datos?.ultimos.length ? "Ningún lead con estos filtros." : "Todavía no entra ningún lead desde la web."}
          search={{ value: buscarL, onChange: setBuscarL, placeholder: "Buscar nombre, teléfono, correo o campaña…" }}
          toolbar={<>
            <FiltroSelect etiqueta="Estado" ancho={160} value={estadoL} onChange={setEstadoL}
              options={[["NEW", "Nuevo"], ["CONTACTED", "Contactado"], ["QUALIFIED", "Calificado"], ["WON", "Ganado"], ["LOST", "Perdido"], ["DISCARDED", "Descartado"]].map(([value, label]) => ({ value, label }))} />
            <FiltroSelect etiqueta="Formulario" ancho={200} value={formL} onChange={setFormL} options={nombresForm.map((n) => ({ value: n, label: n }))} />
          </>} />
      </Seccion>

      {nuevo && datos && <NuevoFormulario marcas={datos.marcas} onClose={() => setNuevo(false)} onCreado={(r) => { setNuevo(false); setCreado(r); cargar(); }} />}
      {creado && (
        <Modal open onClose={() => setCreado(null)} title="Dirección creada" description={creado.name}
          footer={<><Button icon={Copy} onClick={() => copiar(creado.url)}>Copiar</Button><Button variant="primary" onClick={() => setCreado(null)}>Listo</Button></>}>
          <div className="grid gap-3">
            <p className="text-[13.5px]">Pega esta dirección en el webhook del formulario:</p>
            <code className="rounded-lg bg-surface-2 p-3 font-mono text-[12.5px] break-all text-ink">{creado.url}</code>
          </div>
        </Modal>
      )}
    </div>
  );
}

function NuevoFormulario({ marcas, onClose, onCreado }: { marcas: Opcion[]; onClose: () => void; onCreado: (r: { name: string; url: string }) => void }) {
  const [v, setV] = useState({ name: "", brand_id: marcas.length === 1 ? marcas[0].value : "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function crear(e: FormEvent) {
    e.preventDefault();
    setGuardando(true); setError(""); setErrores({});
    try {
      onCreado(await api<{ name: string; url: string }>("/v1/crm/formularios", { method: "POST", body: v }));
    } catch (err) {
      const porCampo = erroresDe(err);
      setErrores(porCampo);
      if (!Object.keys(porCampo).length) setError(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title="Nuevo formulario"
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button type="submit" form="f-formulario" variant="primary" loading={guardando}>Crear dirección</Button></>}>
      <form id="f-formulario" onSubmit={crear} noValidate className="grid gap-4">
        {error && <Alert tone="bad">{error}</Alert>}
        <Field label="Nombre" required error={errores.name}>
          <Input value={v.name} onChange={(e) => setV((x) => ({ ...x, name: e.target.value }))} maxLength={80} placeholder="Popup 10 % primera compra · Don Guando" />
        </Field>
        <Field label="Marca" required error={errores.brand_id} hint="El lead entra con esta marca.">
          <Select value={v.brand_id} onChange={(e) => setV((x) => ({ ...x, brand_id: e.target.value }))} placeholder="Elige la marca" options={marcas} />
        </Field>
      </form>
    </Modal>
  );
}
