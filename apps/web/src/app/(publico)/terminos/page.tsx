import type { Metadata } from "next";
import { PaginaLegal } from "@/components/landing/PaginaLegal";
import { documentoLegal } from "@/modulos/legal/publico";

export const metadata: Metadata = {
  title: "Términos del servicio · GestionCarnica",
  description: "Términos y condiciones del servicio de GestionCarnica: cuenta, prueba gratuita, planes y pago, cancelación, datos y responsabilidades.",
  alternates: { canonical: "/terminos" },
};

export default async function Terminos() {
  return <PaginaLegal doc={await documentoLegal("terminos")} />;
}
