import { MarcoPublico } from "./MarcoPublico";
import { Banda, Cierre, Portada } from "./piezas";
import { ALMACEN, CAJA, COMPROBANTES, DESPIECE, MOSTRADOR, PEDIDOS, REPARTO, VideoConPartes } from "./VideoPublico";

export default function PaginaVideos() {
  return (
    <MarcoPublico actual="videos">
      <main>
        <Portada titulo="Aprende mirando" texto="Videos cortos con subtítulos, grabados en el sistema real con una empresa de ejemplo." />
        <Banda><VideoConPartes v={CAJA} /></Banda>
        <Banda><div className="grid gap-16">{[MOSTRADOR, PEDIDOS, REPARTO, ALMACEN, DESPIECE, COMPROBANTES].map((v) => <div key={v.archivo}><VideoConPartes v={v} /></div>)}</div></Banda>
        <Cierre titulo="Ahora pruébalo tú" texto="Entra con datos de ejemplo y repite lo que viste en el video." />
      </main>
    </MarcoPublico>
  );
}
