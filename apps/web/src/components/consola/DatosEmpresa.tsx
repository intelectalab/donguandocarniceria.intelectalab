"use client";

import { useEffect, useState } from "react";
import { Ban, Mail, Pencil, Save, UserCheck } from "lucide-react";
import { Alert, Badge, Button, DetailList, Field, Input, Modal, Select, confirmAction, toast } from "@/components/ui";
import { ApiError, erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora } from "@/lib/formato";

export type AdministradorEmpresa = {
  id: string; name: string; email: string; phone: string | null; status: "INVITED" | "ACTIVE" | "LOCKED" | "INACTIVE"; status_name: string;
  last_login: string | null; invited_at: string | null; deactivated_reason: string | null;
};
export type DatosDeLaEmpresa = {
  id: string; name: string; short: string; ruc: string | null; business_type: string | null;
  address: string | null; phone: string | null; email: string | null; website: string | null;
};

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
      const r = await apiConsola<{ razon_social_actualizada: boolean }>(`/empresas/${e.id}`, { method: "PUT", body: { ...f, business_type: f.business_type || null } });
      toast.ok(r.razon_social_actualizada ? "Datos corregidos, también en su razón social" : "Datos de la empresa corregidos");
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
      const r = await apiConsola<{ pide_reenviar: boolean }>(`/empresas/${empresa}/administrador`, { method: "PUT", body: { ...f, phone: f.phone || null } });
      toast.ok(r.pide_reenviar ? "Datos corregidos. Usa «Reenviar acceso» para mandarle el código al correo nuevo" : "Datos del administrador corregidos");
      onGuardado();
    } catch (err) {
      setErrores({ ...erroresDe(err), ...(err instanceof ApiError && err.code === "RN-SEG-01" ? { email: mensajeDe(err) } : {}) });
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title="Corregir datos del administrador"
      description="El cambio queda en «Acciones de la consola» con lo que había antes."
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-admin" icon={Save} loading={guardando}>Guardar cambios</Button></>}>
      <form id="f-admin" onSubmit={guardar} className="grid gap-4">
        <Field label="Nombre" required error={errores.name}><Input maxLength={120} value={f.name} onChange={(ev) => setF({ ...f, name: ev.target.value })} /></Field>
        <Field label="Correo" required error={errores.email} hint="Con este correo ingresa. No puede ser el de otro usuario de la empresa.">
          <Input type="email" maxLength={80} value={f.email} onChange={(ev) => setF({ ...f, email: ev.target.value })} />
        </Field>
        <Field label="Celular" error={errores.phone}><Input type="tel" maxLength={16} value={f.phone} onChange={(ev) => setF({ ...f, phone: ev.target.value })} /></Field>
        {cambiaCorreo && (
          <Alert tone="warn">{a.status === "INVITED"
            ? "El código que se le mandó deja de servir. Después de guardar, usa «Reenviar acceso» para mandarlo al correo nuevo."
            : "Desde ahora ingresa con el correo nuevo; su contraseña no cambia."}</Alert>
        )}
      </form>
    </Modal>
  );
}

/** Tarjeta «Su administrador» de la ficha: sus datos y, con permiso, corregir, reenviar el acceso y deshabilitarlo o habilitarlo. */
export function AdministradorDeLaEmpresa({ empresa, a, puede, onCambio }: { empresa: string; a: AdministradorEmpresa | null; puede: boolean; onCambio: () => void }) {
  const [corregir, setCorregir] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!a) return <p className="text-[13.5px] text-muted">La empresa no tiene un usuario administrador (Gerente).</p>;

  async function accion(ruta: "reenviar" | "acceso", habilitar?: boolean) {
    if (!a) return;
    let body: Record<string, unknown> | undefined;
    if (ruta === "reenviar") {
      if (!(await confirmAction({ title: "¿Reenviar el acceso?", confirmLabel: "Reenviar acceso",
        message: `Le llega a ${a.email} un código nuevo para crear su contraseña. Los códigos anteriores dejan de servir.` }))) return;
    } else if (habilitar) {
      if (!(await confirmAction({ title: "¿Habilitar su acceso?", confirmLabel: "Habilitar",
        message: "Vuelve a quedar por crear su contraseña: después usa «Reenviar acceso» para mandarle el código." }))) return;
      body = { habilitar: true };
    } else {
      const r = await confirmAction({ title: "¿Deshabilitar su acceso?", confirmLabel: "Deshabilitar", danger: true, reason: { label: "Motivo", min: 5 },
        message: `${a.name} ya no podrá ingresar con ${a.email} y se cierran sus sesiones abiertas. Si es el único Gerente, la empresa queda sin administrador hasta que lo habilites.` });
      if (!r) return;
      body = { habilitar: false, reason: r.reason };
    }
    setOcupado(true);
    try {
      await apiConsola(`/empresas/${empresa}/administrador/${ruta}`, { method: "POST", body });
      toast.ok(ruta === "reenviar" ? `Acceso reenviado a ${a.email}` : habilitar ? "Acceso habilitado" : "Acceso deshabilitado");
      onCambio();
    } catch (err) {
      toast.error(mensajeDe(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="grid gap-4">
      <DetailList items={[
        { label: "Nombre", value: a.name },
        { label: "Correo", value: <span className="break-all">{a.email}</span> },
        { label: "Celular", value: a.phone },
        { label: "Acceso", value: <Badge tone={TONO_ACCESO[a.status] ?? "warn"} dot>{a.status_name}</Badge> },
        { label: a.status === "INVITED" ? "Acceso enviado" : "Último ingreso", value: a.status === "INVITED" ? (a.invited_at ? fechaHora(a.invited_at) : null) : a.last_login ? fechaHora(a.last_login) : "Aún no ingresa" },
        ...(a.status === "INACTIVE" && a.deactivated_reason ? [{ label: "Motivo", value: a.deactivated_reason }] : []),
      ]} />
      {puede && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          <Button size="sm" icon={Pencil} onClick={() => setCorregir(true)} disabled={ocupado}>Corregir datos</Button>
          {a.status === "INVITED" && <Button size="sm" icon={Mail} onClick={() => accion("reenviar")} disabled={ocupado} title="Le manda un código nuevo para crear su contraseña">Reenviar acceso</Button>}
          {a.status === "INACTIVE"
            ? <Button size="sm" icon={UserCheck} onClick={() => accion("acceso", true)} disabled={ocupado}>Habilitar acceso</Button>
            : <Button size="sm" variant="danger" icon={Ban} onClick={() => accion("acceso", false)} disabled={ocupado} title="No podrá ingresar y se cierran sus sesiones">Deshabilitar acceso</Button>}
        </div>
      )}
      {corregir && <CorregirAdministrador empresa={empresa} a={a} onClose={() => setCorregir(false)} onGuardado={() => { setCorregir(false); onCambio(); }} />}
    </div>
  );
}
