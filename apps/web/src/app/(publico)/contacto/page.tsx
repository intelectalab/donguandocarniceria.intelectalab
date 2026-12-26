import type { Metadata } from "next";
import { metaPublica } from "@/lib/sitio";
import PaginaContacto from "@/components/landing/Contacto";

export const metadata: Metadata = metaPublica({
  titulo: "Contacto · GestionCarnica",
  descripcion:
    "Agenda una demo de 20 minutos con tus propios cortes o escríbenos: ventas, soporte y datos personales.",
  ruta: "/contacto",
});

export default function Pagina() {
  return <PaginaContacto />;
}
