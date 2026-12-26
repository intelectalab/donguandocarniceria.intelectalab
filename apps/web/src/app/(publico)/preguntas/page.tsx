import type { Metadata } from "next";
import { jsonBuscadores, metaPublica } from "@/lib/sitio";
import { PREGUNTAS, datosPreguntas } from "@/components/landing/preguntas";
import PaginaPreguntas from "@/components/landing/PaginaPreguntas";

export const metadata: Metadata = metaPublica({
  titulo: "Preguntas frecuentes · GestionCarnica",
  descripcion:
    "Balanzas, boletas electrónicas, internet, pagos, IGV y prueba gratis: lo que preguntan las carnicerías y avícolas antes de empezar.",
  ruta: "/preguntas",
});

export default function Pagina() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonBuscadores(datosPreguntas(PREGUNTAS)) }} />
      <PaginaPreguntas />
    </>
  );
}
