"use client";

import { use } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { moduloPorCodigo, pantallasDelMenu, rutaPantalla } from "@/lib/modulos";
import { useSesion } from "@/lib/sesion";

/**
 * Portada de un módulo (cuando se entra por el buscador o el menú al módulo, no a una pantalla): qué hace y
 * sus pantallas para tu rol, en tarjetas que abren cada una. Sin códigos ni datos internos de la especificación.
 * El título lo pone el armazón. Si el rol no tiene el módulo o está apagado, el armazón no monta esta pantalla.
 */
/** Quita de la descripción los nombres internos entre paréntesis («(driver_settlements)», «(RN-DEL-04)»). */
const sinInternos = (t: string) => t.replace(/\s*\((?:[a-z]+_[a-z_]+|RN-[A-Z]+-\d+|[A-Z]{3}-\d{2})\)/g, "");

export default function PortadaModulo({ params }: PageProps<"/m/[codigo]">) {
  const { codigo } = use(params);
  const { me } = useSesion();
  const modulo = moduloPorCodigo(codigo);
  const acceso = me.modules.find((m) => m.code === modulo?.code);
  // Las pantallas que este rol ve en el menú, en el orden del menú.
  const visibles = modulo ? pantallasDelMenu(modulo.code, me.modules, me.roles, me.permissions) : [];

  if (!modulo || !acceso) {
    return (
      <p className="text-sm text-muted">Tu rol no tiene acceso a este módulo. <Link href="/inicio" className="text-primary underline">Volver al inicio</Link></p>
    );
  }

  // «Delivery: rutas, app del repartidor…» → «Rutas, app del repartidor…»
  const prefijo = `${modulo.name.toLowerCase()}:`;
  const queHace = (modulo.title.toLowerCase().startsWith(prefijo) ? modulo.title.slice(prefijo.length) : modulo.title).trim();
  const descripcion = queHace.charAt(0).toUpperCase() + queHace.slice(1);

  return (
    <div className="space-y-5">
      <PageHeader description={descripcion.endsWith(".") ? descripcion : `${descripcion}.`} />
      {visibles.length === 0 ? (
        <p className="text-sm text-muted">Tu rol no tiene pantallas en este módulo.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibles.map((p) => (
            <Link key={p.code} href={rutaPantalla(modulo.code, p.code)}
              className="group flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-primary">
              <span className="min-w-0">
                <span className="block font-display text-[15px] font-semibold text-ink group-hover:text-primary">{p.name}</span>
                {p.desc && <span className="mt-1 block text-[13px] leading-snug text-muted">{sinInternos(p.desc)}</span>}
              </span>
              <ChevronRight size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-muted group-hover:text-primary" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
