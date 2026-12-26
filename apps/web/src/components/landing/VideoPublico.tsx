"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Foto, T2, T3 } from "./piezas";

const POSTER = "/videos-ayuda/caja.jpg";
const Play = () => (
  <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
    <span className="grid size-[74px] place-items-center rounded-full bg-gold"><svg width="28" height="32" viewBox="0 0 28 32"><path d="M3 2 26 16 3 30Z" fill="#2a0912" /></svg></span>
  </span>
);

/** Portada del video en el inicio: lleva a la página de videos. */
export function PosterVideo() {
  return (
    <Link href="/videos" aria-label="Ver el video: Cómo funciona la caja" className="relative block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={POSTER} alt="Pantalla de cuentas del sistema con el total por caja" loading="lazy" className="block aspect-video w-full rounded-lg border border-line object-cover object-top" />
      <Play />
    </Link>
  );
}

type Parte = { t: number; hora: string; titulo: string; foto?: string };
export type VideoPublico = { archivo: string; nombre: string; titulo: string; duracion: string; partes: Parte[] };

export const CAJA: VideoPublico = {
  archivo: "caja", nombre: "Cómo funciona la caja", titulo: "Cómo funciona la caja: cobros, conciliación y cierre", duracion: "3 minutos",
  partes: [
    { t: 0, hora: "0:00", titulo: "Dónde está el dinero: cajas, Yape, bancos" },
    { t: 35, hora: "0:35", titulo: "Registrar un cobro y su número de operación", foto: "video-26" },
    { t: 91, hora: "1:31", titulo: "Conciliar lo cobrado con lo que llegó al banco", foto: "video-100" },
    { t: 173, hora: "2:53", titulo: "El cierre del día, cuenta por cuenta", foto: "video-200" },
  ],
};

export const MOSTRADOR: VideoPublico = {
  archivo: "mostrador", nombre: "Mostrador", titulo: "Mostrador: abrir turno, vender por peso y cerrar la caja", duracion: "2 minutos",
  partes: [
    { t: 0, hora: "0:00", titulo: "Abrir el turno con el fondo de caja" },
    { t: 17, hora: "0:17", titulo: "Vender por peso y por unidad, y dar el vuelto" },
    { t: 62, hora: "1:02", titulo: "Cobrar con Yape y su número de operación" },
    { t: 86, hora: "1:26", titulo: "Contar el efectivo y cerrar el turno" },
  ],
};

export const PEDIDOS: VideoPublico = {
  archivo: "pedidos", nombre: "Pedidos", titulo: "Pedidos: del chat de WhatsApp al pedido listo", duracion: "2 minutos",
  partes: [
    { t: 0, hora: "0:00", titulo: "El cliente escribe y la asesora responde" },
    { t: 30, hora: "0:30", titulo: "Crear el pedido desde el chat: día, hora y productos" },
    { t: 67, hora: "1:07", titulo: "El resumen para el cliente y su confirmación" },
    { t: 82, hora: "1:22", titulo: "Pesar la carne y dejar el pedido listo" },
  ],
};

export const REPARTO: VideoPublico = {
  archivo: "reparto", nombre: "Reparto", titulo: "Reparto: la ruta del día desde el celular", duracion: "2 minutos",
  partes: [
    { t: 0, hora: "0:00", titulo: "La ruta de hoy, en el celular del repartidor" },
    { t: 15, hora: "0:15", titulo: "Escanear las bolsas y salir" },
    { t: 43, hora: "0:43", titulo: "Entregar y cobrar en efectivo o con Yape" },
    { t: 89, hora: "1:29", titulo: "Si no hay nadie: el motivo y la foto" },
    { t: 108, hora: "1:48", titulo: "Volver a la tienda y entregar el efectivo" },
  ],
};

export const ALMACEN: VideoPublico = {
  archivo: "almacen", nombre: "Almacén", titulo: "Almacén: recibir un lote y sacar primero lo que vence", duracion: "1 minuto y medio",
  partes: [
    { t: 0, hora: "0:00", titulo: "Registrar lo que llega, con su peso y su temperatura" },
    { t: 49, hora: "0:49", titulo: "Revisar el lote y liberarlo" },
    { t: 68, hora: "1:08", titulo: "Cuál lote sale primero" },
    { t: 81, hora: "1:21", titulo: "Los avisos de lo que está por vencer" },
  ],
};

export const DESPIECE: VideoPublico = {
  archivo: "despiece", nombre: "Despiece", titulo: "Despiece: cuánto rinde una pieza y cuánto cuesta cada corte", duracion: "2 minutos",
  partes: [
    { t: 0, hora: "0:00", titulo: "Qué cortes salen de cada pieza" },
    { t: 17, hora: "0:17", titulo: "Registrar la pieza que entra" },
    { t: 31, hora: "0:31", titulo: "Pesar cada corte y la merma" },
    { t: 69, hora: "1:09", titulo: "Ver si el peso cuadra" },
    { t: 78, hora: "1:18", titulo: "Cuánto cuesta cada corte" },
    { t: 98, hora: "1:38", titulo: "Cuánto rinde en el mes" },
  ],
};

export const COMPROBANTES: VideoPublico = {
  archivo: "comprobantes", nombre: "Comprobantes", titulo: "Comprobantes: boleta, factura y nota de crédito", duracion: "1 minuto y medio",
  partes: [
    { t: 0, hora: "0:00", titulo: "Los pedidos sin comprobante" },
    { t: 10, hora: "0:10", titulo: "Emitir una boleta" },
    { t: 30, hora: "0:30", titulo: "Emitir una factura a crédito" },
    { t: 49, hora: "0:49", titulo: "Hacer una nota de crédito" },
    { t: 78, hora: "1:18", titulo: "Lo que respondió SUNAT" },
  ],
};

/** Un video con sus partes: cada una lleva al minuto en que empieza. Solo se descarga al reproducirlo. */
export function VideoConPartes({ v: x }: { v: VideoPublico }) {
  const video = useRef<HTMLVideoElement>(null);
  const [visto, setVisto] = useState(false);
  const fotos = x.partes.filter((p) => p.foto);
  function ir(t: number) {
    const v = video.current;
    if (!v) return;
    setVisto(true);
    v.currentTime = t;
    void v.play().catch(() => undefined);
    v.scrollIntoView({ block: "center" });
  }
  return (
    <>
      <div className="grid items-center gap-8 lg:grid-cols-[1.9fr_1fr] lg:gap-12">
        <div className="relative">
          <video ref={video} controls={visto} preload="none" poster={`/videos-ayuda/${x.archivo}.jpg`} playsInline onPlay={(e) => { setVisto(true); document.querySelectorAll("video").forEach((o) => { if (o !== e.currentTarget) o.pause(); }); }} className="block aspect-video w-full rounded-lg border border-line bg-black">
            <source src={`/videos-ayuda/${x.archivo}.mp4`} type="video/mp4" />
          </video>
          {!visto && <button type="button" onClick={() => ir(0)} aria-label={`Reproducir: ${x.nombre}`} className="absolute inset-0 cursor-pointer"><Play /></button>}
        </div>
        <div>
          <h2 className="font-display text-[clamp(30px,3vw,40px)] leading-[1.05] font-extrabold">{x.titulo}</h2>
          <p className="mt-2.5 mb-4 text-muted">{x.duracion}</p>
          {x.partes.map((p) => (
            <button key={p.t} type="button" onClick={() => ir(p.t)} className="flex w-full cursor-pointer gap-4 border-t border-line py-3 text-left leading-snug hover:text-primary">
              <strong className="min-w-11 text-primary">{p.hora}</strong>{p.titulo}
            </button>
          ))}
        </div>
      </div>
      {fotos.length > 0 && (<>
      <h2 className={`${T2} mt-16 mb-7`}>Míralo por partes</h2>
      <div className="grid gap-x-7 gap-y-8 sm:grid-cols-3">
        {fotos.map((p) => (
          <button key={p.t} type="button" onClick={() => ir(p.t)} className="group cursor-pointer text-left">
            <Foto src={p.foto!} alt="" pos="top" className="aspect-video border border-line" />
            <span className={`${T3} mt-3 block !text-[22px] group-hover:text-primary`}>{p.titulo}</span>
          </button>
        ))}
      </div>
      </>)}
    </>
  );
}
