"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import { Badge, StatusBadge, toast } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { kg, soles } from "@/lib/formato";
import { Avance, Seccion, Vacio, useDatos } from "@/modulos/pre/comunes";
import { hoyLima, sumarDias } from "@/modulos/pre/tipos";
import { DOC_TONO, RUTA, type Opciones, type RutaResumen } from "./tipos";
import { usuarioLocal } from "@/lib/usuarioLocal";

export { Avance, Seccion, Vacio, useDatos, hoyLima, sumarDias };

/**
 * Borra la copia local de rutas y paradas (al cerrar sesión). No toca las colas de lo hecho sin señal
 * (entregas, cobros, marcas de asistencia): son de cada persona y se envían cuando vuelve a entrar.
 */
export function limpiarCacheOffline(): void {
  if (typeof window === "undefined") return;
  try {
    const borrar: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("del:cache:")) borrar.push(k);
    }
    for (const k of borrar) localStorage.removeItem(k);
  } catch {}
}

/**
 * Carga de datos con respaldo local para modo avión (App de campo):
 * guarda la última respuesta en localStorage y la devuelve de inmediato si no hay señal.
 */
export function useDatosOffline<T>(url: string | null) {
  // Por persona: en un teléfono compartido nadie ve las rutas guardadas de otro.
  const clave = url ? `del:cache:${usuarioLocal() ?? "-"}:${url}` : null;
  const [datos, setDatos] = useState<T | null>(() => {
    if (!clave || typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(clave);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  });
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(() => Boolean(url && !datos));
  const [v, setV] = useState(0);

  const recargar = useCallback(() => setV((x) => x + 1), []);

  useEffect(() => {
    if (!url || !clave) return;
    let vivo = true;
    let enCache: T | null = null;
    try {
      const raw = localStorage.getItem(clave);
      if (raw) {
        enCache = JSON.parse(raw) as T;
        setDatos(enCache);
      }
    } catch {}
    if (!enCache) setCargando(true);

    api<T>(url)
      .then((r) => {
        if (!vivo) return;
        setDatos(r);
        setError("");
        setCargando(false);
        try { localStorage.setItem(clave, JSON.stringify(r)); } catch {}
      })
      .catch((e) => {
        if (!vivo) return;
        setCargando(false);
        if (!enCache) setError(mensajeDe(e));
      });

    return () => { vivo = false; };
  }, [url, clave, v]);

  return { datos, error, cargando, recargar };
}

/** Opciones de los formularios de DEL (locales, franjas, vehículos, repartidores, empresas y catálogos). */
export function useOpciones(fecha?: string) {
  return useDatos<Opciones>(`/v1/del/opciones${fecha ? `?fecha=${fecha}` : ""}`);
}

/** Tarjeta de una ruta: código, estado, asignación, avance de paradas y de la carga, y avisos. */
export function TarjetaRuta({ r, onClick, children }: { r: RutaResumen; onClick?: () => void; children?: ReactNode }) {
  const cuerpo = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-ink">{r.code}</span>
          <span className="block text-[12.5px] text-muted">{[r.local, r.franja].filter(Boolean).join(" · ") || "Sin franja"}</span>
        </span>
        <StatusBadge status={r.status} labels={RUTA} />
      </span>
      <span className="mt-2 block text-[13px] text-ink">
        {r.mode === "THIRD_PARTY" ? (r.empresa ?? "Sin empresa") : [r.plate ?? "Sin vehículo", r.repartidor ?? "sin repartidor"].join(" · ")}
      </span>
      <span className="mt-1 block text-[12.5px] text-muted">
        {r.paradas} parada(s) · {kg(r.kg)} · por cobrar {soles(r.cobrar)}{r.bolsas ? ` · ${r.cargadas}/${r.bolsas} bolsas cargadas` : ""}
      </span>
      {r.paradas > 0 && ["IN_ROUTE", "RETURNED", "SETTLED"].includes(r.status) && (
        <span className="mt-2 block"><Avance valor={(r.hechas / r.paradas) * 100} /></span>
      )}
      {r.avisos.length > 0 && (
        <span className="mt-2 flex flex-wrap gap-1">
          {r.avisos.map((a) => <Badge key={a.msg} tone={DOC_TONO(a.level)}>{a.msg}</Badge>)}
        </span>
      )}
    </>
  );
  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
      {onClick ? <button type="button" onClick={onClick} className="block w-full cursor-pointer text-left">{cuerpo}</button> : cuerpo}
      {children && <div className="mt-3 border-t border-line pt-3">{children}</div>}
    </div>
  );
}

/** Fila de dato: etiqueta y valor alineados. */
export function Dato({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-[13.5px]">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{children}</span>
    </div>
  );
}

/** Botón que abre una foto o firma del reparto con su enlace temporal. */
export function VerArchivo({ id, texto = "Ver foto" }: { id: string; texto?: string }) {
  return (
    <button type="button" className="cursor-pointer text-[12.5px] font-medium text-primary underline" onClick={async () => {
      try {
        const r = await api<{ url: string }>(`/v1/del/archivos/${id}/enlace`, { method: "POST" });
        window.open(r.url, "_blank", "noopener");
      } catch (x) { toast.error(mensajeDe(x)); }
    }}>{texto}</button>
  );
}

/** Reproductor de audio inline (sin descargar el archivo): pide el enlace temporal al primer toque y reproduce ahí mismo. */
export function ReproductorAudio({ id, segundos }: { id: string; segundos?: number | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function cargar() {
    setCargando(true);
    try {
      const r = await api<{ url: string }>(`/v1/del/archivos/${id}/enlace`, { method: "POST" });
      setUrl(r.url);
    } catch (x) {
      toast.error(mensajeDe(x));
    } finally {
      setCargando(false);
    }
  }

  if (url) {
    return (
      <audio
        controls
        autoPlay
        preload="auto"
        controlsList="nodownload"
        src={url}
        onError={() => setUrl(null)}
        className="mt-1.5 h-9 w-full max-w-[260px]"
      />
    );
  }

  return (
    <button
      type="button"
      disabled={cargando}
      onClick={() => void cargar()}
      className="mt-1 inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[12.5px] font-semibold text-primary hover:bg-primary/15 disabled:opacity-60"
    >
      <Play size={13} fill="currentColor" aria-hidden="true" />
      {cargando ? "Cargando audio…" : `Escuchar${segundos ? ` (${segundos} s)` : ""}`}
    </button>
  );
}
