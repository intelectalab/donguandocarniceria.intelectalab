"use client";

import { useSyncExternalStore, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Download, EllipsisVertical, Menu, Share, SquarePlus } from "lucide-react";
import AuthShell, { authButton, authGhostButton, item } from "./AuthShell";
import { RegistrarApp, enModoApp, esIos, useInstalar } from "@/components/layout/RegistrarApp";
import { useEmpresa } from "@/lib/empresa";

/** Navegador del equipo, para mostrar los pasos que le tocan cuando no ofrece el botón de instalar. */
type Equipo = "ios-safari" | "ios-otro" | "samsung" | "android-chrome" | "android-otro" | "escritorio";

function equipo(): Equipo {
  const ua = navigator.userAgent;
  if (esIos()) return /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) ? "ios-otro" : "ios-safari";
  if (/Android/i.test(ua)) {
    if (/SamsungBrowser/i.test(ua)) return "samsung";
    if (/Firefox|OPR|Opera|MiuiBrowser|UCBrowser|HuaweiBrowser|YaBrowser/i.test(ua)) return "android-otro";
    return "android-chrome";
  }
  return "escritorio";
}
const nada = () => () => {};

function Pasos({ titulo, pasos }: { titulo: string; pasos: ReactNode[] }) {
  return (
    <motion.div variants={item} className="rounded-[11px] border border-line bg-surface-2 p-4">
      <p className="text-[13px] font-semibold text-ink">{titulo}</p>
      <ol className="mt-2.5 grid gap-2.5 text-[13.5px] text-ink">
        {pasos.map((p, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-primary text-[12px] font-semibold text-primary-ink">{i + 1}</span>
            <span className="pt-px leading-[1.55]">{p}</span>
          </li>
        ))}
      </ol>
    </motion.div>
  );
}

const ic = "inline align-[-3px] text-primary";

/** Pasos a mano según el navegador, para cuando no aparece el botón de instalar. */
function PasosDelEquipo({ e }: { e: Equipo }) {
  switch (e) {
    case "ios-safari":
      return <Pasos titulo="En el iPhone o iPad (Safari)" pasos={[
        <>Toca <Share size={15} aria-hidden className={ic} /> <b>Compartir</b>, en la barra de abajo.</>,
        <>Baja y elige <SquarePlus size={15} aria-hidden className={ic} /> <b>Agregar a inicio</b>.</>,
        <>Toca <b>Agregar</b>. El ícono de GestionCarnica queda en tu pantalla de inicio.</>,
      ]} />;
    case "ios-otro":
      return <Pasos titulo="En el iPhone o iPad" pasos={[
        <>Copia este enlace y ábrelo en <b>Safari</b>: en otros navegadores del iPhone no se puede instalar.</>,
        <>En Safari toca <Share size={15} aria-hidden className={ic} /> <b>Compartir</b> y elige <b>Agregar a inicio</b>.</>,
      ]} />;
    case "samsung":
      return <Pasos titulo="En Samsung Internet" pasos={[
        <>Toca el menú <Menu size={15} aria-hidden className={ic} />, abajo a la derecha.</>,
        <>Elige <b>Agregar página a</b> y luego <b>Pantalla de inicio</b>.</>,
        <>Confirma con <b>Agregar</b>.</>,
      ]} />;
    case "android-chrome":
      return <Pasos titulo="En Chrome (Android)" pasos={[
        <>Toca el menú <EllipsisVertical size={15} aria-hidden className={ic} />, arriba a la derecha.</>,
        <>Elige <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.</>,
        <>Confirma con <b>Instalar</b>.</>,
      ]} />;
    case "android-otro":
      return <Pasos titulo="En este navegador" pasos={[
        <>Abre este enlace en <b>Chrome</b>: es el que mejor instala la app en Android.</>,
        <>En Chrome toca <EllipsisVertical size={15} aria-hidden className={ic} /> y elige <b>Instalar app</b>.</>,
      ]} />;
    default:
      return <Pasos titulo="En la computadora (Chrome o Edge)" pasos={[
        <>Busca el ícono <Download size={15} aria-hidden className={ic} /> al final de la barra de direcciones, arriba.</>,
        <>O abre el menú del navegador y elige <b>Instalar GestionCarnica</b> (en Edge: <b>Aplicaciones › Instalar este sitio</b>).</>,
      ]} />;
  }
}

/** Página para mandar la app por enlace: botón de instalar si el navegador lo permite y, si no, los pasos de su equipo. */
export default function InstalarApp() {
  const { empresa, listo } = useEmpresa();
  const { hay, instalada, instalar } = useInstalar();
  const e = useSyncExternalStore(nada, equipo, () => null);
  const comoApp = useSyncExternalStore(nada, enModoApp, () => false);
  const [sinAviso, setSinAviso] = useState(false);
  const nombre = empresa?.general === false ? (empresa.trade_name ?? empresa.short ?? empresa.name) : "GestionCarnica";

  const lista = comoApp || instalada;
  return (
    <AuthShell empresa={empresa} pending={!listo}
      title={comoApp ? `Ya estás en ${nombre}` : instalada ? `¡Listo! ${nombre} ya se instaló` : `Instala ${nombre}`}
      subtitle={comoApp ? "Puedes entrar directo a tu cuenta." : instalada ? "Cierra el navegador y ábrela desde el ícono nuevo de tu pantalla de inicio." : "Queda como una app en tu celular o computadora: se abre con un toque, sin la barra del navegador."}
      footer={!lista && <>¿Ya la tenías? Ábrela desde el ícono de {nombre} en tu pantalla de inicio o entre tus apps.</>}>
      <RegistrarApp />
      <div className="grid gap-3.5">
        {comoApp ? (
          <>
            <motion.div variants={item} className="flex items-center gap-2.5 rounded-[11px] border border-ok/25 bg-ok-soft px-3.5 py-3 text-[13.5px] text-ok">
              <CheckCircle2 size={18} aria-hidden /> Estás usando la app instalada de {nombre}.
            </motion.div>
            <motion.a variants={item} href="/inicio" className={authButton}>Abrir {nombre}</motion.a>
          </>
        ) : instalada ? (
          <>
            <motion.div variants={item} className="flex items-center gap-2.5 rounded-[11px] border border-ok/25 bg-ok-soft px-3.5 py-3 text-[14px] font-medium text-ok">
              <CheckCircle2 size={19} className="shrink-0" aria-hidden /> {nombre} ya quedó instalada en tu celular.
            </motion.div>
            <Pasos titulo="Cómo abrirla ahora (no uses esta ventana)" pasos={[
              <><b>Cierra esta ventana</b> del navegador.</>,
              <>Busca el ícono de <b>{nombre}</b> en tu pantalla de inicio (o entre tus apps) y tócalo para entrar en modo app.</>,
            ]} />
            <motion.a variants={item} href="/inicio" className={authGhostButton}>Continuar en el navegador</motion.a>
          </>
        ) : (
          <>
            {hay && !sinAviso && (
              <motion.button variants={item} type="button" className={authButton}
                onClick={async () => { if (!(await instalar())) setSinAviso(true); }}>
                <Download size={17} aria-hidden /> Instalar {nombre}
              </motion.button>
            )}
            {e && (
              <>
                {hay && !sinAviso && <motion.p variants={item} className="text-center text-[12.5px] text-muted">¿No se abre el aviso? Hazlo a mano:</motion.p>}
                <PasosDelEquipo e={e} />
              </>
            )}
            <motion.a variants={item} href="/login" className={authGhostButton}>Seguir en el navegador</motion.a>
          </>
        )}
      </div>
    </AuthShell>
  );
}
