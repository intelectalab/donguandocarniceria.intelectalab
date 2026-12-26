import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import { PaginaLegal } from "@/components/landing/PaginaLegal";
import { documentoLegal } from "@/modulos/legal/publico";

export const metadata: Metadata = metaPublica({
  titulo: "Términos del servicio · GestionCarnica",
  descripcion:
    "Términos y condiciones del servicio de GestionCarnica: cuenta, prueba gratuita, planes y pago, cancelación, datos y responsabilidades.",
  ruta: "/terminos",
});

export default async function Terminos() {
  return <PaginaLegal doc={await documentoLegal("terminos")} ruta="/terminos" />;
}
