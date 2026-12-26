"use client";

import { PrimerPaso, type PrimerPasoInicio } from "@/components/inicio/PrimerPaso";
import Link from "next/link";
import { TuDia } from "@/components/inicio/TuDia";
import type { Momento } from "@/lib/tareas";
import { kg, numero, porcentaje, soles } from "@/lib/formato";

export type TarjetaInicio = {
  clave: string;
  titulo: string;
  valor: number | string;
  formato: "soles" | "numero" | "porcentaje" | "kg" | "texto";
  detalle: string;
  url: string;
  tono?: "ok" | "warn" | "bad";
  meta?: number;
};

/** Una fila de la lista del puesto: pedido de la vendedora, tarea del preparador o visita del visitador. */
export type FilaInicio = {
  id: string;
  titulo: string;
  detalle: string;
  kg?: number | null;
  monto?: number | null;
  estado_nombre: string;
  tono?: "ok" | "warn" | "bad" | null;
  url: string;
};

type Enlace = { label: string; url: string };

export type ListaInicio = {
  titulo: string;
  filas: FilaInicio[];
  vacio: string;
  vacio_accion?: Enlace | null;
  ver_todo?: Enlace | null;
} | null;

export function formatearValor(t: TarjetaInicio): string {
  if (t.formato === "texto" || typeof t.valor === "string") return String(t.valor);
  if (t.formato === "soles") return soles(t.valor);
  if (t.formato === "porcentaje") return porcentaje(t.valor, 1);
  if (t.formato === "kg") return kg(t.valor);
  return numero(t.valor);
}

const TEXTO = { ok: "text-ok", warn: "text-warn", bad: "text-bad" } as const;

type Accion = { label: string; href: string };

/**
 * Lo principal de cada puesto, debajo de las cifras (03-app-de-campo: un solo botón grande por pantalla y,
 * si hace falta, uno secundario). El del cajero depende de su turno: sin turno, abrirlo; abierto hoy, ir al
 * mostrador; abierto desde otro día, cerrarlo primero.
 */
function accionesDe(rol: string, tarjetas: TarjetaInicio[] | null): { pri: Accion; sec?: Accion } | null {
  if (rol === "ALMACENERO") return { pri: { label: "Ver lotes por vencer", href: "/m/alm/alm-11" } };
  if (rol === "CAJERO" && tarjetas) {
    const turno = tarjetas.find((t) => t.clave === "mi_turno");
    const cerrar: Accion = { label: "Cerrar turno y arquear caja", href: "/m/pos/pos-07" };
    if (!turno || turno.valor !== "Abierto") return { pri: { label: "Abrir turno", href: "/m/pos/pos-01" } };
    if (turno.tono === "bad") return { pri: cerrar };
    return { pri: { label: "Hacer una venta", href: "/m/pos/pos-02" }, sec: cerrar };
  }
  return null;
}

/** Bajo el saludo: el cajero lee cómo está su turno; los demás, cuántas cosas suyas piden atención. */
function resumen(tarjetas: TarjetaInicio[] | null): string {
  if (!tarjetas) return "Un momento, estamos trayendo lo tuyo de hoy.";
  const turno = tarjetas.find((t) => t.clave === "mi_turno");
  if (turno) return turno.valor === "Abierto" ? `Tu turno está abierto ${turno.detalle.split(" · ")[0]}.` : `${turno.detalle}.`;
  const n = tarjetas.filter((t) => t.tono === "warn" || t.tono === "bad").length;
  return n ? `${n === 1 ? "Hay 1 tema tuyo que revisar" : `Hay ${n} temas tuyos que revisar`} hoy.` : "Lo tuyo de hoy va al día.";
}

/**
 * Inicio en la vista de app de los roles de campo: el saludo con cómo va el día, un solo botón grande con lo
 * principal del puesto, las cifras en filas y lo que el puesto revisa primero. Las cifras son las mismas del
 * Inicio web (GET /v1/me/inicio); el repartidor no pasa por aquí: tiene sus propias pantallas.
 */
export default function InicioCampo({ nombre, rol, tarjetas, lista, primerPaso = null, dia = [] }: {
  nombre: string;
  rol: string;
  tarjetas: TarjetaInicio[] | null;
  lista: ListaInicio;
  primerPaso?: PrimerPasoInicio;
  dia?: Momento[];
}) {
  const acciones = accionesDe(rol, tarjetas);
  // El turno ya se lee en el saludo. La primera cifra en soles (o la primera) va grande; el resto, en filas.
  const cifras = tarjetas?.filter((t) => t.clave !== "mi_turno") ?? null;
  const grande = cifras?.find((t) => t.formato === "soles") ?? cifras?.[0];

  return (
    <div className="pb-2">
      {/* Sigue el color de la barra de arriba, sin corte. */}
      <div className="-mx-3.5 -mt-3.5 bg-primary px-5 pt-3 pb-6 text-primary-ink">
        <h1 className="font-display text-[40px] leading-none font-extrabold">Hola, {nombre}.</h1>
        <p className="mt-2 text-[18px] leading-snug">{resumen(tarjetas)}</p>
      </div>

      <div className="space-y-6 px-1.5 pt-5">
        <PrimerPaso paso={primerPaso} />

        {acciones && (
          <div className="space-y-3">
            <Link href={acciones.pri.href} className="flex min-h-[66px] items-center justify-center rounded-lg bg-gold px-4 text-center text-[21px] font-bold text-[#2a0912] active:opacity-90">
              {acciones.pri.label}
            </Link>
            {acciones.sec && (
              <Link href={acciones.sec.href} className="flex min-h-[52px] items-center justify-center rounded-lg border border-muted px-4 text-center text-[17px] font-semibold text-ink active:bg-surface-2">
                {acciones.sec.label}
              </Link>
            )}
          </div>
        )}

        <section aria-label="Mis cifras">
          {cifras ? cifras.map((t) => {
            const detalle = t.meta ? `${t.detalle} · meta ${t.formato === "soles" ? soles(t.meta) : numero(t.meta)}` : t.detalle;
            return (
              <Link key={t.clave} href={t.url} className="flex items-baseline justify-between gap-4 border-b border-line py-3 first:pt-0 active:bg-surface-2">
                <span className="min-w-0">
                  <span className="block text-[17px] leading-snug text-ink">{t.titulo}</span>
                  <span className="block text-[15px] leading-snug text-muted">{detalle}</span>
                </span>
                <strong className={`text-right font-display tabular-nums ${t === grande ? "text-[32px] leading-none" : "text-[22px] leading-tight"} ${t.formato === "texto" ? "" : "shrink-0 whitespace-nowrap"} ${t.tono ? TEXTO[t.tono] : t === grande ? "text-primary" : "text-ink"}`}>
                  {formatearValor(t)}
                </strong>
              </Link>
            );
          }) : [0, 1, 2].map((n) => <div key={n} className="mb-2 h-14 animate-pulse rounded-lg bg-surface-2" />)}
        </section>

        {lista && (
          <section aria-label={lista.titulo}>
            <h2 className="border-b-2 border-ink pb-1.5 text-[25px] leading-tight font-bold">{lista.titulo}</h2>
            {lista.filas.length ? lista.filas.map((p) => (
              <Link key={p.id} href={p.url} className="flex items-start justify-between gap-3 border-b border-line py-3 active:bg-surface-2">
                <span className="min-w-0">
                  <span className="block truncate text-[17px] font-semibold text-ink">{p.titulo}</span>
                  <span className="block text-[15px] text-muted">{p.kg != null ? `${kg(p.kg)} · ` : ""}{p.detalle}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className={`block text-[16px] font-bold ${p.tono ? TEXTO[p.tono] : "text-muted"}`}>{p.estado_nombre}</span>
                  {p.monto != null && <span className="block text-[15px] tabular-nums text-ink">{soles(p.monto)}</span>}
                </span>
              </Link>
            )) : (
              <div className="py-4">
                <p className="text-[17px] text-muted">{lista.vacio}</p>
                {lista.vacio_accion && (
                  <Link href={lista.vacio_accion.url} className="mt-3 inline-flex min-h-[52px] items-center rounded-lg bg-primary px-5 text-[17px] font-semibold text-primary-ink">
                    {lista.vacio_accion.label}
                  </Link>
                )}
              </div>
            )}
            {lista.ver_todo && (
              <Link href={lista.ver_todo.url} className="inline-flex min-h-[48px] items-center text-[17px] font-semibold text-primary underline underline-offset-4">
                {lista.ver_todo.label}
              </Link>
            )}
          </section>
        )}

        <TuDia momentos={dia} campo />
      </div>
    </div>
  );
}
