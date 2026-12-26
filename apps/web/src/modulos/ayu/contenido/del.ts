// Ayuda del módulo Delivery (pantallas del Planificador de rutas a Vehículos). Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasDel2 } from "./del-2";

export const ayudaDel: AyudaModulo = {
  modulo: "DEL",
  resumen:
    "Aquí se arma y se controla el reparto: se crean las rutas del día, se asignan vehículo y repartidor (o una empresa de delivery), se cargan las bolsas por escaneo, el repartidor entrega desde su app y al volver se liquida el efectivo. También se siguen las rutas en el mapa, los envíos a provincia, las empresas de delivery y los vehículos.",
  pantallas: {
    "DEL-01": {
      queHaces:
        "Armas las rutas del día. Ves los pedidos de delivery de la fecha y el local elegidos, en una tabla y en el mapa, con su zona, franja, peso y monto por cobrar. Arriba tienes las cifras «Pedidos del día», «Listos sin ruta», «Por preparar sin ruta» y «Rutas del día». A la derecha está la lista de rutas con sus paradas en orden y la capacidad usada del vehículo. El orden de las paradas se calcula solo: parte de la parada más cercana al local y corrige los cruces para que el recorrido sea corto.",
      acciones: [
        {
          boton: "Filtros «Fecha de entrega», «Local» y «Zona»",
          hace: "Cambian los pedidos que ves. «Local» solo aparece si tu empresa tiene más de un local. Al cambiar la fecha o el local se quita lo que tenías marcado.",
        },
        {
          boton: "Buscador y filtro «Estado»",
          hace: "El buscador encuentra por número de pedido, cliente, dirección, zona o ruta. «Estado» muestra «Sin ruta», «Ya en ruta», «Listos», «En preparación» o «Confirmados».",
        },
        {
          boton: "Casilla de cada pedido / pin del mapa",
          hace: "Marca el pedido para la ruta. Tocar un pin libre en el mapa también lo marca (se pone verde). No se marcan pedidos que ya tienen ruta, que están en ruta o entregados.",
        },
        {
          boton: "Proponer rutas",
          hace: "Sugiere en cuántas rutas dividir los pedidos que aún no tienen ruta y qué pedidos van en cada una: respeta la franja de cada cliente, junta los pedidos de una misma zona, no pasa la capacidad de los vehículos libres del local (deja un 10 % de margen) y pone hasta 25 paradas por ruta. Muestra cada ruta en el mapa con su peso, sus km aproximados y un vehículo sugerido. Puedes desmarcar las rutas que no quieras; nada se guarda hasta que tocas «Crear». Después mueves, quitas o agregas pedidos como siempre, y el vehículo y el repartidor se asignan en «Asignar». Solo aparece para hoy o días siguientes y si hay pedidos sin ruta.",
        },
        {
          boton: "Crear ruta",
          hace: "Abre «Nueva ruta» con los pedidos marcados. Eliges la franja de la ruta, que da el código de la ruta y la hora de salida para las horas estimadas. Al crearla te lleva a su Hoja de ruta. No se crea si ya existe una ruta con ese código ese día, si un pedido no es de delivery, es de otro local, no tiene zona o ya está en otra ruta.",
        },
        {
          boton: "Agregar a ruta",
          hace: "Suma los pedidos marcados a una ruta del día que aún no sale (planificada o cargando).",
        },
        {
          boton: "Poner pin",
          hace: "Aparece en un pedido cuya dirección no tiene ubicación. Te lleva a marcar el pin de esa dirección del cliente y vuelve al mismo día del planificador.",
        },
        {
          boton: "«Asignar» y «Hoja de ruta» en cada ruta",
          hace: "«Asignar» abre la pantalla Asignación del mismo día (solo en rutas que no han salido). «Hoja de ruta» abre las paradas de esa ruta.",
        },
      ],
      pasos: [
        "Elige la fecha de entrega y, si tienes varios locales, el local.",
        "Filtra por zona o por estado «Sin ruta» para ver lo pendiente.",
        "Si un pedido dice «Poner pin», pulsa y marca la ubicación antes de rutearlo.",
        "Marca los pedidos en la tabla o tocando sus pines en el mapa.",
        "Pulsa «Crear ruta», elige la franja y confirma; o pulsa «Agregar a ruta» para sumarlos a una ruta existente.",
        "Revisa en la tarjeta de la ruta la capacidad usada y pulsa «Asignar» para ponerle vehículo y repartidor.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo los botones «Crear ruta» y «Agregar a ruta»?",
          respuesta: "Solo aparecen si tu rol puede planificar rutas. «Agregar a ruta» además se apaga si no hay ninguna ruta del día que aún no haya salido.",
        },
        {
          pregunta: "¿Por qué no puedo marcar un pedido?",
          respuesta: "Ya tiene ruta, ya salió o ya se entregó. Si quieres cambiarlo de ruta, usa «Mover» en la Hoja de ruta.",
        },
      ],
      claves: ["armar rutas", "planificar reparto", "rutear pedidos", "mapa de pedidos", "crear ruta", "zonas de reparto"],
    },

    "DEL-02": {
      queHaces:
        "Asignas cada ruta del día: si es propia o alquilada, con su vehículo y repartidor; si es de tercero, con la empresa de delivery. Ves las cifras «Rutas del día», «Pendientes de asignar», «Flota propia / alquilada» y «Por tercero», y un aviso amarillo con los vehículos cuyo SOAT o revisión técnica están por vencer o vencidos. Un vehículo con esos documentos vencidos no sale.",
      acciones: [
        { boton: "Filtros «Fecha» y «Local»", hace: "Muestran las rutas de ese día y local. «Local» solo aparece si hay más de uno." },
        {
          boton: "Modalidad",
          hace: "Elige «Propia», «Alquilada» o «Tercero». Con propia o alquilada solo ves los vehículos del local de esa misma propiedad; con tercero eliges la empresa de delivery activa.",
        },
        {
          boton: "Vehículo y Repartidor",
          hace: "Elige el vehículo (con su tipo y capacidad) y el repartidor. Los vehículos que no están activos aparecen apagados. Si el vehículo tiene documentos por vencer, lo ves en etiquetas de color.",
        },
        {
          boton: "Pago y Monto (S/)",
          hace: "Indica si al repartidor se le paga «Jornal» o «Por entrega» y cuánto. Al elegir al repartidor se llena con su pago habitual, si lo tiene. El monto no puede ser negativo.",
        },
        {
          boton: "Agregar vehículo",
          hace: "Aparece si el local no tiene vehículos de esa modalidad y tu rol puede gestionar vehículos. Abre el alta en Vehículos y vuelve a esta asignación.",
        },
        {
          boton: "Guardar asignación",
          hace: "Guarda la asignación. Se frena si falta vehículo o repartidor (o la empresa en tercero), si el vehículo no está activo o tiene el SOAT o la revisión técnica vencidos o sin registrar. Te avisa, sin frenar, si la ruta pesa más que la capacidad del vehículo o si el vehículo o el repartidor ya están en otra ruta ese día.",
        },
        {
          boton: "Cancelar ruta",
          hace: "Pide un motivo y cancela la ruta. Sus pedidos quedan libres para otra ruta.",
        },
      ],
      pasos: [
        "Elige la fecha y, si hace falta, el local.",
        "En la tarjeta de la ruta, elige la modalidad.",
        "Para propia o alquilada, elige vehículo y repartidor y revisa el pago; para tercero, elige la empresa de delivery.",
        "Pulsa «Guardar asignación» y lee los avisos amarillos (capacidad o ruta repetida).",
        "Haz clic en la tarjeta para abrir la Hoja de ruta y empezar la carga.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja guardar con un vehículo?",
          respuesta: "Su SOAT o su revisión técnica están vencidos o sin registrar para la fecha de la ruta, o el vehículo no está activo. Renueva el documento en Vehículos o elige otro vehículo. Las bicicletas no piden estos documentos.",
        },
        {
          pregunta: "¿Por qué la tarjeta dice «La ruta ya salió: la asignación no cambia»?",
          respuesta: "Una ruta en ruta, de vuelta o liquidada ya no cambia de vehículo, repartidor ni empresa. También lo ves si tu rol no puede planificar rutas.",
        },
      ],
      claves: ["asignar repartidor", "asignar vehículo", "motorizado", "tercerizar ruta", "SOAT vencido", "jornal"],
    },

    "DEL-03": {
      queHaces:
        "Ves una ruta completa: su estado, vehículo y repartidor (o empresa), y las cifras «Paradas», «Peso total», «Distancia» y «Por cobrar». Debajo están las paradas en orden, cada una con pedido, cliente, dirección y referencia, franja, hora estimada de llegada, bolsas, peso, teléfono enmascarado y monto por cobrar. Mientras la ruta no sale, cargas sus bolsas por escaneo y la marcas en ruta. También ves el mapa de la ruta y su bitácora. Si entras sin elegir ruta, ves las rutas de la fecha para abrir una.",
      acciones: [
        {
          boton: "Escáner de bolsas",
          hace: "En «Carga del vehículo» escaneas o escribes el código de cada bolsa, de la última parada a la primera. Te avisa con sonido si la bolsa ya estaba cargada o si es de otra ruta. Lo usan el repartidor y quien planifica.",
        },
        {
          boton: "Marcar EN RUTA",
          hace: "Se habilita cuando la ruta tiene asignación completa y todas sus bolsas cargadas; si no, ves la lista de lo que falta. Pide el odómetro del vehículo (vacío usa el último; no puede ser menor). Al salir, los pedidos pasan a «En ruta». Después manda a cada cliente su aviso «va en camino» con el botón de su parada.",
        },
        {
          boton: "Orden sugerido / flechas / «Guardar orden»",
          hace: "«Orden sugerido» recalcula el orden por cercanía. Con las flechas subes o bajas paradas y luego pulsas «Guardar orden». Solo antes de salir y si planificas rutas.",
        },
        {
          boton: "Mover / Quitar",
          hace: "«Mover» pasa la parada a otra ruta del mismo día que aún no sale. «Quitar» la saca de la ruta con un motivo opcional y el pedido queda libre.",
        },
        {
          boton: "Aviso «va en camino»",
          hace: "Con la ruta en ruta y la parada pendiente, abre WhatsApp con un mensaje listo para el cliente con su enlace de seguimiento y su código de entrega.",
        },
        {
          boton: "Marcar vuelta al local",
          hace: "Aparece cuando todas las paradas están cerradas. Pide el odómetro final, que no puede ser menor que el de salida.",
        },
        {
          boton: "«Imprimir PDF», «Ver en el mapa» y «Liquidar»",
          hace: "«Imprimir PDF» descarga la hoja de ruta. «Ver en el mapa» abre Seguimiento en mapa. «Liquidar» aparece cuando una ruta propia o alquilada volvió y abre la Liquidación.",
        },
      ],
      pasos: [
        "Elige la fecha y abre la ruta.",
        "Revisa el orden de las paradas; si quieres, pulsa «Orden sugerido» o ajústalo con las flechas y guarda.",
        "Escanea cada bolsa empezando por la última parada, para que la primera quede a mano.",
        "Cuando no falte nada, pulsa «Marcar EN RUTA» y escribe el odómetro.",
        "Al cerrar todas las paradas, pulsa «Marcar vuelta al local» y luego «Liquidar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué «Marcar EN RUTA» está apagado?",
          respuesta: "Debajo del escáner ves lo que falta: puede faltar el vehículo y el repartidor (o la empresa), alguna bolsa por cargar o paradas en la ruta. La ruta sale solo con todas sus bolsas cargadas.",
        },
        {
          pregunta: "¿Puedo quitar una parada cuando la ruta ya salió?",
          respuesta: "No. Con la ruta en ruta, la parada se cierra desde la app del repartidor como entregada o no entregada.",
        },
      ],
      claves: ["hoja de reparto", "paradas", "cargar bolsas", "escanear bolsas", "salida de ruta", "orden de entrega", "imprimir ruta"],
    },

    "DEL-04": {
      queHaces:
        "Es la app del repartidor en el celular. Ves tus rutas de hoy con su avance y la siguiente parada. Al abrir una ruta ves arriba el mapa con el local, tus paradas numeradas (verde entregada, rojo no entregada), tu última posición y el recorrido que falta; debajo, cuánto llevas cobrado, las paradas en orden con hora estimada, bolsas y monto por cobrar, y un aviso si vas atrasado para la franja. Funciona sin señal: lo que haces se guarda en el teléfono y se envía solo al volver la conexión. Con la ruta en curso, la app envía tu posición cada cierto tiempo.",
      acciones: [
        { boton: "Clic en una ruta / en una parada", hace: "La ruta abre sus paradas; la parada abre la pantalla de la parada para entregar." },
        { boton: "Cargar bolsas y salir", hace: "Aparece antes de salir. Te lleva a la Hoja de ruta para escanear las bolsas y marcar la salida." },
        { boton: "Ir a la parada / Ir con Waze", hace: "Con la ruta en curso, abre la navegación de Google Maps o de Waze hacia la siguiente parada pendiente." },
        {
          boton: "Ruta completa",
          hace: "Abre Google Maps con tus paradas pendientes en orden, como el enlace que antes se armaba a mano. Google acepta hasta 10 paradas por enlace: si tienes más, lleva las próximas 10 y, al cerrar paradas, el botón toma las siguientes.",
        },
        {
          boton: "Ver esquema / Ver calles",
          hace: "Cambia el mapa a un plano sin calles con las paradas y el recorrido. Si las calles no cargan (sin señal), el mapa pasa solo al plano. Toca un número del mapa para abrir esa parada.",
        },
        {
          boton: "Pedir apoyo",
          hace: "Con la ruta en curso y paradas pendientes, eliges qué paradas no alcanzas, el motivo y el atraso estimado. Control las pasa a otra ruta o autoriza un motorizado externo.",
        },
        { boton: "«Gastos», «Mensajes» y «Liquidación»", hace: "Abren tus gastos de la ruta, los mensajes con control y, cuando volviste, tu liquidación." },
        {
          boton: "Sincronizar ahora",
          hace: "Aparece cuando hay acciones guardadas en el teléfono. Las envía en el momento; si alguna fue rechazada, ves el motivo y puedes quitarla.",
        },
        { boton: "Barra inferior", hace: "«Rutas», «Parada», «Gastos», «Mensajes» y «Liquidar» te llevan a cada parte de la app." },
      ],
      pasos: [
        "Abre la app y elige tu ruta de hoy.",
        "Si aún no sales, pulsa «Cargar bolsas y salir» y carga todas las bolsas.",
        "Con la ruta en curso, pulsa «Ir a la parada» (o «Ir con Waze») para navegar a la siguiente, o «Ruta completa» para llevar todas en Google Maps.",
        "Toca la parada para registrar la llegada, el cobro y la entrega.",
        "Si no llegas a tiempo, pulsa «Pedir apoyo».",
        "Al terminar, vuelve al local y entra a «Liquidación».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si me quedo sin señal?",
          respuesta: "Sigue trabajando: las llegadas, cobros, entregas y no entregados se guardan en el teléfono y se envían solos al volver la señal. Arriba ves cuántas acciones esperan; no borres los datos de la app mientras tanto.",
        },
        {
          pregunta: "¿Por qué no veo ninguna ruta?",
          respuesta: "No tienes rutas asignadas hoy. Pide a coordinación que te asigne en la pantalla Asignación.",
        },
      ],
      claves: ["app del repartidor", "mis rutas", "motorizado", "sin conexión", "pedir apoyo", "celular", "mapa", "waze", "ruta completa", "google maps"],
    },

    "DEL-05": {
      queHaces:
        "Es la parada en la app del repartidor. Ves el cliente, la dirección con su referencia, la franja, la hora estimada, las bolsas, el teléfono enmascarado, la nota del pedido y cuánto cobrar (o si ya está pagado). Desde aquí navegas, avisas que llegaste, llamas o escribes, cobras y cierras la parada como entregada, entregada con rechazo o no entregada. Si entras sin elegir parada, se abre la siguiente pendiente de tu ruta activa. Las acciones solo se habilitan con la ruta en ruta.",
      acciones: [
        { boton: "Mapa", hace: "Arriba ves la parada, el local y tu última posición. «Ver esquema» lo cambia a un plano sin calles; sin señal pasa solo al plano." },
        { boton: "Navegar / Ir con Waze / «Llegué»", hace: "«Navegar» abre Google Maps y «Ir con Waze» abre Waze hacia el pin (sin pin, va al centro de la zona). «Llegué» registra la llegada con tu posición." },
        {
          boton: "Llamar / WhatsApp",
          hace: "Abre la llamada o el chat con el cliente, con un saludo listo. No ves el número completo y el contacto queda registrado. «Llamar» se apaga si el cliente solo usa WhatsApp.",
        },
        {
          boton: "Cobrar",
          hace: "Registra el cobro contra entrega por el monto exacto de la parada, solo con los medios de la empresa: efectivo, Yape o Plin de la empresa (piden el número de operación) o POS (pide los 4 últimos dígitos de la tarjeta). Un número de operación ya usado no se acepta. El efectivo queda en tu caja de repartidor.",
        },
        {
          boton: "Entregado",
          hace: "Se habilita cuando no queda nada por cobrar. Pide la foto del pedido entregado y el código de 4 dígitos que recibió el cliente o su firma; puedes anotar quién recibe. Si la entrega se toma lejos del pin, control recibe un aviso.",
        },
        {
          boton: "Entregar con rechazo",
          hace: "Para cuando el cliente se queda con parte del pedido: marcas qué devuelve, cuánto y por qué. El cobro baja en lo devuelto, cobras el resto y la mercadería vuelve al local. También pide foto y código o firma.",
        },
        {
          boton: "No entregado",
          hace: "Pide el motivo (cliente ausente, dirección errada, rechazo, sin pago, entre otros) y una foto de fachada, timbre o producto. Con el motivo «Otro» debes escribir qué pasó. Las bolsas vuelven al almacén.",
        },
        { boton: "Incidencia", hace: "Envía a control un aviso de pedido cruzado, producto dañado, faltante, reclamo, problema con el vehículo u otro, con un detalle." },
        {
          boton: "Derivar",
          hace: "Entrega el pedido a un motorizado externo. Pide nombre, placa, costo del envío y tres fotos (motorizado, placa y producto). El costo entra como gasto de la ruta; un cobro pendiente lo confirma control.",
        },
      ],
      pasos: [
        "Pulsa «Navegar» para llegar a la dirección.",
        "Al llegar, pulsa «Llegué». Si no encuentras la casa, usa «Llamar» o «WhatsApp».",
        "Si hay monto por cobrar, enseña el ticket de entrega, pulsa «Cobrar» y registra el medio.",
        "Pulsa «Entregado», toma la foto y escribe el código del cliente o pide su firma.",
        "Si no se pudo entregar, pulsa «No entregado» con el motivo y la foto.",
        "Pulsa «Siguiente parada» para seguir con la ruta.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué «Entregado» está apagado?",
          respuesta: "Hay un monto por cobrar. Cobra primero con «Cobrar»; si el cliente no paga, marca «No entregado» con el motivo «Sin pago».",
        },
        {
          pregunta: "El cliente no tiene el código, ¿qué hago?",
          respuesta: "El código llega en el mensaje «va en camino». Si no lo encuentra, cambia a la pestaña «Firma» y pide que firme en la pantalla.",
        },
        {
          pregunta: "El cliente quiere pagar un monto distinto, ¿puedo cambiarlo?",
          respuesta: "No. El cobro es por el monto de la parada. Si paga distinto, registra una incidencia; si devuelve parte del pedido, usa «Entregar con rechazo».",
        },
      ],
      claves: ["entregar pedido", "cobro contra entrega", "código de entrega", "firma del cliente", "no entregado", "rechazo parcial", "motorizado externo"],
    },

    "DEL-06": {
      queHaces:
        "Liquidas las rutas que volvieron con el efectivo que entrega el repartidor. En la lista ves las cifras «Rutas por liquidar», «Con diferencia por aprobar» y «Liquidaciones (30 días)», las rutas por liquidar con su efectivo esperado y la tabla de liquidaciones de los últimos 30 días. Al abrir una ruta ves el «Efectivo a entregar» (cobrado en efectivo menos gastos pagados con ese efectivo), los «Cobros digitales», los cobros de la ruta y los gastos del repartidor. La liquidación queda registrada en caja.",
      acciones: [
        { boton: "Clic en una ruta por liquidar o en una liquidación", hace: "Abre la liquidación de esa ruta. El buscador de la tabla encuentra por liquidación, ruta, repartidor o quien recibió." },
        {
          boton: "Registrar liquidación",
          hace: "Escribes el «Efectivo contado (S/)» y ves la diferencia. Si hay diferencia, debes escribir su motivo (5 caracteres o más). El repartidor no puede recibir su propia liquidación, y las rutas de tercero no se liquidan aquí. El efectivo pasa a una caja del local.",
        },
        {
          boton: "Aprobar la diferencia",
          hace: "Aparece en una liquidación «Con diferencia» para quien puede aprobar. No la aprueba quien la registró ni el repartidor. Al aprobarla, la ruta queda liquidada.",
        },
        {
          boton: "Llegué al local",
          hace: "Si la ruta sigue en curso, el repartidor marca su llegada con el odómetro opcional. Solo funciona si todas las paradas están cerradas.",
        },
      ],
      pasos: [
        "Si eres repartidor: cierra todas tus paradas, vuelve al local y pulsa «Llegué al local».",
        "Entrega el efectivo en caja o a coordinación. Ellos lo cuentan y registran la liquidación.",
        "Si tú recibes el dinero: abre la ruta desde «Por liquidar».",
        "Revisa los cobros de la ruta y los gastos del repartidor.",
        "Cuenta el efectivo que te entrega el repartidor y escríbelo en «Efectivo contado (S/)».",
        "Si hay diferencia, escribe el motivo.",
        "Pulsa «Registrar liquidación». Si quedó con diferencia, otra persona debe pulsar «Aprobar la diferencia».",
      ],
      dudas: [
        {
          pregunta: "Soy repartidor, ¿por qué no puedo registrar mi liquidación?",
          respuesta: "Quien entrega el efectivo no lo recibe. Entrega el efectivo en caja o a coordinación y ellos registran la liquidación.",
        },
        {
          pregunta: "¿Qué pasa con lo que el repartidor pagó con su dinero?",
          respuesta: "Ves un aviso con ese monto: no se resta del efectivo a entregar y se le reembolsa aparte.",
        },
      ],
      claves: ["liquidar repartidor", "rendición de efectivo", "cuadre de ruta", "efectivo del delivery", "diferencia de caja"],
    },

    "DEL-07": {
      queHaces:
        "Ves dónde va cada ruta del día: la última posición del repartidor, las paradas pendientes, atrasadas, entregadas y no entregadas, y las entregas tomadas lejos del pin. Arriba están las cifras «Rutas en curso», «Paradas totales», «Entregadas hoy», «Atrasadas» y «Fuera del radio». La pantalla se actualiza sola cada minuto. Es de consulta: no cambia nada de las rutas.",
      acciones: [
        { boton: "Filtros «Fecha» y «Local»", hace: "Muestran las rutas de ese día y local. «Local» solo aparece si hay más de uno." },
        { boton: "Mapa en vivo", hace: "Muestra la posición actual (azul) y las paradas por color: pendiente, atrasada, entregada y no entregada. Cada ruta tiene su recorrido." },
        {
          boton: "Clic en la tarjeta de una ruta",
          hace: "Deja en el mapa solo esa ruta y despliega sus paradas con hora estimada y si están atrasadas o fuera del radio. Púlsala otra vez para ver todas.",
        },
        { boton: "Abrir hoja de ruta / clic en la tabla", hace: "Abre la Hoja de ruta de esa ruta. El buscador de la tabla encuentra por ruta, repartidor o placa." },
        { boton: "Aviso «Entregas a más de … m del pin»", hace: "Lista las entregas cuya prueba se tomó lejos de la dirección del cliente, para revisarlas." },
      ],
      pasos: [
        "Elige la fecha y, si hace falta, el local.",
        "Mira las cifras de atrasadas y fuera del radio.",
        "Pulsa la tarjeta de una ruta para ver solo su recorrido y sus paradas.",
        "Si una ruta va atrasada, abre su hoja de ruta o coordina apoyo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué una ruta no muestra posición?",
          respuesta: "La posición llega cuando el repartidor tiene la app abierta con la ruta en curso. Sin señal, se envía después; la columna «Última señal» dice la hora de la última que llegó.",
        },
      ],
      claves: ["rastreo", "GPS repartidor", "dónde está el motorizado", "rutas en vivo", "atrasos", "fuera del radio"],
    },

    "DEL-08": {
      queHaces:
        "Consultas y copias el enlace de seguimiento de cada pedido de delivery del día. Es la página que ve el cliente: el estado de su pedido, la hora estimada y el nombre de pila del repartidor, sin datos de otros clientes. Cada enlace tiene un código al azar y vence 48 horas después de la entrega. Arriba ves «Pedidos del día», «En ruta», «Entregados» y «Enlaces consultados».",
      acciones: [
        { boton: "Filtros «Fecha de entrega», «Local» y «Estado»", hace: "Eligen los pedidos que ves. El buscador encuentra por pedido, cliente o ruta." },
        { boton: "Ver enlace", hace: "Muestra el enlace del pedido y cuándo vence. Si el pedido aún no tenía enlace, se crea en ese momento." },
        { boton: "Copiar / Abrir", hace: "«Copiar» lo deja listo para pegarlo en un mensaje. «Abrir» muestra la página tal como la ve el cliente." },
        {
          boton: "Anular",
          hace: "Solo para quien planifica rutas. El cliente ya no podrá abrir ese enlace; al volver a pulsar «Ver enlace» se crea uno nuevo.",
        },
      ],
      pasos: [
        "Elige la fecha de entrega y busca el pedido.",
        "Pulsa «Ver enlace».",
        "Pulsa «Copiar» y pégalo en el chat con el cliente.",
        "Si enviaste el enlace a quien no debías, pulsa «Anular» y genera uno nuevo.",
      ],
      dudas: [
        {
          pregunta: "¿El cliente ve la ubicación del repartidor?",
          respuesta: "Solo mientras su pedido va en camino y la posición es reciente, de forma aproximada y sin el recorrido ni las otras paradas.",
        },
      ],
      claves: ["link de seguimiento", "rastrear pedido", "seguimiento del cliente", "compartir enlace", "dónde está mi pedido"],
    },

    "DEL-09": {
      queHaces:
        "Ves las empresas de delivery y registras sus tarifas. Las empresas se registran en Maestros como proveedores de tipo «empresa de delivery»; aquí solo van sus tarifas. Cada empresa aparece en una tarjeta con su RUC, teléfono, rutas del mes y tarifas vigentes. La tabla muestra todas las tarifas con «Empresa», «Zona», «Base», «Tarifa», «Vigencia» y «Estado». La tarifa de una zona manda sobre la general.",
      acciones: [
        { boton: "Filtro «Empresa» y buscador", hace: "Muestran las tarifas de una empresa o buscan por empresa, zona o base." },
        {
          boton: "Tarifa",
          hace: "En la tarjeta de la empresa, abre «Nueva tarifa»: eliges la zona (o todas las zonas), la base «Por envío», «Por kg» o «Por día», el monto y la vigencia «Desde» y «Hasta». No se guarda si se cruza con otra tarifa vigente de la misma zona: primero ponle fecha de fin a la anterior.",
        },
        { boton: "Editar", hace: "Cambia una tarifa activa con las mismas reglas de vigencia." },
        { boton: "Anular", hace: "Anula la tarifa con un motivo obligatorio. Deja de usarse en la conciliación." },
      ],
      pasos: [
        "Registra la empresa en Maestros como proveedor de tipo empresa de delivery.",
        "Vuelve aquí y pulsa «Tarifa» en su tarjeta.",
        "Elige la zona o deja «Todas las zonas», la base y el monto.",
        "Pon la fecha «Desde» y, si la tarifa tiene fin, la fecha «Hasta».",
        "Pulsa «Guardar» y revisa que diga «Vigente» en la tabla.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo los botones «Tarifa», «Editar» y «Anular»?",
          respuesta: "Solo aparecen si tu rol puede gestionar las empresas de delivery.",
        },
        {
          pregunta: "¿Cómo se calcula una tarifa «Por día»?",
          respuesta: "El monto del día se reparte entre los envíos de esa empresa ese día al conciliar su factura.",
        },
      ],
      claves: ["tercero", "courier", "empresa de reparto", "tarifas de envío", "proveedor de delivery"],
    },

    "DEL-10": {
      queHaces:
        "Concilias la factura de una empresa de delivery. Al registrarla, se compara con sus envíos del período (entregados y no entregados de sus rutas de tercero) por la tarifa vigente de cada día. Si la diferencia no pasa la tolerancia, queda «Conciliada»; si la pasa, «Observada». Arriba ves «Facturas», «Total facturado», «Total esperado» y «Diferencia neta».",
      acciones: [
        {
          boton: "Conciliar factura",
          hace: "Abre el formulario: empresa, número de factura, emisión, período e importe facturado. Mientras llenas ves lo esperado y la diferencia. Puedes pegar el detalle, una línea por envío con número de pedido y monto. Una factura ya conciliada no se vuelve a conciliar. Solo aparece si tu rol puede conciliar.",
        },
        { boton: "Filtro «Estado» y buscador", hace: "Muestran las facturas conciliadas, observadas o pendientes, o buscan por número de factura o empresa." },
        {
          boton: "Clic en una factura",
          hace: "Abre su detalle con lo facturado, lo esperado y la diferencia, y cada línea con su cruce: «Coincide», «Monto distinto», «No registrado» (cobrado sin envío) o «No facturado» (envío sin cobrar).",
        },
      ],
      pasos: [
        "Pulsa «Conciliar factura» y elige la empresa.",
        "Escribe el número de factura, el período que cubre y el importe facturado.",
        "Si tienes el detalle, pega una línea por envío: número de pedido y monto.",
        "Revisa lo esperado y la diferencia, y pulsa «Conciliar».",
        "Si quedó observada, abre la factura y filtra por cruce para ver qué líneas no cuadran.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué lo esperado sale en cero?",
          respuesta: "La empresa no tiene envíos en ese período o no tiene una tarifa vigente esas fechas. Revisa sus tarifas en Empresas de delivery y tarifas.",
        },
        {
          pregunta: "¿Puedo volver a registrar una factura observada?",
          respuesta: "Sí. Al conciliar otra vez la misma factura de la misma empresa se recalcula; solo no se puede repetir una que ya quedó conciliada.",
        },
      ],
      claves: ["factura del courier", "cruce de envíos", "conciliar tercero", "factura observada", "cobro de empresa de delivery"],
    },

    "DEL-11": {
      queHaces:
        "Gestionas los pedidos que viajan por agencia a provincia. Arriba ves «Por preparar», «Envíos en curso», «Sin guía de remisión» y «Flete y empaque». La sección «Pedidos por enviar» lista los pedidos de provincia que aún no tienen envío. La tabla muestra cada envío con destino, agencia, embalaje, bultos, peso, guía, número de seguimiento, flete más empaque, lo cobrado al cliente y su estado.",
      acciones: [
        {
          boton: "Preparar envío",
          hace: "Abre el formulario del envío: agencia, destino, embalaje (caja térmica, tecnopor, caja, bolsa o cooler), bultos, peso, flete, empaque, lo cobrado al cliente, la guía de remisión del pedido, el número de seguimiento y notas. Los montos y el peso no pueden ser negativos.",
        },
        { boton: "Pestañas «En curso» y «Cerrados»", hace: "Separan los envíos preparados, en la agencia o en tránsito de los entregados, devueltos o perdidos." },
        { boton: "Filtro «Estado» y buscador", hace: "Filtran por estado o buscan por pedido, cliente, destino, agencia, guía o seguimiento." },
        { boton: "Editar", hace: "Cambia los datos de un envío preparado. Ya entregado a la agencia no se cambia." },
        {
          boton: "A agencia",
          hace: "Marca el envío como entregado a la agencia. Exige la guía de remisión electrónica enlazada, el número de seguimiento y que el pedido esté listo. El pedido pasa a «En ruta» y el flete y el empaque se cargan a los costos de reparto.",
        },
        {
          boton: "Botones de estado («En tránsito», «Entregado», «Devuelto», «Perdido»)",
          hace: "Avanzan el envío al siguiente estado posible. «Devuelto» y «Perdido» piden escribir qué pasó.",
        },
      ],
      pasos: [
        "En «Pedidos por enviar», pulsa «Preparar envío» en el pedido.",
        "Elige la agencia, revisa el destino y llena embalaje, bultos, peso y costos.",
        "Si el pedido aún no tiene guía de remisión, emítela en Comprobantes y luego elígela aquí.",
        "Cuando entregues el paquete, pulsa «A agencia» y escribe el número de seguimiento.",
        "Marca «En tránsito» y luego «Entregado» según avise la agencia.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja entregar el envío a la agencia?",
          respuesta: "Falta la guía de remisión electrónica del pedido, el número de seguimiento, o el pedido aún no está listo en Preparación.",
        },
      ],
      claves: ["envío a provincia", "agencia de transporte", "guía de remisión", "tracking", "flete", "encomienda"],
    },

    "DEL-12": {
      queHaces:
        "Registras los vehículos propios y alquilados de cada local. La tabla muestra placa, tipo, propiedad, local, capacidad, si es refrigerado, vencimiento de SOAT y revisión técnica con avisos de color, odómetro, rutas y mantenimiento del mes, y estado. Arriba ves «Flota total», «Activos», «Con alertas de documentos» y «Mantenimiento del mes». Un vehículo con el SOAT o la revisión técnica vencidos no puede salir a ruta; el aviso aparece días antes del vencimiento.",
      acciones: [
        {
          boton: "Vehículo",
          hace: "Abre «Nuevo vehículo»: placa, tipo, propiedad, estado, local, capacidad en kg, combustible, póliza y vencimiento del SOAT, vencimiento de la revisión técnica, kilometraje, refrigerado y notas. Un alquilado pide su proveedor y el alquiler por día. No se repite una placa.",
        },
        {
          boton: "Editar",
          hace: "Cambia los datos del vehículo. El kilometraje no puede bajar del último registrado, y un vehículo en ruta no cambia de estado hasta que vuelva.",
        },
        { boton: "Filtros «Propiedad» y «Estado»", hace: "Muestran propios o alquilados, y activos, en mantenimiento o de baja. El buscador encuentra por placa, tipo, local o proveedor." },
      ],
      pasos: [
        "Pulsa «Vehículo».",
        "Escribe la placa, elige tipo, propiedad y local, y la capacidad en kg.",
        "Si es alquilado, elige el proveedor y el alquiler por día.",
        "Registra las fechas de vencimiento del SOAT y de la revisión técnica.",
        "Pulsa «Guardar». Si llegaste desde Asignación, vuelves allí.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo los botones «Vehículo» y «Editar»?",
          respuesta: "Solo aparecen si tu rol puede gestionar vehículos.",
        },
        {
          pregunta: "¿Qué hago con un vehículo que está en el taller?",
          respuesta: "Edítalo y ponle el estado «En mantenimiento»: no aparecerá disponible en la asignación de rutas.",
        },
      ],
      claves: ["flota", "motos", "placa", "SOAT", "revisión técnica", "kilometraje", "vehículo alquilado"],
    },
    // De Costos de reparto en adelante: contenido/del-2.ts.
    ...pantallasDel2,
  },
  preguntas: [
    {
      pregunta: "¿Cuál es el recorrido completo de un reparto?",
      respuesta:
        "En el Planificador de rutas creas la ruta con los pedidos del día; en Asignación le pones vehículo y repartidor (o una empresa de delivery); en la Hoja de ruta se cargan las bolsas por escaneo y se marca la salida; el repartidor entrega desde su app; al cerrar todas las paradas marca la vuelta y en Liquidación entrega el efectivo.",
    },
    {
      pregunta: "¿Cómo sabe el cliente que su pedido va en camino?",
      respuesta:
        "Cuando la ruta sale, la coordinación le manda el aviso «va en camino» desde la Hoja de ruta: el botón de cada parada abre WhatsApp con el mensaje listo, su enlace de seguimiento y su código de entrega de 4 dígitos. Ese código se lo da al repartidor al recibir el pedido.",
    },
    {
      pregunta: "¿La app del repartidor funciona sin internet?",
      respuesta:
        "Sí. Las llegadas, cobros, entregas, no entregados e incidencias se guardan en el teléfono y se envían solos cuando vuelve la señal. La app muestra cuántas acciones esperan y un botón «Sincronizar ahora».",
    },
    {
      pregunta: "¿Por qué un vehículo no puede salir a ruta?",
      respuesta:
        "Tiene el SOAT o la revisión técnica vencidos o sin registrar para la fecha de la ruta, o no está activo. Actualiza sus datos en Vehículos o asigna otro vehículo.",
    },
    {
      pregunta: "¿Quién registra y aprueba la liquidación del repartidor?",
      respuesta:
        "La registra la caja o la coordinación, nunca el propio repartidor. Si el efectivo no cuadra, se escribe el motivo y la diferencia la aprueba otra persona, distinta de quien la registró.",
    },
  ],
};
