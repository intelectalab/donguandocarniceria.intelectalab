"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { ArrowLeft, ExternalLink, Lock, Save, Send, Trash2 } from "lucide-react";
import { Alert, Button, Checkbox, Field, Input, Modal, PageHeader, StatusBadge, Textarea, confirmAction, toast, type Tone } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora } from "@/lib/formato";
import { EditorTexto } from "@/modulos/blog/EditorTexto";
import "@/components/blog/articulo.css";

type Doc = {
  id: string; kind: "TERMS" | "PRIVACY"; nombre: string; pagina: "terminos" | "privacidad"; version: number; title: string; body_html: string;
  change_summary: string | null; status: "DRAFT" | "PUBLISHED" | "REPLACED"; legal_reviewed: boolean; reviewed_at: string | null;
  published_at: string | null; replaced_at: string | null; updated_at: string; lock_version: number;
};

const ESTADOS: Record<string, [string, Tone]> = { DRAFT: ["Borrador", "neutral"], PUBLISHED: ["Publicada", "ok"], REPLACED: ["Reemplazada", "neutral"] };

export default function EditarLegal() {
  return <Suspense><Editor /></Suspense>;
}

function Editor() {
  const id = useSearchParams().get("id");
  if (!id) return <Alert tone="info">Abre la versión desde Documentos legales.</Alert>;
  return <EditorDe id={id} />;
}

/** Una versión de los términos o de la privacidad: el borrador se edita, se publica o se borra; lo publicado solo se lee. */
function EditorDe({ id }: { id: string }) {
  const router = useRouter();
  const yo = useUsuarioConsola();
  const [doc, setDoc] = useState<Doc | null>(null);
  const [titulo, setTitulo] = useState("");
  const [resumen, setResumen] = useState("");
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [cambios, setCambios] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [publicar, setPublicar] = useState(false);
  const [revisado, setRevisado] = useState(false);
  const borrador = doc?.status === "DRAFT";
  const puede = Boolean(yo.puede["legal.manage"]) && borrador;

  const editor = useEditor({
    immediatelyRender: false,
    editable: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow" } } }),
      Placeholder.configure({ placeholder: "Escribe aquí el texto. Usa los botones de arriba para los títulos de cada sección y las listas." }),
    ],
    editorProps: { attributes: { class: "articulo px-5 py-4", "aria-label": "Texto del documento" } },
    onUpdate: () => setCambios(true),
  });

  useEffect(() => {
    let vigente = true;
    apiConsola<Doc>(`/legales/versiones/${id}`).then((d) => {
      if (!vigente) return;
      setDoc(d); setTitulo(d.title); setResumen(d.change_summary ?? "");
    }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [id]);

  const cargado = useRef(false);
  useEffect(() => {
    if (editor && doc && !cargado.current) {
      cargado.current = true;
      editor.commands.setContent(doc.body_html || "", { emitUpdate: false });
    }
    if (editor && editor.isEditable !== puede) editor.setEditable(puede, false); // sin marcar «cambios»
  }, [editor, doc, puede]);

  useEffect(() => {
    if (!cambios) return;
    const avisar = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [cambios]);

  const volver = `/consola/legales${doc?.pagina === "privacidad" ? "?tipo=privacidad" : ""}`;
  if (error) return <div className="space-y-4"><Link href="/consola/legales" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent"><ArrowLeft size={15} /> Documentos legales</Link><Alert tone="bad">{error}</Alert></div>;
  if (!doc || !editor) return <p className="text-[13px] text-muted">Cargando la versión…</p>;

  async function guardar(callado = false): Promise<boolean> {
    setErrores({}); setOcupado("guardar");
    try {
      const d = await apiConsola<Doc>(`/legales/versiones/${id}`, { method: "PUT", body: { title: titulo.trim(), change_summary: resumen.trim() || null, body_html: editor!.getHTML(), lock_version: doc!.lock_version } });
      setDoc(d);
      editor!.commands.setContent(d.body_html || "", { emitUpdate: false });
      setCambios(false);
      if (!callado) toast.ok("Borrador guardado");
      return true;
    } catch (e) {
      setErrores(erroresDe(e));
      toast.error(mensajeDe(e));
      return false;
    } finally {
      setOcupado(null);
    }
  }

  async function confirmarPublicar() {
    if (!(await guardar(true))) { setPublicar(false); return; }
    setOcupado("publicar");
    try {
      const d = await apiConsola<Doc>(`/legales/versiones/${id}/publicar`, { method: "POST", body: { revisado } });
      setDoc(d); setPublicar(false);
      toast.ok(`Versión ${d.version} publicada`);
    } catch (e) {
      const x = erroresDe(e);
      setErrores(x);
      toast.error(Object.values(x)[0] ?? mensajeDe(e));
      setPublicar(false);
    } finally {
      setOcupado(null);
    }
  }

  async function borrar() {
    if (!(await confirmAction({ title: `¿Borrar el borrador de la versión ${doc!.version}?`, message: "Se pierden los cambios que preparaste. La versión publicada no cambia.", confirmLabel: "Borrar", danger: true }))) return;
    try {
      await apiConsola(`/legales/versiones/${id}`, { method: "DELETE" });
      setCambios(false);
      toast.ok("Borrador eliminado");
      router.push(volver);
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  const detalle = doc.status === "DRAFT" ? `Borrador de la versión ${doc.version} · editado el ${fechaHora(doc.updated_at)}`
    : `Versión ${doc.version} · publicada el ${fechaHora(doc.published_at)}${doc.replaced_at ? ` · reemplazada el ${fechaHora(doc.replaced_at)}` : ""}`;
  return (
    <div className="space-y-5">
      <Link href={volver} className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline"><ArrowLeft size={15} /> Documentos legales</Link>
      <PageHeader description={`${doc.nombre} · ${detalle}`}
        actions={<div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={doc.status} labels={ESTADOS} />
          {doc.status === "PUBLISHED" && <a href={`/${doc.pagina}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">Ver en la página <ExternalLink size={14} /></a>}
          {puede && <>
            <Button icon={Save} loading={ocupado === "guardar"} disabled={!!ocupado} onClick={() => void guardar()}>Guardar{cambios ? " *" : ""}</Button>
            <Button variant="primary" icon={Send} disabled={!!ocupado} onClick={() => { setRevisado(false); setPublicar(true); }}>Publicar</Button>
            <Button variant="ghost" icon={Trash2} disabled={!!ocupado} onClick={() => void borrar()}>Borrar</Button>
          </>}
        </div>} />
      {!borrador && <Alert tone="info"><span className="inline-flex items-center gap-1.5"><Lock size={14} aria-hidden="true" /> Esta versión ya se publicó: su texto no se cambia. Para corregirlo, crea una versión nueva desde Documentos legales.</span></Alert>}
      {borrador && !yo.puede["legal.manage"] && <Alert tone="info">Solo lectura: preparar y publicar es de la administración de la plataforma.</Alert>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 content-start gap-4">
          <Field label="Título" required error={errores.title}>
            <Input value={titulo} disabled={!puede} onChange={(e) => { setTitulo(e.target.value); setCambios(true); }} maxLength={160} className="text-[17px] font-semibold" />
          </Field>
          {errores.body_html && <Alert tone="bad">{errores.body_html}</Alert>}
          {puede ? <EditorTexto editor={editor} ocupado={false} />
            : <div className="articulo rounded-xl border border-line bg-surface px-5 py-4 shadow-card" dangerouslySetInnerHTML={{ __html: doc.body_html }} />}
        </div>
        <aside className="grid content-start gap-4">
          <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
            <h2 className="text-[14.5px] font-semibold text-ink">Qué cambió</h2>
            <Field label="Resumen de los cambios" required={borrador} hint={`Se guarda en el historial y en la bitácora. ${resumen.length}/300`} error={errores.change_summary}>
              <Textarea value={resumen} disabled={!puede} onChange={(e) => { setResumen(e.target.value); setCambios(true); }} maxLength={300} rows={4}
                placeholder="Se completó la razón social y el RUC; se cambió el plazo de conservación a 90 días." />
            </Field>
          </section>
          <section className="grid gap-2 rounded-xl border border-line bg-surface p-4 text-[13px] text-muted shadow-card">
            <h2 className="text-[14.5px] font-semibold text-ink">Antes de publicar</h2>
            <p>Completa los datos entre corchetes, como [RUC] o [DIRECCIÓN], y revisa que los plazos coincidan con los parámetros de la plataforma.</p>
            <p>Al publicar, esta versión reemplaza a la anterior en la página y en el registro. Las empresas que ya aceptaron la anterior quedan con esa versión registrada.</p>
          </section>
        </aside>
      </div>

      {publicar && (
        <Modal open onClose={() => setPublicar(false)} dismissable={ocupado !== "publicar"} title={`Publicar la versión ${doc.version}`}
          description="Desde ahora la verán en la página y la aceptarán los registros nuevos. Después ya no se puede cambiar su texto."
          footer={<><Button onClick={() => setPublicar(false)} disabled={ocupado === "publicar"}>Cancelar</Button>
            <Button variant="primary" icon={Send} loading={ocupado === "publicar" || ocupado === "guardar"} onClick={() => void confirmarPublicar()}>Publicar</Button></>}>
          <div className="grid gap-3">
            {resumen.trim().length < 5 && <Alert tone="warn">Escribe primero qué cambió en esta versión.</Alert>}
            <Checkbox checked={revisado} onChange={setRevisado} label="El abogado ya revisó este texto (la página no muestra el aviso de borrador)" />
          </div>
        </Modal>
      )}
    </div>
  );
}
