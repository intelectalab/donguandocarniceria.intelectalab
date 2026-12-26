import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import PaginaVideos from "@/components/landing/Videos";

export const metadata: Metadata = metaPublica({
  titulo: "Videos · GestionCarnica",
  descripcion:
    "Videos cortos con subtítulos, grabados en el sistema real: el mostrador, los pedidos de WhatsApp, el reparto, el almacén, el despiece, los comprobantes y el cierre de la caja.",
  ruta: "/videos",
});

export default function Pagina() {
  return <PaginaVideos />;
}
