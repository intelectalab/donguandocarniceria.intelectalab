// Preguntas frecuentes de la página pública: las usan las pantallas (inicio, precios y preguntas) y los datos para
// buscadores (FAQPage), que se arman en el servidor. Por eso viven aparte.

export const TEMAS = ["Empezar", "Ventas", "Pagos", "Sistema"] as const;
export type Tema = (typeof TEMAS)[number];

export const PREGUNTAS: { p: string; r: string; tema: Tema }[] = [
  { tema: "Ventas", p: "¿Emite boletas y facturas electrónicas?", r: "Sí. Emites boletas, facturas y notas de crédito desde el mostrador o desde el pedido, con el peso real. Se envían a SUNAT a través de un operador autorizado (OSE)." },
  { tema: "Ventas", p: "¿Funciona con mi balanza?", r: "Puedes digitar el peso, conectar una balanza compatible o leer la etiqueta de las balanzas etiquetadoras. Antes de contratar te ayudamos a probar tu modelo." },
  { tema: "Sistema", p: "¿Qué pasa si se cae el internet?", r: "La app del repartidor sigue funcionando y sube lo registrado cuando vuelve la señal. En el resto del sistema, lo que no se pudo guardar se reintenta solo y te avisa." },
  { tema: "Sistema", p: "¿Tengo que instalar algo?", r: "No. Funciona en el navegador de tu computadora, tablet o celular. Solo necesitas internet." },
  { tema: "Pagos", p: "¿Hay contrato de permanencia?", r: "No. Pagas mes a mes y puedes cambiar de plan o cancelar cuando quieras." },
  { tema: "Sistema", p: "¿Mis datos están seguros?", r: "Los datos de cada empresa están separados, las contraseñas se guardan cifradas, puedes activar la verificación en dos pasos y se hacen copias automáticas." },
  { tema: "Pagos", p: "¿Qué pasa cuando termina la prueba?", r: "Tus datos se quedan guardados y puedes verlos. Para seguir registrando eliges un plan." },
  { tema: "Ventas", p: "¿Sirve si tengo varias marcas o locales?", r: "Sí. Ves las ventas y el stock de cada uno por separado o juntos. La cantidad depende del plan." },
  { tema: "Ventas", p: "¿Se conecta con mi tienda en WordPress?", r: "Sí, desde el plan Crecimiento. Los pedidos de WooCommerce entran solos y el stock se actualiza en la tienda." },
  { tema: "Empezar", p: "¿Cómo empiezo?", r: "Creas tu cuenta con tu RUC y eliges datos de ejemplo o empezar en blanco. Si prefieres, agenda una demo y te acompañamos por WhatsApp." },
  { tema: "Pagos", p: "¿Los precios incluyen IGV?", r: "No. Los precios se muestran sin IGV y el comprobante lo detalla." },
  { tema: "Pagos", p: "¿Puedo cambiar de plan después?", r: "Sí. Subes o bajas de plan desde la misma app y tus datos se mantienen." },
  { tema: "Empezar", p: "¿Qué incluye la prueba gratis?", r: "Todos los módulos durante la prueba, para que conozcas el sistema completo. No pedimos tarjeta." },
  { tema: "Pagos", p: "¿Cómo se paga?", r: "Con tarjeta de crédito o débito, en un cobro mensual automático a través de Mercado Pago. Lo cancelas cuando quieras." },
  { tema: "Pagos", p: "¿Cobran comisión por venta?", r: "No. Pagas solo el plan, vendas lo que vendas." },
];

export const PREGUNTAS_INICIO = PREGUNTAS.slice(0, 5);
export const PREGUNTAS_PRECIOS = PREGUNTAS.filter((q) => q.tema === "Pagos");

/** Datos para buscadores de una lista de preguntas. */
export const datosPreguntas = (lista: { p: string; r: string }[]) => ({
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: lista.map((q) => ({ "@type": "Question", name: q.p, acceptedAnswer: { "@type": "Answer", text: q.r } })),
});
