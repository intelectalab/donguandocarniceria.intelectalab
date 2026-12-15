// Ayuda del módulo Pedidos. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaPed: AyudaModulo = {
  modulo: "PED",
  resumen:
    "Aquí se registran los pedidos de todos los canales (WhatsApp, teléfono, web, redes, mostrador, B2B y consignación) y se siguen hasta cerrarlos. Un pedido nace en borrador y no se confirma hasta tener todos sus datos obligatorios.",
  pantallas: {
    "PED-01": {
      queHaces:
        "Ves todos los pedidos de los canales en una sola lista. Arriba tienes las cifras de la vista (pedidos, borradores con datos faltantes, avisos de peso pendientes y descuentos por aprobar) y unas píldoras con la cantidad de pedidos por estado. Cada pedido muestra avisos de color cuando algo lo frena: «Faltan datos», «Aviso de peso», «Franja llena», «Descuento por aprobar» o «Sin stock».",
      acciones: [
        { boton: "Nuevo pedido", hace: "Abre el formulario para crear un pedido. Solo aparece si tu rol puede crear pedidos." },
        { boton: "Exportar", hace: "Descarga en Excel los pedidos con los filtros que tengas puestos." },
        {
          boton: "Pestañas «Activos», «Para hoy», «Borradores», «Aviso de peso», «Importados incompletos», «Cerrados», «Cancelados» y «Todos»",
          hace: "Cambian el grupo de pedidos que ves. Al cambiar de pestaña se quita el filtro por estado.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por rango de fecha de entrega, «Canal», «Entrega», «Zona», «Franja» y «Vendedora». El buscador encuentra por número, cliente o celular.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Borradores con datos faltantes» muestra esos borradores; «Aviso de peso pendiente» abre Diferencia de peso y «Descuentos por aprobar» abre Aprobación de descuentos.",
        },
        { boton: "Clic en un pedido", hace: "Un borrador se abre para seguir editándolo; los demás abren su detalle." },
      ],
      pasos: [
        "Elige la pestaña que necesitas, por ejemplo «Para hoy» o «Activos».",
        "Si quieres afinar, usa los filtros de fecha, canal, entrega, zona, franja o vendedora.",
        "Pulsa una píldora de estado (por ejemplo «Confirmado») para ver solo ese estado; púlsala otra vez para quitarla.",
        "Revisa los avisos de color de cada pedido para saber cuál está frenado.",
        "Haz clic en el pedido para editarlo o ver su detalle.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo el botón «Nuevo pedido»?",
          respuesta: "Tu rol no tiene permiso para crear pedidos. Pídeselo a tu supervisora si lo necesitas.",
        },
      ],
      claves: ["lista de pedidos", "buscar pedido", "órdenes", "ventas por WhatsApp", "exportar pedidos"],
    },

    "PED-02": {
      queHaces:
        "Creas o editas un pedido en borrador desde una sola pantalla, pensada también para el celular. Llenas cliente, marca, canal, entrega, fecha y franja, productos, pago, comprobante, notas, descuento y origen. A la derecha ves el resumen con el total estimado y la lista «Falta para confirmar», que se actualiza en vivo mientras llenas los datos.",
      acciones: [
        {
          boton: "Buscar cliente / «Alta rápida con este celular»",
          hace: "Busca al cliente por celular (como sea que lo escribas) o por nombre. Si el celular no existe, puedes crearlo en el momento con su nombre. Si el cliente está bloqueado, lo verás en rojo y el pedido no se podrá confirmar.",
        },
        {
          boton: "Nueva dirección con pin",
          hace: "Agrega una dirección marcando el pin en el mapa. Pide dirección, distrito y una referencia de al menos 10 caracteres; sin pin no se guarda. La zona y el costo del delivery salen del pin.",
        },
        {
          boton: "Agregar producto",
          hace: "Abre el buscador de productos de la marca elegida, con su precio para el canal y el stock del local. No se puede escribir un producto libre. Si cambias la marca, se vacían los productos.",
        },
        {
          boton: "Descuento",
          hace: "Pon un descuento en % o en soles con su motivo. Debajo ves tu límite; si lo pasas, el descuento queda pendiente de aprobación de la supervisora y el pedido no se confirma hasta que lo aprueben.",
        },
        { boton: "Guardar borrador", hace: "Guarda el pedido aunque le falten datos. Puedes volver a él desde la lista de pedidos." },
        {
          boton: "Guardar y confirmar",
          hace: "Guarda y confirma en un paso. Solo funciona si no falta nada; si falta algo, verás qué es. Al confirmar te lleva a Confirmación con el cliente.",
        },
      ],
      pasos: [
        "Busca al cliente por su celular. Si no existe, usa «Alta rápida con este celular».",
        "Revisa la marca y el canal. Si el pedido llegó por un chat o la web, el canal no se cambia.",
        "Elige cómo se entrega: «Delivery», «Recojo en local», «Mostrador» o «Envío a provincia». Para delivery elige una dirección con pin; luego la fecha y una franja con cupo.",
        "Pulsa «Agregar producto» y agrega lo que pide el cliente. Ajusta la cantidad, el peso estimado y la indicación de corte.",
        "Elige la forma de pago, el comprobante y escribe las notas de preparación (o marca «Sin indicaciones»).",
        "Mira la lista «Falta para confirmar». Cuando diga «Listo para confirmar», pulsa «Guardar y confirmar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo confirmar el pedido?",
          respuesta:
            "Revisa la lista «Falta para confirmar»: puede faltar el cliente, el celular, la dirección con pin, la franja, la forma de pago o las notas. También se frena si el descuento espera aprobación, si la franja está llena o ya pasó su hora de corte, o si no hay stock (en ese caso solo la supervisora puede confirmarlo).",
        },
        {
          pregunta: "¿Por qué la factura aparece como dato faltante?",
          respuesta: "La factura exige un cliente con RUC. Si el cliente solo tiene DNI, cambia a boleta o registra su RUC.",
        },
        {
          pregunta: "¿Por qué el total dice «estimado»?",
          respuesta: "Los productos por kg se cobran con el peso real. Hasta que se pesen, el total es una estimación con el peso aproximado.",
        },
      ],
      claves: ["crear pedido", "tomar pedido", "registrar pedido", "borrador", "pedido por WhatsApp", "alta de cliente"],
    },

    "PED-03": {
      queHaces:
        "Ves todo sobre un pedido: la barra de pasos con su avance, los datos de cliente y entrega, el origen de la venta, la tabla de productos con peso estimado y real, los totales paso a paso, los pagos, comprobantes y guía, el historial de estados, y las reprogramaciones, descuentos y avisos al cliente. Los botones de arriba cambian según el estado del pedido.",
      acciones: [
        {
          boton: "Editar / «Confirmar»",
          hace: "En un borrador, «Editar» vuelve al formulario y «Confirmar» lo confirma si tiene todos sus datos. Si falta algo, un aviso amarillo dice qué.",
        },
        {
          boton: "Botón del siguiente estado",
          hace: "Hace avanzar el pedido: «Pasar a preparación», «Marcar pesado», «Marcar listo», «Salió a ruta» o «Marcar entregado». Un delivery propio pasa a «En ruta» cuando sale su ruta en Delivery → Planificador de rutas; un envío a provincia necesita guía y número de seguimiento.",
        },
        {
          boton: "Registrar peso",
          hace: "Aparece en preparación o pesado si hay productos por kg. Escribes el peso real de cada línea y ves si pasa la tolerancia. Si la pasa, hay que avisar al cliente antes de marcarlo listo.",
        },
        {
          boton: "Volver a borrador",
          hace: "Solo en un pedido confirmado que aún no se prepara. Libera sus reservas para que puedas cambiar productos o cantidades.",
        },
        {
          boton: "Reprogramar / «Cancelar» / «No entregado»",
          hace: "Reprograma con nueva fecha, franja y motivo. «Cancelar» (o «No entregado» si está en ruta) pide un motivo del catálogo. Cancelar un pedido ya confirmado lo hace la supervisora.",
        },
        {
          boton: "Registrar pago / «Saldo» / «Cerrar»",
          hace: "«Registrar pago» abre Caja → Registrar cobro cuando falta cobrar. Tras la entrega, «Saldo» decide qué hacer con la diferencia y «Cerrar» termina el pedido cuando el saldo cuadra o ya se decidió.",
        },
      ],
      pasos: [
        "Revisa la barra de pasos y las etiquetas de estado, descuento y peso.",
        "Lee los avisos de color: datos faltantes, falta de stock, diferencia de peso o no entrega.",
        "Usa el botón principal para pasar el pedido al siguiente estado.",
        "Si hay productos por kg, pulsa «Registrar peso» cuando el pedido esté en preparación.",
        "Después de entregar, revisa «Totales»: si hay saldo, pulsa «Saldo» y decide; luego «Cerrar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo marcarlo «Listo»?",
          respuesta:
            "Falta registrar el peso real de los productos por kg, o la diferencia de peso pasa la tolerancia y todavía no se avisó al cliente. Algunas marcas también esperan la respuesta del cliente al aviso.",
        },
        {
          pregunta: "¿Por qué no aparece «Salió a ruta» en un delivery?",
          respuesta: "El pedido sale con su ruta: agrégalo a una ruta en Delivery → Planificador de rutas y pasará a «En ruta» cuando la ruta salga.",
        },
        {
          pregunta: "¿Puedo cambiar los productos de un pedido confirmado?",
          respuesta: "Sí, si aún no se prepara: pulsa «Volver a borrador», edítalo y confírmalo de nuevo. Ya en preparación solo se registra el peso real.",
        },
      ],
      claves: ["ver pedido", "estado del pedido", "historial", "avanzar pedido", "pesar pedido", "ficha del pedido"],
    },

    "PED-04": {
      queHaces:
        "Consultas productos sin armar un pedido: precio vigente por canal, corte, modo de venta (por unidad, por kg o unidad de peso variable) y stock disponible. Es el mismo buscador que usa «Agregar producto» en Nuevo pedido.",
      acciones: [
        { boton: "Marca", hace: "Elige la marca. Solo se muestran productos activos de esa marca." },
        { boton: "Canal", hace: "El precio puede cambiar por canal: elige el canal para ver su precio." },
        { boton: "Local", hace: "Elige el local para ver su stock disponible; si lo dejas vacío, ves todos los locales." },
        {
          boton: "Buscador",
          hace: "Busca por nombre, SKU o código de barras. Si un producto dice «Sin precio», no tiene precio vigente en ese canal y no se puede vender ahí.",
        },
      ],
      pasos: [
        "Elige la marca.",
        "Elige el canal por el que vas a vender.",
        "Si te interesa el stock de un local, elígelo.",
        "Escribe el nombre, SKU o código de barras del producto y revisa precio y stock.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un producto sale «Sin precio»?",
          respuesta: "No está en una lista de precios vigente para ese canal. Pide al área de Catálogo que lo agregue.",
        },
      ],
      claves: ["precio", "consultar precio", "stock", "catálogo", "buscar producto", "código de barras"],
    },

    "PED-05": {
      queHaces:
        "Preparas el resumen del pedido en un solo mensaje para enviarlo por WhatsApp o leerlo por teléfono, y registras cuándo y por dónde confirmó el cliente. Si entras sin elegir pedido, ves la lista de pedidos confirmados por enviar al cliente.",
      acciones: [
        { boton: "Mensaje para el cliente", hace: "El texto ya viene armado y puedes corregirlo. «Volver al original» deshace tus cambios." },
        { boton: "Copiar", hace: "Copia el mensaje para pegarlo donde lo necesites." },
        {
          boton: "Abrir en WhatsApp",
          hace: "Abre WhatsApp con el mensaje listo para el celular del cliente. Si el cliente no tiene un celular válido, el botón no aparece.",
        },
        {
          boton: "«Confirmó por WhatsApp», «Confirmó por teléfono», «Confirmó en la web»",
          hace: "Registra la hora y el canal en que el cliente dijo que sí. No se puede en pedidos cancelados ni cerrados.",
        },
        { boton: "Ver detalle", hace: "Vuelve al detalle del pedido." },
      ],
      pasos: [
        "Elige el pedido de la lista (o llega aquí después de confirmarlo).",
        "Revisa el mensaje y corrígelo si hace falta.",
        "Pulsa «Abrir en WhatsApp» y envíalo, o «Copiar» si lo vas a leer por teléfono.",
        "Cuando el cliente responda que sí, pulsa el botón del canal por donde confirmó.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo enviar el resumen de un borrador?",
          respuesta: "Verás un aviso: primero confirma el pedido y luego envíalo al cliente.",
        },
      ],
      claves: ["resumen al cliente", "confirmar con el cliente", "mensaje de WhatsApp", "el cliente confirmó"],
    },

    "PED-06": {
      queHaces:
        "Ves el calendario de franjas de entrega de una semana por local y zona. Cada celda muestra pedidos ocupados sobre el cupo: verde con cupo, amarillo casi llena y rojo llena. Cuentan los pedidos confirmados en adelante. Al pulsar una celda ves sus pedidos.",
      acciones: [
        { boton: "Local", hace: "Filtra las franjas de un local o muestra todos." },
        { boton: "Semana anterior / siguiente y «Hoy»", hace: "Mueve el calendario por semanas o vuelve a la semana actual." },
        { boton: "Clic en una celda", hace: "Muestra los pedidos de esa franja y día; desde ahí abres el detalle de cada uno." },
        {
          boton: "Nueva franja / lápiz «Editar franja»",
          hace: "Solo para quien administra Pedidos. Defines local, zona (vacía vale para todas), horario, hora de corte, cupo, días que atiende y si está activa. La hora de corte va antes del inicio y no puede haber dos franjas activas que empiecen a la misma hora en el mismo local y zona.",
        },
      ],
      pasos: [
        "Elige el local.",
        "Ubica la semana con las flechas.",
        "Mira el color de cada celda para saber qué franjas tienen cupo.",
        "Pulsa una celda para ver los pedidos de esa franja.",
      ],
      dudas: [
        {
          pregunta: "¿Qué es la hora de corte?",
          respuesta:
            "Es el límite para tomar pedidos de ese mismo día en la franja. Pasada esa hora, la franja ya no se puede elegir para hoy, salvo que la supervisora lo autorice.",
        },
        {
          pregunta: "¿Por qué no veo «Nueva franja»?",
          respuesta: "Crear y editar franjas es solo para quien administra Pedidos.",
        },
      ],
      claves: ["horarios de entrega", "cupo", "turnos de reparto", "calendario", "hora de corte"],
    },

    "PED-07": {
      queHaces:
        "Atiendes los pedidos pesados cuyo peso real se aleja del estimado más de la tolerancia. Ves el peso estimado y real de cada producto, el total antes y después, un mensaje sugerido para el cliente y los avisos dados con su respuesta. El pedido no pasa a «Listo» hasta que se avise al cliente.",
      acciones: [
        { boton: "Pestañas «Por avisar», «Avisados» y «Todos»", hace: "Separan los pedidos que aún esperan aviso de los ya avisados." },
        {
          boton: "Enviar por WhatsApp",
          hace: "Registra el aviso y abre WhatsApp con el mensaje. Si ya se enviaron 2 plantillas por WhatsApp a ese pedido, el botón se bloquea: llama por teléfono (una tercera la autoriza marketing).",
        },
        { boton: "Avisé por teléfono", hace: "Registra que avisaste al cliente por llamada." },
        {
          boton: "Aceptó / «Rechazó»",
          hace: "Registra la respuesta del cliente a cada aviso. Si rechaza, vuelve a pesar o ajusta el pedido.",
        },
        { boton: "Volver al sugerido", hace: "Deshace los cambios que hiciste al mensaje." },
      ],
      pasos: [
        "Abre la pestaña «Por avisar» y elige el pedido.",
        "Revisa la tabla de peso estimado y real, y el total final.",
        "Revisa el mensaje sugerido y corrígelo si hace falta.",
        "Pulsa «Enviar por WhatsApp» o, si llamaste, «Avisé por teléfono».",
        "Cuando el cliente responda, pulsa «Aceptó» o «Rechazó».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo enviar otro aviso por WhatsApp?",
          respuesta: "Ya van 2 plantillas por WhatsApp en ese pedido. Avisa por teléfono; una tercera plantilla solo la autoriza marketing.",
        },
      ],
      claves: ["diferencia de peso", "aviso de peso", "tolerancia", "pesó más", "pesó menos"],
    },

    "PED-08": {
      queHaces:
        "Cambias la fecha y la franja de entrega de un pedido confirmado o no entregado, con su motivo. Ves la entrega actual y cuántas veces se reprogramó del máximo permitido. Si entras sin pedido, primero eliges uno de la lista.",
      acciones: [
        { boton: "Buscador de pedidos", hace: "Busca por número, cliente o celular entre los pedidos confirmados y no entregados." },
        {
          boton: "Nueva fecha y «Franja»",
          hace: "Elige el día y una franja disponible. Las franjas que ya pasaron su hora de corte aparecen bloqueadas; la que está llena se marca como «llena».",
        },
        { boton: "Motivo", hace: "Es obligatorio: por ejemplo, cliente ausente o pide otro día." },
        {
          boton: "Reprogramar",
          hace: "Guarda la nueva entrega. Cuando el pedido llega al máximo de reprogramaciones, la siguiente la hace la supervisora.",
        },
      ],
      pasos: [
        "Busca y elige el pedido.",
        "Revisa la entrega actual y las veces que se reprogramó.",
        "Elige la nueva fecha y una franja con cupo.",
        "Escribe el motivo y pulsa «Reprogramar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo reprogramar un borrador?",
          respuesta: "Un borrador se cambia editándolo. Solo se reprograma un pedido confirmado o no entregado.",
        },
      ],
      claves: ["cambiar fecha", "mover entrega", "otro día", "reprogramación"],
    },

    "PED-09": {
      queHaces:
        "Cancelas un pedido o, si está en ruta, registras que no se entregó. Siempre pides un motivo del catálogo y una nota cuando el motivo la exige. Al cancelar se liberan las reservas de stock del pedido.",
      acciones: [
        { boton: "Buscador de pedidos", hace: "Muestra los pedidos abiertos para elegir el que vas a cancelar o marcar como no entregado." },
        {
          boton: "Motivo",
          hace: "Elige el motivo de la lista. Si el motivo pide nota, la nota es obligatoria.",
        },
        {
          boton: "Cancelar pedido",
          hace: "Cancela y libera las reservas. Un borrador lo puede cancelar la vendedora; un pedido ya confirmado lo cancela la supervisora.",
        },
        {
          boton: "Registrar no entrega",
          hace: "Aparece si el pedido está en ruta. Después podrás reprogramarlo o cancelarlo.",
        },
      ],
      pasos: [
        "Busca y elige el pedido.",
        "Elige el motivo de la cancelación o de la no entrega.",
        "Escribe la nota si el motivo la pide.",
        "Pulsa «Cancelar pedido» o «Registrar no entrega».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el botón está bloqueado?",
          respuesta: "Falta elegir el motivo o escribir la nota, o el pedido ya está confirmado y solo la supervisora puede cancelarlo.",
        },
        {
          pregunta: "¿Se puede cancelar un pedido entregado o cerrado?",
          respuesta: "No. Un pedido entregado o cerrado ya no se cancela ni se marca como no entregado.",
        },
      ],
      claves: ["anular pedido", "cancelación", "no entregado", "cliente ausente", "liberar reserva"],
    },

    "PED-10": {
      queHaces:
        "Revisas los descuentos que pasan el límite del rol de quien los pidió. Cada solicitud muestra el pedido, el cliente, la marca, quién lo pidió, el porcentaje o monto, el motivo y su estado. Mientras está pendiente, el pedido no se puede confirmar.",
      acciones: [
        { boton: "Pestañas «Pendientes», «Aprobados», «Rechazados» y «Todos»", hace: "Filtran las solicitudes por su estado." },
        {
          boton: "Aprobar",
          hace: "Aplica el descuento al pedido y recalcula su total. Puedes dejar una nota opcional.",
        },
        { boton: "Rechazar", hace: "El pedido queda sin ese descuento. Debes escribir el motivo para la vendedora." },
        { boton: "Número del pedido", hace: "Abre el detalle del pedido." },
      ],
      pasos: [
        "Abre la pestaña «Pendientes».",
        "Revisa el monto, la base del pedido y el motivo de cada solicitud.",
        "Pulsa «Aprobar» o «Rechazar» y confirma.",
        "Si rechazas, escribe el motivo para que la vendedora lo vea.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo aprobar un descuento que pedí yo?",
          respuesta: "Quien pide el descuento no lo aprueba: debe decidirlo otra persona con permiso. Verás la etiqueta «Lo pediste tú».",
        },
        {
          pregunta: "¿Por qué solo puedo ver y no aprobar?",
          respuesta: "Aprobar descuentos es solo para quien tiene ese permiso, normalmente la supervisora.",
        },
      ],
      claves: ["aprobar descuento", "rebaja", "descuento pendiente", "límite de descuento"],
    },

    "PED-11": {
      queHaces:
        "Gestionas los pedidos con envío a provincia por agencia: agencia, destino, embalaje térmico, guía de remisión y número de seguimiento. Cada tarjeta marca en amarillo «Falta» los datos que aún no tiene.",
      acciones: [
        { boton: "Pestañas «Por despachar», «Despachados» y «Todos»", hace: "Separan los envíos pendientes de los que ya salieron." },
        {
          boton: "Datos del envío",
          hace: "Registra agencia, destino, embalaje térmico, guía de remisión y número de seguimiento. Cuando el pedido ya salió con la agencia, la agencia no se cambia.",
        },
        {
          boton: "Salió con la agencia",
          hace: "Aparece cuando el pedido está «Listo». Solo se activa si ya tiene la guía de remisión y el número de seguimiento.",
        },
        { boton: "Número del pedido", hace: "Abre el detalle del pedido." },
      ],
      pasos: [
        "Abre «Por despachar».",
        "Pulsa «Datos del envío» y completa la agencia, el destino y si lleva embalaje térmico.",
        "Cuando tengas la guía de remisión y el número de seguimiento, regístralos.",
        "Con el pedido «Listo», pulsa «Salió con la agencia».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se activa «Salió con la agencia»?",
          respuesta: "Falta la guía de remisión o el número de seguimiento, o el pedido todavía no está «Listo».",
        },
        {
          pregunta: "¿Un envío a provincia se puede pagar contra entrega?",
          respuesta: "No. Provincia no acepta contra entrega: el pedido pide pago adelantado para confirmarse.",
        },
      ],
      claves: ["provincia", "agencia", "envío", "guía de remisión", "seguimiento", "embalaje térmico"],
    },

    "PED-12": {
      queHaces:
        "Revisas los pedidos cuyo total final no cuadra con lo pagado. Arriba ves cuánto hay a favor de clientes y cuánto por cobrar. Para cada pedido decides qué se hace con la diferencia; un pedido con saldo no se cierra hasta tener esa decisión.",
      acciones: [
        { boton: "Pestañas «Por decidir», «Decididos» y «Todos»", hace: "Separan los saldos pendientes de los ya resueltos." },
        {
          boton: "Clic en un pedido",
          hace: "Abre el saldo con el total, lo pagado y la diferencia, y el enlace «Ver detalle del pedido».",
        },
        {
          boton: "Qué se hace con el saldo / «Registrar decisión»",
          hace: "Si el cliente pagó de más: «Saldo a favor para su próxima compra» o «Devolución» (esta pide permiso). Si pagó de menos: «Cobro contra entrega», «Enlace de pago» o «Condonar (saldo pequeño)», que solo se ve con permiso y hasta el tope que muestra la pantalla.",
        },
        {
          boton: "Cerrar pedido",
          hace: "Cierra el pedido cuando el saldo cuadra o ya se registró la decisión.",
        },
      ],
      pasos: [
        "Abre «Por decidir».",
        "Pulsa el pedido para ver total, pagado y diferencia.",
        "Elige qué se hace con el saldo y escribe una nota si hace falta.",
        "Pulsa «Registrar decisión».",
        "Pulsa «Cerrar pedido» para terminar.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo decidir el saldo todavía?",
          respuesta: "El saldo se decide cuando el pedido ya tiene su total final: pesado, listo, en ruta o entregado.",
        },
      ],
      claves: ["saldo a favor", "vuelto", "falta cobrar", "devolución", "condonar", "cerrar pedido"],
    },

    "PED-13": {
      queHaces:
        "Mantienes dos catálogos: los motivos de cancelación y no entrega, y los límites de descuento por rol y marca. Los motivos indican si piden nota y si cuentan como merma; cada uno muestra cuántas veces se usó.",
      acciones: [
        {
          boton: "Nuevo motivo / lápiz «Editar»",
          hace: "Define código, nombre, si se usa para cancelación, no entrega o ambos, si exige nota, si cuenta como merma y si está activo. No se repite un código.",
        },
        {
          boton: "Nuevo límite / lápiz «Editar límite»",
          hace: "Define para un rol el máximo de descuento en % y en soles por pedido, para una marca o para todas. Vale el límite de la marca si existe; si no, el general. No puede haber dos límites activos para el mismo rol y marca.",
        },
        {
          boton: "Pestañas «Motivos de cancelación y no entrega» y «Límites de descuento»",
          hace: "Cambian entre los dos catálogos.",
        },
      ],
      pasos: [
        "Elige la pestaña que vas a revisar.",
        "Pulsa «Nuevo motivo» o «Nuevo límite», o el lápiz para editar uno existente.",
        "Completa los datos y marca si está activo.",
        "Pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si un rol no tiene límite de descuento?",
          respuesta: "Si no hay ningún límite, solo la gerencia aplica descuentos. Un descuento por encima del límite queda pendiente hasta que alguien con permiso lo apruebe.",
        },
        {
          pregunta: "¿Por qué no puedo desactivar «Borrador vencido»?",
          respuesta: "Ese motivo lo usa el sistema, así que no se desactiva.",
        },
      ],
      claves: ["motivos de cancelación", "límite de descuento", "merma", "configuración de pedidos"],
    },

    "PED-14": {
      queHaces:
        "Sigues el día en vivo: pedidos del día, total por entregar, confirmados sin preparar pasada la hora de corte y pedidos en ruta, además de la ocupación de cada franja. La vista de hoy se actualiza sola cada minuto. En «Cifras del mes» ves ventas, ticket promedio, cancelaciones, reprogramaciones, descuentos y diferencia de peso.",
      acciones: [
        { boton: "Pestañas «Hoy» y «Cifras del mes»", hace: "Cambian entre el tablero del día y los indicadores del mes." },
        { boton: "Fecha", hace: "Muestra el tablero de otro día." },
        {
          boton: "Por franja",
          hace: "Cada tarjeta muestra la franja, su local y zona, la hora de corte, el cupo ocupado con una barra de color y cuántos pedidos hay en cada estado.",
        },
        {
          boton: "Listas «Confirmados sin preparar pasada la hora de corte» y «En ruta»",
          hace: "Al pulsar un pedido se abre su detalle. En ruta también ves el repartidor.",
        },
        { boton: "Mes", hace: "En «Cifras del mes», elige el mes; ves ventas por canal, por marca y cancelaciones por motivo." },
      ],
      pasos: [
        "Abre la pestaña «Hoy».",
        "Revisa la cifra «Sin preparar tras el corte»: si no está en cero, atiende esos pedidos primero.",
        "Mira las franjas para ver cuáles se llenan o ya pasaron el corte.",
        "Revisa la lista «En ruta» para seguir los repartos.",
        "Para ver cómo va el mes, abre «Cifras del mes» y elige el mes.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un pedido sale en «Confirmados sin preparar pasada la hora de corte»?",
          respuesta:
            "Está confirmado, su franja ya pasó la hora de corte y todavía no empezó a prepararse. En un día pasado salen todos los que quedaron confirmados sin preparar.",
        },
        {
          pregunta: "¿Qué pasa cuando una franja pasa su hora de corte?",
          respuesta:
            "Ya no se le pueden asignar pedidos nuevos para hoy: hay que elegir la siguiente franja o que la supervisora lo autorice.",
        },
        {
          pregunta: "¿Tengo que recargar la pantalla?",
          respuesta:
            "No. La pestaña «Hoy» se actualiza sola cada minuto. Si cambias la fecha a otro día, ves ese día tal como quedó.",
        },
        {
          pregunta: "¿De dónde salen las ventas de «Cifras del mes»?",
          respuesta:
            "De los pedidos del mes elegido, por canal y por marca. Las cancelaciones se agrupan por el motivo que se eligió al cancelar.",
        },
      ],
      claves: ["tablero", "resumen del día", "indicadores", "ventas del mes", "pedidos de hoy", "atrasados"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué estados tiene un pedido?",
      respuesta:
        "Borrador, Confirmado, En preparación, Pesado, Listo, En ruta, Entregado y Cerrado. Fuera de ese camino están No entregado (se reprograma o se cancela) y Cancelado.",
    },
    {
      pregunta: "¿Qué datos necesita un pedido para confirmarse?",
      respuesta:
        "Cliente, celular, cómo se entrega (con dirección con pin, local de recojo o agencia), fecha y franja, al menos un producto, forma de pago, comprobante y notas de preparación o «Sin indicaciones». La pantalla Nuevo pedido te muestra en vivo lo que falta.",
    },
    {
      pregunta: "¿Por qué el total final es distinto del estimado?",
      respuesta:
        "Los productos por kg se cobran con el peso real. Si la diferencia pasa la tolerancia, hay que avisar al cliente en Diferencia de peso antes de marcar el pedido listo.",
    },
    {
      pregunta: "¿Quién aprueba los descuentos y las cancelaciones?",
      respuesta:
        "Un descuento sobre el límite de tu rol lo aprueba otra persona con permiso en Aprobación de descuentos. Cancelar un pedido ya confirmado, confirmarlo sin stock o pasar el máximo de reprogramaciones lo hace la supervisora.",
    },
    {
      pregunta: "¿Puedo poner dos marcas en el mismo pedido?",
      respuesta: "No. Un pedido es de una sola marca. Si el cliente quiere productos de otra marca, crea otro pedido.",
    },
  ],
};
