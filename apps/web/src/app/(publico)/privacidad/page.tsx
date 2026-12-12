import type { Metadata } from "next";
import { PaginaLegal } from "@/components/landing/PaginaLegal";
import { documentoLegal } from "@/modulos/legal/publico";

export const metadata: Metadata = {
  title: "Política de privacidad · GestionCarnica",
  description: "Cómo trata GestionCarnica los datos personales, conforme a la Ley N.º 29733: qué datos, para qué, con quién, cuánto tiempo y tus derechos.",
  alternates: { canonical: "/privacidad" },
};

export default async function Privacidad() {
  return <PaginaLegal doc={await documentoLegal("privacidad")} />;
}
