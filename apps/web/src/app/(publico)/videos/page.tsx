import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import PaginaVideos from "@/components/landing/Videos";

export const metadata: Metadata = metaPublica({
  titulo: "Videos · GestionCarnica",
  descripcion:
    "Videos cortos con subtítulos, grabados en el sistema real: cómo funciona la caja, los cobros, la conciliación y el cierre del día.",
  ruta: "/videos",
});

export default function Pagina() {
  return <PaginaVideos />;
}
