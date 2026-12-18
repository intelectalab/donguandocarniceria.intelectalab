"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

/** Evento de Chrome/Edge/Samsung para instalar la app (no está en los tipos del DOM). */
type AvisoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// El navegador avisa una sola vez, a veces antes de que se dibuje el encabezado: se guarda aquí al cargar el módulo.
let aviso: AvisoInstalar | null = null;
let instalada = false;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); aviso = e as AvisoInstalar; avisar(); });
  window.addEventListener("appinstalled", () => { aviso = null; instalada = true; avisar(); });
}
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

/** Ya abierta como app (desde el ícono de la pantalla de inicio). */
export function enModoApp(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
/**
 * Cliente de la sesión al ingresar: «android» o «ios» si se abrió desde la app instalada (su sesión dura
 * los días de la app móvil, RN-SEG-09); «web» en el navegador (vence a los minutos sin uso).
 */
export function clienteSesion(): "web" | "android" | "ios" {
  if (typeof window === "undefined" || !enModoApp()) return "web";
  return esIos() ? "ios" : "android";
}

/** iPhone o iPad: Safari no avisa, se instala con Compartir → «Agregar a inicio». */
export function esIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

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

/**
 * Botón «Instalar app» del encabezado: en Android/Chrome abre el aviso del navegador; en el iPhone explica
 * cómo agregarla desde Safari. No aparece si ya está instalada o si el navegador no permite instalarla.
 */
/**
 * Estado de la instalación para el botón del encabezado y la página /instalar: si el navegador ofrece instalarla
 * (Android/Chrome/Edge/Samsung), si es un iPhone, si ya se instaló en esta visita y la acción de instalar.
 * `instalar()` devuelve false cuando el navegador no dio el aviso (hay que explicar los pasos a mano).
 */
export function useInstalar() {
  const hay = useSyncExternalStore(suscribir, () => aviso !== null, () => false);
  const ios = useSyncExternalStore(suscribir, () => !instalada && esIos() && !enModoApp(), () => false);
  const lista = useSyncExternalStore(suscribir, () => instalada, () => false);
  async function instalar(): Promise<boolean> {
    if (!aviso) return false;
    const a = aviso;
    await a.prompt();
    const r = await a.userChoice.catch(() => null);
    if (r?.outcome === "accepted") { aviso = null; instalada = true; avisar(); }
    return true;
  }
  return { hay, ios, instalada: lista, instalar };
}

export function BotonInstalar({ className }: { className: string }) {
  const { hay, ios, instalar: abrirAviso } = useInstalar();
  const [ayuda, setAyuda] = useState(false);

  if (!hay && !ios) return null;

  async function instalar() {
    if (!(await abrirAviso())) setAyuda(true);
  }

  return (
    <>
      <button type="button" onClick={instalar} aria-label="Instalar la app" title="Instalar la app en este equipo" className={className}>
        <Download size={17} />
      </button>
      <Modal open={ayuda} onClose={() => setAyuda(false)} title="Instalar en el iPhone" size="sm"
        footer={<Button variant="primary" onClick={() => setAyuda(false)}>Entendido</Button>}>
        <ol className="grid gap-3 text-[13.5px] text-ink">
          <li className="flex gap-2.5"><span className="font-semibold">1.</span><span>Abre esta página en <b>Safari</b> (en otros navegadores del iPhone no se puede).</span></li>
          <li className="flex gap-2.5"><span className="font-semibold">2.</span><span className="flex flex-wrap items-center gap-1">Toca <Share size={15} aria-hidden className="text-primary" /> <b>Compartir</b>, abajo en la barra.</span></li>
          <li className="flex gap-2.5"><span className="font-semibold">3.</span><span className="flex flex-wrap items-center gap-1">Elige <SquarePlus size={15} aria-hidden className="text-primary" /> <b>Agregar a inicio</b> y confirma.</span></li>
        </ol>
        <p className="mt-4 text-[12.5px] text-muted">Queda el ícono de GestionCarnica en tu pantalla de inicio y se abre como una app, sin la barra del navegador.</p>
      </Modal>
    </>
  );
}
