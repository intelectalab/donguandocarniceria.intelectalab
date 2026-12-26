"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, mensajeDe } from "./api";

import type { TemaMarca } from "./temaMarca";
import type { SesionSoporte } from "@/components/soporte/FranjaSoporte";
import type { AvisoSuscripcion } from "@/components/suscripcion/FranjaSuscripcion";
import type { DireccionPropia } from "@/components/layout/FranjaDireccion";
import { aplicarModo } from "./modoColor";
import { reglaDe } from "./reglasApi";
import { fijarUsuarioLocal } from "./usuarioLocal";

export type Accion = "C" | "L" | "E" | "A";

export type Me = {
  /** Pantallas que no existen en este ambiente (el simulador de integraciones en producción). */
  pantallas_ocultas?: string[];
  user: { id: string; name: string; email: string; role: string; default_brand_id: string | null; ui_theme_mode?: string | null; must_change_password: boolean; password_vencida?: boolean; menu_favs?: string[]; menu_corto?: boolean | null; role_name?: string };
  tenant: { id: string; name: string; short: string; plan: string; logo_url?: string | null };
  roles: string[];
  /** El nombre de cada rol, para mostrar; `roles` lleva los códigos. */
  role_names?: string[];
  permissions: string[];
  modules: { code: string; name: string; phase: number; enabled: boolean; actions: string }[];
  brands: { id: string; code: string; name: string; primary_color: string; logo_url: string | null }[];
  establishments: { id: string; code: string; name: string; short: string; has_counter: boolean }[];
  /** Colores (PLT-06): el de la empresa y el propio de cada marca. */
  themes?: { empresa: TemaMarca | null; brands: Record<string, TemaMarca> | TemaMarca[] };
  /** Sesión del soporte de GestionCarnica dentro de la empresa (OPS-06); null en una sesión normal. */
  soporte?: SesionSoporte | null;
  /** SUS-08: mora, solo lectura, cancelación o prueba por vencer; null si no hay nada que avisar. */
  suscripcion?: AvisoSuscripcion | null;
  /** La dirección propia de la empresa si se entró por la general; null si ya está en la suya o no tiene. */
  direccion?: DireccionPropia | null;
};

export type Sesion = {
  me: Me;
  /** Marca y local del selector superior ('ALL' = todas las que el usuario puede ver). */
  marca: string;
  local: string;
  setMarca: (id: string) => void;
  setLocal: (id: string) => void;
  /** Permiso especial de la spec: can('ped.discount.approve'). */
  can: (permiso: string) => boolean;
  /** Acceso al módulo: puede('PED', 'C'). Falso si el módulo está apagado para la empresa. */
  puede: (modulo: string, accion?: Accion) => boolean;
  /**
   * Si el rol puede usar una acción de la API, con la misma regla que la API (módulo, letra y permiso):
   * permite("POST", "/v1/cal/inspecciones"). Para ocultar el botón que la API rechazaría.
   */
  permite: (metodo: "POST" | "PUT" | "PATCH" | "DELETE", ruta: string) => boolean;
  recargar: () => Promise<void>;
};

/** Estado de la carga de /me, para el armazón (esqueleto, error y reintento). */
type Estado = { sesion: Sesion | null; cargando: boolean; error: string | null; reintentar: () => void };

const Ctx = createContext<Estado | null>(null);

const leer = (k: string) => {
  if (typeof window === "undefined") return "ALL";
  try {
    return localStorage.getItem(k) ?? "ALL";
  } catch {
    return "ALL";
  }
};
const guardar = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};

export function SesionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  // En el servidor no hay localStorage: leer() devuelve "ALL" y nada de esto se pinta antes de /me.
  const [marca, setMarcaState] = useState(() => leer("gc-marca"));
  const [local, setLocalState] = useState(() => leer("gc-local"));

  const recargar = useCallback(async () => {
    try {
      setError(null);
      const datos = await api<Me>("/v1/me");
      fijarUsuarioLocal(datos.user.id);
      setMe(datos);
      // Preferencias de Mi cuenta (SEG-06): el modo de color guardado y, si en este navegador no se
      // eligió una marca, la marca por defecto.
      if (datos.user.ui_theme_mode) aplicarModo(datos.user.ui_theme_mode);
      let elegida: string | null = null;
      try { elegida = localStorage.getItem("gc-marca"); } catch {}
      if (!elegida && datos.user.default_brand_id && datos.brands.some((b) => b.id === datos.user.default_brand_id)) {
        setMarcaState(datos.user.default_brand_id);
      }
    } catch (e) {
      setError(mensajeDe(e, "No se pudo cargar tu sesión."));
    }
  }, []);

  useEffect(() => {
    // La carga de /me actualiza el estado cuando responde la API (no de forma síncrona).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recargar();
  }, [recargar, intento]);

  const sesion = useMemo<Sesion | null>(() => {
    if (!me) return null;
    const mods = new Map(me.modules.map((m) => [m.code, m]));
    const can = (p: string) => me.permissions.includes("*") || me.permissions.includes(p);
    const puede = (code: string, accion: Accion = "L") => {
      const m = mods.get(code);
      return Boolean(m?.enabled && m.actions.includes(accion));
    };
    // Una marca o local guardado que ya no está en el alcance vuelve a "todas".
    const marcaOk = marca === "ALL" || me.brands.some((b) => b.id === marca) ? marca : "ALL";
    const localOk = local === "ALL" || me.establishments.some((e) => e.id === local) ? local : "ALL";
    return {
      me,
      marca: marcaOk,
      local: localOk,
      setMarca: (id) => (setMarcaState(id), guardar("gc-marca", id)),
      setLocal: (id) => (setLocalState(id), guardar("gc-local", id)),
      can,
      puede,
      permite: (metodo, ruta) => {
        const r = reglaDe(metodo, ruta);
        if (!r) return true;
        const [modulo, letra, permisos] = r;
        if (modulo && !puede(modulo, (letra ?? "L") as Accion)) return false;
        return !permisos.length || permisos.some(can);
      },
      recargar,
    };
  }, [me, marca, local, recargar]);

  const estado = useMemo<Estado>(
    () => ({ sesion, cargando: !me && !error, error, reintentar: () => setIntento((n) => n + 1) }),
    [sesion, me, error],
  );

  return <Ctx.Provider value={estado}>{children}</Ctx.Provider>;
}

/** Para el armazón: la sesión puede no haber cargado todavía. */
export function useEstadoSesion() {
  const e = useContext(Ctx);
  if (!e) throw new Error("useEstadoSesion fuera de SesionProvider");
  return e;
}

/** Para las pantallas: el armazón solo las monta con la sesión cargada. */
export function useSesion(): Sesion {
  const s = useEstadoSesion().sesion;
  if (!s) throw new Error("useSesion antes de cargar la sesión");
  return s;
}
