"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/auth";
import { AvisoCookies, evento } from "./Analitica";
import { Cabecera, type Pagina } from "./Cabecera";
import { Pie } from "./Pie";
import { usePlanes, type PlanPublico } from "./Planes";
import { BotonWhatsAppFlotante } from "./WhatsApp";

type Marco = {
  planes: PlanPublico[]; pruebaDias: number; cargando: boolean; conSesion: boolean;
  plan: string; setPlan: (p: string) => void;
  /** Lleva al registro de la empresa para empezar la prueba gratis (opcional: con un plan ya elegido). */
  probar: (plan?: string) => void;
};

const Contexto = createContext<Marco | null>(null);

export function useMarco() {
  const m = useContext(Contexto);
  if (!m) throw new Error("useMarco fuera de MarcoPublico");
  return m;
}

const sinSuscripcion = () => () => undefined;

/** Lo común de las páginas públicas: la cabecera, el pie, WhatsApp y el aviso de cookies. Los planes se piden a la API una vez. */
export function MarcoPublico({ actual, children }: { actual: Pagina; children: ReactNode }) {
  const router = useRouter();
  const { planes, pruebaDias, cargando } = usePlanes();
  // Con sesión, «Ingresar» lleva al sistema; en el servidor no hay cookie que leer.
  const conSesion = useSyncExternalStore(sinSuscripcion, () => Boolean(getToken()), () => false);
  const [plan, setPlan] = useState("");

  // Desplazamiento suave al ir a una sección, solo en las páginas públicas y no para quien pidió menos
  // movimiento en su sistema. Al salir se deja como estaba (el sistema no lo usa).
  useEffect(() => {
    const html = document.documentElement;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) html.style.scrollBehavior = "smooth";
    return () => { html.style.scrollBehavior = ""; };
  }, []);

  function probar(codigo?: string) {
    evento("abrir_registro", { plan: codigo, pagina: actual });   // solo si la persona aceptó la analítica
    router.push(codigo ? `/registro?plan=${encodeURIComponent(codigo)}` : "/registro");
  }

  return (
    <Contexto.Provider value={{ planes, pruebaDias: pruebaDias ?? 14, cargando, conSesion, plan, setPlan, probar }}>
      <div className="min-h-screen overflow-x-clip bg-bg text-[18px] leading-normal text-ink">
        <Cabecera conSesion={conSesion} actual={actual} />
        {children}
        <Pie conSesion={conSesion} />
        <BotonWhatsAppFlotante />
        <AvisoCookies />
      </div>
    </Contexto.Provider>
  );
}
