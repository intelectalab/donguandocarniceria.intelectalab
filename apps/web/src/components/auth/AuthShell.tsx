"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { legibleConBlanco, type Empresa } from "@/lib/empresa";
import { Logo } from "@/components/landing/Cabecera";

/** Estilos de formulario compartidos por las pantallas de ingreso. */
export const authLabel = "mb-1.5 block text-[16px] font-semibold text-ink";
export const authInput =
  "h-[54px] w-full rounded-lg border border-muted bg-surface px-3.5 pr-[46px] text-[17px] text-ink placeholder:text-muted/80 focus:border-primary focus:shadow-[0_0_0_1px_var(--primary)] focus:outline-none";
export const authInputIcon = "pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted";
export const authGhostButton =
  "flex h-11 w-full items-center justify-center rounded-lg text-[16px] font-medium text-muted hover:bg-surface-2 hover:text-ink";
export const authButton =
  "flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary text-[19px] font-bold text-primary-ink hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60";
export const authError = "rounded-lg border border-bad/40 bg-bad-soft px-3.5 py-3 text-[16px] text-bad";

const css = (rgb: number[]) => `rgb(${rgb.map(Math.round).join(" ")})`;

/** Logo de la empresa (solo de la propia API, data: o https) o, sin logo, su nombre. */
function Sello({ nombre, logo }: { nombre: string; logo: string | null | undefined }) {
  if (logo?.startsWith("/api/v1/tenant/logo") || logo?.startsWith("data:image/") || logo?.startsWith("https://")) {
    return (
      <span className="inline-grid h-14 max-w-[240px] place-items-center rounded-lg bg-white px-3 lg:h-[72px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo subido por la empresa. */}
        <img src={logo} alt={nombre} className="max-h-10 max-w-[210px] object-contain lg:max-h-14" />
      </span>
    );
  }
  return <strong className="block font-display text-[28px] leading-none font-extrabold lg:text-[36px]">{nombre}</strong>;
}

/**
 * Armazón de las pantallas de ingreso: a la izquierda el panel de color liso con el logo y una frase; a la derecha,
 * el formulario directo sobre la página. En celular el panel es una franja con el logo. Con dominio por empresa,
 * el panel lleva su logo, su color y sus marcas; en el ingreso general, la marca de GestionCarnica.
 */
export default function AuthShell({ title, subtitle, children, footer, empresa, pending = false, volver }: {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Enlace arriba del formulario, como en erp-saas («Volver al inicio»: la página pública). */
  volver?: { href: string; label: string };
  empresa: Empresa | null;
  /** Mientras se consulta la empresa: panel sin textos, para no mostrar otra marca un instante. */
  pending?: boolean;
}) {
  const deEmpresa = empresa?.general === false;
  // Fondo del panel de color liso, como el prototipo 2.5: el granate de la marca o, con dominio propio, el color
  // de la empresa oscurecido para que el texto blanco se lea.
  const fondo = deEmpresa && empresa?.primary_color ? css(legibleConBlanco(empresa.primary_color).map((v) => v * 0.75)) : "#6E1423";
  const nombre = deEmpresa ? (empresa.trade_name ?? empresa.short ?? empresa.name) : "GestionCarnica";
  const marcas = empresa?.brands ?? [];

  return (
    <div className="grid min-h-screen w-full grid-rows-[auto_1fr] bg-bg lg:grid-cols-2 lg:grid-rows-1">
      <aside className="flex flex-col justify-between gap-12 px-5 py-5 text-white sm:px-8 lg:px-14 lg:py-11" style={{ background: fondo }}>
        <div className="min-h-10">
          {!pending && (deEmpresa ? <Sello nombre={nombre} logo={empresa.logo_url} /> : <Logo fondo="oscuro" />)}
        </div>
        <p className="hidden font-display text-[clamp(52px,6.4vw,92px)] leading-[0.96] font-extrabold lg:block">Buen día. Empecemos por lo de hoy.</p>
        <div className="hidden text-[17px] text-white/80 lg:block">
          {!pending && marcas.length > 1 && <p className="mb-1">{marcas.map((b) => b.name).join(", ")}</p>}
          <p>© {new Date().getFullYear()} GestionCarnica, de Intelectalab</p>
        </div>
      </aside>

      <main className="flex flex-col items-center px-5 pt-8 pb-10 sm:px-7 lg:justify-center lg:py-14">
        <div className="w-full max-w-[420px]">
          {volver && (
            <Link href={volver.href} className="mb-7 inline-flex items-center gap-1.5 text-[16px] font-medium text-primary underline-offset-4 hover:underline">
              <ArrowLeft size={17} aria-hidden="true" />
              {volver.label}
            </Link>
          )}
          <h1 className="font-display text-[38px] leading-[1.05] font-extrabold text-ink lg:text-[46px]">{title}</h1>
          <p className="mt-2 text-[17px] text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
          {footer && <p className="mt-6 text-[17px] text-muted">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
