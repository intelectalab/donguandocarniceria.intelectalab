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

const PARTES = [
  { t: 0, hora: "0:00", titulo: "Dónde está el dinero: cajas, Yape, bancos" },
  { t: 32, hora: "0:32", titulo: "Registrar un cobro y su número de operación", foto: "video-26" },
  { t: 96, hora: "1:36", titulo: "Conciliar lo cobrado con lo que llegó al banco", foto: "video-100" },
  { t: 188, hora: "3:08", titulo: "El cierre del día, cuenta por cuenta", foto: "video-200" },
];

/** El video de la caja con sus partes: cada una lleva al minuto en que empieza. Solo se descarga al reproducirlo. */
export function VideoCaja() {
  const video = useRef<HTMLVideoElement>(null);
  const [visto, setVisto] = useState(false);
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
          <video ref={video} controls={visto} preload="none" poster={POSTER} playsInline onPlay={() => setVisto(true)} className="block aspect-video w-full rounded-lg border border-line bg-black">
            <source src="/videos-ayuda/caja.mp4" type="video/mp4" />
          </video>
          {!visto && <button type="button" onClick={() => ir(0)} aria-label="Reproducir: Cómo funciona la caja" className="absolute inset-0 cursor-pointer"><Play /></button>}
        </div>
        <div>
          <h2 className="font-display text-[clamp(30px,3vw,40px)] leading-[1.05] font-extrabold">Cómo funciona la caja: cobros, conciliación y cierre</h2>
          <p className="mt-2.5 mb-4 text-muted">3 minutos y medio</p>
          {PARTES.map((x) => (
            <button key={x.t} type="button" onClick={() => ir(x.t)} className="flex w-full cursor-pointer gap-4 border-t border-line py-3 text-left leading-snug hover:text-primary">
              <strong className="min-w-11 text-primary">{x.hora}</strong>{x.titulo}
            </button>
          ))}
        </div>
      </div>
      <h2 className={`${T2} mt-16 mb-7`}>Míralo por partes</h2>
      <div className="grid gap-x-7 gap-y-8 sm:grid-cols-3">
        {PARTES.filter((x) => x.foto).map((x) => (
          <button key={x.t} type="button" onClick={() => ir(x.t)} className="group cursor-pointer text-left">
            <Foto src={x.foto!} alt="" pos="top" className="aspect-video border border-line" />
            <span className={`${T3} mt-3 block !text-[22px] group-hover:text-primary`}>{x.titulo}</span>
          </button>
        ))}
      </div>
    </>
  );
}
