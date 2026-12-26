"use client";

import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { ExternalLink, Save } from "lucide-react";
import { Alert, Button, Field, Input, PageHeader, buttonClass, toast } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora } from "@/lib/formato";

const VACIO = { razon_social: "", ruc: "", direccion: "", telefono: "", whatsapp: "", horario: "", correo_soporte: "", correo_privacidad: "", correo_reclamos: "",
  facebook: "", instagram: "", tiktok: "", youtube: "" };
type Datos = typeof VACIO;
type Clave = keyof Datos;
type Respuesta = { data: Record<Clave, string | null>; cambiado_por: string | null; cambiado_el: string | null };

/** Lo que conviene completar antes de que la página reciba clientes. */
const IMPORTANTES: [Clave, string][] = [["ruc", "RUC"], ["direccion", "dirección"], ["whatsapp", "WhatsApp"], ["correo_soporte", "correo de soporte"],
  ["correo_privacidad", "correo de privacidad"], ["correo_reclamos", "correo que recibe los reclamos"]];

const aTexto = (d: Respuesta["data"]) => Object.fromEntries(Object.keys(VACIO).map((k) => [k, d[k as Clave] ?? ""])) as Datos;

function Grupo({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-card">
      <h2 className="text-[17px] font-bold">{titulo}</h2>
      <p className="mt-0.5 mb-4 text-[13.5px] text-muted">{texto}</p>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

/** «Datos del negocio»: los de GestionCarnica que salen en la página pública. Se ven al guardar, sin compilar. */
export default function DatosDelNegocio() {
  const yo = useUsuarioConsola();
  const puede = Boolean(yo.puede["params.manage"]);
  const [r, setR] = useState<Respuesta | null>(null);
  const [f, setF] = useState<Datos>(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const recibir = (x: Respuesta) => { setR(x); setF(aTexto(x.data)); };
  useEffect(() => { apiConsola<Respuesta>("/negocio").then(recibir).catch((e) => setError(mensajeDe(e))); }, []);

  const cambio = r !== null && JSON.stringify(f) !== JSON.stringify(aTexto(r.data));
  const faltan = r ? IMPORTANTES.filter(([k]) => !r.data[k]).map(([, n]) => n) : [];

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true); setErrores({}); setError("");
    try {
      recibir(await apiConsola<Respuesta>("/negocio", { method: "PUT", body: f }));
      toast.ok("Datos guardados. Ya salen en la página");
    } catch (err) {
      const c = erroresDe(err);
      setErrores(c);
      const aviso = Object.keys(c).length ? "Corrige los campos marcados. No se guardó nada todavía." : mensajeDe(err);
      setError(aviso);
      toast.error(aviso);   // el botón está al final: el aviso de arriba puede quedar fuera de la vista
    } finally {
      setGuardando(false);
    }
  }

  const campo = (k: Clave, label: string, x: InputHTMLAttributes<HTMLInputElement> & { hint?: string; ancho?: boolean } = {}) => {
    const { hint, ancho, ...input } = x;
    return (
      <div className={ancho ? "sm:col-span-2" : undefined}>
        <Field label={label} hint={hint} error={errores[k]} required={k === "razon_social"}>
          <Input maxLength={200} disabled={!puede} {...input} value={f[k]} onChange={(e) => setF((v) => ({ ...v, [k]: e.target.value }))} />
        </Field>
      </div>
    );
  };

  return (
    <div className="grid max-w-[980px] gap-5">
      <PageHeader description="Los datos de GestionCarnica que ven las personas en la página: el pie, Contacto, el botón de WhatsApp, el Libro de Reclamaciones y los documentos legales. Lo que dejes vacío no se muestra."
        actions={<a href="/contacto" target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md", "gap-2")}><ExternalLink size={16} aria-hidden="true" /> Ver la página</a>} />
      {error && <Alert tone="bad">{error}</Alert>}
      {faltan.length > 0 && <Alert tone="warn" title="Faltan datos">Todavía no pusiste: {faltan.join(", ")}.</Alert>}
      {r && !puede && <p className="text-[13.5px] text-muted">Solo un administrador de plataforma los cambia. Tú puedes consultarlos.</p>}
      {r && (
        <form onSubmit={guardar} noValidate className="grid gap-5">
          <Grupo titulo="Empresa" texto="Salen al pie de la página, en el Libro de Reclamaciones y en los documentos legales.">
            {campo("razon_social", "Razón social", { maxLength: 150 })}
            {campo("ruc", "RUC", { inputMode: "numeric", maxLength: 11, hint: "11 dígitos." })}
            {campo("direccion", "Dirección", { ancho: true, hint: "Completa, con distrito y ciudad." })}
          </Grupo>
          <Grupo titulo="Contacto" texto="Por aquí te escriben los clientes.">
            {campo("whatsapp", "WhatsApp de ventas", { type: "tel", maxLength: 25, hint: "El celular que recibe los mensajes de la página." })}
            {campo("telefono", "Teléfono", { type: "tel", maxLength: 20, hint: "Solo si es distinto del WhatsApp." })}
            {campo("horario", "Horario de atención", { maxLength: 100, ancho: true })}
            {campo("correo_soporte", "Correo de soporte", { type: "email", maxLength: 120 })}
            {campo("correo_privacidad", "Correo de privacidad", { type: "email", maxLength: 120, hint: "Para pedidos sobre datos personales." })}
            {campo("correo_reclamos", "Correo que recibe los reclamos", { type: "email", maxLength: 120, ancho: true, hint: "Aquí te avisamos cuando llega una hoja del Libro de Reclamaciones. No sale en la página." })}
          </Grupo>
          <Grupo titulo="Redes sociales" texto="Pega la dirección de cada página. Las que dejes vacías no salen.">
            {campo("facebook", "Facebook", { placeholder: "https://www.facebook.com/…" })}
            {campo("instagram", "Instagram", { placeholder: "https://www.instagram.com/…" })}
            {campo("tiktok", "TikTok", { placeholder: "https://www.tiktok.com/@…" })}
            {campo("youtube", "YouTube", { placeholder: "https://www.youtube.com/@…" })}
          </Grupo>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {puede && <Button type="submit" variant="primary" icon={Save} loading={guardando} disabled={!cambio}>Guardar datos</Button>}
            {r.cambiado_el && <p className="text-[13.5px] text-muted">Último cambio: {r.cambiado_por}, {fechaHora(r.cambiado_el)}</p>}
          </div>
        </form>
      )}
    </div>
  );
}
