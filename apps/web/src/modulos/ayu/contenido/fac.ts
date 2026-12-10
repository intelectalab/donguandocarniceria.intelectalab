// Ayuda del módulo Comprobantes y guías. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaFac: AyudaModulo = {
  modulo: "FAC",
  resumen:
    "Aquí se emiten y siguen las facturas, boletas, notas de crédito y débito y guías de remisión electrónicas de todas las marcas, con el RUC de la empresa. Cada documento se informa a SUNAT; si no hay respuesta, el sistema reintenta solo y lo deja en la cola de envío.",
  pantallas: {
    "FAC-01": {
      queHaces:
        "Ves todos los comprobantes emitidos (facturas, boletas y notas) de las marcas y locales a tu alcance. Arriba tienes cuatro cifras de la vista: «Ventas» (con neto e IGV), «Notas de crédito», «Por enviar» (los que aún esperan respuesta de SUNAT y cuántos están por revisar) y «Rechazados». Cada fila muestra el número, el tipo, la marca, el local, el origen (mostrador, pedido, directa o nota), el cliente, la forma de pago, el total y el estado SUNAT.",
      acciones: [
        { boton: "Excel", hace: "Descarga en Excel los comprobantes con los filtros que tengas puestos." },
        {
          boton: "Emisión directa",
          hace: "Abre la pantalla Emisión directa para emitir un comprobante sin pedido. Solo aparece si tu rol puede crear en este módulo.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Tipo», «SUNAT» (pendiente, aceptado, observado, rechazado o de baja), «Estado» (emitidos o anulados), «Origen» y rango de fechas «Desde» y «Hasta». El buscador encuentra por número, cliente, documento o ticket del mostrador.",
        },
        { boton: "Clic en un comprobante", hace: "Abre su detalle, con la representación impresa, los datos, los envíos a SUNAT y las notas y guías relacionadas." },
      ],
      pasos: [
        "Elige la marca y el local arriba en el sistema si quieres ver solo uno; la lista y las cifras se ajustan.",
        "Usa los filtros para afinar, por ejemplo «SUNAT: Rechazado» o un rango de fechas.",
        "Mira la columna «SUNAT»: «Por revisar» indica que se agotaron los reintentos y «Va en el resumen diario» que la boleta se informa en lote.",
        "Haz clic en el comprobante para ver su detalle o actuar sobre él.",
        "Si necesitas la lista fuera del sistema, pulsa «Excel».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué una nota de crédito aparece en rojo y con signo menos?",
          respuesta: "Porque resta a las ventas. La cifra «Notas de crédito» suma esas notas y la cifra «Ventas» muestra el neto ya descontado.",
        },
        {
          pregunta: "¿Qué significa «Reemitido» debajo de un rechazado?",
          respuesta: "Que ese comprobante rechazado por SUNAT ya se volvió a emitir con otro número. El número rechazado no se reutiliza.",
        },
      ],
      claves: ["facturas", "boletas", "lista de comprobantes", "estado SUNAT", "buscar factura", "exportar comprobantes"],
    },

    "FAC-02": {
      queHaces:
        "Ves los pedidos listos, en ruta, entregados o cerrados que pidieron comprobante y aún no lo tienen. Los pedidos entregados hace más de 24 horas llevan el aviso «+24 h sin comprobante» y los que tienen productos por kg sin pesar lo dicen en rojo. Al elegir un pedido ves sus datos, las líneas con el peso real y el total, y a la derecha armas el comprobante: tipo, serie de la marca y el local, forma de pago y, si hace falta, otro comprador.",
      acciones: [
        {
          boton: "Filtro «Estado» y buscador",
          hace: "Filtra los pedidos por estado. El buscador encuentra por número de pedido, cliente o documento.",
        },
        {
          boton: "Tipo",
          hace: "Viene sugerido según el cliente: factura si tiene RUC, boleta si no. La factura exige un RUC válido de 11 dígitos; si no lo tiene, verás el aviso y no se podrá emitir.",
        },
        {
          boton: "Forma de pago / «Días de crédito»",
          hace: "Elige «Contado» o «Crédito». Al crédito, escribe los días (de 1 a 180); si lo dejas vacío, se usan los días por defecto y el vencimiento se calcula solo.",
        },
        {
          boton: "Boleta a nombre de otra persona",
          hace: "Solo en boleta. Te deja poner otro documento (DNI, carné de extranjería, pasaporte o sin documento) y otro nombre para el comprobante.",
        },
        {
          boton: "Emitir factura / «Emitir boleta»",
          hace: "Emite el comprobante con la serie de la marca y el local del pedido y te lleva a su detalle. Se bloquea si no hay serie activa, si la factura no tiene RUC válido o si el total es cero. Solo lo ves si tu rol emite comprobantes.",
        },
      ],
      pasos: [
        "Busca el pedido en la lista y haz clic en él.",
        "Revisa el cliente, su documento y las líneas con el peso real.",
        "Confirma el tipo (factura o boleta) y mira que aparezca la serie.",
        "Elige la forma de pago y, si es al crédito, los días.",
        "Si la boleta va a otra persona, marca «Boleta a nombre de otra persona» y llena sus datos.",
        "Pulsa «Emitir factura» o «Emitir boleta».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo emitir el comprobante del pedido?",
          respuesta:
            "El pedido debe estar listo o entregado y con todos sus productos por kg pesados, porque el comprobante sale con el peso real. También se frena si el pedido no pidió comprobante, si ya tiene uno, si no hay serie activa para su marca y local, o si la factura no tiene un RUC válido.",
        },
        {
          pregunta: "¿Por qué me pide el documento del comprador en la boleta?",
          respuesta:
            "SUNAT pide identificar al comprador cuando la boleta pasa del tope configurado (por defecto S/ 700). Registra el DNI del cliente o usa «Boleta a nombre de otra persona».",
        },
      ],
      claves: ["facturar pedido", "boleta del pedido", "pedidos sin comprobante", "emitir factura", "peso real", "crédito"],
    },

    "FAC-03": {
      queHaces:
        "Emites una factura o boleta que no viene de un pedido ni del mostrador: la venta de un servicio, un ajuste u otra venta. Eliges el emisor (tipo, marca, local y serie), el cliente y las líneas, que pueden ser productos del catálogo de la marca o líneas libres. A la derecha eliges la fecha de emisión y la forma de pago y ves el valor de venta, el IGV y el total.",
      acciones: [
        {
          boton: "Tipo, «Marca», «Local» y «Serie»",
          hace: "La serie sale de la marca y el local elegidos y muestra el número que sigue. Si cambias la marca, se vacían las líneas. Si no hay serie activa, verás «No hay serie activa para esta marca y local».",
        },
        {
          boton: "Buscar cliente",
          hace: "Busca por nombre, RUC, DNI o celular (desde 2 letras). Si no aparece, regístralo primero en Clientes. La factura exige un RUC válido de 11 dígitos.",
        },
        {
          boton: "Buscar producto del catálogo o SKU",
          hace: "Agrega un producto de la marca con su precio. Los productos por kg se agregan en kilos.",
        },
        {
          boton: "Línea libre",
          hace: "Agrega una línea sin producto para un servicio o ajuste. Debes escribir su descripción.",
        },
        {
          boton: "IGV de cada línea",
          hace: "Elige «Gravado», «Exonerado» o «Inafecto». El IGV se calcula dentro del precio de las líneas gravadas.",
        },
        {
          boton: "Fecha de emisión",
          hace: "Por defecto hoy. Puedes elegir un día anterior solo si su período sigue abierto; nunca una fecha futura.",
        },
        {
          boton: "Emitir factura / «Emitir boleta»",
          hace: "Emite con la serie elegida y te lleva al detalle. Se activa cuando hay cliente, serie, al menos una línea y un total mayor que cero. Solo lo ves si tu rol emite comprobantes.",
        },
      ],
      pasos: [
        "Elige el tipo, la marca y el local; revisa que aparezca la serie.",
        "Busca y elige al cliente.",
        "Agrega los productos del catálogo o pulsa «Línea libre» para un servicio o ajuste.",
        "Ajusta la cantidad, el precio y el IGV de cada línea.",
        "Elige la fecha de emisión y la forma de pago (al crédito, los días).",
        "Revisa el total y pulsa «Emitir factura» o «Emitir boleta».",
      ],
      dudas: [
        {
          pregunta: "¿Puedo emitir aquí una nota de crédito?",
          respuesta: "No. Aquí solo se emiten facturas y boletas. Las notas se emiten desde el detalle del comprobante que modifican.",
        },
        {
          pregunta: "¿Por qué no me deja poner un producto de otra marca?",
          respuesta: "El comprobante lleva solo productos de su marca. Si necesitas otra marca, emite otro comprobante con esa marca.",
        },
      ],
      claves: ["comprobante sin pedido", "factura manual", "servicio", "ajuste", "emitir boleta", "línea libre"],
    },

    "FAC-04": {
      queHaces:
        "Ves todo sobre un comprobante: arriba el número, el tipo, el estado SUNAT, el cliente, la marca, el local, la fecha, el origen y el total con su IGV y forma de pago. Debajo, avisos de color si fue rechazado, observado, anulado o si espera reintento. Las pestañas muestran «Representación impresa» (en A4 o 80 mm), «Datos y cobros» (adquirente congelado al emitir, líneas, IGV, pedido y cobros aplicados), «Envíos» (cada intento con la respuesta) y «Notas y guías». Los botones cambian según el estado.",
      acciones: [
        { boton: "Imprimir A4 / «Ticket 80 mm»", hace: "Imprime la representación impresa en hoja A4 o en ticket de 80 mm." },
        {
          boton: "XML / «CDR»",
          hace: "Descarga el XML del comprobante. El CDR (constancia de recepción de SUNAT) solo aparece cuando SUNAT ya respondió.",
        },
        {
          boton: "Reenviar a SUNAT",
          hace: "Aparece en un comprobante pendiente que no va en el resumen diario. Lo envía al momento; si el proveedor no responde, queda en la cola para el próximo intento. Necesitas permiso para reenviar.",
        },
        {
          boton: "Reemitir",
          hace: "Solo en un comprobante rechazado por SUNAT. Emite uno nuevo con otro número y las mismas líneas; el rechazado queda como tal y sus cobros pasan al nuevo.",
        },
        {
          boton: "Nota de crédito / «Nota de débito»",
          hace: "En una factura o boleta vigente, abre la pantalla de la nota con este comprobante ya elegido.",
        },
        {
          boton: "Guía de remisión",
          hace: "Aparece si el comprobante viene de un pedido y aún no tiene una guía vigente. Abre la guía por venta con los datos del pedido.",
        },
        {
          boton: "Anular",
          hace: "Pide un motivo de al menos 5 letras. Si aún no se envió a SUNAT, queda anulado sin más. Si ya se informó, la baja va en la comunicación de baja del día (facturas) o en el resumen diario (boletas). No se puede anular si fue rechazado, si tiene una nota vigente o si tiene cobros aplicados: en esos casos se emite una nota de crédito.",
        },
      ],
      pasos: [
        "Revisa el estado SUNAT y los avisos de color debajo de la cabecera.",
        "Abre la pestaña «Representación impresa» y elige A4 o 80 mm para ver cómo sale.",
        "En «Datos y cobros» revisa el adquirente, las líneas y el saldo por cobrar.",
        "En «Envíos» mira cada intento y la respuesta de SUNAT.",
        "Si hay que corregir, usa «Nota de crédito», «Nota de débito», «Reemitir» o «Anular» según el caso.",
      ],
      dudas: [
        {
          pregunta: "¿Qué hago si SUNAT rechazó el comprobante?",
          respuesta:
            "Lee el motivo en el aviso rojo, corrige el dato (por ejemplo el RUC del cliente en Clientes) y pulsa «Reemitir». Sale un comprobante nuevo con otro número; el rechazado no tiene validez.",
        },
        {
          pregunta: "¿Cuándo anulo y cuándo emito nota de crédito?",
          respuesta:
            "Anula si el comprobante no tiene cobros ni notas. Si ya se cobró o el cliente recibió el producto, emite una nota de crédito con el motivo «Anulación de la operación» o el que corresponda.",
        },
        {
          pregunta: "¿Qué es el adquirente congelado?",
          respuesta: "Son el nombre, documento y dirección del cliente tal como estaban al emitir. Si luego cambias la ficha del cliente, el comprobante no cambia.",
        },
      ],
      claves: ["ver factura", "imprimir comprobante", "descargar XML", "CDR", "anular factura", "reemitir", "reenviar"],
    },

    "FAC-05": {
      queHaces:
        "Emites una nota de crédito contra una factura o boleta vigente para corregirla, descontarla o registrar una devolución. Si entras sin comprobante, primero ves la lista de facturas y boletas vigentes para elegir una. Luego ves el comprobante que modificas con su total, lo ya acreditado y el disponible, eliges el motivo del catálogo 09 de SUNAT y, según el motivo, marcas líneas y cantidades o escribes un monto. La nota toma el mismo cliente y nunca pasa el disponible.",
      acciones: [
        {
          boton: "Motivo (catálogo 09)",
          hace: "Elige entre anulación de la operación, anulación por error en el RUC, corrección de descripción, descuento global, descuento por ítem, devolución total, devolución por ítem, bonificación, diferencia de peso, otros conceptos o ajustes de montos o fechas de pago. Las anulaciones llenan el monto con todo el disponible y la devolución total llena todas las líneas.",
        },
        {
          boton: "Líneas y cantidades",
          hace: "Con descuento por ítem, devoluciones o diferencia de peso, escribes la cantidad de cada línea. Cada una muestra lo que queda por acreditar y no deja pasarlo.",
        },
        {
          boton: "Peso real por línea",
          hace: "Con el motivo de diferencia de peso, solo salen las líneas vendidas por kg. Escribes el peso real que recibió el cliente (menor al facturado) y se acredita la diferencia al precio por kg facturado.",
        },
        {
          boton: "Monto de la nota (con IGV)",
          hace: "Con los demás motivos escribes el monto total de la nota, hasta el disponible del comprobante.",
        },
        {
          boton: "El producto vuelve al almacén",
          hace: "Solo en devoluciones de un comprobante que viene de un pedido. Reingresa el producto con el mismo lote y costo de la venta, por defecto al almacén de devoluciones; puedes elegir otro almacén. Si el comprobante no viene de un pedido, registra el reingreso en Almacén con un ajuste.",
        },
        {
          boton: "Emitir nota de crédito",
          hace: "Emite la nota con la serie de notas de la marca y el local y te lleva a su detalle. Necesita motivo, importe mayor que cero, sustento de al menos 5 letras y serie vigente. Solo funciona si tu rol emite notas de crédito.",
        },
      ],
      pasos: [
        "Entra desde el detalle del comprobante con «Nota de crédito», o elige el comprobante en la lista.",
        "Mira el disponible: es lo máximo que puede acreditar la nota.",
        "Elige el motivo del catálogo 09.",
        "Según el motivo, escribe las cantidades, el peso real o el monto.",
        "Si es devolución, indica si el producto vuelve al almacén y a cuál.",
        "Revisa el sustento (sale en la nota y en el XML) y pulsa «Emitir nota de crédito».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué dice que la nota pasa el disponible?",
          respuesta: "El comprobante ya tiene otras notas de crédito. La suma de todas las notas no puede pasar el total del comprobante.",
        },
        {
          pregunta: "¿Puedo hacer una nota a un comprobante anulado o rechazado?",
          respuesta: "No. Solo se admiten notas sobre facturas y boletas vigentes. Un rechazado se reemite y un anulado ya no tiene efecto.",
        },
      ],
      claves: ["nota de crédito", "devolución", "descuento", "diferencia de peso", "reclamo", "anular operación", "reingreso de stock"],
    },

    "FAC-06": {
      queHaces:
        "Emites una nota de débito que aumenta el valor de una factura o boleta vigente: intereses por mora, aumento en el valor o penalidades u otros conceptos. Si entras sin comprobante, primero eliges uno de la lista de facturas y boletas vigentes. La nota toma el mismo cliente del comprobante.",
      acciones: [
        {
          boton: "Motivo (catálogo 10)",
          hace: "Elige «Intereses por mora», «Aumento en el valor» o «Penalidades u otros conceptos». Al elegirlo, el sustento se llena con ese texto si estaba vacío.",
        },
        { boton: "Monto (con IGV)", hace: "Escribe el importe total de la nota, mayor que cero." },
        { boton: "Sustento", hace: "Explica el cargo; sale en la nota y en el XML. Pide al menos 5 letras." },
        {
          boton: "Emitir nota de débito",
          hace: "Emite la nota con la serie de notas de débito de la marca y el local y te lleva a su detalle. Se bloquea si el comprobante está anulado o rechazado o si no hay serie vigente. Solo funciona si tu rol emite notas.",
        },
      ],
      pasos: [
        "Entra desde el detalle del comprobante con «Nota de débito», o elige el comprobante en la lista.",
        "Elige el motivo del catálogo 10.",
        "Escribe el monto con IGV.",
        "Revisa el sustento y pulsa «Emitir nota de débito».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué dice «sin serie vigente»?",
          respuesta: "No hay una serie activa de nota de débito para la marca y el local del comprobante. Pide que la creen en la pantalla Series.",
        },
      ],
      claves: ["nota de débito", "intereses", "mora", "penalidad", "aumento de valor", "cargo adicional"],
    },

    "FAC-07": {
      queHaces:
        "Ves lo que falta informar a SUNAT. El sistema reintenta solo cada minuto con esperas crecientes y, tras el máximo de intentos, deja el documento «Por revisar» y avisa a Administración. Arriba tienes las cifras «En reintento», «Por revisar», «Rechazados» (sin reemitir) y «En resumen diario». Si hay documentos con más de 24 horas sin informarse, verás un aviso rojo; con el proveedor de prueba, un aviso dice que las respuestas son simuladas.",
      acciones: [
        {
          boton: "Procesar la cola ahora",
          hace: "Envía en el momento todo lo que está por enviar y te dice cuántos se aceptaron, rechazaron o siguen pendientes. Solo aparece si tu rol puede reenviar.",
        },
        {
          boton: "Pestañas «Comprobantes», «Guías» y «Últimos envíos»",
          hace: "Las dos primeras muestran los pendientes y rechazados con sus intentos, el próximo intento y la última respuesta. «Últimos envíos» muestra los 20 envíos más recientes y quién los hizo.",
        },
        {
          boton: "Reenviar",
          hace: "En cada comprobante o guía pendiente, lo envía al momento. Los que van en el resumen diario no se reenvían uno por uno.",
        },
        { boton: "Clic en una fila", hace: "Abre el detalle del comprobante o de la guía." },
        { boton: "Resúmenes y bajas", hace: "En «Últimos envíos», abre la pantalla Resumen diario y bajas." },
      ],
      pasos: [
        "Mira las cifras: si «Por revisar» o «Rechazados» tienen algo, atiéndelos primero.",
        "En la pestaña «Comprobantes» revisa la columna «Próximo intento» y la «Última respuesta».",
        "Para un pendiente, pulsa «Reenviar» o «Procesar la cola ahora».",
        "Para un rechazado, abre su detalle, corrige el dato y reemítelo.",
        "Repite en la pestaña «Guías».",
      ],
      dudas: [
        {
          pregunta: "¿Qué hago con un comprobante «Por revisar»?",
          respuesta:
            "Llegó al máximo de intentos sin respuesta del proveedor. Revisa que la conexión esté bien y reenvíalo a mano con «Reenviar».",
        },
        {
          pregunta: "¿Por qué una boleta dice «Va en el resumen diario»?",
          respuesta: "Cuando la empresa informa las boletas por resumen, no se envían una por una: van en el lote del día en la pantalla Resumen diario y bajas.",
        },
      ],
      claves: ["pendientes SUNAT", "reintentos", "reenviar", "rechazados", "sin respuesta", "cola"],
    },

    "FAC-08": {
      queHaces:
        "Ves los lotes que se mandan a SUNAT por día: los resúmenes de boletas y las comunicaciones de baja de comprobantes ya informados. SUNAT responde a cada lote con un ticket que se consulta después. Arriba aparecen las boletas que esperan entrar en un resumen, por fecha (solo si la empresa informa las boletas por resumen diario; si no, se envían una por una). Al abrir un lote ves su tipo, día, estado, ticket, fechas, quién lo armó, sus documentos (altas y bajas con su motivo) y sus envíos.",
      acciones: [
        {
          boton: "Armar resumen",
          hace: "Junta en un lote las boletas pendientes de ese día. No deja armar dos resúmenes con las mismas boletas.",
        },
        {
          boton: "Enviar / «Enviar a SUNAT»",
          hace: "Manda el lote que está «Por enviar». Si SUNAT lo recibe, pasa a «Enviado, con ticket»; si el proveedor no responde, inténtalo de nuevo. Un lote sin documentos no se envía.",
        },
        {
          boton: "Consultar ticket",
          hace: "En un lote enviado, pregunta a SUNAT por su ticket y actualiza el estado a aceptado o rechazado.",
        },
        { boton: "Filtro «Tipo»", hace: "Muestra solo los resúmenes de boletas o solo las bajas." },
        { boton: "Clic en un lote", hace: "Abre su detalle con los documentos y los envíos." },
      ],
      pasos: [
        "Si hay boletas por informar, pulsa «Armar resumen» en la fecha que corresponde.",
        "En la lista, pulsa «Enviar» en el lote «Por enviar».",
        "Cuando tenga ticket, pulsa «Consultar ticket» hasta que diga «Aceptado».",
        "Si sale rechazado, abre el lote y lee el error.",
      ],
      dudas: [
        {
          pregunta: "¿De dónde salen las comunicaciones de baja?",
          respuesta:
            "Se arman solas al anular un comprobante que ya se informó a SUNAT: las facturas van en la comunicación de baja del día y las boletas en el resumen diario. Desde aquí las envías y consultas su ticket.",
        },
      ],
      claves: ["resumen diario", "comunicación de baja", "ticket SUNAT", "bajas", "boletas por resumen", "anulaciones"],
    },

    "FAC-09": {
      queHaces:
        "Emites y consultas guías de remisión electrónicas remitente, que sustentan el traslado de mercadería. Ves la lista de guías con su motivo, fecha, trayecto, transporte, peso, bultos y estado SUNAT, y arriba las transferencias de Almacén que esperan su guía. La guía puede salir desde un pedido (venta), desde una transferencia entre locales o ser directa por otros motivos. Al abrir una guía ves todos sus datos, los bienes y los envíos.",
      acciones: [
        {
          boton: "Filtros «Motivo» y «SUNAT» y buscador",
          hace: "Filtra por motivo de traslado y estado SUNAT. El buscador encuentra por número, destino, pedido o placa.",
        },
        {
          boton: "Emitir guía (en una transferencia)",
          hace: "Abre la guía de esa transferencia con el local de partida, el de llegada y los bienes ya puestos, que no se cambian. Al emitirla, queda registrada en la transferencia.",
        },
        {
          boton: "Guía directa",
          hace: "Abre una guía vacía para otros motivos. Agregas los bienes buscando productos del catálogo por marca. La guía por venta no se emite aquí: sale desde el detalle del comprobante con «Guía de remisión».",
        },
        {
          boton: "Modalidad",
          hace: "Con transporte público eliges el transportista con RUC. Con transporte privado eliges el vehículo, el conductor y escribes su licencia (una letra y 8 números, por ejemplo Q40143565).",
        },
        {
          boton: "Emitir guía",
          hace: "Emite la guía con la serie del local de partida y te lleva a su detalle. Necesita al menos un bien, el peso bruto y los bultos. El traslado no puede empezar antes de hoy. Solo funciona si tu rol emite guías.",
        },
        { boton: "Imprimir", hace: "En el detalle, imprime la representación impresa de la guía en A4." },
        { boton: "Reenviar a SUNAT", hace: "En una guía pendiente, la envía al momento. Necesitas permiso para reenviar." },
        {
          boton: "Anular",
          hace: "Pide un motivo de al menos 5 letras. No se anula la guía de una transferencia que ya salió con ella.",
        },
      ],
      pasos: [
        "Elige cómo empieza la guía: desde el comprobante del pedido, con «Emitir guía» en una transferencia o con «Guía directa».",
        "En «Traslado» revisa el motivo, el local de partida, la serie, la fecha de inicio y el punto o local de llegada.",
        "En «Transporte» elige la modalidad y llena el transportista, o el vehículo, el conductor y la licencia.",
        "Escribe el peso bruto y los bultos; debajo ves cuánto suman los bienes.",
        "Revisa los bienes y sus cantidades, agrega observaciones si hace falta y pulsa «Emitir guía».",
      ],
      dudas: [
        {
          pregunta: "¿Qué motivo uso para llevar mercadería a otro local?",
          respuesta:
            "El traslado entre establecimientos de la misma empresa, y se emite desde la transferencia de Almacén. Un traslado entre locales propios no es una venta.",
        },
        {
          pregunta: "¿Por qué no aparece el motivo que necesito?",
          respuesta: "Solo se muestran los motivos habilitados para la empresa. Si necesitas otro, pide a Administración que lo habilite.",
        },
      ],
      claves: ["guía de remisión", "traslado", "transferencia", "transportista", "placa", "conductor", "GRE"],
    },

    "FAC-10": {
      queHaces:
        "Ves las series electrónicas de facturas, boletas, notas y guías: su tipo, marca, local, el número que sigue, cuántos se emitieron, el último uso y su estado. Cada marca emite con su propia serie y el mismo RUC de la empresa; las notas usan la serie de su tipo y del comprobante que modifican (con F para facturas y con B para boletas). Si una serie lleva usado el 80 % o más de su numeración, lo verás en amarillo.",
      acciones: [
        { boton: "Filtro «Tipo»", hace: "Muestra solo las series de un tipo de documento." },
        {
          boton: "Nueva serie",
          hace: "Abre el formulario para crear una serie: tipo, serie (4 caracteres en formato SUNAT, por ejemplo F001, B001 o T001), marca (sin marca es del mostrador o de todas), local (o todos), correlativo inicial y nota. La serie es única en la empresa. Solo aparece si tu rol gestiona series.",
        },
        {
          boton: "Activar / «Desactivar»",
          hace: "Cambia el estado de la serie y pide un motivo de 10 a 40 letras. Una serie inactiva no numera: los comprobantes usan otra serie activa de la marca y el local.",
        },
      ],
      pasos: [
        "Revisa que cada marca y local tenga su serie activa de factura, boleta, notas y guía.",
        "Para crear una, pulsa «Nueva serie» y elige el tipo.",
        "Escribe la serie con el formato del ejemplo y elige la marca y el local.",
        "Si la serie ya se usó en otro sistema, pon como correlativo inicial el siguiente número libre.",
        "Pulsa «Crear serie».",
      ],
      dudas: [
        {
          pregunta: "¿Se puede reutilizar un número de una serie?",
          respuesta: "No. El correlativo solo avanza; ni siquiera un comprobante rechazado devuelve su número.",
        },
      ],
      claves: ["series", "correlativo", "numeración", "F001", "B001", "nueva serie"],
    },

    "FAC-11": {
      queHaces:
        "Diseñas cómo se imprime el comprobante de cada marca: si muestra el logo, el pie legal y las leyendas. La razón social y el RUC son siempre los de la empresa emisora. Arriba eliges la marca; a la izquierda editas y a la derecha ves la vista previa en A4 o 80 mm con el último comprobante aceptado de esa marca. El logo y el color de la marca se cambian en la pantalla Marcas.",
      acciones: [
        {
          boton: "Mostrar el logo en el impreso",
          hace: "Prende o apaga el logo en el comprobante. Solo se puede usar si la marca tiene un logo cargado.",
        },
        {
          boton: "Pie legal",
          hace: "Obligatorio. Escribe en él la razón social y el RUC de la empresa emisora; si el texto no menciona el RUC, no se guarda.",
        },
        { boton: "Leyendas", hace: "Opcional: «Gracias por su compra», horario, redes u otro texto corto." },
        { boton: "A4 / «80 mm»", hace: "Cambia la vista previa entre hoja A4 y ticket de 80 mm." },
        {
          boton: "Guardar plantilla",
          hace: "Guarda los cambios de la marca. Solo lo ves si tu rol puede editar en este módulo; si no, ves las plantillas sin poder cambiarlas.",
        },
      ],
      pasos: [
        "Elige la marca en las píldoras de arriba.",
        "Decide si el impreso muestra el logo.",
        "Escribe el pie legal con la razón social y el RUC de la empresa.",
        "Agrega las leyendas si quieres.",
        "Revisa la vista previa en A4 y en 80 mm y pulsa «Guardar plantilla».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo la vista previa?",
          respuesta: "La vista previa usa un comprobante aceptado de esa marca. Si la marca aún no tiene ninguno, no hay ejemplo que mostrar.",
        },
      ],
      claves: ["diseño del comprobante", "logo", "pie legal", "leyendas", "ticket", "formato de impresión"],
    },

    "FAC-12": {
      queHaces:
        "Ves el resumen del mes de los comprobantes, pensado para la contadora. Las cifras muestran las ventas del mes con la cantidad de comprobantes, las notas de crédito (y qué porcentaje de las ventas son), el neto con el IGV y las notas de débito, y el tiempo típico de aceptación de SUNAT con el porcentaje de rechazados. La tabla agrupa por tipo, marca y estado SUNAT, con cantidad, rango de números, valor de venta, IGV y total. Avisos de color alertan si hay comprobantes con más de 24 horas sin informarse o pedidos entregados hace más de un día sin comprobante.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes que quieres ver. No se puede elegir un mes futuro." },
        {
          boton: "Excel para la contadora",
          hace: "Descarga un Excel con una hoja de resumen por tipo, marca y estado y otra con un renglón por comprobante (registro de ventas).",
        },
      ],
      pasos: [
        "Elige la marca y el local arriba en el sistema si quieres solo uno.",
        "Elige el mes.",
        "Revisa las cifras y los avisos; si hay pendientes, atiéndelos en la cola de envío o en Emitir desde el pedido.",
        "Pulsa «Excel para la contadora» y envíale el archivo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el neto es menor que las ventas?",
          respuesta: "El neto descuenta las notas de crédito del mes. Las notas de débito se muestran aparte debajo del neto.",
        },
      ],
      claves: ["reporte mensual", "contadora", "registro de ventas", "cierre de mes", "IGV del mes", "excel"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cuándo emito factura y cuándo boleta?",
      respuesta:
        "La factura es para clientes con RUC válido de 11 dígitos. La boleta es para consumidores con DNI u otro documento, o sin documento si no pasa el tope configurado (por defecto S/ 700); si lo pasa, hay que identificar al comprador.",
    },
    {
      pregunta: "¿Qué significan los estados SUNAT?",
      respuesta:
        "Pendiente: aún no hay respuesta y el sistema reintenta. Aceptado: SUNAT lo recibió. Observado: aceptado con observaciones. Rechazado: no tiene validez y se reemite con otro número. De baja: se anuló ante SUNAT.",
    },
    {
      pregunta: "¿Cómo corrijo un comprobante ya emitido?",
      respuesta:
        "Si SUNAT lo rechazó, reemítelo desde su detalle. Si está vigente, usa una nota de crédito para bajar el importe, devolver o anular la operación, o una nota de débito para aumentarlo. Solo se anula directamente si no tiene cobros ni notas.",
    },
    {
      pregunta: "¿Por qué no aparece la serie al emitir?",
      respuesta:
        "No hay una serie activa de ese tipo para la marca y el local. Pide a quien gestiona las series que la cree o la active en la pantalla Series.",
    },
  ],
};
