import Link from "next/link";
import { notFound } from "next/navigation";
import { MarcoPublico } from "@/components/landing/MarcoPublico";
import { fechaLarga } from "@/modulos/blog/publico";
import { datosDelNegocio, type Negocio } from "@/modulos/legal/negocio";
import type { DocumentoLegal } from "@/modulos/legal/publico";
import "@/components/blog/articulo.css";
import { Banda } from "./piezas";

const DOCUMENTOS = [
  ["/terminos", "Términos del servicio"], ["/privacidad", "Política de privacidad"], ["/cookies", "Política de cookies"],
  ["/cancelacion", "Cancelación y reembolsos"], ["/derechos-arco", "Tus derechos ARCO"], ["/libro-de-reclamaciones", "Libro de Reclamaciones"],
];

const texto = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Los corchetes que ya tienen su dato en Consola → Datos del negocio. Los demás (proveedores, plazos, juez o arbitraje),
// y los que aún no se llenaron, se dejan a la vista a propósito: así se nota que falta completarlos.
function completar(html: string, n: Negocio) {
  const datos: [string, string | null][] = [
    ["[RAZÓN SOCIAL DEL TITULAR]", n.razon_social], ["[RUC]", n.ruc], ["[DIRECCIÓN], Lima, Perú", n.direccion], ["[DIRECCIÓN], Lima", n.direccion], ["[DIRECCIÓN]", n.direccion],
    ["[TELÉFONO]", n.telefono ?? (n.whatsapp && `+${n.whatsapp}`)], ["[CORREO DE SOPORTE]", n.correo_soporte], ["[CORREO DE PRIVACIDAD]", n.correo_privacidad], ["[HORARIO]", n.horario && n.horario.toLowerCase()],
  ];
  // El reemplazo va como función: un «$» en un dato no se interpreta.
  return datos.reduce((t, [marca, dato]) => (dato ? t.replaceAll(marca, () => texto(dato)) : t), html)
    .replaceAll("[ENLACE]", '<a href="/libro-de-reclamaciones">ábrelo aquí</a>');
}

/**
 * Un documento legal: la versión publicada, con su número y fecha, y el menú de los demás. Con «html» se muestran solo
 * unos apartados (cookies, cancelación, ARCO). Mientras no lo revise el abogado, lleva el aviso de borrador. El HTML ya
 * viene limpio de la API.
 */
export async function PaginaLegal({ doc, ruta, titulo, html }: { doc: DocumentoLegal | null; ruta: string; titulo?: string; html?: string }) {
  if (!doc || html === "") notFound();
  return (
    <MarcoPublico actual="legal">
      <main>
        <Banda>
          <div className="grid gap-x-[72px] gap-y-8 lg:grid-cols-[230px_1fr]">
            <nav aria-label="Documentos legales" className="order-last border-t border-line pt-6 lg:order-first lg:border-0 lg:pt-2">
              {DOCUMENTOS.map(([href, t]) => (
                <Link key={href} href={href} aria-current={href === ruta ? "page" : undefined}
                  className={`block py-2.5 text-[19px] leading-snug underline-offset-[6px] ${href === ruta ? "font-bold text-primary underline" : "hover:underline"}`}>{t}</Link>
              ))}
            </nav>
            <div className="min-w-0 max-w-[720px]">
              <h1 className="font-display text-[clamp(40px,5vw,64px)] leading-none font-extrabold text-balance">{titulo ?? doc.titulo}</h1>
              <p className="mt-4 text-muted">Versión {doc.version}, publicada el {fechaLarga(doc.publicado)}</p>
              {!doc.revisado && (
                <p role="note" className="mt-5 border-l-4 border-warn bg-warn-soft px-4 py-3"><strong>Borrador pendiente de revisión legal.</strong> Este texto todavía no fue revisado por un abogado y puede cambiar.</p>
              )}
              <div className="articulo mt-8" dangerouslySetInnerHTML={{ __html: completar(html ?? doc.body_html, await datosDelNegocio()) }} />
            </div>
          </div>
        </Banda>
      </main>
    </MarcoPublico>
  );
}
