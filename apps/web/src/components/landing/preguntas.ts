// Preguntas frecuentes de la página pública: las usa la pantalla (Landing y Precios, que son de cliente) y
// los datos para buscadores (FAQPage), que se arman en el servidor. Por eso viven aparte.

export const PREGUNTAS_INICIO = [
  { p: "¿GestionCarnica emite boletas y facturas electrónicas?", r: "Sí. Emites boletas, facturas y notas de crédito desde el mostrador o desde el pedido, con el peso real. Los comprobantes se envían a SUNAT a través de un operador de servicios electrónicos (OSE) autorizado." },
  { p: "¿Funciona con mi balanza?", r: "Puedes digitar el peso, conectar una balanza compatible a la computadora o leer la etiqueta con código de barras que imprimen las balanzas etiquetadoras. Antes de contratar te ayudamos a probar tu modelo." },
  { p: "¿Tengo que instalar algo?", r: "No. Funciona en el navegador de tu computadora, tablet o celular. Solo necesitas internet." },
  { p: "¿Qué pasa si se cae el internet?", r: "La app del repartidor sigue funcionando sin conexión y sube lo registrado cuando vuelve la señal. En el resto del sistema, lo que no se pudo guardar se reintenta solo y te avisa en pantalla." },
  { p: "¿Mis datos están seguros?", r: "Los datos de cada empresa están separados en la base de datos, las contraseñas se guardan cifradas, puedes activar la verificación en dos pasos y se hacen copias de seguridad automáticas." },
  { p: "¿Qué pasa cuando termina la prueba gratis?", r: "Tus datos se quedan guardados. Puedes verlos, pero para seguir registrando eliges un plan. No pedimos tarjeta para la prueba." },
  { p: "¿Hay contrato de permanencia?", r: "No. Pagas mes a mes y puedes cambiar de plan o cancelar cuando quieras." },
  { p: "¿Sirve si tengo varias marcas o locales?", r: "Sí. Cada plan incluye una cantidad de marcas y locales, y ves las ventas y el stock de cada uno por separado o juntos." },
  { p: "¿Se conecta con mi tienda en WordPress?", r: "Sí. En el plan Crecimiento conectas tu tienda WooCommerce: los pedidos entran solos y el stock se actualiza en la tienda. Los formularios y popups de tu web también entran como leads al CRM." },
  { p: "¿Cómo empiezo?", r: "Creas tu cuenta con tu RUC y eliges empezar con datos de ejemplo para practicar o en blanco con tus productos. Si prefieres, agenda una demo y te ayudamos por WhatsApp." },
];

export const PREGUNTAS_PRECIOS = [
  { p: "¿Los precios incluyen IGV?", r: "No. Los precios se muestran sin IGV; el comprobante lo detalla." },
  { p: "¿Puedo cambiar de plan después?", r: "Sí. Puedes subir o bajar de plan cuando quieras desde la misma app. Tus datos se mantienen." },
  { p: "¿Qué incluye la prueba gratis?", r: "Todos los módulos durante la prueba, para que conozcas el sistema completo. No pedimos tarjeta. Al terminar eliges el plan que te conviene." },
  { p: "¿Cómo se paga?", r: "Con tarjeta de crédito o débito, en un cobro mensual automático a través de Mercado Pago. Puedes cancelarlo cuando quieras." },
  { p: "¿Cobran comisión por venta?", r: "No. Pagas solo el plan, vendas lo que vendas." },
];
