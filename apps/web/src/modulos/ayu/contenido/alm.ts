// Ayuda del módulo Almacenes y lotes. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaAlm: AyudaModulo = {
  modulo: "ALM",
  resumen:
    "Aquí se controla la mercadería de cada local: almacenes y cámaras, stock por producto y lote, recepciones con control de calidad, lotes y su vencimiento, transferencias, conteos, mermas y reservas de pedidos. Todo movimiento queda en el kardex y nadie escribe el saldo a mano.",
  pantallas: {
    "ALM-01": {
      queHaces:
        "Ves cada local con sus almacenes, cámaras de frío, congeladoras, mostrador, cuarentena y vehículos, agrupados en tarjetas. Cada ubicación muestra su tipo, el rango de temperatura, si vende o no, la última temperatura leída, cuántos lotes y saldos tiene y su prioridad de salida. Arriba tienes las cifras de ubicaciones activas, cámaras y congeladoras, las que están fuera de rango y, si tu rol ve costos, el valor del stock.",
      acciones: [
        {
          boton: "Nuevo almacén",
          hace: "Abre el formulario para crear una ubicación: código, nombre, tipo, local, temperatura mínima y máxima, prioridad de salida, «Dentro de» (para una cámara dentro de un almacén), vehículo (si es tipo vehículo), estado y «Vende». Solo aparece si tu rol puede administrar almacenes.",
        },
        { boton: "Filtro «Estado»", hace: "Muestra las ubicaciones «Activos» o «Inactivos»." },
        {
          boton: "Clic en una ubicación",
          hace: "Abre su ficha con todos sus datos y la tabla «Lecturas de temperatura». Las lecturas las registra Calidad en sus puntos de control; aquí solo se consultan.",
        },
        { boton: "Ver stock", hace: "Desde la ficha, abre la pantalla Stock filtrada por esa ubicación." },
        { boton: "Contar", hace: "Desde la ficha, abre la pantalla Conteos con un conteo nuevo para esa ubicación." },
        { boton: "Editar", hace: "Desde la ficha, abre el mismo formulario para cambiar sus datos o desactivarla." },
        {
          boton: "Tarjeta «Fuera de rango»",
          hace: "Abre Alertas de vencimiento en la pestaña «Temperatura de cámaras», con las lecturas fuera de rango.",
        },
      ],
      pasos: [
        "Pulsa «Nuevo almacén».",
        "Escribe el código y el nombre, y elige el tipo (por ejemplo «Cámara de frío» o «Mostrador»).",
        "Elige el local. Solo el almacén de tránsito va sin local.",
        "Para cámaras y congeladoras, escribe la temperatura mínima y máxima.",
        "Pon la prioridad de salida: el número menor sale primero al despachar.",
        "Marca «Vende» si desde aquí se reserva y despacha a los clientes, y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo marcar «Vende»?",
          respuesta:
            "Un almacén de cuarentena, tránsito, vehículo, devoluciones o producción no vende. La casilla se desactiva para esos tipos.",
        },
        {
          pregunta: "¿Por qué no puedo desactivar un almacén?",
          respuesta: "Todavía tiene stock. Trasládalo a otra ubicación con una transferencia y luego desactívalo.",
        },
      ],
      claves: ["cámaras", "congeladoras", "ubicaciones", "crear almacén", "prioridad de salida", "temperatura"],
    },

    "ALM-02": {
      queHaces:
        "Ves lo que hay en cada almacén, por producto y lote: saldo, reservado, disponible, peso, vencimiento y, si tu rol ve costos, el costo promedio y el valor. Disponible es el saldo menos lo reservado para pedidos confirmados. Arriba están las cifras del stock, lo reservado, lo que vence en 7 días y lo que está en cuarentena o bloqueado (eso no se vende). Debajo de la tabla ves el total con los filtros puestos.",
      acciones: [
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Almacén», «Marca», «Línea» y estado del «Lote» (incluye «Cuarentena o bloqueado» y «Sin lote»). «Con saldo cero» muestra también los saldos en cero. El buscador encuentra por SKU, producto, lote o almacén.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Reservado» abre Reservas, «Vence en 7 días» abre Alertas de vencimiento y «Cuarentena o bloqueado» abre Liberar o bloquear lote.",
        },
        {
          boton: "Clic en un saldo",
          hace: "Abre su ficha con los datos del producto, almacén, lote y proveedor, la tabla «Reservado para» con los pedidos que lo apartaron y el «Kardex de este saldo».",
        },
        { boton: "Ficha del lote", hace: "Abre el lote en Liberar o bloquear lote." },
        {
          boton: "Transferir",
          hace: "Abre una transferencia nueva con este almacén, producto y lote ya elegidos. Aparece solo si hay disponible y tu rol puede crear transferencias.",
        },
        { boton: "Registrar merma", hace: "Abre el registro de merma con el almacén, producto y lote ya elegidos." },
        {
          boton: "Bloquear lote",
          hace: "Aparece en lotes liberados si tu rol puede bloquear. Te lleva a Liberar o bloquear lote para hacerlo con motivo.",
        },
      ],
      pasos: [
        "Usa el buscador o los filtros para encontrar el producto o el almacén.",
        "Mira la columna «Disponible»: es lo que se puede vender o mover.",
        "Revisa «Vence» y el estado del lote para saber qué sale primero y qué no se vende.",
        "Haz clic en la fila para ver a qué pedidos está reservado y sus últimos movimientos.",
        "Desde la ficha, transfiere, registra una merma o bloquea el lote si hace falta.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el disponible es menor que el saldo?",
          respuesta:
            "Parte del saldo está reservada para pedidos confirmados. En la ficha del saldo, la tabla «Reservado para» te dice qué pedidos son.",
        },
        {
          pregunta: "¿Por qué no veo costos ni valores?",
          respuesta: "Tu rol no tiene permiso para ver costos. Ves cantidades en su lugar.",
        },
      ],
      claves: ["inventario", "existencias", "saldo", "disponible", "cuánto hay", "stock por lote"],
    },

    "ALM-03": {
      queHaces:
        "Ves todo lo que entró y salió de los almacenes, con el saldo que quedó después de cada movimiento: fecha, tipo, producto, almacén, lote, origen (pedido, recepción, transferencia, conteo, merma…), cantidad, peso, costo y usuario. Un movimiento no se edita ni se borra: se corrige con un reverso. Arriba están los movimientos totales, los ingresos y salidas de hoy, y las mermas y ajustes del mes.",
      acciones: [
        {
          boton: "Buscar producto",
          hace: "Elige un producto arriba de la tabla para ver solo sus movimientos.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Almacén», «Marca», «Tipo» de movimiento, «Origen» y rango de fechas «Desde» y «Hasta». El buscador encuentra por SKU, lote, motivo o usuario.",
        },
        {
          boton: "Clic en un movimiento",
          hace: "Abre su detalle con el documento de origen, el saldo después y el motivo. Si es un reverso, dice de qué movimiento; si fue reversado, dice cuándo y quién lo hizo.",
        },
        {
          boton: "Reversar",
          hace: "Registra un movimiento contrario que apunta al original; el original no se borra. Pide un motivo de al menos 10 caracteres. Solo se reversan recepciones, ajustes y mermas que no tengan ya un reverso, y solo lo hace quien puede aprobar conteos.",
        },
        {
          boton: "Tarjetas «Mermas del mes» y «Ajustes del mes»",
          hace: "Abren la pantalla Mermas y la pantalla Conteos.",
        },
      ],
      pasos: [
        "Elige el producto con el buscador o filtra por almacén.",
        "Pon el rango de fechas que te interesa.",
        "Revisa en «Saldo» cuánto quedó después de cada movimiento.",
        "Haz clic en un movimiento para ver su documento y motivo.",
        "Si una recepción, un ajuste o una merma se registró mal, pulsa «Reversar» y escribe el motivo.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo corrijo una venta o una transferencia mal hecha?",
          respuesta:
            "Esas no se reversan desde aquí: se corrigen desde su propio documento (el pedido, la venta o la transferencia). Solo recepciones, ajustes y mermas se reversan en el kardex.",
        },
        {
          pregunta: "¿Puedo reversar un reverso?",
          respuesta: "No. Si hace falta, registra un movimiento nuevo con el documento que corresponda.",
        },
      ],
      claves: ["movimientos", "historial de stock", "entradas y salidas", "reverso", "trazabilidad", "kardex"],
    },

    "ALM-04": {
      queHaces:
        "Registras lo que llega de proveedores, granjas, producción o devoluciones de clientes. Cada recepción tiene almacén, origen, proveedor o granja, comprobante del proveedor y temperatura del vehículo, y cada línea pasa un control mínimo: cantidad, peso, vencimiento, temperatura del producto, aspecto y resultado. Al confirmar, cada línea aprobada crea su lote en cuarentena y entra al stock; la rechazada no entra. Arriba ves las recepciones del mes, las que faltan confirmar, el porcentaje de líneas observadas o rechazadas y los límites de temperatura.",
      acciones: [
        {
          boton: "Nueva recepción",
          hace: "Abre el formulario de recepción. Solo aparece si tu rol puede registrar recepciones.",
        },
        {
          boton: "Agregar línea",
          hace: "Suma un producto a la recepción. Cada línea muestra «OK» o lo que le falta para pasar el control.",
        },
        {
          boton: "Guardar borrador",
          hace: "Guarda la recepción aunque le falten datos. Queda «Borrador» y puedes volver a ella.",
        },
        {
          boton: "Guardar y confirmar",
          hace: "Guarda y confirma en un paso. Solo se activa cuando todas las líneas pasan el control. Si la confirmación falla, la recepción queda como borrador y te dice por qué.",
        },
        {
          boton: "Confirmar / «Editar» / «Anular»",
          hace: "En la ficha de un borrador: «Confirmar» hace entrar el stock y crea los lotes (ya no se edita); «Editar» vuelve al formulario; «Anular» pide un motivo. Una recepción confirmada no se anula: se corrige con merma o reverso.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado» y «Origen». El buscador encuentra por número, proveedor o comprobante. La tarjeta «Por confirmar» muestra los borradores.",
        },
      ],
      pasos: [
        "Pulsa «Nueva recepción» y elige el almacén que recibe y el origen. En compra o granja, elige el proveedor o la granja.",
        "Escribe el comprobante del proveedor y la temperatura del vehículo.",
        "En cada línea elige el producto y escribe la cantidad y el peso recibido (obligatorio si se vende por kg).",
        "Escribe el vencimiento si el producto se controla por lote, y la temperatura del producto si es refrigerado o congelado.",
        "Marca el aspecto y el resultado del control. Si rechazas la línea, escribe en «Observación» por qué.",
        "Cuando todas las líneas digan «OK», pulsa «Guardar y confirmar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se activa «Guardar y confirmar»?",
          respuesta:
            "Alguna línea no pasa el control. Revisa el aviso «Antes de confirmar»: puede faltar la cantidad, el peso, el vencimiento o la temperatura, o la temperatura pasa el máximo (refrigerado o congelado) y la línea debe rechazarse con nota. Una línea con aspecto «Rechazado» no se puede aprobar.",
        },
        {
          pregunta: "¿Se puede vender lo que acabo de recibir?",
          respuesta:
            "Todavía no. El lote nace en cuarentena y se vende cuando alguien lo libera en Liberar o bloquear lote.",
        },
      ],
      claves: ["ingreso de mercadería", "compra", "recepción de granja", "control de calidad", "entrada de stock", "proveedor"],
    },

    "ALM-05": {
      queHaces:
        "Ves cada lote con su producto, marca, origen y proveedor, su estado de calidad (cuarentena, liberado, bloqueado, rechazado o retirado), la fecha de producción, el vencimiento con los días que le quedan, el stock total, lo reservado y el stock por almacén. Solo un lote liberado y vigente se vende o se reserva. Esta pantalla es de consulta: el cambio de estado se hace en Liberar o bloquear lote.",
      acciones: [
        {
          boton: "Tarjetas de cifras",
          hace: "«Lotes con stock», «En cuarentena», «Bloqueados» y «Vencen en 7 días» filtran la lista con un clic.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado», «Marca», «Línea» y «Stock» («Con stock» o «Sin stock»). El buscador encuentra por lote, SKU, producto o proveedor.",
        },
        {
          boton: "Clic en un lote",
          hace: "Abre la ficha del lote con sus datos, el stock por almacén, los pedidos que lo usaron, el kardex del lote y el historial de estados.",
        },
        {
          boton: "Liberar o bloquear",
          hace: "Desde la ficha, te lleva a la pantalla Liberar o bloquear lote con ese lote elegido. Aparece si tu rol puede editar en el módulo.",
        },
      ],
      pasos: [
        "Pulsa una tarjeta (por ejemplo «En cuarentena») o usa los filtros.",
        "Revisa la columna «Vence» para ver qué lotes están por vencer.",
        "Haz clic en un lote para ver dónde está y qué pedidos lo usaron.",
        "Si hay que cambiar su estado, pulsa «Liberar o bloquear».",
      ],
      dudas: [
        {
          pregunta: "¿Cómo sé a qué clientes se fue un lote?",
          respuesta:
            "Abre la ficha del lote: la tabla «Pedidos que lo usaron» muestra cada pedido que lo reservó o despachó, con su cantidad.",
        },
      ],
      claves: ["lotes", "trazabilidad", "vencimiento", "cuarentena", "lote bloqueado", "producción"],
    },

    "ALM-06": {
      queHaces:
        "Cambias el estado de calidad de un lote. A la izquierda tienes la lista de lotes con stock por estado (empieza en «Pendientes de liberar»); al elegir uno, a la derecha ves su ficha con los botones de cambio. Liberar un lote lo deja vender; bloquearlo, rechazarlo o retirarlo lo saca de la venta y exige motivo. Abajo está el «Historial de cambios de estado» de todos los lotes.",
      acciones: [
        {
          boton: "Liberar",
          hace: "Deja el lote listo para vender. No pide motivo. Si el lote está en cuarentena, puedes elegir en «Pasar el saldo de cuarentena a» el almacén de venta al que se mueve; si no eliges, queda en cuarentena ya liberado. Un lote vencido no se libera: va a merma.",
        },
        {
          boton: "Bloquear / «Rechazar» / «Retirar del mercado»",
          hace: "Saca el lote de la venta. Pide un motivo de al menos 5 caracteres. Los pedidos que tenían reservado ese lote se vuelven a reservar con otro lote, si hay.",
        },
        {
          boton: "Filtro «Estado»",
          hace: "Cambia la lista de lotes: pendientes de liberar, liberados, bloqueados, rechazados o retirados. El buscador encuentra por lote o producto.",
        },
        {
          boton: "Historial de cambios de estado",
          hace: "Lista cada cambio con fecha, lote, producto, de qué estado a cuál, motivo y quién. Se filtra con «A estado» y, al hacer clic, abre ese lote en la ficha.",
        },
      ],
      pasos: [
        "Elige el estado en el filtro de la lista, por ejemplo «Pendientes de liberar».",
        "Haz clic en el lote para ver su ficha a la derecha.",
        "Revisa su vencimiento, el stock por almacén y su historial.",
        "Pulsa el botón del cambio que corresponde: «Liberar», «Bloquear», «Rechazar» o «Retirar del mercado».",
        "Escribe el motivo (obligatorio salvo al liberar) y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo los botones de cambio?",
          respuesta:
            "Puede que tu rol no tenga permiso para liberar o bloquear lotes, o que el lote esté rechazado o retirado: esos ya no cambian de estado. Un lote de producción o despiece, si tu empresa usa el módulo de Calidad, solo cambia con una decisión de calidad.",
        },
        {
          pregunta: "¿Qué estados puede tomar un lote?",
          respuesta:
            "Desde cuarentena pasa a liberado, bloqueado o rechazado. Un liberado puede bloquearse o retirarse. Un bloqueado puede liberarse, rechazarse o retirarse. Rechazado y retirado son finales.",
        },
      ],
      claves: ["liberar lote", "bloquear lote", "cuarentena", "rechazar lote", "retiro del mercado", "estado del lote"],
    },

    "ALM-07": {
      queHaces:
        "Mueves mercadería de un almacén a otro. Dentro del mismo local el paso es inmediato al despachar; hacia otro local viaja con guía de remisión, pasa por tránsito y el destino la recibe registrando lo que llegó. La lista muestra cada transferencia con su origen y destino, contenido, guía, diferencia y estado. Arriba ves las que faltan despachar, las que están en tránsito, las recibidas con diferencia y las guías del mes.",
      acciones: [
        {
          boton: "Nueva transferencia",
          hace: "Abre la solicitud: origen, destino, productos con su lote y cantidad, y notas. Si dejas el lote vacío, el sistema usa FEFO (sale primero lo que vence antes). Debajo de cada cantidad ves lo disponible en el origen. Solo aparece si tu rol puede crear transferencias.",
        },
        {
          boton: "Registrar guía",
          hace: "En una transferencia a otro local, pide el número de la guía de remisión que emitiste (serie de 4 caracteres y número, por ejemplo T001-123). Sin guía no se despacha.",
        },
        {
          boton: "Despachar",
          hace: "Saca la mercadería del origen. En el mismo local entra al destino en ese momento y queda «Recibida»; a otro local queda «En tránsito». No sale un lote vencido, uno sin liberar ni lo que está reservado para pedidos.",
        },
        {
          boton: "Recibir",
          hace: "En una transferencia en tránsito, registra lo recibido y el peso por línea. No se recibe más de lo enviado; si llega menos, escribe el motivo de la diferencia y el faltante queda como merma de la transferencia.",
        },
        { boton: "Cancelar", hace: "Cancela una transferencia que aún no se despacha. Pide motivo." },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado» y «Tipo» («Entre locales» o «Mismo local»). El buscador encuentra por número, guía o almacén. La tarjeta «En tránsito» abre Stock en tránsito.",
        },
      ],
      pasos: [
        "Pulsa «Nueva transferencia» y elige el origen y el destino.",
        "Agrega cada producto, deja el lote vacío para FEFO o elige uno, y escribe la cantidad. Pulsa «Solicitar».",
        "Si el destino es de otro local, abre la transferencia y pulsa «Registrar guía».",
        "Pulsa «Despachar».",
        "En el local de destino, abre la transferencia en tránsito, pulsa «Recibir», revisa lo que llegó y pulsa «Confirmar recepción».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo despachar?",
          respuesta:
            "Si va a otro local, falta registrar la guía de remisión. También se frena si no hay stock disponible suficiente en el origen, si el lote elegido no está liberado o si ya venció.",
        },
        {
          pregunta: "¿Qué pasa si llega menos de lo enviado?",
          respuesta:
            "Al recibir escribes lo que llegó y el motivo de la diferencia. Lo que falta se registra solo como merma de la transferencia y la transferencia queda «Recibida con diferencia».",
        },
      ],
      claves: ["traslado", "mover stock", "guía de remisión", "entre locales", "despachar", "recibir transferencia"],
    },

    "ALM-08": {
      queHaces:
        "Cuentas físicamente lo que hay en un almacén y lo comparas con el sistema. En un conteo ciego, quien cuenta no ve lo que dice el sistema. Al cerrar el conteo se compara, y una persona distinta de quien contó lo aprueba: en ese momento se registran los ajustes de las diferencias. Arriba ves los conteos abiertos, los que esperan aprobación, la exactitud del conteo y los ajustes del mes.",
      acciones: [
        {
          boton: "Nuevo conteo",
          hace: "Crea un conteo para un almacén con su tipo («Cíclico», «Puntual» o «General»), la casilla «Conteo ciego» y notas. Se cuentan todos los saldos del almacén al momento de crearlo.",
        },
        {
          boton: "Código de barras, lote o SKU / «Buscar»",
          hace: "En un conteo abierto, escanea o escribe el código y el cursor salta a la línea de ese producto para que escribas lo contado. Funciona con el lector del celular.",
        },
        {
          boton: "Columna «Contado»",
          hace: "Escribe la cantidad contada de cada línea; se guarda al salir del campo o al pulsar Enter. Si no hay producto, escribe 0.",
        },
        {
          boton: "Cerrar conteo",
          hace: "Termina el conteo: ya no se cambia lo contado. Solo se cierra si todas las líneas tienen su cantidad.",
        },
        {
          boton: "Aprobar",
          hace: "Registra los ajustes de las líneas con diferencia. Lo hace una persona con permiso de aprobar conteos que no haya contado.",
        },
        { boton: "Cancelar", hace: "Cancela un conteo abierto o contado que aún no se aprueba. Pide motivo." },
        {
          boton: "Filtro «Estado» y tarjetas",
          hace: "Filtra por «Abierto», «Contado», «Aprobado» o «Cancelado». Las tarjetas «Abiertos» y «Por aprobar» filtran con un clic; el buscador encuentra por número o almacén.",
        },
      ],
      pasos: [
        "Pulsa «Nuevo conteo», elige el almacén y el tipo, deja marcado «Conteo ciego» y pulsa «Crear».",
        "En la ficha del conteo, escanea cada producto o búscalo por código, lote o SKU.",
        "Escribe la cantidad contada en cada línea; si no hay nada, escribe 0.",
        "Cuando todas las líneas tengan cantidad, pulsa «Cerrar conteo».",
        "Otra persona con permiso revisa las diferencias y pulsa «Aprobar» para ajustar el stock.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo la cantidad del sistema?",
          respuesta:
            "Es un conteo ciego y sigue abierto: quien cuenta no ve el sistema para no influir en el conteo. Las columnas «Sistema» y «Diferencia» aparecen al cerrarlo.",
        },
        {
          pregunta: "¿Por qué no puedo aprobar mi conteo?",
          respuesta: "Un conteo lo aprueba una persona distinta de quien contó. Pídeselo a otra persona con permiso.",
        },
      ],
      claves: ["inventario físico", "conteo ciego", "toma de inventario", "ajuste de stock", "diferencias", "lector de barras"],
    },

    "ALM-09": {
      queHaces:
        "Registras el producto que se pierde: vencido, malogrado, roto o por corte. Cada merma lleva almacén, producto, lote, motivo, cantidad, peso, foto (si el motivo la exige) y su costo estimado. Sale del stock solo cuando se aprueba, y nunca la aprueba quien la registró. Arriba ves las mermas por aprobar, las del mes, el porcentaje de mermas sobre el costo de venta y los vencidos del mes, y un gráfico de las mermas aprobadas del mes por motivo.",
      acciones: [
        {
          boton: "Registrar merma",
          hace: "Abre el formulario: almacén, motivo, producto, lote, cantidad, peso, foto (PNG, JPG o WEBP de hasta 1 MB) y notas. Ves cuánto hay en el almacén y, si tu rol ve costos, el costo estimado y si supera el umbral del motivo. No se puede mermar más de lo que hay.",
        },
        {
          boton: "Aprobar",
          hace: "Descuenta la merma del stock en ese momento. Si su costo supera el umbral del motivo, solo la aprueba quien tiene el permiso de mermas.",
        },
        { boton: "Rechazar", hace: "Rechaza la merma sin tocar el stock. Pide un motivo." },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado» («Por aprobar», «Aprobada», «Rechazada») y «Motivo». El buscador encuentra por número, SKU, lote o motivo.",
        },
        {
          boton: "Clic en una merma",
          hace: "Abre su detalle con el costo estimado y real, quién la registró y quién la aprobó o rechazó, las notas y la foto.",
        },
      ],
      pasos: [
        "Pulsa «Registrar merma».",
        "Elige el almacén, el motivo y el producto. Si el producto se controla por lote, elige el lote.",
        "Escribe la cantidad y, si quieres, el peso.",
        "Si el motivo exige foto, tómala o adjúntala.",
        "Pulsa «Registrar». La merma queda «Por aprobar» hasta que otra persona la apruebe.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo aprobar esta merma?",
          respuesta:
            "Tú la registraste, o su costo supera el umbral del motivo y tu rol no tiene el permiso de mermas. La ficha te muestra cuál de los dos casos es.",
        },
        {
          pregunta: "¿Por qué me pide foto?",
          respuesta: "El motivo elegido la exige (por ejemplo, cadena de frío o daño). Sin foto no se registra.",
        },
      ],
      claves: ["pérdida", "producto malogrado", "vencidos", "baja de stock", "desperdicio", "aprobar merma"],
    },

    "ALM-10": {
      queHaces:
        "Ves el stock apartado para pedidos confirmados, por lote y almacén. Las reservas se hacen por FEFO: primero el lote que vence antes. Se liberan solas al cancelar el pedido o a mano con motivo. Arriba ves los pedidos con reserva, las líneas reservadas, los pedidos con faltante y el porcentaje de quiebres de stock del mes.",
      acciones: [
        {
          boton: "Pestañas «Por pedido», «Por lote y almacén» y «Con faltante»",
          hace: "Cambian la vista: pedidos con reserva, cada reserva con su lote y almacén, o pedidos confirmados a los que les falta stock y cuánto les falta.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "En «Por pedido» filtra por «Almacén» y «Estado del pedido»; en «Por lote y almacén», por «Estado» («Activas», «Liberadas», «Despachadas») y «Almacén». El buscador encuentra por pedido, cliente, SKU o lote.",
        },
        {
          boton: "Clic en un pedido o reserva",
          hace: "Abre el pedido con su cliente, estado y entrega, el aviso de lo que le falta y la tabla «Reservas e historial».",
        },
        {
          boton: "Liberar reserva",
          hace: "Quita la reserva de una línea: la línea del pedido queda sin stock reservado. Pide un motivo de al menos 5 caracteres y solo lo hace quien tiene el permiso de liberar reservas.",
        },
        {
          boton: "Reintentar reserva",
          hace: "Vuelve a reservar todo el pedido por FEFO con el stock que hay ahora. Sirve para pedidos con faltante cuando ya entró mercadería. Solo en pedidos confirmados que aún no salen.",
        },
      ],
      pasos: [
        "Revisa la tarjeta «Pedidos con faltante». Si no está en cero, abre la pestaña «Con faltante».",
        "Mira qué producto y cuánto falta en cada pedido.",
        "Cuando entre stock (recepción o transferencia), pulsa «Reintentar reserva» en ese pedido.",
        "Si hay que soltar una reserva, ábrela y pulsa el candado de «Liberar reserva», con su motivo.",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo se crea una reserva?",
          respuesta:
            "Al confirmar un pedido, el sistema aparta el stock por FEFO de los almacenes que venden. Solo se usan lotes liberados y vigentes.",
        },
        {
          pregunta: "¿Qué pasa con la reserva si se bloquea un lote?",
          respuesta: "Los pedidos que tenían ese lote se vuelven a reservar con otro lote, si hay. Si no hay, aparecen en «Con faltante».",
        },
      ],
      claves: ["stock apartado", "FEFO", "faltante", "quiebre de stock", "liberar reserva", "pedidos sin stock"],
    },

    "ALM-11": {
      queHaces:
        "Ves los lotes con stock que vencen pronto o ya vencieron, en tres tramos: «Vencido», «3 días o menos» y «7 días o menos», con su valor y una acción sugerida (merma por vencido, vender hoy o promoción, promoción y vender primero, o vender primero por FEFO). Cada mañana a las 6:00 el sistema avisa al almacén y a ventas, una sola vez por lote al día. La pantalla tiene además las pestañas de temperatura de cámaras e indicadores del almacén.",
      acciones: [
        {
          boton: "Pestañas «Vencimiento», «Temperatura de cámaras» e «Indicadores»",
          hace: "«Temperatura de cámaras» muestra la última lectura de cada cámara y congeladora y las lecturas fuera de rango (las registra Calidad; aquí solo se consultan). «Indicadores» muestra días de inventario, mermas, vencidos, por vencer, exactitud del conteo, recepciones observadas, quiebres de stock y valor del inventario, con desgloses.",
        },
        {
          boton: "Tarjetas de tramo",
          hace: "Pulsa una tarjeta para ver solo ese tramo; púlsala otra vez para quitarla. También puedes filtrar por «Marca».",
        },
        {
          boton: "Avisar ahora",
          hace: "Envía en el momento el aviso de hoy al almacén y a ventas. Si ya se avisó hoy, no se repite.",
        },
        {
          boton: "Promoción",
          hace: "En un lote liberado y no vencido, avisa a Marketing y a las vendedoras que el lote vence pronto. Se avisa una vez por lote al día.",
        },
        {
          boton: "Merma",
          hace: "En un lote vencido o no liberado, abre el registro de merma con el almacén, producto y lote ya elegidos.",
        },
        {
          boton: "Clic en un lote",
          hace: "Abre la ficha del lote, con el botón «Liberar o bloquear» si tu rol puede editar.",
        },
      ],
      pasos: [
        "Revisa las tarjetas: empieza por «Vencido» y «3 días o menos».",
        "Lee la acción sugerida de cada lote.",
        "Para lo que aún se puede vender, pulsa «Promoción» para avisar a Marketing y ventas.",
        "Para lo vencido, pulsa «Merma» y regístrala.",
        "Revisa la pestaña «Temperatura de cámaras» por si alguna cámara está fuera de rango.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo pedir promoción de un lote vencido?",
          respuesta: "Un lote vencido no se vende: va a merma por vencido. Usa el botón «Merma».",
        },
        {
          pregunta: "Una cámara salió fuera de rango, ¿qué hago?",
          respuesta:
            "En la pestaña «Temperatura de cámaras», pulsa «Ver el stock para bloquear lotes» en esa cámara y bloquea los lotes afectados desde la pantalla Stock.",
        },
      ],
      claves: ["por vencer", "vencidos", "promoción", "temperatura de cámaras", "indicadores", "alertas"],
    },

    "ALM-12": {
      queHaces:
        "Ves lo que salió de un local y todavía no llega al otro: las transferencias despachadas sin recibir, con su origen y destino, contenido, guía, quién y cuándo despachó, y cuánto tiempo llevan en tránsito (en rojo si pasa un día). Abajo está el saldo del almacén de tránsito por producto y lote. Desde aquí también se recibe.",
      acciones: [
        {
          boton: "Recibir",
          hace: "El ícono de recepción en cada fila abre la transferencia para registrar lo que llegó. Aparece si tu rol puede recibir transferencias.",
        },
        {
          boton: "Clic en una transferencia",
          hace: "Abre su ficha con los pasos, la guía, los lotes enviados y el botón «Recibir».",
        },
        { boton: "Buscador", hace: "Encuentra por número, guía o almacén." },
        {
          boton: "Saldo del almacén de tránsito",
          hace: "Muestra producto, lote, vencimiento, cantidad, peso y, si tu rol ve costos, el valor de lo que está viajando.",
        },
      ],
      pasos: [
        "Revisa la tarjeta «Más antigua» para ver si algo lleva demasiado tiempo viajando.",
        "Ubica la transferencia que llegó a tu local.",
        "Pulsa el ícono de recibir o abre la transferencia y pulsa «Recibir».",
        "Escribe lo que llegó y el motivo de la diferencia si llegó menos, y pulsa «Confirmar recepción».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué una transferencia sigue en tránsito?",
          respuesta:
            "El local de destino todavía no la recibe. Hasta que la reciban, la mercadería está en el almacén de tránsito y no se puede vender.",
        },
      ],
      claves: ["en camino", "tránsito", "transferencias pendientes", "recibir mercadería", "traslado entre locales"],
    },

    "ALM-13": {
      queHaces:
        "Ves el catálogo de motivos con que se registra una merma: código, nombre, si exige foto, el monto sobre el cual la merma la aprueba quien tiene el permiso, si cuenta como vencido, cuántas veces se usó y su estado. Los motivos que cuentan como vencido van al indicador de vencidos. Arriba ves los motivos activos, los que exigen foto y el umbral por defecto.",
      acciones: [
        {
          boton: "Nuevo motivo",
          hace: "Crea un motivo con código (hasta 10 caracteres, sin repetir), nombre, «Aprobación sobre (S/)», estado, «Exige foto» y «Cuenta como vencido». Solo aparece si tu rol puede aprobar mermas.",
        },
        {
          boton: "Clic en un motivo",
          hace: "Abre el mismo formulario para cambiarlo. Un motivo no se borra: se pasa a «Inactivo» y deja de aparecer al registrar mermas.",
        },
        {
          boton: "Aprobación sobre (S/)",
          hace: "Si el costo de la merma supera este monto, solo la aprueba quien tiene el permiso de mermas. Con 0, toda merma de ese motivo la aprueba quien tiene ese permiso.",
        },
      ],
      pasos: [
        "Pulsa «Nuevo motivo» o haz clic en uno existente.",
        "Escribe el código y el nombre.",
        "Pon el monto en «Aprobación sobre (S/)».",
        "Marca «Exige foto» si quieres prueba visual (por ejemplo, daño o cadena de frío) y «Cuenta como vencido» si es por vencimiento.",
        "Pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Puedo borrar el motivo de diferencia en traslado?",
          respuesta:
            "No lo desactives: las transferencias recibidas con faltante lo usan para registrar la merma. Sin ese motivo no se puede recibir una transferencia con diferencia.",
        },
      ],
      claves: ["motivos de merma", "umbral", "foto obligatoria", "catálogo", "configurar mermas"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué es FEFO?",
      respuesta:
        "Significa que sale primero lo que vence primero. El sistema lo usa al reservar pedidos y al despachar transferencias cuando no eliges un lote, y solo toma lotes liberados y vigentes.",
    },
    {
      pregunta: "¿Por qué un producto tiene saldo pero no se puede vender?",
      respuesta:
        "Puede estar reservado para pedidos confirmados, en un lote en cuarentena, bloqueado o vencido, o en un almacén que no vende (cuarentena, tránsito, vehículo, devoluciones o producción). Revisa la columna «Disponible» y el estado del lote en la pantalla Stock.",
    },
    {
      pregunta: "¿Cómo corrijo un error de stock?",
      respuesta:
        "Nadie escribe el saldo a mano. Si la diferencia la encuentras contando, haz un conteo y que otra persona lo apruebe. Si se registró mal una recepción, un ajuste o una merma, revérsalo en el kardex con motivo. Lo que se perdió se registra como merma.",
    },
    {
      pregunta: "¿Qué camino sigue un lote desde que llega?",
      respuesta:
        "Nace en cuarentena al confirmar la recepción. Cuando se revisa, se libera y ya se puede vender y reservar. Si hay un problema se bloquea, se rechaza o se retira del mercado, siempre con motivo. Al vencer ya no se vende ni se libera: va a merma por vencido.",
    },
    {
      pregunta: "¿Quién aprueba conteos y mermas?",
      respuesta:
        "Siempre una persona distinta de quien contó o registró. Los conteos los aprueba quien tiene permiso de aprobar conteos; las mermas que superan el umbral del motivo, quien tiene el permiso de mermas.",
    },
  ],
};
