import type { Metadata } from "next";
import InstalarApp from "@/components/auth/InstalarApp";
import { IMAGEN_COMPARTIR, origenPublico } from "@/lib/sitio";

// El enlace que se manda por WhatsApp para instalar la app: con la tarjeta del logo al compartirlo.
export async function generateMetadata(): Promise<Metadata> {
  const titulo = "Instala GestionCarnica en tu celular";
  const descripcion = "Ábrelo y toca «Instalar»: queda como una app en tu pantalla de inicio.";
  return {
    title: "Instalar la app · GestionCarnica",
    description: descripcion,
    metadataBase: new URL(await origenPublico()),
    openGraph: { type: "website", siteName: "GestionCarnica", locale: "es_PE", title: titulo, description: descripcion, images: [IMAGEN_COMPARTIR] },
    twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: [IMAGEN_COMPARTIR.url] },
  };
}

export default function InstalarPage() {
  return <InstalarApp />;
}
