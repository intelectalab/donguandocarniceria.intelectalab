import Link from "next/link";
import { numero } from "@/lib/formato";

export type PedidosHoy = { preparar: number; ruta: number; entregados: number };

/** Suma los estados de «Para hoy» en las tres etapas. Los borradores y los no entregados no entran: se ven en Pedidos. */
export function resumirPedidos(porEstado: Record<string, number | string>): PedidosHoy {
  const suma = (...estados: string[]) => estados.reduce((n, e) => n + Number(porEstado[e] ?? 0), 0);
  return { preparar: suma("CONFIRMED", "IN_PREPARATION", "WEIGHED", "READY"), ruta: suma("IN_ROUTE"), entregados: suma("DELIVERED", "CLOSED") };
}

/** Barra de los pedidos de hoy: cada tramo mide lo que pesa su etapa en el total. */
export default function PedidosDeHoy({ pedidos }: { pedidos: PedidosHoy }) {
  const etapas = [
    { clave: "preparar", nombre: "Por preparar", n: pedidos.preparar, color: "bg-gold text-[#2a0912]" },
    { clave: "ruta", nombre: "En ruta", n: pedidos.ruta, color: "bg-primary text-primary-ink" },
    { clave: "entregados", nombre: "Entregados", n: pedidos.entregados, color: "bg-line text-ink" },
  ].filter((e) => e.n > 0);
  if (!etapas.length) return null;
  return (
    <section aria-label="Pedidos de hoy" className="flex gap-1">
      {etapas.map((e) => (
        <Link key={e.clave} href="/m/ped/ped-01" style={{ flexGrow: e.n }} className="group min-w-[84px] basis-0">
          <span className={`flex h-[72px] items-center rounded-lg px-4 font-display text-[36px] font-extrabold tabular-nums sm:h-[88px] sm:text-[44px] ${e.color}`}>{numero(e.n)}</span>
          <span className="mt-1.5 block text-[16px] text-ink underline-offset-4 group-hover:underline">{e.nombre}</span>
        </Link>
      ))}
    </section>
  );
}
