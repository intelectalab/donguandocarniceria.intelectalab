import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import { PaginaLegal } from "@/components/landing/PaginaLegal";
import { documentoLegal } from "@/modulos/legal/publico";
import { apartados } from "@/modulos/legal/secciones";

export const metadata: Metadata = metaPublica({
  titulo: "Tus derechos ARCO · GestionCarnica",
  descripcion:
    "Cómo ejercer tus derechos de acceso, rectificación, cancelación y oposición sobre tus datos personales.",
  ruta: "/derechos-arco",
});

export default async function Pagina() {
  const doc = await documentoLegal("privacidad");
  return <PaginaLegal doc={doc} ruta="/derechos-arco" titulo="Tus derechos ARCO" html={apartados(doc?.body_html ?? "", ["derechos", "cuánto tiempo"])} />;
}
