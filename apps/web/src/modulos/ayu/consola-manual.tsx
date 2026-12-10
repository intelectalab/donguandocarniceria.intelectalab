"use client";

// Manual de la consola de Intelectalab: la ayuda de cada pantalla de la consola, agrupada como su menú.
// El texto vive en ./contenido/consola.ts (por ruta). No es el manual de las empresas ni se edita en «Contenido del manual».
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CircleHelp } from "lucide-react";
import { Modal } from "@/components/ui";
import { GRUPOS, OTRAS } from "@/components/consola/menu";
import { FichaPantalla } from "./componentes";
import { AYUDA_CONSOLA, PREGUNTAS_CONSOLA, RESUMEN_CONSOLA } from "./contenido/consola";
import type { ModuloConAyuda, PantallaConAyuda } from "./manual";

export { PREGUNTAS_CONSOLA, RESUMEN_CONSOLA };

const INICIO = { href: "/consola", label: "Inicio de la consola" };

/** Resumen de cada grupo del menú (lo que se ve en la lista del manual). */
const RESUMENES: Record<string, string> = {
  Consola: "El tablero con el que empieza el día: cómo van las empresas, los cobros y la plataforma.",
  Clientes: "Las empresas clientes: su alta, sus suscripciones, los registros y demos, los tickets y los accesos de soporte.",
  Cobranza: "Lo que se factura y se cobra a las empresas por el servicio, la conciliación de los cobros y la mora.",
  Operación: "La salud de la plataforma, los incidentes, los anuncios a las empresas, el blog y el manual.",
  Producto: "Lo que se vende: planes, complementos y los catálogos que comparten todas las empresas.",
  Plataforma: "El equipo de la consola, los parámetros, los respaldos, el mantenimiento y la bitácora.",
};

const pantalla = (href: string, name: string, grupo: string): PantallaConAyuda | null =>
  AYUDA_CONSOLA[href] ? { code: href, name, href, modulo: grupo, moduloNombre: grupo, ayuda: AYUDA_CONSOLA[href] } : null;

/** El manual de la consola en el orden del menú: cada grupo con sus pantallas (las páginas internas van tras su lista). */
export function manualConsola(): ModuloConAyuda[] {
  const grupos = [{ name: "Consola", items: [INICIO] }, ...GRUPOS];
  return grupos.map((g) => {
    const pantallas: PantallaConAyuda[] = [];
    for (const it of g.items) {
      const p = pantalla(it.href, it.label, g.name);
      if (p) pantallas.push(p);
      for (const [ruta, [titulo, grupo]] of Object.entries(OTRAS)) {
        const interna = grupo === g.name && ruta.startsWith(`${it.href}/`) ? pantalla(ruta, titulo, g.name) : null;
        if (interna) pantallas.push(interna);
      }
    }
    return { code: g.name, name: g.name, resumen: RESUMENES[g.name] ?? "", pantallas, preguntas: [] };
  }).filter((m) => m.pantallas.length > 0);
}

/** La ayuda de la pantalla abierta en la consola, o null si no tiene. */
export function ayudaDeRutaConsola(ruta: string): PantallaConAyuda | null {
  return manualConsola().flatMap((m) => m.pantallas).find((p) => p.href === ruta) ?? null;
}

/** Botón de la cabecera de la consola: abre la ayuda de la pantalla abierta, con enlace al manual entero. */
export function AyudaDeLaPantalla({ ruta, className }: { ruta: string; className: string }) {
  const [abierta, setAbierta] = useState(false);
  const ficha = ayudaDeRutaConsola(ruta);
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} aria-label="Ayuda de esta pantalla" title="Ayuda de esta pantalla" className={className}>
        <CircleHelp size={19} />
      </button>
      <Modal open={abierta} onClose={() => setAbierta(false)} size="lg" title={ficha ? `Ayuda · ${ficha.name}` : "Manual de la consola"}
        description={ficha ? ficha.moduloNombre : RESUMEN_CONSOLA}>
        <div className="grid gap-5">
          {ficha ? <FichaPantalla pantalla={ficha} compacta /> : (
            <p className="text-[13.5px] text-muted">Esta pantalla todavía no tiene ayuda escrita. En el manual de la consola encuentras la de las demás.</p>
          )}
          <Link href={ficha ? `/consola/manual?pantalla=${encodeURIComponent(ficha.href)}` : "/consola/manual"} onClick={() => setAbierta(false)}
            className="inline-flex w-fit items-center gap-1.5 text-[13.5px] font-medium text-primary hover:underline">
            Abrir el manual de la consola <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </Modal>
    </>
  );
}
