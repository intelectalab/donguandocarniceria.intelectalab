"use client";

import { PrimerPaso, type PrimerPasoInicio } from "@/components/inicio/PrimerPaso";
import Link from "next/link";
import { Banknote, ChevronRight, LockOpen, Package, Plus, Scale, type LucideIcon } from "lucide-react";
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

/**
 * Las cifras no se parten en dos líneas: las largas («S/ 19,844.72») se achican con el ancho del celular
 * (en 320 px caben en media tarjeta). Los textos («Sin turno abierto») sí pueden bajar de línea.
 */
function tamanoValor(t: TarjetaInicio): string {
  if (t.formato === "texto" || typeof t.valor === "string") return "text-[22px] break-words";
  return formatearValor(t).length > 9 ? "whitespace-nowrap text-[clamp(15px,4.7vw,22px)]" : "whitespace-nowrap text-[22px]";
}

const BORDE = { ok: "border-l-ok", warn: "border-l-warn", bad: "border-l-bad" } as const;
const VALOR = { ok: "text-ok", warn: "text-warn", bad: "text-bad" } as const;

const PILDORA = { ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad" } as const;

type Accion = { label: string; href: string; icon: LucideIcon };

/**
 * Lo principal de cada puesto, debajo de las cifras (03-app-de-campo: un solo botón grande por pantalla y,
 * si hace falta, uno secundario). El del cajero depende de su turno: sin turno, abrirlo; abierto hoy, ir al
 * mostrador; abierto desde otro día, cerrarlo primero.
 */
function accionesDe(rol: string, tarjetas: TarjetaInicio[] | null): { pri: Accion; sec?: Accion } | null {
  if (rol === "ALMACENERO") return { pri: { label: "Ver lotes por vencer", href: "/m/alm/alm-11", icon: Package } };
  if (rol === "CAJERO" && tarjetas) {
    const turno = tarjetas.find((t) => t.clave === "mi_turno");
    const cerrar: Accion = { label: "Cerrar turno y arquear caja", href: "/m/pos/pos-07", icon: Banknote };
    if (!turno || turno.valor !== "Abierto") return { pri: { label: "Abrir turno", href: "/m/pos/pos-01", icon: LockOpen } };
    if (turno.tono === "bad") return { pri: cerrar };
    return { pri: { label: "Ir al mostrador", href: "/m/pos/pos-02", icon: Scale }, sec: cerrar };
  }
  return null;
}

/**
 * Inicio en la vista de app de los roles de campo (prototipo app-de-campo): saludo, las cuatro cifras de
 * su puesto en 2×2 (las suyas llevan «MÍO») y debajo lo que el puesto revisa primero. Las cifras son las
 * mismas del Inicio web (GET /v1/me/inicio); el repartidor no pasa por aquí: tiene sus propias pantallas.
 */
export default function InicioCampo({ nombre, rol, tarjetas, lista, primerPaso = null }: {
  nombre: string;
  rol: string;
  tarjetas: TarjetaInicio[] | null;
  lista: ListaInicio;
  primerPaso?: PrimerPasoInicio;
}) {
  const acciones = accionesDe(rol, tarjetas);

  return (
    <div className="space-y-5 pb-2">
      <div>
        <h2 className="font-display text-[24px] leading-tight font-bold text-ink">Hola, {nombre}</h2>
        <p className="text-[14px] text-muted">Lo tuyo de hoy</p>
      </div>

      <PrimerPaso paso={primerPaso} />

      <section aria-label="Mis cifras" className="grid grid-cols-2 gap-3">
        {tarjetas
          ? tarjetas.map((t) => {
              const mio = /(^|\s)mis?\s/i.test(t.titulo);
              const detalle = t.meta ? `${t.detalle} · meta ${t.formato === "soles" ? soles(t.meta) : numero(t.meta)}` : t.detalle;
              return (
                <Link
                  key={t.clave}
                  href={t.url}
                  className={`flex min-h-[112px] min-w-0 flex-col rounded-xl border border-line border-l-[3px] bg-surface px-3.5 py-3 shadow-card active:bg-surface-2 ${t.tono ? BORDE[t.tono] : "border-l-primary"}`}
                >
                  <span className="flex items-start justify-between gap-1.5">
                    <span className="text-[11.5px] leading-tight font-semibold tracking-wide text-muted uppercase">{t.titulo}</span>
                    {mio && <span className="shrink-0 rounded-md bg-primary-soft px-1.5 py-0.5 text-[10.5px] font-bold text-primary">MÍO</span>}
                  </span>
                  <span className={`mt-auto pt-2 font-display leading-tight font-bold tabular-nums ${tamanoValor(t)} ${t.tono ? VALOR[t.tono] : "text-ink"}`}>
                    {formatearValor(t)}
                  </span>
                  <span className="mt-0.5 text-[12.5px] leading-snug text-muted">{detalle}</span>
                </Link>
              );
            })
          : [0, 1, 2, 3].map((n) => <div key={n} className="h-[112px] animate-pulse rounded-xl border border-line bg-surface" />)}
      </section>

      {acciones && (
        <div className="space-y-3">
          <Link
            href={acciones.pri.href}
            className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[16px] font-semibold text-white shadow-sm active:opacity-90"
          >
            <acciones.pri.icon size={20} aria-hidden="true" />
            {acciones.pri.label}
          </Link>
          {acciones.sec && (
            <Link
              href={acciones.sec.href}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-[16px] font-semibold text-ink shadow-xs active:bg-surface-2"
            >
              <acciones.sec.icon size={20} aria-hidden="true" />
              {acciones.sec.label}
            </Link>
          )}
        </div>
      )}

      {lista && (
        <section aria-label={lista.titulo} className="space-y-2">
          <h3 className="text-[12px] font-semibold tracking-wide text-muted uppercase">{lista.titulo}</h3>
          {lista.filas.length ? (
            <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-card">
              {lista.filas.map((p) => (
                <Link key={p.id} href={p.url} className="flex items-start justify-between gap-3 px-4 py-3 active:bg-surface-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold text-ink">{p.titulo}</span>
                    <span className="block text-[13px] text-muted">
                      {p.kg != null ? `${kg(p.kg)} · ` : ""}{p.detalle}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    {p.monto != null && <span className="block text-[15px] font-semibold tabular-nums text-ink">{soles(p.monto)}</span>}
                    <span className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ${p.tono ? PILDORA[p.tono] : "bg-surface-2 text-muted"}`}>
                      {p.estado_nombre}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-line bg-surface px-4 py-5 text-center shadow-card">
              <p className="text-[15px] text-muted">{lista.vacio}</p>
              {lista.vacio_accion && (
                <Link
                  href={lista.vacio_accion.url}
                  className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-white"
                >
                  <Plus size={18} aria-hidden="true" /> {lista.vacio_accion.label}
                </Link>
              )}
            </div>
          )}
          {lista.ver_todo && (
            <Link href={lista.ver_todo.url} className="flex min-h-[48px] items-center justify-center gap-1 text-[14px] font-semibold text-primary">
              {lista.ver_todo.label} <ChevronRight size={16} aria-hidden="true" />
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
