"use client";

import { api } from "@/lib/api";

/**
 * Notificaciones push con Firebase: este navegador pide permiso, obtiene su token de Firebase y lo registra en la API.
 * La librería de Firebase se carga solo al activar (import dinámico), no en cada pantalla.
 */
type ConfigWeb = { apiKey: string; projectId: string; messagingSenderId: string; appId: string; vapidKey: string };

const CLAVE = "gc-push-token";

export function pushSoportado(): boolean {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}

export async function configPush(): Promise<ConfigWeb | null> {
  const r = await api<{ config: ConfigWeb | null }>("/v1/int/push/config");
  return r.config;
}

/** ¿Este navegador ya recibe los avisos? */
export function pushActivo(): boolean {
  return pushSoportado() && Notification.permission === "granted" && !!localStorage.getItem(CLAVE);
}

async function token(cfg: ConfigWeb): Promise<string> {
  const [{ initializeApp, getApps }, { getMessaging, getToken }] = await Promise.all([import("firebase/app"), import("firebase/messaging")]);
  const app = getApps()[0] ?? initializeApp({ apiKey: cfg.apiKey, projectId: cfg.projectId, messagingSenderId: cfg.messagingSenderId, appId: cfg.appId });
  const registro = await navigator.serviceWorker.register("/aviso-sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  return getToken(getMessaging(app), { vapidKey: cfg.vapidKey, serviceWorkerRegistration: registro });
}

/** Activa los avisos en este navegador. Devuelve un mensaje de error en palabras, o null si quedó activo. */
export async function activarPush(): Promise<string | null> {
  if (!pushSoportado()) return "Este navegador no recibe notificaciones.";
  const cfg = await configPush();
  if (!cfg) return "Las notificaciones en el celular todavía no están conectadas en esta empresa.";
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") return "No diste permiso de notificaciones a este navegador. Puedes darlo en la configuración del sitio.";
  const t = await token(cfg);
  if (!t) return "Firebase no dio el token de este navegador.";
  await api("/v1/int/push/dispositivos", { method: "POST", body: { token: t } });
  localStorage.setItem(CLAVE, t);
  return null;
}

/** Deja de recibir avisos en este navegador. */
export async function desactivarPush(): Promise<void> {
  const t = localStorage.getItem(CLAVE);
  if (t) await api("/v1/int/push/dispositivos/quitar", { method: "POST", body: { token: t } });
  localStorage.removeItem(CLAVE);
}
