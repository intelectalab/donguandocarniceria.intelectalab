import type { Metadata } from "next";
import { jsonBuscadores, metaPublica } from "@/lib/sitio";
import { PREGUNTAS_PRECIOS } from "@/components/landing/preguntas";
import PaginaPrecios from "@/components/landing/Precios";

// Precios y planes de GestionCarnica (página pública, como la del prototipo): con o sin sesión.
export const metadata: Metadata = metaPublica({
  titulo: "Precios y planes · GestionCarnica",
  descripcion:
    "Un plan para cada tamaño de negocio: prueba 14 días gratis con todos los módulos, sin tarjeta, sin contrato de permanencia y sin comisiones por venta.",
  ruta: "/precios",
});

// Las preguntas sobre precios y pagos, también para buscadores.
const PREGUNTAS = {
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: PREGUNTAS_PRECIOS.map((q) => ({ "@type": "Question", name: q.p, acceptedAnswer: { "@type": "Answer", text: q.r } })),
};

export default function Precios() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonBuscadores(PREGUNTAS) }} />
      <PaginaPrecios />
    </>
  );
}
