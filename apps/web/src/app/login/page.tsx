import { Suspense } from "react";
import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";
import { IMAGEN_COMPARTIR, origenPublico } from "@/lib/sitio";

// Lo que se ve al compartir el enlace del ingreso (WhatsApp, Facebook, LinkedIn): la misma tarjeta de la página pública.
export async function generateMetadata(): Promise<Metadata> {
  const titulo = "Ingresa a GestionCarnica";
  const descripcion = "Pedidos, reparto, producción y comprobantes en un solo lugar.";
  return {
    metadataBase: new URL(await origenPublico()),
    openGraph: { type: "website", siteName: "GestionCarnica", locale: "es_PE", title: titulo, description: descripcion, images: [IMAGEN_COMPARTIR] },
    twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: [IMAGEN_COMPARTIR.url] },
  };
}

export default function LoginPage() {
  // Como en erp-saas: con dos dominios la página pública vive en SITE_URL; con uno solo, en la raíz de este.
  const sitio = process.env.SITE_URL?.replace(/\/+$/, "") ?? "";
  // useSearchParams (?volver=…) necesita un límite de Suspense.
  return (
    <Suspense>
      <LoginForm inicioUrl={`${sitio}/`} planesUrl={`${sitio}/#precios`} />
    </Suspense>
  );
}
