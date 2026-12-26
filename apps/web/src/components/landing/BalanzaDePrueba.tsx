"use client";

import { useState } from "react";

// Precios de muestra: la persona elige un corte, mueve el peso y ve el total, como lo ve su cajero.
const CORTES: [string, number][] = [["Lomo fino", 42], ["Bife angosto", 28], ["Chuleta de cerdo", 21], ["Panceta de cerdo", 24.5], ["Pechuga de pollo", 16.5], ["Carne molida", 18]];

export function BalanzaDePrueba() {
  const [i, setI] = useState(0);
  const [gramos, setGramos] = useState(1340);
  const [nombre, precio] = CORTES[i];
  const peso = (gramos / 1000).toFixed(3);
  const total = (Math.round((precio * gramos) / 10) / 100).toFixed(2);
  return (
    <div>
      <div className="rounded-t-lg bg-[#2a0912] px-5 pt-5 pb-3 text-[#fff4e6] sm:px-6">
        <div className="flex items-baseline justify-between gap-4 border-b-2 border-gold pb-2.5">
          <h3 className="font-display text-[27px] leading-tight font-bold text-gold">Precios de hoy</h3><span className="text-[17px] text-[#e3b9c1]">soles por kilo</span>
        </div>
        {CORTES.map(([n, p], k) => (
          <button key={n} type="button" aria-pressed={k === i} onClick={() => setI(k)}
            className={`flex w-full cursor-pointer items-baseline gap-3 border-b border-[#6e1423] px-2.5 py-1.5 text-left font-display text-[24px] font-semibold sm:text-[26px] ${k === i ? "bg-gold text-[#2a0912]" : "hover:bg-white/10"}`}>
            <span className="flex-1">{n}</span><span className="tabular-nums">{p.toFixed(2)}</span>
          </button>
        ))}
      </div>
      <div className="rounded-b-lg border border-t-0 border-line bg-surface px-5 pt-5 pb-6 sm:px-6">
        <label htmlFor="peso-prueba" className="flex items-baseline justify-between gap-3">
          <span>Mueve el peso de la balanza</span><strong className="font-display text-[30px] whitespace-nowrap tabular-nums">{peso} kg</strong>
        </label>
        <input id="peso-prueba" type="range" min={100} max={5000} step={10} value={gramos} onChange={(e) => setGramos(Number(e.target.value))} aria-valuetext={`${peso} kilos`}
          className="mt-1 mb-2 h-8 w-full cursor-pointer accent-[var(--primary)]" />
        <div className="flex items-end justify-between gap-4 border-t border-dashed border-muted pt-3.5">
          <p className="leading-snug"><strong>{nombre}</strong><br /><span className="text-muted">{peso} kg a S/ {precio.toFixed(2)}</span></p>
          <output htmlFor="peso-prueba" className="font-display text-[44px] leading-[0.95] font-extrabold whitespace-nowrap text-primary tabular-nums sm:text-[54px]">S/ {total}</output>
        </div>
      </div>
    </div>
  );
}
