"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, CircleDashed, Copy, KeyRound, Loader2, MessageCircle, Pencil, Power, Webhook, Zap } from "lucide-react";
import { Alert, Button, Checkbox, DataTable, DetailList, Field, Input, Modal, PageHeader, Select, buttonClass, confirmAction, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, fechaHora } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { RUTA_WHATSAPP, puedeConectarWhatsApp } from "@/modulos/crm/whatsapp";
import { AntesConector, PasosConector, type AntesDeEmpezar } from "@/modulos/int/pasos";
import { CargarCredencial, CargarSecreto, copiarDireccion } from "@/modulos/int/dialogos";
import { Entorno, EstadoConector, claveLegible, nombreModulo, useDatos, venceEn, type Conector, type Credencial, type WebhookEntrada } from "@/modulos/int/tipos";

type Ficha = Conector & {
  config: Record<string, unknown>; errores: { at: string; msg: string }[]; credenciales: Credencial[];
  webhooks: WebhookEntrada[];
  actividad: { enviados: number; reintentando: number; cola_muerta: number; webhooks: number; corridas: number }; umbral_errores: number; antes: AntesDeEmpezar; pasos: string[];
  requisitos: { instalado: boolean; campos: Campo[]; credenciales: { name: string; titulo: string; label: string; cargada: boolean }[] };
};
type Campo = { key: string; label: string; type: string; hint: string; obligatorio: boolean };
type Resultado = { ok: boolean | null; mensaje: string; latencia: number | null };

function Tarjeta({ titulo, extra, children }: { titulo: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid content-start gap-3 rounded-xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-2"><h2 className="font-display text-[15px] font-bold text-ink">{titulo}</h2>{extra}</div>
      {children}
    </section>
  );
}
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const valor = (v: unknown) => (typeof v === "boolean" ? (v ? "Sí" : "No") : v === null || v === undefined || v === "" ? "—" : String(v));

/**
 * INT-02 Ficha del conector: configuración no secreta, entorno, módulo dueño, marca y local; «Probar conexión»,
 * activar o desactivar con motivo, sus credenciales, webhooks, actividad e historial de errores.
 */
function FichaConector() {
  const id = useSearchParams().get("id");
  const { can, puede } = useSesion();
  const { datos: c, error, recargar } = useDatos<Ficha>(id ? `/v1/int/conectores/${id}` : null);
  const [probando, setProbando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [editando, setEditando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [secreto, setSecreto] = useState<WebhookEntrada | null>(null);
  const cargaClaves = Boolean(can("int.credential.rotate")) && puede("INT", "E");
  const gestiona = can("int.connector.manage") && puede("INT", "E");

  const volver = <Link href="/m/int/int-01" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"><ArrowLeft size={14} />Conectores</Link>;
  if (!id) return <div className="grid gap-4">{volver}<Alert tone="info">Elige un conector en la lista de Conectores para ver su ficha.</Alert></div>;
  if (error) return <div className="grid gap-4">{volver}<Alert tone="bad">{error}</Alert></div>;
  if (!c) return <div className="grid place-items-center py-20 text-muted"><Loader2 className="animate-spin" /></div>;

  async function probar() {
    setProbando(true);
    try {
      const r = await api<{ resultado: Resultado }>(`/v1/int/conectores/${id}/probar`, { method: "POST" });
      setResultado(r.resultado);
      if (r.resultado.ok === true) toast.ok(r.resultado.mensaje); else if (r.resultado.ok === false) toast.error(r.resultado.mensaje); else toast.info(r.resultado.mensaje);
      recargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setProbando(false);
    }
  }

  async function cambiarEstado() {
    // Uno desactivado o «Por configurar» se activa; el resto se desactiva.
    const activar = c!.status === "DISABLED" || c!.status === "PENDING";
    const r = await confirmAction({ title: activar ? `¿Activar ${c!.name}?` : `¿Desactivar ${c!.name}?`, confirmLabel: activar ? "Activar" : "Desactivar", danger: !activar,
      message: activar ? (c!.status === "PENDING" ? "Empieza a usarse para enviar y recibir." : "Vuelve a usarse para enviar y recibir.") : "Deja de usarse: sus envíos no salen y sus pruebas de conexión no se hacen.",
      reason: { min: 10, label: "Motivo (queda en la bitácora)" } });
    if (!r) return;
    try {
      await api(`/v1/int/conectores/${id}/estado`, { method: "POST", body: { active: activar, reason: r.reason } });
      toast.ok(activar ? "Conector activado" : "Conector desactivado");
      recargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  async function simular(caido: boolean) {
    try {
      await api(`/v1/int/conectores/${id}/simular-caida`, { method: "POST", body: { down: caido } });
      toast.info(caido ? "El proveedor no responderá: las pruebas y envíos fallarán" : "El proveedor vuelve a responder");
      recargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  return (
    <div className="grid gap-5">
      {editando && <EditarConfig c={c} onClose={() => setEditando(false)} onListo={() => { setEditando(false); recargar(); }} />}
      {cargando && <CargarCredencial fijo conector={c.id} onClose={() => setCargando(false)} onListo={() => { setCargando(false); recargar(); }}
        conectores={[{ id: c.id, name: c.name, credenciales: c.requisitos.credenciales.map((k) => ({ name: k.name, titulo: k.titulo, ayuda: k.label,
          vigente: k.cargada ? c.credenciales.find((x) => x.titulo === k.titulo)?.value ?? "••••" : null })) }]} />}
      {secreto && <CargarSecreto e={secreto} onClose={() => setSecreto(null)} onListo={() => { setSecreto(null); recargar(); }} />}
      {volver}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-[22px] font-bold text-ink">{c.name}</h2>
        <EstadoConector c={c} /><Entorno e={c.environment} />
      </div>
      <PageHeader description={`${c.kind_name} · ${c.adapter_name} · módulo dueño: ${nombreModulo(c.owner_module)}. La configuración que se ve aquí no es secreta; los secretos están en Credenciales y nunca se muestran completos.`}
        actions={gestiona ? <div className="flex flex-wrap gap-2">
          {c.provider === "WHATSAPP_CLOUD" && c.environment === "PRODUCTION" && puedeConectarWhatsApp(can, puede)
            && <Link href={`${RUTA_WHATSAPP}?conector=${c.id}`} className={buttonClass("secondary")}><MessageCircle size={16} />Conectar WhatsApp</Link>}
          <Button icon={Power} onClick={cambiarEstado}>{c.status === "DISABLED" || c.status === "PENDING" ? "Activar" : "Desactivar"}</Button>
          <Button variant="primary" icon={Zap} loading={probando} onClick={probar} disabled={c.status === "DISABLED"}>Probar conexión</Button>
        </div> : undefined} />

      {c.status === "ERROR" && <Alert tone="bad">En error tras {plural(c.consecutive_failures, "fallo seguido", "fallos seguidos")}. La siguiente conexión correcta lo devuelve a Activo.</Alert>}
      {!c.module_on && <Alert tone="warn">Su módulo ({nombreModulo(c.owner_module)}) está apagado: sus webhooks se guardan como ignorados y no se crean mensajes salientes. No se puede activar hasta encender el módulo.</Alert>}
      {resultado && <Alert tone={resultado.ok === true ? "ok" : resultado.ok === false ? "bad" : "info"} title="Resultado de la prueba">{resultado.mensaje}</Alert>}

      {c.requisitos.instalado && c.environment === "PRODUCTION" && (
        <QueFalta c={c} probando={probando} onEditar={gestiona ? () => setEditando(true) : undefined} onProbar={gestiona ? probar : undefined} onActivar={gestiona ? cambiarEstado : undefined}
          onClaves={cargaClaves ? () => setCargando(true) : undefined} onSecreto={cargaClaves ? setSecreto : undefined}
          whatsapp={c.provider === "WHATSAPP_CLOUD" && puedeConectarWhatsApp(can, puede) ? `${RUTA_WHATSAPP}?conector=${c.id}` : undefined} />
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Configuración (no secreta)" extra={gestiona && c.requisitos.campos.length > 0
          ? <Button size="sm" icon={Pencil} onClick={() => setEditando(true)}>Editar</Button> : undefined}>
          <DetailList items={[
            { label: "Código", value: <span className="font-mono">{c.code}</span> },
            { label: "Proveedor", value: c.adapter_name },
            { label: "Tipo", value: c.kind_name },
            { label: "Entorno", value: <Entorno e={c.environment} /> },
            { label: "Módulo dueño", value: nombreModulo(c.owner_module) },
            { label: "Marca", value: c.brand_name ?? "Toda la empresa" },
            { label: "Local", value: c.establishment_name ?? "—" },
            ...Object.entries(c.config).map(([k, v]) => ({ label: claveLegible(k), value: valor(v) })),
            { label: "Latencia", value: c.latency_ms ? `${Math.round(c.latency_ms)} ms` : "—" },
            { label: "Última conexión correcta", value: c.last_ok_at ? fechaHora(c.last_ok_at) : "Nunca" },
            { label: "Fallos seguidos", value: `${c.consecutive_failures} de ${c.umbral_errores} para pasar a «En error»` },
            ...(c.status_reason ? [{ label: "Motivo del último cambio de estado", value: c.status_reason }] : []),
          ]} />
        </Tarjeta>

        <div className="grid content-start gap-5">
          {c.antes && (
            <Tarjeta titulo="Antes de empezar">
              <AntesConector antes={c.antes} />
            </Tarjeta>
          )}
          {c.pasos.length > 0 && (
            <Tarjeta titulo="Cómo dejarlo funcionando">
              <PasosConector pasos={c.pasos} />
            </Tarjeta>
          )}

          <Tarjeta titulo="Credenciales" extra={<Link href={`/m/int/int-03?connector=${c.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"><KeyRound size={14} />Gestionar</Link>}>
            {c.credenciales.length ? (
              <ul className="grid gap-1.5 text-[13px]">
                {c.credenciales.map((k) => (
                  <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-1.5 last:border-0">
                    <span className="text-ink">{k.titulo}</span>
                    <span className="text-muted"><span className="font-mono text-ink">{k.value}</span> · versión {k.version}{k.expires_at ? ` · vence ${fecha(k.expires_at)} (${venceEn(k.dias_para_vencer)})` : ""}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-[13px] text-muted">Sin credenciales vigentes.</p>}
          </Tarjeta>

          {c.webhooks.length > 0 && (
            <Tarjeta titulo="Webhooks de entrada" extra={<Link href={`/m/int/int-04?connector=${c.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"><Webhook size={14} />Gestionar</Link>}>
              <ul className="grid gap-1.5 text-[13px]">
                {c.webhooks.map((w) => <li key={w.id}><p className="text-ink">{w.name}</p><p className="font-mono text-[13.5px] break-all text-muted">{w.url}</p></li>)}
              </ul>
            </Tarjeta>
          )}

          <Tarjeta titulo="Actividad">
            <DetailList items={[
              { label: "Mensajes salientes", value: `${c.actividad.enviados} enviados · ${c.actividad.reintentando} reintentando · ${c.actividad.cola_muerta} en cola muerta` },
              { label: "Webhooks recibidos", value: String(c.actividad.webhooks) },
              { label: "Corridas programadas", value: String(c.actividad.corridas) },
            ]} />
          </Tarjeta>

          {gestiona && c.environment === "SANDBOX" && (
            <Tarjeta titulo="Prueba">
              <Checkbox checked={c.simulate_down} onChange={(v) => simular(v)}
                label="Simular caída del proveedor: las pruebas de conexión y los envíos fallan, para ver los reintentos y el paso a «En error»." />
            </Tarjeta>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <h2 className="font-display text-[15px] font-bold text-ink">Historial de errores</h2>
        <DataTable rows={c.errores} rowKey={(e) => `${e.at}-${e.msg}`} empty="Sin errores registrados." columns={[
          { key: "at", header: "Fecha y hora", render: (e) => <span className="whitespace-nowrap">{fechaHora(e.at)}</span> },
          { key: "msg", header: "Error", cardTitle: true, render: (e) => <span className="text-bad">{e.msg}</span> },
        ]} />
      </div>
    </div>
  );
}

type Punto = { id: string; listo: boolean; titulo: string; detalle: string; accion?: ReactNode };

/** Lo que el conector necesita para funcionar, en orden, con lo que ya está y un botón para completar cada cosa que falta. */
function QueFalta({ c, probando, onEditar, onClaves, onSecreto, onProbar, onActivar, whatsapp }: {
  c: Ficha; probando: boolean; onEditar?: () => void; onClaves?: () => void; onSecreto?: (w: WebhookEntrada) => void; onProbar?: () => void; onActivar?: () => void; whatsapp?: string;
}) {
  const conectar = whatsapp ? <Link href={whatsapp} className={buttonClass("secondary", "sm")}><MessageCircle size={14} />Conectar WhatsApp</Link> : null;
  const necesarios = c.requisitos.campos.filter((f) => f.obligatorio);
  const sinDato = necesarios.filter((f) => !c.config[f.key]).map((f) => f.label);
  const claves = c.requisitos.credenciales;
  const sinClave = claves.filter((k) => !k.cargada).map((k) => k.titulo);
  const vencidas = c.credenciales.filter((k) => k.dias_para_vencer !== null && k.dias_para_vencer < 0).map((k) => k.titulo);
  const apagado = c.status === "DISABLED" || c.status === "PENDING";
  const puntos: Punto[] = [
    ...(necesarios.length ? [{ id: "datos", listo: !sinDato.length, titulo: "Datos de configuración", detalle: sinDato.length ? `Falta: ${sinDato.join(", ")}.` : "Completos.",
      accion: onEditar && <Button size="sm" icon={Pencil} onClick={onEditar}>Llenar datos</Button> }] : []),
    ...(claves.length ? [{ id: "claves", listo: !sinClave.length && !vencidas.length, titulo: "Credenciales",
      detalle: [sinClave.length ? `Falta: ${sinClave.join(", ")}.` : "", vencidas.length ? `Venció: ${vencidas.join(", ")}. Cámbiala con «Rotar».` : ""].filter(Boolean).join(" ") || "Cargadas.",
      accion: conectar || (!sinClave.length && <Link href={`/m/int/int-03?connector=${c.id}`} className={buttonClass("secondary", "sm")}><KeyRound size={14} />Ir a rotarla</Link>) || (onClaves && <Button size="sm" icon={KeyRound} onClick={onClaves}>Cargar {sinClave.length === 1 ? "clave" : "claves"}</Button>) }] : []),
    ...c.webhooks.filter((w) => w.status === "ACTIVE").map((w): Punto => {
      const listo = w.con_secreto || !w.pide_secreto;
      const copiar = <Button size="sm" variant="ghost" icon={Copy} onClick={() => copiarDireccion(c.provider === "TWILIO" ? `${w.url}/twilio/voz` : w.url)}>Copiar dirección</Button>;
      return { id: w.id, listo, titulo: `Avisos del proveedor (${w.name})`,
        detalle: !listo ? "Falta el secreto de firma: sin él, todo lo que mande el proveedor se rechaza. Copia la dirección, pégala en su panel y carga aquí el secreto que te muestre."
          : w.last_received_at ? `Llegan bien. Último: ${fechaHora(w.last_received_at)}.` : "Configurado, pero todavía no llega ninguno. Confirma que pegaste la dirección en el panel del proveedor.",
        accion: listo ? (w.last_received_at ? undefined : copiar) : conectar ?? <>{copiar}{onSecreto && <Button size="sm" icon={KeyRound} onClick={() => onSecreto(w)}>Cargar secreto</Button>}</> };
    }),
    { id: "prueba", listo: Boolean(c.last_ok_at) && c.status !== "ERROR", titulo: "Prueba de conexión",
      detalle: c.status === "ERROR" ? "La última conexión falló. Mira el historial de errores de abajo." : c.last_ok_at ? `Correcta el ${fechaHora(c.last_ok_at)}.` : c.status === "DISABLED" ? "Aún no se probó. Primero actívalo." : "Aún no se probó.",
      accion: onProbar && c.status !== "DISABLED" && <Button size="sm" icon={Zap} loading={probando} onClick={onProbar}>Probar</Button> },
    { id: "activo", listo: !apagado, titulo: "Activado", detalle: !apagado ? "En uso." : c.module_on ? "Todavía no se usa para enviar ni recibir." : `Primero enciende el módulo ${nombreModulo(c.owner_module)}.`,
      accion: onActivar && c.module_on && <Button size="sm" icon={Power} onClick={onActivar}>Activar</Button> },
  ];
  const faltan = puntos.filter((p) => !p.listo).length;
  return (
    <Tarjeta titulo={faltan ? "Qué falta para que funcione" : "Todo listo para funcionar"} extra={<span className="text-[13px] text-muted">{puntos.length - faltan} de {puntos.length} listos</span>}>
      <ul className="grid">
        {puntos.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-2.5 first:pt-0 last:border-0 last:pb-0">
            <div className="flex min-w-0 flex-1 basis-64 items-start gap-2.5">
              {p.listo ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-ok" aria-label="Listo" /> : <CircleDashed size={18} className="mt-0.5 shrink-0 text-warn" aria-label="Falta" />}
              <div className="min-w-0"><p className="text-[14px] font-semibold text-ink">{p.titulo}</p><p className="text-[13.5px] text-muted">{p.detalle}</p></div>
            </div>
            {(!p.listo || p.id.length === 36) && p.accion && <div className="flex flex-wrap gap-1.5">{p.accion}</div>}
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}

export default function Page() {
  return <Suspense><FichaConector /></Suspense>;
}

/** Configuración no secreta del proveedor (servidor de correo, remitente, versión de la API…). */
function EditarConfig({ c, onClose, onListo }: { c: Ficha; onClose: () => void; onListo: () => void }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(c.requisitos.campos.map((f) => [f.key, c.config[f.key] == null ? "" : String(c.config[f.key])])));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  async function guardar() {
    setGuardando(true);
    setErrores({});
    try {
      await api(`/v1/int/conectores/${c.id}/configuracion`, { method: "PUT", body: { config: v } });
      toast.ok("Configuración guardada");
      onListo();
    } catch (e) {
      const m = mensajeDe(e);
      const campo = c.requisitos.campos.find((f) => m.includes(f.label));
      if (campo) setErrores({ [campo.key]: m }); else toast.error(m);
    } finally {
      setGuardando(false);
    }
  }
  return (
    <Modal open onClose={onClose} title={`Configuración de ${c.name}`} description="No es secreta: las claves van en Credenciales."
      footer={<div className="flex justify-end gap-2"><Button onClick={onClose}>Cancelar</Button><Button variant="primary" loading={guardando} onClick={guardar}>Guardar</Button></div>}>
      <div className="grid gap-4">
        {c.requisitos.campos.map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint} error={errores[f.key]}>
            {f.type.startsWith("select:")
              ? <Select value={v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} placeholder="Elige"
                  options={f.type.slice(7).split("|").map((o) => ({ value: o, label: o }))} />
              : <Input value={v[f.key]} maxLength={f.type === "host" ? 253 : 120} inputMode={f.type === "int" ? "numeric" : undefined}
                  type={f.type === "email" ? "email" : "text"} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />}
          </Field>
        ))}
      </div>
    </Modal>
  );
}
