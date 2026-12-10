// Ayuda del módulo Flota avanzada, segunda parte: de Documentos a App · Jornada.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/flo.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasFlo2: Record<string, AyudaPantalla> = {
  "FLO-09": {
    queHaces:
      "Llevas los documentos de los vehículos y de los conductores con su vencimiento, su archivo y un semáforo: SOAT, revisión técnica, tarjeta de propiedad, contrato de alquiler, póliza de seguro vehicular y licencia de conducir. Las cifras son «Vencidos» (con cuántos bloquean una salida), «Por vencer» (30 días o menos), «Vigentes» y «Faltan registrar». La sección «Falta registrar» lista los vehículos activos sin SOAT o sin revisión técnica y los repartidores activos sin licencia. La tabla trae documento con número y clase, de quién es (placa o conductor), emisor, vencimiento con los días que faltan o que pasaron y el semáforo («Vencido», «Vence en 7 días», «Vence en 15 días», «Vence en 30 días», «Vigente» o «Sin vencimiento»), con «no sale» si bloquea. Con SOAT o revisión vencidos el vehículo no sale; con la licencia vencida el conductor no inicia jornada. Se avisa a los 30, 15 y 7 días.",
    acciones: [
      {
        boton: "Documento",
        hace: "Coordinador de delivery o RR. HH. Pide tipo, vehículo (o conductor si es licencia), número y, en SOAT, revisión técnica, contrato de alquiler y licencia, la fecha de vencimiento (posterior a la emisión). Opcional: emisor, clase de licencia, emisión, archivo PDF o foto y notas. El contrato de alquiler solo va en vehículos alquilados. Si ya había uno vigente del mismo tipo, queda reemplazado y su alerta se cierra.",
      },
      { boton: "Renovar", hace: "Abre el mismo formulario con el tipo, el dueño y el emisor ya puestos; escribe el nuevo número y vencimiento." },
      { boton: "Registrar", hace: "En «Falta registrar», abre el formulario para ese vehículo o conductor." },
      {
        boton: "Anular",
        hace: "Pide un motivo de al menos 10 caracteres (la pantalla pide 5, pero el sistema exige 10). Si ese documento reemplazó a otro, el anterior vuelve a quedar vigente.",
      },
      { boton: "Ver archivo", hace: "Abre el PDF o la foto con un enlace temporal." },
      { boton: "Filtros «Tipo» y «Semáforo»", hace: "«Vencidos y por vencer» junta los que necesitan atención." },
    ],
    pasos: [
      "Revisa la sección «Falta registrar» y las cifras de vencidos.",
      "Pulsa «Registrar» o «Documento» y elige el tipo.",
      "Elige el vehículo o, si es licencia, el conductor.",
      "Escribe número, emisor y fecha de vencimiento.",
      "Adjunta el PDF o la foto y guarda.",
      "Cuando se acerque el vencimiento, pulsa «Renovar».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué el SOAT sale aquí y también en Vehículos de Delivery?",
        respuesta: "Al guardar el SOAT o la revisión técnica aquí, se actualiza su vencimiento en el vehículo de Delivery, que lo revisa al asignar rutas.",
      },
      {
        pregunta: "¿Cuándo se abren las alertas de vencimiento?",
        respuesta: "En la revisión que corre al tener abierto el Mapa en vivo o al pulsar «Revisar ahora» en Alertas de flota. Al renovar, la alerta del documento anterior se cierra sola.",
      },
    ],
    claves: ["SOAT", "revisión técnica", "licencia de conducir", "tarjeta de propiedad", "vencimientos", "contrato de alquiler", "semáforo"],
  },

  "FLO-10": {
    queHaces:
      "Registras las papeletas de tránsito y decides si las paga la empresa o se descuentan al conductor. Las cifras son «Por pagar» (con cuántas pendientes, ya con el pronto pago si sigue vigente), «Costo de la empresa» (multas pagadas no descontadas), «Descontadas» al conductor y «Multas» con los filtros. Sin filtro no se ven las anuladas. La tabla trae papeleta con fecha y entidad, infracción con su código, vehículo, conductor, importe (con el monto de pronto pago y hasta cuándo, o lo pagado y su fecha), «A cargo de» («Conductor» o «Empresa») y estado («Pendiente», «Pagada», «Apelada» o «Anulada»).",
    acciones: [
      {
        boton: "Multa",
        hace: "Coordinador o administración. Pide papeleta (no se repite), fecha (no futura), entidad (SAT Lima, Policía Nacional, ATU, municipalidad o SUTRAN), infracción, vehículo e importe. Opcional: código, conductor (vacío: el de la jornada o ruta de ese día en ese vehículo), pronto pago en % con su fecha límite y notas.",
      },
      {
        boton: "Pagar",
        hace: "Coordinador o administración, solo en pendientes. Pide la fecha de pago (entre la papeleta y hoy) y calcula el monto con el pronto pago si aún vale. Puedes enlazar o crear el gasto. Se frena si el periodo contable está cerrado.",
      },
      {
        boton: "Descontar",
        hace: "Solo RR. HH. o gerencia, en multas pendientes o pagadas. Exige el acta de reconocimiento firmada (PDF o foto) y que la multa tenga conductor. Se hace una sola vez y no se deshace aquí; la multa entra como descuento en el siguiente pago del personal de ese trabajador.",
      },
      { boton: "Apelar", hace: "Solo pendientes no descontadas. Pide motivo de 10 caracteres; mientras se resuelve, no cuenta en el costo." },
      { boton: "Reactivar", hace: "Devuelve una apelada a pendiente, con motivo, cuando la apelación no prosperó." },
      { boton: "Anular", hace: "En pendientes o apeladas no descontadas, con motivo de 10 caracteres. Una pagada no se anula." },
      { boton: "Acta", hace: "Abre el acta firmada del descuento." },
    ],
    pasos: [
      "Pulsa «Multa» y escribe la papeleta, la fecha y la entidad.",
      "Describe la infracción, elige el vehículo y el importe; deja el conductor vacío para tomar el de ese día.",
      "Si tiene pronto pago, pon el % y hasta qué fecha vale.",
      "Pulsa «Pagar» al pagarla y enlaza o crea el gasto.",
      "Si la paga el conductor, RR. HH. o gerencia pulsa «Descontar» y adjunta el acta firmada.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no veo el botón «Descontar»?",
        respuesta: "Solo lo ven RR. HH. y gerencia, y solo en multas pendientes o pagadas que aún no se descontaron.",
      },
      {
        pregunta: "¿Cuánto se descuenta si la multa sigue pendiente con pronto pago?",
        respuesta: "El aviso muestra el monto con pronto pago, pero el pago del personal descuenta el importe pagado o, si no se pagó, el importe completo de la papeleta.",
      },
    ],
    claves: ["multas", "papeletas", "infracciones de tránsito", "pronto pago", "descuento al conductor", "SAT", "acta de reconocimiento"],
  },

  "FLO-11": {
    queHaces:
      "Registras los demás costos de cada vehículo: alquiler, peaje, cochera y estacionamiento, seguro, impuesto vehicular, lavado y desinfección, llantas y otros. Por defecto ves los últimos 90 días y solo los vigentes. Las cifras son «Total» (con cuántos registros), los dos tipos que más suman y los costos sin gasto enlazado. La tabla trae tipo con el detalle, vehículo, fecha con el mes al que corresponde, proveedor, comprobante, importe, el gasto enlazado o «Sin gasto», y estado («Vigente» o «Anulado»). Cada costo suma en el mes que eliges, y el alquiler sin registrar se estima en el costo total con la tarifa diaria por jornada.",
    acciones: [
      {
        boton: "Costo",
        hace: "Coordinador o administración. Pide vehículo, tipo, importe mayor que cero, fecha (no futura) y mes al que corresponde. Opcional: proveedor, detalle, foto del comprobante y el gasto. El alquiler solo va en vehículos alquilados. Se frena si el periodo contable está cerrado.",
      },
      { boton: "Anular", hace: "Pide motivo de al menos 10 caracteres (la pantalla pide 5); el costo sale del mes." },
      { boton: "Comprobante", hace: "Abre la foto del comprobante." },
      { boton: "Filtros «Desde», «Hasta», «Vehículo», «Tipo» y «Estado»", hace: "Las fechas filtran por la fecha del costo, no por el mes al que corresponde." },
    ],
    pasos: [
      "Pulsa «Costo» y elige el vehículo y el tipo.",
      "Escribe el importe y la fecha; revisa el mes al que corresponde.",
      "Elige el proveedor y escribe el detalle.",
      "Toma la foto del comprobante y enlaza o crea el gasto.",
      "Guarda y revisa que aparezca en la lista.",
    ],
    dudas: [
      {
        pregunta: "¿Puedo enlazar el gasto después?",
        respuesta: "No desde esta pantalla: aquí el gasto se enlaza o crea solo al registrar el costo. Si te olvidaste, anula el costo y regístralo de nuevo con su gasto.",
      },
    ],
    claves: ["peajes", "cochera", "seguro vehicular", "impuesto vehicular", "alquiler de vehículo", "lavado", "costos del vehículo"],
  },

  "FLO-12": {
    queHaces:
      "Ves cuánto cuesta cada vehículo en un mes y lo comparas por km y por entrega. Eliges el mes entre los últimos 12. Las cifras son «Costo del mes» (con vehículos y jornadas), «Por km», «Por entrega» y «Mantenimiento por km» con los km por entrega. Hay un bloque «Flota propia» y otro «Flota alquilada» con total, entregas, costo por entrega y por km. La tabla por vehículo trae combustible, mantenimiento, alquiler («estimado» si sale de la tarifa diaria), depreciación, conductor, multas y otros, total, km, entregas, costo por km, costo por entrega y uso (días con jornada frente a días hábiles). Abajo, por zona, el costo por entrega propio, alquilado y de tercero (la mejor tarifa de una empresa de delivery) y cuál es «Más barato». Los km y entregas salen de las jornadas cerradas; el conductor se calcula con su sueldo entre los días hábiles por cada jornada.",
    acciones: [
      { boton: "Filtro «Mes»", hace: "Elige el mes. El mes en curso se cuenta hasta hoy." },
      { boton: "Excel", hace: "Descarga el costo por vehículo del mes en Excel con totales. Se apaga si el mes no tiene datos." },
      { boton: "Nombre del vehículo", hace: "Abre su ficha." },
    ],
    pasos: [
      "Elige el mes.",
      "Revisa el costo por km y por entrega de toda la flota.",
      "Compara la flota propia con la alquilada.",
      "Ordena la tabla por total o por costo por entrega para ver el vehículo más caro.",
      "Mira el comparativo por zona para decidir si conviene un tercero.",
      "Pulsa «Excel» para compartirlo.",
    ],
    dudas: [
      {
        pregunta: "¿Quién ve esta pantalla?",
        respuesta: "Gerencia, administración y auditoría.",
      },
      {
        pregunta: "¿Por qué un vehículo sale sin km ni costo por km?",
        respuesta: "No tiene jornadas cerradas en el mes. Sin odómetro inicial y final no hay km reales.",
      },
    ],
    claves: ["costo total", "costo por km", "costo por entrega", "depreciación", "propio vs alquilado", "tercerizar", "comparativo de flota"],
  },

  "FLO-13": {
    queHaces:
      "Sigues la temperatura de los vehículos refrigerados. Eliges el vehículo (sin elegir, el primero refrigerado) y el día (sin elegir, el último con lecturas). Las cifras son «Rango» (con el sensor o «sin sensor, lectura manual»), «Lecturas del día» con cuántas fuera de rango, «Mín. y máx.» del día y «Minutos fuera en el mes» con cuántas excursiones pasaron el límite (15 minutos por defecto). El gráfico muestra las lecturas del día con la banda verde del rango y los puntos rojos fuera de él. La tabla «Excursiones de los últimos 45 días» trae inicio y fin (o «sigue»), jornada, minutos, temperatura máxima, lecturas, si pasa el límite y la alerta con sus pedidos por revisar. Si una excursión dentro de una jornada pasa el límite, se abre una alerta y los pedidos de la ruta pasan a revisión de calidad. Hoy no hay sensores conectados: las lecturas solo entran a mano con «Lectura manual».",
    acciones: [
      {
        boton: "Lectura manual",
        hace: "Coordinador o gerencia. Pide temperatura en °C (entre −50 y 60) y hora (no futura, sin repetir otra lectura a esa hora). Si queda fuera de rango dentro de una jornada y la excursión pasa el límite, avisa que abrió la alerta.",
      },
      { boton: "Filtros «Vehículo» y «Día»", hace: "El día solo ofrece los días con lecturas." },
      { boton: "Número de la alerta", hace: "Abre Alertas de flota de ese vehículo para revisar los pedidos." },
    ],
    pasos: [
      "Elige el vehículo refrigerado y el día.",
      "Revisa en el gráfico si hubo puntos rojos.",
      "Pulsa «Lectura manual» para anotar lo que marca el termómetro de la caja.",
      "Mira la tabla de excursiones y abre su alerta si tiene pedidos por revisar.",
    ],
    dudas: [
      {
        pregunta: "¿Llegan solas las lecturas del sensor?",
        respuesta: "No. No hay un sensor ni un proveedor de temperatura conectado; aunque la ficha muestre un número de sensor, las lecturas solo se registran con «Lectura manual». El conductor tampoco tiene dónde anotarlas en su app.",
      },
      {
        pregunta: "¿Por qué una lectura fuera de rango no abrió alerta?",
        respuesta: "Fue fuera de una jornada, o la excursión aún no pasa los minutos del límite.",
      },
      {
        pregunta: "¿Por qué no aparece mi vehículo?",
        respuesta: "Solo se listan los marcados como refrigerados en Vehículos de Delivery. El rango se pone en su ficha.",
      },
    ],
    claves: ["temperatura", "cadena de frío", "furgón refrigerado", "congelado", "excursión de temperatura", "termómetro"],
  },

  "FLO-14": {
    queHaces:
      "Atiendes en una sola bandeja todas las alertas de la flota: rendimiento, mantenimiento, documento, temperatura, GPS silencioso, odómetro y km, y velocidad. Cada problema abre una sola alerta; si se repite, suma veces. Arriba hay un botón por tipo con su cantidad y cuántas son graves, que filtra al tocarlo. Por defecto ves las que no están cerradas. La tabla trae título con número, tipo y veces, gravedad («Grave», «Aviso» o «Info»), vehículo o conductor, última vez, pedidos por revisar y estado («Abierta», «Atendida» o «Cerrada»). Al abrir una ves su detalle, un enlace a la pantalla donde se resuelve, fechas, quién la atendió o cerró y, en temperatura, los pedidos de la ruta en revisión. Algunas se cierran solas al corregir la causa (renovar el documento, cerrar el preventivo, volver la señal).",
    acciones: [
      {
        boton: "Revisar ahora",
        hace: "Revisa documentos por vencer, mantenimientos y jornadas sin posición, y abre o cierra esas alertas. Solo funciona para el coordinador o gerencia; a otros roles el sistema lo rechaza.",
      },
      { boton: "Atender", hace: "En alertas abiertas. Pide la acción tomada (al menos 3 caracteres) y la pasa a «Atendida»." },
      {
        boton: "Cerrar alerta",
        hace: "Pide la resolución y la cierra. En temperatura se apaga mientras queden pedidos por revisar.",
      },
      {
        boton: "Liberar / Rechazar",
        hace: "Para calidad o el coordinador, en cada pedido de una alerta de temperatura. «Rechazar» exige un motivo de 5 caracteres (reclamo o reposición). Solo queda anotado: no crea un reclamo ni una reposición por sí solo.",
      },
      { boton: "Filtros «Estado», «Tipo» y «Vehículo»", hace: "«Sin cerrar», abiertas, atendidas, cerradas o todas." },
    ],
    pasos: [
      "Toca una alerta, empezando por las graves.",
      "Lee el detalle y usa el enlace para ir a la pantalla donde se resuelve.",
      "Pulsa «Atender» y cuenta qué hiciste.",
      "Si es de temperatura, libera o rechaza cada pedido.",
      "Cuando quede resuelta, pulsa «Cerrar alerta» con la resolución.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no aparece la alerta de un documento que ya venció?",
        respuesta: "Esas alertas se revisan al tener abierto el Mapa en vivo o al pulsar «Revisar ahora»; no hay una revisión programada. Pulsa «Revisar ahora» si tu rol puede.",
      },
      {
        pregunta: "¿Quién ve esta bandeja?",
        respuesta: "El coordinador, quienes gestionan combustible, mantenimiento o documentos, gerencia y calidad. El repartidor no la ve.",
      },
    ],
    claves: ["alertas", "bandeja de alertas", "avisos de flota", "exceso de velocidad", "GPS silencioso", "revisión de calidad", "atender alerta"],
  },

  "FLO-15": {
    queHaces:
      "Es la pantalla del conductor para su jornada, pensada para el teléfono. Arriba ves su nombre y la fecha, y un aviso si su licencia vence pronto, está vencida o no está registrada. Sin jornada abierta tiene tres pasos: «1. Elige el vehículo» (primero los de su ruta o jornada programada, con odómetro, quién lo usa y los motivos en rojo si no puede salir), «2. Odómetro y foto del tablero» y «3. Revisa el vehículo» con «Bien» u «Observación» en luces, llantas, frenos, documentos a bordo y caja térmica (esta solo en motos y refrigerados). Con la jornada abierta ves inicio, odómetro inicial, km por GPS y entregas; la sección «Ubicación» con el envío cada 30 segundos, la precisión, los puntos por enviar y el último envío; y «Combustible» con las cargas de la jornada. La ubicación sale del GPS del teléfono a través del navegador y solo mientras esta pantalla está abierta; no hay equipo GPS ni proveedor externo.",
    acciones: [
      {
        boton: "Iniciar jornada",
        hace: "Se habilita con odómetro, foto del tablero y todo el checklist marcado; si hay observaciones, pide describirlas (5 caracteres). Se frena si el vehículo o el conductor ya tienen otra jornada abierta, si la licencia falta o venció, si el vehículo no puede salir o si el odómetro baja.",
      },
      {
        boton: "Pausar / Enviar ubicación",
        hace: "Detiene o retoma el envío de la ubicación. Si se cae la señal, los puntos se guardan en el teléfono y se envían solos al volver.",
      },
      { boton: "Registrar carga", hace: "Abre Cargas de combustible para registrar la carga de esta jornada con la hora del momento." },
      {
        boton: "Cerrar jornada",
        hace: "Envía los puntos pendientes y pide odómetro final (no menor que el inicial), foto del tablero y un comentario. Calcula km reales, km por GPS y entregas; si no cuadran, se abre una alerta para el coordinador.",
      },
      {
        boton: "Filtro «Conductor»",
        hace: "Solo el coordinador o gerencia: abre la jornada de otro conductor para ayudarlo. En ese caso la ubicación no se envía desde este teléfono.",
      },
    ],
    pasos: [
      "Abre App · Jornada en tu teléfono y permite la ubicación.",
      "Elige tu vehículo (sale primero el de tu ruta).",
      "Escribe el odómetro y toma la foto del tablero.",
      "Marca cada punto del checklist; si algo está mal, descríbelo.",
      "Pulsa «Iniciar jornada» y deja la pantalla abierta durante la ruta.",
      "Al volver, pulsa «Cerrar jornada» con el odómetro final y la foto.",
    ],
    dudas: [
      {
        pregunta: "¿Qué pasa si cierro el navegador o bloqueo el teléfono?",
        respuesta: "Se deja de enviar la ubicación: el mapa marca «GPS silencioso» y se abre una alerta. La jornada sigue abierta; vuelve a abrir esta pantalla para seguir enviando.",
      },
      {
        pregunta: "¿Por qué no puedo iniciar la jornada?",
        respuesta: "Revisa los motivos en rojo del vehículo (SOAT, revisión técnica, taller, mantenimiento vencido), el aviso de tu licencia o si alguien ya está en jornada con ese vehículo.",
      },
      {
        pregunta: "¿Dónde anoto la temperatura de la caja?",
        respuesta: "Aquí no hay dónde. La lectura manual la registra el coordinador en Temperatura de vehículos.",
      },
    ],
    claves: ["app del conductor", "iniciar jornada", "cerrar jornada", "checklist", "foto del tablero", "enviar ubicación", "repartidor"],
  },
};
