// Ayuda del módulo Delivery, segunda parte: de Costos de reparto a Devoluciones del reparto.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/del.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasDel2: Record<string, AyudaPantalla> = {
  "DEL-13": {
    queHaces:
      "Registras y revisas todos los costos del reparto de un mes: combustible, mantenimiento, SOAT, revisión técnica, alquiler del vehículo, peajes, estacionamiento, multas, sueldo o jornal, alimentación, movilidad, bono del repartidor, empresa de delivery, flete a provincia, empaque y otros. Arriba ves el total del mes y los tres tipos que más suman. Cada costo muestra su tipo, su destino (ruta, vehículo, trabajador, proveedor o zona), su origen («Manual», «Gasto en ruta», «Liquidación», «Factura tercero», «Envío provincia» o «Alquiler») y el monto.",
    acciones: [
      {
        boton: "Costo",
        hace: "Abre «Nuevo costo». Pide fecha (no futura), monto y tipo, y al menos un destino: ruta, vehículo, trabajador, proveedor o zona. El combustible además exige vehículo, galones y número de vale; si pones el odómetro, no puede ser menor que el de la carga anterior. Solo aparece si tu rol gestiona los costos del reparto.",
      },
      { boton: "Mes y «Tipo»", hace: "Eligen el mes que ves y, si quieres, un solo tipo de costo." },
      {
        boton: "Buscador y filtro «Vehículo»",
        hace: "El buscador encuentra por tipo, ruta, placa, trabajador, proveedor, zona o nota. El filtro «Vehículo» deja solo los costos de una placa.",
      },
      {
        boton: "Anular",
        hace: "Anula un costo vigente con un motivo; queda en la lista marcado «Anulado». Si el costo viene de un gasto del repartidor, no se anula aquí: se anula el gasto en App: gastos de la ruta.",
      },
    ],
    pasos: [
      "Elige el mes.",
      "Pulsa «Costo» y elige el tipo.",
      "Escribe la fecha y el monto.",
      "Elige al menos un destino: la ruta, el vehículo, el trabajador, el proveedor o la zona.",
      "Si es combustible, completa vehículo, galones y número de vale.",
      "Pulsa «Registrar».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no me deja registrar el costo?",
        respuesta:
          "Falta un destino, o es combustible sin vehículo, galones o vale, o el odómetro es menor que el de la carga anterior. Tampoco se registra si el mes contable de esa fecha ya está cerrado.",
      },
      {
        pregunta: "¿Por qué hay costos que yo no registré?",
        respuesta:
          "Algunos llegan solos: los gastos que el repartidor anota en la app, las liquidaciones, las facturas de las empresas de delivery, los envíos a provincia y los alquileres. Su origen lo dice la columna «Origen».",
      },
    ],
    claves: ["gastos de reparto", "combustible", "gasolina", "vale de combustible", "mantenimiento", "SOAT", "peajes", "sueldo del repartidor"],
  },

  "DEL-14": {
    queHaces:
      "Ves cuánto cuesta cada entrega en un mes. El sistema reparte los costos del reparto entre las entregas (por entrega o por kg, según la configuración de la empresa) y te muestra el costo total, el costo por entrega, por kg y por km, y el subsidio, que es el costo menos lo cobrado por el delivery. Con delivery gratis, todo el costo es subsidio. Los resultados se agrupan por zona, modalidad, vehículo, repartidor o ruta, con un gráfico de barras.",
    acciones: [
      {
        boton: "Calcular",
        hace: "Hace una corrida nueva del mes con los costos y entregas registrados hasta ese momento. Las corridas anteriores se conservan y la pantalla muestra la última. Si el mes no tiene entregas, no se calcula. Solo aparece si tu rol gestiona los costos del reparto.",
      },
      { boton: "Mes", hace: "Elige el mes que quieres ver." },
      {
        boton: "Pestañas «Zona», «Modalidad», «Vehículo», «Repartidor» y «Ruta»",
        hace: "Cambian cómo se agrupan la tabla y el gráfico. En el gráfico, las barras de color ámbar están por encima del costo promedio por entrega.",
      },
      {
        boton: "Tabla",
        hace: "Muestra entregas, peso, costo total, costo por entrega, por kg y por km, lo cobrado y el subsidio. El buscador filtra por el nombre del grupo.",
      },
      { boton: "Corridas del mes", hace: "Si el mes se calculó más de una vez, ves la lista de corridas con fecha, quién la hizo, entregas y costo." },
    ],
    pasos: [
      "Elige el mes.",
      "Si aún no se calculó o registraste costos nuevos, pulsa «Calcular» y confirma.",
      "Revisa las cifras de arriba: por entrega, costo total, por kg, por km y subsidio.",
      "Elige la pestaña para ver el costo por zona, modalidad, vehículo, repartidor o ruta.",
      "Revisa en la tabla qué grupos cuestan más y cuánto subsidio tienen.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué dice que aún no se calculó?",
        respuesta: "Nadie ha pulsado «Calcular» para ese mes. Pídeselo a quien gestiona los costos del reparto.",
      },
      {
        pregunta: "Registré un costo nuevo y las cifras no cambian, ¿por qué?",
        respuesta: "Las cifras son de la última corrida. Pulsa «Calcular» otra vez para incluir los costos nuevos.",
      },
    ],
    claves: ["costo por entrega", "costo del delivery", "subsidio", "delivery gratis", "costo por km", "rentabilidad del reparto"],
  },

  "DEL-15": {
    queHaces:
      "Comparas, zona por zona, cuánto cuesta cada entrega con reparto propio o con vehículo alquilado frente a la tarifa vigente de la empresa de delivery. Usa la última corrida del costo por entrega del mes. Arriba ves las zonas analizadas, cuántas conviene mantener con reparto propio, cuántas conviene evaluar tercerizar y la corrida base. Es una pantalla de consulta: no cambia nada.",
    acciones: [
      { boton: "Mes", hace: "Elige el mes. Si ese mes no tiene corrida, verás un enlace para calcular primero el costo por entrega." },
      {
        boton: "Tabla",
        hace: "Por zona muestra entregas, costo «Propia», «Alquilada», «Tercero (real)», «Tarifa vigente», la «Diferencia» y la «Sugerencia». Una diferencia positiva (en ámbar) quiere decir que el reparto propio cuesta más que la tarifa.",
      },
      {
        boton: "Filtro «Sugerencia» y buscador",
        hace: "El filtro deja solo «Evaluar tercerizar», «Mantener propio», «Similar» o «Sin datos para comparar». El buscador encuentra por nombre de zona.",
      },
      { boton: "Gráfico", hace: "Compara en barras el costo propio, el alquilado y la tarifa del tercero en cada zona." },
    ],
    pasos: [
      "Elige el mes.",
      "Si te pide calcular, entra al costo por entrega y pulsa «Calcular».",
      "Revisa la cifra «Evaluar tercerizar».",
      "Filtra por «Sugerencia» para ver esas zonas y compara su costo propio con la tarifa vigente.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué una zona dice «Sin datos para comparar»?",
        respuesta: "Falta uno de los dos lados: no hubo entregas propias en esa zona o no hay una tarifa vigente de empresa de delivery para ella.",
      },
    ],
    claves: ["tercerizar", "comparar costos", "tarifa de tercero", "reparto propio", "alquilado", "costo por zona"],
  },

  "DEL-16": {
    queHaces:
      "Atiendes las paradas que no se entregaron. Cada fila muestra el pedido y su cliente, el motivo con la nota y la foto del repartidor, la ruta con su repartidor y hora, y el seguimiento: estado del pedido, si las bolsas ya volvieron y la nueva fecha si se reprogramó. El orden es fijo: primero se reciben las bolsas en el local y después se reprograma el pedido. Arriba ves las cifras y un gráfico de no entregados por motivo.",
    acciones: [
      {
        boton: "Pestañas «Por atender» y «Últimos 30 días»",
        hace: "«Por atender» muestra los no entregados que aún esperan algo; «Últimos 30 días» muestra todos los del último mes, ya atendidos o no.",
      },
      {
        boton: "Recibir bolsas",
        hace: "Confirma que las bolsas volvieron completas al local, con una nota opcional. El producto regresa al stock y la preparación se cierra.",
      },
      {
        boton: "Reprogramar",
        hace: "Se activa cuando las bolsas ya se recibieron. Pide fecha nueva (hoy o después), franja del local y motivo. El pedido vuelve a preparación para esa fecha.",
      },
      {
        boton: "Buscador y filtro «Motivo»",
        hace: "El buscador encuentra por pedido, cliente, ruta, repartidor o motivo; el filtro deja un solo motivo.",
      },
      { boton: "Ver foto", hace: "Abre la foto que tomó el repartidor en el lugar." },
    ],
    pasos: [
      "Abre «Por atender».",
      "Cuando lleguen las bolsas al local, pulsa «Recibir bolsas» y confirma.",
      "Coordina con el cliente la nueva entrega.",
      "Pulsa «Reprogramar», elige la fecha y la franja, escribe el motivo y guarda.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué «Reprogramar» está bloqueado?",
        respuesta:
          "Primero hay que recibir las bolsas: el pedido se vuelve a preparar para la nueva fecha. Pulsa «Recibir bolsas» y luego podrás reprogramar.",
      },
      {
        pregunta: "¿Por qué no veo los botones?",
        respuesta: "Recibir bolsas y reprogramar son para quien planifica las rutas. Los demás solo ven la lista.",
      },
    ],
    claves: ["no entregado", "parada fallida", "devolver bolsas", "reprogramar entrega", "cliente ausente", "pedido rebotado"],
  },

  "DEL-17": {
    queHaces:
      "Desde el celular, el repartidor anota los gastos de su ruta: combustible, alimentación, peajes, motorizado externo u otros, y dice si los pagó del efectivo cobrado en ruta o con su dinero. Arriba ves «Para la liquidación»: el efectivo cobrado, los gastos pagados de ese efectivo, el efectivo a entregar y lo que te deben reembolsar. Si tienes varias rutas hoy, primero eliges una; si tienes una sola, entra directo.",
    acciones: [
      {
        boton: "Registrar gasto",
        hace: "Pide tipo, monto y con qué se pagó: «Del efectivo cobrado en ruta» o «Con mi dinero (me reembolsan)». El combustible exige galones, número de vale y foto del comprobante; el motorizado externo exige foto; «Otros» exige una nota.",
      },
      {
        boton: "Aviso de acciones guardadas en el teléfono / «Sincronizar ahora»",
        hace: "Si no hay señal, el gasto se guarda en el teléfono y se envía solo al volver la conexión. «Sincronizar ahora» lo intenta en el momento; «Quitar» descarta uno que fue rechazado.",
      },
      { boton: "Ver comprobante", hace: "Abre la foto del comprobante de ese gasto." },
      {
        boton: "Anular",
        hace: "Solo lo ve quien planifica rutas o gestiona costos. Pide un motivo de al menos 5 letras. Un gasto que ya entró en una liquidación no se anula.",
      },
      { boton: "Volver a la ruta", hace: "Regresa a la hoja de tu ruta. La barra de abajo te lleva a Rutas, Parada, Gastos, Mensajes y Liquidar." },
    ],
    pasos: [
      "Abre Gastos desde la barra de abajo y, si te lo pide, elige tu ruta.",
      "Pulsa «Registrar gasto» y elige el tipo.",
      "Escribe el monto y elige si lo pagaste del efectivo cobrado o con tu dinero.",
      "Si es combustible, escribe los galones y el número de vale.",
      "Toma la foto del comprobante y pulsa «Registrar».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no puedo registrar un gasto?",
        respuesta:
          "La ruta ya está liquidada o cancelada, o es una ruta de una empresa de delivery: esas no tienen gastos del repartidor. Revisa también que no falte la foto, los galones, el vale o la nota.",
      },
      {
        pregunta: "Pagué con mi dinero, ¿cómo me lo devuelven?",
        respuesta: "Elige «Con mi dinero (me reembolsan)». El monto aparece en «Por reembolsarte» y se toma en cuenta en la liquidación de la ruta.",
      },
    ],
    claves: ["gasto del repartidor", "combustible en ruta", "peaje", "reembolso", "vale", "gastos de la ruta"],
  },

  "DEL-18": {
    queHaces:
      "Muestras al cliente, antes de cobrar, el ticket de su pedido: cada producto con lo pedido y lo que pesó, el precio por kg, la diferencia de peso en %, el subtotal, la diferencia por peso, descuentos y ajustes, el delivery (o «Gratis»), el total, lo pagado y lo que queda «Por cobrar». Si entras desde una parada, ves su ticket; si entras directo, eliges la fecha, la ruta y la parada.",
    acciones: [
      {
        boton: "Fecha, ruta y parada",
        hace: "Aparecen si no entraste desde una parada. Por defecto se elige la ruta en curso y la primera parada pendiente.",
      },
      { boton: "Lo vio", hace: "Registra que le mostraste el ticket al cliente en la pantalla." },
      {
        boton: "WhatsApp",
        hace: "Abre WhatsApp con el ticket en texto para el celular del cliente y registra que se lo enviaste. Se bloquea si el pedido no tiene celular.",
      },
      { boton: "PDF", hace: "Abre el ticket en PDF para imprimirlo o compartirlo." },
      { boton: "Volver a la parada", hace: "Aparece si llegaste desde una parada y te regresa a ella." },
    ],
    pasos: [
      "Desde la parada, pulsa «Ticket de entrega», o elige aquí la ruta y la parada.",
      "Muestra la pantalla al cliente y revisa con él lo que pesó cada producto.",
      "Pulsa «Lo vio» o «WhatsApp» para dejar constancia.",
      "Cobra lo que dice «Por cobrar».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué el total es distinto del que le dijeron al cliente?",
        respuesta:
          "Los productos por kg se cobran con el peso exacto de la balanza. El ticket muestra lo pedido, lo que pesó y la diferencia de cada producto.",
      },
      {
        pregunta: "Registré el ticket sin señal, ¿se perdió?",
        respuesta: "No. Se guarda en el teléfono y se registra al volver la conexión.",
      },
    ],
    claves: ["ticket", "comprobante de entrega", "peso real", "por cobrar", "mostrar al cliente", "enviar por WhatsApp"],
  },

  "DEL-19": {
    queHaces:
      "Revisas, antes de armar las rutas, la calidad de la dirección de cada pedido de delivery de una fecha. Cada dirección tiene un puntaje de 0 a 100 y una calidad («Buena», «Revisar» o «Mala»), con lo que le falta: sin pin, pin lejos de la zona, pin puesto por el cliente en la web, sin zona, sin referencia, sin número, dirección muy corta, sin teléfono o aún no confirmada con el cliente. Las peores salen primero. Arriba ves pedidos revisados, puntaje promedio, cuántos hay por revisar o en riesgo y cuántas direcciones están confirmadas.",
    acciones: [
      { boton: "Fecha de entrega y «Calidad»", hace: "Eligen el día y, si quieres, solo las direcciones buenas, por revisar o malas." },
      { boton: "Mapa", hace: "Muestra el pin de la dirección en un mapa, con la referencia y si ya está confirmada." },
      {
        boton: "Confirmar",
        hace: "Registra que confirmaste con el cliente la dirección y el pin, con una nota opcional. Se bloquea si la dirección no tiene pin.",
      },
      {
        boton: "Pedir pin",
        hace: "Marca que pediste la ubicación y abre WhatsApp con un mensaje listo para que el cliente comparta su ubicación. Si el cliente no tiene celular, solo queda marcado.",
      },
      {
        boton: "Contacto en la zona",
        hace: "Anota cómo se contacta al cliente ahí: «Contesta llamadas», «Solo WhatsApp» o «Sin señal en la zona». Sirve al repartidor.",
      },
      { boton: "Buscador", hace: "Encuentra por pedido, cliente o dirección." },
    ],
    pasos: [
      "Elige la fecha de entrega.",
      "Filtra la calidad «Mala» o «Revisar» y lee lo que le falta a cada dirección.",
      "Si falta el pin, pulsa «Pedir pin» y envía el mensaje al cliente.",
      "Cuando el cliente confirme la dirección y el pin, pulsa «Confirmar».",
      "Anota el contacto en la zona si el cliente solo usa WhatsApp o no tiene señal.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no puedo confirmar una dirección?",
        respuesta: "No tiene pin en el mapa. Pide la ubicación al cliente con «Pedir pin» y vuelve a intentarlo cuando la dirección tenga pin.",
      },
      {
        pregunta: "¿Por qué no veo los botones de confirmar y pedir pin?",
        respuesta: "Son para quien planifica las rutas. Los demás solo ven los puntajes y el mapa.",
      },
    ],
    claves: ["direcciones", "pin", "ubicación del cliente", "referencia", "dirección mala", "verificar dirección"],
  },

  "DEL-20": {
    queHaces:
      "Coordinas el apoyo entre rutas en un día. Ves qué rutas en la calle van atrasadas para su franja, los pedidos de apoyo que mandan los repartidores con las paradas que no llegarán a cubrir, y los pedidos derivados a un motorizado externo. Arriba ves las rutas en alerta, los pedidos de apoyo pendientes y las derivaciones abiertas.",
    acciones: [
      { boton: "Fecha", hace: "Elige el día que revisas." },
      {
        boton: "Pestañas «Riesgo de tiempo», «Pedidos de apoyo» y «Derivados a externos»",
        hace: "«Riesgo de tiempo» muestra cada ruta con sus paradas abiertas, minutos de atraso y nivel. «Pedidos de apoyo» muestra cada solicitud con su motivo, paradas y estado. «Derivados a externos» muestra el motorizado, su placa, las fotos, el costo del envío y lo que debe cobrar.",
      },
      {
        boton: "Atender",
        hace: "En un pedido de apoyo eliges la decisión: «Pasar las paradas a otra ruta» (eliges la ruta que apoya y a su repartidor le llega el aviso), «Autorizar motorizado externo» (el repartidor deriva con fotos del motorizado, la placa y el producto) o «Rechazar», que exige una nota con el motivo.",
      },
      {
        boton: "Cerrar",
        hace: "Cierra una derivación con «Entregó» o «No entregó». Si entregó y había saldo, eliges cómo pagó el cliente (con tarjeta, los últimos 4 dígitos). Si no entregó, escribe por qué: el pedido pasa a no entregado.",
      },
      { boton: "Motorizado, Placa y Producto", hace: "Abren las fotos que tomó el repartidor al entregar el pedido al motorizado externo." },
    ],
    pasos: [
      "Elige la fecha y revisa «Riesgo de tiempo» para ver qué rutas van atrasadas.",
      "Abre «Pedidos de apoyo» y pulsa «Atender» en los pendientes.",
      "Elige pasar las paradas a otra ruta, autorizar un motorizado externo o rechazar, y guarda.",
      "En «Derivados a externos», cuando sepas el resultado, pulsa «Cerrar» y registra si entregó y cómo pagó el cliente.",
    ],
    dudas: [
      {
        pregunta: "¿De dónde salen los pedidos de apoyo?",
        respuesta: "Los manda el repartidor desde App: mis rutas con «Pedir apoyo», eligiendo las paradas pendientes que no llegará a cubrir. Solo se puede con la ruta en curso.",
      },
      {
        pregunta: "¿Por qué no puedo pasar las paradas a una ruta?",
        respuesta: "Esa ruta ya no recibe paradas (por ejemplo, ya volvió o está liquidada) o es la misma ruta que pidió el apoyo. Elige otra ruta en la calle.",
      },
    ],
    claves: ["apoyo", "ruta atrasada", "motorizado externo", "derivar pedido", "pasar paradas", "riesgo de tiempo"],
  },

  "DEL-21": {
    queHaces:
      "Desde el celular, el repartidor escribe a la coordinación de delivery, a cobranza o a ventas. Puede mandar un texto, un audio o la captura de un pago con su monto, y ligarlo a una parada de la ruta. Debajo ves los mensajes enviados con su estado («Por atender», «Leído», «Confirmado» o «Rechazado») y la respuesta de control. Si tienes varias rutas hoy, primero eliges una; si tienes una sola, entra directo.",
    acciones: [
      {
        boton: "Pestañas «Texto», «Audio» y «Captura de pago»",
        hace: "Eligen el tipo de mensaje. El texto exige escribir el mensaje; el audio exige grabarlo; la captura exige la foto y el monto que se ve en ella.",
      },
      { boton: "Para y «Parada»", hace: "Eligen a quién va («Coordinación de delivery», «Cobranza» o «Ventas») y, si quieres, la parada de la ruta de la que hablas." },
      {
        boton: "Enviar",
        hace: "Envía el mensaje y avisa a quien lo recibe. Sin señal, el texto y la captura se guardan en el teléfono y se envían al volver la conexión; el audio necesita señal para enviarse.",
      },
      { boton: "Escuchar / «Ver captura»", hace: "Abren el audio o la foto que enviaste." },
      { boton: "Volver a la ruta", hace: "Regresa a la hoja de tu ruta." },
    ],
    pasos: [
      "Abre Mensajes desde la barra de abajo y, si te lo pide, elige tu ruta.",
      "Elige el tipo: texto, audio o captura de pago.",
      "Elige a quién va y, si aplica, la parada.",
      "Escribe el mensaje, graba el audio o toma la captura y escribe su monto.",
      "Pulsa «Enviar» y revisa la respuesta en «Enviados».",
    ],
    dudas: [
      {
        pregunta: "¿Para qué sirve la captura de pago?",
        respuesta:
          "Cuando el cliente paga por Yape, Plin o transferencia, mandas la captura con el monto para que cobranza confirme que el dinero llegó. Verás «Confirmado» con el monto recibido o «Rechazado» con el motivo.",
      },
    ],
    claves: ["mensaje a control", "audio", "captura de Yape", "comunicarse con coordinación", "cobranza", "chat del repartidor"],
  },

  "DEL-22": {
    queHaces:
      "Atiendes los mensajes que mandan los repartidores desde la app: textos, audios y capturas de pago. Cada fila muestra la ruta y el repartidor, a quién va, la parada y el pedido si los indicó, el contenido con su adjunto y el estado. Arriba ves cuántos hay por atender y cuántas capturas y audios hay en la vista.",
    acciones: [
      {
        boton: "Pestañas «Por atender», «Leídos», «Confirmados» y «Rechazados»",
        hace: "Separan los mensajes por su estado.",
      },
      {
        boton: "Atender",
        hace: "En un texto o audio eliges «Leído» o «Rechazar». En una captura eliges «Confirmar: el pago llegó», «Rechazar» o «Solo marcar leído». Rechazar exige escribir el motivo. Al confirmar o rechazar, el repartidor recibe el aviso.",
      },
      {
        boton: "Monto que ves recibido",
        hace: "Al confirmar una captura escribes el monto que realmente llegó a la cuenta. Si no coincide con el de la captura, debes escribir el motivo de la diferencia.",
      },
      {
        boton: "Buscador y filtro «Tipo»",
        hace: "El buscador encuentra por ruta, repartidor, pedido o texto; el filtro deja solo textos, audios o capturas de pago.",
      },
      { boton: "Escuchar / «Ver captura»", hace: "Abren el audio o la foto del mensaje." },
    ],
    pasos: [
      "Abre «Por atender».",
      "Escucha el audio o abre la captura si la hay.",
      "Pulsa «Atender» y elige la respuesta.",
      "Si es una captura, revisa la cuenta y escribe el monto que ves recibido.",
      "Escribe la respuesta al repartidor si hace falta y pulsa «Guardar».",
    ],
    dudas: [
      {
        pregunta: "¿Puedo cambiar la respuesta de un mensaje ya atendido?",
        respuesta: "No. «Atender» solo aparece en los mensajes por atender; una vez leído, confirmado o rechazado, el mensaje pasa a su pestaña y ya no se responde.",
      },
      {
        pregunta: "¿Por qué no veo el botón «Atender»?",
        respuesta: "Atender mensajes es para quien planifica las rutas o hace el seguimiento del reparto.",
      },
    ],
    claves: ["mensajes de repartidores", "confirmar captura", "validar Yape", "audios", "bandeja de control"],
  },

  "DEL-23": {
    queHaces:
      "Validas los pagos que llegan a la cuenta de la empresa con su número de operación. Hay dos momentos: los pedidos pagados por transferencia o depósito, que se validan antes de despachar (la ruta no sale si tiene uno sin validar con saldo), y los Yape o Plin que el repartidor cobró en la entrega, que quedan por revisar. Si eres vendedor, ves solo tus pedidos; supervisión de ventas, caja, administración y gerencia ven todos. Arriba ves pedidos por validar, monto por validar, cobros de entrega por revisar y rechazados hoy.",
    acciones: [
      {
        boton: "Pestañas «Antes del despacho», «Cobrados en la entrega» y «Validados»",
        hace: "Separan los pedidos por validar, los cobros de la entrega por revisar y los pagos ya validados con quién y cuándo los validó.",
      },
      {
        boton: "Validar",
        hace: "Pide el número de operación, el monto recibido y una nota opcional. Un número de operación no se usa dos veces y el monto no puede ser menor a lo pendiente. Al validar, el pedido ya puede salir a reparto.",
      },
      {
        boton: "No llegó (antes del despacho)",
        hace: "Marca el pago como rechazado con un motivo de al menos 5 letras. El pedido no sale a reparto hasta validar el pago y la coordinación recibe el aviso. Un rechazado se puede validar después.",
      },
      { boton: "Llegó", hace: "En un cobro de la entrega, confirma que el Yape o Plin llegó a la cuenta y lo deja validado." },
      {
        boton: "No llegó (cobrado en la entrega)",
        hace: "Revierte el cobro con un motivo de al menos 5 letras: el pedido vuelve a quedar con saldo y cobranza recibe el aviso para coordinar con el cliente.",
      },
      {
        boton: "Buscador y filtros «Medio» y «Estado»",
        hace: "El buscador encuentra por pedido, cliente, vendedor, cobro u operación. «Medio» filtra por forma de pago y «Estado» separa los por validar de los rechazados.",
      },
    ],
    pasos: [
      "Abre «Antes del despacho».",
      "Revisa en la app del banco o en el Yape o Plin de la empresa que el abono llegó.",
      "Pulsa «Validar», escribe el número de operación y el monto, y confirma.",
      "Si el abono no llegó, pulsa «No llegó» y escribe el motivo.",
      "Abre «Cobrados en la entrega» y marca cada cobro con «Llegó» o «No llegó».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no se valida el número de operación?",
        respuesta:
          "Ese número ya se usó en otro cobro, o el monto es menor a lo pendiente del pedido. Pide la diferencia al cliente o cambia la forma de pago.",
      },
      {
        pregunta: "¿Por qué no veo botones en algunos pedidos?",
        respuesta: "Valida el pago el vendedor del pedido, supervisión de ventas, caja, administración o gerencia.",
      },
      {
        pregunta: "¿Qué pasa si la validación está desactivada?",
        respuesta: "Verás un aviso azul: la empresa la desactivó en sus parámetros y los pedidos salen a reparto sin validar el pago.",
      },
    ],
    claves: ["validar pago", "transferencia", "depósito", "número de operación", "Yape", "Plin", "voucher"],
  },

  "DEL-24": {
    queHaces:
      "Recibes en el local lo que los clientes rechazaron en la entrega. Cada devolución muestra la fecha, el pedido y su ruta, el cliente, qué devolvió con cantidad y motivo, el comentario, el monto y su estado: «En tránsito» mientras viene con el repartidor o «Recibida» con el almacén y la nota de crédito, si la hubo. Arriba ves lo que está en tránsito, lo devuelto este mes, el motivo más frecuente y las recibidas.",
    acciones: [
      { boton: "Pestañas «En tránsito», «Recibidas» y «Todas»", hace: "Separan las devoluciones por recibir de las ya recibidas." },
      {
        boton: "Recibir en almacén",
        hace: "Aparece cuando el pedido aún no tiene comprobante. Lo devuelto entra al almacén de devoluciones del local, con una nota opcional.",
      },
      {
        boton: "Recibir y emitir nota de crédito",
        hace: "Aparece cuando el pedido ya tiene comprobante. Además de entrar al almacén de devoluciones, se emite la nota de crédito por lo devuelto y se envía a SUNAT.",
      },
      {
        boton: "Buscador y filtros «Motivo» y «Ruta»",
        hace: "El buscador encuentra por pedido, cliente o producto; los filtros dejan un solo motivo de rechazo o una sola ruta.",
      },
    ],
    pasos: [
      "Abre «En tránsito».",
      "Cuando el repartidor llegue, revisa los productos contra lo que dice la devolución.",
      "Pulsa «Recibir en almacén» o «Recibir y emitir nota de crédito».",
      "Escribe una nota si hace falta (estado en que llegó, quién la entregó) y confirma.",
    ],
    dudas: [
      {
        pregunta: "¿De dónde salen estas devoluciones?",
        respuesta: "Las registra el repartidor en la parada cuando el cliente rechaza parte del pedido. Si el cliente rechaza todo, la parada se marca como no entregada y va a No entregados.",
      },
      {
        pregunta: "¿Por qué no se puede recibir?",
        respuesta:
          "El local no tiene almacén de devoluciones (créalo en Almacenes), o lo devuelto ya está acreditado en el comprobante: revisa las notas de crédito en Facturación.",
      },
      {
        pregunta: "¿Por qué no veo los botones de recibir?",
        respuesta: "Recibir devoluciones es para quien planifica las rutas.",
      },
    ],
    claves: ["devolución", "rechazo del cliente", "nota de crédito", "almacén de devoluciones", "producto devuelto"],
  },
};
