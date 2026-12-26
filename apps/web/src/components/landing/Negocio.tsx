"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Negocio } from "@/modulos/legal/negocio";

const Contexto = createContext<Negocio | null>(null);

/** Reparte los datos del negocio a las páginas públicas (los lee el layout en el servidor). */
export function ConNegocio({ datos, children }: { datos: Negocio; children: ReactNode }) {
  return <Contexto.Provider value={datos}>{children}</Contexto.Provider>;
}

const MENSAJE = "Hola, quiero ver una demo de GestionCarnica";
/** 51987654321 → +51 987 654 321. */
const conEspacios = (n: string) => `+${n.replace(/^51(\d{3})(\d{3})(\d{3})$/, "51 $1 $2 $3")}`;

/** Los datos del negocio, con el enlace de WhatsApp (wa.me con un mensaje listo) y las redes que tienen dirección. */
export function useNegocio() {
  const n = useContext(Contexto);
  if (!n) throw new Error("useNegocio fuera de ConNegocio");
  const redes = ([["Facebook", n.facebook], ["Instagram", n.instagram], ["TikTok", n.tiktok], ["YouTube", n.youtube]] as [string, string | null][])
    .flatMap(([nombre, url]) => (url ? [{ nombre, url }] : []));
  return {
    ...n, redes,
    whatsappUrl: n.whatsapp ? `https://wa.me/${n.whatsapp}?text=${encodeURIComponent(MENSAJE)}` : null,
    whatsappTexto: n.whatsapp ? conEspacios(n.whatsapp) : null,
  };
}
