import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import { PaginaLegal } from "@/components/landing/PaginaLegal";
import { documentoLegal } from "@/modulos/legal/publico";
import { apartados } from "@/modulos/legal/secciones";

export const metadata: Metadata = metaPublica({
  titulo: "Política de cookies · GestionCarnica",
  descripcion:
    "Qué cookies usa la página y el sistema de GestionCarnica, y cómo cambiar tu elección.",
  ruta: "/cookies",
});

export default async function Pagina() {
  const doc = await documentoLegal("privacidad");
  return <PaginaLegal doc={doc} ruta="/cookies" titulo="Política de cookies" html={apartados(doc?.body_html ?? "", ["cookies"])} />;
}
