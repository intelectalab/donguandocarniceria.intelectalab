"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowRight, BarChart3, Bell, ChevronDown, ChevronRight, ClipboardList,
  DollarSign, Package, Rocket, Star, Truck, TrendingUp, type LucideIcon,
} from "lucide-react";
import { Cifra } from "@/components/ui";
import { PrimerPaso, type PrimerPasoInicio } from "@/components/inicio/PrimerPaso";
import InicioCampo, { formatearValor, type ListaInicio, type TarjetaInicio } from "@/components/inicio/InicioCampo";
import { useEnAppCampo } from "@/components/layout/AppCampoShell";
import { api } from "@/lib/api";
import { numero, porcentaje, soles } from "@/lib/formato";
import { pantallasDelDia } from "@/lib/menuDia";
import { menuDe, rutaPantalla } from "@/lib/modulos";
import { useSesion } from "@/lib/sesion";

type AltaInicio = {
  run: { status: string; tenant_name: string };
  progress: { pct: number; done: number; req: number; next_step: { name: string; url: string } | null };
};

type RespuestaInicio = {
  rol_principal: string;
  tablero: { codigo: string; url: string } | null;
  tarjetas: TarjetaInicio[];
  lista?: ListaInicio;
  primer_paso?: PrimerPasoInicio;
};

function iconoDe(t: TarjetaInicio): LucideIcon {
  if (t.formato === "soles") return t.clave.includes("venta") ? TrendingUp : DollarSign;
  if (t.clave.includes("alerta") || t.clave.includes("incidencia") || t.clave.includes("error")) return Bell;
  if (t.clave.includes("ruta") || t.clave.includes("entrega") || t.clave.includes("parada") || t.clave.includes("repartidor")) return Truck;
  if (t.clave.includes("pedido") || t.clave.includes("lote") || t.clave.includes("stock")) return Package;
  if (t.clave.includes("turno") || t.clave.includes("tarea") || t.clave.includes("orden") || t.clave.includes("visita")) return ClipboardList;
  return Activity;
}

/**
 * Inicio por rol (01-inicio-por-rol):
 * - Capa 1: Mis indicadores (4 tarjetas propias del rol, con enlace a la pantalla donde se actúa y al tablero TAB).
 * - Aviso de configuración inicial (ONB) si sigue en curso.
 * - Capa 2: Lo de todos los días (ESENCIALES del rol + pantallas fijadas con estrella).
 * - Capa 3: Todos mis módulos (directorio completo, abierto por defecto para gerencia y plegable para el resto).
 */
export default function Inicio() {
  const { me } = useSesion();
  const menu = useMemo(() => menuDe(me.modules, me.roles, me.permissions, me.pantallas_ocultas), [me]);
  const total = menu.reduce((n, g) => n + g.modulos.length, 0);
  const tieneOnb = menu.some((g) => g.modulos.some((m) => m.code === "ONB" && m.enabled));
  const delDia = useMemo(() => pantallasDelDia(menu, me.roles, me.user.menu_favs ?? []), [menu, me.roles, me.user.menu_favs]);
  const esGerencia = me.roles.some((r) => r === "GERENTE" || r === "ADMIN_SISTEMA");

  const cacheKey = `gc-inicio:${me.tenant.id}:${me.user.id}`;
  const [alta, setAlta] = useState<AltaInicio | null>(null);
  const [inicio, setInicio] = useState<RespuestaInicio | null>(() => {
    try {
      const raw = sessionStorage.getItem(cacheKey);
      return raw ? (JSON.parse(raw) as RespuestaInicio) : null;
    } catch {
      return null;
    }
  });
  const [todosAbiertos, setTodosAbiertos] = useState(esGerencia);

  useEffect(() => {
    let vivo = true;
    api<RespuestaInicio>("/v1/me/inicio")
      .then((r) => {
        if (!vivo) return;
        setInicio(r);
        try { sessionStorage.setItem(cacheKey, JSON.stringify(r)); } catch {}
      })
      .catch(() => {});
    if (tieneOnb) {
      api<AltaInicio>("/v1/onb/pasos")
        .then((r) => { if (vivo && r.run.status === "IN_PROGRESS") setAlta(r); })
        .catch(() => {});
    }
    return () => { vivo = false; };
  }, [tieneOnb, cacheKey]);

  // «Ver mi tablero» solo si la persona puede abrir esa pantalla (los roles de campo ven el suyo, con sus propias cifras).
  const tableroVisible = !!inicio?.tablero && menu.some((g) => g.modulos.some((m) => m.enabled && m.visibles.some((v) => v.code === inicio.tablero?.codigo)));
  const enAppCampo = useEnAppCampo();

  if (enAppCampo) {
    return (
      <InicioCampo
        nombre={me.user.name.split(" ")[0]}
        rol={inicio?.rol_principal ?? ""}
        tarjetas={inicio?.tarjetas ?? null}
        lista={inicio?.lista ?? null}
        primerPaso={inicio?.primer_paso ?? null}
      />
    );
  }

  const pct = alta ? Math.min(100, Math.max(0, Math.round(alta.progress.pct))) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Hola, {me.user.name.split(" ")[0]}</h2>
          <p className="text-sm text-muted">
            {me.tenant.name} · {me.user.role_name ?? me.user.role} · {total} {total === 1 ? "módulo disponible" : "módulos disponibles"}
          </p>
        </div>
        {inicio && tableroVisible && (
          <Link
            href={inicio.tablero?.url ?? "/inicio"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink shadow-xs hover:border-primary hover:text-primary"
          >
            <BarChart3 size={15} aria-hidden="true" />
            Ver mi tablero
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      <PrimerPaso paso={inicio?.primer_paso ?? null} />

      {/* Capa 1 · Mis indicadores */}
      <section aria-label="Mis indicadores" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {inicio ? (
          inicio.tarjetas.map((t, i) => {
            const pctMeta = t.meta && typeof t.valor === "number" && t.meta > 0
              ? Math.min(100, Math.round((t.valor / t.meta) * 100))
              : null;
            const detalle = pctMeta !== null
              ? `${t.detalle} · meta ${t.formato === "soles" ? soles(t.meta!) : numero(t.meta!)} (${pctMeta}%)`
              : t.detalle;
            return (
              <Link key={t.clave} href={t.url} className="block h-full text-left">
                <Cifra
                  titulo={t.titulo}
                  valor={formatearValor(t)}
                  detalle={detalle}
                  tono={t.tono}
                  icono={iconoDe(t)}
                  destacada={i === 0}
                />
              </Link>
            );
          })
        ) : (
          [0, 1, 2, 3].map((n) => (
            <div key={n} className="h-[108px] animate-pulse rounded-xl border border-line bg-surface" />
          ))
        )}
      </section>

      {/* Aviso de configuración inicial (ONB) */}
      {alta && (
        <section className="rounded-xl border border-primary/30 bg-surface p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                <Rocket size={18} aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="text-[15px] font-semibold text-ink">
                  Completa la configuración inicial de {alta.run.tenant_name}
                </h3>
                <p className="text-[13px] text-muted">
                  Llevas <b>{alta.progress.done} de {alta.progress.req}</b> pasos obligatorios ({porcentaje(pct, 0)}).
                  {alta.progress.next_step && (
                    <> Siguiente paso recomendado: <b>{alta.progress.next_step.name}</b>.</>
                  )}
                </p>
                <div className="mt-1.5 h-2 w-full max-w-xs overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={alta.progress.next_step?.url ?? "/m/onb/onb-02"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-medium text-white shadow-sm hover:opacity-95"
              >
                {alta.progress.next_step ? `Continuar: ${alta.progress.next_step.name}` : "Ir a Alta de empresas"}
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/m/onb/onb-02"
                className="inline-flex items-center rounded-lg border border-line bg-surface px-3 py-2 text-[13px] font-medium text-ink hover:bg-surface-2"
              >
                Ver lista de pasos
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Capa 2 · Lo de todos los días */}
      {delDia.length > 0 && (
        <section className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink">Lo de todos los días</h3>
            <span className="text-xs text-muted">{delDia.length} accesos directos de tu puesto</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {delDia.map((p) => (
              <Link
                key={p.code}
                href={p.href}
                className="flex items-start justify-between gap-2 rounded-lg border border-line bg-bg px-3.5 py-3 transition-colors hover:border-primary"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-[14px] font-semibold text-ink">{p.label}</p>
                  <p className="truncate text-xs text-muted">{p.modulo}</p>
                </div>
                {p.fijada ? (
                  <Star size={14} className="mt-0.5 shrink-0 fill-warn text-warn" aria-label="Fijada" />
                ) : (
                  <ArrowRight size={14} className="mt-1 shrink-0 text-muted" aria-hidden="true" />
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Capa 3 · Todos mis módulos (plegable con un clic) */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={() => setTodosAbiertos((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-left shadow-xs hover:border-primary"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            {todosAbiertos ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            Todos mis módulos ({total})
          </span>
          <span className="text-xs text-muted">{todosAbiertos ? "Ocultar directorio" : "Ver directorio completo"}</span>
        </button>

        {todosAbiertos && (
          <div className="space-y-4">
            {menu.map((g) => (
              <section key={g.name} className="rounded-xl border border-line bg-surface p-4 shadow-card">
                <h2 className="mb-3 text-sm font-semibold">{g.name}</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {g.modulos.map((m) => (
                    <Link
                      key={m.code}
                      href={m.enabled ? rutaPantalla(m.code, m.visibles[0].code) : `/m/${m.code.toLowerCase()}`}
                      className="grid gap-1 rounded-lg border border-line bg-bg px-3.5 py-3 hover:border-primary"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display font-semibold">{m.name}</p>
                        {!m.enabled && <span className="shrink-0 rounded-full bg-warn-soft px-2 text-[11px] text-warn">Apagado</span>}
                      </div>
                      <p className="text-xs text-muted">{m.visibles.length} pantallas</p>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
