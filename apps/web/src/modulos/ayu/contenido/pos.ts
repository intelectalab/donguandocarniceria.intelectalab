// Ayuda del módulo Mostrador. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaPos: AyudaModulo = {
  modulo: "POS",
  resumen:
    "Aquí vendes en el mostrador del local: abres tu turno de caja, vendes por peso o por unidad, cobras con efectivo, tarjeta, Yape o Plin, emites boleta o factura y cierras el turno con su arqueo. Usa el mismo inventario y las mismas cajas del resto del sistema.",
  pantallas: {
    "POS-01": {
      queHaces:
        "Abres tu turno de caja: eliges una caja libre, cuentas el fondo inicial billete por billete y moneda por moneda, y abres. Una caja y una cajera solo pueden tener un turno abierto a la vez. Abajo ves los turnos abiertos en tu local.",
      acciones: [
        {
          boton: "1. Caja",
          hace: "Elige la caja. Las que ya tienen un turno abierto aparecen ocupadas, con el número de turno y la cajera, y no se pueden elegir.",
        },
        {
          boton: "2. Fondo inicial",
          hace: "Cuenta cuántos billetes y monedas de cada valor dejas en la caja. Si no pones nada, el turno abre con S/ 0.00.",
        },
        {
          boton: "Abrir turno",
          hace: "Abre el turno en la caja elegida y te lleva a Venta. No deja abrir si ya tienes otro turno abierto.",
        },
        {
          boton: "Ir a Venta / «Ingresos y retiros» / «Cerrar turno»",
          hace: "Aparecen si ya tienes un turno abierto, para seguir trabajando con él.",
        },
      ],
      pasos: [
        "Elige una caja que diga «Libre».",
        "Cuenta el fondo inicial por denominación.",
        "Revisa el total del fondo.",
        "Pulsa «Abrir turno»: pasarás a la pantalla de Venta.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo abrir un turno?",
          respuesta:
            "Puede ser que ya tengas un turno abierto (ciérralo primero), que la caja esté ocupada por otra cajera, o que tu rol no abra turnos. Si no hay cajas activas en tu local, hay que crearlas en Cajas registradoras.",
        },
        {
          pregunta: "Me sale un turno abierto de otro día, ¿qué hago?",
          respuesta: "Ciérralo con su arqueo en «Cerrar turno» antes de seguir vendiendo.",
        },
      ],
      claves: ["abrir caja", "iniciar turno", "fondo de caja", "sencillo inicial", "apertura"],
    },

    "POS-02": {
      queHaces:
        "Vendes en el mostrador desde una pantalla táctil. A la izquierda buscas productos o los pasas por el lector, con accesos rápidos por línea. A la derecha armas la venta: cliente (opcional), boleta o factura, productos con su peso y precio por kg, y el total con su IGV. Necesitas un turno abierto para vender.",
      acciones: [
        {
          boton: "Buscar producto, SKU o PLU / accesos por línea",
          hace: "Busca productos de la caja con su precio y el stock de la exhibidora. Los que tienen stock aparecen primero; los que dicen «Sin precio» no se pueden vender.",
        },
        {
          boton: "Lector: código de barras o etiqueta",
          hace: "Pasa el código o la etiqueta de la balanza y pulsa Enter. Con etiqueta, el peso se toma del código y no se puede cambiar a mano.",
        },
        {
          boton: "Tocar un producto",
          hace: "Si se vende por unidad, se suma uno a la venta. Si se vende por peso, se abre el teclado de «Ingreso de peso».",
        },
        {
          boton: "Cliente y «Boleta» / «Factura»",
          hace: "El cliente es opcional (se busca por celular, DNI, RUC o nombre); sin cliente la venta va a «Clientes varios». La factura necesita un cliente con RUC.",
        },
        {
          boton: "Cambiar peso / «Una más» / «Una menos» / «Vaciar»",
          hace: "Corrigen las líneas de la venta: el peso, las unidades o quitan todo.",
        },
        {
          boton: "Cobrar",
          hace: "Abre el cobro con el total. Si en la venta hay productos de varias marcas, sale un comprobante por marca.",
        },
      ],
      pasos: [
        "Busca el producto o pásalo por el lector.",
        "Si es por peso, escribe el peso y pulsa «Aceptar peso».",
        "Si el cliente lo pide, identifícalo y elige «Boleta» o «Factura».",
        "Revisa las líneas y el total.",
        "Pulsa «Cobrar», registra el pago y entrega el comprobante.",
        "Pulsa «Nueva venta» para atender al siguiente cliente.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se activa «Cobrar»?",
          respuesta:
            "No tienes un turno abierto, tu rol no registra ventas, el total aún se está calculando, o elegiste factura sin un cliente con RUC.",
        },
        {
          pregunta: "¿Por qué no me deja cobrar un producto que sí está en la pantalla?",
          respuesta: "No alcanza el stock en el almacén de la caja. El mensaje te dice cuánto hay disponible.",
        },
      ],
      claves: ["vender", "caja", "punto de venta", "carrito", "lector", "venta de mostrador"],
    },

    "POS-03": {
      queHaces:
        "Escribes el peso de un producto en kg, con 3 decimales, en un teclado numérico grande. Ves el rango de peso aceptado y el importe al momento. En la venta este teclado se abre solo al tocar un producto por peso; esta pantalla sirve también para elegir el producto y mandar el peso a la venta en curso.",
      acciones: [
        { boton: "Buscar cuy, conejo, pierna…", hace: "Lista solo los productos que se venden por peso y tienen precio." },
        {
          boton: "Teclado numérico",
          hace: "Escribe el peso: hasta 3 decimales. El botón de borrar quita el último número.",
        },
        {
          boton: "Unidades",
          hace: "Para productos de unidad con peso variable (por ejemplo, cuy entero): indica cuántas piezas pesas juntas; el rango se revisa por unidad.",
        },
        {
          boton: "Leer (etiqueta de balanza)",
          hace: "Si la caja trabaja con etiqueta, escanea o escribe el código de 13 dígitos que empieza con 2 y el peso se toma de ahí.",
        },
        {
          boton: "Aceptar peso",
          hace: "Agrega el peso a la venta. Si está fuera del rango aceptado, no deja seguir: corrige el peso o pide a la supervisora que lo acepte (queda registrado).",
        },
      ],
      pasos: [
        "Elige el producto por peso.",
        "Si son varias piezas, marca las unidades.",
        "Escribe el peso que marca la balanza o lee la etiqueta.",
        "Revisa que esté dentro del rango y el importe.",
        "Pulsa «Aceptar peso» y vuelve a la venta.",
      ],
      dudas: [
        {
          pregunta: "La caja dice «Balanza conectada», ¿por qué tengo que escribir el peso?",
          respuesta: "La balanza todavía no está integrada al sistema. Escribe el peso estable que marca.",
        },
        {
          pregunta: "¿Por qué sale «Peso fuera del rango»?",
          respuesta: "El peso por unidad no está entre el mínimo y el máximo del producto. Vuelve a pesar; si es correcto, la supervisora puede aceptarlo.",
        },
      ],
      claves: ["pesar", "balanza", "kilos", "peso", "etiqueta de balanza"],
    },

    "POS-04": {
      queHaces:
        "Cobras la venta en curso con uno o varios medios mezclados: efectivo con vuelto, tarjeta, Yape o Plin, y saldo a favor del cliente. Ves lo pagado, lo que falta y el vuelto. Al cobrar se emiten los comprobantes.",
      acciones: [
        {
          boton: "Botones de medio de pago",
          hace: "Agregan una línea de pago con lo que falta por cobrar. Puedes combinar varios medios.",
        },
        {
          boton: "Efectivo",
          hace: "Escribe lo recibido o usa los montos rápidos (exacto, 20, 50, 100, 200). Solo el efectivo da vuelto.",
        },
        {
          boton: "Tarjeta, Yape o Plin",
          hace: "Piden el número de operación. La tarjeta pide además su marca y los 4 últimos dígitos. No pueden pasar del total, y un mismo número de operación no se registra dos veces.",
        },
        {
          boton: "Saldo a favor",
          hace: "Solo aparece con un cliente identificado que tenga saldo; no se usa con «Clientes varios».",
        },
        {
          boton: "Cobrar y emitir boleta / factura",
          hace: "Se activa cuando ya no falta nada. Registra el cobro y emite el comprobante.",
        },
      ],
      pasos: [
        "Revisa el total a cobrar.",
        "Elige el medio de pago (o varios si el cliente paga mezclado).",
        "Escribe los montos y, en tarjeta, Yape o Plin, el número de operación.",
        "Comprueba que «Falta» esté en S/ 0.00 y mira el vuelto.",
        "Pulsa «Cobrar y emitir» y entrega el vuelto y el comprobante.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué me pide el DNI del cliente?",
          respuesta: "Una boleta que pasa el monto que indica el aviso necesita el DNI del cliente. Identifícalo en la venta antes de cobrar.",
        },
        {
          pregunta: "¿Por qué no puedo cobrar con tarjeta un monto mayor al total?",
          respuesta: "Tarjeta, Yape, Plin y saldo a favor no pueden pasar del total: el vuelto solo sale del efectivo.",
        },
      ],
      claves: ["cobrar", "pago mixto", "vuelto", "Yape", "Plin", "tarjeta", "efectivo"],
    },

    "POS-05": {
      queHaces:
        "Ves la boleta, factura o nota de crédito del mostrador en el ancho del ticket de 80 mm, con el logo de la marca y su código QR. Desde aquí la imprimes, la envías por WhatsApp o por correo, y ves su estado en SUNAT. Sin elegir comprobante, ves la lista de comprobantes de tu turno.",
      acciones: [
        { boton: "Imprimir ticket", hace: "Imprime el comprobante en la ticketera de 80 mm." },
        {
          boton: "WhatsApp",
          hace: "Escribe el celular del cliente (9 dígitos) y abre WhatsApp con el resumen del comprobante.",
        },
        { boton: "Enviar (correo)", hace: "Envía el comprobante al correo que escribas." },
        {
          boton: "Reintentar envío",
          hace: "Aparece cuando el comprobante está «En reintento» porque el envío a SUNAT no respondió. Igual se reintenta solo.",
        },
        { boton: "Buscador", hace: "En la lista, busca por número, ticket o cliente." },
      ],
      pasos: [
        "Elige el comprobante de la lista (o llega aquí después de cobrar).",
        "Revisa los datos del ticket.",
        "Pulsa «Imprimir ticket», o envíalo por WhatsApp o correo.",
        "Si el estado dice «En reintento», entrega el ticket igual: se enviará a SUNAT solo.",
      ],
      dudas: [
        {
          pregunta: "No encuentro un comprobante de otro turno, ¿dónde lo busco?",
          respuesta: "Aquí solo ves los de tu turno. Para otro turno, búscalo en Ventas del turno eligiendo ese turno.",
        },
        {
          pregunta: "¿Qué hago si el comprobante dice «Revisar»?",
          respuesta: "SUNAT no lo aceptó después de varios intentos. Revísalo con administración.",
        },
      ],
      claves: ["boleta", "factura", "ticket", "reimprimir", "comprobante electrónico", "SUNAT"],
    },

    "POS-06": {
      queHaces:
        "Registras todo movimiento de efectivo que no es una venta: retiro a caja fuerte, depósito al banco, gasto menor e ingreso de sencillo. Ves cómo se forma el efectivo esperado en caja y la lista de movimientos del turno. Los retiros, depósitos y gastos sobre el límite que indica la pantalla piden la autorización de la supervisora.",
      acciones: [
        {
          boton: "«Retiro a caja fuerte», «Depósito al banco», «Gasto menor», «Ingreso de sencillo»",
          hace: "Eligen el tipo de movimiento.",
        },
        {
          boton: "Monto y «Motivo»",
          hace: "Ambos son obligatorios. Una salida no puede ser mayor que el efectivo esperado en caja.",
        },
        {
          boton: "Autorización",
          hace: "Si la salida pasa el límite, la supervisora escribe su correo y contraseña en ese momento. La cajera no puede autorizar su propio retiro.",
        },
        { boton: "Registrar", hace: "Guarda el movimiento en el turno y actualiza el efectivo esperado." },
        {
          boton: "Turno",
          hace: "La supervisora puede elegir otro turno abierto del local para registrar sus movimientos.",
        },
      ],
      pasos: [
        "Elige el tipo de movimiento.",
        "Escribe el monto.",
        "Escribe el motivo, por ejemplo «retiro a caja fuerte por exceso de efectivo».",
        "Si pasa el límite, pide a la supervisora que escriba su correo y contraseña.",
        "Pulsa «Registrar» y revisa el movimiento en la lista.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo registrar un movimiento?",
          respuesta: "El turno está cerrado, el monto supera el efectivo que debería haber en caja, falta el motivo, o el turno es de otra cajera.",
        },
      ],
      claves: ["retiro", "depósito", "gasto", "sencillo", "caja fuerte", "sacar dinero", "movimiento de caja"],
    },

    "POS-07": {
      queHaces:
        "Cierras tu turno con su arqueo: cuentas el efectivo por denominación y escribes lo que marcan el cierre del POS de tarjeta y los avisos de Yape y Plin. Para cada medio ves lo esperado, lo contado y la diferencia. Toda diferencia necesita un motivo, y un turno cerrado no se reabre.",
      acciones: [
        { boton: "Efectivo contado", hace: "Cuenta billetes y monedas por denominación. El total se compara con el efectivo esperado." },
        {
          boton: "Contado (tarjeta, Yape, Plin)",
          hace: "Escribe lo que marca el cierre del POS de tarjeta o los avisos del celular de la caja. Si no hubo cobros con ese medio, escribe 0.",
        },
        {
          boton: "Motivo de la diferencia",
          hace: "Aparece si algún medio no cuadra y es obligatorio para cerrar. Si la diferencia total pasa el límite, se avisa a la supervisora.",
        },
        {
          boton: "Cerrar turno",
          hace: "Cierra el turno después de confirmar. El cierre queda «por aprobar» hasta que lo revise la supervisora.",
        },
        {
          boton: "Turno por cerrar",
          hace: "La supervisora puede elegir y cerrar un turno que una cajera dejó abierto.",
        },
      ],
      pasos: [
        "Cuenta el efectivo por denominación.",
        "Escribe lo contado en tarjeta, Yape y Plin (0 si no hubo).",
        "Revisa la diferencia de cada medio y la diferencia total.",
        "Si no cuadra, escribe el motivo.",
        "Pulsa «Cerrar turno» y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se activa «Cerrar turno»?",
          respuesta: "Falta contar algún medio (escribe 0 si no hubo) o hay diferencia y falta el motivo.",
        },
        {
          pregunta: "Me equivoqué en el conteo después de cerrar, ¿puedo corregirlo?",
          respuesta: "No. Un turno cerrado no se reabre ni se cambia su arqueo. Avisa a tu supervisora antes de que lo apruebe.",
        },
      ],
      claves: ["cierre de caja", "arqueo", "cuadre", "cerrar caja", "fin de turno"],
    },

    "POS-08": {
      queHaces:
        "La supervisora revisa el arqueo de cada turno cerrado y lo aprueba. Ve la diferencia por medio de pago, el efectivo por denominación, los movimientos de efectivo y el historial de diferencias de la cajera en sus últimos turnos.",
      acciones: [
        { boton: "Pestañas «Por aprobar», «Aprobados», «Abiertos» y «Todos»", hace: "Filtran los turnos por su estado." },
        {
          boton: "Clic en un turno",
          hace: "Abre su arqueo. Un turno abierto lleva a Cerrar turno para cerrarlo primero.",
        },
        {
          boton: "Aprobar cierre",
          hace: "Aprueba el cierre con una nota opcional. Lo aprueba una persona distinta de la cajera: tu propio turno lo aprueba otra persona.",
        },
        {
          boton: "Historial de la cajera",
          hace: "Muestra la suma de diferencias de sus últimos turnos y la diferencia de cada uno.",
        },
      ],
      pasos: [
        "Abre la pestaña «Por aprobar».",
        "Elige el turno.",
        "Revisa la diferencia por medio y el motivo. Si dice «Sobre el límite», revísalo con más cuidado.",
        "Mira los movimientos de efectivo y el historial de la cajera.",
        "Pulsa «Aprobar cierre».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo aprobar este cierre?",
          respuesta: "Es tu propio turno, o tu rol no aprueba cierres. Aprueba Supervisión de ventas o la gerencia.",
        },
      ],
      claves: ["aprobar cierre", "revisar arqueo", "diferencias de caja", "supervisión"],
    },

    "POS-09": {
      queHaces:
        "Registras una devolución sobre un comprobante del mostrador emitido hoy. Eliges las líneas y el peso o las unidades que vuelven, y se emite una nota de crédito. El dinero se devuelve por el mismo medio o queda como saldo a favor del cliente. Abajo ves las notas de crédito del mostrador.",
      acciones: [
        { boton: "Buscador", hace: "Busca los comprobantes de hoy por número, ticket o cliente." },
        {
          boton: "Peso devuelto / «Unidades devueltas»",
          hace: "Indica cuánto vuelve de cada línea. No puede pasar de lo que queda por devolver; las unidades van sin decimales.",
        },
        {
          boton: "Por el mismo medio / «Como saldo a favor»",
          hace: "Si fue en efectivo, sale de la caja del turno abierto (debe alcanzar). Tarjeta, Yape o Plin los devuelve administración. El saldo a favor no se puede si la venta fue a «Clientes varios».",
        },
        {
          boton: "El producto vuelve al almacén de devoluciones",
          hace: "Déjalo marcado si el producto regresa; desmárcalo si se descarta.",
        },
        {
          boton: "Emitir nota de crédito",
          hace: "Pide un motivo de al menos 5 caracteres, que sale en la nota. Las devoluciones las registra Supervisión de ventas.",
        },
      ],
      pasos: [
        "Busca el comprobante de hoy y ábrelo.",
        "Escribe el peso o las unidades que devuelve el cliente.",
        "Elige si devuelves por el mismo medio o como saldo a favor.",
        "Escribe el motivo y revisa el monto a devolver.",
        "Pulsa «Emitir nota de crédito», confirma y entrega el dinero o la nota.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo devolver una venta de ayer?",
          respuesta: "En esta pantalla solo aparecen los comprobantes del mostrador emitidos hoy.",
        },
        {
          pregunta: "¿Por qué no puedo devolver en efectivo?",
          respuesta: "Necesitas un turno abierto y que en la caja haya el efectivo suficiente. Si no, devuelve como saldo a favor.",
        },
      ],
      claves: ["devolución", "nota de crédito", "devolver dinero", "reclamo", "anular venta"],
    },

    "POS-10": {
      queHaces:
        "Ves los tickets de un turno con su hora, cliente, medio de pago, total y estado en SUNAT. Arriba tienes las ventas del turno, el número de tickets con su promedio, las notas de crédito y los comprobantes en cola de reintento.",
      acciones: [
        { boton: "Turno", hace: "Elige el turno que quieres revisar; por defecto ves el tuyo." },
        { boton: "Buscador", hace: "Busca por número, ticket, cliente o medio de pago." },
        { boton: "Reimprimir", hace: "Abre el comprobante para imprimirlo o enviarlo de nuevo." },
        {
          boton: "Reintentar envío",
          hace: "Aparece en los comprobantes «En reintento» para volver a enviarlos a SUNAT.",
        },
        { boton: "Devolución", hace: "Lleva a Devolución con ese comprobante." },
      ],
      pasos: [
        "Elige el turno.",
        "Revisa las cifras de arriba.",
        "Busca el ticket que necesitas.",
        "Reimprímelo, reintenta su envío o inicia una devolución.",
      ],
      dudas: [
        {
          pregunta: "¿Qué significa «En reintento»?",
          respuesta: "SUNAT todavía no respondió. El comprobante se reenvía solo; también puedes pulsar «Reintentar envío».",
        },
      ],
      claves: ["ventas del día", "tickets", "reimprimir", "historial de ventas", "estado SUNAT"],
    },

    "POS-11": {
      queHaces:
        "Configuras las cajas registradoras: su local, el almacén del que vende, su caja de efectivo, la cuenta del POS de tarjeta, sus series de boleta y factura, el modo de balanza y la lista de precios por defecto. La lista muestra también si la caja tiene un turno abierto. Solo la gerencia cambia la configuración; las demás personas solo consultan.",
      acciones: [
        { boton: "Nueva caja", hace: "Crea una caja. Pide código, nombre, local, almacén que vende y serie de boleta." },
        { boton: "Clic en una caja", hace: "Abre su configuración para editarla." },
        {
          boton: "Serie de factura / «Lista de precios por defecto»",
          hace: "Si los dejas vacíos, la caja usa la serie de factura de cada marca y la lista vigente del canal mostrador.",
        },
        {
          boton: "Modo de balanza",
          hace: "«Peso digitado», «Balanza conectada» o «Etiqueta de balanza». La balanza conectada aún no está integrada: la cajera digita el peso.",
        },
        {
          boton: "Estado",
          hace: "Activa o inactiva la caja. No se desactiva con un turno abierto, ni se cambia su local o almacén hasta cerrar ese turno.",
        },
      ],
      pasos: [
        "Pulsa «Nueva caja» o elige una caja de la lista.",
        "Escribe el código y el nombre, y elige el local y el almacén que vende.",
        "Elige la caja de efectivo, el POS de tarjeta y las series.",
        "Elige el modo de balanza y, si hace falta, la lista de precios.",
        "Pulsa «Guardar».",
      ],
      claves: ["configurar caja", "serie de boleta", "balanza", "almacén de venta", "lista de precios"],
    },

    "POS-12": {
      queHaces:
        "Entregas los pedidos que están listos para recoger en este local. Buscas por número de pedido o celular, revisas los productos y el saldo, emites el comprobante, cobras lo que falta y entregas. Si lo pagado cuadra, el pedido se cierra solo.",
      acciones: [
        { boton: "Buscador", hace: "Busca por número de pedido o celular. La columna «Por cobrar» muestra cuánto falta, si está pagado o si hay saldo a favor." },
        { boton: "Local de recojo", hace: "Si atiendes más de un local con mostrador, elige cuál." },
        { boton: "Comprobante", hace: "Elige «Boleta» o «Factura (cliente con RUC)»." },
        {
          boton: "Cobrar y entregar",
          hace: "Aparece si hay saldo por cobrar. Funciona como el cobro del mostrador y necesita un turno abierto.",
        },
        {
          boton: "Entregar pedido",
          hace: "Aparece si no hay nada por cobrar. Si el cliente pagó de más, se entrega sin cobro y el saldo se decide en Pedidos → Saldo del pedido.",
        },
      ],
      pasos: [
        "Busca el pedido por número o celular del cliente.",
        "Revisa los productos, el total, lo pagado y lo que falta.",
        "Elige boleta o factura.",
        "Si falta cobrar, registra el pago y pulsa «Cobrar y entregar»; si no, pulsa «Entregar pedido».",
        "Imprime o envía el comprobante y entrega el pedido.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece un pedido en la lista?",
          respuesta: "Solo aparecen pedidos en estado «Listo» con recojo en este local. Si se recoge en otro local, entrégalo desde una caja de ese local.",
        },
      ],
      claves: ["recojo", "recoger pedido", "entregar pedido", "pedido listo", "cobrar saldo"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Necesito un turno abierto para vender?",
      respuesta: "Sí. Para vender, cobrar o devolver en efectivo necesitas tu turno abierto. Ábrelo en «Abrir turno».",
    },
    {
      pregunta: "¿Puedo vender sin registrar al cliente?",
      respuesta:
        "Sí, con boleta: la venta va a «Clientes varios». La factura necesita un cliente con RUC, y una boleta de monto alto pide el DNI del cliente.",
    },
    {
      pregunta: "¿Por qué salen dos comprobantes en una sola venta?",
      respuesta: "Si vendes productos de marcas distintas, sale un comprobante por cada marca.",
    },
    {
      pregunta: "¿Quién aprueba el cierre de mi turno?",
      respuesta: "La supervisora o la gerencia, en «Aprobación de cierre». Nunca la misma cajera que cerró el turno.",
    },
    {
      pregunta: "¿Qué pasa si SUNAT no responde al emitir?",
      respuesta: "Entrega el ticket igual. El comprobante queda «En reintento» y se envía solo; puedes verlo en Ventas del turno.",
    },
  ],
};
