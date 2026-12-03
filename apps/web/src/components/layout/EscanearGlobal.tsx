"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ScanLine } from "lucide-react";
import { api, mensajeDe } from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Escaner, sonar } from "@/modulos/pre/Escaner";

type Resultado = { encontrado: boolean; tipo?: string; titulo?: string; url?: string };

/**
 * Escanear desde la barra de arriba, como el prototipo 2.5: con la cámara, la pistola o escribiendo
 * el código de un pedido, lote, producto o equipo, abre su pantalla. La API revisa módulos y alcance.
 */
export default function EscanearGlobal({ className }: { className: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function leer(codigo: string) {
    setOcupado(true);
    setAviso(null);
    try {
      const r = await api<Resultado>(`/v1/plt/escanear?codigo=${encodeURIComponent(codigo)}`);
      sonar(r.encontrado);
      if (r.encontrado && r.url) {
        setAbierto(false);
        router.push(r.url);
      } else {
        setAviso(`No se encontró «${codigo}». Prueba con el número de pedido, el código del lote, el SKU o el código del equipo.`);
      }
    } catch (e) {
      sonar(false);
      setAviso(mensajeDe(e, "No se pudo leer el código."));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => { setAviso(null); setAbierto(true); }} aria-label="Escanear código" title="Escanear código QR o de barras" className={className}>
        <ScanLine size={17} />
      </button>
      <Modal open={abierto} onClose={() => setAbierto(false)} title="Escanear código" size="sm"
        description="Pedido, lote, producto o equipo: se abre su pantalla.">
        <div className="grid gap-3">
          {abierto && <Escaner onLeer={leer} ocupado={ocupado} placeholder="Escanea o escribe el código" />}
          {aviso && <p role="status" className="rounded-[9px] border border-line bg-surface-2 px-3 py-2.5 text-[13.5px] text-ink">{aviso}</p>}
        </div>
      </Modal>
    </>
  );
}
