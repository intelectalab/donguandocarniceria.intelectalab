// Ayuda del módulo Bandeja omnicanal, segunda parte: de Costo de WhatsApp a Formularios y popups de la web.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/crm.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasCrm2: Record<string, AyudaPantalla> = {
  "CRM-11": {
    queHaces:
      "Ves lo que cuesta WhatsApp en el mes, mensaje a mensaje. Eliges el Mes (por defecto, el último con cobros) y la Marca, y ves las tarifas vigentes de Perú: marketing, utilidad, servicio (desde la respuesta 1001 del mes) y autenticación, con 4 decimales. Las cifras son: Costo del mes (cuántos mensajes se cobraron de cuántos), Proyección del mes (días transcurridos sobre el total), Gratis por anuncio (con el ahorro), Gratis por la cuota (más los de utilidad gratis en ventana) y Costo por pedido de WhatsApp entregado. Las pestañas Por número (con la barra de respuestas gratis usadas de 1000), Por marca (con barras), Por vendedora y Por pedido (con el cliente) muestran mensajes de servicio, utilidad y marketing, gratis por anuncio y costo, con buscador y el total. Cada costo queda con la tarifa con que se cobró y no se recalcula. Lo respondido desde la app del celular no se cobra, y los mensajes que quedaron «No enviado» tampoco.",
    acciones: [
      { boton: "Mes y Marca", hace: "Cambian el periodo y la marca de todas las cifras y pestañas." },
      { boton: "Pestañas Por número, Por marca, Por vendedora y Por pedido", hace: "Muestran el desglose con buscador, orden por columna y total al pie." },
      {
        boton: "Simulador › Calcular",
        hace: "Calcula un mes con las mismas tarifas a partir de pedidos al mes, números, respuestas por pedido, plantillas de utilidad fuera de ventana por pedido y la parte que llega por anuncio (0 a 1). Da servicio, utilidad y total. No guarda nada.",
      },
    ],
    pasos: [
      "Elige el mes y, si quieres, la marca.",
      "Mira el costo del mes y la proyección.",
      "Revisa en Por número qué número se acerca a sus 1000 respuestas gratis.",
      "Usa Por vendedora y Por pedido para ver dónde se gasta más.",
      "Prueba escenarios en la pestaña Simulador.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué hay tantos mensajes gratis?",
        respuesta: "Cada número tiene 1000 respuestas de servicio gratis al mes, la utilidad dentro de la ventana es gratis y los chats que llegan por un anuncio de clic a WhatsApp son gratis por 72 h.",
      },
      {
        pregunta: "¿Quién ve esta pantalla?",
        respuesta: "Solo los roles con acceso al costo de WhatsApp, como la gerencia. Las vendedoras no la ven.",
      },
    ],
    claves: ["costo de whatsapp", "gasto en mensajes", "tarifas de meta", "respuestas gratis", "proyección del mes", "costo por pedido", "simulador de costo"],
  },

  "CRM-12": {
    queHaces:
      "Revisas las alertas de control sobre lo que escriben las vendedoras: frases como «por fuera» o «mi yape», celulares de 9 dígitos y cuentas de 13 a 20 dígitos que no son de la empresa, productos que no vendemos, el borrado de un mensaje en la app del celular, los chats sin responder y la encuesta en la que el cliente dice que compró algo fuera de la web. Arriba hay cinco cifras que filtran al tocarlas: Abiertas, Gravedad alta abiertas, En revisión, Confirmadas del mes (y en total) y Descartadas. Hay barras de las abiertas y en revisión por vendedora (en rojo si alguna es de gravedad alta). La tabla muestra Fecha, Vendedora, Regla y su tipo, Gravedad, Coincidencia, Extracto, Fuente (chat, nota de voz, llamada, señal del sistema o encuesta) y Estado, con buscador y filtros Estado (por defecto abiertas y en revisión), Gravedad, Vendedora, Regla, Fuente, Marca, Desde y Hasta. Desde un chat se abre filtrada por esa conversación. Las alertas no se borran.",
    acciones: [
      {
        boton: "Clic en una alerta",
        hace: "Abre su ficha: estado, gravedad, coincidencia, fuente, extracto, chat, marca, quién la revisó y su nota, con la conversación completa debajo.",
      },
      { boton: "Ir al chat", hace: "Abre la conversación donde se dio la alerta." },
      {
        boton: "Tomar en revisión",
        hace: "Pasa la alerta abierta a «En revisión». Solo la supervisora o la gerencia, y nunca sobre una alerta propia.",
      },
      {
        boton: "Cerrar alerta",
        hace: "Elige Confirmada (se avisa a la gerencia) o Descartada (falso positivo) y escribe la nota, de al menos 5 caracteres. Una alerta cerrada no se reabre ni cambia.",
      },
      { boton: "Ver todas", hace: "Quita el filtro de un chat y vuelve a todas las alertas." },
    ],
    pasos: [
      "Toca «Gravedad alta abiertas» para empezar por lo más grave.",
      "Abre la alerta y lee la conversación completa.",
      "Pulsa «Tomar en revisión» para que nadie más la trabaje.",
      "Elige Confirmada o Descartada y escribe qué encontraste.",
      "Pulsa «Cerrar alerta».",
    ],
    dudas: [
      {
        pregunta: "¿La vendedora ve sus alertas?",
        respuesta: "No, ni en esta pantalla ni en el chat. Solo las ven quienes revisan.",
      },
      {
        pregunta: "Hay una alerta sobre mí, ¿qué hago?",
        respuesta: "Nada: nadie revisa una alerta sobre sí misma. La revisa la gerencia u otra supervisora.",
      },
    ],
    claves: ["alertas", "control de vendedoras", "ventas por fuera", "yape personal", "fraude", "revisar alerta", "falso positivo"],
  },

  "CRM-13": {
    queHaces:
      "Defines qué se considera fuera del canal oficial. Hay tres pestañas. «Reglas» muestra cada regla con su nombre y código, tipo (frase, celular ajeno, cuenta ajena, producto fuera del catálogo o señal del sistema), la frase o término, la gravedad, si está activa o apagada y cuántas alertas dio (y cuántas siguen abiertas); si un término ya está en el catálogo, lo dice y no alerta. Tiene buscador y filtros Tipo, Gravedad y Estado. «Identificadores oficiales» lista los números, el Yape, el Plin, las cuentas, el CCI, los correos y la web de la empresa, con tipo, valor, descripción, marca y estado, con buscador y filtros Tipo, Estado y Marca: lo que está aquí no alerta. «Probar un texto» muestra qué alertas daría un texto, sin crear ninguna. Las frases se comparan sin tildes ni mayúsculas y como palabra completa; el celular del propio cliente nunca alerta.",
    acciones: [
      {
        boton: "Nueva regla",
        hace: "Pide código (mayúsculas, números y guiones, de 3 a 20, sin repetir), nombre, tipo, gravedad, la frase o término (al menos 3 letras) y si está activa. Solo quien administra las reglas; la supervisión solo consulta y prueba.",
      },
      {
        boton: "Clic en una regla",
        hace: "La edita. El tipo no cambia (se crea otra y se apaga esta). Las señales del sistema (borrado en el celular, chat sin responder, encuesta) solo cambian su gravedad o se apagan. Las reglas no se borran.",
      },
      {
        boton: "Nuevo identificador y clic en uno",
        hace: "Agrega o edita un identificador oficial con tipo, valor (celulares de 9 dígitos o con código de país; CCI de 20 dígitos), descripción, marca (o todas) y estado. No se repite. El que deja de usarse se pasa a inactivo.",
      },
      { boton: "Probar", hace: "Muestra las reglas que dispararía el texto escrito, con su gravedad y la coincidencia. No crea alertas." },
    ],
    pasos: [
      "En «Identificadores oficiales», revisa que estén todos los números, Yape, Plin y cuentas de la empresa.",
      "En «Reglas», pulsa «Nueva regla» para sumar una frase o un término.",
      "Elige el tipo y la gravedad, escribe la frase y guarda.",
      "En «Probar un texto», pega un mensaje de ejemplo y pulsa «Probar».",
      "Si da alertas que no corresponden, ajusta la regla o agrega el identificador.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué «lechón» ya no alerta?",
        respuesta: "Un término del rubro alerta solo si ningún producto activo del catálogo lo contiene. Si hoy se vende, deja de alertar solo.",
      },
    ],
    claves: ["reglas de control", "frases prohibidas", "identificadores oficiales", "yape oficial", "cuentas de la empresa", "probar texto"],
  },

  "CRM-14": {
    queHaces:
      "Revisas cada semana una muestra de los chats que cada vendedora cerró sin pedido: el 10 % (mínimo 3) de los de la semana anterior. Eliges la Semana entre las 10 últimas (por defecto, la última con conversaciones que revisar) o buscas otra por fecha en «Otra semana». Ves Vendedoras en la muestra (sobre cuántas cerradas sin pedido), Conversaciones a revisar, Revisadas sobre el total y Observadas o incidentes. Hay una tarjeta por vendedora (muestra de cuántas cerradas y cuántas revisadas) que filtra la tabla al tocarla, con buscador si son muchas. La tabla muestra Contacto, Vendedora, Número, Cerrada (con su motivo), Resultado (Pendiente, Sin observaciones, Observada o Incidente) y Nota, con buscador y filtros Vendedora y Resultado. La muestra sale siempre igual para la misma semana.",
    acciones: [
      { boton: "Clic en una conversación", hace: "Abre la revisión con el chat completo y el enlace «Abrir el chat completo»." },
      {
        boton: "Registrar revisión",
        hace: "Elige el resultado y escribe la nota: obligatoria (al menos 5 caracteres) si es Observada o Incidente. Cada conversación se revisa una vez por semana y no cambia. Solo la supervisión; la gerencia consulta.",
      },
      { boton: "Tarjeta de una vendedora", hace: "Filtra la tabla por esa vendedora; al tocarla otra vez quita el filtro." },
    ],
    pasos: [
      "Elige la semana (por defecto, la última pendiente).",
      "Toca la tarjeta de una vendedora para ver su muestra.",
      "Abre cada conversación y léela.",
      "Elige el resultado y, si hay algo, escribe la nota.",
      "Pulsa «Registrar revisión» y sigue hasta completar la muestra.",
    ],
    dudas: [
      {
        pregunta: "¿Puedo revisar un chat que no está en la muestra?",
        respuesta: "No. Solo se registran las conversaciones de la muestra de esa semana.",
      },
    ],
    claves: ["muestreo", "auditoría de chats", "revisión semanal", "chats sin venta", "calidad de atención", "incidente"],
  },

  "CRM-15": {
    queHaces:
      "Sigues a los clientes que deberían volver a comprar. Cada cliente con al menos 3 pedidos entregados de una marca tiene su frecuencia: la mediana de días entre sus pedidos. La fecha esperada es su último pedido más esa frecuencia; la tarea de recompra se crea unos días antes (cuando faltan 7 o menos) para la última vendedora que lo atendió o sin responsable. Pasa a «En riesgo» al superar 1,5 veces su frecuencia sin comprar y a «Perdido» al superar 3 veces. Arriba ves Por avisar, En riesgo, Perdidos y Al día (filtran al tocarlas) y la Frecuencia mediana (con cuántos sin frecuencia aún), y cuándo se calculó. Las pestañas van por estado. La tabla muestra Cliente y celular, Marca, Pedidos, Frecuencia, Último pedido, Esperado, Estado, Tarea (responsable y vencimiento) y Promociones (acepta, dio de baja o sin registro), con buscador y filtros Marca, Responsable y Tarea. Se recalcula sola cada mañana.",
    acciones: [
      {
        boton: "Recalcular",
        hace: "Recalcula ahora las frecuencias, los estados y las tareas nuevas, sin duplicar. Solo la supervisión o quien administra los números.",
      },
      {
        boton: "Plantilla de recompra",
        hace: "Envía la plantilla de recompra aprobada por el chat de WhatsApp del cliente con esa marca. Solo roles que envían marketing y solo si el cliente acepta promociones; si no, aparece apagado. Falla si el cliente no tiene un chat de WhatsApp con la marca que puedas atender o no hay plantilla aprobada. Sin proveedor conectado queda «No enviado».",
      },
      { boton: "Ficha", hace: "Abre la ficha 360 del cliente." },
    ],
    pasos: [
      "Toca «Por avisar» para ver a quién toca contactar.",
      "Filtra por marca o por responsable.",
      "Si el cliente acepta promociones, pulsa «Plantilla de recompra».",
      "Si no, llámalo o escríbele cuando abra la ventana, y completa su tarea en Mis tareas.",
      "Revisa «En riesgo» y «Perdidos» para recuperarlos.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué el botón de la plantilla está apagado?",
        respuesta: "El cliente no tiene su «sí» a promociones vigente. Regístralo con evidencia en Consentimientos o desde su chat.",
      },
    ],
    claves: ["recompra", "clientes por volver", "frecuencia de compra", "clientes en riesgo", "clientes perdidos", "fidelización"],
  },

  "CRM-16": {
    queHaces:
      "Ves cómo calificaron los clientes su pedido. A las 2 h de entregado (y hasta 48 h) se envía sola una encuesta por el chat del pedido: dentro de la ventana como mensaje, y fuera como plantilla de utilidad si el pedido no usó sus 2; si no hay chat o ya las usó, queda «No enviada». Los pedidos de mostrador no reciben encuesta. Arriba ves Enviadas (y cuántas no salieron), Respondidas (con su porcentaje), Atención y Producto (promedio sobre 5), No recibió lo pedido y Compró fuera de la web (estas dos filtran al tocarlas). Hay barras de la atención por vendedora y por marca. La tabla muestra Pedido, Cliente, Marca, Vendedora, Envío (fecha y forma), Atención, Producto, Señal y Comentario, con buscador y filtros Señal, Envío, Marca, Vendedora, Desde y Hasta.",
    acciones: [
      {
        boton: "Clic en una encuesta",
        hace: "Abre su ficha: señal, envío, respuesta, vendedora, notas, si recibió lo que pidió, si compró fuera de la web y el comentario, con el enlace «Abrir el chat».",
      },
      {
        boton: "Registrar respuesta",
        hace: "Anota lo que respondió el cliente en el chat: atención y producto (1 a 5), si recibió lo que pidió, si compró algo que no está en la web y un comentario. Se registra una sola vez y no cambia. «No recibió lo que pidió» crea una tarea de seguimiento para la vendedora; «compró algo que no está en la web», además, una alerta de control. No se registra en una encuesta no enviada.",
      },
    ],
    pasos: [
      "Abre el chat del pedido y lee lo que respondió el cliente.",
      "Abre la encuesta en esta pantalla.",
      "Elige las notas de atención y producto y marca las casillas.",
      "Escribe el comentario y pulsa «Registrar respuesta».",
      "Toca «No recibió lo pedido» para revisar los casos con seguimiento.",
    ],
    dudas: [
      {
        pregunta: "¿Las respuestas se registran solas?",
        respuesta: "No. La encuesta se envía sola, pero lo que contesta el cliente lo registra la supervisión desde esta pantalla.",
      },
      {
        pregunta: "¿Una encuesta «enviada» le llegó al cliente?",
        respuesta: "Solo si el número tiene el proveedor oficial conectado. Sin proveedor, la encuesta figura como enviada en la ventana o como plantilla, pero su mensaje en el chat queda «No enviado».",
      },
    ],
    claves: ["encuesta", "satisfacción", "calificación del cliente", "posventa", "no recibió lo pedido", "opinión del cliente"],
  },

  "CRM-17": {
    queHaces:
      "Ves lo que tienes que hacer con tus clientes: Devolver llamada, Recompra, Seguimiento, Seguimiento de encuesta, Revisar alerta y Chat sin responder, cada una con su vencimiento. La supervisión tiene además la pestaña «Todo el equipo» y ve las tareas sin responsable. Arriba hay cuatro cifras que filtran: Abiertas, Vencidas, Vencen hoy y Hechas. Se ve como «Kanban» (Vencidas, Hoy, Próximos días y Hechas), «Agenda» (Hoy, Mañana, Resto de la semana y Más adelante) o «Lista» (Tipo, Cliente o chat con celular y pedido, Marca, Responsable, Vence, Detalle y Estado). Hay buscador por cliente, celular, pedido o detalle y filtros Estado y Vence (en lista), Tipo, Marca y Responsable (en el equipo). Si hay más de 300 abiertas, el tablero muestra las más próximas. La vista elegida se recuerda en tu navegador.",
    acciones: [
      { boton: "Abrir chat", hace: "Abre la conversación de la tarea." },
      {
        boton: "Llamar",
        hace: "En «Devolver llamada». Llama desde el sistema solo si la telefonía está encendida; si no, aparece apagado y hay que llamar desde el celular.",
      },
      {
        boton: "Hecha / Marcar hecha",
        hace: "Pide el resultado (qué pasó, al menos 3 caracteres). Solo la responsable o la supervisión. Una tarea hecha no se reabre ni cambia; las tareas no se borran.",
      },
      {
        boton: "Nueva actividad / Encargar actividad",
        hace: "La vendedora registra una actividad para sí; la supervisión la encarga a una vendedora de su equipo, que recibe un aviso. Pide tipo (Seguimiento, Devolver llamada o Recompra), marca, a quién, cliente (obligatorio en recompra), vencimiento (no en el pasado ni a más de un año) e indicación.",
      },
      { boton: "Clic en una tarea", hace: "Abre su detalle con el enlace al chat y a la ficha 360 del cliente." },
    ],
    pasos: [
      "Mira la columna «Vencidas» y empieza por ahí.",
      "Abre el chat o llama al cliente.",
      "Haz lo que pide la tarea.",
      "Pulsa «Hecha» y anota el resultado.",
      "Si hace falta volver a contactarlo, registra una nueva actividad con su fecha.",
    ],
    dudas: [
      {
        pregunta: "¿De dónde salen las tareas «Chat sin responder»?",
        respuesta: "Se crean solas cuando un chat pasa más de 15 minutos sin respuesta dentro del horario de atención. Si el chat está en cola, la tarea queda sin responsable y la toma la supervisión.",
      },
    ],
    claves: ["tareas", "pendientes", "agenda", "devolver llamada", "seguimiento", "actividades de venta", "recordatorios"],
  },

  "CRM-18": {
    queHaces:
      "Ves y registras los avisos y consentimientos de cada cliente según la ley de datos personales. Arriba ves Avisos de registro (enviados al primer mensaje), Marketing otorgado (registros de «sí»), Bajas de marketing (salen de las campañas) y Aceptan promociones hoy (clientes cuyo último registro es «sí»). La pestaña «Historial» muestra Fecha, Cliente o contacto, Propósito (aviso de registro, tratamiento de datos, marketing o encuestas), Estado (enviado, otorgado o baja), Canal, Marca, Evidencia y quién registró y cómo (automático, mensaje del cliente, registrado por el equipo, primer pedido o palabra clave), con buscador y filtros Propósito, Estado, Canal, Origen, Marca, Desde y Hasta. La pestaña «Textos del aviso por número» muestra el texto de cada número, cuántos avisos se enviaron y el último, y avisa si falta en uno que lo exige; los textos son provisionales hasta validarlos con el abogado. Los registros solo se agregan y vale el último.",
    acciones: [
      {
        boton: "Registrar consentimiento o baja",
        hace: "Buscas al cliente (ves si hoy acepta promociones), eliges propósito (tratamiento de datos, marketing o encuestas), canal (WhatsApp, teléfono, web o mostrador), marca (o todas), si otorga o es baja, y la evidencia de al menos 5 caracteres. El aviso de registro no se registra a mano: lo envía el sistema. Una baja de marketing queda también en el cliente y lo saca de las campañas. La vendedora solo registra para los clientes de sus chats.",
      },
      { boton: "Clic en un registro", hace: "Abre el detalle con el mensaje de evidencia y los enlaces «Abrir el chat» y «Ver ficha 360»." },
      { boton: "Números y cuentas", hace: "En la pestaña de textos, lleva a editar el aviso de cada número (si puedes administrarlos)." },
    ],
    pasos: [
      "Pulsa «Registrar consentimiento o baja».",
      "Busca al cliente por nombre, celular o documento.",
      "Elige el propósito, el canal y si otorga o es baja.",
      "Escribe la evidencia: qué dijo y dónde, o qué firmó.",
      "Pulsa «Registrar» y revisa el historial.",
    ],
    dudas: [
      {
        pregunta: "¿Puedo dar por hecho que un cliente acepta promociones?",
        respuesta: "No. El consentimiento nunca se presume: se registra con la evidencia de lo que dijo o firmó. Si escribe «BAJA» en el chat, la baja se registra sola.",
      },
    ],
    claves: ["consentimientos", "ley de datos personales", "baja de promociones", "aviso de registro", "permiso de marketing", "privacidad"],
  },

  "CRM-19": {
    queHaces:
      "Conectas los popups y formularios de tus tiendas WordPress para que cada envío entre como lead, con la página y la campaña de donde vino, sin plugins de CRM. Arriba ves Formularios (y cuántos activos), Leads de la web de los últimos 30 días, Sin atender (nuevos sin contactar, en rojo si alguno pasa un día) y Convertidos en cliente; si hay leads sin atender, un aviso te lleva a Leads. La tabla de formularios muestra el nombre y la marca, la dirección para el webhook (con botón para copiarla), cuántos recibió, el último y si está activo o pausado, con buscador y filtros Estado y Marca. Debajo está «Cómo conectarlo en WordPress» con los pasos para Elementor Pro, Contact Form 7, OptinMonster o Popup Maker y un formulario HTML propio, y los límites de envíos por hora y por visitante. Al final, «Últimos leads de la web» (los 30 más recientes) con fecha, contacto, formulario, campaña, página y estado, con buscador y filtros Estado y Formulario. El mismo teléfono o correo en 24 horas se suma al lead abierto.",
    acciones: [
      {
        boton: "Nuevo formulario",
        hace: "Pide nombre y marca (el lead entra con esa marca) y crea su dirección propia para pegar en el webhook del formulario. Solo si tu rol gestiona leads.",
      },
      { boton: "Copiar", hace: "Copia la dirección del formulario para pegarla en WordPress." },
      {
        boton: "Pausar y Activar",
        hace: "Una dirección pausada deja de recibir: los envíos se rechazan como formulario no encontrado o pausado.",
      },
      {
        boton: "Quitar",
        hace: "Pide confirmación y borra la dirección: deja de recibir. Los leads que ya entraron se quedan.",
      },
      { boton: "Clic en un lead", hace: "Lleva a la pantalla Leads (a la lista, no al lead elegido)." },
    ],
    pasos: [
      "Pulsa «Nuevo formulario», ponle nombre y elige la marca.",
      "Copia la dirección que aparece.",
      "En WordPress, agrega una acción «Webhook» al formulario o popup y pega la dirección.",
      "Nombra los campos nombre, telefono, email y mensaje, y manda la campaña como campo oculto si la tienes.",
      "Haz un envío de prueba y revisa que aparezca en «Últimos leads de la web».",
    ],
    dudas: [
      {
        pregunta: "¿Qué datos necesita un envío para entrar?",
        respuesta: "Al menos un teléfono o un correo. Si llega un campo oculto de robot lleno, se responde como recibido pero no se guarda nada.",
      },
    ],
    claves: ["formularios web", "popups", "wordpress", "webhook", "leads de la web", "elementor", "contact form"],
  },
};
