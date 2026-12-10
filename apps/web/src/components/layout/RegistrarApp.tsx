"use client";

import { useEffect } from "react";

/**
 * Registra el service worker del sistema al abrir cualquier pantalla con sesión, para que el celular ofrezca
 * «Instalar app» (algunos navegadores lo exigen). Es el mismo de los avisos push: registrarlo dos veces no duplica nada.
 */
export function RegistrarApp() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register("/aviso-sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
