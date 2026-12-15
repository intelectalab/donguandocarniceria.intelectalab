import type { Metadata } from "next";
import { jsonBuscadores, metaPublica, origenPublico } from "@/lib/sitio";
import Landing from "@/components/landing/Landing";
import { PREGUNTAS_INICIO } from "@/components/landing/preguntas";

// Página pública de GestionCarnica (landing), como la de erp-saas: en «/», con o sin sesión. El sistema está en /inicio.
export const metadata: Metadata = metaPublica({
  titulo: "GestionCarnica · El sistema para empresas cárnicas",
  descripcion:
    "Carnicerías, avícolas, distribuidoras y plantas de proceso: pedidos de WhatsApp, web y mostrador, despiece con costo real, cadena de frío, reparto y comprobantes electrónicos en un solo lugar.",
  ruta: "/",
});

export default async function PaginaPublica() {
  const origen = await origenPublico();
  // Datos para buscadores: quién es GestionCarnica, qué es el producto y las preguntas frecuentes de la página.
  // Sin calificaciones, cifras ni dirección: solo lo que es cierto hoy (la prueba social se publica desde la consola).
  const datos = [
    { "@context": "https://schema.org", "@type": "Organization", name: "GestionCarnica", url: `${origen}/`, logo: `${origen}/icon-512.png` },
    {
      "@context": "https://schema.org", "@type": "SoftwareApplication", name: "GestionCarnica", url: `${origen}/`,
      applicationCategory: "BusinessApplication", operatingSystem: "Web, Android, iOS, Windows",
      description: "Sistema para carnicerías, avícolas, distribuidoras y plantas de proceso: pedidos, mostrador con peso variable, despiece, reparto y comprobantes electrónicos.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PEN", description: "Prueba gratis de 14 días, sin tarjeta", url: `${origen}/registro` },
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: PREGUNTAS_INICIO.map((q) => ({ "@type": "Question", name: q.p, acceptedAnswer: { "@type": "Answer", text: q.r } })),
    },
  ];
  return (
    <>
      {datos.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonBuscadores(x) }} />)}
      <Landing />
    </>
  );
}
