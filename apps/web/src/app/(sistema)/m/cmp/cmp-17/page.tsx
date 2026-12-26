"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Archive, ArrowDown, ArrowUp, CheckCircle2, ClipboardList, Clock, Copy, CornerDownRight, Filter, Flag, ListPlus, Pause, Play, Save, Send, Tag, Trash2, Users, Zap,
} from "lucide-react";
import { Alert, Button, Field, Input, PageHeader, Select, StatusBadge, Textarea, toast } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { numero, soles } from "@/lib/formato";
import { Panel, Sub, accion, useAlAbrir, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { ESTADO_AUTOMATIZACION, TONO_RESULTADO, type CanalPaso, type FichaAutomatizacion, type OpcionesFlujo, type PasoFlujo } from "@/modulos/cmp/tipos";

type Datos = { brand_id: string; name: string; trigger_event: string; reentry_days: number };

const ICONOS = { esperar: Clock, condicion: Filter, enviar: Send, tarea: ClipboardList, etiqueta: Tag, segmento: ListPlus, fin: Flag } as const;

const NUEVO: Record<PasoFlujo["tipo"], () => PasoFlujo> = {
  esperar: () => ({ tipo: "esperar", horas: 12 }),
  condicion: () => ({ tipo: "condicion", regla: "no_respondio", segmento_id: null, si_no: "salir", ir_al_paso: null }),
  enviar: () => ({ tipo: "enviar", canal: "AUTO", texto: "Hola {{cliente}}, ", plantilla_whatsapp_id: null, plantilla_correo_id: null }),
  tarea: () => ({ tipo: "tarea", nota: "", vence_horas: 24, asignar: "responsable", usuario_id: null }),
  etiqueta: () => ({ tipo: "etiqueta", etiqueta: "" }),
  segmento: () => ({ tipo: "segmento", segmento_id: null }),
  fin: () => ({ tipo: "fin" }),
};

/** Al mover o quitar pasos, los saltos de las condiciones siguen apuntando al mismo paso (número nuevo, o ninguno si ya no existe). */
function renumerar(xs: PasoFlujo[], nuevoNumero: (n: number) => number | null): PasoFlujo[] {
  return xs.map((p) => (p.tipo === "condicion" && p.si_no === "saltar" && p.ir_al_paso ? { ...p, ir_al_paso: nuevoNumero(p.ir_al_paso) } : p));
}

/**
 * Plantillas para no empezar de cero: llenan el formulario y quedan en borrador hasta que alguien las revise y active.
 * El mensaje sale por WhatsApp con texto (conversación abierta); para fuera de ella se elige luego una plantilla aprobada.
 */
const TAREA = (nota: string, vence_horas = 24): PasoFlujo => ({ tipo: "tarea", nota, vence_horas, asignar: "responsable", usuario_id: null });
const MENSAJE = (texto: string): PasoFlujo => ({ tipo: "enviar", canal: "WHATSAPP", texto, plantilla_whatsapp_id: null, plantilla_correo_id: null });
const SIN_PEDIDO: PasoFlujo = { tipo: "condicion", regla: "sin_pedido", segmento_id: null, si_no: "salir", ir_al_paso: null };
// Las 10 del paquete de gerencia (01 · Automatizaciones, cambio 4.1), una por disparador.
const PLANTILLAS: { clave: string; nombre: string; detalle: string; disparador: string; reingreso: number; pasos: PasoFlujo[] }[] = [
  { clave: "seguimiento", nombre: "Seguimiento a las 12 y 24 horas", detalle: "Tras cerrar el chat: si no compró, le escribe a las 12 h y a las 24 h deja una tarea a la vendedora.",
    disparador: "conversation.closed", reingreso: 7, pasos: [
      { tipo: "esperar", horas: 12 }, { ...SIN_PEDIDO }, MENSAJE("Hola {{cliente}}, ¿pudiste ver lo que conversamos? Si quieres, te ayudo a dejar tu pedido listo."),
      { tipo: "esperar", horas: 12 }, { ...SIN_PEDIDO }, TAREA("Llamar al cliente para cerrar la venta")] },
  { clave: "encuesta24", nombre: "Encuesta de satisfacción a las 24 horas", detalle: "Un día después de la entrega le pregunta cómo le fue.",
    disparador: "order.delivered_pod", reingreso: 7, pasos: [
      { tipo: "esperar", horas: 24 }, MENSAJE("Hola {{cliente}}, gracias por tu compra. ¿Cómo te fue con tu pedido? Del 1 al 5, ¿qué nota le pones?")] },
  { clave: "confirmado", nombre: "Confirmación y fecha estimada", detalle: "Al confirmar el pedido le avisa que ya está en camino a preparación.",
    disparador: "order.confirmed", reingreso: 0, pasos: [
      MENSAJE("Hola {{cliente}}, tu pedido está confirmado. Te avisamos cuando salga a reparto.")] },
  { clave: "no_entregado", nombre: "Aviso al cliente y reprogramación", detalle: "Si no se pudo entregar, le avisa y deja la tarea de reprogramar.",
    disparador: "order.not_delivered", reingreso: 0, pasos: [
      MENSAJE("Hola {{cliente}}, hoy no pudimos entregar tu pedido. Te escribimos para coordinar otra hora."), TAREA("Reprogramar la entrega con el cliente", 12)] },
  { clave: "cancelado", nombre: "Recuperación a los 3 días", detalle: "Si canceló y no volvió a pedir en 3 días, le escribe y deja una tarea.",
    disparador: "order.cancelled", reingreso: 30, pasos: [
      { tipo: "esperar", horas: 72 }, { ...SIN_PEDIDO },
      MENSAJE("Hola {{cliente}}, vimos que tu pedido se canceló. ¿Te ayudamos a armarlo de nuevo?"), TAREA("Contactar al cliente por el pedido cancelado", 48)] },
  { clave: "bienvenida", nombre: "Bienvenida y alta de consentimiento", detalle: "Le da la bienvenida, le pide permiso para escribirle y lo etiqueta como nuevo.",
    disparador: "customer.created", reingreso: 365, pasos: [
      MENSAJE("Hola {{cliente}}, ¡bienvenido! ¿Te podemos escribir por aquí con ofertas y novedades? Responde SÍ y te tenemos al tanto."),
      { tipo: "etiqueta", etiqueta: "cliente nuevo" }] },
  { clave: "cupon", nombre: "Agradecimiento y siguiente cupón", detalle: "Cuando usa un cupón, le agradece y deja la tarea de ofrecerle el siguiente.",
    disparador: "coupon.redeemed", reingreso: 30, pasos: [
      MENSAJE("Hola {{cliente}}, ¡gracias por usar tu cupón! Pronto te enviamos uno nuevo."), TAREA("Enviarle al cliente su siguiente cupón", 72)] },
  { clave: "consignacion", nombre: "Aviso de liquidación pendiente", detalle: "A los 7 días de dejar mercadería en consignación, deja la tarea de liquidar.",
    disparador: "consignment.delivered", reingreso: 0, pasos: [
      { tipo: "esperar", horas: 168 }, TAREA("Coordinar la liquidación de la consignación", 48)] },
  { clave: "encuesta", nombre: "Derivar a supervisión si la nota es baja", detalle: "Si calificó la entrega con 3 o menos, deja una tarea y lo etiqueta.",
    disparador: "survey.answered", reingreso: 0, pasos: [
      { tipo: "condicion", regla: "encuesta_baja", segmento_id: null, si_no: "salir", ir_al_paso: null },
      TAREA("Llamar al cliente: calificó mal la entrega", 12), { tipo: "etiqueta", etiqueta: "reclamo" }] },
  { clave: "web", nombre: "Confirmación de pedido de tienda", detalle: "Cuando entra un pedido de la tienda web, le confirma que lo recibimos.",
    disparador: "web_order.received", reingreso: 0, pasos: [
      MENSAJE("Hola {{cliente}}, recibimos tu pedido de la tienda en línea. En breve te confirmamos la entrega.")] },
];

const horasTexto = (h: number) => (h % 24 === 0 ? `${h / 24} ${h === 24 ? "día" : "días"}` : `${h} ${h === 1 ? "hora" : "horas"}`);

/**
 * CMP-17 Constructor de flujo: qué lo dispara y los pasos uno debajo del otro (esperar, condición, enviar mensaje y
 * crear tarea), sin programar. Activo ya no se edita: se pausa y se duplica. A la derecha, cuántos pasaron por cada paso.
 */
export default function ConstructorFlujo() {
  const router = useRouter();
  const op = useOpcionesDe<OpcionesFlujo>("/v1/cmp/automatizaciones/opciones");
  const cmp = useOpcionesDe<{ can: Record<string, boolean> }>("/v1/cmp/opciones");
  const [id, setId] = useState<string | null>(null);
  useAlAbrir((p) => setId(p.get("id") ?? ""));
  const ficha = useDatos<FichaAutomatizacion>(id ? `/v1/cmp/automatizaciones/${id}` : null);
  const [f, setF] = useState<Datos | null>(null);
  const [pasos, setPasos] = useState<PasoFlujo[] | null>(null);
  const [cambios, setCambios] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [cargadoDe, setCargadoDe] = useState<string | null>(null);
  const copia = useRef<string | null>(null);

  // Arranque: el flujo guardado o, si es nuevo, el seguimiento que pidió gerencia (12 horas después de cerrar el chat).
  if (op && id === "" && f === null && op.brands[0]) {
    setF({ brand_id: op.brands[0].id, name: "", trigger_event: op.triggers[0]?.value ?? "", reentry_days: 30 });
    setPasos([NUEVO.esperar(), NUEVO.condicion(), NUEVO.enviar(), { ...(NUEVO.tarea() as Extract<PasoFlujo, { tipo: "tarea" }>), nota: "Llamar al cliente para cerrar la venta" }]);
  }
  const a = ficha.datos;
  if (a && cargadoDe !== a.id + (a.updated_at ?? "") + a.status) {
    setCargadoDe(a.id + (a.updated_at ?? "") + a.status);
    setF({ brand_id: a.brand_id, name: a.name, trigger_event: a.trigger_event, reentry_days: a.reentry_days });
    setPasos(a.steps);
    setCambios(false);
  }

  if (id === null || !op || !f || !pasos) return <p className="text-sm text-muted">{ficha.error ?? "Cargando…"}</p>;

  const editable = !a || a.status === "DRAFT";
  const gestiona = Boolean(cmp?.can["cmp.campaign.manage"]);
  const aprueba = Boolean(cmp?.can["cmp.campaign.approve"]);
  const puede = editable && gestiona;
  const disparador = op.triggers.find((t) => t.value === f.trigger_event);

  const poner = (k: keyof Datos, v: string | number) => { setF({ ...f, [k]: v }); setCambios(true); };
  const ponerPasos = (xs: PasoFlujo[]) => { setPasos(xs); setCambios(true); };
  const paso = (i: number, p: PasoFlujo) => ponerPasos(pasos.map((x, j) => (j === i ? p : x)));
  const mover = (i: number, d: -1 | 1) => {
    const xs = [...pasos]; [xs[i], xs[i + d]] = [xs[i + d], xs[i]];
    const a1 = i + 1, b1 = i + d + 1;
    ponerPasos(renumerar(xs, (n) => (n === a1 ? b1 : n === b1 ? a1 : n)));
  };
  const quitar = (i: number) => {
    const quedan = pasos.filter((_, j) => j !== i);
    // Los que saltaban al paso quitado siguen en el que quedó en su lugar.
    ponerPasos(renumerar(quedan, (n) => { const m = n > i + 1 ? n - 1 : n; return m <= quedan.length ? m : null; }));
  };
  // A qué pasos llegan los que no cumplen una condición (para marcarlo en el paso de destino).
  const llegan: Record<number, number[]> = {};
  pasos.forEach((p, i) => { if (p.tipo === "condicion" && p.si_no === "saltar" && p.ir_al_paso) (llegan[p.ir_al_paso] ??= []).push(i + 1); });

  async function guardar() {
    setGuardando(true); setErrores({}); setError("");
    try {
      const body = { ...f, steps: pasos };
      const x = await api<{ id: string }>(id ? `/v1/cmp/automatizaciones/${id}` : "/v1/cmp/automatizaciones", { method: id ? "PUT" : "POST", body });
      toast.ok("Flujo guardado"); setCambios(false);
      if (!id) { router.replace(`/m/cmp/cmp-17?id=${x.id}`); setId(x.id); } else ficha.recargar();
    } catch (e) { const x = erroresDe(e); setErrores(x); if (!Object.keys(x).length) setError(mensajeDe(e)); } finally { setGuardando(false); }
  }

  const resultado = (i: number) => a?.per_step[String(i)];

  return (
    <div className="space-y-5">
      <PageHeader code={a?.code} description="Arma el flujo paso a paso: qué lo dispara, cuánto espera, qué revisa y qué hace. Cuando lo actives, corre solo cada minuto."
        actions={<>
          {a && <StatusBadge status={a.status} labels={ESTADO_AUTOMATIZACION} />}
          {puede && <Button icon={Save} loading={guardando} onClick={guardar} variant={a ? "secondary" : "primary"}>Guardar</Button>}
          {a && aprueba && (a.status === "DRAFT" || a.status === "PAUSED") && <Button variant="primary" icon={a.status === "PAUSED" ? Play : CheckCircle2} disabled={cambios}
            title={cambios ? "Guarda los cambios antes" : undefined}
            onClick={() => accion({ title: `¿${a.status === "PAUSED" ? "Reanudar" : "Activar"} ${a.code}?`,
              message: "Desde ahora manda solo, sin aprobación de cada envío. Solo cuenta lo que pase desde este momento: lo anterior no lo dispara.", confirmLabel: a.status === "PAUSED" ? "Reanudar" : "Activar" },
            () => api(`/v1/cmp/automatizaciones/${a.id}/activar`, { method: "POST" }), a.status === "PAUSED" ? "Flujo reanudado" : "Flujo activo", ficha.recargar)}>
            {a.status === "PAUSED" ? "Reanudar" : "Activar"}</Button>}
          {a && (gestiona || aprueba) && a.status === "ACTIVE" && <Button icon={Pause} onClick={() => accion({ title: `¿Pausar ${a.code}?`,
            message: "No entran clientes nuevos y los que están dentro esperan donde van hasta que lo reanudes.", confirmLabel: "Pausar" },
          () => api(`/v1/cmp/automatizaciones/${a.id}/pausar`, { method: "POST" }), "Flujo pausado", ficha.recargar)}>Pausar</Button>}
          {a && <Button icon={Users} onClick={() => router.push(`/m/cmp/cmp-18?id=${a.id}`)}>Clientes</Button>}
          {gestiona && a && a.status !== "DRAFT" && <Button icon={Copy} onClick={() => accion({ title: `¿Duplicar ${a.code}?`, message: "Se crea una copia en borrador para editarla.", confirmLabel: "Duplicar" },
            async () => { copia.current = (await api<{ id: string }>(`/v1/cmp/automatizaciones/${a.id}/duplicar`, { method: "POST" })).id; }, "Copia creada",
            () => { if (copia.current) { setId(copia.current); router.replace(`/m/cmp/cmp-17?id=${copia.current}`); } })}>Duplicar</Button>}
          {gestiona && a && a.status !== "ARCHIVED" && <Button variant="ghost" icon={Archive} onClick={() => accion({ title: `¿Archivar ${a.code}?`,
            message: "Deja de correr y los clientes que estaban dentro salen del flujo. No se puede deshacer: para volver a usarlo, duplícalo.", confirmLabel: "Archivar", danger: true },
          () => api(`/v1/cmp/automatizaciones/${a.id}/archivar`, { method: "POST" }), "Flujo archivado", ficha.recargar)}>Archivar</Button>}
        </>} />
      {a?.status === "ACTIVE" && <Alert tone="info">El flujo está activo y ya no se edita. Para cambiarlo, páusalo y duplícalo.</Alert>}
      {a?.status === "PAUSED" && <Alert tone="info">El flujo está pausado: no entran clientes nuevos y los de dentro esperan. Lo que pase mientras está pausado no lo dispara.</Alert>}
      {!gestiona && cmp && <Alert tone="info">Tu rol puede ver los flujos, pero no armarlos.</Alert>}
      {error && <Alert tone="bad">{error}</Alert>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          {!a && puede && (
            <Panel titulo="Empezar con una plantilla">
              <p className="mb-3 text-[13.5px] text-muted">Elige una y se llena el formulario. Queda en borrador: revísala, guárdala y actívala cuando esté lista.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PLANTILLAS.filter((x) => op.triggers.some((t) => t.value === x.disparador)).map((x) => (
                  <button key={x.clave} type="button"
                    onClick={() => { setF({ ...f, name: x.nombre, trigger_event: x.disparador, reentry_days: x.reingreso }); setPasos(x.pasos.map((p) => ({ ...p }))); setCambios(true); setErrores({}); }}
                    className={`cursor-pointer rounded-xl border p-3 text-left hover:border-primary ${f.name === x.nombre && f.trigger_event === x.disparador ? "border-primary bg-primary/5" : "border-line bg-surface"}`}>
                    <span className="block text-[13.5px] font-semibold text-ink">{x.nombre}</span>
                    <span className="block text-[13.5px] text-muted">{x.detalle}</span>
                  </button>
                ))}
              </div>
            </Panel>
          )}
          <Panel titulo="Datos del flujo">
            <fieldset disabled={!puede} className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre" required error={errores.name}><Input value={f.name} maxLength={120} onChange={(e) => poner("name", e.target.value)} placeholder="Seguimiento a las 12 horas" /></Field>
              <Field label="Marca" required error={errores.brand_id}>
                <Select value={f.brand_id} disabled={Boolean(a)} onChange={(e) => { setF({ ...f, brand_id: e.target.value });
                  ponerPasos(pasos.map((p) => (p.tipo === "enviar" ? { ...p, plantilla_correo_id: null, plantilla_whatsapp_id: null } : p))); }}
                  options={op.brands.map((b) => ({ value: b.id, label: b.name }))} />
              </Field>
              <Field label="Se dispara cuando" required error={errores.trigger_event} hint={disparador?.hint}>
                <Select value={f.trigger_event} onChange={(e) => poner("trigger_event", e.target.value)} options={op.triggers.map((t) => ({ value: t.value, label: t.label }))} />
              </Field>
              <Field label="Días para volver a entrar" error={errores.reentry_days} hint="El mismo cliente no vuelve a entrar en estos días. 0 = cada vez.">
                <Input type="number" min={0} max={365} value={f.reentry_days} onChange={(e) => poner("reentry_days", Number(e.target.value))} suffix="días" />
              </Field>
            </fieldset>
          </Panel>
          <Panel titulo="Pasos" acciones={<Sub>{pasos.length} de 20</Sub>}>
            <ol className="relative space-y-3">
              <li className="flex items-center gap-3 rounded-xl border border-dashed border-line bg-surface-2 p-3 text-[13px]">
                <Zap size={16} className="text-muted" aria-hidden="true" /><span><strong>Cuando:</strong> {disparador?.label ?? "—"}</span>
              </li>
              {pasos.map((p, i) => (
                <EditorPaso key={i} p={p} i={i} pasos={pasos} op={op} brandId={f.brand_id} disparador={f.trigger_event} puede={puede} resultado={resultado(i)}
                  llegan={llegan[i + 1]} onChange={(x) => paso(i, x)} onMover={(d) => mover(i, d)} onQuitar={() => quitar(i)} />
              ))}
            </ol>
            {pasos.length === 0 && <p className="mt-3 text-[13px] text-muted">Agrega el primer paso con los botones de abajo.</p>}
            {puede && pasos.length < 20 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                {(Object.keys(NUEVO) as PasoFlujo["tipo"][]).map((k) => { const I = ICONOS[k]; return <Button key={k} size="sm" icon={I} onClick={() => ponerPasos([...pasos, NUEVO[k]()])}>{op.step_types[k]}</Button>; })}
              </div>
            )}
          </Panel>
        </div>
        <div className="min-w-0 space-y-5 xl:sticky xl:top-4 xl:self-start">
          <Panel titulo="Así funciona">
            <ol className="list-decimal space-y-1.5 pl-5 text-[13.5px]">
              <li>Cuando {(disparador?.label ?? "pase el evento").toLowerCase()}, el cliente entra al flujo{f.reentry_days > 0 ? ` (una vez cada ${f.reentry_days} días como máximo)` : ""}.</li>
              {pasos.map((p, i) => <li key={i}>{resumen(p, op)}</li>)}
              {pasos.length > 0 && pasos[pasos.length - 1].tipo !== "fin" && <li>Termina el flujo.</li>}
            </ol>
            <div className="mt-4 rounded-lg bg-surface-2 p-3 text-[13.5px] text-muted">
              Antes de cada mensaje se revisa, como en las campañas: que tenga consentimiento de ese canal para la marca, que no haya recibido ya {op.max_per_week} mensajes
              de marketing esta semana y que su correo no esté en la lista de supresión. Entre las 21:00 y las 8:00 no se manda: queda para las 8.
            </div>
          </Panel>
          {a && a.status !== "DRAFT" && <Panel titulo="Resultados">
            <div className="grid grid-cols-3 gap-3 text-center">
              {([["WAITING", "En el flujo"], ["DONE", "Terminaron"], ["STOPPED", "Salieron"]] as const).map(([k, nombre]) => (
                <div key={k} className="rounded-lg bg-surface-2 p-3"><p className="text-[20px] font-semibold tabular-nums">{numero(a.runs[k] ?? 0)}</p><Sub>{nombre}</Sub></div>
              ))}
            </div>
            <p className="mt-3 text-[13px]">Costo de los mensajes: <strong>{soles(Object.values(a.per_step).reduce((s, x) => s + (x._costo ?? 0), 0))}</strong></p>
          </Panel>}
        </div>
      </div>
    </div>
  );
}

function resumen(p: PasoFlujo, op: OpcionesFlujo): string {
  if (p.tipo === "esperar") return `Espera ${horasTexto(p.horas)}.`;
  if (p.tipo === "condicion") {
    const que = `${(op.conditions[p.regla] ?? "").toLowerCase()}${p.regla === "tiene_etiqueta" ? ` «${p.etiqueta || "…"}»` : ""}`;
    return p.si_no === "saltar" ? `Si cumple «${que}», sigue abajo; si no, salta al paso ${p.ir_al_paso ?? "…"}.` : `Si no cumple «${que}», sale del flujo.`;
  }
  if (p.tipo === "tarea") return `Crea una tarea: «${p.nota || "…"}», que vence en ${horasTexto(p.vence_horas)}.`;
  if (p.tipo === "etiqueta") return `Le pone la etiqueta «${p.etiqueta || "…"}».`;
  if (p.tipo === "segmento") return `Lo agrega al segmento ${op.segments.find((s) => s.id === p.segmento_id)?.name ?? "…"}.`;
  if (p.tipo === "fin") return "Termina el flujo aquí.";
  return p.canal === "AUTO" ? "Le escribe por WhatsApp si su conversación está abierta; si no, le manda el correo." : `Le escribe por ${p.canal === "EMAIL" ? "correo" : "WhatsApp"}.`;
}

function EditorPaso({ p, i, pasos, op, brandId, disparador, puede, resultado, llegan, onChange, onMover, onQuitar }: {
  p: PasoFlujo; i: number; pasos: PasoFlujo[]; op: OpcionesFlujo; brandId: string; disparador: string; puede: boolean; resultado?: Record<string, number>;
  llegan?: number[]; onChange: (p: PasoFlujo) => void; onMover: (d: -1 | 1) => void; onQuitar: () => void;
}) {
  const total = pasos.length;
  const I = ICONOS[p.tipo];
  const etiquetas = <datalist id={`etiquetas-${i}`}>{op.tags.map((t) => <option key={t.tag} value={t.tag} />)}</datalist>;
  let cuerpo: ReactNode = null;
  if (p.tipo === "esperar") cuerpo = <div className="flex flex-wrap items-center gap-3">
    <Input aria-label="Horas de espera" type="number" min={1} max={720} value={p.horas} onChange={(e) => onChange({ ...p, horas: Number(e.target.value) })} suffix="horas" className="w-40" />
    <Sub>= {horasTexto(p.horas || 0)}. Máximo 30 días.</Sub>
  </div>;
  if (p.tipo === "condicion") {
    const siNo = p.si_no ?? "salir";
    const destinos = pasos.map((x, j) => ({ value: String(j + 1), label: `Paso ${j + 1} · ${op.step_types[x.tipo]}` })).slice(i + 2);
    cuerpo = <div className="grid gap-3 sm:grid-cols-2">
      <Select aria-label="Condición" value={p.regla} onChange={(e) => onChange({ ...p, regla: e.target.value, segmento_id: null, etiqueta: null })}
        options={Object.entries(op.conditions).filter(([k]) => k !== "encuesta_baja" || disparador === "survey.answered" || p.regla === k).map(([value, label]) => ({ value, label }))} />
      {p.regla === "en_segmento" && <Select aria-label="Segmento" value={p.segmento_id ?? ""} placeholder="Elige el segmento" onChange={(e) => onChange({ ...p, segmento_id: e.target.value || null })}
        options={op.segments.filter((s) => !s.brand_id || s.brand_id === brandId).map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` }))} />}
      {p.regla === "tiene_etiqueta" && <><Input aria-label="Etiqueta" list={`etiquetas-${i}`} maxLength={40} value={p.etiqueta ?? ""} placeholder="Escribe o elige la etiqueta"
        onChange={(e) => onChange({ ...p, etiqueta: e.target.value })} />{etiquetas}</>}
      <Field label="Si no se cumple" className="sm:col-span-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select aria-label="Si no se cumple" value={siNo} onChange={(e) => onChange({ ...p, si_no: e.target.value as "salir" | "saltar", ir_al_paso: null })}
            options={Object.entries(op.if_not).map(([value, label]) => ({ value, label, disabled: value === "saltar" && destinos.length === 0 }))} />
          {siNo === "saltar" && <Select aria-label="Paso donde sigue" value={p.ir_al_paso ? String(p.ir_al_paso) : ""} placeholder="Elige el paso"
            onChange={(e) => onChange({ ...p, ir_al_paso: e.target.value ? Number(e.target.value) : null })} options={destinos} />}
        </div>
      </Field>
      <p className="text-[13.5px] text-muted sm:col-span-2">{siNo === "saltar"
        ? "Así se arman dos caminos: los que cumplen siguen con el paso de abajo y los que no, en el paso elegido. Cierra el primer camino con «Terminar el flujo» para que no sigan al otro."
        : "Si no se cumple, el cliente sale del flujo y no sigue a los pasos de abajo."}</p>
    </div>;
  }
  if (p.tipo === "etiqueta") cuerpo = <div className="space-y-1.5">
    <Input aria-label="Etiqueta" list={`etiquetas-${i}`} maxLength={40} value={p.etiqueta} placeholder="Pidió por la web" onChange={(e) => onChange({ ...p, etiqueta: e.target.value })} />{etiquetas}
    <Sub>Se ve en la ficha del cliente y sirve para condiciones de otros flujos y para armar segmentos. Si ya la tiene, no se repite.</Sub>
  </div>;
  if (p.tipo === "segmento") {
    const fijos = op.segments.filter((s) => s.segment_type === "STATIC" && (!s.brand_id || s.brand_id === brandId));
    cuerpo = <div className="space-y-1.5">
      <Select aria-label="Segmento" value={p.segmento_id ?? ""} placeholder="Elige el segmento" onChange={(e) => onChange({ ...p, segmento_id: e.target.value || null })}
        options={fijos.map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` }))} />
      <Sub>{fijos.length ? "Solo segmentos de lista fija: los dinámicos se arman solos con sus reglas." : "La marca no tiene segmentos de lista fija: créalo en Segmentos con el tipo «Lista fija»."}</Sub>
    </div>;
  }
  if (p.tipo === "fin") cuerpo = <Sub>El cliente termina aquí y no sigue a los pasos de abajo. Sirve para cerrar el camino de los que cumplieron una condición.</Sub>;
  if (p.tipo === "enviar") {
    const correos = op.email_templates.filter((t) => t.brand_id === brandId);
    const was = op.whatsapp_templates.filter((t) => !t.brand_id || t.brand_id === brandId);
    cuerpo = <div className="space-y-3">
      <Select aria-label="Canal" value={p.canal} onChange={(e) => onChange({ ...p, canal: e.target.value as CanalPaso })}
        options={(Object.entries(op.channels) as [CanalPaso, string][]).map(([value, label]) => ({ value, label: value === "AUTO" ? `${label} (recomendado)` : label }))} />
      {p.canal !== "EMAIL" && <Field label="Mensaje por WhatsApp (conversación abierta)" hint={`Sin costo de plantilla. Puedes usar ${Object.keys(op.variables).join(", ")}.`}>
        <Textarea rows={3} maxLength={1000} value={p.texto ?? ""} onChange={(e) => onChange({ ...p, texto: e.target.value })} /></Field>}
      {p.canal === "WHATSAPP" && <Field label="Plantilla aprobada (si la conversación no está abierta)" hint="Opcional. Sin ella, si la conversación está cerrada no se le escribe. Se cobra como plantilla.">
        <Select value={p.plantilla_whatsapp_id ?? ""} placeholder="Sin plantilla" onChange={(e) => onChange({ ...p, plantilla_whatsapp_id: e.target.value || null })}
          options={was.map((t) => ({ value: t.id, label: `${t.name} · ${t.category === "MARKETING" ? "marketing" : "utilidad"}${t.provider_status === "APPROVED" ? "" : " (sin aprobar)"}` }))} /></Field>}
      {p.canal !== "WHATSAPP" && <Field label={p.canal === "AUTO" ? "Correo (si la conversación no está abierta)" : "Plantilla de correo"}
        hint={correos.length ? "Se activa en Plantillas de correo antes de activar el flujo." : "La marca no tiene plantillas de correo: ármala en Plantillas de correo."}>
        <Select value={p.plantilla_correo_id ?? ""} placeholder="Elige la plantilla" onChange={(e) => onChange({ ...p, plantilla_correo_id: e.target.value || null })}
          options={correos.map((t) => ({ value: t.id, label: `${t.code} · ${t.name}${t.status === "ACTIVE" ? "" : " (borrador)"}` }))} /></Field>}
    </div>;
  }
  if (p.tipo === "tarea") cuerpo = <div className="grid gap-3 sm:grid-cols-2">
    <Input aria-label="Qué tiene que hacer" className="sm:col-span-2" maxLength={255} value={p.nota} onChange={(e) => onChange({ ...p, nota: e.target.value })} placeholder="Llamar al cliente para cerrar la venta" />
    <Select aria-label="A quién" value={p.asignar} onChange={(e) => onChange({ ...p, asignar: e.target.value as "responsable" | "usuario", usuario_id: null })}
      options={Object.entries(op.assign).map(([value, label]) => ({ value, label }))} />
    {p.asignar === "usuario"
      ? <Select aria-label="Persona" value={p.usuario_id ?? ""} placeholder="Elige a la persona" searchable onChange={(e) => onChange({ ...p, usuario_id: e.target.value || null })}
        options={op.users.map((u) => ({ value: u.id, label: u.name }))} />
      : <Input aria-label="Vence en" type="number" min={1} max={168} value={p.vence_horas} onChange={(e) => onChange({ ...p, vence_horas: Number(e.target.value) })} suffix="horas" />}
    {p.asignar === "usuario" && <Input aria-label="Vence en" type="number" min={1} max={168} value={p.vence_horas} onChange={(e) => onChange({ ...p, vence_horas: Number(e.target.value) })} suffix="horas para hacerla" />}
  </div>;
  const r = resultado ? Object.entries(resultado).filter(([k]) => k !== "_costo") : [];
  return (
    <li className="rounded-xl border border-line bg-surface p-3">
      {llegan && llegan.length > 0 && <p className="mb-2 flex items-center gap-1.5 text-[13.5px] font-medium text-info">
        <CornerDownRight size={13} aria-hidden="true" />Aquí siguen los que no cumplen {llegan.length > 1 ? "los pasos" : "el paso"} {llegan.join(" y ")}.</p>}
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[13px] font-semibold"><I size={15} className="text-muted" aria-hidden="true" />{i + 1}. {op.step_types[p.tipo]}</p>
        {puede && <div className="flex gap-1">
          <Button size="sm" variant="ghost" icon={ArrowUp} aria-label="Subir" title="Subir" disabled={i === 0} onClick={() => onMover(-1)} />
          <Button size="sm" variant="ghost" icon={ArrowDown} aria-label="Bajar" title="Bajar" disabled={i === total - 1} onClick={() => onMover(1)} />
          <Button size="sm" variant="ghost" icon={Trash2} aria-label="Quitar" title="Quitar" onClick={onQuitar} />
        </div>}
      </div>
      <fieldset disabled={!puede}>{cuerpo}</fieldset>
      {r.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-2">
        {r.map(([k, n]) => <StatusBadge key={k} status={k} labels={{ [k]: [`${op.results[k] ?? k}: ${numero(n)}`, TONO_RESULTADO[k] ?? "neutral"] as const }} />)}
      </div>}
    </li>
  );
}
