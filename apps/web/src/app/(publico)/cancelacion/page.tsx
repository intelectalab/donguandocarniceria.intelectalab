import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import { PaginaLegal } from "@/components/landing/PaginaLegal";
import { documentoLegal } from "@/modulos/legal/publico";
import { apartados } from "@/modulos/legal/secciones";

export const metadata: Metadata = metaPublica({
  titulo: "Cancelación y reembolsos · GestionCarnica",
  descripcion:
    "Cómo cancelar tu plan de GestionCarnica, qué pasa con tus datos y cómo termina la prueba gratuita.",
  ruta: "/cancelacion",
});

export default async function Pagina() {
  const doc = await documentoLegal("terminos");
  return <PaginaLegal doc={doc} ruta="/cancelacion" titulo="Cancelación y reembolsos" html={apartados(doc?.body_html ?? "", ["cancelación", "prueba"])} />;
}
