"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CreditCard, KeyRound, LifeBuoy, LogOut, Menu, Moon, RotateCcw, Sun, User as UserIcon } from "lucide-react";
import GlobalSearch, { type SearchScreen } from "./GlobalSearch";
import ChangePasswordModal from "./ChangePasswordModal";
import { api } from "@/lib/api";
import NotificationBell from "./NotificationBell";
import { iniciales } from "@/lib/empresa";
import ContextSelectors from "./ContextSelectors";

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

export default function Header({ open, onToggle, user, onLogout, tenantName, screens, ready, modulosDelDia = [], soporte, suscripcion }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const hoy = useHoy();
  const [changingPassword, setChangingPassword] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const userName = user?.name ?? "Usuario";
  const userRole = user?.role ?? "";
  const avatar = (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-primary-ink">
      {iniciales(userName)}
    </span>
  );

  // Cerrar el menú al hacer clic fuera o con Escape.
  useEffect(() => {
    const onDown = (event: MouseEvent) => dropdownRef.current && !dropdownRef.current.contains(event.target as Node) && setMenuOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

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

  const menuItem = "flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] text-ink transition-colors hover:bg-surface-2";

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

        {ready && <NotificationBell className={ICON_BUTTON} modulosDelDia={modulosDelDia} />}

        <button type="button" onClick={toggleTheme} aria-label="Cambiar tema" title="Cambiar tema claro u oscuro" className={ICON_BUTTON}>
          <Moon size={17} className="theme-moon-icon" />
          <Sun size={17} className="theme-sun-icon" />
        </button>

        {ready && (
          <div className="relative" ref={dropdownRef}>
            <button onClick={() => setMenuOpen((v) => !v)} aria-haspopup="true" aria-expanded={menuOpen}
              title="Mi cuenta"
              className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface p-[3px] transition-colors hover:bg-surface-2 md:pr-3.5">
              {avatar}
              <span className="hidden min-w-0 text-left md:grid">
                <strong className="max-w-[180px] truncate text-[13px] leading-tight font-semibold text-ink">{userName}</strong>
                <small className="max-w-[180px] truncate text-[11.5px] leading-tight text-muted">{userRole}</small>
              </span>
            </button>

            {menuOpen && (
              <div role="menu" className="absolute top-[calc(100%+8px)] right-0 z-[110] w-[290px] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_20px_50px_rgba(40,8,18,0.28)]">
                <div className="flex items-center gap-3 border-b border-line bg-surface-2 p-3.5">
                  {avatar}
                  <div className="min-w-0">
                    <strong className="block truncate text-[13px] font-semibold text-ink">{userName}</strong>
                    <small className="block truncate text-[11.5px] text-muted">{user?.email}</small>
                    <small className="block truncate text-[11.5px] text-muted">{tenantName ? `${tenantName} · ${userRole}` : userRole}</small>
                  </div>
                </div>
                <Link href="/perfil" role="menuitem" onClick={() => setMenuOpen(false)} className={menuItem}>
                  <UserIcon size={16} className="shrink-0" />
                  Mi perfil y seguridad
                </Link>
                {soporte && (
                  <Link href="/soporte" role="menuitem" onClick={() => setMenuOpen(false)} className={menuItem}>
                    <LifeBuoy size={16} className="shrink-0" />
                    Ayuda y soporte
                  </Link>
                )}
                {suscripcion && (
                  <Link href="/suscripcion" role="menuitem" onClick={() => setMenuOpen(false)} className={menuItem}>
                    <CreditCard size={16} className="shrink-0" />
                    Mi suscripción
                  </Link>
                )}
                <button role="menuitem" onClick={() => { setMenuOpen(false); setChangingPassword(true); }} className={menuItem}>
                  <KeyRound size={16} className="shrink-0" />
                  Cambiar contraseña
                </button>
                {/* Cierra esta sesión y vuelve al ingreso para entrar con otra cuenta. */}
                <button role="menuitem" onClick={() => { setMenuOpen(false); onLogout(); }} className={menuItem}>
                  <RotateCcw size={16} className="shrink-0" />
                  Cambiar de cuenta
                </button>
                <button role="menuitem" onClick={() => { setMenuOpen(false); onLogout(); }}
                  className="flex w-full cursor-pointer items-center gap-2.5 border-t border-line px-3.5 py-2.5 text-left text-[13px] text-bad transition-colors hover:bg-surface-2">
                  <LogOut size={16} className="shrink-0" />
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
    </header>
  );
}
