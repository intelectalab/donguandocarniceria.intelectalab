"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { ArrowLeft, CalendarClock, ExternalLink, EyeOff, ImagePlus, Plus, Save, Send, Trash2, X } from "lucide-react";
import { Alert, Button, Checkbox, Field, Input, Modal, PageHeader, StatusBadge, Textarea, confirmAction, toast, type Tone } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { ApiError, erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola, getTokenConsola } from "@/lib/consola";
import { fechaHora } from "@/lib/formato";
import { EditorTexto } from "@/modulos/blog/EditorTexto";

type Faq = { q: string; a: string };
type Post = {
  id: string; slug: string; title: string; excerpt: string; category: string | null; cover_image: string | null; cover: string | null; cover_alt: string | null;
  body_html: string; author_name: string | null; author_role: string | null; faqs: Faq[]; seo_title: string | null; seo_description: string | null; featured: boolean;
  reading_minutes: number; status: "DRAFT" | "SCHEDULED" | "PUBLISHED"; published_at: string | null; updated_at: string; lock_version: number;
};
type Form = {
  title: string; slug: string; excerpt: string; category: string; cover_image: string | null; cover: string | null; cover_alt: string; author_name: string; author_role: string;
  faqs: Faq[]; seo_title: string; seo_description: string; featured: boolean;
};

const ESTADOS: Record<string, [string, Tone]> = { DRAFT: ["Borrador", "neutral"], SCHEDULED: ["Programado", "info"], PUBLISHED: ["Publicado", "ok"] };

async function subirImagen(archivo: File): Promise<{ name: string; url: string }> {
  const body = new FormData();
  body.set("image", archivo);
  const token = getTokenConsola();
  const res = await fetch("/api/v1/consola/blog/imagenes", { method: "POST", body, headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message ?? "No se pudo subir la imagen.", res.status, data.code, data.errors);
  return data;
}

export default function EditarArticulo() {
  return <Suspense><Editor /></Suspense>;
}

function Editor() {
  const id = useSearchParams().get("id");
  if (!id) return <Alert tone="info">Abre el artículo desde la lista del blog.</Alert>;
  return <EditorDe id={id} />;
}

/** Editor de un artículo: datos, portada, texto con formato, preguntas frecuentes, SEO; guardar, publicar o programar, despublicar y borrar. */
function EditorDe({ id }: { id: string }) {
  const router = useRouter();
  const yo = useUsuarioConsola();
  const puede = Boolean(yo.puede["blog.manage"]);
  const [post, setPost] = useState<Post | null>(null);
  const [f, setF] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [cambios, setCambios] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [programar, setProgramar] = useState<string | null>(null);
  const portada = useRef<HTMLInputElement>(null);
  const imagenTexto = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    editable: puede,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow" } } }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder: "Escribe aquí el artículo. Usa los botones de arriba para dar formato." }),
    ],
    editorProps: { attributes: { class: "articulo px-5 py-4", "aria-label": "Texto del artículo" } },
    onUpdate: () => setCambios(true),
  });

  useEffect(() => {
    let vigente = true;
    apiConsola<Post>(`/blog/${id}`).then((p) => {
      if (!vigente) return;
      setPost(p);
      setF({ title: p.title, slug: p.slug, excerpt: p.excerpt, category: p.category ?? "", cover_image: p.cover_image, cover: p.cover, cover_alt: p.cover_alt ?? "",
        author_name: p.author_name ?? "", author_role: p.author_role ?? "", faqs: p.faqs, seo_title: p.seo_title ?? "", seo_description: p.seo_description ?? "", featured: p.featured });
    }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [id]);

  // El texto entra al editor cuando los dos están listos (el editor se crea en el navegador).
  const cargado = useRef(false);
  useEffect(() => {
    if (editor && post && !cargado.current) {
      cargado.current = true;
      editor.commands.setContent(post.body_html || "", { emitUpdate: false });
    }
  }, [editor, post]);

  // Cambios sin guardar: el navegador avisa antes de salir.
  useEffect(() => {
    if (!cambios) return;
    const avisar = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [cambios]);

  if (error) return <div className="space-y-4"><Link href="/consola/blog" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent"><ArrowLeft size={15} /> Blog</Link><Alert tone="bad">{error}</Alert></div>;
  if (!post || !f || !editor) return <p className="text-[13px] text-muted">Cargando el artículo…</p>;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => (x ? { ...x, [k]: v } : x)); setCambios(true); };

  async function guardar(callado = false): Promise<Post | null> {
    setErrores({}); setOcupado("guardar");
    try {
      const p = await apiConsola<Post>(`/blog/${id}`, { method: "PUT", body: { ...f, slug: f!.slug.trim() || null, body_html: editor!.getHTML(), lock_version: post!.lock_version,
        faqs: f!.faqs.filter((x) => x.q.trim() && x.a.trim()) } });
      setPost(p);
      setF((x) => (x ? { ...x, slug: p.slug, faqs: p.faqs } : x));
      editor!.commands.setContent(p.body_html || "", { emitUpdate: false }); // lo guardado es lo limpio: el editor muestra eso
      setCambios(false);
      if (!callado) toast.ok("Artículo guardado");
      return p;
    } catch (e) {
      setErrores(erroresDe(e));
      toast.error(mensajeDe(e));
      return null;
    } finally {
      setOcupado(null);
    }
  }

  async function publicar(fechaLocal: string | null) {
    if (!(await guardar(true))) return;
    setOcupado("publicar");
    try {
      const p = await apiConsola<Post>(`/blog/${id}/publicar`, { method: "POST", body: fechaLocal ? { published_at: new Date(fechaLocal).toISOString() } : {} });
      setPost(p); setProgramar(null);
      toast.ok(p.status === "SCHEDULED" ? `Programado para el ${fechaHora(p.published_at)}` : "Artículo publicado");
    } catch (e) {
      const x = erroresDe(e);
      toast.error(Object.values(x)[0] ?? mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  async function despublicar() {
    setOcupado("despublicar");
    try {
      setPost(await apiConsola<Post>(`/blog/${id}/despublicar`, { method: "POST" }));
      toast.ok("Despublicado: ya no se ve en la página");
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  async function borrar() {
    if (!(await confirmAction({ title: `¿Borrar «${post!.title}»?`, message: "El borrador se elimina para siempre.", confirmLabel: "Borrar", danger: true }))) return;
    try {
      await apiConsola(`/blog/${id}`, { method: "DELETE" });
      setCambios(false);
      toast.ok("Borrador eliminado");
      router.push("/consola/blog");
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  async function elegir(archivo: File | undefined, para: "portada" | "texto") {
    if (!archivo) return;
    setOcupado("imagen");
    try {
      const r = await subirImagen(archivo);
      if (para === "portada") { set("cover_image", r.name); set("cover", r.url); }
      else editor!.chain().focus().setImage({ src: r.url, alt: "" }).run();
    } catch (e) {
      toast.error(Object.values(erroresDe(e))[0] ?? mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  const publicado = post.status === "PUBLISHED";
  return (
    <div className="space-y-5">
      <Link href="/consola/blog" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline"><ArrowLeft size={15} /> Blog</Link>
      <PageHeader description={`${post.reading_minutes} min de lectura · editado el ${fechaHora(post.updated_at)}${post.published_at && post.status !== "DRAFT" ? ` · ${post.status === "SCHEDULED" ? "sale" : "publicado"} el ${fechaHora(post.published_at)}` : ""}`}
        actions={<div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={post.status} labels={ESTADOS} />
          {publicado && <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">Ver en la página <ExternalLink size={14} /></a>}
          {puede && <>
            <Button icon={Save} loading={ocupado === "guardar"} disabled={!!ocupado} onClick={() => void guardar()}>Guardar{cambios ? " *" : ""}</Button>
            {post.status === "DRAFT" ? <>
              <Button icon={CalendarClock} disabled={!!ocupado} onClick={() => setProgramar("")}>Programar</Button>
              <Button variant="primary" icon={Send} loading={ocupado === "publicar"} disabled={!!ocupado} onClick={() => void publicar(null)}>Publicar</Button>
              <Button variant="ghost" icon={Trash2} disabled={!!ocupado} onClick={() => void borrar()}>Borrar</Button>
            </> : <Button icon={EyeOff} loading={ocupado === "despublicar"} disabled={!!ocupado} onClick={() => void despublicar()}>Despublicar</Button>}
          </>}
        </div>} />
      {!puede && <Alert tone="info">Solo lectura: escribir y publicar es de la administración de la plataforma.</Alert>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 content-start gap-4">
          <Field label="Título" required error={errores.title}>
            <Input value={f.title} disabled={!puede} onChange={(e) => set("title", e.target.value)} maxLength={160} className="text-[17px] font-semibold" />
          </Field>
          <Field label="Resumen" required hint={`Se ve en la lista del blog y en buscadores. ${f.excerpt.length}/300`} error={errores.excerpt}>
            <Textarea value={f.excerpt} disabled={!puede} onChange={(e) => set("excerpt", e.target.value)} maxLength={300} rows={2} />
          </Field>
          {errores.body_html && <Alert tone="bad">{errores.body_html}</Alert>}
          <EditorTexto editor={editor} ocupado={ocupado === "imagen" || !puede} onImagen={() => imagenTexto.current?.click()} />
          <input ref={imagenTexto} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { void elegir(e.target.files?.[0], "texto"); e.target.value = ""; }} />

          <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-semibold text-ink">Preguntas frecuentes</h2>
              {puede && f.faqs.length < 12 && <Button size="sm" icon={Plus} onClick={() => set("faqs", [...f.faqs, { q: "", a: "" }])}>Agregar</Button>}
            </div>
            <p className="text-[12.5px] text-muted">Salen al final del artículo y como datos para buscadores (preguntas frecuentes).</p>
            {f.faqs.length === 0 && <p className="text-[13px] text-muted">Sin preguntas.</p>}
            {f.faqs.map((x, i) => (
              <div key={i} className="grid gap-2 rounded-lg border border-line p-3">
                <div className="flex items-start gap-2">
                  <Input value={x.q} disabled={!puede} placeholder="Pregunta" maxLength={200} aria-label={`Pregunta ${i + 1}`}
                    onChange={(e) => set("faqs", f.faqs.map((y, j) => (j === i ? { ...y, q: e.target.value } : y)))} />
                  {puede && <Button size="sm" variant="ghost" icon={X} aria-label={`Quitar la pregunta ${i + 1}`} onClick={() => set("faqs", f.faqs.filter((_, j) => j !== i))} />}
                </div>
                <Textarea value={x.a} disabled={!puede} placeholder="Respuesta" maxLength={1000} rows={2} aria-label={`Respuesta ${i + 1}`}
                  onChange={(e) => set("faqs", f.faqs.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)))} />
              </div>
            ))}
          </section>
        </div>

        <aside className="grid content-start gap-4">
          <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
            <h2 className="text-[14.5px] font-semibold text-ink">Portada</h2>
            {f.cover ? <img src={f.cover} alt={f.cover_alt} className="aspect-[16/9] w-full rounded-lg object-cover" />
              : <div className="grid aspect-[16/9] place-items-center rounded-lg border border-dashed border-line text-[12.5px] text-muted">Sin portada</div>}
            {puede && <div className="flex gap-2">
              <Button size="sm" icon={ImagePlus} loading={ocupado === "imagen"} onClick={() => portada.current?.click()}>{f.cover ? "Cambiar" : "Subir imagen"}</Button>
              {f.cover && <Button size="sm" variant="ghost" onClick={() => { set("cover_image", null); set("cover", null); }}>Quitar</Button>}
            </div>}
            <input ref={portada} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { void elegir(e.target.files?.[0], "portada"); e.target.value = ""; }} />
            <Field label="Texto alternativo" hint="Describe la imagen (accesibilidad y buscadores).">
              <Input value={f.cover_alt} disabled={!puede} onChange={(e) => set("cover_alt", e.target.value)} maxLength={200} />
            </Field>
          </section>
          <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
            <h2 className="text-[14.5px] font-semibold text-ink">Datos</h2>
            <Field label="Categoría" hint="Agrupa los artículos en el blog." error={errores.category}>
              <Input value={f.category} disabled={!puede} onChange={(e) => set("category", e.target.value)} maxLength={40} placeholder="Mermas, Reparto, Facturación…" />
            </Field>
            <Field label="Autor" error={errores.author_name}><Input value={f.author_name} disabled={!puede} onChange={(e) => set("author_name", e.target.value)} maxLength={120} /></Field>
            <Field label="Cargo del autor"><Input value={f.author_role} disabled={!puede} onChange={(e) => set("author_role", e.target.value)} maxLength={120} placeholder="Especialista en carnicerías" /></Field>
            <Field label="Enlace" hint={`gestioncarnica.com/blog/${f.slug || "…"}`} error={errores.slug}>
              <Input value={f.slug} disabled={!puede} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} maxLength={120} className="font-mono text-[12.5px]" />
            </Field>
            <Checkbox checked={f.featured} disabled={!puede} onChange={(v) => set("featured", v)} label="Destacado (arriba del blog)" />
          </section>
          <section className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
            <h2 className="text-[14.5px] font-semibold text-ink">Buscadores</h2>
            <Field label="Título para buscadores" hint={`Si lo dejas vacío, se usa el título. ${f.seo_title.length}/70`} error={errores.seo_title}>
              <Input value={f.seo_title} disabled={!puede} onChange={(e) => set("seo_title", e.target.value)} maxLength={70} />
            </Field>
            <Field label="Descripción para buscadores" hint={`Si la dejas vacía, se usa el resumen. ${f.seo_description.length}/170`} error={errores.seo_description}>
              <Textarea value={f.seo_description} disabled={!puede} onChange={(e) => set("seo_description", e.target.value)} maxLength={170} rows={3} />
            </Field>
          </section>
        </aside>
      </div>

      {programar !== null && (
        <Modal open onClose={() => setProgramar(null)} title="Programar publicación" description="El artículo aparece en la página desde esa fecha y hora."
          footer={<><Button onClick={() => setProgramar(null)}>Cancelar</Button><Button variant="primary" icon={CalendarClock} disabled={!programar} loading={ocupado === "publicar"} onClick={() => void publicar(programar)}>Programar</Button></>}>
          <Field label="Fecha y hora" required><Input type="datetime-local" value={programar} onChange={(e) => setProgramar(e.target.value)} /></Field>
        </Modal>
      )}
    </div>
  );
}
