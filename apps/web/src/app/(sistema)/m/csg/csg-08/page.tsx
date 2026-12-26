"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Field, Input, IconButton, PageHeader, StatusBadge, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fecha, numero, porcentaje } from "@/lib/formato";
import { Cifras, CifraLink, FiltroSelect, Panel, accion, olvidarOpcionesDe, qs, useDatos, useOpcionesDe } from "@/modulos/canales/comunes";
import { Dialogo } from "@/modulos/cat/Dialogo";
import { ESTADO_VISITA, type Opciones } from "@/modulos/csg/tipos";

type Visita = { id: string; point_id: string; point_name: string; planned_date: string; status: string; visitor_name: string | null; urgent: boolean; notes: string | null;
  checkin_distance_m: string | null; miss_reason: string | null; reschedule_reason: string | null; rescheduled_from: string | null };
type Resp = { from: string; to: string; data: Visita[]; summary: { planned: number; done: number; missed: number; compliance: number | null } };

const masDias = (f: string, d: number) => { const x = new Date(`${f}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
const DIA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** CSG-08 Plan de visitas: la semana del visitador generada por la frecuencia de cada punto, con reprogramaciones, no cumplidas y feriados. */
export default function PlanVisitas() {
  const router = useRouter();
  const op = useOpcionesDe<Opciones>("/v1/csg/opciones");
  const [semana, setSemana] = useState("");
  const [visitador, setVisitador] = useState("");
  const r = useDatos<Resp>(`/v1/csg/visitas${qs({ week: semana, visitor_user_id: visitador })}`);
  const [mover, setMover] = useState<Visita | null>(null);
  const [feriados, setFeriados] = useState(false);
  const desde = r.datos?.from;
  const s = r.datos?.summary;
  const gestiona = Boolean(op?.can["csg.point.manage"] || op?.can["csg.visit.view_all"]);
  const actua = Boolean(op?.can["csg.visit.perform"] || op?.can["csg.visit.view_all"]);
  const feriadosSemana = (op?.holidays ?? []).filter((h) => desde && h.holiday_date >= desde && h.holiday_date <= (r.datos?.to ?? ""));

  async function planificar() {
    try {
      const x = await api<{ created: number }>("/v1/csg/visitas/planificar", { method: "POST", body: { from: desde, days: 7 } });
      toast.ok(x.created ? `Se programaron ${x.created} visitas` : "La semana ya estaba completa");
      r.recargar();
    } catch (e) { toast.error(mensajeDe(e)); }
  }

  return (
    <div className="space-y-5">
      <PageHeader description="La agenda sale de la frecuencia y los días de visita de cada punto. Los feriados no se visitan: la visita se corre al siguiente día hábil."
        actions={<>
          {gestiona && <Button icon={CalendarDays} onClick={() => setFeriados(true)}>Feriados</Button>}
          {gestiona && <Button variant="primary" icon={CalendarPlus} disabled={!desde} onClick={planificar}>Programar la semana</Button>}
        </>} />
      <Cifras>
        <CifraLink destacada titulo="Cumplimiento" valor={s ? porcentaje(s.compliance, 1) : undefined} detalle="Hechas sobre programadas" />
        <CifraLink titulo="Programadas" valor={s ? numero(s.planned) : undefined} detalle="En la semana" />
        <CifraLink titulo="Hechas" valor={s ? numero(s.done) : undefined} detalle="Con conteo cerrado" tono="ok" />
        <CifraLink titulo="No cumplidas" valor={s ? numero(s.missed) : undefined} detalle="Con su motivo" tono={s?.missed ? "bad" : undefined} />
      </Cifras>
      <div className="flex flex-wrap items-center gap-2">
        <IconButton icon={ChevronLeft} label="Semana anterior" onClick={() => desde && setSemana(masDias(desde, -7))} />
        <p className="min-w-[200px] text-center text-[14px] font-semibold">{desde ? `${fecha(desde)} – ${fecha(r.datos!.to)}` : "…"}</p>
        <IconButton icon={ChevronRight} label="Semana siguiente" onClick={() => desde && setSemana(masDias(desde, 7))} />
        <Button size="sm" variant="ghost" onClick={() => setSemana("")}>Esta semana</Button>
        <div className="sm:ml-auto"><FiltroSelect label="Visitador" value={visitador} onChange={setVisitador} options={(op?.visitors ?? []).map((v) => ({ value: v.id, label: v.name }))} ancho="sm:w-[220px]" /></div>
      </div>
      {r.error && <p className="text-sm text-bad">{r.error}</p>}
      <div className="grid gap-3 md:grid-cols-7">
        {desde && DIA.map((d, i) => {
          const dia = masDias(desde, i);
          const fer = feriadosSemana.find((h) => h.holiday_date === dia);
          const del = (r.datos?.data ?? []).filter((v) => v.planned_date === dia);
          return (
            <div key={dia} className={`min-h-[120px] rounded-xl border p-2 ${dia === op?.today ? "border-primary" : "border-line"} ${fer ? "bg-surface-2" : "bg-surface"}`}>
              <p className="mb-2 text-[13.5px] font-semibold text-muted">{d} {fecha(dia).slice(0, 5)}{fer && <span className="block font-normal text-warn">Feriado · {fer.name}</span>}</p>
              <div className="space-y-2">
                {del.map((v) => (
                  <div key={v.id} className="rounded-lg border border-line bg-surface p-2 text-[13.5px] shadow-card">
                    <button type="button" className="w-full cursor-pointer text-left font-semibold hover:text-primary" onClick={() => router.push(`/m/csg/csg-09?id=${v.id}`)}>{v.point_name}</button>
                    <div className="mt-1 flex flex-wrap gap-1"><StatusBadge status={v.status} labels={ESTADO_VISITA} />{v.urgent && <Badge tone="bad">Urgente</Badge>}</div>
                    {v.visitor_name && <p className="mt-1 text-muted">{v.visitor_name}</p>}
                    {v.rescheduled_from && <p className="text-muted">Movida del {fecha(v.rescheduled_from)}</p>}
                    {v.miss_reason && <p className="text-bad">{v.miss_reason}</p>}
                    {v.notes && v.urgent && <p className="text-muted">{v.notes}</p>}
                    {actua && v.status === "PLANNED" && <div className="mt-1.5 flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setMover(v)}>Mover</Button>
                      <Button size="sm" variant="ghost" onClick={() => accion({ title: `¿Marcar la visita a ${v.point_name} como no cumplida?`, confirmLabel: "Marcar", danger: true, reason: { min: 5 } },
                        (m) => api(`/v1/csg/visitas/${v.id}/no-cumplida`, { method: "POST", body: { reason: m } }), "Visita marcada como no cumplida", r.recargar)}>No cumplida</Button>
                    </div>}
                  </div>
                ))}
                {!del.length && !fer && <p className="text-[13.5px] text-muted">Sin visitas</p>}
              </div>
            </div>
          );
        })}
      </div>
      {mover && <Reprogramar v={mover} onClose={() => setMover(null)} onHecho={() => { setMover(null); r.recargar(); }} />}
      {feriados && op && <Feriados op={op} onClose={() => setFeriados(false)} />}
    </div>
  );
}

function Reprogramar({ v, onClose, onHecho }: { v: Visita; onClose: () => void; onHecho: () => void }) {
  const [f, setF] = useState(v.planned_date);
  const [m, setM] = useState("");
  return (
    <Dialogo titulo={`Mover la visita a ${v.point_name}`} boton="Reprogramar" onClose={onClose}
      enviar={async () => { await api(`/v1/csg/visitas/${v.id}/reprogramar`, { method: "POST", body: { planned_date: f, reason: m } }); toast.ok("Visita reprogramada"); onHecho(); }}>
      {(e) => <>
        <Field label="Nueva fecha" required error={e.planned_date}><Input type="date" value={f} onChange={(x) => setF(x.target.value)} /></Field>
        <Field label="Motivo" required error={e.reason}><Input value={m} onChange={(x) => setM(x.target.value)} placeholder="El punto cierra por inventario" /></Field>
      </>}
    </Dialogo>
  );
}

function Feriados({ op, onClose }: { op: Opciones; onClose: () => void }) {
  const [lista, setLista] = useState(op.holidays);
  const [f, setF] = useState("");
  const [nombre, setNombre] = useState("");
  async function agregar() {
    try {
      const h = await api<{ id: string; holiday_date: string; name: string }>("/v1/csg/feriados", { method: "POST", body: { holiday_date: f, name: nombre } });
      setLista([...lista, h].sort((a, b) => a.holiday_date.localeCompare(b.holiday_date))); setF(""); setNombre("");
      olvidarOpcionesDe("/v1/csg/opciones");
    } catch (e) { toast.error(mensajeDe(e)); }
  }
  async function quitar(id: string) {
    try { await api(`/v1/csg/feriados/${id}`, { method: "DELETE" }); setLista(lista.filter((h) => h.id !== id)); olvidarOpcionesDe("/v1/csg/opciones"); } catch (e) { toast.error(mensajeDe(e)); }
  }
  return (
    <Dialogo titulo="Feriados" boton="Listo" onClose={onClose} enviar={async () => onClose()}
      aviso="Se usan para no programar visitas y para contar los días hábiles del plazo de facturación.">
      {() => <>
        <Panel className="sm:col-span-2 max-h-[320px] overflow-y-auto">
          <ul className="divide-y divide-line text-[13.5px]">{lista.map((h) => <li key={h.id} className="flex items-center justify-between py-1.5"><span>{fecha(h.holiday_date)} · {h.name}</span>
            <IconButton icon={Trash2} label={`Quitar ${h.name}`} onClick={() => quitar(h.id)} /></li>)}</ul>
        </Panel>
        <Field label="Fecha"><Input type="date" value={f} onChange={(x) => setF(x.target.value)} /></Field>
        <Field label="Nombre"><div className="flex gap-2"><Input value={nombre} onChange={(x) => setNombre(x.target.value)} /><Button icon={Plus} onClick={agregar} disabled={!f || !nombre}>Agregar</Button></div></Field>
      </>}
    </Dialogo>
  );
}
