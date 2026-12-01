"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
    <section id="blog" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 py-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold tracking-[.12em] text-primary uppercase">Del blog</p>
          <h2 className="mt-2 font-display text-[30px] font-bold leading-tight text-ink sm:text-[38px]">Guías para tu negocio de carne</h2>
        </div>
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline">Ver todos los artículos <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{lista.map((a) => <TarjetaArticulo key={a.slug} a={a} />)}</div>
    </section>
  );
}
