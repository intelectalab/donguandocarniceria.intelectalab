import type { Metadata } from "next";
import type React from "react";

// La baja del boletín se abre con el enlace de cada correo: no se indexa.
export const metadata: Metadata = { title: "Baja del boletín · GestionCarnica", robots: { index: false, follow: false } };

export default function LayoutBaja({ children }: { children: React.ReactNode }) {
  return children;
}
