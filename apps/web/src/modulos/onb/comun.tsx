"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Building2, CheckCircle2, Circle, Clock, ImagePlus } from "lucide-react";
import { Alert, Badge, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { porcentaje } from "@/lib/formato";

type ResumenAlta = {
  run: { tenant_name: string; plan_code: string; status: string };
  progress: { pct: number; done: number; req: number };
};

const ESTADOS_ALTA: Record<string, { label: string; tone: "ok" | "info" | "neutral" }> = {
  IN_PROGRESS: { label: "En proceso", tone: "info" },
  COMPLETED: { label: "Completada", tone: "ok" },
};

export type PasoAlta = {
  /** null mientras el alta no empieza (la primera acción que guarda crea la corrida). */
  id: string | null;
  seq: number;
  step_code: string;
  name: string;
  screen: string;
  url: string;
  is_required: boolean;
  is_fixed_required: boolean;
  status: "PENDING" | "DONE" | "SKIPPED" | "BLOCKED";
  blocked_reason: string | null;
  completed_at: string | null;
  completed_by: string | null;
  owner_role: string;
  owner_role_name: string;
  prerequisites: { code: string; name: string; missing: boolean }[];
  missing_prerequisites: string[];
};

export const ESTADOS_PASO: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "neutral" | "info" }> = {
  DONE: { label: "Hecho", tone: "ok" },
  PENDING: { label: "Pendiente", tone: "warn" },
  SKIPPED: { label: "Omitido", tone: "neutral" },
  BLOCKED: { label: "Bloqueado", tone: "bad" },
};

export const ESTADOS_IMPORTACION: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "neutral" | "info" }> = {
  UPLOADED: { label: "Subida", tone: "info" },
  VALIDATING: { label: "Validando", tone: "info" },
  VALIDATED: { label: "Validada", tone: "ok" },
  FAILED_VALIDATION: { label: "Con errores", tone: "bad" },
  IMPORTING: { label: "Importando", tone: "info" },
  COMPLETED: { label: "Completada", tone: "ok" },
  CANCELLED: { label: "Cancelada", tone: "neutral" },
};

export function EstadoPasoBadge({ status }: { status: string }) {
  const cfg = ESTADOS_PASO[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function EstadoImportacionBadge({ status }: { status: string }) {
  const cfg = ESTADOS_IMPORTACION[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function CabeceraPaso({ step, secondStep }: { step?: PasoAlta | null; secondStep?: PasoAlta | null }) {
  const [resumen, setResumen] = useState<ResumenAlta | null>(null);

  useEffect(() => {
    let vivo = true;
    api<ResumenAlta>("/v1/onb/pasos")
      .then((r) => {
        if (vivo) setResumen(r);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [step?.status, secondStep?.status]);

  const faltan = [...(step?.missing_prerequisites ?? []), ...(secondStep?.missing_prerequisites ?? [])].filter(
    (v, i, a) => a.indexOf(v) === i
  );
  const estAlta = resumen ? (ESTADOS_ALTA[resumen.run.status] ?? { label: resumen.run.status, tone: "neutral" as const }) : null;
  const pct = resumen ? Math.min(100, Math.max(0, Math.round(resumen.progress.pct))) : 0;

  return (
    <div className="space-y-3">
      {resumen && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3 shadow-card">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
              <Building2 size={16} aria-hidden="true" />
            </span>
            <div>
              <div className="text-[11.5px] font-medium text-muted">Empresa en alta</div>
              <div className="text-[14px] font-semibold text-ink">{resumen.run.tenant_name}</div>
            </div>
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-4 sm:justify-end">
            <div className="min-w-[180px]">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="text-muted">
                  Avance {resumen.progress.done} de {resumen.progress.req} obligatorios
                </span>
                <span className="font-semibold text-ink">{porcentaje(pct, 0)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {estAlta && <Badge tone={estAlta.tone}>{estAlta.label}</Badge>}
              {resumen.run.plan_code && <Badge tone="info">Plan {resumen.run.plan_code}</Badge>}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 shadow-card">
        <Link href="/m/onb/onb-02" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
          <ArrowLeft size={14} /> Volver a la lista de pasos
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {step && (
            <div className="flex items-center gap-1.5 text-[13px]">
              <span className="text-muted">Paso {step.seq} · {step.name}:</span>
              <EstadoPasoBadge status={step.status} />
              <Badge tone={step.is_required ? "warn" : "neutral"}>
                {step.is_required ? "Obligatorio" : "Opcional"}
              </Badge>
            </div>
          )}
          {secondStep && (
            <div className="flex items-center gap-1.5 text-[13px]">
              <span className="text-muted">Paso {secondStep.seq} · {secondStep.name}:</span>
              <EstadoPasoBadge status={secondStep.status} />
              <Badge tone={secondStep.is_required ? "warn" : "neutral"}>
                {secondStep.is_required ? "Obligatorio" : "Opcional"}
              </Badge>
            </div>
          )}
        </div>
      </div>
      {faltan.length > 0 && (
        <Alert tone="warn" title="Prerrequisitos pendientes">
          Este paso requiere completar antes: <b>{faltan.join(", ")}</b>.
        </Alert>
      )}
    </div>
  );
}

export function IconoPaso({ status }: { status: string }) {
  if (status === "DONE") return <CheckCircle2 size={16} className="shrink-0 text-ok" />;
  if (status === "SKIPPED") return <Circle size={16} className="shrink-0 text-muted" />;
  return <Clock size={16} className="shrink-0 text-warn" />;
}

export const TIPOS_LOGO = ["image/png", "image/jpeg", "image/webp"];

/**
 * Elegir el logo como archivo (PNG, JPG o WEBP de hasta 1 MB, como en Plataforma). Muestra la vista previa
 * que le pasan; quien lo usa decide si lo sube al momento o al guardar.
 */
export function ElegirLogo({ vista, onArchivo, hint, cargando = false, alt = "Logo" }:
  { vista: string | null; onArchivo: (archivo: File) => void; hint?: string; cargando?: boolean; alt?: string }) {
  const [aviso, setAviso] = useState("");
  const entrada = useRef<HTMLInputElement>(null);

  function elegir(archivo: File | undefined) {
    if (!archivo) return;
    if (!TIPOS_LOGO.includes(archivo.type)) return setAviso("El logo debe ser una imagen PNG, JPG o WEBP.");
    if (archivo.size > 1024 * 1024) return setAviso("El logo no puede pesar más de 1 MB.");
    setAviso("");
    onArchivo(archivo);
  }

  return (
    <Field label="Logo" error={aviso || undefined} hint={hint ?? "PNG, JPG o WEBP de hasta 1 MB. Mejor con fondo transparente."}>
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-[9px] border border-line bg-surface-2/60">
          {vista ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagen local (blob) del logo.
            <img src={vista} alt={alt} className="max-h-14 max-w-24 object-contain" />
          ) : (
            <span className="text-[12px] text-muted">Sin logo</span>
          )}
        </div>
        <input ref={entrada} type="file" accept={TIPOS_LOGO.join(",")} className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = ""; }} />
        <Button size="sm" icon={ImagePlus} loading={cargando} onClick={() => entrada.current?.click()}>
          {vista ? "Cambiar" : "Subir logo"}
        </Button>
      </div>
    </Field>
  );
}

export function descargarCsv(nombre: string, contenido: string) {
  const blob = new Blob(["\uFEFF" + contenido], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 500);
}
