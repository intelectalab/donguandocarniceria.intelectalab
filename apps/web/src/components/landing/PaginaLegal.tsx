import Link from "next/link";
import { notFound } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { MarcoPublico } from "@/components/landing/MarcoPublico";
import { fechaLarga } from "@/modulos/blog/publico";
import type { DocumentoLegal } from "@/modulos/legal/publico";
import "@/components/blog/articulo.css";

/**
 * Términos del servicio o política de privacidad: la versión publicada, con su número y fecha. Mientras no la
 * revise el abogado, lleva el aviso de borrador. El HTML ya viene limpio de la API.
 */
export function PaginaLegal({ doc }: { doc: DocumentoLegal | null }) {
  if (!doc) notFound();
  const otra = doc.tipo === "terminos" ? { href: "/privacidad", texto: "Política de privacidad" } : { href: "/terminos", texto: "Términos del servicio" };

  return (
    <MarcoPublico actual="legal">
      <main className="mx-auto max-w-[780px] px-4 pt-10 pb-16 sm:px-6">
        <nav aria-label="Ruta" className="text-[13px] text-muted">
          <Link href="/" className="hover:text-primary">Inicio</Link> <span aria-hidden="true">/</span> {doc.titulo}
        </nav>
        <h1 className="mt-5 font-display text-[30px] font-bold leading-tight text-ink sm:text-[38px]">{doc.titulo}</h1>
        <p className="mt-3 text-[14px] text-muted">Versión {doc.version} · publicada el {fechaLarga(doc.publicado)}</p>
        {!doc.revisado && (
          <div role="note" className="mt-6 flex gap-3 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-[14px] text-ink">
            <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
            <p><strong className="font-semibold">Borrador pendiente de revisión legal.</strong> Este texto todavía no fue revisado por un abogado y puede cambiar.</p>
          </div>
        )}
        <div className="articulo mt-8" dangerouslySetInnerHTML={{ __html: doc.body_html }} />
        <p className="mt-12 border-t border-line pt-5 text-[14px] text-muted">
          Lee también la <Link href={otra.href} className="text-primary underline underline-offset-2">{otra.texto}</Link>.
        </p>
      </main>
    </MarcoPublico>
  );
}
