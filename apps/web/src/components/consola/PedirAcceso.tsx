"use client";

import { useEffect, useState } from "react";
import { KeyRound, Search } from "lucide-react";
import { Alert, Button, Checkbox, Field, Input, Modal, Select, Textarea, toast } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { setToken } from "@/lib/auth";
import { MODULOS } from "@/lib/modulos";

const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Opciones = { empresas: { id: string; short: string }[]; modulos: string[]; tickets: { id: string; number: string; subject: string }[]; max_horas: number; minutos_supervisor?: number };

/**
 * OPS-05 Entrar como supervisor o pedir acceso de soporte: empresa, ticket, motivo, nivel, módulos, exportación y horas.
 * Solo lectura sin exportar (supervisor) queda vigente al pedirlo y dura 30 minutos (parámetro de la plataforma); lo
 * demás queda pendiente hasta que la empresa lo apruebe. Nivel 1 de soporte pide solo lectura; lectura y escritura, nivel 2,
 * ingeniería y administración.
 */
export function PedirAcceso({ empresa, ticket, onClose, onPedido }: { empresa?: string; ticket?: string; onClose: () => void; onPedido: () => void }) {
  const yo = useUsuarioConsola();
  const [f, setF] = useState({ tenant_id: empresa ?? "", ticket_id: ticket ?? "", reason: "", level: "RO", modules: [] as string[], can_export: false, hours: "8" });
  const [buscar, setBuscar] = useState("");
  const [op, setOp] = useState<Opciones | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiConsola<Opciones>(`/accesos/opciones${f.tenant_id ? `?tenant=${f.tenant_id}` : ""}`).then(setOp).catch((e) => toast.error(mensajeDe(e)));
  }, [f.tenant_id]);

  const rw = Boolean(yo.puede["access.request_rw"]);
  const supervisor = f.level === "RO" && !f.can_export;
  const minutos = op?.minutos_supervisor ?? 30;
  const nombre = (c: string) => MODULOS.find((m) => m.code === c)?.name ?? c;
  const modulos = [...(op?.modulos ?? [])].sort((a, b) => nombre(a).localeCompare(nombre(b), "es"));
  const todos = modulos.length > 0 && modulos.every((c) => f.modules.includes(c));
  // Con el buscador escrito, la casilla de arriba marca o desmarca solo lo encontrado.
  const q = sinTildes(buscar.trim());
  const vistos = modulos.filter((c) => !q || sinTildes(nombre(c)).includes(q));
  const vistosMarcados = vistos.filter((c) => f.modules.includes(c)).length;
  const todosVistos = vistos.length > 0 && vistosMarcados === vistos.length;
  const alternarVistos = () => setF({ ...f, modules: todosVistos ? f.modules.filter((c) => !vistos.includes(c)) : [...new Set([...f.modules, ...vistos])] });
  const marcar = (c: string) => setF({ ...f, modules: f.modules.includes(c) ? f.modules.filter((m) => m !== c) : [...f.modules, c] });

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      const r = await apiConsola<{ id: string; status?: string }>("/accesos", { method: "POST", body: { ...f, modules: todos ? [] : f.modules, ticket_id: f.ticket_id || null, hours: supervisor ? null : Number(f.hours) } });
      // Supervisor: queda vigente al pedirlo, así que se entra de una vez (en otra pestaña).
      if (r?.status === "ACTIVE") await entrarConAcceso(r.id);
      toast.ok(r?.status === "ACTIVE" ? `Entraste como supervisor por ${minutos} minutos (se abrió en otra pestaña)` : "Acceso pedido: queda por aprobar en la empresa");
      onPedido();
    } catch (err) {
      setErrores(erroresDe(err));
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title={supervisor ? "Entrar como supervisor" : "Pedir acceso de soporte"}
      description={supervisor
        ? `Solo lectura y sin exportar, por ${minutos} minutos, sin esperar a la empresa. Es personal y la empresa recibe el aviso.`
        : "La empresa lo aprueba o lo rechaza. Es personal: entra solo quien lo pide, por el tiempo que la empresa apruebe."}
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-acceso" icon={KeyRound} loading={guardando}>{supervisor ? "Entrar" : "Pedir acceso"}</Button></>}>
      <form id="f-acceso" onSubmit={enviar} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Empresa" required error={errores.tenant_id}>
            <Select value={f.tenant_id} onChange={(e) => { setF({ ...f, tenant_id: e.target.value, ticket_id: "", modules: [] }); setBuscar(""); }} placeholder="Elige la empresa"
              options={(op?.empresas ?? []).map((t) => ({ value: t.id, label: t.short }))} />
          </Field>
          <Field label="Ticket" error={errores.ticket_id}>
            <Select value={f.ticket_id} onChange={(e) => setF({ ...f, ticket_id: e.target.value })} placeholder="Sin ticket" disabled={!f.tenant_id}
              options={(op?.tickets ?? []).map((t) => ({ value: t.id, label: `${t.number} · ${t.subject}` }))} />
          </Field>
        </div>
        <Field label="Motivo" required error={errores.reason} hint="Lo ve la empresa al aprobar: qué vas a revisar y por qué.">
          <Textarea rows={3} maxLength={1000} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nivel" required error={errores.level}>
            <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={[
              { value: "RO", label: "Solo lectura" }, { value: "RW", label: "Lectura y escritura", disabled: !rw },
            ]} />
          </Field>
          {supervisor ? (
            <Field label="Duración"><p className="py-2 text-[13.5px]">{minutos} minutos <span className="text-muted">· para más, se vuelve a entrar</span></p></Field>
          ) : (
            <Field label="Horas sugeridas" required error={errores.hours} hint={op ? `Máximo ${op.max_horas} h` : undefined}>
              <Input type="number" min={1} max={op?.max_horas ?? 72} value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} />
            </Field>
          )}
        </div>
        <Checkbox checked={f.can_export} onChange={(v) => setF({ ...f, can_export: v })} label="Necesito exportar (descargar archivos)" />
        <Field label="Módulos" error={errores.modules} hint="Sin marcar ninguno: todos los módulos de la empresa.">
          {!f.tenant_id ? <p className="text-[13px] text-muted">Elige primero la empresa.</p> : (
            <div className="overflow-hidden rounded-lg border border-line">
              {modulos.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2 px-2.5 py-1.5">
                  <Checkbox checked={todosVistos} indeterminate={vistosMarcados > 0 && !todosVistos} onChange={alternarVistos} disabled={!vistos.length}
                    label={<span className="font-semibold">{q ? "Seleccionar los encontrados" : "Seleccionar todos"}</span>} />
                  <span className="text-[12px] text-muted">{f.modules.length} de {modulos.length} marcados</span>
                  <div className="relative w-full">
                    <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-muted" />
                    {/* Enter aquí no envía el formulario: solo se está buscando. */}
                    <Input type="search" aria-label="Buscar módulo" placeholder="Buscar módulo…" value={buscar} onChange={(e) => setBuscar(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} className="pl-9" />
                  </div>
                </div>
              )}
              {q && !vistos.length && <p role="status" className="p-2.5 text-[13.5px] text-muted">Ningún módulo coincide con «{buscar.trim()}».</p>}
              <div className="grid max-h-52 grid-cols-2 gap-x-3 gap-y-1.5 overflow-y-auto p-2.5 sm:grid-cols-3">
                {vistos.map((c) => <Checkbox key={c} checked={f.modules.includes(c)} onChange={() => marcar(c)} label={nombre(c)} />)}
              </div>
            </div>
          )}
        </Field>
        <Alert tone="info">{supervisor
          ? `Solo lectura sin exportar: queda vigente al pedirlo por ${minutos} minutos, sin esperar a la empresa. La empresa recibe el aviso y puede sacarte en cualquier momento.`
          : "Lectura y escritura, o con exportación: queda por aprobar en la empresa."}</Alert>
        {!rw && <Alert tone="info">Tu rol pide accesos de solo lectura.</Alert>}
      </form>
    </Modal>
  );
}

/** OPS-06: abre la empresa con el acceso, en otra pestaña (la sesión vence con el acceso). */
export async function entrarConAcceso(id: string) {
  try {
    const r = await apiConsola<{ token: string }>(`/accesos/${id}/entrar`, { method: "POST" });
    setToken(r.token, false);
    window.open("/inicio", "_blank", "noopener");
  } catch (e) {
    toast.error(mensajeDe(e));
  }
}
