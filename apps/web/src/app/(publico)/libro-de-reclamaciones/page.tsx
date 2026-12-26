import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import PaginaReclamaciones from "@/components/landing/Reclamaciones";

export const metadata: Metadata = metaPublica({
  titulo: "Libro de Reclamaciones · GestionCarnica",
  descripcion:
    "Libro de Reclamaciones virtual de GestionCarnica: registra un reclamo o una queja y recibe la respuesta en un máximo de 15 días hábiles.",
  ruta: "/libro-de-reclamaciones",
});

export default function Pagina() {
  return <PaginaReclamaciones />;
}
