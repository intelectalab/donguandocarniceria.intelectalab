import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import { PaginaLegal } from "@/components/landing/PaginaLegal";
import { documentoLegal } from "@/modulos/legal/publico";

export const metadata: Metadata = metaPublica({
  titulo: "Política de privacidad · GestionCarnica",
  descripcion:
    "Cómo trata GestionCarnica los datos personales, conforme a la Ley N.º 29733: qué datos, para qué, con quién, cuánto tiempo y tus derechos.",
  ruta: "/privacidad",
});

export default async function Privacidad() {
  return <PaginaLegal doc={await documentoLegal("privacidad")} ruta="/privacidad" />;
}
