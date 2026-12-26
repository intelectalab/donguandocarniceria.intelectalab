"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight, Banknote, BarChart3, Bell, Boxes, CircleHelp, Camera, ClipboardCheck, ClipboardList,
  Fuel, Home, KeyRound, LayoutGrid, Lock, LogOut, MapPin, MessageSquare, Package, Plus,
  Receipt, RotateCcw, Scale, Store, Truck, User, WifiOff,
  type LucideIcon,
} from "lucide-react";
import { Button, Modal, UiHost, toast } from "@/components/ui";
import { TuDia } from "@/components/inicio/TuDia";
import { diaDe } from "@/lib/tareas";
import { CrearPin } from "@/components/auth/CrearPin";
import ContextSelectors from "./ContextSelectors";
import { api } from "@/lib/api";
import { clearToken } from "@/lib/auth";
import { menuDe, rutaPantalla } from "@/lib/modulos";
import { borrarDispositivoPin, leerDispositivoPin } from "@/lib/pinDispositivo";
import { limpiarCacheOffline } from "@/modulos/del/comunes";
import { useEstadoSesion } from "@/lib/sesion";
import { aplicarTema, cssDeTema } from "@/lib/temaMarca";
import { abrirAyuda } from "@/modulos/ayu/componentes";
import { PanelAyuda } from "@/modulos/ayu/PanelAyuda";
import { PrimeraVisita } from "@/modulos/ayu/PrimeraVisita";

/** Los 6 puestos que trabajan desde el celular en el prototipo app-de-campo. */
export type RolCampo =
  | "REPARTIDOR"
  | "VENDEDORA"
  | "CAJERO"
  | "PREPARADOR"
  | "ALMACENERO"
  | "VISITADOR_CONSIGNACION";

const ROLES_CAMPO: RolCampo[] = [
  "REPARTIDOR",
  "VENDEDORA",
  "CAJERO",
  "PREPARADOR",
  "ALMACENERO",
  "VISITADOR_CONSIGNACION",
];

/** Roles de oficina/dirección: si el usuario tiene alguno, mantiene el armazón completo. */
const ROLES_OFICINA = new Set([
  "GERENTE",
  "ADMINISTRACION",
  "AUDITOR",
  "ADMIN_SISTEMA",
  "SUPERVISORA_VENTAS",
  "COORDINADOR_DELIVERY",
  "JEFE_PRODUCCION",
  "CALIDAD",
  "COMPRAS",
  "CONTADORA",
  "MARKETING",
  "RRHH",
  "PRACTICANTE_CONTABLE",
]);

const ROL_CAMPO_KEY = "gc-pwa-campo-rol";

export function rolCampoPrincipal(roles: string[]): RolCampo | null {
  if (!roles.length) return null;
  if (roles.some((r) => ROLES_OFICINA.has(r))) return null;
  for (const r of ROLES_CAMPO) {
    if (roles.includes(r)) return r;
  }
  return null;
}

/** Recuerda el último rol de campo en este dispositivo para evitar el parpadeo del armazón web al abrir la PWA. */
export function leerRolCampoGuardado(): RolCampo | null {
  if (typeof window === "undefined") return null;
  try {
    const v = localStorage.getItem(ROL_CAMPO_KEY);
    return v && (ROLES_CAMPO as string[]).includes(v) ? (v as RolCampo) : null;
  } catch {
    return null;
  }
}

export function guardarRolCampo(rol: RolCampo | null): void {
  if (typeof window === "undefined") return;
  try {
    if (rol) localStorage.setItem(ROL_CAMPO_KEY, rol);
    else localStorage.removeItem(ROL_CAMPO_KEY);
  } catch {}
}

function leerPwaInstalada(): boolean {
  if (typeof window === "undefined") return false;
  const navStandalone = Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return window.matchMedia("(display-mode: standalone)").matches || navStandalone;
}

function suscribirPwaInstalada(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener?.("change", cb);
  return () => mq.removeEventListener?.("change", cb);
}

/** Detecta de forma síncrona en cliente si la app está abierta como PWA instalada (sin parpadeo inicial). */
export function useEsPwaInstalada(): boolean {
  return useSyncExternalStore(suscribirPwaInstalada, leerPwaInstalada, () => false);
}

/** Pantalla de celular: menos de 768 px de ancho, el mismo corte que usa el diseño (md). */
const CONSULTA_CELULAR = "(max-width: 767.98px)";

function suscribirCelular(cb: () => void): () => void {
  const mq = window.matchMedia(CONSULTA_CELULAR);
  mq.addEventListener?.("change", cb);
  return () => mq.removeEventListener?.("change", cb);
}

/** ¿Se abre en una pantalla de celular? En el servidor no se sabe: responde que no. */
export function useEsCelular(): boolean {
  return useSyncExternalStore(suscribirCelular, () => window.matchMedia(CONSULTA_CELULAR).matches, () => false);
}

const AppCampoContext = createContext(false);
export const useEnAppCampo = () => useContext(AppCampoContext);

interface TabDef {
  id: string;
  label: string;
  href: string;
  code?: string;
  icon: LucideIcon;
  match: string[];
}

interface ExtraDef {
  label: string;
  href: string;
  code?: string;
  icon: LucideIcon;
}

const TABS_POR_ROL: Record<RolCampo, TabDef[]> = {
  REPARTIDOR: [
    { id: "entrega", label: "Mi entrega", href: "/m/del/del-05", code: "DEL-05", icon: MapPin, match: ["/m/del/del-05"] },
    { id: "ruta", label: "Mi ruta", href: "/m/del/del-04", code: "DEL-04", icon: Truck, match: ["/m/del/del-04"] },
  ],
  VENDEDORA: [
    { id: "inicio", label: "Inicio", href: "/inicio", icon: Home, match: ["/inicio"] },
    { id: "bandeja", label: "Bandeja", href: "/m/crm/crm-01", code: "CRM-01", icon: MessageSquare, match: ["/m/crm/crm-01"] },
    { id: "pedido", label: "Pedido", href: "/m/ped/ped-02", code: "PED-02", icon: Plus, match: ["/m/ped/ped-02"] },
    { id: "clientes", label: "Clientes", href: "/m/cli/cli-01", code: "CLI-01", icon: User, match: ["/m/cli/cli-01", "/m/cli/cli-02"] },
  ],
  CAJERO: [
    { id: "turno", label: "Mi turno", href: "/inicio", icon: Home, match: ["/inicio"] },
    { id: "mostrador", label: "Mostrador", href: "/m/pos/pos-02", code: "POS-02", icon: Scale, match: ["/m/pos/pos-02"] },
    { id: "boletas", label: "Boletas", href: "/m/pos/pos-10", code: "POS-10", icon: Receipt, match: ["/m/pos/pos-10"] },
  ],
  PREPARADOR: [
    { id: "tareas", label: "Mis tareas", href: "/inicio", icon: ClipboardCheck, match: ["/inicio"] },
    { id: "preparar", label: "Preparar", href: "/m/pre/pre-04", code: "PRE-04", icon: Package, match: ["/m/pre/pre-04", "/m/pre/pre-05"] },
  ],
  ALMACENERO: [
    { id: "inicio", label: "Inicio", href: "/inicio", icon: Home, match: ["/inicio"] },
    { id: "lotes", label: "Lotes", href: "/m/alm/alm-11", code: "ALM-11", icon: Package, match: ["/m/alm/alm-11", "/m/alm/alm-05"] },
    { id: "recep", label: "Recepciones", href: "/m/alm/alm-04", code: "ALM-04", icon: Truck, match: ["/m/alm/alm-04", "/m/com/com-06"] },
  ],
  VISITADOR_CONSIGNACION: [
    { id: "visitas", label: "Mis visitas", href: "/inicio", icon: MapPin, match: ["/inicio"] },
    { id: "puntos", label: "Puntos", href: "/m/csg/csg-09", code: "CSG-09", icon: Store, match: ["/m/csg/csg-09", "/m/csg/csg-10", "/m/csg/csg-11", "/m/csg/csg-12"] },
  ],
};

const EXTRAS_POR_ROL: Record<RolCampo, ExtraDef[]> = {
  REPARTIDOR: [
    { label: "Gastos de la ruta", href: "/m/del/del-17", code: "DEL-17", icon: Fuel },
    { label: "Escribir a control", href: "/m/del/del-21", code: "DEL-21", icon: MessageSquare },
    { label: "Entregar el dinero", href: "/m/del/del-06", code: "DEL-06", icon: Banknote },
    { label: "Mi tablero", href: "/m/tab/tab-04", code: "TAB-04", icon: BarChart3 },
  ],
  VENDEDORA: [
    { label: "Pedidos", href: "/m/ped/ped-01", code: "PED-01", icon: ClipboardList },
    { label: "Seguimiento (Leads)", href: "/m/crm/crm-05", code: "CRM-05", icon: MessageSquare },
    { label: "Mi tablero", href: "/m/tab/tab-02", code: "TAB-02", icon: BarChart3 },
  ],
  CAJERO: [
    { label: "Abrir turno", href: "/m/pos/pos-01", code: "POS-01", icon: Banknote },
    { label: "Cerrar turno", href: "/m/pos/pos-07", code: "POS-07", icon: Banknote },
    { label: "Pedidos por recoger", href: "/m/pos/pos-12", code: "POS-12", icon: Package },
    { label: "Clientes", href: "/m/cli/cli-01", code: "CLI-01", icon: User },
    { label: "Mi tablero", href: "/m/tab/tab-02", code: "TAB-02", icon: BarChart3 },
  ],
  PREPARADOR: [
    { label: "Tablero de preparación", href: "/m/pre/pre-11", code: "PRE-11", icon: ClipboardList },
    { label: "Lista por pedido", href: "/m/pre/pre-03", code: "PRE-03", icon: ClipboardList },
    { label: "Pesado", href: "/m/pre/pre-05", code: "PRE-05", icon: Scale },
    { label: "Verificación", href: "/m/pre/pre-07", code: "PRE-07", icon: ClipboardCheck },
    { label: "Mi tablero", href: "/m/tab/tab-05", code: "TAB-05", icon: BarChart3 },
  ],
  ALMACENERO: [
    { label: "Stock", href: "/m/alm/alm-02", code: "ALM-02", icon: Boxes },
    { label: "Recepción de compras", href: "/m/com/com-06", code: "COM-06", icon: Truck },
    { label: "Transferencias", href: "/m/alm/alm-07", code: "ALM-07", icon: ArrowLeftRight },
    { label: "Conteos", href: "/m/alm/alm-08", code: "ALM-08", icon: ClipboardCheck },
    { label: "Preparación", href: "/m/pre/pre-11", code: "PRE-11", icon: Package },
    { label: "Tablero de mi local", href: "/m/tab/tab-05", code: "TAB-05", icon: BarChart3 },
  ],
  VISITADOR_CONSIGNACION: [
    { label: "Plan de visitas", href: "/m/csg/csg-08", code: "CSG-08", icon: MapPin },
    { label: "Conteo en punto", href: "/m/csg/csg-09", code: "CSG-09", icon: ClipboardCheck },
    { label: "Retiros y devoluciones", href: "/m/csg/csg-10", code: "CSG-10", icon: RotateCcw },
    { label: "Fotos y equipo", href: "/m/csg/csg-11", code: "CSG-11", icon: Camera },
    { label: "Reposición sugerida", href: "/m/csg/csg-12", code: "CSG-12", icon: Package },
    { label: "Mi tablero", href: "/m/csg/csg-16", code: "CSG-16", icon: BarChart3 },
  ],
};

const HOME_INICIAL: Partial<Record<RolCampo, { href: string; code: string }>> = {
  REPARTIDOR: { href: "/m/del/del-05", code: "DEL-05" },
};

const NOMBRE_ROL: Record<RolCampo, string> = {
  REPARTIDOR: "Repartidor",
  VENDEDORA: "Vendedora",
  CAJERO: "Cajero",
  PREPARADOR: "Preparador",
  ALMACENERO: "Almacenero",
  VISITADOR_CONSIGNACION: "Consignación",
};

const TAB_INICIO_RESPALDO: TabDef = { id: "inicio", label: "Inicio", href: "/inicio", icon: Home, match: ["/inicio"] };

/**
 * Armazón exclusivo de la App de Campo (PWA instalada) para los 6 roles operativos.
 * Replica el prototipo app-de-campo: sin sidebar ni cabecera de escritorio, solo topbar,
 * franja de contexto/señal y barra de pestañas inferior fija.
 */
export default function AppCampoShell({ rol, children }: { rol: RolCampo; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { sesion, error, reintentar } = useEstadoSesion();
  const [enLinea, setEnLinea] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [masAbierto, setMasAbierto] = useState(false);
  const [cuentaAbierta, setCuentaAbierta] = useState(false);
  const [modalPin, setModalPin] = useState(false);
  const [tienePin, setTienePin] = useState(() => Boolean(leerDispositivoPin()));
  const [sinLeer, setSinLeer] = useState(0);

  // Contraseña vencida: obliga a ir a /perfil igual que AppShell.
  const debeCambiarClave = Boolean(sesion?.me.user.must_change_password) && pathname !== "/perfil";
  useEffect(() => {
    if (debeCambiarClave) router.replace("/perfil");
  }, [debeCambiarClave, router]);

  // Pantallas permitidas para filtrar pestañas y "Más" según módulos activos y permisos reales del usuario.
  const codigosVisibles = useMemo(() => {
    if (!sesion) return null;
    const menu = menuDe(sesion.me.modules, sesion.me.roles, sesion.me.permissions, sesion.me.pantallas_ocultas);
    const set = new Set<string>();
    for (const g of menu) for (const m of g.modulos) if (m.enabled) for (const p of m.visibles) set.add(p.code);
    return set;
  }, [sesion]);

  // Si un rol cuya pantalla inicial no es /inicio abre la PWA en /inicio, llevarlo directo a su pantalla principal (si el módulo está activo).
  const destinoInicial = HOME_INICIAL[rol];
  useEffect(() => {
    if (!debeCambiarClave && destinoInicial && pathname === "/inicio" && codigosVisibles?.has(destinoInicial.code)) {
      router.replace(destinoInicial.href);
    }
  }, [debeCambiarClave, destinoInicial, pathname, codigosVisibles, router]);

  // Tema de colores de la empresa/marca.
  const temas = sesion?.me.themes;
  const marcaActual = sesion?.marca;
  useEffect(() => {
    if (!temas) return;
    const propias = Array.isArray(temas.brands) ? {} : temas.brands;
    const tema = (marcaActual && marcaActual !== "ALL" ? propias[marcaActual] : undefined) ?? temas.empresa;
    aplicarTema(cssDeTema(tema));
  }, [temas, marcaActual]);

  // Estado de conexión en vivo.
  useEffect(() => {
    const on = () => setEnLinea(true);
    const off = () => setEnLinea(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // Contador ligero de avisos sin leer para el punto dorado en la campana.
  useEffect(() => {
    if (!sesion || !enLinea) return;
    let vivo = true;
    api<{ cifras?: { sin_leer?: number } }>("/v1/int/notificaciones?scope=mine&per_page=1")
      .then((r) => { if (vivo && typeof r?.cifras?.sin_leer === "number") setSinLeer(r.cifras.sin_leer); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [sesion, enLinea, pathname]);

  const tabs = useMemo(() => {
    const base = TABS_POR_ROL[rol];
    if (!codigosVisibles) return base;
    const filtradas = base.filter((t) => !t.code || codigosVisibles.has(t.code));
    return filtradas.length ? filtradas : [TAB_INICIO_RESPALDO];
  }, [rol, codigosVisibles]);

  const extras = useMemo(
    () => EXTRAS_POR_ROL[rol].filter((e) => !e.code || !codigosVisibles || codigosVisibles.has(e.code)),
    [rol, codigosVisibles],
  );

  const enAlgunaTab = tabs.some((t) => t.match.some((m) => pathname === m || pathname.startsWith(`${m}/`)));

  const nombreEmpresa = sesion?.me.tenant.short || sesion?.me.tenant.name || "GestionCarnica";
  const localActual = sesion?.me.establishments.find((l) => l.id === sesion.local)?.name
    ?? (sesion?.local === "ALL" && (sesion?.me.establishments.length ?? 0) > 1 ? "Todos los locales" : sesion?.me.establishments[0]?.name)
    ?? null;
  const puedeCambiarContexto = Boolean(
    sesion && (sesion.me.brands.length > 1 || sesion.me.establishments.length > 1),
  );

  function pinListo() {
    setTienePin(true);
    setModalPin(false);
    toast.ok("PIN de 4 dígitos activado en este teléfono.");
  }

  async function bloquearConPin() {
    if (!leerDispositivoPin()) {
      setMasAbierto(false);
      setModalPin(true);
      toast.info("Crea primero tu PIN de 4 dígitos para poder bloquear y volver rápido.");
      return;
    }
    await api("/v1/auth/logout", { method: "POST" }).catch(() => {});
    clearToken();
    router.replace("/login");
  }

  async function cerrarEnEsteTelefono() {
    const d = leerDispositivoPin();
    await api("/v1/auth/pin/olvidar", { method: "POST", body: { device_token: d?.device_token ?? null } }).catch(() => {});
    borrarDispositivoPin();
    guardarRolCampo(null);
    limpiarCacheOffline();
    clearToken();
    router.replace("/login");
  }

  // Verificar si una ruta de módulo está bloqueada para el usuario (igual que AppShell).
  const matchModulo = pathname.match(/^\/m\/([a-z0-9]+)/i);
  const codigoModulo = matchModulo ? matchModulo[1].toUpperCase() : null;
  const moduloActual = codigoModulo ? sesion?.me.modules.find((m) => m.code === codigoModulo) : null;
  const sinAccesoModulo = Boolean(sesion && codigoModulo && moduloActual && (!moduloActual.enabled || !moduloActual.actions));

  return (
    <AppCampoContext.Provider value={true}>
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-bg">
        {/* Topbar vino del prototipo app-de-campo */}
        <header
          className="flex shrink-0 items-center gap-1 bg-primary pr-2 pl-5 pb-2 text-primary-ink"
          style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 11px)" }}
        >
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block truncate text-[17px] font-semibold">{nombreEmpresa}</b>
            <span className="block truncate text-[14px] opacity-85">{localActual ?? NOMBRE_ROL[rol]}</span>
          </span>
          <Link
            href="/notificaciones"
            aria-label="Avisos"
            className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-primary-ink/95 hover:bg-white/10"
          >
            <Bell size={19} aria-hidden="true" />
            {sinLeer > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FDBA45]" aria-hidden="true" />
            )}
          </Link>
          {sesion && !debeCambiarClave && (
            <button
              type="button"
              onClick={() => abrirAyuda()}
              aria-label="Ayuda: cómo se usa esta pantalla"
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-[16px] font-semibold text-primary-ink hover:bg-white/10"
            >
              <CircleHelp size={19} aria-hidden="true" /> Ayuda
            </button>
          )}
          <button
            type="button"
            onClick={() => setCuentaAbierta(true)}
            aria-label="Mi cuenta"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md text-primary-ink/95 hover:bg-white/10"
          >
            <User size={19} aria-hidden="true" />
          </button>
        </header>

        {!enLinea && (
          <p role="status" className="flex shrink-0 items-center gap-2 bg-bad-soft px-5 py-2 text-[15px] font-semibold text-bad">
            <WifiOff size={16} aria-hidden="true" /> Sin señal
          </p>
        )}

        {/* Área principal desplazable (sin sidebar ni migas de escritorio) */}
        <main className="relative min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5 pb-6">
          {error ? (
            <div className="rounded-xl border border-line bg-surface p-6 text-center shadow-card">
              <p className="font-semibold text-ink">No se pudo cargar tu sesión</p>
              <p className="mt-1 text-[13px] text-muted">{error}</p>
              <Button className="mt-4" variant="primary" onClick={reintentar}>Reintentar</Button>
            </div>
          ) : !sesion || debeCambiarClave ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => <div key={n} className="h-24 animate-pulse rounded-xl bg-surface-2" />)}
            </div>
          ) : sinAccesoModulo ? (
            <div className="rounded-xl border border-line bg-surface p-6 text-center shadow-card">
              <Lock size={26} className="mx-auto mb-2 text-muted" aria-hidden="true" />
              <p className="font-semibold text-ink">Pantalla no disponible para tu puesto</p>
              <Link
                href={tabs[0]?.href ?? "/inicio"}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-primary px-4 text-[13.5px] font-semibold text-primary-ink"
              >
                Volver a {tabs[0]?.label ?? "Inicio"}
              </Link>
            </div>
          ) : (
            <><PrimeraVisita />{children}</>
          )}
        </main>
        {sesion && !debeCambiarClave && <PanelAyuda />}

        {/* Barra inferior fija de pestañas (tabbar del prototipo) */}
        <nav
          aria-label="Navegación principal"
          className="flex shrink-0 border-t border-line bg-surface px-1 print:hidden"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 4px)" }}
        >
          {tabs.map((t) => {
            const activa = t.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
            const Icon = t.icon;
            return (
              <Link
                key={t.id}
                href={t.href}
                className={`flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 border-t-[3px] px-1 py-1.5 text-[14px] font-semibold ${
                  activa ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <Icon size={19} strokeWidth={activa ? 2.3 : 1.8} aria-hidden="true" />
                <span className="truncate">{t.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMasAbierto(true)}
            className={`flex min-h-[54px] flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 border-t-[3px] px-1 py-1.5 text-[14px] font-semibold ${
              !enAlgunaTab ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            <LayoutGrid size={19} strokeWidth={!enAlgunaTab ? 2.3 : 1.8} aria-hidden="true" />
            <span>Más</span>
          </button>
        </nav>

        {/* Modal "Más": solo pantallas del puesto + Avisos y Mi cuenta (fiel al prototipo sc.mas_rep / sc.mas) */}
        <Modal
          open={masAbierto}
          onClose={() => setMasAbierto(false)}
          title="Más"
          description={`${sesion?.me.user.name.split(" ")[0] ?? ""} · ${NOMBRE_ROL[rol]}`}
        >
          <div className="grid gap-2.5">
            {extras.map((e) => {
              const Icon = e.icon;
              return (
                <Link
                  key={e.href}
                  href={e.code ? rutaPantalla(e.code.split("-")[0], e.code) : e.href}
                  onClick={() => setMasAbierto(false)}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-center text-[15px] font-semibold text-ink shadow-xs transition-colors hover:border-primary"
                >
                  <Icon size={19} className="shrink-0 text-primary" aria-hidden="true" />
                  <span>{e.label}</span>
                </Link>
              );
            })}

            {/* El repartidor entra directo a su entrega y no pasa por el inicio: su guía va aquí. */}
            {rol === "REPARTIDOR" && sesion && masAbierto && (
              <div className="my-4">
                <TuDia campo onElegir={() => setMasAbierto(false)}
                  momentos={diaDe(menuDe(sesion.me.modules, sesion.me.roles, sesion.me.permissions, sesion.me.pantallas_ocultas), sesion.me.roles, sesion.me.user.menu_favs ?? [], rol)} />
              </div>
            )}

            <hr className="my-1 border-line" />

            <Link
              href="/notificaciones"
              onClick={() => setMasAbierto(false)}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-center text-[14.5px] font-semibold text-ink shadow-xs transition-colors hover:border-primary"
            >
              <Bell size={18} className="shrink-0 text-primary" aria-hidden="true" />
              <span>Avisos</span>
              {sinLeer > 0 && (
                <span className="rounded-lg bg-primary/15 px-2 py-0.5 text-[11.5px] font-bold text-primary">{sinLeer}</span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => { setMasAbierto(false); setCuentaAbierta(true); }}
              className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-center text-[14.5px] font-semibold text-ink shadow-xs transition-colors hover:border-primary"
            >
              <User size={18} className="shrink-0 text-primary" aria-hidden="true" />
              <span>Mi cuenta</span>
            </button>
          </div>
        </Modal>

        {/* Modal "Mi cuenta": Empresa, Local/Marca, Señal, PIN y Cerrar sesión (fiel al prototipo sc.cuenta) */}
        <Modal
          open={cuentaAbierta}
          onClose={() => setCuentaAbierta(false)}
          title="Mi cuenta"
          description={`${sesion?.me.user.name ?? ""} · ${NOMBRE_ROL[rol]}`}
        >
          <div className="grid gap-3">
            <div className="divide-y divide-line rounded-xl border border-line bg-surface px-4">
              <div className="py-2.5">
                <span className="block text-[12px] text-muted">Empresa</span>
                <span className="block text-[14px] font-semibold text-ink">{nombreEmpresa}</span>
              </div>
              <div className="py-2.5">
                <span className="block text-[12px] text-muted">Local</span>
                <span className="block text-[14px] font-semibold text-ink">{localActual ?? "—"}</span>
              </div>
              <div className="py-2.5">
                <span className="block text-[12px] text-muted">Señal</span>
                <span className={`block text-[14px] font-semibold ${enLinea ? "text-ok" : "text-bad"}`}>
                  {enLinea ? "Conectado" : "Sin señal · la app funciona igual"}
                </span>
              </div>
            </div>

            {puedeCambiarContexto && (
              <div className="rounded-xl border border-line bg-bg/70 p-3">
                <p className="mb-2 text-[11px] font-boldr text-muted">Cambiar marca o local</p>
                <div className="flex flex-wrap gap-2">
                  <ContextSelectors variant="header" />
                </div>
              </div>
            )}

            <div className="grid gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => { setCuentaAbierta(false); setModalPin(true); }}
                className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-center text-[14.5px] font-semibold text-ink shadow-xs transition-colors hover:border-primary"
              >
                <KeyRound size={18} className="shrink-0 text-primary" />
                <span>{tienePin ? "Cambiar PIN de 4 dígitos" : "Activar ingreso con PIN (4 dígitos)"}</span>
              </button>
              <button
                type="button"
                onClick={() => { setCuentaAbierta(false); void bloquearConPin(); }}
                className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-center text-[14.5px] font-semibold text-ink shadow-xs transition-colors hover:border-primary"
              >
                <Lock size={18} className="shrink-0 text-ink" />
                <span>Bloquear con PIN</span>
              </button>
              <button
                type="button"
                onClick={() => void cerrarEnEsteTelefono()}
                className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-bad/40 bg-bad-soft/40 px-4 text-center text-[14.5px] font-semibold text-bad shadow-xs transition-colors hover:bg-bad-soft"
              >
                <LogOut size={18} className="shrink-0" />
                <span>Cerrar sesión en este teléfono</span>
              </button>
            </div>
          </div>
        </Modal>

        <Modal
          open={modalPin}
          onClose={() => setModalPin(false)}
          title="PIN de acceso rápido"
          description="Elige 4 números para volver a entrar sin escribir tu contraseña."
        >
          <CrearPin key={modalPin ? "abierto" : "cerrado"} onListo={pinListo} />
        </Modal>

        <UiHost />
      </div>
    </AppCampoContext.Provider>
  );
}
