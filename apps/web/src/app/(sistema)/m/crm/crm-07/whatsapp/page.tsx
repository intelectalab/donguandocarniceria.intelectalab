"use client";

import { Suspense, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Copy, Loader2, Zap } from "lucide-react";
import { Alert, Button, Field, Input, PageHeader, Select, Textarea, toast, type Tone } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { fechaHora } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { puedeConectarWhatsApp } from "@/modulos/crm/whatsapp";
import { CampoSecreto, useDatos } from "@/modulos/int/tipos";

type Opcion = { value: string; label: string };
type Conexion = {
  channel_id: string | null; connector_id: string | null; conector_nombre: string | null; prueba: boolean; number: string | null; display_name: string | null;
  brand_id: string | null; connection_mode: string | null; external_id: string | null; waba_id: string | null; recording_notice_text: string | null;
  con_token: boolean; con_secreto: boolean; con_frase: boolean; webhook_url: string | null; verificado: boolean; miembros: number; ultimo_aviso: string | null;
  ultima_respuesta: string | null; ultimo_error: string | null; estado: "SIN_CONECTAR" | "CON_ERROR" | "APAGADO" | "FALTA_META" | "CONECTADO";
};
type Datos = { conexiones: Conexion[]; marcas: Opcion[]; modos: Opcion[] };

const NUEVO = "nuevo";
const claveDe = (c: Conexion) => c.channel_id ?? c.connector_id ?? "";
const AVISO = "Hola, para atenderte mejor guardamos el registro de esta conversación (Ley 29733 de protección de datos personales).";
const ESTADO: Record<Conexion["estado"], [Extract<Tone, "ok" | "warn" | "bad" | "info">, string]> = {
  SIN_CONECTAR: ["info", "Este número todavía no está conectado: completa los datos de Meta y guarda."],
  CON_ERROR: ["bad", "Meta dejó de responder con estos datos. Revisa la clave de acceso y vuelve a guardar."],
  APAGADO: ["warn", "Los datos están guardados, pero la conexión está apagada. Al guardar de nuevo se enciende."],
  FALTA_META: ["warn", "Ya puedes enviar. Falta el último paso para recibir mensajes: pega en Meta la dirección y la frase."],
  CONECTADO: ["ok", "Conectado: se envían y se reciben mensajes."],
};

async function copiar(texto: string, que: string) {
  try {
    await navigator.clipboard.writeText(texto);
    toast.ok(que);
  } catch {
    toast.info(texto);
  }
}

function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="grid min-w-0 content-start gap-4 rounded-xl border border-line bg-surface p-5 shadow-card">
      <h2 className="font-display text-[15px] font-bold text-ink">{titulo}</h2>
      {children}
    </section>
  );
}

function ParaCopiar({ titulo, valor, aviso }: { titulo: string; valor: string; aviso: string }) {
  return (
    <div className="grid gap-1">
      <p className="text-[13.5px] font-semibold text-ink">{titulo}</p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 rounded-lg bg-surface-2 px-2.5 py-2 font-mono text-[13.5px] break-all text-ink">{valor}</code>
        <Button size="sm" icon={Copy} onClick={() => copiar(valor, aviso)}>Copiar</Button>
      </div>
    </div>
  );
}

/**
 * «Conectar WhatsApp»: todos los datos de Meta en un solo formulario. La API guarda cada uno en su sitio (número en CRM-07,
 * claves cifradas en INT-03 e INT-04), prueba con Meta antes de guardar y nunca devuelve las claves.
 */
function ConectarWhatsApp() {
  const parametros = useSearchParams();
  const { can, puede } = useSesion();
  const permitido = puedeConectarWhatsApp(can, puede);
  const { datos, error, recargar } = useDatos<Datos>(permitido ? "/v1/int/whatsapp" : null);
  const [elegido, setElegido] = useState<string | null>(null);
  // Lo recién guardado, mientras se vuelve a cargar la lista: el formulario de un número nuevo no puede quedar en blanco.
  const [guardado, setGuardado] = useState<Conexion | null>(null);
  const [frase, setFrase] = useState<{ clave: string; valor: string } | null>(null);

  const volver = <Link href="/m/crm/crm-07" className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"><ArrowLeft size={14} />Números y cuentas</Link>;
  if (!permitido) return <div className="grid gap-4">{volver}<Alert tone="warn">Tu rol no conecta WhatsApp: lo hace la gerencia o el administrador del sistema.</Alert></div>;
  if (error) return <div className="grid gap-4">{volver}<Alert tone="bad">{error}</Alert></div>;
  if (!datos) return <div className="grid place-items-center py-20 text-muted"><Loader2 className="animate-spin" /></div>;

  const pedido = parametros.get("numero") ?? parametros.get("conector");
  const clave = elegido ?? (pedido && datos.conexiones.find((c) => c.channel_id === pedido || c.connector_id === pedido) ? claveDe(datos.conexiones.find((c) => c.channel_id === pedido || c.connector_id === pedido)!)
    : datos.conexiones[0] ? claveDe(datos.conexiones[0]) : NUEVO);
  const c = datos.conexiones.find((x) => claveDe(x) === clave) ?? (guardado && claveDe(guardado) === clave ? guardado : null);

  return (
    <div className="grid gap-5">
      {volver}
      <h2 className="font-display text-[22px] font-bold text-ink">Conectar WhatsApp</h2>
      <PageHeader description="Todos los datos que da Meta, en un solo lugar. Las claves se guardan cifradas y no vuelven a mostrarse. Antes de guardar se prueba la conexión: si Meta no acepta los datos, no cambia nada." />
      {datos.conexiones.length > 0 && (
        <Field label="¿Qué número vas a conectar?" className="max-w-md">
          <Select value={clave} onChange={(e) => setElegido(e.target.value)} options={[
            ...datos.conexiones.map((x) => ({ value: claveDe(x), label: x.number ? `${x.display_name} · ${x.number}` : `${x.conector_nombre} (sin número todavía)` })),
            { value: NUEVO, label: "Otro número nuevo" },
          ]} />
        </Field>
      )}
      <Formulario key={clave} c={c} datos={datos} frase={frase?.clave === clave ? frase.valor : null}
        onGuardado={(r) => { const k = claveDe(r.conexion); setGuardado(r.conexion); setFrase(r.verify_token ? { clave: k, valor: r.verify_token } : null); setElegido(k); recargar(); }} onProbado={recargar} />
    </div>
  );
}

type Guardado = { mensaje: string; verify_token: string | null; conexion: Conexion };

function Formulario({ c, datos, frase, onGuardado, onProbado }: { c: Conexion | null; datos: Datos; frase: string | null; onGuardado: (r: Guardado) => void; onProbado: () => void }) {
  const inicial = {
    number: c?.number ?? "", display_name: c?.display_name ?? "", brand_id: c?.brand_id ?? (datos.marcas.length === 1 ? datos.marcas[0].value : ""),
    connection_mode: c?.connection_mode ?? "CLOUD_API", external_id: c?.external_id ?? "", waba_id: c?.waba_id ?? "",
    recording_notice_text: c?.recording_notice_text ?? AVISO, access_token: "", app_secret: "", verify_token: "",
  };
  // Números ya conectados cuyas claves sirven para otro de la misma app de Meta (las copia la API: aquí nunca se ven).
  const conClaves = c?.con_token || c?.con_secreto ? [] : datos.conexiones.filter((x) => x.channel_id && x.con_token && x.con_secreto && x.estado !== "CON_ERROR");
  const [origen, setOrigen] = useState(conClaves[0]?.channel_id ?? "");
  const copia = conClaves.some((x) => x.channel_id === origen) ? origen : "";
  const [d, setD] = useState(inicial);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [probando, setProbando] = useState(false);
  const [prueba, setPrueba] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const poner = (k: keyof typeof d) => (v: string) => setD((x) => ({ ...x, [k]: v }));
  const guardada = (si?: boolean) => (si ? "•••••••• (guardada)" : undefined);
  const conservar = "Ya hay una guardada. Déjala en blanco para conservarla.";

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true); setPrueba(null); setError(""); setErrores({});
    try {
      const body: Record<string, string> = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v !== ""));
      if (c?.channel_id) { body.channel_id = c.channel_id; delete body.number; } else if (c?.connector_id) body.connector_id = c.connector_id;
      if (copia) { body.copiar_de = copia; delete body.access_token; delete body.app_secret; }
      const r = await api<Guardado>("/v1/int/whatsapp", { method: "POST", body });
      toast.ok(r.mensaje);
      // Las claves no se quedan en la pantalla.
      setD((x) => ({ ...x, access_token: "", app_secret: "", verify_token: "" }));
      onGuardado(r);
    } catch (err) {
      const porCampo = erroresDe(err);
      setErrores(porCampo);
      setError(Object.keys(porCampo).length ? "Revisa los datos marcados en rojo." : mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  async function probar() {
    setProbando(true); setPrueba(null);
    try {
      const r = await api<{ ok: boolean; mensaje: string }>(`/v1/int/whatsapp/${c!.channel_id}/probar`, { method: "POST" });
      setPrueba(r);
      onProbado();
    } catch (err) {
      toast.error(mensajeDe(err));
    } finally {
      setProbando(false);
    }
  }

  const listo = Boolean(c?.con_token && c.channel_id && c.external_id && c.estado !== "APAGADO");
  return (
    <form onSubmit={guardar} noValidate className="grid gap-5">
      {c && <Alert tone={ESTADO[c.estado][0]}>{ESTADO[c.estado][1]}{c.ultimo_error ? ` Detalle: ${c.ultimo_error}` : ""}</Alert>}
      {c?.channel_id && c.con_token && c.miembros === 0 && <Alert tone="warn">Nadie atiende este número todavía: los chats solo los ven la gerencia y la supervisora. Agrega a las vendedoras en <Link href="/m/crm/crm-08" className="font-semibold underline">Equipos y turnos</Link>.</Alert>}
      {c?.prueba && <Alert tone="info">Hoy este número usa una conexión de prueba que no sale a internet. Al guardar pasa a la conexión real con Meta.</Alert>}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid min-w-0 content-start gap-5">
          <Tarjeta titulo="1. Tu número">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Número de WhatsApp" required error={errores.number} hint={c?.channel_id ? "No cambia: otro número se conecta aparte." : "Por ejemplo +51 987 654 321. También vale sin el +51."}>
                <Input inputMode="tel" maxLength={30} value={d.number} disabled={Boolean(c?.channel_id)} onChange={(e) => poner("number")(e.target.value)} />
              </Field>
              <Field label="Nombre para reconocerlo" required error={errores.display_name} hint="Por ejemplo «Ventas».">
                <Input maxLength={80} value={d.display_name} onChange={(e) => poner("display_name")(e.target.value)} />
              </Field>
              <Field label="Marca" required error={errores.brand_id}>
                <Select value={d.brand_id} onChange={(e) => poner("brand_id")(e.target.value)} placeholder="Elige la marca" options={datos.marcas} />
              </Field>
              <Field label="Dónde se atiende" required error={errores.connection_mode} hint="Usarlo también en el celular solo se puede con un socio autorizado de Meta.">
                <Select value={d.connection_mode} onChange={(e) => poner("connection_mode")(e.target.value)} options={datos.modos} />
              </Field>
            </div>
          </Tarjeta>

          <Tarjeta titulo="2. Los datos que da Meta">
            <Field label="Identificador del número" required error={errores.external_id} hint="En Meta: WhatsApp › Configuración de la API › «Identificador del número de teléfono». No es el teléfono.">
              <Input inputMode="numeric" maxLength={40} autoComplete="off" className="font-mono" value={d.external_id} onChange={(e) => poner("external_id")(e.target.value.trim())} />
            </Field>
            <Field label="Identificador de la cuenta" error={errores.waba_id} hint="En el mismo lugar: «Identificador de la cuenta de WhatsApp Business». Si lo dejas en blanco o no es el correcto, el sistema busca el del número.">
              <Input inputMode="numeric" maxLength={40} autoComplete="off" className="font-mono" value={d.waba_id} onChange={(e) => poner("waba_id")(e.target.value.trim())} />
            </Field>
            {conClaves.length > 0 && (
              <Field label="Claves de Meta" error={errores.copiar_de} hint={copia ? "Sirven si el número nuevo está en la misma app de Meta. Si Meta no las acepta, no se guarda nada." : "Escribe abajo las dos claves de este número."}>
                <Select value={copia} onChange={(e) => setOrigen(e.target.value)} options={[
                  ...conClaves.map((x) => ({ value: x.channel_id!, label: `Usar las mismas de ${x.display_name} · ${x.number}` })),
                  { value: "", label: "Escribir otras claves" },
                ]} />
              </Field>
            )}
            {!copia && <><Field label="Clave de acceso" required={!c?.con_token} error={errores.access_token} hint={c?.con_token ? conservar : "El texto largo que empieza con EAA. Usa una permanente: la temporal vence en 24 horas."}>
              <CampoSecreto value={d.access_token} onChange={poner("access_token")} placeholder={guardada(c?.con_token)} />
            </Field>
            <Field label="Clave secreta de la aplicación" required={!c?.con_secreto} error={errores.app_secret} hint={c?.con_secreto ? conservar : "Corta, de 32 letras y números; no es la clave de acceso. En Meta: tu app › Configuración › Básica."}>
              <CampoSecreto value={d.app_secret} onChange={poner("app_secret")} placeholder={guardada(c?.con_secreto)} />
            </Field></>}
            <Field label="Frase de verificación (opcional)" error={errores.verify_token} hint={c?.con_frase ? `${conservar} Si la olvidaste, escribe una nueva.` : "Una frase sin espacios que tú inventas. Si la dejas en blanco, el sistema crea una y te la muestra."}>
              <CampoSecreto value={d.verify_token} onChange={poner("verify_token")} placeholder={guardada(c?.con_frase)} />
            </Field>
          </Tarjeta>

          <Tarjeta titulo="3. Aviso a tus clientes">
            <Field label="Aviso de registro (Ley 29733)" required error={errores.recording_notice_text} hint="Se envía en el primer mensaje de cada contacto nuevo. Conviene que lo revise tu abogado.">
              <Textarea rows={3} maxLength={1000} value={d.recording_notice_text} onChange={(e) => poner("recording_notice_text")(e.target.value)} />
            </Field>
          </Tarjeta>

          {error && <Alert tone="bad">{error}</Alert>}
          {prueba && <Alert tone={prueba.ok ? "ok" : "bad"} title="Resultado de la prueba">{prueba.mensaje}</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" loading={guardando} disabled={probando}>Probar y guardar</Button>
            {listo && <Button icon={Zap} loading={probando} disabled={guardando} onClick={probar}>Probar conexión</Button>}
          </div>
        </div>

        <div className="grid min-w-0 content-start gap-5">
          <Tarjeta titulo="4. Para recibir mensajes: pega esto en Meta">
            {c?.webhook_url && c.con_secreto ? (
              <>
                <ParaCopiar titulo="URL de devolución de llamada" valor={c.webhook_url} aviso="Dirección copiada" />
                {frase ? <ParaCopiar titulo="Token de verificación (cópialo ahora: no se vuelve a mostrar)" valor={frase} aviso="Frase copiada" />
                  : <p className="text-[13.5px] text-muted"><b className="text-ink">Token de verificación:</b> la frase que guardaste. Si no la recuerdas, escribe una nueva en el formulario y guarda.</p>}
                <ol className="grid list-decimal gap-1.5 pl-5 text-[13px] text-ink">
                  <li>En developers.facebook.com abre tu app › WhatsApp › Configuración › Webhook.</li>
                  <li>Pega la dirección y la frase, y pulsa «Verificar y guardar».</li>
                  <li>Suscribe «messages», «message_template_status_update» y «phone_number_quality_update».</li>
                </ol>
                <p className="text-[13.5px] text-muted">
                  {c.verificado ? `Meta ya verificó la dirección.${c.ultimo_aviso ? ` Último aviso recibido: ${fechaHora(c.ultimo_aviso)}.` : ""}` : "Meta todavía no ha verificado la dirección."}
                </p>
              </>
            ) : <p className="text-[13px] text-muted">Al guardar aparecen aquí la dirección y la frase para copiar.</p>}
          </Tarjeta>
          <Tarjeta titulo="Antes de empezar">
            <ul className="grid list-disc gap-1.5 pl-5 text-[13px] text-ink">
              <li>Tu empresa en business.facebook.com y una «app» en developers.facebook.com con WhatsApp agregado.</li>
              <li>El número ya registrado en esa app.</li>
              <li>Un «usuario del sistema» en Configuración del negocio: desde ahí se genera la clave de acceso permanente, con los permisos de WhatsApp.</li>
            </ul>
            <p className="text-[13.5px] text-muted">Después de conectar, elige quién atiende el número en <Link href="/m/crm/crm-08" className="font-medium text-primary hover:underline">Equipos y turnos</Link>.</p>
          </Tarjeta>
        </div>
      </div>
    </form>
  );
}

export default function Page() {
  return <Suspense><ConectarWhatsApp /></Suspense>;
}
