"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Banda, ENLACE, T2 } from "@/components/landing/piezas";
import { TarjetaArticulo } from "./Tarjeta";
import type { ArticuloResumen } from "@/modulos/blog/publico";

/** Inicio · «Del blog»: los tres últimos artículos publicados. Si aún no hay ninguno, la sección no aparece. */
export function UltimosArticulos() {
  const [lista, setLista] = useState<ArticuloResumen[]>([]);
  useEffect(() => {
    let vigente = true;
    fetch("/api/v1/publico/blog", { headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null))
      .then((d: { data: ArticuloResumen[] } | null) => { if (vigente && d) setLista(d.data.slice(0, 3)); }).catch(() => undefined);
    return () => { vigente = false; };
  }, []);
  if (!lista.length) return null;
  return (
    <Banda fondo="crema" id="blog">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2.5">
        <h2 className={T2}>Del blog</h2><Link href="/blog" className={`${ENLACE} text-[19px]`}>Ver todos los artículos</Link>
      </div>
      <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{lista.map((a) => <TarjetaArticulo key={a.slug} a={a} />)}</div>
    </Banda>
  );
}
