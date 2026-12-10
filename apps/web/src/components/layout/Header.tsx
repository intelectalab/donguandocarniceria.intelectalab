"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { abrirAyuda } from "@/modulos/ayu/componentes";
import { CircleHelp, CreditCard, KeyRound, LifeBuoy, LogOut, Menu, Moon, RotateCcw, Sun, User as UserIcon, DatabaseBackup } from "lucide-react";
import GlobalSearch, { type SearchScreen } from "./GlobalSearch";
import ChangePasswordModal from "./ChangePasswordModal";
import { api } from "@/lib/api";
import NotificationBell from "./NotificationBell";
import EscanearGlobal from "./EscanearGlobal";
import { BotonInstalar } from "./RegistrarApp";
import { iniciales } from "@/lib/empresa";
import ContextSelectors from "./ContextSelectors";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { DetailList } from "@/components/ui/display";
import { useEstadoSesion } from "@/lib/sesion";

export type UserProfile = { name: string; email?: string; role?: string };

type HeaderProps = {
  open: boolean;
  currentSection: string;
  /** Migas después de la empresa: grupo y módulo de la pantalla actual. */
  crumbs?: string[];
  onToggle: () => void;
  user?: UserProfile | null;
  onLogout: () => void;
  tenantName?: string;
  screens: SearchScreen[];
  /** Sin sesión todavía: sin buscador, campana ni menú. */
  ready: boolean;
  /** Módulos del día a día de la persona (los de su menú corto), para las notificaciones importantes. */
  modulosDelDia?: string[];
  /** Puede abrir o ver tickets de soporte: muestra «Ayuda y soporte» en su menú. */
  soporte?: boolean;
  /** Puede ver su suscripción: muestra «Mi suscripción» en su menú. */
  suscripcion?: boolean;
  /** Pide la copia completa o aprueba exportaciones: muestra «Respaldos y exportaciones». */
  respaldos?: boolean;
};

// Botón de ícono de la barra, como el prototipo 2.5: cuadrado con borde, sobre la superficie.
const ICON_BUTTON =
  "relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-line bg-surface text-ink transition-colors hover:bg-surface-2 active:scale-95";

/** Fecha de hoy en Lima (dd/mm/aaaa), calculada en el navegador para no desfasar con el servidor. */
const sinCambios = () => () => {};
const fechaLima = () => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
function useHoy() {
  return useSyncExternalStore(sinCambios, fechaLima, () => "");
}

export default function Header({ open, onToggle, user, onLogout, tenantName, screens, ready, modulosDelDia = [], soporte, suscripcion, respaldos }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const hoy = useHoy();
  const [changingPassword, setChangingPassword] = useState(false);
  const { sesion } = useEstadoSesion();
  const marcas = sesion?.me.brands.map((b) => b.name) ?? [];
  const locales = sesion?.me.establishments.map((e) => e.name) ?? [];

  const userName = user?.name ?? "Usuario";
  const userRole = user?.role ?? "";
  const avatar = (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-primary-ink">
      {iniciales(userName)}
    </span>
  );

  function toggleTheme() {
    const actual = document.documentElement.dataset.theme
      ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const nuevo = actual === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nuevo;
    try {
      localStorage.setItem("aycha-tema", nuevo);
    } catch {}
    // También en la cuenta (SEG-06), para que el modo siga a la persona en otros equipos.
    api("/v1/seg/mi-cuenta/preferencias", { method: "PUT", body: { ui_theme_mode: nuevo === "dark" ? "DARK" : "LIGHT" } }).catch(() => {});
  }

  const menuItem = "flex w-full cursor-pointer items-center gap-2.5 border-b border-line px-3.5 py-3 text-left text-[13.5px] text-ink transition-colors last:border-b-0 hover:bg-surface-2";

  return (
    <header className="sticky top-0 z-[100] flex h-[60px] w-full shrink-0 items-center gap-3 border-b border-line bg-surface px-3 sm:px-4">
      <button onClick={onToggle} aria-label={open ? "Cerrar menú" : "Abrir menú"} className={ICON_BUTTON}>
        <Menu size={19} />
      </button>

      {/* Contexto como el prototipo 2.5: empresa, marca y local con su rótulo arriba (en pantallas angostas van en el menú). */}
      <div className="mr-auto flex min-w-0 items-center gap-5 overflow-x-auto [scrollbar-width:none]">
        <div className="hidden min-w-0 shrink-0 lg:block">
          <span className="block text-[10px] leading-tight tracking-[.08em] text-muted uppercase">Empresa</span>
          <span className="block max-w-[200px] truncate text-[14px] leading-tight font-semibold text-ink">{tenantName ?? "GestionCarnica"}</span>
        </div>
        {ready && <div className="hidden items-center gap-5 lg:flex"><ContextSelectors variant="header" /></div>}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {hoy && <span className="hidden rounded-md border border-dashed border-line px-2 py-[3px] font-mono text-[11.5px] whitespace-nowrap text-muted xl:inline">Hoy: {hoy}</span>}

        {ready && <GlobalSearch screens={screens} />}

        {ready && <BotonInstalar className={ICON_BUTTON} />}

        {ready && <EscanearGlobal className={ICON_BUTTON} />}

        {ready && <NotificationBell className={ICON_BUTTON} modulosDelDia={modulosDelDia} />}

        {ready && (
          <button type="button" onClick={() => abrirAyuda()} aria-label="Manual de uso y autoayuda" title="Ayuda de esta pantalla" className={ICON_BUTTON}>
            <CircleHelp size={18} />
          </button>
        )}

        <button type="button" onClick={toggleTheme} aria-label="Cambiar tema" title="Cambiar tema claro u oscuro" className={ICON_BUTTON}>
          <Moon size={17} className="theme-moon-icon" />
          <Sun size={17} className="theme-sun-icon" />
        </button>

        {ready && (
          <button onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen} title="Mi cuenta"
            className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface p-[3px] transition-colors hover:bg-surface-2 md:pr-3.5">
            {avatar}
            <span className="hidden min-w-0 text-left md:grid">
              <strong className="max-w-[180px] truncate text-[13px] leading-tight font-semibold text-ink">{userName}</strong>
              <small className="max-w-[180px] truncate text-[11.5px] leading-tight text-muted">{userRole}</small>
            </span>
          </button>
        )}
      </div>

      {/* Mi sesión: panel que entra por la derecha, como el prototipo 2.5. */}
      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="Mi sesión" size="sm"
        footer={<Button variant="danger" icon={LogOut} onClick={() => { setMenuOpen(false); onLogout(); }}>Cerrar sesión</Button>}>
        <div className="grid gap-5">
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-primary-ink">{iniciales(userName)}</span>
            <div className="min-w-0">
              <strong className="block truncate text-[15px] font-semibold text-ink">{userName}</strong>
              <small className="block truncate text-[12.5px] text-muted">{userRole}</small>
            </div>
          </div>
          <DetailList items={[
            { label: "Correo", value: user?.email },
            { label: "Rol", value: userRole },
            { label: "Empresa", value: tenantName },
            { label: "Marcas", value: marcas.length ? marcas.join(", ") : "Todas" },
            { label: "Locales", value: locales.length ? locales.join(", ") : "Todos" },
          ]} />
          <nav aria-label="Mi cuenta" className="grid overflow-hidden rounded-[10px] border border-line">
            <Link href="/perfil" onClick={() => setMenuOpen(false)} className={menuItem}>
              <UserIcon size={16} className="shrink-0" />
              Mi perfil y seguridad
            </Link>
            {soporte && (
              <Link href="/soporte" onClick={() => setMenuOpen(false)} className={menuItem}>
                <LifeBuoy size={16} className="shrink-0" />
                Ayuda y soporte
              </Link>
            )}
            {suscripcion && (
              <Link href="/suscripcion" onClick={() => setMenuOpen(false)} className={menuItem}>
                <CreditCard size={16} className="shrink-0" />
                Mi suscripción
              </Link>
            )}
            {respaldos && (
              <Link href="/respaldos" onClick={() => setMenuOpen(false)} className={menuItem}>
                <DatabaseBackup size={16} className="shrink-0" />
                Respaldos y exportaciones
              </Link>
            )}
            <button type="button" onClick={() => { setMenuOpen(false); setChangingPassword(true); }} className={menuItem}>
              <KeyRound size={16} className="shrink-0" />
              Cambiar contraseña
            </button>
            {/* Cierra esta sesión y vuelve al ingreso para entrar con otra cuenta. */}
            <button type="button" onClick={() => { setMenuOpen(false); onLogout(); }} className={menuItem}>
              <RotateCcw size={16} className="shrink-0" />
              Cambiar de cuenta
            </button>
          </nav>
        </div>
      </Modal>

      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
    </header>
  );
}
