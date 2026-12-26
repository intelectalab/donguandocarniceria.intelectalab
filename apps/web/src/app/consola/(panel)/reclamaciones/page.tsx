"use client";

import { useEffect, useMemo, useState } from "react";
import { Send } from "lucide-react";
import { Alert, Button, Cifra, DataTable, DetailList, Field, FiltroSelect, Modal, PageHeader, StatusBadge, Textarea, toast, type Column } from "@/components/ui";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fecha, fechaHora, soles } from "@/lib/formato";
import { useOrdenLocal, usePaginaLocal } from "@/lib/paginas";

type Hoja = {
  id: string; number: string; kind_name: string; full_name: string; doc_type_name: string; doc_number: string; phone: string; email: string; address: string;
  is_minor: boolean; guardian_name: string | null; service_name: string; service_detail: string; amount_pen: number | null; detail: string; request: string;
  due_date: string; created_at: string; answer: string | null; answered_at: string | null; answered_by_name: string | null; status: "PENDING" | "OVERDUE" | "ANSWERED";
};
type Lista = { data: Hoja[]; cifras: { pendientes: number; vencidas: number; respondidas: number } };

const ESTADOS: Record<string, [string, "warn" | "bad" | "ok"]> = { PENDING: ["Por responder", "warn"], OVERDUE: ["Fuera de plazo", "bad"], ANSWERED: ["Respondida", "ok"] };
const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Libro de Reclamaciones: las hojas que llegan de la página pública, con su plazo, y la respuesta que se envía por correo. */
export default function Reclamaciones() {
  const [lista, setLista] = useState<Lista | null>(null);
  const [error, setError] = useState("");
  const [buscar, setBuscar] = useState("");
  const [estado, setEstado] = useState("");
  const [abierta, setAbierta] = useState<Hoja | null>(null);

  const cargar = () => apiConsola<Lista>("/reclamaciones").then((r) => { setLista(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  useEffect(() => { cargar(); }, []);

  const filas = useMemo(() => (lista?.data ?? []).filter((h) => (!estado || h.status === estado)
    && (!buscar || sinTildes(`${h.number} ${h.full_name} ${h.doc_number} ${h.email}`).includes(sinTildes(buscar)))), [lista, estado, buscar]);
  const orden = useOrdenLocal(filas, { number: (h) => h.number, full_name: (h) => h.full_name, due_date: (h) => h.due_date, status: (h) => h.status });
  const pag = usePaginaLocal(orden.filas, `${estado}|${buscar}|${orden.orden.sort}`);

  const columnas: Column<Hoja>[] = [
    { key: "number", header: "Hoja", sortable: true, cardTitle: true, render: (h) => <div><p className="font-semibold">{h.number}</p><p className="text-[13.5px] text-muted">{h.kind_name}, {fechaHora(h.created_at)}</p></div> },
    { key: "full_name", header: "Persona", sortable: true, render: (h) => <div><p>{h.full_name}</p><p className="text-[13.5px] text-muted">{h.email}</p></div> },
    { key: "detail", header: "Qué pasó", hideOnMobile: true, render: (h) => <span className="line-clamp-2 max-w-[42ch]">{h.detail}</span> },
    { key: "due_date", header: "Responder hasta", sortable: true, render: (h) => fecha(h.due_date) },
    { key: "status", header: "Estado", sortable: true, render: (h) => <StatusBadge status={h.status} labels={ESTADOS} /> },
  ];

  return (
    <div className="grid gap-5">
      <PageHeader description="Reclamos y quejas sobre el servicio de GestionCarnica que llegan de la página. Hay 15 días hábiles para responder cada hoja." />
      {lista && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Cifra titulo="Por responder" valor={String(lista.cifras.pendientes)} tono={lista.cifras.pendientes ? "warn" : undefined} destacada />
          <Cifra titulo="Fuera de plazo" valor={String(lista.cifras.vencidas)} tono={lista.cifras.vencidas ? "bad" : undefined} />
          <Cifra titulo="Respondidas" valor={String(lista.cifras.respondidas)} />
        </div>
      )}
      <DataTable search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar hoja, nombre, documento o correo…" }}
        toolbar={<FiltroSelect etiqueta="Estado" ancho={180} value={estado} onChange={setEstado} options={Object.entries(ESTADOS).map(([value, [label]]) => ({ value, label }))} />}
        {...orden.orden} columns={columnas} rows={pag.filas} pagination={pag.props} loading={!lista && !error} error={error} onRetry={cargar} onRowClick={setAbierta}
        empty={estado || buscar ? "Ninguna hoja con esos filtros." : "Todavía no llegó ninguna hoja."} />
      {abierta && <VerHoja hoja={abierta} onCerrar={() => setAbierta(null)} onRespondida={() => { setAbierta(null); cargar(); }} />}
    </div>
  );
}

function VerHoja({ hoja: h, onCerrar, onRespondida }: { hoja: Hoja; onCerrar: () => void; onRespondida: () => void }) {
  const [respuesta, setRespuesta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  async function responder() {
    setEnviando(true); setError("");
    try {
      await apiConsola(`/reclamaciones/${h.id}/responder`, { method: "POST", body: { answer: respuesta.trim() } });
      toast.ok(`Respuesta enviada a ${h.email}`);
      onRespondida();
    } catch (e) {
      setError(erroresDe(e).answer ?? mensajeDe(e));
      setEnviando(false);
    }
  }

  return (
    <Modal open onClose={onCerrar} size="lg" title={`Hoja ${h.number}`} description={`${h.kind_name} del ${fechaHora(h.created_at)}. Responder hasta el ${fecha(h.due_date)}.`}
      footer={h.answered_at ? <Button onClick={onCerrar}>Cerrar</Button> : <>
        <Button onClick={onCerrar}>Cerrar</Button>
        <Button variant="primary" icon={Send} loading={enviando} disabled={respuesta.trim().length < 20} onClick={responder}>Enviar respuesta</Button>
      </>}>
      <div className="grid gap-5">
        <DetailList items={[
          { label: "Persona", value: h.full_name }, { label: h.doc_type_name, value: h.doc_number }, { label: "Correo", value: h.email }, { label: "Teléfono", value: h.phone },
          { label: "Domicilio", value: h.address }, ...(h.is_minor ? [{ label: "Es menor de edad. Apoderado", value: h.guardian_name }] : []),
          { label: "Servicio", value: `${h.service_name}. ${h.service_detail}` }, { label: "Monto reclamado", value: h.amount_pen === null ? "No indicó" : soles(h.amount_pen) },
        ]} />
        <div><h3 className="text-[17px] font-bold">Qué pasó</h3><p className="mt-1 whitespace-pre-line">{h.detail}</p></div>
        <div><h3 className="text-[17px] font-bold">Qué pide</h3><p className="mt-1 whitespace-pre-line">{h.request}</p></div>
        {h.answered_at ? (
          <div className="border-t border-line pt-4"><h3 className="text-[17px] font-bold">Respuesta</h3><p className="mt-1 whitespace-pre-line">{h.answer}</p>
            <p className="mt-2 text-[14px] text-muted">{h.answered_by_name ?? "Equipo"}, {fechaHora(h.answered_at)}</p></div>
        ) : (
          <Field label="Tu respuesta" hint={`Se envía a ${h.email} y no se puede cambiar después.`}>
            <Textarea rows={7} maxLength={5000} value={respuesta} onChange={(e) => setRespuesta(e.target.value)} />
          </Field>
        )}
        {error && <Alert tone="bad">{error}</Alert>}
      </div>
    </Modal>
  );
}
