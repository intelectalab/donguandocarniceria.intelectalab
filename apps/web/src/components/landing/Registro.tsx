"use client";

import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { evento } from "./Analitica";
import { MarcoPublico, useMarco } from "./MarcoPublico";
import { campo, casilla, claseBoton, errorCaja, etiqueta } from "./piezas";

const RUBROS = [
  ["CARNICERIA", "Carnicería o puesto de mercado"], ["DISTRIBUIDORA", "Distribuidora de carne"], ["AVICOLA", "Avícola"],
  ["CHARCUTERIA", "Charcutería"], ["GOURMET", "Tienda gourmet"], ["PLANTA", "Planta de desposte o camal"], ["OTRO", "Otro"],
];
const REGIMENES = [["MYPE", "Régimen MYPE Tributario"], ["RER", "Régimen Especial (RER)"], ["GENERAL", "Régimen General"], ["NRUS", "Nuevo RUS"]];
const ORIGENES = [["google", "Google"], ["meta", "Facebook e Instagram"], ["tiktok", "TikTok"], ["referido", "Me lo recomendaron"], ["directo", "Entré directo a la página"]];

type Sunat = { encontrado: boolean; legal_name?: string | null; status?: string | null; condition?: string | null; fiscal_address?: string | null; puede_registrarse: boolean; motivo?: string | null };


/** ONB-01 Registro: la empresa crea su cuenta con su RUC, verifica su correo con un código y empieza su prueba gratis. */
export default function PaginaRegistro() {
  return (
    <MarcoPublico actual="registro">
      <Suspense><Registro /></Suspense>
    </MarcoPublico>
  );
}

function Campo({ label, error, children, ayuda, className = "" }: { label: string; error?: string; ayuda?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className={etiqueta}>{label}</label>
      {children}
      {ayuda && !error && <p className="mt-1 text-[15.5px] text-muted">{ayuda}</p>}
      {error && <p role="alert" className="mt-1 text-[15.5px] text-bad">{error}</p>}
    </div>
  );
}

function Clave({ value, onChange, autoComplete = "new-password" }: { value: string; onChange: (v: string) => void; autoComplete?: string }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <input type={ver ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className={`${campo} pr-11`} />
      <button type="button" onClick={() => setVer((x) => !x)} aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute right-1.5 bottom-[5px] grid size-10 cursor-pointer place-items-center rounded-lg text-muted hover:text-ink">
        {ver ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

function Registro() {
  const { planes, pruebaDias } = useMarco();
  const planInicial = useSearchParams().get("plan") ?? "";
  const [paso, setPaso] = useState<"datos" | "codigo" | "listo">("datos");
  const [v, setV] = useState({ ruc: "", legal_name: "", trade_name: "", business_type: "", tax_regime: "MYPE", fiscal_address: "", plan_code: planInicial,
    contact_name: "", email: "", phone: "", password: "", password_confirmation: "", how_found: "", sitio_web: "" });
  const [sunat, setSunat] = useState<{ ruc: string; r: Sunat | null; error: string } | null>(null);
  const [terminos, setTerminos] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [claveAnterior, setClaveAnterior] = useState(false);
  const [listo, setListo] = useState<{ trade_name: string; dias: number } | null>(null);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));

  // RN-ONB-01: con los 11 dígitos se consulta el RUC en SUNAT; trae la razón social y el domicilio, y avisa si no puede registrarse.
  useEffect(() => {
    if (v.ruc.length !== 11) return;
    let vigente = true;
    const t = setTimeout(() => {
      api<Sunat>(`/v1/publico/ruc/${v.ruc}`).then((r) => {
        if (!vigente) return;
        setSunat({ ruc: v.ruc, r, error: "" });
        if (r.encontrado) setV((x) => ({ ...x, legal_name: x.legal_name || r.legal_name || "", fiscal_address: x.fiscal_address || r.fiscal_address || "" }));
      }).catch((e) => vigente && setSunat({ ruc: v.ruc, r: null, error: mensajeDe(e) }));
    }, 250);
    return () => { vigente = false; clearTimeout(t); };
  }, [v.ruc]);
  const consulta = sunat && sunat.ruc === v.ruc ? sunat : null;
  const bloqueado = Boolean(consulta?.r && !consulta.r.puede_registrarse);

  // Sin plan elegido (ni en la dirección): el destacado.
  const planCode = v.plan_code || planes.find((p) => p.is_featured)?.code || planes[0]?.code || "";

  async function registrar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    setError("");
    setEnviando(true);
    try {
      const r = await api<{ clave_anterior?: boolean }>("/v1/publico/registro", { method: "POST", body: { ...v, how_found: v.how_found || null, plan_code: planCode, phone: v.phone.replace(/\D/g, ""), terms: terminos,
        source: typeof window !== "undefined" ? window.location.search.slice(0, 200) : null } });
      setClaveAnterior(Boolean(r?.clave_anterior));
      evento("registro_enviado", { plan: planCode });
      setPaso("codigo");
      window.scrollTo({ top: 0 });
    } catch (err) {
      const c = erroresDe(err);
      setErrores(c);
      setError(Object.keys(c).length ? "Revisa los campos marcados." : mensajeDe(err));
    } finally {
      setEnviando(false);
    }
  }

  async function verificar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    setError("");
    setEnviando(true);
    try {
      setListo(await api<{ trade_name: string; dias: number }>("/v1/publico/registro/verificar", { method: "POST", body: { email: v.email, codigo } }));
      evento("registro_verificado", { plan: planCode });
      setPaso("listo");
    } catch (err) {
      setError(mensajeDe(err));
      setCodigo("");
    } finally {
      setEnviando(false);
    }
  }

  const err = (k: string) => errores[k];
  return (
    <main className="mx-auto grid max-w-[1240px] gap-10 px-5 pt-12 pb-20 sm:px-7 lg:gap-[72px] lg:grid-cols-[1fr_1.35fr] [&>*]:min-w-0">
      <div className="">
        <h1 className="font-display text-[clamp(44px,5vw,64px)] leading-[0.98] font-extrabold text-balance">Crea la cuenta de tu empresa</h1>
        <p className="mt-4 text-[20px] text-muted">Tienes {pruebaDias} días gratis. En unos minutos queda listo para cargar tus productos, tus clientes y tu equipo.</p>
        <ul className="mt-7">
          {["Sin tarjeta ni contrato de permanencia", "Los módulos de tu plan, encendidos desde el primer día", "Un asistente te guía para registrar tus marcas y locales", "Tus datos son solo tuyos: ninguna otra empresa los ve"].map((t) => (
            <li key={t} className="border-t border-line py-3 leading-snug">{t}</li>
          ))}
        </ul>
        <p className="mt-6 text-muted">¿Ya tienes cuenta? <Link href="/login" className="font-semibold text-primary hover:underline">Ingresar</Link></p>
      </div>

      <div className="rounded-lg border border-line bg-surface p-5 sm:p-8">
        {paso === "datos" && (
          <form onSubmit={registrar} noValidate className="relative grid gap-x-5 gap-y-[18px] sm:grid-cols-2">
            <h2 className="font-display text-[29px] leading-tight font-bold sm:col-span-2">Tu empresa</h2>
            <Campo label="RUC" error={err("ruc") ?? (consulta?.error || (bloqueado ? consulta?.r?.motivo ?? undefined : undefined))} ayuda="11 dígitos: lo consultamos en SUNAT">
              <input inputMode="numeric" maxLength={11} value={v.ruc} onChange={(e) => setV((x) => ({ ...x, ruc: e.target.value.replace(/\D/g, "").slice(0, 11) }))} className={campo} />
              {consulta?.r && !bloqueado && (
                <p className={`mt-1 text-[15.5px] ${consulta.r.encontrado ? "text-ok" : "text-muted"}`}>
                  {consulta.r.encontrado ? `SUNAT: ${consulta.r.status} · ${consulta.r.condition}` : "No pudimos traer tus datos de SUNAT: escríbelos tú."}
                </p>
              )}
            </Campo>
            <Campo label="Razón social" error={err("legal_name")}><input value={v.legal_name} onChange={set("legal_name")} maxLength={200} className={campo} /></Campo>
            <Campo label="Nombre comercial" error={err("trade_name")} ayuda="Como te conocen tus clientes"><input value={v.trade_name} onChange={set("trade_name")} maxLength={80} className={campo} /></Campo>
            <Campo label="Rubro" error={err("business_type")}>
              <select value={v.business_type} onChange={set("business_type")} className={campo}>
                <option value="">Elige tu rubro</option>
                {RUBROS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select>
            </Campo>
            <Campo label="Régimen tributario" error={err("tax_regime")}>
              <select value={v.tax_regime} onChange={set("tax_regime")} className={campo}>
                {REGIMENES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select>
            </Campo>
            <Campo label="Domicilio fiscal" error={err("fiscal_address")}><input value={v.fiscal_address} onChange={set("fiscal_address")} maxLength={250} className={campo} /></Campo>

            <Campo label="Plan" error={err("plan_code")} className="sm:col-span-2">
              <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Plan">
                {planes.map((p) => {
                  const elegido = planCode === p.code;
                  return (
                    <button key={p.code} type="button" role="radio" aria-checked={elegido} onClick={() => setV((x) => ({ ...x, plan_code: p.code }))}
                      className={`relative cursor-pointer rounded-lg border p-3 text-left transition-colors ${elegido ? "border-primary bg-primary-soft" : "border-line hover:bg-surface-2"}`}>
                      {elegido && <Check size={15} className="absolute top-3 right-3 text-primary" strokeWidth={3} />}
                      <span className="block text-[19px] font-bold text-ink">{p.name}</span>
                      <span className="block text-[15.5px] text-muted">S/ {p.price_pen} al mes, después de la prueba</span>
                    </button>
                  );
                })}
              </div>
            </Campo>

            <h2 className="mt-2 font-display text-[29px] leading-tight font-bold sm:col-span-2">Tus datos de acceso</h2>
            <Campo label="Tu nombre" error={err("contact_name")}><input value={v.contact_name} onChange={set("contact_name")} maxLength={120} autoComplete="name" className={campo} /></Campo>
            <Campo label="Celular" error={err("phone")}><input inputMode="tel" value={v.phone} onChange={set("phone")} maxLength={15} autoComplete="tel" placeholder="987654321" className={campo} /></Campo>
            <Campo label="Correo" error={err("email")} ayuda="Ahí te llega el código para activar tu cuenta" className="sm:col-span-2">
              <input type="email" value={v.email} onChange={set("email")} maxLength={120} autoComplete="email" className={campo} />
            </Campo>
            <Campo label="Contraseña" error={err("password")} ayuda="10 caracteres o más, con mayúsculas, minúsculas y un número">
              <Clave value={v.password} onChange={(x) => setV((y) => ({ ...y, password: x }))} />
            </Campo>
            <Campo label="Repite la contraseña" error={err("password_confirmation")}>
              <Clave value={v.password_confirmation} onChange={(x) => setV((y) => ({ ...y, password_confirmation: x }))} />
            </Campo>

            <Campo label="¿Cómo nos conociste?" error={err("how_found")} className="sm:col-span-2">
              <select value={v.how_found} onChange={set("how_found")} className={campo}>
                <option value="">Elige una opción (opcional)</option>
                {ORIGENES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select>
            </Campo>

            <label className="flex items-start gap-2.5 text-[17px] text-muted sm:col-span-2">
              <input type="checkbox" checked={terminos} onChange={(e) => setTerminos(e.target.checked)} className={casilla} />
              <span>Acepto los <a href="/terminos" target="_blank" rel="noopener" className="font-medium text-primary underline underline-offset-2">términos del servicio</a> y la <a href="/privacidad" target="_blank" rel="noopener" className="font-medium text-primary underline underline-offset-2">política de privacidad</a> de GestionCarnica.</span>
            </label>
            {err("terms") && <p role="alert" className="-mt-2 text-[15.5px] text-bad sm:col-span-2">{err("terms")}</p>}
            {/* Trampa para robots: las personas no la ven. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="registro-sitio">Sitio web</label>
              <input id="registro-sitio" tabIndex={-1} autoComplete="off" value={v.sitio_web} onChange={set("sitio_web")} />
            </div>
            {error && <p role="alert" className={`${errorCaja} sm:col-span-2`}>{error}</p>}
            <button type="submit" disabled={enviando || bloqueado}
              className={claseBoton("vino", "gap-2 sm:col-span-2")}>
              {enviando ? <><Loader2 size={17} className="animate-spin" />Creando…</> : "Crear mi cuenta"}
            </button>
          </form>
        )}

        {paso === "codigo" && (
          <form onSubmit={verificar} className="grid gap-4">
            <h2 className="font-display text-[32px] leading-tight font-bold">Revisa tu correo</h2>
            <p className="text-[17.5px] text-muted">Te enviamos un código de 6 caracteres a <b className="text-ink">{v.email}</b>. Escríbelo aquí para activar tu cuenta.</p>
            {claveAnterior && (
              <p role="status" className="rounded-lg bg-warn-soft px-3 py-2 text-[16.5px] text-ink">
                Ya tenías un registro pendiente con este correo: tu contraseña sigue siendo la que escribiste la primera vez.
                Si no la recuerdas, después de activar tu cuenta usa «Olvidé mi contraseña» al ingresar.
              </p>
            )}
            <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} autoComplete="one-time-code"
              aria-label="Código" placeholder="ABC123" className={`${campo} max-w-[240px] text-center font-mono !text-[22px] tracking-[.35em]`} />
            {error && <p role="alert" className={errorCaja}>{error}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={enviando || codigo.length !== 6}
                className={claseBoton("vino", "w-fit gap-2")}>
                {enviando ? <><Loader2 size={17} className="animate-spin" />Activando…</> : "Activar mi cuenta"}
              </button>
              <button type="button" onClick={() => { setPaso("datos"); setError(""); }} className="cursor-pointer text-[16.5px] font-medium text-primary hover:underline">Cambiar mis datos o pedir otro código</button>
            </div>
            <p className="text-[15.5px] text-muted">¿No te llegó? Revisa la carpeta de spam. El código vence en 48 horas.</p>
          </form>
        )}

        {paso === "listo" && listo && (
          <div className="grid gap-4">
            <h2 className="font-display text-[32px] leading-tight font-bold">¡{listo.trade_name} ya tiene su cuenta!</h2>
            <p className="text-[17.5px] text-muted">Tu prueba gratis de {listo.dias} días empezó hoy. Ingresa con tu correo y la contraseña que elegiste; el asistente te guía para registrar tus marcas y locales.</p>
            <Link href="/login" className={claseBoton("vino", "w-fit gap-2")}>
              Ingresar a mi sistema
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
