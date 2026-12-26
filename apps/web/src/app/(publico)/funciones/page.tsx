import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import PaginaFunciones from "@/components/landing/Funciones";

export const metadata: Metadata = metaPublica({
  titulo: "Funciones · GestionCarnica",
  descripcion:
    "Pedidos por WhatsApp, mostrador con balanza, reparto, lotes y despiece, comprobantes y caja: lo que ve cada puesto de tu carnicería, avícola o distribuidora.",
  ruta: "/funciones",
});

export default function Pagina() {
  return <PaginaFunciones />;
}
