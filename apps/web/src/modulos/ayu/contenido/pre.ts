// Ayuda del módulo Preparación de pedidos. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaPre: AyudaModulo = {
  modulo: "PRE",
  resumen:
    "Aquí se preparan los pedidos confirmados: se agrupan en olas por local y franja, se arman escaneando cada paquete contra el pedido, se pesan, se embolsan con etiquetas numeradas, otra persona los verifica con foto y se cargan al vehículo escaneando cada bolsa en el orden de las paradas.",
  pantallas: {
    "PRE-01": {
      queHaces:
        "Agrupas los pedidos confirmados de una fecha de entrega en olas por local y franja. Arriba ves las cifras «Confirmados sin ola», «Olas» (con cuántas siguen en borrador), «En preparación» y «Listos». Debajo están los pedidos confirmados sin ola, agrupados por local y franja, y la lista «Olas del día» con su estado y avance. Al liberar una ola, sus pedidos pasan a «En preparación» y reciben su ruta y parada.",
      acciones: [
        { boton: "Fecha de entrega, «Hoy» y «Mañana»", hace: "Cambian el día que estás planificando." },
        { boton: "Local", hace: "Aparece si tienes más de un local: muestra solo los pedidos y olas de ese local." },
        {
          boton: "Casillas de cada pedido y «Todos»",
          hace: "Eligen los pedidos del grupo que irán en la ola. Debajo ves cuántos elegiste y sus kg estimados. Una ola es de un solo local. Solo las ve quien gestiona las olas.",
        },
        {
          boton: "Crear en borrador",
          hace: "Crea la ola con los pedidos elegidos sin liberarla todavía. Mientras está en borrador puedes sacar pedidos o cancelarla.",
        },
        {
          boton: "Crear y liberar",
          hace: "Crea la ola y la libera en un paso: los pedidos pasan a «En preparación» con su ruta y parada, y ya se pueden armar.",
        },
        {
          boton: "Liberar / «Cancelar» (ola en borrador)",
          hace: "«Liberar» manda la ola a preparación. No se libera si algún pedido ya no está confirmado: sácalo primero. «Cancelar» devuelve los pedidos a la lista sin ola y pide un motivo opcional; una ola ya liberada no se cancela.",
        },
        {
          boton: "Cerrar",
          hace: "Cierra una ola liberada cuando todos sus pedidos están verificados. Mientras falte alguno, el botón queda bloqueado.",
        },
        {
          boton: "Clic en una ola / «Lista consolidada»",
          hace: "El número de la ola abre sus pedidos con ruta, parada, preparador y avance; en borrador puedes sacar un pedido con el tacho. «Lista consolidada» abre lo que hay que sacar de cámara para esa ola.",
        },
      ],
      pasos: [
        "Elige la fecha de entrega (por ejemplo «Hoy») y, si hace falta, el local.",
        "En «Pedidos confirmados sin ola», marca los pedidos de una franja o usa «Todos».",
        "Pulsa «Crear y liberar» si ya se pueden armar, o «Crear en borrador» si aún vas a ajustar la ola.",
        "Si la dejaste en borrador, revísala en «Olas del día» y pulsa «Liberar» cuando esté lista.",
        "Sigue el avance de cada ola y pulsa «Cerrar» cuando todos sus pedidos estén verificados.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo las casillas ni los botones para crear olas?",
          respuesta: "Crear, liberar, cancelar y cerrar olas es solo para quien gestiona las olas. Los demás ven la planificación sin cambiarla.",
        },
        {
          pregunta: "¿Qué significa la etiqueta «Sin stock» en un pedido?",
          respuesta: "Al pedido le falta stock para alguno de sus productos. Puedes ponerlo en la ola, pero al armarlo quizá haya que registrar un faltante.",
        },
      ],
      claves: ["ola", "planificar preparación", "agrupar pedidos", "liberar ola", "franja", "olas del día"],
    },

    "PRE-02": {
      queHaces:
        "Ves todo lo que hay que sacar de cámara y congeladora para una ola, sumado por producto: ubicación, cantidad, kg estimados, el lote que toca por FEFO con su vencimiento, los pedidos que lo llevan y lo que ya se armó. Los cortes pedidos aparecen debajo de cada producto. Si el stock no alcanza, la fila sale en rojo con lo que hay. Es una pantalla de consulta e impresión: no cambia nada.",
      acciones: [
        {
          boton: "Elige la ola",
          hace: "Si entras sin ola, eliges la fecha de entrega y la ola de la lista. También llegas desde «Lista consolidada» en el planificador.",
        },
        { boton: "Otra ola", hace: "Vuelve a la lista para elegir otra ola." },
        {
          boton: "Imprimir",
          hace: "Imprime la lista con ubicación, producto, cantidad, kg estimados, lote FEFO, vencimiento, pedidos y una columna para marcar con ✓.",
        },
      ],
      pasos: [
        "Elige la fecha de entrega y la ola.",
        "Revisa las cifras de arriba: productos, kg estimados y cuántos no tienen stock suficiente.",
        "Recorre la lista por ubicación y saca de cada producto el lote FEFO indicado.",
        "Si vas a trabajar con papel, pulsa «Imprimir» y marca cada fila al sacarla.",
      ],
      dudas: [
        {
          pregunta: "¿Qué es el «Lote FEFO»?",
          respuesta: "Es el lote liberado que vence primero. Se saca ese antes que los demás; si al armar escaneas otro lote que vence después, la lectura se bloquea.",
        },
      ],
      claves: ["picking", "lista de recojo", "qué sacar de cámara", "consolidado", "lote FEFO", "imprimir lista"],
    },

    "PRE-03": {
      queHaces:
        "Ves el ticket de preparación de un pedido: cliente, marca, fecha y franja, ola, ruta y parada, dirección, la nota del pedido, las bolsas sugeridas, quién arma y quién verificó, y el avance. Cada línea muestra cantidad, corte, si va con lote o se pesa, lo armado, el lote sugerido por FEFO y si tiene un faltante. Abajo está el historial de lecturas con su resultado. Si entras sin pedido, primero eliges uno de la fecha.",
      acciones: [
        {
          boton: "Pasos «Ticket», «Armar», «Bolsas» y «Verificar»",
          hace: "Saltan entre las pantallas del mismo pedido. Solo los ve quien arma o verifica.",
        },
        {
          boton: "Armar con escaneo",
          hace: "Abre el armado del pedido. Aparece si el pedido aún se está armando y tu rol puede armar.",
        },
        { boton: "Imprimir ticket", hace: "Imprime el ticket con las líneas, cortes, lote FEFO, bolsas sugeridas y espacios para firmar quién armó y quién verificó." },
        {
          boton: "Anular tarea",
          hace: "Solo para la supervisora y solo si el pedido se canceló. Lo armado vuelve al almacén y las bolsas quedan devueltas. Puedes dejar una nota.",
        },
        {
          boton: "Reintentar",
          hace: "Aparece cuando no se pudo descontar el stock al terminar el armado (por ejemplo, saldo insuficiente). Cuando el almacén lo resuelva, la supervisora lo vuelve a intentar desde aquí.",
        },
      ],
      pasos: [
        "Elige la fecha y busca el pedido por número, cliente o ruta.",
        "Lee la nota del pedido y los cortes de cada línea.",
        "Revisa las bolsas sugeridas y el lote FEFO de cada producto.",
        "Pulsa «Armar con escaneo» para empezar, o «Imprimir ticket» si lo necesitas en papel.",
      ],
      dudas: [
        {
          pregunta: "¿Qué hago si el pedido se canceló mientras lo armaba?",
          respuesta: "No sigas armando. La supervisora pulsa «Anular tarea» en este ticket y lo separado vuelve al almacén.",
        },
        {
          pregunta: "¿Por qué dice «No se pudo descontar el stock»?",
          respuesta: "El armado terminó, pero no había saldo para descontar algún producto o lote. El pedido sigue su camino; el almacén corrige el saldo y la supervisora pulsa «Reintentar».",
        },
      ],
      claves: ["ticket de preparación", "hoja del pedido", "detalle de preparación", "lecturas", "imprimir ticket"],
    },

    "PRE-04": {
      queHaces:
        "Armas el pedido desde el celular escaneando cada paquete. Si corresponde, ves un aviso verde y un pitido agudo; si no, un aviso rojo con pitido grave y el motivo: producto equivocado, pedido cruzado, lote no liberado, exceso, etiqueta repetida o código desconocido. Si tomaste un lote que vence después de otro disponible, el aviso sale en amarillo por FEFO. Cada línea muestra cuánto va armado y su barra de avance; al completar todas, el pedido queda armado y el stock se descuenta.",
      acciones: [
        {
          boton: "Código escaneado y «Leer»",
          hace: "Escanea con la pistola o escribe el código y pulsa «Leer». Sirve el código del lote, el SKU, el código de barras o la etiqueta de la balanza.",
        },
        { boton: "Usar cámara", hace: "El botón con la cámara lee el código con la cámara del celular (en los navegadores que lo permiten)." },
        {
          boton: "Lote en uso",
          hace: "Escribe el lote que estás sacando para los productos que se controlan por lote. Se mantiene entre lecturas. Solo se arma con lotes liberados.",
        },
        {
          boton: "Peso (kg) / «Cantidad»",
          hace: "«Peso» va si la etiqueta no trae el peso; un producto por peso no se acepta sin él y un paquete no pasa de 99,999 kg. «Cantidad» lee varias unidades iguales a la vez, sin pasar lo que falta.",
        },
        {
          boton: "Autorizar este lote",
          hace: "Aparece en un bloqueo por FEFO solo si tienes permiso para autorizar. Si no lo tienes, toma el lote sugerido o espera a que la supervisora lo autorice en Autorizaciones FEFO.",
        },
        {
          boton: "No alcanza: registrar faltante",
          hace: "Registra que una línea no se puede completar, con un motivo de al menos 5 caracteres. La supervisora lo aprueba en Faltantes y se avisa a la vendedora.",
        },
        { boton: "Pasar a bolsas y etiquetas", hace: "Aparece cuando el pedido ya está armado: te lleva a embolsarlo." },
      ],
      pasos: [
        "Elige el pedido por armar (o entra desde su ticket) y lee la nota del pedido.",
        "Si el producto va con lote, escribe el «Lote en uso».",
        "Escanea cada paquete. Si es por peso y la etiqueta no lo trae, escribe el peso antes de leer.",
        "Mira el aviso: en verde sigue; en rojo saca el paquete y corrige; en amarillo toma el lote FEFO o pide autorización.",
        "Si algo no alcanza, pulsa «No alcanza: registrar faltante» en esa línea.",
        "Cuando todas las líneas estén completas, pulsa «Pasar a bolsas y etiquetas».",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo se completa una línea por kg?",
          respuesta: "Cuando lo pesado llega a lo pedido menos una pequeña tolerancia que define la marca (por defecto 10 %). Si el peso final se aleja del estimado más de lo permitido, verás un aviso: hay que avisar al cliente antes de verificar.",
        },
        {
          pregunta: "¿Por qué dice «Etiqueta repetida»?",
          respuesta: "Cada paquete pesado tiene su propia etiqueta de balanza y solo se lee una vez. Si ya la escaneaste, ese paquete ya cuenta.",
        },
        {
          pregunta: "¿Puedo armar un pedido que no está en una ola liberada?",
          respuesta: "No. El pedido tiene que estar en una ola liberada y seguir activo; si se canceló, el armado se bloquea.",
        },
      ],
      claves: ["escanear", "armar pedido", "código de barras", "pistola", "lote", "FEFO", "faltante", "picking"],
    },

    "PRE-05": {
      queHaces:
        "Ves los pedidos con productos por peso de una fecha o de una ola. Por cada línea ves los paquetes, el peso real, el estimado, la tolerancia y la diferencia en %; en rojo si la pasa y «(en curso)» si aún no termina. Arriba están las cifras «Pedidos con peso» (con cuántas líneas ya se pesaron) y «Aviso de peso requerido». El peso se registra en el armado al escanear la etiqueta de balanza o escribir el peso; esta pantalla no cambia pesos.",
      acciones: [
        { boton: "Fecha de entrega y «Ola»", hace: "Eligen qué pedidos ver: todos los de la fecha o los de una ola." },
        { boton: "Pesar en el armado", hace: "Aparece si el pedido aún se arma: te lleva al armado para leer los paquetes con su peso." },
        {
          boton: "Avisar al cliente",
          hace: "Aparece cuando la diferencia pasa la tolerancia. Abre Diferencia de peso en Pedidos para avisar al cliente. El pedido no se verifica hasta ese aviso.",
        },
        { boton: "Clic en el pedido", hace: "Abre su ticket de preparación." },
      ],
      pasos: [
        "Elige la fecha de entrega y, si quieres, la ola.",
        "Revisa la cifra «Aviso de peso requerido».",
        "En cada pedido, compara el peso real con el estimado y la tolerancia.",
        "Si sale «Supera la tolerancia», pulsa «Avisar al cliente».",
        "Si faltan paquetes por pesar, pulsa «Pesar en el armado».",
      ],
      dudas: [
        {
          pregunta: "¿Qué quiere decir «precio fijo» en una línea?",
          respuesta: "Ese producto se pesa para control, pero no se cobra por kg: su precio no cambia con el peso real.",
        },
      ],
      claves: ["peso real", "balanza", "tolerancia", "diferencia de peso", "pesaje", "kilos"],
    },

    "PRE-06": {
      queHaces:
        "Defines cuántas bolsas o cajas lleva el pedido armado y generas sus etiquetas. Cada etiqueta muestra el pedido, el cliente, «n / N», el tipo, la ruta y parada, la marca y zona, y un código de barras único que se escanea al cargar. El sistema sugiere la cantidad según los kg y unidades, y caja térmica si hay congelados o es envío a provincia. Si entras sin pedido, eliges uno de los armados por embolsar.",
      acciones: [
        { boton: "Cantidad (− / +)", hace: "Ajusta el número de bolsas, de 1 a 20." },
        { boton: "Tipo", hace: "Elige «Bolsa», «Caja térmica», «Caja» o «Cooler»." },
        {
          boton: "Generar etiquetas / «Rehacer etiquetas»",
          hace: "Crea las etiquetas numeradas y deja el pedido embolsado. Rehacer reemplaza las anteriores: vuelve a imprimirlas. Ya verificado, las etiquetas no cambian.",
        },
        { boton: "Imprimir", hace: "Imprime todas las etiquetas del pedido, una por bolsa." },
        { boton: "Verificar", hace: "Aparece cuando el pedido está embolsado y tu rol puede verificar: abre la verificación." },
        { boton: "Ir al armado", hace: "Aparece si el pedido aún no está armado: termina de escanear antes de embolsar." },
      ],
      pasos: [
        "Elige el pedido armado (o llega desde el armado).",
        "Revisa la cantidad y el tipo sugeridos y ajústalos a lo que de verdad usas.",
        "Pulsa «Generar etiquetas».",
        "Pulsa «Imprimir» y pega cada etiqueta en su bolsa.",
        "Pasa a «Verificar» o deja el pedido para que lo verifique otra persona.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo embolsar con una línea incompleta?",
          respuesta: "No. Todas las líneas deben estar completas o con su faltante aprobado.",
        },
        {
          pregunta: "Me equivoqué en el número de bolsas, ¿qué hago?",
          respuesta: "Mientras no esté verificado, cambia la cantidad, pulsa «Rehacer etiquetas» y vuelve a imprimirlas. Bota las etiquetas anteriores.",
        },
      ],
      claves: ["bolsas", "etiquetas", "caja térmica", "embolsar", "imprimir etiquetas", "rotular"],
    },

    "PRE-07": {
      queHaces:
        "Una persona distinta de quien armó revisa el pedido antes de despacharlo, en tres pasos: marca cada línea contra el pedido, cuenta las bolsas que tiene delante y toma una foto con todas las bolsas y etiquetas a la vista. Al verificar, el pedido queda listo para cargar. Si entras sin pedido, eliges uno de los embolsados por verificar.",
      acciones: [
        { boton: "1. Revisa cada línea contra el pedido", hace: "Marca cada línea después de comparar lo pedido, lo armado, el peso y el corte." },
        {
          boton: "2. Cuenta las bolsas",
          hace: "Escribe cuántas bolsas tienes delante. Debe coincidir con las etiquetas impresas; si no, no se verifica.",
        },
        { boton: "3. Foto del pedido armado / «Tomar foto»", hace: "Abre la cámara del celular. La foto es obligatoria; toca la foto para cambiarla." },
        {
          boton: "Verificar pedido",
          hace: "Se activa con todas las líneas marcadas, las bolsas contadas y la foto. Se bloquea si tú armaste el pedido (cuando la marca exige que verifique otra persona), si falta avisar la diferencia de peso o si faltan las bolsas.",
        },
        {
          boton: "Registrar un error",
          hace: "Abre Errores de armado con el pedido y la etapa «Verificación» ya puestos, para dejar constancia de lo que encontraste.",
        },
        { boton: "Ver foto / «Siguiente pedido»", hace: "En un pedido ya verificado, abre la foto guardada o pasa al siguiente por verificar." },
      ],
      pasos: [
        "Elige el pedido por verificar.",
        "Compara cada línea con lo que hay en las bolsas y márcala.",
        "Cuenta las bolsas y escribe el número.",
        "Pulsa «Tomar foto» con todas las bolsas y etiquetas a la vista.",
        "Pulsa «Verificar pedido». Si algo estaba mal, pulsa «Registrar un error».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo verificar un pedido que armé yo?",
          respuesta: "Para que la revisión sirva, la hace otra persona. Pide a una compañera que lo verifique.",
        },
        {
          pregunta: "¿Por qué dice «Falta avisar la diferencia de peso»?",
          respuesta: "El peso real se aleja del estimado más de la tolerancia. Pulsa «Avisar al cliente» y, cuando esté avisado, vuelve a verificar.",
        },
      ],
      claves: ["verificar", "revisión", "control de calidad", "foto", "contar bolsas", "doble chequeo"],
    },

    "PRE-08": {
      queHaces:
        "Cargas el vehículo escaneando cada bolsa al subirla. Primero ves las rutas de la fecha con sus pedidos, bolsas y avance. Al elegir una, ves cuántas bolsas van cargadas, cuál sigue y el orden de carga de la última parada a la primera, para que la primera quede a la mano. Se bloquea la bolsa de otra ruta, la ya cargada, la de un pedido sin verificar o cancelado y, según la configuración, la que se adelanta al orden.",
      acciones: [
        { boton: "Fecha de entrega", hace: "Muestra las rutas de ese día." },
        { boton: "Clic en una ruta", hace: "Abre su carga. La ruta dice «Cargada» cuando todas sus bolsas están en el vehículo." },
        {
          boton: "Código escaneado y «Leer»",
          hace: "Escanea el código de barras de la etiqueta de la bolsa. Verde y pitido agudo si va; rojo con el motivo si no. Si tu rol solo mira, no ves el lector.",
        },
        { boton: "Sigue / «Espera»", hace: "Te dice qué bolsa toca cargar ahora, o qué pedido de una parada posterior aún no tiene bolsas y va antes." },
        { boton: "Pedidos de la ruta sin bolsas todavía", hace: "Lista los pedidos que aún no se embolsan; al pulsar uno se abre su ticket." },
        { boton: "Otra ruta", hace: "Vuelve a la lista de rutas." },
      ],
      pasos: [
        "Elige la fecha y la ruta del vehículo.",
        "Mira el aviso «Sigue»: indica la bolsa que va ahora.",
        "Escanea cada bolsa al subirla, empezando por la última parada.",
        "Si sale rojo, no subas esa bolsa y lee el motivo.",
        "Termina cuando veas «Ruta cargada».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja cargar una bolsa?",
          respuesta: "Puede ser de otra ruta, ya estar cargada, su pedido no estar verificado o haberse cancelado, o faltar bolsas de una parada posterior que deben ir al fondo.",
        },
      ],
      claves: ["cargar vehículo", "carga", "ruta", "orden de paradas", "escanear bolsas", "despacho"],
    },

    "PRE-09": {
      queHaces:
        "Revisas las líneas que no se pudieron completar al armar. Cada tarjeta muestra el pedido, cliente, ola, vendedora, producto, lo armado frente a lo pedido y el motivo con quién lo registró. Al aprobar, el pedido sale con lo armado y se avisa a la vendedora para que hable con el cliente.",
      acciones: [
        {
          boton: "Pestañas «Por aprobar», «Líneas incompletas» y «Aprobados»",
          hace: "«Por aprobar» son los faltantes registrados; «Líneas incompletas», las que siguen en armado sin faltante; «Aprobados», los ya resueltos con quién aprobó y cuánto sale.",
        },
        {
          boton: "Aprobar",
          hace: "Solo para quien aprueba faltantes. La línea queda con «Faltante aprobado» y se avisa a la vendedora. No lo aprueba quien lo pidió ni quien armó el pedido.",
        },
        { boton: "Rechazar", hace: "La línea vuelve al armado y hay que completarla. Puedes escribir un motivo." },
        { boton: "Completar o registrar faltante", hace: "En «Líneas incompletas», abre el armado del pedido." },
        { boton: "Clic en el pedido", hace: "Abre su ticket de preparación." },
      ],
      pasos: [
        "Abre la pestaña «Por aprobar».",
        "Lee el producto, lo armado frente a lo pedido y el motivo.",
        "Pulsa «Aprobar» si de verdad no hay cómo completarlo, o «Rechazar» para que se complete.",
        "Revisa «Líneas incompletas» para ver qué sigue pendiente en el armado.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparecen los botones para aprobar?",
          respuesta: "Si dice «Lo pediste o armaste tú», debe aprobarlo otra supervisora. Si no ves nada, tu rol no aprueba faltantes.",
        },
      ],
      claves: ["faltante", "no hay stock", "incompleto", "aprobar faltante", "falta producto"],
    },

    "PRE-10": {
      queHaces:
        "Registras y sigues los errores de armado del mes: tipo, etapa en que se detectó, responsable, costo y acción correctiva. Arriba ves «Pedidos con error» (en % de los entregados), «Errores del mes», «Llegaron al cliente» y «Costo» con el tipo más frecuente. Un error se cierra con su acción correctiva; si llegó al cliente, también con su responsable.",
      acciones: [
        {
          boton: "Registrar error",
          hace: "Pide el pedido (búscalo por su número), el tipo, la etapa, qué pasó y, de forma opcional, responsable, costo y acción correctiva. Si se detectó en la entrega o por reclamo del cliente, el responsable es obligatorio.",
        },
        {
          boton: "Clic en un error abierto",
          hace: "Solo para quien gestiona los errores: abre «Cerrar error», donde escribes la acción correctiva y el responsable si llegó al cliente.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Mes», «Estado», «Etapa» y «Tipo». El buscador encuentra por pedido, descripción o responsable.",
        },
      ],
      pasos: [
        "Pulsa «Registrar error».",
        "Busca el pedido por su número y elígelo.",
        "Elige el tipo y la etapa en que se detectó, y describe qué pasó.",
        "Indica el responsable, el costo y la acción correctiva si ya los sabes, y pulsa «Registrar».",
        "Cuando se corrija, abre el error y pulsa «Cerrar error» con la acción correctiva.",
      ],
      dudas: [
        {
          pregunta: "¿Quién puede registrar un error?",
          respuesta: "Quien gestiona los errores y quien verifica pedidos. Cerrarlos es solo para quien gestiona los errores.",
        },
      ],
      claves: ["error de armado", "pedido cruzado", "reclamo", "acción correctiva", "costo del error", "incidencias"],
    },

    "PRE-11": {
      queHaces:
        "Sigues cómo va la preparación. En «Día» ves pedidos en olas, verificados, atrasados y lecturas bloqueadas; el avance de cada ola; lo que lleva cada preparador; y la lista «Atrasados y con problemas», con los pedidos que no estarán listos a tiempo para su franja o que tienen un problema de stock. En «Indicadores del mes» ves pedidos por hora, tiempo de armado a verificado, pedidos con error, líneas escaneadas, lecturas bloqueadas, desvío de peso y listos a tiempo. Es una pantalla de consulta.",
      acciones: [
        { boton: "Pestañas «Día» e «Indicadores del mes»", hace: "Cambian entre el avance del día y las cifras del mes." },
        { boton: "Fecha de entrega", hace: "Muestra el tablero de otro día." },
        { boton: "Mes", hace: "En «Indicadores del mes», elige el mes. Abajo ves barras por preparador y bloqueos por motivo y por preparador." },
        { boton: "Clic en un pedido atrasado", hace: "Abre su ticket de preparación." },
      ],
      pasos: [
        "Abre la pestaña «Día».",
        "Mira la cifra «Atrasados»: si no está en cero, revisa la lista «Atrasados y con problemas».",
        "Revisa el avance de cada ola y lo que lleva cada preparador.",
        "Para ver cómo va el mes, abre «Indicadores del mes» y elige el mes.",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo se considera atrasado un pedido?",
          respuesta: "Cuando no está verificado a la hora en que debe estar listo: un rato antes del inicio de su franja (por defecto una hora), según la marca.",
        },
      ],
      claves: ["tablero", "avance", "atrasados", "indicadores", "productividad", "preparadores"],
    },

    "PRE-12": {
      queHaces:
        "Atiendes las lecturas bloqueadas por FEFO: alguien escaneó un lote cuando hay otro lote liberado del mismo producto que vence antes. Cada tarjeta muestra el pedido, el producto, la ola, quién armaba, la hora, el lote leído con su vencimiento y el lote que toca. Solo la supervisora autoriza tomar el que vence después.",
      acciones: [
        { boton: "Pestañas «Por resolver» y «Resueltas»", hace: "Separan las lecturas pendientes de las ya decididas, con quién decidió, cuándo y su motivo." },
        {
          boton: "Autorizar",
          hace: "Acepta el lote leído y el paquete queda armado. Puedes escribir un motivo; queda registrado quién autorizó. Si la lectura ya no es válida por otra razón, verás el aviso.",
        },
        {
          boton: "Pedir el lote correcto",
          hace: "Niega la lectura y se avisa que tome el lote que vence antes. Puedes dejar una indicación.",
        },
        { boton: "Clic en el pedido", hace: "Abre su ticket de preparación." },
      ],
      pasos: [
        "Abre «Por resolver».",
        "Compara el lote leído con el lote que toca y sus vencimientos.",
        "Pulsa «Autorizar» si hay un motivo para usar el que vence después, o «Pedir el lote correcto».",
        "Escribe el motivo o la indicación y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué solo veo las tarjetas y no los botones?",
          respuesta: "Autorizar lotes fuera de FEFO es solo para la supervisora. Quien arma debe tomar el lote sugerido o esperar su decisión.",
        },
      ],
      claves: ["FEFO", "lote", "vencimiento", "autorizar lote", "bloqueo", "supervisora"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cuál es el camino de un pedido en preparación?",
      respuesta:
        "Se pone en una ola y se libera; se arma escaneando cada paquete (y pesando lo que va por kg); se embolsa con etiquetas numeradas; otra persona lo verifica con foto y el pedido queda listo; y al final se carga al vehículo escaneando cada bolsa.",
    },
    {
      pregunta: "¿Qué bloquea una lectura al armar?",
      respuesta:
        "Un producto que no está en el pedido, un producto de otro pedido de la misma ola, un lote no liberado, un lote que no respeta FEFO, una línea ya completa, una etiqueta de balanza ya leída o un código que no existe. El aviso rojo dice el motivo.",
    },
    {
      pregunta: "¿Qué pasa si no hay suficiente producto para un pedido?",
      respuesta:
        "Quien arma registra el faltante con su motivo. Otra supervisora lo aprueba en Faltantes y se avisa a la vendedora para que hable con el cliente. Sin faltante aprobado, el pedido no se embolsa.",
    },
    {
      pregunta: "¿Cuándo se descuenta el stock?",
      respuesta:
        "Al terminar el armado, lote por lote según lo escaneado. Si no se puede descontar, el pedido sigue y el ticket muestra el motivo para que se corrija.",
    },
  ],
};
