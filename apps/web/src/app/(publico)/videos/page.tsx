import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import PaginaVideos from "@/components/landing/Videos";

export const metadata: Metadata = metaPublica({
  titulo: "Videos · GestionCarnica",
  descripcion:
    "Videos cortos con subtítulos, grabados en el sistema real: la venta en el mostrador, los pedidos de WhatsApp, y los cobros y el cierre de la caja.",
  ruta: "/videos",
});

export default function Pagina() {
  return <PaginaVideos />;
}
