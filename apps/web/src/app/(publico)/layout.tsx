import type { Metadata } from "next";
import type React from "react";
import { ConNegocio } from "@/components/landing/Negocio";
import { datosDelNegocio } from "@/modulos/legal/negocio";
import { IMAGEN_COMPARTIR, origenPublico } from "@/lib/sitio";

// Base de las direcciones de la página pública (canónicas y Open Graph), según el dominio por el que se entra.
export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(await origenPublico()),
    openGraph: { type: "website", siteName: "GestionCarnica", locale: "es_PE", images: [IMAGEN_COMPARTIR] },
    twitter: { card: "summary_large_image", images: [IMAGEN_COMPARTIR.url] },
  };
}

export default async function LayoutPublico({ children }: { children: React.ReactNode }) {
  return <ConNegocio datos={await datosDelNegocio()}>{children}</ConNegocio>;
}
