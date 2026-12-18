"use client";

import { useEffect, useState } from "react";
import { LifeBuoy, LogOut } from "lucide-react";

export type SesionSoporte = { level: "RO" | "RW"; level_name: string; can_export: boolean; expires_at: string; platform_user_name: string; aprobado_por_la_empresa?: boolean };

const restante = (hasta: string, ahora: number) => {
  const min = Math.max(0, Math.floor((new Date(hasta).getTime() - ahora) / 60000));
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
};

/**
 * Sesión de soporte (OPS-06): franja fija mientras el soporte de GestionCarnica está dentro de la empresa, con el nivel
 * del acceso y el tiempo que le queda. Al vencer, la API ya no responde y se vuelve al ingreso.
 */
export function FranjaSoporte({ s, onSalir }: { s: SesionSoporte; onSalir: () => void }) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const vencido = new Date(s.expires_at).getTime() <= ahora;

  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b-2 border-gold bg-gold/35 px-4 py-2 text-[13px] text-ink sm:px-6">
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#6E1423] px-2 py-0.5 text-[11.5px] font-semibold text-[#F5C467]">
        <LifeBuoy size={13} aria-hidden="true" />Soporte de GestionCarnica
      </span>
      <span className="font-semibold">{s.platform_user_name}</span>
      <span className="text-muted">
        {s.level_name}{s.can_export ? " · puede exportar" : " · sin exportar"} · {vencido ? "el acceso venció" : `quedan ${restante(s.expires_at, ahora)}`}
      </span>
      <button type="button" onClick={onSalir}
        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#6E1423] px-3 py-1.5 text-[12.5px] font-bold text-white shadow-md transition hover:bg-[#8a1a2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1423] focus-visible:ring-offset-2 focus-visible:ring-offset-bg">
        <LogOut size={14} aria-hidden="true" />Terminar sesión de soporte
      </button>
    </div>
  );
}
