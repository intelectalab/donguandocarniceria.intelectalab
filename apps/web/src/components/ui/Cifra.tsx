import type { LucideIcon } from "lucide-react";

const TONO = { ok: "text-ok", warn: "text-warn", bad: "text-bad" };

/**
 * Cifra de cabecera de una pantalla (series, meses cerrados…): título, valor y una línea de detalle.
 *   <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
 *     <Cifra titulo="Series" valor="41" detalle="40 activas" destacada />
 *   </div>
 * - Va suelta sobre la página, con una línea arriba: es un dato para leer, no una tarjeta.
 * - tono: el color del valor, para llamar la atención.
 * - destacada: la línea y el valor en el color principal; para la cifra más importante de la pantalla (una sola).
 * - icono: se acepta por las pantallas que ya lo pasan, pero no se dibuja: el título ya dice qué es.
 */
export function Cifra({ titulo, valor, detalle, tono, destacada }: {
  titulo: string; valor?: string; detalle?: string; tono?: "ok" | "warn" | "bad"; icono?: LucideIcon; destacada?: boolean;
}) {
  const largo = (valor?.length ?? 0) > 18 && !valor?.includes(" ");
  return (
    <div className={`h-full min-w-0 border-t-2 pt-2.5 pb-1 ${destacada ? "border-primary" : "border-line"}`}>
      <p className="text-[15px] leading-snug font-medium text-ink">{titulo}</p>
      <p className={`mt-0.5 font-display leading-tight font-extrabold tabular-nums ${largo ? "text-[16px] break-all sm:text-[18px]" : "text-[26px] break-words sm:text-[32px]"} ${tono ? TONO[tono] : destacada ? "text-primary" : "text-ink"}`}>{valor ?? "…"}</p>
      {detalle !== undefined && <p className="mt-0.5 text-[14px] leading-snug break-words text-muted">{detalle || " "}</p>}
    </div>
  );
}
