"use client";

import { useEffect, useState } from "react";
import { Ban, Mail, Pencil, Save, UserCheck } from "lucide-react";
import { Alert, Badge, Button, DataTable, FiltroSelect, Field, IconButton, Input, Modal, Select, confirmAction, toast } from "@/components/ui";
import { usePaginaLocal } from "@/lib/paginas";
import { ApiError, erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora } from "@/lib/formato";

export type AdministradorEmpresa = {
  id: string; name: string; email: string; roles: string[]; es_contacto: boolean; phone: string | null; status: "INVITED" | "ACTIVE" | "LOCKED" | "INACTIVE"; status_name: string;
  last_login: string | null; invited_at: string | null; deactivated_reason: string | null;
};
export type DatosDeLaEmpresa = {
  id: string; name: string; short: string; ruc: string | null; business_type: string | null;
  address: string | null; phone: string | null; email: string | null; website: string | null;
  /** Su razón social del alta ya emitió comprobantes: su RUC no se cambia desde aquí. */
  razon_social_facturo: boolean;
};

const ESTADOS: Record<AdministradorEmpresa["status"], string> = { ACTIVE: "Activo", INVITED: "Aún no creó su contraseña", LOCKED: "Bloqueado", INACTIVE: "Deshabilitado" };
const TONO_ACCESO: Record<AdministradorEmpresa["status"], "ok" | "warn" | "bad"> = { ACTIVE: "ok", INVITED: "warn", LOCKED: "bad", INACTIVE: "bad" };

/** OPS-03 «Editar datos»: corrige lo que se escribió mal al darla de alta. Queda en la bitácora con el antes y el después. */
export function EditarEmpresa({ e, onClose, onGuardado }: { e: DatosDeLaEmpresa; onClose: () => void; onGuardado: () => void }) {
  const [f, setF] = useState({ name: e.name, short: e.short, ruc: e.ruc ?? "", business_type: e.business_type ?? "", address: e.address ?? "",
    phone: e.phone ?? "", email: e.email ?? "", website: e.website ?? "" });
  const [rubros, setRubros] = useState<{ code: string; name: string }[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value }) });

  useEffect(() => { apiConsola<{ rubros: { code: string; name: string }[] }>("/empresas/opciones").then((r) => setRubros(r.rubros)).catch(() => {}); }, []);

  async function guardar(ev: React.FormEvent) {
    ev.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      const r = await apiConsola<{ razon_social_actualizada: boolean; ruc_sin_cambiar: boolean }>(`/empresas/${e.id}`, { method: "PUT", body: { ...f, business_type: f.business_type || null } });
      toast.ok(r.ruc_sin_cambiar ? "Datos corregidos. El RUC de su razón social quedó igual porque ya facturó con él"
        : r.razon_social_actualizada ? "Datos corregidos, también en su razón social" : "Datos de la empresa corregidos");
      onGuardado();
    } catch (err) {
      // Las reglas del RUC (dígito verificador, RUC de otra empresa) y de la web van debajo de su campo.
      const regla = err instanceof ApiError ? err.code : undefined;
      setErrores({ ...erroresDe(err), ...(regla === "RN-ONB-01" || regla === "RN-ONB-02" ? { ruc: mensajeDe(err) } : regla === "RN-OPS-03" && /web/i.test(mensajeDe(err)) ? { website: mensajeDe(err) } : {}) });
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} size="lg" title="Editar datos de la empresa"
      description="Para corregir lo que se escribió mal al darla de alta. El cambio queda en «Acciones de la consola» con lo que había antes."
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-empresa" icon={Save} loading={guardando}>Guardar cambios</Button></>}>
      <form id="f-empresa" onSubmit={guardar} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Razón social" required error={errores.name}><Input maxLength={200} {...campo("name")} /></Field>
          <Field label="Nombre comercial" required error={errores.short} hint="El que ve la empresa en su sistema."><Input maxLength={80} {...campo("short")} /></Field>
          <Field label="RUC" required error={errores.ruc} hint="11 dígitos; se revisa que sea válido y que no sea de otra empresa.">
            <Input inputMode="numeric" maxLength={11} value={f.ruc} onChange={(ev) => setF({ ...f, ruc: ev.target.value.replace(/\D/g, "") })} />
          </Field>
          <Field label="Rubro" error={errores.business_type}>
            <Select value={f.business_type} onChange={(ev) => setF({ ...f, business_type: ev.target.value })} placeholder="Sin rubro"
              options={rubros.map((r) => ({ value: r.code, label: r.name }))} />
          </Field>
        </div>
        <Field label="Dirección" error={errores.address} hint="Si su razón social tiene el RUC del alta, también se corrige su domicilio fiscal.">
          <Input maxLength={250} {...campo("address")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Teléfono" error={errores.phone}><Input type="tel" maxLength={20} {...campo("phone")} /></Field>
          <Field label="Correo" error={errores.email}><Input type="email" maxLength={120} {...campo("email")} /></Field>
          <Field label="Sitio web" error={errores.website}><Input maxLength={200} placeholder="www.miempresa.com" {...campo("website")} /></Field>
        </div>
        {e.razon_social_facturo && f.ruc !== (e.ruc ?? "") && (
          <Alert tone="warn" title="Ya facturó con el RUC anterior">
            Se corrige el RUC que ve la consola, pero no el de su razón social: sus boletas y facturas ya están ante SUNAT con el RUC anterior.
            Si de verdad cambió de RUC, la empresa registra la razón social nueva en su configuración, con su contador.
          </Alert>
        )}
        <Alert tone="info">Lo demás (marcas, locales, logo) lo cambia la propia empresa en su configuración.</Alert>
      </form>
    </Modal>
  );
}

/** «Corregir datos» del administrador: sobre todo el correo mal escrito al darla de alta. */
function CorregirAdministrador({ empresa, a, onClose, onGuardado }: { empresa: string; a: AdministradorEmpresa; onClose: () => void; onGuardado: () => void }) {
  const [f, setF] = useState({ name: a.name, email: a.email, phone: a.phone ?? "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const cambiaCorreo = f.email.trim().toLowerCase() !== a.email.toLowerCase();

  async function guardar(ev: React.FormEvent) {
    ev.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      const r = await apiConsola<{ pide_reenviar: boolean }>(`/empresas/${empresa}/administradores/${a.id}`, { method: "PUT", body: { name: f.name, email: f.email, ...(a.es_contacto ? { phone: f.phone || null } : {}) } });
      toast.ok(r.pide_reenviar ? "Datos corregidos. Usa «Reenviar acceso» para mandarle el código al correo nuevo" : `Datos de ${f.name.trim()} corregidos`);
      onGuardado();
    } catch (err) {
      setErrores({ ...erroresDe(err), ...(err instanceof ApiError && err.code === "RN-SEG-01" ? { email: mensajeDe(err) } : {}) });
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title={`Corregir datos de ${a.name}`}
      description="El cambio queda en «Acciones de la consola» con lo que había antes."
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-admin" icon={Save} loading={guardando}>Guardar cambios</Button></>}>
      <form id="f-admin" onSubmit={guardar} className="grid gap-4">
        <Field label="Nombre" required error={errores.name}><Input maxLength={120} value={f.name} onChange={(ev) => setF({ ...f, name: ev.target.value })} /></Field>
        <Field label="Correo" required error={errores.email} hint="Con este correo ingresa. No puede ser el de otro usuario de la empresa.">
          <Input type="email" maxLength={80} value={f.email} onChange={(ev) => setF({ ...f, email: ev.target.value })} />
        </Field>
        {a.es_contacto && (
          <Field label="Celular" error={errores.phone} hint="Es el celular de contacto de la empresa.">
            <Input type="tel" maxLength={16} value={f.phone} onChange={(ev) => setF({ ...f, phone: ev.target.value })} />
          </Field>
        )}
        {cambiaCorreo && (
          <Alert tone="warn">{a.status === "INVITED"
            ? "El código que se le mandó deja de servir. Después de guardar, usa «Reenviar acceso» para mandarlo al correo nuevo."
            : "Desde ahora ingresa con el correo nuevo; su contraseña no cambia."}</Alert>
        )}
      </form>
    </Modal>
  );
}

/** «Administradores de la empresa» en la ficha: sus Gerentes y Administradores del sistema, con buscador y, con permiso,
 *  corregir, reenviar el acceso y deshabilitarlo o habilitarlo, persona por persona. */
export function AdministradoresDeLaEmpresa({ empresa, filas, puede, puedeReenviar, onCambio }:
  { empresa: string; filas: AdministradorEmpresa[]; puede: boolean; puedeReenviar: boolean; onCambio: () => void }) {
  const [f, setF] = useState({ buscar: "", status: "" });
  const [corregir, setCorregir] = useState<AdministradorEmpresa | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const q = f.buscar.trim().toLowerCase();
  const vis = filas.filter((a) => (!f.status || a.status === f.status) && (q.length < 2 || `${a.name} ${a.email} ${a.roles.join(" ")}`.toLowerCase().includes(q)));
  const pag = usePaginaLocal(vis, JSON.stringify(f), 10);
  const activos = filas.filter((a) => a.status !== "INACTIVE").length;

  async function accion(a: AdministradorEmpresa, ruta: "reenviar" | "acceso", habilitar?: boolean) {
    let body: Record<string, unknown> | undefined;
    if (ruta === "reenviar") {
      if (!(await confirmAction({ title: `¿Reenviar el acceso a ${a.name}?`, confirmLabel: "Reenviar acceso",
        message: `Le llega a ${a.email} un código nuevo para crear su contraseña. Los códigos anteriores dejan de servir.` }))) return;
    } else if (habilitar) {
      if (!(await confirmAction({ title: `¿Habilitar el acceso de ${a.name}?`, confirmLabel: "Habilitar",
        message: "Vuelve a quedar por crear su contraseña: después usa «Reenviar acceso» para mandarle el código." }))) return;
      body = { habilitar: true };
    } else {
      const r = await confirmAction({ title: `¿Deshabilitar el acceso de ${a.name}?`, confirmLabel: "Deshabilitar", danger: true, reason: { label: "Motivo", min: 5 },
        message: `Ya no podrá ingresar con ${a.email} y se cierran sus sesiones abiertas.${activos <= 1 ? " Es el único administrador con acceso: la empresa queda sin administrador hasta que lo habilites." : ""}` });
      if (!r) return;
      body = { habilitar: false, reason: r.reason };
    }
    setOcupado(true);
    try {
      await apiConsola(`/empresas/${empresa}/administradores/${a.id}/${ruta}`, { method: "POST", body });
      toast.ok(ruta === "reenviar" ? `Acceso reenviado a ${a.email}` : habilitar ? `Acceso de ${a.name} habilitado` : `Acceso de ${a.name} deshabilitado`);
      onCambio();
    } catch (err) {
      toast.error(mensajeDe(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <DataTable rowKey={(a) => a.id} rows={pag.filas} pagination={pag.props}
        empty={f.buscar || f.status ? "Nadie con esa búsqueda." : "La empresa no tiene usuarios Gerente ni Administrador del sistema."}
        search={{ value: f.buscar, onChange: (v) => setF({ ...f, buscar: v }), placeholder: "Buscar nombre, correo o rol…" }}
        toolbar={<FiltroSelect etiqueta="Acceso" ancho={210} value={f.status} onChange={(v) => setF({ ...f, status: v })}
          options={Object.entries(ESTADOS).map(([value, label]) => ({ value, label }))} />}
        columns={[
          { key: "name", header: "Nombre", cardTitle: true, render: (a) => (
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">{a.name}
                {a.es_contacto && <Badge tone="info">Contacto del alta</Badge>}</p>
              <p className="text-[12.5px] break-all text-muted">{a.email}{a.phone ? ` · ${a.phone}` : ""}</p>
            </div>
          ) },
          { key: "roles", header: "Rol", render: (a) => a.roles.join(", ") },
          { key: "status", header: "Acceso", render: (a) => (
            <div className="grid gap-0.5">
              <Badge tone={TONO_ACCESO[a.status] ?? "warn"} dot>{a.status_name}</Badge>
              {a.status === "INACTIVE" && a.deactivated_reason && <span className="text-[12px] text-muted">{a.deactivated_reason}</span>}
            </div>
          ) },
          { key: "last_login", header: "Último ingreso", hideOnMobile: true, render: (a) => a.status === "INVITED"
            ? <span className="text-muted">{a.invited_at ? `Acceso enviado el ${fechaHora(a.invited_at)}` : "Aún no ingresa"}</span>
            : a.last_login ? fechaHora(a.last_login) : <span className="text-muted">Aún no ingresa</span> },
          ...(puede || puedeReenviar ? [{ key: "acciones", header: "Acciones", align: "right" as const, render: (a: AdministradorEmpresa) => (
            <div className="flex justify-end gap-0.5">
              {puede && <IconButton icon={Pencil} label="Corregir datos" onClick={() => setCorregir(a)} disabled={ocupado} />}
              {puedeReenviar && a.status === "INVITED" && <IconButton icon={Mail} label="Reenviar acceso" onClick={() => accion(a, "reenviar")} disabled={ocupado} />}
              {puede && (a.status === "INACTIVE"
                ? <IconButton icon={UserCheck} label="Habilitar acceso" onClick={() => accion(a, "acceso", true)} disabled={ocupado} />
                : <IconButton icon={Ban} label="Deshabilitar acceso" onClick={() => accion(a, "acceso", false)} disabled={ocupado} className="hover:text-bad" />)}
            </div>
          ) }] : []),
        ]} />
      {corregir && <CorregirAdministrador empresa={empresa} a={corregir} onClose={() => setCorregir(null)} onGuardado={() => { setCorregir(null); onCambio(); }} />}
    </>
  );
}
