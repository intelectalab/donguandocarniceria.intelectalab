"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { claseBoton } from "./piezas";

export type PlanPublico = {
  code: string; name: string; description: string; price_pen: number;
  users_max: number; brands_max: number; sites_max: number; is_featured: boolean;
  includes_previous: string | null; highlights: string[];
  modulos: { code: string; name: string }[];
};

/** Planes de la API (catálogo de la plataforma), como en erp-saas: la página no los escribe a mano. */
export function usePlanes() {
  const [planes, setPlanes] = useState<PlanPublico[]>([]);
  const [pruebaDias, setPruebaDias] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  useEffect(() => {
    let vigente = true;
    api<{ planes: PlanPublico[]; prueba_dias: number }>("/v1/publico/planes")
      .then((r) => { if (vigente) { setPlanes(r.planes); setPruebaDias(r.prueba_dias); } })
      .catch(() => undefined)
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, []);
  return { planes, pruebaDias, cargando };
}

// Sin céntimos si el precio es entero (S/ 149); con céntimos si los tiene (S/ 149.90).
export const soles = (n: number) => `S/ ${n.toLocaleString("es-PE", Number.isInteger(n) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Los planes en columnas, separados por una línea: a quién va, el precio, lo que incluye y el botón de prueba. */
export function Planes({ planes, cargando, onElegir }: { planes: PlanPublico[]; cargando: boolean; onElegir: (code: string) => void }) {
  if (cargando) return <div role="status" className="flex items-center gap-2 py-12 text-muted"><Loader2 size={22} className="animate-spin" /> Cargando los planes…</div>;
  if (!planes.length) return <p className="text-[18px] text-muted">Escríbenos para conocer los planes.</p>;

  return (
    // Con 4 planes van de a 2 en pantallas medianas y en una fila en las anchas; si no, de a 3.
    <div className={`grid border-t-2 border-primary ${planes.length === 4 ? "md:grid-cols-2 xl:grid-cols-4" : "lg:grid-cols-3"}`}>
      {planes.map((p) => (
        <article key={p.code} className={`flex flex-col border-b border-line px-5 pt-7 pb-8 sm:px-7 lg:border-b-0 ${p.is_featured ? "bg-[var(--cabecera-web)] text-[#fff4e6]" : ""}`}>
          <h3 className="!font-sans text-[22px] font-bold" style={{ fontStretch: "100%" }}>{p.name}</h3>
          <p className={`mt-1.5 font-display text-[68px] leading-none font-extrabold whitespace-nowrap ${p.is_featured ? "text-gold" : "text-primary"}`}>{soles(p.price_pen)}</p>
          <p className="mt-3 mb-4 lg:min-h-[54px]">{p.description}</p>
          <ul className="flex-1 leading-snug">
            {p.includes_previous && <li className="pb-2 font-semibold">{p.includes_previous}</li>}
            {p.highlights.map((h) => <li key={h} className={`border-t py-2 ${p.is_featured ? "border-[#a4606c]" : "border-line"}`}>{h}</li>)}
          </ul>
          <button type="button" onClick={() => onElegir(p.code)} className={claseBoton(p.is_featured ? "dorado" : "suave", "mt-6 w-full")}>Probar {p.name}</button>
        </article>
      ))}
    </div>
  );
}
