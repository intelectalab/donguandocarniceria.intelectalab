import { MarcoPublico } from "./MarcoPublico";
import { Banda, Cierre, Foto, Portada, T2 } from "./piezas";

type Funcion = { id: string; titulo: string; quien: string; texto: string; ve: string[]; foto?: { src: string; alt: string; pos: string } };

const FUNCIONES: Funcion[] = [
  { id: "pedidos", titulo: "Pedidos por WhatsApp", quien: "La vendedora", texto: "Tiene la conversación y el catálogo al costado. Marca los cortes, el peso o las piezas, y el pedido queda listo para preparar.",
    ve: ["Sus ventas del mes y lo que falta para su meta", "Pedidos de hoy y cuáles están en ruta", "Clientes nuevos sin atender", "Borradores sin confirmar"] },
  { id: "mostrador", titulo: "Mostrador y balanza", quien: "El cajero", texto: "Ingresa el peso, el sistema calcula con la lista de su local y sale la boleta. Cobra en efectivo, Yape, Plin o tarjeta.",
    ve: ["Su turno abierto y desde qué hora", "Lo vendido en su turno", "La diferencia de su último cierre", "Fiados por cobrar"], foto: { src: "balanza", alt: "Pollo sobre la balanza de un puesto", pos: "45% 60%" } },
  { id: "reparto", titulo: "Reparto con rutas", quien: "El repartidor", texto: "Ve sus paradas en el celular, va con Google Maps o Waze y anota cómo le pagaron. Si se queda sin señal, sigue trabajando.",
    ve: ["Entregas hechas y pendientes", "Efectivo que debe rendir", "Su próxima parada", "Incidencias del día"], foto: { src: "moto", alt: "Repartidor en moto con caja de reparto", pos: "center" } },
  { id: "almacen", titulo: "Almacén, lotes y despiece", quien: "El almacenero", texto: "Cada lote entra con su fecha y el sistema dice cuál sacar primero. En el despiece ves cuánto rindió la pieza y cuánto te costó cada corte.",
    ve: ["Lotes por vencer", "Stock bajo el mínimo", "Recepciones del día", "Traslados por recibir"], foto: { src: "camara", alt: "Piezas de res colgadas en la cámara", pos: "center" } },
  { id: "facturacion", titulo: "Boletas, facturas y caja", quien: "La administradora", texto: "Boletas, facturas, notas de crédito y guías salen del mismo pedido. Cada turno cierra su caja y las diferencias pasan a aprobación.",
    ve: ["Gastos por aprobar", "Cobros vencidos", "Caja chica por reponer", "Ventas entregadas del mes"] },
  { id: "reportes", titulo: "Análisis de ventas", quien: "El dueño", texto: "Qué corte deja más margen, qué vendedora rinde y qué local crece. Sin IGV y comparado con el mes pasado.",
    ve: ["Pedidos por preparar y en ruta", "Ventas del mes y ticket promedio", "Cobros vencidos", "Alertas que piden su atención"] },
  { id: "multicanal", titulo: "Tienda web y consignación", quien: "El visitador", texto: "Los pedidos de tu tienda entran solos. Si dejas productos en bodegas y minimarkets, cada visita registra lo vendido y lo que quedó.",
    ve: ["Visitas de hoy", "Puntos sin visitar esta semana", "Liquidaciones pendientes", "Lo que vence en los puntos"], foto: { src: "bandejas", alt: "Bandejas de carne etiquetadas", pos: "center" } },
];

const PROBLEMAS = [
  ["Audios sin anotar, pedidos repetidos y el cliente esperando mientras atiendes el mostrador.", "El pedido se arma en el mismo chat.", "Queda anotado una sola vez y listo para preparar."],
  ["El corte pesó 1.250 kg y se cobró como un kilo, al ojo.", "Se cobra lo que marca la balanza.", "El precio sale solo, sin redondeos a mano."],
  ["Lotes olvidados al fondo de la cámara que terminan en la basura.", "Primero sale lo que vence primero.", "El sistema avisa a tiempo y la merma queda registrada."],
  ["El repartidor vuelve y nadie sabe cuánto efectivo trae.", "La liquidación llega hecha.", "Ves qué salió, a qué hora se entregó y cómo pagaron."],
];

const CONEXIONES = [
  ["SUNAT, por tu OSE", "Boletas, facturas, notas y guías"], ["WhatsApp", "Pedidos y avisos al cliente"], ["Yape, Plin y tarjeta", "Cada cobro con su número de operación"],
  ["Mercado Pago", "Pagos de tu tienda web"], ["WooCommerce", "Pedidos y stock de tu tienda"], ["Google Maps y Waze", "La ruta del repartidor"],
];

/** Funciones: qué resuelve, las siete áreas de trabajo con lo que ve cada puesto y con qué se conecta. */
export default function PaginaFunciones() {
  return (
    <MarcoPublico actual="funciones">
      <main>
        <Portada titulo="Todo lo que pasa entre la cámara y la puerta del cliente" texto="Siete áreas de trabajo que comparten la misma información. Lo que la vendedora anota, el almacén lo prepara y la caja lo cobra."
          foto={{ src: "tienda", alt: "Carnicero atendiendo detrás de su vitrina", pos: "center 40%" }} />
        <Banda className="pt-16 pb-10">
          <h2 className={`${T2} mb-8 max-w-[17em]`}>Si llevas el negocio con cuaderno y WhatsApp, esto te suena</h2>
          {PROBLEMAS.map(([antes, ahora, detalle]) => (
            <div key={ahora} className="grid gap-x-14 gap-y-2 border-t border-line py-5 text-[20px] md:grid-cols-2">
              <p className="text-muted">{antes}</p><p><strong className="text-primary">{ahora}</strong> {detalle}</p>
            </div>
          ))}
        </Banda>
        <Banda className="py-10">
          {FUNCIONES.map((f) => (
            <article key={f.id} id={f.id} className="grid scroll-mt-24 gap-x-12 gap-y-7 border-t-2 border-primary py-11 lg:grid-cols-[1.5fr_1fr]">
              <div>
                <h2 className="font-display text-[clamp(32px,3.4vw,44px)] leading-[1.05] font-extrabold">{f.titulo}</h2>
                <p className="mt-3.5 max-w-[34em] text-[20px]">{f.texto}</p>
                {f.foto && <Foto {...f.foto} className="mt-6 h-[240px] sm:h-[300px]" />}
              </div>
              <div>
                <h3 className="mb-1.5 !font-sans text-[20px] font-bold" style={{ fontStretch: "100%" }}>{f.quien} entra y ve</h3>
                <ul>{f.ve.map((v) => <li key={v} className="border-t border-line py-2.5 text-[19px] leading-snug">{v}</li>)}</ul>
              </div>
            </article>
          ))}
        </Banda>
        <Banda fondo="crema">
          <h2 className={`${T2} mb-7`}>Se conecta con lo que ya usas</h2>
          <div className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {CONEXIONES.map(([que, para]) => <div key={que} className="border-t border-muted/50 py-4"><strong className="block text-[20px]">{que}</strong><span className="text-muted">{para}</span></div>)}
          </div>
        </Banda>
        <Cierre titulo="Pruébalo con todos los módulos" texto="Es gratis y sin tarjeta. Al terminar eliges el plan que te conviene." />
      </main>
    </MarcoPublico>
  );
}
