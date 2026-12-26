"use client";

import { useEffect, useState } from "react";
import { Building2, CheckCircle2, Copy, Globe, Plus, ShieldCheck, Star } from "lucide-react";
import { Alert, Badge, Button, Checkbox, Cifra, DataTable, Field, Input, Modal, PageHeader, confirmAction, toast, type Column } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { fecha, numero } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";

type Dominio = { id: string; hostname: string; is_primary: boolean; status: "ACTIVE" | "PENDING_DNS" | "PUBLISHING" | "INACTIVE"; verified_at: string | null; verify_token: string | null; plataforma: boolean };
type Respuesta = { empresa: { name: string; short: string; plan: string; status: string }; dominios: Dominio[]; por_dominio: boolean; cname: string | null; prefijo_txt: string };

const ESTADO_EMPRESA: Record<string, string> = { ACTIVE: "Activa", TRIAL: "En prueba", PAST_DUE: "Pago vencido", READ_ONLY: "Solo lectura", SUSPENDED: "Suspendida", CANCELLED: "Cerrada" };

/** PLT-13 Dominio de acceso: con qué dirección entran los usuarios del cliente (el tenant, con todas sus empresas y marcas). */
export default function DominioDeAcceso() {
  const { can } = useSesion();
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [version, setVersion] = useState(0);
  const [agregando, setAgregando] = useState(false);
  const [verificando, setVerificando] = useState<Dominio | null>(null);
  const [ocupado, setOcupado] = useState("");
  const puede = can("plt.hostname.manage");

  useEffect(() => {
    let vigente = true;
    api<Respuesta>("/v1/plt/dominios").then((r) => vigente && setDatos(r)).catch((err) => toast.error(mensajeDe(err)));
    return () => { vigente = false; };
  }, [version]);

  const recargar = () => setVersion((v) => v + 1);
  const ds = datos?.dominios ?? [];
  const principal = ds.find((d) => d.is_primary && d.status === "ACTIVE");
  const visibles = ds.filter((d) => d.status !== "INACTIVE");

  async function accion(d: Dominio, tipo: "principal" | "desactivar") {
    const ok = await confirmAction(tipo === "principal"
      ? { title: `Usar ${d.hostname} como principal`, message: "Será la dirección que se muestra a los usuarios para entrar.", confirmLabel: "Usar como principal" }
      : { title: d.status === "PENDING_DNS" ? `Retirar la solicitud de ${d.hostname}` : `Desactivar ${d.hostname}`,
          message: "Los usuarios ya no podrán entrar por esta dirección.", confirmLabel: d.status === "PENDING_DNS" ? "Retirar" : "Desactivar", danger: true });
    if (!ok) return;
    setOcupado(d.id);
    try {
      await api(`/v1/plt/dominios/${d.id}/${tipo}`, { method: "POST" });
      toast.ok(tipo === "principal" ? `${d.hostname} es el dominio principal` : `${d.hostname} desactivado`);
      recargar();
    } catch (err) {
      toast.error(mensajeDe(err));
    } finally {
      setOcupado("");
    }
  }

  const columnas: Column<Dominio>[] = [
    { key: "hostname", header: "Dominio", cardTitle: true, render: (d) => (
      <span className="inline-flex items-center gap-2 font-mono text-[13px]">{d.hostname}{d.is_primary && <Badge tone="primary">Principal</Badge>}</span>
    ) },
    { key: "status", header: "Estado", render: (d) => d.status === "ACTIVE" ? <Badge tone="ok" dot>Activo</Badge>
      : d.status === "PENDING_DNS" ? <Badge tone="warn" dot>Pendiente de DNS</Badge>
      : d.status === "PUBLISHING" ? <Badge tone="warn" dot>En preparación</Badge> : <Badge dot>Inactivo</Badge> },
    { key: "verificacion", header: "Verificación", render: (d) => d.verified_at ? `Verificado el ${fecha(d.verified_at)}`
      : d.verify_token ? <span className="font-mono text-[13.5px]">TXT {d.verify_token}</span> : <span className="text-muted">Asignado por Intelectalab</span> },
    ...(puede ? [{ key: "acciones", header: "", render: (d: Dominio) => (
      <span className="flex flex-wrap justify-end gap-2">
        {d.status === "PENDING_DNS" && <Button size="sm" icon={ShieldCheck} onClick={() => setVerificando(d)}>Verificar</Button>}
        {d.status === "ACTIVE" && !d.is_primary && <Button size="sm" variant="ghost" icon={Star} loading={ocupado === d.id} onClick={() => accion(d, "principal")}>Hacer principal</Button>}
        {!d.is_primary && !d.plataforma && d.status !== "INACTIVE" && <Button size="sm" variant="ghost" disabled={Boolean(ocupado)} onClick={() => accion(d, "desactivar")}>
          {d.status === "PENDING_DNS" ? "Retirar" : "Desactivar"}</Button>}
      </span>
    ) }] : []),
  ];

  return (
    <div className="space-y-5">
      <PageHeader description={`La dirección web con la que entran los usuarios de ${datos?.empresa.short ?? "tu negocio"}, para todas sus empresas (RUC) y marcas. Cada dominio es de un solo cliente. Un dominio propio se conecta con dos registros en su DNS (un CNAME y un TXT) y, verificado, tus usuarios entran por él.`}
        actions={puede && <Button variant="primary" icon={Plus} onClick={() => setAgregando(true)}>Agregar dominio propio</Button>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Cliente" valor={datos?.empresa.short ?? undefined} detalle={datos ? `Plan ${datos.empresa.plan}` : ""} icono={Building2} destacada />
        <Cifra titulo="Estado" valor={datos ? ESTADO_EMPRESA[datos.empresa.status] ?? datos.empresa.status : undefined} icono={CheckCircle2}
          detalle={datos?.empresa.status === "ACTIVE" ? "Se muestra el inicio de sesión" : "No se muestra el inicio de sesión"}
          tono={datos && datos.empresa.status !== "ACTIVE" ? "bad" : "ok"} />
        <Cifra titulo="Dominio principal" valor={datos ? principal?.hostname ?? "—" : undefined} detalle="Por donde entran los usuarios" icono={Star} />
        <Cifra titulo="Dominios" valor={datos ? numero(visibles.length) : undefined} detalle={datos ? (() => { const n = ds.filter((d) => d.status === "PENDING_DNS").length; return n === 1 ? "1 pendiente de DNS" : `${n} pendientes de DNS`; })() : ""} icono={Globe} />
      </div>

      <Alert tone="info">
        Tus usuarios pueden entrar por la dirección general o por tu dominio propio verificado. Por tu dominio solo entra la gente de {datos?.empresa.short ?? "tu negocio"}, y los correos (invitaciones, recuperar contraseña) llevan la dirección de tu dominio principal. Usa un subdominio, como <b>sistema.tunegocio.pe</b>: el dominio raíz suele tener ya tu página web.
      </Alert>

      <DataTable columns={columnas} rows={visibles} rowKey={(d) => d.id} loading={!datos} empty="No hay dominios registrados." />

      {agregando && <AgregarDominio onClose={() => setAgregando(false)} onAgregado={(d) => { setAgregando(false); recargar(); setVerificando(d); }} />}
      {verificando && <VerificarDominio d={verificando} cname={datos?.cname ?? null} prefijo={datos?.prefijo_txt ?? "_gestioncarnica"} onClose={() => setVerificando(null)} onVerificado={() => { setVerificando(null); recargar(); }} />}
    </div>
  );
}

function AgregarDominio({ onClose, onAgregado }: { onClose: () => void; onAgregado: (d: Dominio) => void }) {
  const [host, setHost] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setGuardando(true);
    setError("");
    try {
      const d = await api<Dominio>("/v1/plt/dominios", { method: "POST", body: { hostname: host } });
      toast.ok("Dominio agregado: falta crear los registros en tu DNS");
      onAgregado(d);
    } catch (err) {
      setError(erroresDe(err).hostname ?? mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} size="sm" placement="center" title="Agregar dominio propio"
      footer={<>
        <Button onClick={onClose} disabled={guardando}>Cancelar</Button>
        <Button variant="primary" loading={guardando} disabled={!host.trim()} onClick={guardar}>Agregar</Button>
      </>}>
      <Field label="Dominio" required error={error || undefined} hint="Un subdominio de tu negocio, por ejemplo sistema.donguando.com. Después lo conectas con dos registros en tu DNS.">
        <Input value={host} onChange={(e) => setHost(e.target.value.trim().toLowerCase())} maxLength={253} placeholder="sistema.donguando.com" className="font-mono" />
      </Field>
    </Modal>
  );
}

function VerificarDominio({ d, cname, prefijo, onClose, onVerificado }: { d: Dominio; cname: string | null; prefijo: string; onClose: () => void; onVerificado: () => void }) {
  const [principal, setPrincipal] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function verificar() {
    setGuardando(true);
    setError("");
    try {
      await api(`/v1/plt/dominios/${d.id}/verificar`, { method: "POST", body: { primary: principal } });
      toast.ok(`${d.hostname} verificado`);
      onVerificado();
    } catch (err) {
      setError(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  const copiar = (t: string) => navigator.clipboard?.writeText(t).then(() => toast.ok("Copiado"), () => {});
  return (
    <Modal open onClose={onClose} dismissable={!guardando} title={`Verificar ${d.hostname}`}
      footer={<>
        <Button onClick={onClose} disabled={guardando}>Cerrar</Button>
        <Button variant="primary" icon={ShieldCheck} loading={guardando} onClick={verificar}>Verificar ahora</Button>
      </>}>
      <div className="grid gap-4 text-[13.5px]">
        <p>Crea estos dos registros en el DNS de tu dominio (en el panel de quien te vende el dominio):</p>
        <Registro n={1} titulo="Para que tu dominio llegue al sistema" tipo="CNAME" nombre={d.hostname} valor={cname ?? "la dirección general del sistema"} copiar={copiar} />
        <Registro n={2} titulo="Para probar que el dominio es tuyo" tipo="TXT" nombre={`${prefijo}.${d.hostname}`} valor={d.verify_token ?? ""} copiar={copiar} />
        <p className="text-[13.5px] text-muted">
          Algunos paneles piden el nombre sin el dominio final (por ejemplo, solo «{d.hostname.split(".")[0]}» y «{prefijo}.{d.hostname.split(".")[0]}»). Los cambios de DNS pueden tardar unas horas. Al verificarse, el candado de seguridad (https) de tu dominio se activa en unos minutos.
        </p>
        <Checkbox checked={principal} onChange={setPrincipal} label="Usarlo como dominio principal al verificarse" />
        {error && <Alert tone="warn">{error}</Alert>}
      </div>
    </Modal>
  );
}

function Registro({ n, titulo, tipo, nombre, valor, copiar }: { n: number; titulo: string; tipo: string; nombre: string; valor: string; copiar: (t: string) => void }) {
  return (
    <div className="grid gap-2">
      <p className="text-[13.5px] font-semibold text-ink">{n}. {titulo}</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg border border-line bg-surface-2/60 p-3">
        <dt className="text-[13.5px] text-muted">Tipo</dt><dd className="font-mono">{tipo}</dd><span />
        <dt className="text-[13.5px] text-muted">Nombre</dt><dd className="break-all font-mono">{nombre}</dd>
        <button type="button" onClick={() => copiar(nombre)} aria-label={`Copiar el nombre del ${tipo}`} className="cursor-pointer text-muted hover:text-ink"><Copy size={15} /></button>
        <dt className="text-[13.5px] text-muted">Valor</dt><dd className="break-all font-mono">{valor}</dd>
        <button type="button" onClick={() => copiar(valor)} aria-label={`Copiar el valor del ${tipo}`} className="cursor-pointer text-muted hover:text-ink"><Copy size={15} /></button>
      </dl>
    </div>
  );
}
