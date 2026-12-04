"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, FileEdit, Package, Rocket, TrendingUp } from "lucide-react";
import { Cifra } from "@/components/ui";
import { api } from "@/lib/api";
import { numero, porcentaje, soles } from "@/lib/formato";
import { menuDe, rutaPantalla } from "@/lib/modulos";
import { useSesion } from "@/lib/sesion";

type AltaInicio = {
  run: { status: string; tenant_name: string };
  progress: { pct: number; done: number; req: number; next_step: { name: string; url: string } | null };
};

type KpisInicio = {
  pedidos_hoy: number;
  por_preparar: number;
  en_ruta: number;
  borradores: number;
  ventas_mes_total: number;
  ventas_mes_pedidos: number;
  ticket_promedio: number;
  alertas: number;
};

/**
 * Inicio: los módulos del rol por grupo, en el mismo orden del menú, con las pantallas que ve.
 * Si la empresa aún tiene su alta inicial en curso, muestra un aviso para continuar la configuración.
 */
export default function Inicio() {
  const { me } = useSesion();
  const menu = menuDe(me.modules, me.roles, me.permissions, me.pantallas_ocultas);
  const total = menu.reduce((n, g) => n + g.modulos.length, 0);
  const tieneOnb = menu.some((g) => g.modulos.some((m) => m.code === "ONB" && m.enabled));
  const [alta, setAlta] = useState<AltaInicio | null>(null);
  const [kpis, setKpis] = useState<KpisInicio | null>(null);

  useEffect(() => {
    let vivo = true;
    api<KpisInicio>("/v1/me/inicio")
      .then((r) => {
        if (vivo) setKpis(r);
      })
      .catch(() => {});
    if (tieneOnb) {
      api<AltaInicio>("/v1/onb/pasos")
        .then((r) => {
          if (vivo && r.run.status === "IN_PROGRESS") setAlta(r);
        })
        .catch(() => {});
    }
    return () => {
      vivo = false;
    };
  }, [tieneOnb]);

  const pct = alta ? Math.min(100, Math.max(0, Math.round(alta.progress.pct))) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Hola, {me.user.name.split(" ")[0]}</h2>
        <p className="text-sm text-muted">{me.tenant.name} · {total} módulos disponibles para tu rol</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/m/ped/ped-01" className="block h-full text-left">
          <Cifra
            titulo="Pedidos para hoy"
            valor={kpis ? numero(kpis.pedidos_hoy) : "…"}
            detalle={kpis ? `${numero(kpis.por_preparar)} por preparar o despachar · ${numero(kpis.en_ruta)} en ruta` : ""}
            icono={Package}
          />
        </Link>
        <Link href="/m/ped/ped-01" className="block h-full text-left">
          <Cifra
            titulo="Borradores"
            valor={kpis ? numero(kpis.borradores) : "…"}
            detalle="no se confirman sin datos completos"
            tono={kpis && kpis.borradores > 0 ? "warn" : undefined}
            icono={FileEdit}
          />
        </Link>
        <Link href="/m/tab/tab-01" className="block h-full text-left">
          <Cifra
            titulo="Ventas entregadas del mes"
            valor={kpis ? soles(kpis.ventas_mes_total) : "…"}
            detalle={kpis ? `${numero(kpis.ventas_mes_pedidos)} pedidos · ticket ${soles(kpis.ticket_promedio)}` : ""}
            icono={TrendingUp}
          />
        </Link>
        <Link href="/notificaciones" className="block h-full text-left">
          <Cifra
            titulo="Alertas"
            valor={kpis ? numero(kpis.alertas) : "…"}
            detalle="pedidos, lotes, calidad, cobros"
            tono={kpis && kpis.alertas > 0 ? "warn" : undefined}
            icono={Bell}
          />
        </Link>
      </div>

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

      {menu.map((g) => (
        <section key={g.name} className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <h2 className="mb-3 text-sm font-semibold">{g.name}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {g.modulos.map((m) => (
              <Link key={m.code} href={m.enabled ? rutaPantalla(m.code, m.visibles[0].code) : `/m/${m.code.toLowerCase()}`}
                className="grid gap-1 rounded-lg border border-line bg-bg px-3.5 py-3 hover:border-primary">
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
  );
}
