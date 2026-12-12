"use client";

import type { ReactNode } from "react";
import { EditorContent, useEditorState, type Editor } from "@tiptap/react";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, Underline, Undo2 } from "lucide-react";
import "@/components/blog/articulo.css";

function Boton({ activo, titulo, onClick, disabled, children }: { activo?: boolean; titulo: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" title={titulo} aria-label={titulo} aria-pressed={activo} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className={`grid size-8 place-items-center rounded-md transition-colors disabled:opacity-40 ${activo ? "bg-primary-soft text-primary" : "text-ink hover:bg-surface-2"}`}>
      {children}
    </button>
  );
}

/** Barra de formato (estilo Word): cada botón muestra si está activo. */
function Barra({ editor, onImagen, ocupado }: { editor: Editor; onImagen?: () => void; ocupado: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  function enlace() {
    const antes = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Dirección del enlace (https://…). Déjalo vacío para quitarlo.", antes ?? "https://");
    if (url === null) return;
    if (url.trim() === "") editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }
  const sep = <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />;
  return (
    <div role="toolbar" aria-label="Formato del texto" className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 rounded-t-xl border-b border-line bg-surface px-2 py-1.5">
      <Boton titulo="Negrita" activo={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} /></Boton>
      <Boton titulo="Cursiva" activo={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} /></Boton>
      <Boton titulo="Subrayado" activo={s.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline size={16} /></Boton>
      {sep}
      <Boton titulo="Subtítulo" activo={s.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={16} /></Boton>
      <Boton titulo="Subtítulo menor" activo={s.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={16} /></Boton>
      {sep}
      <Boton titulo="Lista" activo={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} /></Boton>
      <Boton titulo="Lista numerada" activo={s.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></Boton>
      <Boton titulo="Cita" activo={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={16} /></Boton>
      <Boton titulo="Enlace" activo={s.link} onClick={enlace}><Link2 size={16} /></Boton>
      {onImagen && <Boton titulo="Imagen" onClick={onImagen} disabled={ocupado}><ImagePlus size={16} /></Boton>}
      <Boton titulo="Separador" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={16} /></Boton>
      {sep}
      <Boton titulo="Deshacer" disabled={!s.undo} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={16} /></Boton>
      <Boton titulo="Rehacer" disabled={!s.redo} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={16} /></Boton>
    </div>
  );
}

/** El texto del artículo con su barra de formato. El editor lo crea la página (useEditor) para guardar y cargar. */
/** Sin onImagen no muestra el botón de imagen (p. ej. los documentos legales). */
export function EditorTexto({ editor, onImagen, ocupado }: { editor: Editor; onImagen?: () => void; ocupado: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-surface shadow-card">
      <Barra editor={editor} onImagen={onImagen} ocupado={ocupado} />
      <EditorContent editor={editor} />
    </div>
  );
}
