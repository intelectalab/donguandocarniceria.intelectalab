// Ayuda del módulo Etiquetas y trazabilidad. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaEtq: AyudaModulo = {
  modulo: "ETQ",
  resumen:
    "Aquí se arman las plantillas de etiqueta de cada marca, se imprimen las etiquetas de cada lote con su peso, precio y QR, y se sigue la trazabilidad de un lote hacia atrás (insumos, proveedor, granja) y hacia adelante (lotes derivados y clientes). Si un lote sale mal, desde aquí se inicia el retiro y se contacta a cada cliente que lo compró.",
  pantallas: {
    "ETQ-01": {
      queHaces:
        "Ves las plantillas de etiqueta con su nombre, marca, formato y tamaño en mm, si llevan QR, cuántas impresiones tienen y su estado («Borrador», «Activa» o «Retirada»). El cuerpo de la plantilla usa campos entre llaves, como {{lot}} o {{expiry_date}}, que se llenan con los datos del lote al imprimir. Una plantilla activa debe llevar producto, marca, peso, lote, fechas y registro sanitario.",
      acciones: [
        {
          boton: "Nueva plantilla",
          hace: "Abre el editor con nombre, código, marca, formato («ZPL (térmica)», «ESC/POS (ticket)» o «PDF»), estado, ancho y alto en mm, «Incluye QR de trazabilidad» y el cuerpo, que ya trae los campos obligatorios. Solo aparece si tu rol puede editar plantillas (lo hacen Calidad o Marketing).",
        },
        {
          boton: "Botones de campos ({{…}})",
          hace: "Debajo del cuerpo hay un botón por cada campo disponible (producto, peso, precio, conservación, código de barras, origen y otros). Al pulsarlo se agrega al final del cuerpo.",
        },
        {
          boton: "Vista previa con datos de ejemplo",
          hace: "Muestra cómo saldría la etiqueta con el tamaño elegido. Debajo te avisa los campos obligatorios que faltan y los campos que el sistema no reconoce.",
        },
        { boton: "Filtros «Marca» y «Estado»", hace: "Filtran las plantillas por marca y por estado." },
        { boton: "Clic en una plantilla", hace: "Abre la plantilla. Si tu rol no puede editarla, la ves solo para consulta." },
      ],
      pasos: [
        "Pulsa «Nueva plantilla».",
        "Escribe el nombre y el código, y elige la marca, el formato y el tamaño en mm.",
        "Arma el cuerpo: deja los campos obligatorios y agrega los que quieras con los botones de campos.",
        "Mira la vista previa y revisa que el aviso diga que tiene todos los campos obligatorios.",
        "Elige el estado «Activa» cuando esté lista y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo activar la plantilla?",
          respuesta:
            "Le faltan campos obligatorios (producto, marca, peso neto, lote, fecha de producción, vencimiento o registro sanitario). Si marcaste que incluye QR, también debe llevar el campo del QR. Puedes guardarla como borrador mientras la terminas.",
        },
      ],
      claves: ["plantilla de etiqueta", "diseño de etiqueta", "formato ZPL", "campos de la etiqueta", "rotulado"],
    },

    "ETQ-02": {
      queHaces:
        "Imprimes las etiquetas de un lote. Eliges el lote y la plantilla, pesas si el producto se vende por peso, y revisas la vista previa antes de imprimir. El precio sale de la lista del canal: en productos por kg es el precio por kg por el peso. La vista previa muestra la etiqueta, el producto, el peso, el precio por kg, el total, el código de barras y el enlace a la página pública del QR.",
      acciones: [
        { boton: "Lote", hace: "Busca el lote por su código, el producto o el código del producto, y muestra su estado. Con la X lo cambias." },
        { boton: "Plantilla", hace: "Solo aparecen las plantillas activas." },
        {
          boton: "«Peso neto», «Copias», «Impresora» y «Canal»",
          hace: "El peso neto es lo que marca la balanza y es obligatorio en lo que se vende por peso. Las copias van de 1 a 500. Si no eliges impresora, sale por la del local. El canal define la lista de precios.",
        },
        { boton: "Vista previa", hace: "Arma la etiqueta con los datos reales del lote. Si cambias cualquier dato, hay que volver a pedirla." },
        {
          boton: "Imprimir",
          hace: "Se activa después de la vista previa y solo si el lote se puede etiquetar. Manda las copias a la impresora y deja la impresión en el historial. Solo aparece si tu rol puede imprimir etiquetas.",
        },
      ],
      pasos: [
        "Busca y elige el lote.",
        "Elige la plantilla.",
        "Si el producto se vende por peso, pésalo y escribe el peso neto.",
        "Revisa las copias, la impresora y el canal.",
        "Pulsa «Vista previa» y revisa la etiqueta, el peso y el precio.",
        "Si no hay aviso rojo, pulsa «Imprimir».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué me sale «Este lote no se etiqueta»?",
          respuesta:
            "El lote está rechazado, retenido (bloqueado) o retirado, o el producto no tiene registro sanitario DIGESA vigente. En el último caso, el aviso trae un enlace para ver los registros sanitarios. Un lote en cuarentena sí se puede etiquetar.",
        },
        {
          pregunta: "¿Por qué el total sale con «—»?",
          respuesta: "El producto no tiene precio vigente en la lista del canal elegido. Revisa el canal o la lista de precios.",
        },
      ],
      claves: ["imprimir etiqueta", "etiquetar lote", "rotular paquete", "peso y precio", "impresora térmica"],
    },

    "ETQ-03": {
      queHaces:
        "Ves todas las impresiones de etiquetas: fecha, lote y producto, plantilla, copias, peso y precio, quién imprimió con su local e impresora, y el tipo (de dónde salió: impresión manual, cierre de orden, almacén, caja o preparación). Las reimpresiones se marcan como «Reimpresión» con su motivo. Las impresiones no se editan ni se borran.",
      acciones: [
        { boton: "Filtros de fecha y «Tipo»", hace: "Filtran por rango de fechas y por «Solo reimpresiones». El buscador encuentra por lote, producto, plantilla o usuario." },
        { boton: "Ver todos", hace: "Aparece cuando llegaste filtrado por un lote; quita ese filtro." },
        {
          boton: "Clic en una impresión",
          hace: "Abre su detalle: lote (con enlace a su trazabilidad), producto, plantilla, copias, peso, precio, canal, impresora, código de barras, origen y sus reimpresiones.",
        },
        {
          boton: "Reimprimir",
          hace: "Dentro del detalle. Sale la misma etiqueta con el mismo peso y precio. Pide un motivo de al menos 5 caracteres, que queda en el historial, y puedes elegir otra impresora. Solo aparece si tu rol puede reimprimir (lo autorizan el jefe de producción o Calidad).",
        },
      ],
      pasos: [
        "Busca la impresión por lote o filtra por fecha.",
        "Haz clic en ella para abrir su detalle.",
        "Si tienes que reimprimir, elige la impresora (o deja la misma).",
        "Pulsa «Reimprimir», escribe el motivo y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué la reimpresión pide motivo?",
          respuesta:
            "Toda reimpresión queda enlazada a la impresión original y con su motivo, para controlar etiquetas repetidas. El porcentaje de reimpresiones se mide en el Tablero de trazabilidad.",
        },
      ],
      claves: ["historial de etiquetas", "reimprimir etiqueta", "reimpresión", "quién imprimió", "impresiones"],
    },

    "ETQ-04": {
      queHaces:
        "Buscas un lote y ves de dónde vino y a dónde fue. Arriba están sus datos: producto, estado, origen (compra, producción, granja…) con proveedor o granja, orden de producción, fechas, etiquetas impresas y retiros. Luego, «Hacia atrás» con los insumos y lotes de origen, «Hacia adelante» con los lotes que se produjeron con él, y «Ventas» con cada documento, cliente, teléfono, lote y kg, en todos los niveles.",
      acciones: [
        { boton: "Buscador de lote", hace: "Escribe al menos dos letras del código del lote o del producto y elige el lote." },
        { boton: "Clic en un lote del árbol", hace: "Cambia a la trazabilidad de ese lote, para seguir subiendo o bajando por la cadena." },
        { boton: "Exportar PDF", hace: "Abre la impresión del navegador con la trazabilidad, para guardarla como PDF." },
        {
          boton: "Iniciar retiro",
          hace: "Abre Nuevo retiro con este lote ya agregado. Solo aparece si tu rol puede iniciar retiros (Calidad o Gerencia).",
        },
        { boton: "Enlaces «Etiquetas impresas» y retiros", hace: "Abren el historial de impresiones de este lote o el seguimiento de su retiro." },
      ],
      pasos: [
        "Escribe el código del lote o el nombre del producto y elige el lote.",
        "Revisa «Hacia atrás» para ver sus insumos, proveedor o granja.",
        "Revisa «Hacia adelante» para ver qué lotes se hicieron con él.",
        "Mira «Ventas» para saber a qué clientes llegó y cuántos kg.",
        "Si hace falta, pulsa «Exportar PDF» o «Iniciar retiro».",
      ],
      dudas: [
        {
          pregunta: "¿Las ventas incluyen los lotes derivados?",
          respuesta: "Sí. La tabla de ventas suma lo vendido de este lote y de los lotes producidos con él, con el lote de cada venta.",
        },
        {
          pregunta: "¿Por qué «Hacia atrás» está vacío?",
          respuesta: "Si el lote fue comprado, no tiene insumos propios: su origen es el proveedor que aparece en los datos del lote.",
        },
      ],
      claves: ["trazabilidad", "rastrear lote", "de dónde vino", "a quién se vendió", "genealogía del lote"],
    },

    "ETQ-05": {
      queHaces:
        "Ves la lista de retiros de lote con su número, motivo y clase de riesgo, lotes, quién y cuándo lo inició, el avance del contacto con clientes, los kg recuperados de los vendidos y el estado («En curso» o «Cerrado»). Un retiro bloquea el stock de los lotes y arma la lista de clientes que compraron; se cierra cuando todos tienen su resultado de contacto.",
      acciones: [
        { boton: "Nuevo retiro", hace: "Abre la pantalla para iniciar un retiro. Solo aparece si tu rol puede iniciar retiros (Calidad o Gerencia)." },
        { boton: "Filtro «Estado» y buscador", hace: "Filtran por en curso o cerrado y buscan por número, motivo o lote." },
        { boton: "Clic en un retiro", hace: "Abre su seguimiento por cliente." },
      ],
      pasos: [
        "Filtra por «En curso» para ver los retiros que aún se están atendiendo.",
        "Mira la columna «Contacto» para saber cuántos clientes faltan.",
        "Haz clic en el retiro para seguir contactando o cerrarlo.",
      ],
      claves: ["retiro de lote", "recall", "lotes retirados", "alerta sanitaria", "lista de retiros"],
    },

    "ETQ-06": {
      queHaces:
        "Inicias un retiro de lote. Agregas los lotes afectados, decides si incluir los lotes derivados, eliges la clase de riesgo y escribes el motivo. A la derecha ves el alcance antes de confirmar: cuántos lotes, a cuántos clientes llegó y cuántos kg, el stock que se bloquea, las órdenes de producción en curso que usan esos lotes y la lista de clientes con teléfono y comprobantes.",
      acciones: [
        { boton: "Lotes", hace: "Busca y agrega cada lote afectado. Con la X de cada lote lo quitas. El alcance se recalcula solo." },
        { boton: "Incluir lotes derivados", hace: "Viene marcado. Suma al retiro los lotes que se produjeron con estos lotes como insumo." },
        { boton: "Clase de riesgo", hace: "«Clase I · riesgo grave», «Clase II · riesgo moderado» o «Clase III · riesgo bajo»." },
        { boton: "Ver alcance", hace: "Vuelve a calcular los lotes, clientes y stock afectados." },
        {
          boton: "Iniciar retiro",
          hace: "Pide confirmación porque no se puede deshacer. Pasa los lotes a «Retirado» (también los de cuarentena), bloquea su stock, arma la lista de contacto por cliente con sus kg y avisa a Calidad, Gerencia, jefe de producción, almacén y supervisora de ventas. Luego te lleva al seguimiento. Necesita el motivo de al menos 5 caracteres.",
        },
      ],
      pasos: [
        "Busca y agrega los lotes afectados.",
        "Deja marcado «Incluir lotes derivados» si el problema pudo pasar a los productos hechos con ellos.",
        "Elige la clase de riesgo y escribe el motivo: qué se encontró y dónde.",
        "Revisa el alcance: lotes, clientes, stock a bloquear y órdenes en curso.",
        "Pulsa «Iniciar retiro» y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué me sale que iniciar un retiro lo hace Calidad o Gerencia?",
          respuesta: "Tu rol no tiene permiso para iniciar retiros. Avisa a Calidad o a Gerencia con el lote y el motivo.",
        },
        {
          pregunta: "¿Qué pasa si ningún cliente compró el lote?",
          respuesta: "El retiro igual se inicia: solo se bloquea el stock y la lista de contacto queda vacía.",
        },
      ],
      claves: ["iniciar retiro", "nuevo recall", "bloquear lote", "retirar producto", "clase de riesgo"],
    },

    "ETQ-07": {
      queHaces:
        "Sigues un retiro cliente por cliente. Ves el motivo, el estado, cuándo se inició, cuándo se armó la lista de clientes (y en cuántos minutos), si se avisó a la autoridad, el avance del contacto, los kg recuperados de los vendidos y los lotes con su stock. Abajo está cada cliente con teléfono, comprobante o pedido, lote, kg y resultado. Si entras sin elegir un retiro, ves la lista de retiros en curso para elegir uno.",
      acciones: [
        {
          boton: "Aviso",
          hace: "Aparece si el cliente tiene teléfono. Muestra el mensaje de aviso del retiro con su nombre, lote y producto, y el botón «Abrir WhatsApp» con el mensaje listo para enviar.",
        },
        {
          boton: "Resultado",
          hace: "Registra el resultado del contacto: «Por contactar», «Contactado», «Recuperado» o «No ubicable», con notas y kg recuperados. «Recuperado» exige los kg, que no pueden pasar de lo que compró. Solo con el retiro en curso y si tu rol puede iniciar o cerrar retiros.",
        },
        {
          boton: "Cerrar retiro",
          hace: "Pide un resumen (qué se recuperó, qué se destruyó y la causa) y la casilla «Se avisó a la autoridad sanitaria». Solo se cierra cuando ningún cliente queda «Por contactar». Lo hace Calidad.",
        },
        { boton: "Enlace del lote", hace: "Abre la trazabilidad de ese lote." },
      ],
      pasos: [
        "Elige el retiro en curso que vas a seguir.",
        "En cada cliente, pulsa «Aviso» y luego «Abrir WhatsApp» para mandarle el mensaje.",
        "Pulsa «Resultado» y registra lo que pasó, con los kg recuperados si devolvió producto.",
        "Repite hasta que ningún cliente quede «Por contactar».",
        "Pulsa «Cerrar retiro», escribe el resumen, marca si se avisó a la autoridad y guarda.",
      ],
      dudas: [
        {
          pregunta: "¿El mensaje de WhatsApp se envía solo?",
          respuesta: "No. «Abrir WhatsApp» abre el chat con el mensaje listo; tú lo envías y después registras el resultado del contacto.",
        },
        {
          pregunta: "¿Por qué no puedo cerrar el retiro?",
          respuesta: "Quedan clientes sin resultado. Registra el resultado de cada uno (aunque sea «No ubicable») y escribe el resumen.",
        },
      ],
      claves: ["seguimiento del retiro", "contactar clientes", "aviso por WhatsApp", "kg recuperados", "cerrar retiro"],
    },

    "ETQ-08": {
      queHaces:
        "Ves el QR de un lote y la página pública que se abre al escanearlo. Esa página se abre sin iniciar sesión y muestra solo datos del producto y del lote: producto, marca, lote, fechas, conservación, registro sanitario y, si viene de la granja, el origen «De nuestra granja a tu mesa». No muestra precio, costo, cliente ni pedido. Si el lote está en retiro, lo avisa primero. A la derecha ves la página tal como la ve el cliente en su celular.",
      acciones: [
        { boton: "Buscador de lote", hace: "Busca el lote por código o producto. Con la X lo cambias." },
        { boton: "Abrir la página", hace: "Abre la página pública del lote en otra pestaña." },
      ],
      pasos: [
        "Busca y elige el lote.",
        "Revisa el QR y el resumen: producto, marca, vencimiento, registro, estado y origen.",
        "Mira a la derecha cómo lo verá el cliente, o pulsa «Abrir la página».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un lote no tiene página pública?",
          respuesta:
            "La página se activa cuando Calidad libera el lote. Mientras esté en cuarentena, retenido o rechazado, el QR muestra «lote no disponible».",
        },
      ],
      claves: ["QR del lote", "página pública", "escanear etiqueta", "origen granja", "consulta del cliente"],
    },

    "ETQ-09": {
      queHaces:
        "Ves los indicadores de trazabilidad de los últimos 90 días (o del rango que elijas): minutos promedio para listar a los clientes de un retiro, porcentaje de kg recuperados de los vendidos, porcentaje de reimpresiones y retiros en curso. Abajo ves las reimpresiones por local, los retiros en curso con los clientes que faltan contactar y las impresiones por local. Si alguna marca no tiene plantilla activa, un aviso te lo dice. Es una pantalla de consulta.",
      acciones: [
        { boton: "Fechas «Desde» y «Hasta»", hace: "Cambian el periodo de los indicadores." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Minutos para listar clientes» y «Kg recuperados» abren los Retiros de lote; «Reimpresiones» abre el historial solo con reimpresiones (se pinta en amarillo si pasa del 5 %); «Retiros en curso» abre el Seguimiento del retiro.",
        },
        { boton: "Ir a plantillas", hace: "En el aviso de marcas sin plantilla activa, abre las Plantillas de etiqueta: esas marcas no se pueden etiquetar." },
        { boton: "Clic en un retiro en curso", hace: "Abre su seguimiento." },
      ],
      pasos: [
        "Elige el periodo si no quieres los últimos 90 días.",
        "Revisa si hay marcas sin plantilla activa y crea su plantilla.",
        "Mira el porcentaje de reimpresiones y qué local tiene más.",
        "Revisa los retiros en curso y cuántos clientes faltan contactar.",
      ],
      claves: ["indicadores de trazabilidad", "tablero de retiros", "reimpresiones", "kg recuperados", "reporte de etiquetas"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué lotes no se pueden etiquetar?",
      respuesta:
        "Los lotes rechazados, retenidos o retirados, y los productos que exigen registro sanitario DIGESA y no lo tienen vigente. Un lote en cuarentena sí se etiqueta.",
    },
    {
      pregunta: "¿Qué hago si un lote salió mal?",
      respuesta:
        "Avisa a Calidad o Gerencia. Ellos buscan el lote en Trazabilidad de un lote y pulsan «Iniciar retiro»: el stock se bloquea, se arma la lista de clientes que lo compraron y desde Seguimiento del retiro se contacta a cada uno.",
    },
    {
      pregunta: "¿Qué ve el cliente al escanear el QR de la etiqueta?",
      respuesta:
        "Una página sin inicio de sesión con el producto, la marca, el lote, las fechas, la conservación, el registro sanitario y, si viene de la granja, su origen. Nunca ve precios, costos ni datos de otros clientes. Si el lote está en retiro, ve primero el aviso para no consumirlo.",
    },
    {
      pregunta: "¿Puedo reimprimir una etiqueta?",
      respuesta:
        "Sí, desde Historial de impresiones, si tu rol lo permite. Sale igual a la original y pide un motivo que queda registrado.",
    },
  ],
};
