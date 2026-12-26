"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { fechaHora } from "@/lib/formato";
import { MarcoPublico } from "./MarcoPublico";
import { useNegocio } from "./Negocio";
import { Banda, campo, casilla, claseBoton, errorCaja, errorCampo, etiqueta, T1 } from "./piezas";

const DOCUMENTOS = [["DNI", "DNI"], ["CE", "Carné de extranjería"], ["PASSPORT", "Pasaporte"], ["RUC", "RUC"]];
const SERVICIOS = [["INICIAL", "Plan Inicial"], ["CRECIMIENTO", "Plan Crecimiento"], ["MULTIMARCA", "Plan Multimarca"], ["OTRO", "Otro servicio"]];

const VACIO = { full_name: "", doc_type: "DNI", doc_number: "", phone: "", email: "", address: "", guardian_name: "", service: "", amount_pen: "",
  service_detail: "", kind: "RECLAMO", detail: "", request: "", sitio_web: "" };
type Clave = keyof typeof VACIO;
type Hoja = { number: string; created_at: string; due_date: string; copia: boolean };

/** Libro de Reclamaciones virtual: la hoja con lo que pide el reglamento (D.S. 011-2011-PCM). La API la guarda, la numera y manda la copia. */
export default function PaginaReclamaciones() {
  return <MarcoPublico actual="legal"><Contenido /></MarcoPublico>;
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <fieldset className="grid gap-[18px] border-t-2 border-primary pt-5"><legend className="float-left mb-1 w-full font-display text-[29px] leading-tight font-bold">{titulo}</legend>{children}</fieldset>;
}

function Contenido() {
  const n = useNegocio();
  const [v, setV] = useState(VACIO);
  const [menor, setMenor] = useState(false);
  const [acepto, setAcepto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [hoja, setHoja] = useState<Hoja | null>(null);
  // La constancia es más corta que el formulario: se muestra desde arriba, ya pintada.
  useEffect(() => { if (hoja) window.scrollTo({ top: 0, behavior: "instant" }); }, [hoja]);
  const poner = (k: Clave) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErrores({}); setError(""); setEnviando(true);
    try {
      setHoja(await api<Hoja>("/v1/publico/reclamaciones", { method: "POST", body: { ...v, is_minor: menor, guardian_name: menor ? v.guardian_name : null, amount_pen: v.amount_pen.trim().replace(",", ".") || null, declared: acepto } }));
    } catch (err) {
      const c = erroresDe(err);
      setErrores(c);
      setError(Object.keys(c).length ? "Falta completar o corregir los campos marcados." : mensajeDe(err, "No pudimos registrar tu hoja. Intenta de nuevo en un momento."));
    } finally {
      setEnviando(false);
    }
  }

  // Un campo con su rótulo y su error, unidos para los lectores de pantalla.
  const con = (k: string, rotulo: string, hijo: (a: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode) => (
    <div>
      <label htmlFor={`rec-${k}`} className={etiqueta}>{rotulo}</label>
      {hijo({ id: `rec-${k}`, ...(errores[k] ? { "aria-invalid": true as const, "aria-describedby": `rec-${k}-error` } : {}) })}
      {errores[k] && <p id={`rec-${k}-error`} role="alert" className={errorCampo}>{errores[k]}</p>}
    </div>
  );
  const texto = (k: Clave, rotulo: string, x: React.InputHTMLAttributes<HTMLInputElement> = {}) => con(k, rotulo, (a) => <input {...a} {...x} value={v[k]} onChange={poner(k)} className={campo} />);
  const area = (k: Clave, rotulo: string, maxLength: number) => con(k, rotulo, (a) => <textarea {...a} rows={4} maxLength={maxLength} value={v[k]} onChange={poner(k)} className={campo} />);
  const lista = (k: Clave, rotulo: string, ops: string[][], vacia?: string) => con(k, rotulo, (a) => (
    <select {...a} value={v[k]} onChange={poner(k)} className={campo}>{vacia && <option value="">{vacia}</option>}{ops.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
  ));

  if (hoja) {
    return (
      <main><Banda className="!max-w-[860px] py-14 sm:py-[72px]">
        <h1 className={T1}>Registramos tu hoja</h1>
        <p role="status" className="mt-6 text-[20px]">Es la hoja <strong>N.º {hoja.number}</strong>, del {fechaHora(hoja.created_at)}. Te respondemos por correo a más tardar el <strong>{hoja.due_date.split("-").reverse().join("/")}</strong>.</p>
        <p className="mt-3 text-[20px]">{hoja.copia ? `Enviamos una copia a ${v.email}. Si no la ves, revisa la carpeta de spam.` : "No pudimos enviarte la copia por correo. Anota el número o imprime esta página: tu hoja quedó guardada."}</p>
        <div className="mt-7 border-t border-line pt-5 text-muted"><p><strong className="text-ink">{v.kind === "QUEJA" ? "Queja" : "Reclamo"}:</strong> <span className="whitespace-pre-line">{v.detail}</span></p><p className="mt-2"><strong className="text-ink">Pedido:</strong> <span className="whitespace-pre-line">{v.request}</span></p></div>
        <button type="button" onClick={() => window.print()} className={claseBoton("suave", "mt-7 print:hidden")}>Imprimir la constancia</button>
      </Banda></main>
    );
  }

  return (
    <main>
      <Banda className="!max-w-[980px] py-14 sm:py-[72px]">
        <h1 className={T1}>Libro de Reclamaciones</h1>
        <p className="mt-5 max-w-[34em] text-[20px]">Conforme al Código de Protección y Defensa del Consumidor, puedes registrar aquí tu reclamo o queja sobre nuestro servicio. Te respondemos en un máximo de 15 días hábiles.</p>
        <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-1.5 border-y border-line py-4">
          {[["Proveedor", [n.razon_social, n.ruc && `RUC ${n.ruc}`].filter(Boolean).join(", ")], ["Domicilio", n.direccion], ["Hoja N.º", "se asigna al enviar"]].filter(([, d]) => d).map(([t, d]) => <div key={t}><dt className="inline font-bold">{t}: </dt><dd className="inline">{d}</dd></div>)}
        </dl>

        <form onSubmit={enviar} noValidate className="relative mt-10 grid gap-9">
          <Bloque titulo="1. Tus datos">
            <div className="grid gap-x-6 gap-y-[18px] sm:grid-cols-2">
              {texto("full_name", "Nombres y apellidos", { maxLength: 120, autoComplete: "name" })}
              {lista("doc_type", "Tipo de documento", DOCUMENTOS)}
              {texto("doc_number", "Número de documento", { maxLength: 15 })}
              {texto("phone", "Teléfono", { type: "tel", maxLength: 20, autoComplete: "tel" })}
              {texto("email", "Correo", { type: "email", maxLength: 120, autoComplete: "email" })}
              {texto("address", "Domicilio", { maxLength: 200, autoComplete: "street-address" })}
            </div>
            <label className="flex cursor-pointer items-start gap-2.5 leading-snug"><input type="checkbox" checked={menor} onChange={(e) => setMenor(e.target.checked)} className={casilla} />Soy menor de edad y completo los datos de mi madre, padre o apoderado.</label>
            {menor && texto("guardian_name", "Nombre de tu madre, padre o apoderado", { maxLength: 120 })}
          </Bloque>

          <Bloque titulo="2. El servicio contratado">
            <div className="grid gap-x-6 gap-y-[18px] sm:grid-cols-2">
              {lista("service", "¿Qué contrataste?", SERVICIOS, "Elige una opción")}
              {texto("amount_pen", "Monto reclamado en soles (si corresponde)", { inputMode: "decimal", maxLength: 12 })}
            </div>
            {area("service_detail", "Descripción del servicio", 500)}
          </Bloque>

          <Bloque titulo="3. Tu reclamo o queja">
            <div className="grid gap-3.5 sm:grid-cols-2">
              {[["RECLAMO", "Reclamo", "No estás conforme con el servicio contratado."], ["QUEJA", "Queja", "El malestar es por la atención que recibiste."]].map(([c, t, d]) => (
                <label key={c} className={`flex cursor-pointer items-start gap-3 rounded-lg border bg-surface px-4 py-3.5 leading-snug ${v.kind === c ? "border-primary" : "border-muted"}`}>
                  <input type="radio" name="kind" value={c} checked={v.kind === c} onChange={poner("kind")} className={casilla} /><span><strong>{t}</strong><br /><span className="text-muted">{d}</span></span>
                </label>
              ))}
            </div>
            {area("detail", "Cuéntanos qué pasó", 3000)}
            {area("request", "¿Qué solución pides?", 1500)}
          </Bloque>

          <div className="grid gap-5">
            <div>
              <label className="flex cursor-pointer items-start gap-2.5 leading-snug"><input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} className={casilla} />Declaro que los datos son verdaderos y acepto recibir la respuesta en mi correo.</label>
              {errores.declared && <p role="alert" className={errorCampo}>{errores.declared}</p>}
            </div>
            {/* Trampa para robots: fuera de la vista y del teclado. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label htmlFor="rec-sitio">No llenar</label><input id="rec-sitio" tabIndex={-1} autoComplete="off" value={v.sitio_web} onChange={poner("sitio_web")} /></div>
            {error && <p role="alert" className={errorCaja}>{error}</p>}
            <button type="submit" disabled={enviando} className={claseBoton("vino", "w-full gap-2 sm:w-fit")}>{enviando ? <><Loader2 size={18} className="animate-spin" /> Enviando…</> : "Enviar hoja de reclamación"}</button>
          </div>
        </form>

        <div className="mt-10 text-[17px] text-muted">
          <p>Al enviarla recibirás una copia en tu correo con su número y fecha.</p>
          <p className="mt-2">Presentar un reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para denunciar ante el Indecopi.</p>
        </div>
      </Banda>
    </main>
  );
}
