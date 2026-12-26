// Videos del manual (AYU): uno por módulo, guardados en public/videos-ayuda (MP4 y su portada).
// Los ven todas las empresas: se graban SOLO con una empresa y clientes inventados, nunca con datos reales.
import { normalizar, type ModuloConAyuda } from "./manual";
import type { HalladoEnManual } from "./buscarEnManual";

export type VideoAyuda = {
  /** Código del módulo (CAJ…), solo para enlazar; nunca se muestra. */
  modulo: string;
  titulo: string;
  duracion: string;
  archivo: string;
  portada: string;
  /** Comienzos de palabra (sin tildes) con los que el ayudante lo ofrece aunque el manual dé otra pantalla. */
  claves: string[];
};

export const VIDEOS: VideoAyuda[] = [
  {
    modulo: "POS",
    titulo: "Cómo funciona Mostrador: abrir turno, vender por peso y cerrar la caja",
    duracion: "2 min",
    archivo: "/videos-ayuda/mostrador.mp4",
    portada: "/videos-ayuda/mostrador.jpg",
    claves: ["mostrador", "turno", "vuelto", "arqueo"],
  },
  {
    modulo: "DEL",
    titulo: "Cómo funciona Reparto: la ruta del día desde el celular",
    duracion: "2 min",
    archivo: "/videos-ayuda/reparto.mp4",
    portada: "/videos-ayuda/reparto.jpg",
    claves: ["repart", "ruta", "entrego"],
  },
  {
    modulo: "DES",
    titulo: "Cómo funciona Despiece: cuánto rinde una pieza y cuánto cuesta cada corte",
    duracion: "2 min",
    archivo: "/videos-ayuda/despiece.mp4",
    portada: "/videos-ayuda/despiece.jpg",
    claves: ["despiec", "rendimiento", "rinde"],
  },
  {
    modulo: "ALM",
    titulo: "Cómo funciona Almacén: recibir un lote y sacar primero lo que vence",
    duracion: "1 min y medio",
    archivo: "/videos-ayuda/almacen.mp4",
    portada: "/videos-ayuda/almacen.jpg",
    claves: ["almacen", "lote", "recepcion", "mercaderia"],
  },
  {
    modulo: "FAC",
    titulo: "Cómo funciona Comprobantes: boleta, factura y nota de crédito",
    duracion: "1 min y medio",
    archivo: "/videos-ayuda/comprobantes.mp4",
    portada: "/videos-ayuda/comprobantes.jpg",
    claves: ["comprobante", "boleta", "factur", "sunat"],
  },
  {
    modulo: "PED",
    titulo: "Cómo funciona Pedidos: del chat de WhatsApp al pedido listo",
    duracion: "2 min",
    archivo: "/videos-ayuda/pedidos.mp4",
    portada: "/videos-ayuda/pedidos.jpg",
    claves: ["pedido"],
  },
  {
    modulo: "CAJ",
    titulo: "Cómo funciona Caja: cobros, conciliación y cierre",
    duracion: "3 min",
    archivo: "/videos-ayuda/caja.mp4",
    portada: "/videos-ayuda/caja.jpg",
    claves: ["caja", "concilia", "abono"],
  },
];

/** El video de un módulo, si tiene. */
export const videoDe = (modulo: string | undefined) => VIDEOS.find((v) => v.modulo === modulo) ?? null;

/**
 * El video que acompaña una respuesta del ayudante: el del módulo que nombra la pregunta o, si no, el de lo primero que
 * se encontró en el manual. Solo de los módulos que la persona usa.
 */
export function videoPara(pregunta: string, hallados: HalladoEnManual[], modulos: ModuloConAyuda[]): VideoAyuda | null {
  const mios = VIDEOS.filter((v) => modulos.some((m) => m.code === v.modulo));
  const palabras = normalizar(pregunta).split(/[^a-z0-9]+/);
  const nombrado = mios.find((v) => v.claves.some((c) => palabras.some((p) => p.startsWith(c))));
  if (nombrado) return nombrado;
  const primero = hallados[0];
  if (!primero) return null;
  return mios.find((v) => primero.tipo === "pantalla"
    ? primero.pantalla.modulo === v.modulo
    : modulos.find((m) => m.code === v.modulo)?.name === primero.modulo) ?? null;
}
