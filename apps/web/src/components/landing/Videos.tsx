import { MarcoPublico } from "./MarcoPublico";
import { Banda, Cierre, Portada, T2 } from "./piezas";
import { ALMACEN, CAJA, MOSTRADOR, PEDIDOS, REPARTO, VideoConPartes } from "./VideoPublico";

// Los que faltan grabar. Al tener uno, sale de esta lista y entra arriba con su video.
const SIGUIENTES = [
  ["Despiece", "Cuánto rinde una pieza y cuánto cuesta cada corte"], ["Comprobantes", "Boleta, factura y nota de crédito"],
];

export default function PaginaVideos() {
  return (
    <MarcoPublico actual="videos">
      <main>
        <Portada titulo="Aprende mirando" texto="Videos cortos con subtítulos, grabados en el sistema real con una empresa de ejemplo." />
        <Banda><VideoConPartes v={CAJA} /></Banda>
        <Banda><div className="grid gap-16">{[MOSTRADOR, PEDIDOS, REPARTO, ALMACEN].map((v) => <div key={v.archivo}><VideoConPartes v={v} /></div>)}</div></Banda>
        <Banda fondo="crema">
          <h2 className={`${T2} mb-6`}>Los siguientes videos</h2>
          <div className="grid gap-x-12 sm:grid-cols-2">
            {SIGUIENTES.map(([t, d]) => <div key={t} className="border-t border-muted/50 py-4"><strong className="block text-[20px]">{t}</strong><span className="text-muted">{d}</span></div>)}
          </div>
        </Banda>
        <Cierre titulo="Ahora pruébalo tú" texto="Entra con datos de ejemplo y repite lo que viste en el video." />
      </main>
    </MarcoPublico>
  );
}
