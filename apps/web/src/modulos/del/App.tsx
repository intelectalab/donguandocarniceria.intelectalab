"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CloudOff, KeyRound, Lock, LogOut, MapPin, MessageSquare, MoreHorizontal,
  Receipt, RefreshCw, Truck, Wallet, WifiOff,
} from "lucide-react";
import { Alert, Button, Modal, toast } from "@/components/ui";
import { PinPad } from "@/components/auth/PinPad";
import { useEnAppCampo } from "@/components/layout/AppCampoShell";
import { api, mensajeDe } from "@/lib/api";
import { clearToken } from "@/lib/auth";
import { borrarDispositivoPin, guardarDispositivoPin, leerDispositivoPin, type DispositivoPin } from "@/lib/pinDispositivo";
import { descartar, enviar, nuevoId, sincronizar, useCola, vaciarCola } from "./cola";
import { limpiarCacheOffline } from "./comunes";
import { R } from "./tipos";

/**
 * Barra de estado de señal y cola sin conexión (03-app-de-campo-pwa):
 * - Muestra «SIN SEÑAL» en rojo cuando el teléfono está sin red (modo avión / sótano).
 * - Muestra las acciones guardadas en el teléfono y las sincroniza solas al volver la conexión.
 */
export function BarraCola({ onSincronizado }: { onSincronizado?: () => void }) {
  const cola = useCola();
  const [enLinea, setEnLinea] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [ocupado, setOcupado] = useState(false);
  const enCurso = useRef(false);

  async function sync(silencio = false) {
    if (enCurso.current) return;
    enCurso.current = true;
    setOcupado(true);
    try {
      const r = await sincronizar();
      if (!r) { if (!silencio) toast.error("Sigues sin conexión: se envía al volver la señal."); return; }
      if (r.enviados || r.rechazados) {
        toast[r.rechazados ? "error" : "ok"](`${r.enviados} enviado(s)${r.rechazados ? `, ${r.rechazados} rechazado(s)` : ""}.`);
        onSincronizado?.();
      }
    } catch (e) {
      if (!silencio) toast.error(mensajeDe(e));
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  useEffect(() => {
    const alVolver = () => { setEnLinea(true); void sync(true); };
    const alCaer = () => setEnLinea(false);
    window.addEventListener("online", alVolver);
    window.addEventListener("offline", alCaer);
    const t = window.setInterval(() => { if (navigator.onLine) void sync(true); }, 60000);
    return () => {
      window.removeEventListener("online", alVolver);
      window.removeEventListener("offline", alCaer);
      window.clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const conError = cola.filter((e) => e.error);
  if (enLinea && !cola.length) return null;

  return (
    <div className="space-y-2">
      {!enLinea && (
        <div role="status" className="flex items-center justify-between gap-2 rounded-xl bg-bad px-4 py-2.5 text-[14px] font-bold tracking-wide text-white shadow-sm">
          <span className="inline-flex items-center gap-2">
            <WifiOff size={18} aria-hidden="true" /> SIN SEÑAL
          </span>
          <span className="text-[12.5px] font-normal opacity-95">Se guarda en el teléfono</span>
        </div>
      )}
      {cola.length > 0 && (
        <Alert tone="warn" title={`${cola.length} acción(es) guardada(s) en el teléfono`}>
          <span className="block">Se envían solas al volver la señal (una sola vez).</span>
          {conError.map((e) => (
            <span key={e.client_event_id} className="mt-1 flex items-center justify-between gap-2 text-bad">
              <span>{e.resumen}: {e.error}</span>
              <Button size="sm" variant="ghost" onClick={() => descartar(e.client_event_id)}>Quitar</Button>
            </span>
          ))}
          <Button className="mt-2" size="sm" icon={ocupado ? RefreshCw : CloudOff} loading={ocupado} onClick={() => void sync()}>
            Sincronizar ahora
          </Button>
        </Alert>
      )}
    </div>
  );
}

/**
 * Posición del repartidor con la app abierta y la ruta en curso (RN-DEL-16): cada intervalo, por la cola
 * (sin señal se guarda y se envía después).
 */
export function usePosicion(rutaId: string | null, activo: boolean, intervaloS: number) {
  useEffect(() => {
    if (!rutaId || !activo || typeof navigator === "undefined" || !navigator.geolocation) return;
    const enviarPosicion = () => navigator.geolocation.getCurrentPosition(
      (p) => void enviar({
        type: "POSITION", route_id: rutaId, resumen: "Posición", client_event_id: nuevoId(),
        payload: { lat: p.coords.latitude, lng: p.coords.longitude, occurred_at: new Date().toISOString() },
      }).catch(() => {}),
      () => {}, { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 });
    enviarPosicion();
    const t = window.setInterval(enviarPosicion, Math.max(30, intervaloS) * 1000);
    return () => window.clearInterval(t);
  }, [rutaId, activo, intervaloS]);
}

/** Posición actual (para la prueba de entrega); null si el teléfono no la da. */
export function posicionActual(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((ok) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => ok(null),
      { enableHighAccuracy: true, maximumAge: 20000, timeout: 10000 });
  });
}

/**
 * Barra inferior de 3 pestañas para la App del repartidor (03-app-de-campo-pwa):
 * - Mi entrega · Mi ruta · Más (Gastos, Mensajes, Liquidación, PIN, Bloquear con PIN, Cerrar sesión en este teléfono).
 * - Altura táctil ≥ 56 px en celular/PWA; nunca dibuja un marco falso de celular.
 */
export function BarraApp({ activa, rutaId }: { activa: "rutas" | "parada" | "gastos" | "mensajes" | "liquidacion"; rutaId?: string | null }) {
  const enAppCampo = useEnAppCampo();
  const router = useRouter();
  const [masAbierto, setMasAbierto] = useState(false);
  const [modalPin, setModalPin] = useState(false);
  const [guardandoPin, setGuardandoPin] = useState(false);
  const [errorPin, setErrorPin] = useState("");
  const [tienePin, setTienePin] = useState(() => Boolean(leerDispositivoPin()));
  const qs = rutaId ? `?ruta=${rutaId}` : "";
  const enMas = activa === "gastos" || activa === "mensajes" || activa === "liquidacion";

  async function guardarNuevoPin(pin: string) {
    setGuardandoPin(true);
    setErrorPin("");
    try {
      const r = await api<DispositivoPin>("/v1/auth/pin", { method: "POST", body: { pin } });
      guardarDispositivoPin(r);
      setTienePin(true);
      setModalPin(false);
      toast.ok("PIN de 4 dígitos activado en este teléfono.");
    } catch (e) {
      setErrorPin(mensajeDe(e));
    } finally {
      setGuardandoPin(false);
    }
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
    limpiarCacheOffline();
    vaciarCola();
    clearToken();
    router.replace("/login");
  }

  if (enAppCampo) return null;

  return (
    <>
      <nav
        aria-label="Navegación de reparto"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur print:hidden md:sticky md:bottom-3 md:mx-auto md:mt-4 md:max-w-[640px] md:rounded-2xl md:border md:shadow-card"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="grid grid-cols-3">
          <li>
            <Link
              href={`${R.parada}${qs}`}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-2 text-[12px] font-semibold transition-colors ${
                activa === "parada" ? "text-primary" : "text-muted hover:text-ink"
              }`}
            >
              <MapPin size={21} strokeWidth={activa === "parada" ? 2.4 : 1.9} aria-hidden="true" />
              <span>Mi entrega</span>
            </Link>
          </li>
          <li>
            <Link
              href={rutaId ? `${R.app}?ruta=${rutaId}` : R.app}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-2 text-[12px] font-semibold transition-colors ${
                activa === "rutas" ? "text-primary" : "text-muted hover:text-ink"
              }`}
            >
              <Truck size={21} strokeWidth={activa === "rutas" ? 2.4 : 1.9} aria-hidden="true" />
              <span>Mi ruta</span>
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setMasAbierto(true)}
              className={`flex min-h-[56px] w-full cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-[12px] font-semibold transition-colors ${
                enMas ? "text-primary" : "text-muted hover:text-ink"
              }`}
            >
              <MoreHorizontal size={21} strokeWidth={enMas ? 2.4 : 1.9} aria-hidden="true" />
              <span>Más</span>
            </button>
          </li>
        </ul>
      </nav>

      <Modal open={masAbierto} onClose={() => setMasAbierto(false)} title="Más opciones" description="Gastos, mensajes, liquidación y seguridad del teléfono.">
        <div className="grid gap-2.5">
          <Link href={`${R.gastos}${qs}`} onClick={() => setMasAbierto(false)} className="flex min-h-[56px] items-center gap-3 rounded-xl border border-line bg-surface px-4 text-[15px] font-semibold text-ink hover:border-primary">
            <Receipt size={20} className="text-primary" /> Gastos de la ruta
          </Link>
          <Link href={`${R.mensajesApp}${qs}`} onClick={() => setMasAbierto(false)} className="flex min-h-[56px] items-center gap-3 rounded-xl border border-line bg-surface px-4 text-[15px] font-semibold text-ink hover:border-primary">
            <MessageSquare size={20} className="text-primary" /> Mensajes a control
          </Link>
          <Link href={`${R.liquidacion}${qs}`} onClick={() => setMasAbierto(false)} className="flex min-h-[56px] items-center gap-3 rounded-xl border border-line bg-surface px-4 text-[15px] font-semibold text-ink hover:border-primary">
            <Wallet size={20} className="text-primary" /> Liquidación del día
          </Link>

          <hr className="my-1 border-line" />

          <button
            type="button"
            onClick={() => { setMasAbierto(false); setModalPin(true); }}
            className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-4 text-left text-[15px] font-semibold text-ink hover:border-primary"
          >
            <KeyRound size={20} className="text-primary" /> {tienePin ? "Cambiar PIN de 4 dígitos" : "Activar ingreso con PIN (4 dígitos)"}
          </button>
          <button
            type="button"
            onClick={() => void bloquearConPin()}
            className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-4 text-left text-[15px] font-semibold text-ink hover:border-primary"
          >
            <Lock size={20} className="text-ink" /> Bloquear con PIN
          </button>
          <button
            type="button"
            onClick={() => void cerrarEnEsteTelefono()}
            className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 rounded-xl border border-bad/40 bg-bad-soft/40 px-4 text-left text-[15px] font-semibold text-bad hover:bg-bad-soft"
          >
            <LogOut size={20} /> Cerrar sesión en este teléfono
          </button>
        </div>
      </Modal>

      <Modal open={modalPin} onClose={() => !guardandoPin && setModalPin(false)} title="PIN de acceso rápido" description="Elige 4 números para volver a entrar sin escribir tu contraseña.">
        <PinPad
          titulo="Elige tu PIN de 4 dígitos"
          subtitulo="Se guarda cifrado en el servidor para este teléfono."
          cargando={guardandoPin}
          error={errorPin}
          onCompletar={guardarNuevoPin}
        />
      </Modal>
    </>
  );
}
