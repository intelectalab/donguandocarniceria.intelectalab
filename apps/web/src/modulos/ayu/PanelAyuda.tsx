"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, BookOpen, LifeBuoy } from "lucide-react";
import { Modal, Tabs } from "@/components/ui";
import { ayudaDePantalla, filtrarAyuda, pantallaDeRuta } from "./manual";
import { BotonPdf, BuscadorAyuda, EVENTO_AYUDA, FichaPantalla, SinResultados, VideoDelModulo, useAyuda } from "./componentes";
import { videoDe } from "./videos";

type Vista = "pantalla" | "explorar";

/**
 * Ayuda de esta pantalla: panel lateral que se abre desde el «?» de la cabecera o desde «Ayuda» junto al
 * título. Muestra la ayuda de la pantalla abierta y deja explorar todo el manual sin salir de lo que se hace.
 */
export function PanelAyuda() {
  const [abierto, setAbierto] = useState(false);
  const [elegida, setElegida] = useState<string | null>(null);
  const [vista, setVista] = useState<Vista>("pantalla");
  const pathname = usePathname();

  useEffect(() => {
    const abrir = (e: Event) => {
      const pedida = (e as CustomEvent<string | null>).detail;
      setElegida(pedida);
      setVista("pantalla");
      setAbierto(true);
    };
    window.addEventListener(EVENTO_AYUDA, abrir);
    return () => window.removeEventListener(EVENTO_AYUDA, abrir);
  }, []);

  // Al cambiar de pantalla con el panel abierto, se cierra: la ayuda era de la anterior.
  const [ruta, setRuta] = useState(pathname);
  if (ruta !== pathname) {
    setRuta(pathname);
    setAbierto(false);
  }

  return (
    <Modal open={abierto} onClose={() => setAbierto(false)} title="Ayuda" description="Manual de uso y autoayuda" size="lg">
      <Contenido actual={pantallaDeRuta(pathname)} elegida={elegida} onElegir={(c) => { setElegida(c); setVista("pantalla"); }}
        vista={vista} onVista={setVista} onCerrar={() => setAbierto(false)} />
    </Modal>
  );
}

function Contenido({ actual, elegida, onElegir, vista, onVista, onCerrar }: {
  actual: string | null; elegida: string | null; onElegir: (c: string) => void; vista: Vista; onVista: (v: Vista) => void; onCerrar: () => void;
}) {
  const { modulos, generales, soporte } = useAyuda();
  const [q, setQ] = useState("");
  const codigo = elegida ?? actual;
  const pantalla = ayudaDePantalla(modulos, codigo);
  const modulo = pantalla ? modulos.find((m) => m.code === pantalla.modulo) : undefined;
  const video = videoDe(modulo?.code, pantalla?.code);
  const filtrados = filtrarAyuda(modulos, q);

  return (
    <div className="grid gap-5">
      <Tabs value={vista} onChange={onVista} tabs={[{ key: "pantalla", label: "Ayuda de esta pantalla" }, { key: "explorar", label: "Explorar el manual" }]} />

      {vista === "pantalla" ? (
        pantalla ? (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13.5px] text-muted">{pantalla.moduloNombre} · <strong className="font-semibold text-ink">{pantalla.name}</strong></p>
              {pantalla.code !== actual && (
                <Link href={pantalla.href} onClick={onCerrar} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  Ir a esta pantalla <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
            {video && <VideoDelModulo video={video} />}
            <FichaPantalla pantalla={pantalla} compacta />
            {modulo && modulo.pantallas.length > 1 && (
              <section className="grid gap-2 border-t border-line pt-4">
                <h3 className="text-[13.5px] font-semibold text-muted">Otras pantallas de {modulo.name}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {modulo.pantallas.filter((p) => p.code !== pantalla.code).map((p) => (
                    <button key={p.code} type="button" onClick={() => onElegir(p.code)}
                      className="cursor-pointer rounded-lg border border-line bg-surface px-3 py-1 text-[13.5px] text-ink transition-colors hover:border-primary hover:text-primary">
                      {p.name}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-line px-4 py-6 text-center">
            <p className="text-[14px] font-medium text-ink">Esta pantalla todavía no tiene ayuda escrita.</p>
            <p className="mt-1 text-[13px] text-muted">Estamos escribiendo la ayuda de cada módulo. Mientras tanto, busca en el manual lo que necesitas.</p>
            <button type="button" onClick={() => onVista("explorar")} className="mt-3 cursor-pointer text-[13px] font-medium text-primary hover:underline">Explorar el manual</button>
          </div>
        )
      ) : (
        <div className="grid gap-4">
          <BuscadorAyuda value={q} onChange={setQ} placeholder="Buscar en todo el manual (ej.: franja, cobro, pin, contraseña)" />
          {filtrados.length === 0 ? (
            q.trim() ? <SinResultados q={q.trim()} /> : <p className="text-[13.5px] text-muted">Todavía no hay ayuda escrita para los módulos que usas.</p>
          ) : filtrados.map((m) => (
            <section key={m.code} className="grid gap-2">
              <h3 className="text-[13.5px] font-semibold text-ink">{m.name}</h3>
              <p className="-mt-1 text-[13.5px] text-muted">{m.resumen}</p>
              <div className="flex flex-wrap gap-1.5">
                {m.pantallas.map((p) => (
                  <button key={p.code} type="button" onClick={() => onElegir(p.code)}
                    className="cursor-pointer rounded-lg border border-line bg-surface px-3 py-1 text-[13.5px] text-ink transition-colors hover:border-primary hover:text-primary">
                    {p.name}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Link href={codigo && pantalla ? `/ayuda?pantalla=${pantalla.code.toLowerCase()}` : "/ayuda"} onClick={onCerrar}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-[13px] font-medium text-ink hover:bg-surface-2">
          <BookOpen size={15} aria-hidden="true" /> Ver el manual completo
        </Link>
        <BotonPdf modulos={modulos} generales={generales} compacto />
        {soporte && (
          <Link href="/soporte" onClick={onCerrar}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-[13px] font-medium text-ink hover:bg-surface-2">
            <LifeBuoy size={15} aria-hidden="true" /> ¿No se resolvió? Pedir ayuda a soporte
          </Link>
        )}
      </div>
    </div>
  );
}
