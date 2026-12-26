import { MarcoPublico } from "./MarcoPublico";
import { Banda, Cierre, Portada, T2 } from "./piezas";
import { VideoCaja } from "./VideoCaja";

// Los que faltan grabar. Al tener uno, sale de esta lista y entra arriba con su video.
const SIGUIENTES = [
  ["Mostrador", "Abrir turno, vender por peso y cerrar la caja"], ["Pedidos", "Del chat de WhatsApp al pedido listo"], ["Reparto", "La ruta del día desde el celular"],
  ["Almacén", "Recibir un lote y sacar primero lo que vence"], ["Despiece", "Cuánto rinde una pieza y cuánto cuesta cada corte"], ["Comprobantes", "Boleta, factura y nota de crédito"],
];

export default function PaginaVideos() {
  return (
    <MarcoPublico actual="videos">
      <main>
        <Portada titulo="Aprende mirando" texto="Videos cortos con subtítulos, grabados en el sistema real con una empresa de ejemplo." />
        <Banda><VideoCaja /></Banda>
        <Banda fondo="crema">
          <h2 className={`${T2} mb-6`}>Los siguientes videos</h2>
          <div className="grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
            {SIGUIENTES.map(([t, d]) => <div key={t} className="border-t border-muted/50 py-4"><strong className="block text-[20px]">{t}</strong><span className="text-muted">{d}</span></div>)}
          </div>
        </Banda>
        <Cierre titulo="Ahora pruébalo tú" texto="Entra con datos de ejemplo y repite lo que viste en el video." />
      </main>
    </MarcoPublico>
  );
}
