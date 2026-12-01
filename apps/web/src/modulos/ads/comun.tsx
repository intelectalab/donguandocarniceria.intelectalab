"use client";

import { useMemo } from "react";
import qrcode from "qrcode-generator";
import { Badge, Button, FiltroFecha, type Tone } from "@/components/ui";

export type Opcion = { value: string; label: string };

export const PLATAFORMAS: Opcion[] = [
  { value: "GOOGLE", label: "Google Ads" },
  { value: "META", label: "Meta Ads" },
  { value: "TIKTOK", label: "TikTok Ads" },
];

export const TONO_PLATAFORMA: Record<string, Tone> = {
  GOOGLE: "info",
  META: "neutral",
  TIKTOK: "warn",
};

export const TONO_ESTADO: Record<string, Tone> = {
  ACTIVE: "ok",
  PAUSED: "warn",
  DISCONNECTED: "bad",
  ENDED: "neutral",
  REMOVED: "neutral",
  OK: "ok",
  FAILED: "bad",
  PARTIAL: "warn",
  RUNNING: "info",
  RECONCILED: "ok",
  OBSERVED: "warn",
  PENDING: "warn",
  APPROVED: "ok",
  PAID: "ok",
  SUBMITTED: "info",
  REJECTED: "bad",
};

export function InsigniaPlataforma({ p, label }: { p: string; label?: string }) {
  return <Badge tone={TONO_PLATAFORMA[p] ?? "neutral"}>{label || (PLATAFORMAS.find((x) => x.value === p)?.label ?? p)}</Badge>;
}

export function tonoRoas(v: number | null | undefined): Tone {
  if (v === null || v === undefined) return "neutral";
  return v >= 4 ? "ok" : v >= 2 ? "warn" : "bad";
}

/** Barra de selección de período para las pantallas de resultados, embudo, creadores y comparativo. */
export function BarraPeriodo({ desde, hasta, onChange, children }: {
  desde: string;
  hasta: string;
  onChange: (desde: string, hasta: string) => void;
  children?: React.ReactNode;
}) {
  const esSet = desde === "2026-09-01" && hasta === "2026-09-30";
  const esOct = desde === "2026-10-01" && hasta.startsWith("2026-10-");

  return (
    <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl border border-line bg-surface p-3 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-line bg-surface-2 p-0.5">
          <Button size="sm" variant={esSet ? "primary" : "ghost"} onClick={() => onChange("2026-09-01", "2026-09-30")}>Setiembre 2026</Button>
          <Button size="sm" variant={esOct ? "primary" : "ghost"} onClick={() => onChange("2026-10-01", "2026-10-09")}>Octubre 2026</Button>
        </div>
        <FiltroFecha etiqueta="Desde" visible value={desde} max={hasta} onChange={(v) => v && onChange(v, hasta)} />
        <FiltroFecha etiqueta="Hasta" visible value={hasta} min={desde} onChange={(v) => v && onChange(desde, v)} />
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Código QR real (legible con la cámara del celular) del enlace del afiche o la vitrina en ADS-03. */
export function CodigoQr({ valor, size = 168 }: { valor: string; size?: number }) {
  const dibujo = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(valor);
    q.make();
    const m = q.getModuleCount();
    let ruta = "";
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) if (q.isDark(y, x)) ruta += `M${x + 2} ${y + 2}h1v1h-1z`;
    return { d: ruta, n: m + 4 };
  }, [valor]);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${dibujo.n} ${dibujo.n}`} role="img" aria-label={`Código QR de ${valor}`}
      className="rounded-lg border border-line bg-white p-1" shapeRendering="crispEdges">
      <path d={dibujo.d} fill="#000" />
    </svg>
  );
}
