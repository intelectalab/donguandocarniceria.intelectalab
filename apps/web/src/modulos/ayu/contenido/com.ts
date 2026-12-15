// Ayuda del módulo Compras y cuentas por pagar. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaCom: AyudaModulo = {
  modulo: "COM",
  resumen:
    "Aquí se compra y se paga a los proveedores: sus datos y catálogos, los requerimientos, las órdenes de compra con aprobación, la recepción pesada y con temperatura, los comprobantes con su cruce contra la orden y la recepción, lo que se debe y los pagos. Al final, la evaluación de cada proveedor y el tablero del mes.",
  pantallas: {
    "COM-01": {
      queHaces:
        "Ves a todos los que te venden: productores, camales, la granja relacionada, envases y empaques, insumos, servicios, publicidad, creadores de contenido, empresas de reparto, alquiler de vehículos y otros. Cada fila muestra el nombre con su documento, el tipo, el estado en la SUNAT (activo y habido, suspendido, de baja, no habido o sin consultar), la condición de pago (días de crédito o contado), cuántos productos tiene en su catálogo, cuánto se le debe y su estado, con la marca «Cuenta por aprobar» si tiene un cambio de cuenta bancaria pendiente. Arriba están las cifras de proveedores activos, bloqueados por SUNAT, cambios de cuenta por aprobar y granjas relacionadas. El buscador encuentra por RUC, razón social o nombre, y la barra tiene los filtros «Tipo» y «SUNAT». Un proveedor inactivo, no habido, suspendido o de baja no recibe órdenes de compra.",
      acciones: [
        {
          boton: "Nuevo proveedor",
          hace: "Abre el formulario: documento (RUC, DNI o extranjero), número, razón social, nombre comercial, tipo, teléfono, correo, días de crédito (0 es al contado, hasta 180), centro de costo por defecto, notas y, si es granja relacionada, la empresa relacionada. Con RUC se valida el dígito verificador; un DNI lleva 8 dígitos; no se repite un documento ya registrado. Aparece si tu rol puede crear órdenes de compra.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Proveedores activos» quita el filtro de SUNAT, «Bloqueados por SUNAT» muestra los no habidos y «Granjas relacionadas» abre Vínculo con la granja.",
        },
        {
          boton: "Clic en un proveedor",
          hace: "Abre su ficha con tipo, estado SUNAT y fecha de la última consulta, condición de pago, centro de costo, cuenta bancaria, teléfono y correo, calificación en estrellas, lo que se le debe, notas, sus últimas órdenes y su catálogo con el último precio.",
        },
        {
          boton: "Consultar SUNAT",
          hace: "Registra la consulta del contribuyente. Si no hay un servicio de consulta configurado en Integraciones, solo se valida el formato del RUC y queda la fecha de la consulta: el estado no cambia solo.",
        },
        {
          boton: "Cambiar cuenta bancaria",
          hace: "Pide banco, número de cuenta o CCI y motivo. Solo aparece para quien puede aprobar cambios de cuenta (Gerencia); en su caso el cambio se aplica al momento y queda registrado quién y cuándo lo hizo.",
        },
        {
          boton: "Aprobar y Rechazar (cambio de cuenta)",
          hace: "Si otra persona pidió un cambio de cuenta, la ficha muestra el aviso «Cambio de cuenta bancaria por aprobar». Quien lo pidió no lo aprueba. Rechazar pide un motivo. Mientras esté pendiente no se puede pagar a ese proveedor por transferencia.",
        },
        {
          boton: "Editar",
          hace: "Abre el mismo formulario con el estado «Activo» o «Inactivo». Aparece si tu rol puede crear órdenes de compra.",
        },
      ],
      pasos: [
        "Pulsa «Nuevo proveedor».",
        "Elige el documento y escribe el número; con RUC revisa que tenga 11 dígitos.",
        "Escribe la razón social, el nombre comercial y elige el tipo de proveedor.",
        "Pon los días de crédito (0 si paga al contado) y el centro de costo por defecto.",
        "Pulsa «Guardar». Luego abre su ficha y revisa el estado SUNAT antes de hacerle una orden.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo hacerle una orden a un proveedor?",
          respuesta:
            "Está inactivo o figura como no habido, de baja o suspendido en la SUNAT. En el formulario de la orden aparece como «bloqueado por SUNAT» hasta que regularice.",
        },
        {
          pregunta: "Consulté la SUNAT y el estado sigue igual, ¿por qué?",
          respuesta:
            "Sin servicio de consulta configurado en Integraciones solo se valida el formato del RUC. El estado lo confirma la contadora en la SUNAT.",
        },
      ],
      claves: ["proveedores", "RUC", "razón social", "cuenta bancaria", "condición de pago", "días de crédito", "no habido", "alta de proveedor"],
    },

    "COM-02": {
      queHaces:
        "Ves qué te vende cada proveedor: producto con su SKU y el código del proveedor, el proveedor y su tipo, el último precio por kg o por unidad (si otro proveedor lo tiene más barato verás «mejor: S/ …»), el pedido mínimo, el plazo de entrega en días, cuándo se actualizó y su estado. Arriba están las cifras de productos en catálogos, variantes cubiertas, productos con un solo proveedor (sin alternativa si falla) y precios sin actualizar en los últimos 60 días. El buscador encuentra por producto, SKU, código del proveedor o proveedor, y la barra tiene los filtros «Proveedor» y «Línea». El último precio cambia cuando lo editas a mano o cuando se registra un comprobante del proveedor con ese producto; cada cambio queda en el historial.",
      acciones: [
        {
          boton: "Agregar producto",
          hace: "Pide proveedor, producto, código del proveedor, si el precio es por kilo o por unidad, último precio sin IGV, pedido mínimo y plazo de entrega (hasta 120 días). Un producto va una sola vez en el catálogo de cada proveedor. Aparece si tu rol puede crear órdenes de compra.",
        },
        {
          boton: "Clic en una fila",
          hace: "Abre la fila para editar código, precio, pedido mínimo, plazo y estado. Si cambias el precio, se agrega al historial como «Manual». Solo abre si tu rol puede crear órdenes de compra.",
        },
        { boton: "Precios", hace: "Muestra el historial de precios de ese producto con ese proveedor: fecha, precio y origen." },
      ],
      pasos: [
        "Pulsa «Agregar producto».",
        "Elige el proveedor y busca el producto.",
        "Indica si se paga por kilo o por unidad y escribe el último precio sin IGV.",
        "Completa el pedido mínimo y el plazo de entrega, y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Para qué sirve tener el producto en el catálogo?",
          respuesta:
            "Los requerimientos sugieren el proveedor más barato del catálogo y al agruparlos en órdenes se usa su último precio. Sin catálogo, el requerimiento no se puede convertir en orden.",
        },
      ],
      claves: ["catálogo", "lista de precios", "último precio", "historial de precios", "plazo de entrega", "pedido mínimo", "código del proveedor"],
    },

    "COM-03": {
      queHaces:
        "Ves lo que hay que comprar: número, producto, cantidad en kg o unidades, para qué fecha se necesita (en rojo si es hoy o ya pasó), almacén, origen (manual, stock mínimo del almacén o plan de producción, con su referencia), proveedor sugerido con su precio (el más barato del catálogo o «Sin catálogo») y estado, que muestra el número de la orden cuando ya tiene una. Arriba están las cifras de pendientes, los que se necesitan en los próximos 3 días y los que pasaron a orden en el mes. El buscador encuentra por número o producto, y la barra tiene los filtros «Estado» (empieza en Pendiente) y «Origen».",
      acciones: [
        {
          boton: "Nuevo requerimiento",
          hace: "Pide producto, almacén, cantidad, para el (fecha) y una nota. Aparece si tu rol puede crear órdenes de compra.",
        },
        {
          boton: "Crear órdenes por proveedor",
          hace: "Marca uno o varios pendientes y pulsa este botón. Se crean órdenes en borrador, una por proveedor y almacén, con el proveedor más barato del catálogo que pueda recibir órdenes, su último precio y la fecha más cercana como entrega esperada. Si un producto no tiene proveedor en el catálogo, no se crea nada y se te avisa cuál falta. Se abre la primera orden creada.",
        },
        {
          boton: "Clic en un pendiente",
          hace: "Pregunta si quieres cancelarlo y pide un motivo de al menos 5 caracteres.",
        },
        { boton: "Número de orden", hace: "En la columna Estado, abre la ficha de la orden que se creó con ese requerimiento." },
      ],
      pasos: [
        "Revisa los pendientes, empezando por los que vencen primero.",
        "Si alguno dice «Sin catálogo», agrega el producto en Catálogo por proveedor.",
        "Marca los requerimientos que quieres comprar.",
        "Pulsa «Crear órdenes por proveedor».",
        "Revisa la orden que se abre, ajusta precios o cantidades y envíala.",
      ],
      dudas: [
        {
          pregunta: "Si anulo la orden, ¿qué pasa con los requerimientos?",
          respuesta: "Vuelven a quedar pendientes y puedes agruparlos de nuevo.",
        },
      ],
      claves: ["requerimientos", "pedido interno", "qué comprar", "necesidades de compra", "agrupar en orden", "stock mínimo"],
    },

    "COM-04": {
      queHaces:
        "Ves las órdenes a los proveedores: número, proveedor con la cantidad de líneas y quién la creó, fecha, entrega esperada (en rojo si está atrasada), almacén de destino, total, porcentaje recibido y estado: Borrador, Por aprobar, Aprobada, Recibida en parte, Recibida, Cerrada o Anulada. Arriba están las cifras de abiertas por recibir, atrasadas, por aprobar con su importe y borradores. El buscador encuentra por número, proveedor o almacén, y la barra tiene los filtros «Estado» y «Proveedor». Al enviarla, una orden que no supera el umbral se aprueba sola; las mayores las aprueba Administración o Gerencia.",
      acciones: [
        {
          boton: "Nueva orden",
          hace: "Pide proveedor (los bloqueados por SUNAT no se pueden elegir), almacén de destino, entrega esperada (no antes de hoy) y notas, y las líneas con producto, cantidad, precio por kilo o unidad, kg estimados si pides por unidades y pagas por kilo, y precio sin IGV. Calcula subtotal, IGV y total; la granja con nota de transferencia interna vigente no lleva IGV. Avisa si el total supera el umbral. La fecha debe caer en un período abierto. Aparece si tu rol puede crear órdenes.",
        },
        { boton: "Guardar borrador y Guardar y enviar", hace: "El borrador queda para seguir editando; «Guardar y enviar» la manda de una vez." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Abiertas por recibir» filtra las aprobadas, «Atrasadas» las que pasaron su entrega, «Borradores» los borradores y «Por aprobar» abre Aprobación de órdenes.",
        },
        {
          boton: "Clic en una orden",
          hace: "Abre su ficha: estado, proveedor, fechas, local, quién la creó y cómo se aprobó, líneas con lo pedido, el precio, lo recibido y lo que falta, totales, recepciones, comprobantes con su cruce e historial.",
        },
        { boton: "Editar y Enviar", hace: "Solo en borrador. Al enviar, hasta el umbral queda aprobada; si lo supera queda por aprobar y se avisa a Gerencia y Administración." },
        {
          boton: "Cerrar con saldo",
          hace: "En una orden aprobada o recibida en parte, la cierra con motivo: lo que falta ya no se recibirá.",
        },
        {
          boton: "Anular",
          hace: "Solo en borrador, por aprobar o aprobada sin recepciones, con motivo de al menos 5 caracteres. Sus requerimientos vuelven a pendientes. Lo hace quien tiene permiso de anular en Compras.",
        },
      ],
      pasos: [
        "Pulsa «Nueva orden».",
        "Elige el proveedor, el almacén de destino y la fecha de entrega.",
        "Agrega cada producto con su cantidad y su precio sin IGV.",
        "Revisa el total y si pasa el umbral de aprobación.",
        "Pulsa «Guardar y enviar», o «Guardar borrador» si aún no está lista.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo editar una orden?",
          respuesta: "Solo se edita un borrador. Si ya se envió y falta corregir, pide que te la devuelvan desde Aprobación de órdenes, o anúlala si aún no tiene recepciones.",
        },
        {
          pregunta: "¿Cuándo pasa a «Recibida»?",
          respuesta: "Cuando se recibió al menos el 98 % de cada línea. Antes queda «Recibida en parte».",
        },
      ],
      claves: ["orden de compra", "OC", "pedido al proveedor", "comprar", "IGV", "entrega esperada", "atrasadas", "anular orden"],
    },

    "COM-05": {
      queHaces:
        "Es la bandeja de quien aprueba: ves las órdenes que superan el umbral y esperan aprobación, de la más antigua a la más reciente, con número, proveedor, fecha, entrega, destino, total, porcentaje recibido y estado. Arriba están las cifras de órdenes por aprobar, el importe por aprobar y el umbral de aprobación (hasta ese total se aprueban solas). El buscador encuentra por número o proveedor. Si tu rol no aprueba, ves la bandeja con un aviso: lo hacen Administración y Gerencia. Nadie aprueba su propia orden.",
      acciones: [
        {
          boton: "Clic en una orden",
          hace: "Abre su ficha con proveedor, líneas, precios, totales e historial para revisarla.",
        },
        {
          boton: "Aprobar",
          hace: "Aparece si tu rol aprueba órdenes y no la creaste tú. La orden queda aprobada y lista para recibir.",
        },
        {
          boton: "Devolver",
          hace: "Pide qué hay que corregir (al menos 5 caracteres). La orden vuelve a borrador y el motivo queda en su historial.",
        },
      ],
      pasos: [
        "Abre la orden más antigua.",
        "Revisa el proveedor, los precios y las cantidades de cada línea.",
        "Si está bien, pulsa «Aprobar».",
        "Si algo debe cambiar, pulsa «Devolver» y escribe qué corregir.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me aparece el botón «Aprobar»?",
          respuesta: "Tu rol no aprueba órdenes o la orden la creaste tú. Debe aprobarla otra persona de Administración o Gerencia.",
        },
      ],
      claves: ["aprobar orden", "bandeja de aprobación", "umbral", "devolver orden", "autorizar compra"],
    },

    "COM-06": {
      queHaces:
        "Ves lo que entra de los proveedores: número de recepción, proveedor con su orden o el tipo (compra, envío de la granja o factura de la granja), fecha y hora, kg, temperatura del vehículo, costo, inspección (conforme, por inspeccionar u observada) con las líneas observadas, y el comprobante o «Sin comprobante». Arriba están las cifras de recepciones del mes y de hoy, kg recibidos en el mes, líneas observadas (rechazadas o retenidas para Calidad) y órdenes por recibir. El buscador encuentra por número, proveedor u orden, y la barra tiene los filtros «Tipo» y «Observadas». Cada línea aceptada crea su lote, con el lote del proveedor y su vencimiento, y entra al stock al precio de la orden.",
      acciones: [
        {
          boton: "Recibir",
          hace: "Pide la orden de compra (solo aprobadas o recibidas en parte), la temperatura del vehículo, la guía de remisión, la balanza y la inspección de recepción. Por cada línea pendiente: unidades, kg pesados, temperatura, lote del proveedor, vencimiento y decisión (Aceptar, Rechazar o Retener para Calidad); al rechazar pide el motivo. Aparece si tu rol puede registrar recepciones.",
        },
        {
          boton: "Registrar recepción",
          hace: "Lo que se compra por kg exige peso mayor que 0. Los refrigerados y congelados exigen temperatura y, si pasan el máximo, no se aceptan: se rechazan o se retienen. Recibir más de lo pedido sobre la tolerancia exige motivo y que lo registre Administración o Gerencia. La balanza debe estar habilitada en Equipos.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Observadas» filtra las recepciones con líneas rechazadas o retenidas y «Órdenes por recibir» abre Órdenes de compra.",
        },
        {
          boton: "Clic en una recepción",
          hace: "Abre su ficha: tipo, orden, almacén, temperatura del vehículo, guía, balanza, inspección, quién recibió, y cada línea con su lote local y del proveedor, kg y unidades, temperatura, vencimiento, costo y resultado. Abajo ves los comprobantes vinculados.",
        },
      ],
      pasos: [
        "Pulsa «Recibir» y elige la orden de compra.",
        "Anota la temperatura del vehículo, la guía y la balanza que usas.",
        "Pesa cada producto y escribe los kg, las unidades y su temperatura.",
        "Escribe el lote del proveedor y la fecha de vencimiento.",
        "Elige la decisión de cada línea y pulsa «Registrar recepción».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa con una línea retenida para Calidad?",
          respuesta:
            "Entra al stock con su lote pendiente de la decisión de Calidad y se avisa a Calidad. No se vende hasta que la liberen.",
        },
        {
          pregunta: "¿Puedo recibir sin orden de compra?",
          respuesta: "Desde esta pantalla no: elige siempre una orden aprobada. Si no la hay, créala primero en Órdenes de compra.",
        },
        {
          pregunta: "¿Por qué no me deja aceptar un producto?",
          respuesta: "Llegó por encima de la temperatura máxima o se compra por kg y falta el peso. Recházalo o retenlo para Calidad.",
        },
      ],
      claves: ["recepción", "recibir mercadería", "ingreso de compra", "temperatura", "pesar", "lote del proveedor", "vencimiento", "guía de remisión"],
    },

    "COM-07": {
      queHaces:
        "Ves los comprobantes de los proveedores: serie y número con su tipo (factura, boleta, recibo por honorarios, notas de crédito y débito, liquidación de compra, nota de transferencia interna u otro), proveedor con su documento y la orden, fecha de emisión, total (con la moneda y el tipo de cambio si no es en soles), saldo por pagar, resultado del cruce de tres vías y estado del asiento contable. Arriba están las cifras de registrados en el mes con su importe en soles, observados en el cruce, diferencias aprobadas y recepciones sin comprobante. El buscador encuentra por serie y número, proveedor u orden, y la barra tiene los filtros «Tipo» y «Cruce». El mismo comprobante del mismo proveedor no se registra dos veces.",
      acciones: [
        {
          boton: "Registrar comprobante",
          hace: "Pide proveedor, tipo, serie, número, emisión, vencimiento (vacío, se calcula con los días de crédito), moneda y tipo de cambio, recepción, base gravada, IGV, no gravado, total, centro de costo, marca, local, archivos PDF y XML (ruta o enlace) y detalle. La nota de transferencia interna no se registra a mano: la crea la granja. Aparece si tu rol puede registrar comprobantes.",
        },
        {
          boton: "Recepción",
          hace: "Elige una recepción del proveedor sin comprobante: llena base, IGV y total, y cruza sus líneas con la orden. Si el precio difiere más de la tolerancia o la cantidad no cuadra, el comprobante queda observado.",
        },
        {
          boton: "Revisión al registrar",
          hace: "Al salir de la serie o el número te avisa si ya está registrado. El total debe ser base + IGV + no gravado y mayor que cero. En dólares o euros hace falta el tipo de cambio de la fecha. La fecha contable debe caer en un período abierto.",
        },
        {
          boton: "Clic en un comprobante",
          hace: "Abre su ficha: aviso del cruce, estado, emisión y vencimiento, fecha contable, moneda, orden y recepción, centro de costo y marca, si da crédito fiscal, archivos, importes, saldo, detalle por línea, pagos y asiento contable.",
        },
        {
          boton: "Anular",
          hace: "Pide un motivo de al menos 5 caracteres. Solo si no tiene pagos y su período está abierto; con pagos se registra una nota de crédito del proveedor.",
        },
      ],
      pasos: [
        "Pulsa «Registrar comprobante» y elige el proveedor.",
        "Elige el tipo y escribe la serie y el número tal como están en el papel.",
        "Elige la recepción que corresponde, si la hay.",
        "Revisa que la base, el IGV y el total coincidan con el comprobante.",
        "Escribe la ruta del PDF y del XML, y pulsa «Registrar».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si queda observado?",
          respuesta:
            "Va a la bandeja de la contadora y no se paga ni se contabiliza hasta que alguien apruebe la diferencia en Cruce de tres vías.",
        },
        {
          pregunta: "¿Una boleta da crédito fiscal?",
          respuesta: "No. Factura, notas y liquidación de compra sí; en una boleta el IGV se suma al costo del producto.",
        },
      ],
      claves: ["comprobante de compra", "factura del proveedor", "boleta", "recibo por honorarios", "nota de crédito", "registrar factura", "XML", "tipo de cambio"],
    },

    "COM-08": {
      queHaces:
        "Ves cada comprobante con orden comparado con lo pedido y lo recibido: comprobante, proveedor y orden, emisión, total de la orden, total recibido, total del comprobante y resultado del cruce (Cuadra, Observado, Diferencia aprobada o Sin cruce). Arriba están las cifras de observados, diferencias aprobadas y la tolerancia de precio. La barra tiene el filtro «Resultado», que empieza en Observado y también ofrece «Todos»; el buscador encuentra por comprobante, proveedor u orden. Si el precio difiere más de la tolerancia o la cantidad facturada no es igual a la recibida, el comprobante queda observado.",
      acciones: [
        {
          boton: "Clic en un comprobante",
          hace: "Muestra cada línea con el precio de la orden, de la recepción y de la factura, la diferencia de precio en %, la cantidad pedida, recibida y facturada, y el resultado: Cuadra, Precio, Cantidad o Precio y cantidad.",
        },
        {
          boton: "Aprobar la diferencia",
          hace: "Pide el motivo (al menos 5 caracteres). Lo hace Administración, Gerencia o la contadora, nunca quien registró el comprobante. Al aprobar se ajusta el costo del lote si aún queda stock (lo ya vendido va al costo de ventas), se cierra el pendiente de la contadora y se genera el asiento.",
        },
        { boton: "Tarjetas de cifras", hace: "«Observados» y «Diferencias aprobadas» filtran la lista por ese resultado." },
      ],
      pasos: [
        "Deja el filtro en «Observado».",
        "Abre el comprobante y mira qué líneas no cuadran.",
        "Confirma con el proveedor o con Compras por qué cambió el precio o la cantidad.",
        "Si la diferencia es correcta, escribe el motivo y pulsa «Aprobar la diferencia».",
        "Si no lo es, pide al proveedor una nota de crédito o que corrija el comprobante.",
      ],
      claves: ["cruce de tres vías", "diferencia de precio", "diferencia de cantidad", "factura observada", "conciliar factura", "tolerancia"],
    },

    "COM-09": {
      queHaces:
        "Ves lo que se debe a los proveedores, comprobante por comprobante: proveedor y comprobante, vencimiento (con «hace N días» si ya venció), total, saldo en soles, antigüedad (por vencer, vencido 0–30, 31–60 o más de 60 días), si está observado en el cruce y la fecha de pago programada. Arriba están las cifras de por pagar, vencido, lo que vence en 7 días y lo programado; debajo, las barras de antigüedad del saldo y los 8 proveedores con más saldo, con comprobantes, saldo y vencido. La barra tiene los filtros «Antigüedad», «Proveedor» y «Programación». Se muestra lo del local que tienes elegido; las notas de crédito no aparecen como deuda.",
      acciones: [
        {
          boton: "Programar",
          hace: "Abre la fecha de pago del comprobante, con la cuenta registrada del proveedor. «Quitar fecha» la borra. Lo hace quien puede registrar pagos; al pagar, la fecha programada se borra sola.",
        },
        { boton: "Clic en un proveedor", hace: "En «Por proveedor», filtra la tabla por ese proveedor." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Por pagar» quita el filtro de antigüedad, «Vencido» muestra lo vencido de 0 a 30 días y «Programado» lo que tiene fecha de pago.",
        },
      ],
      pasos: [
        "Revisa la cifra «Vencido» y las barras de antigüedad.",
        "Filtra por antigüedad o por proveedor para ver lo urgente.",
        "Pulsa «Programar» en cada comprobante y elige el día de pago.",
        "El día del pago, regístralo en Pagos a proveedores.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un comprobante dice «Observado: no se paga»?",
          respuesta: "Su precio o su cantidad no cuadran con la orden y la recepción. Primero hay que aprobar la diferencia en Cruce de tres vías.",
        },
      ],
      claves: ["cuentas por pagar", "deudas", "lo que debemos", "antigüedad", "vencidos", "programar pago", "saldo de proveedores"],
    },

    "COM-10": {
      queHaces:
        "Ves los pagos a proveedores: número, proveedor con los comprobantes pagados, fecha, importe, medio (transferencia, efectivo, cheque, Yape, Plin, liquidación interna u otro) con el número de operación, desde qué cuenta o caja, y estado (Confirmado o Revertido), con la marca «Detracción» si fue depósito de detracción. Arriba están las cifras de pagado en el mes con la cantidad de pagos, por pagar, vencido y programado. El buscador encuentra por número, proveedor u operación, y la barra tiene el filtro «Medio». Un pago se aplica a uno o varios comprobantes del mismo proveedor.",
      acciones: [
        {
          boton: "Registrar pago",
          hace: "Pide proveedor, cuenta o caja de salida, medio, número de operación, cuenta del proveedor y si es depósito de detracción. Luego muestra sus comprobantes con saldo: escribe cuánto pagas de cada uno o pulsa «Todo». Los observados en el cruce y los proveedores bloqueados por SUNAT no se pueden elegir. Aparece si tu rol puede registrar pagos.",
        },
        {
          boton: "Pagar S/ …",
          hace: "Registra el pago y su asiento. No se paga más que el saldo de cada comprobante. Por transferencia (sin detracción) el proveedor debe tener cuenta registrada, sin cambio de cuenta pendiente, y solo se paga a esa cuenta. La fecha debe caer en un período abierto.",
        },
        {
          boton: "Clic en un pago",
          hace: "Abre su ficha: fecha, cuenta de salida, medio y operación, cuenta del proveedor, quién lo registró, asiento y los comprobantes con lo aplicado y su saldo.",
        },
        {
          boton: "Revertir",
          hace: "En un pago confirmado, pide motivo de al menos 5 caracteres. Los comprobantes vuelven a tener saldo y se reversa el asiento. Lo hace quien puede registrar pagos y tiene permiso de anular en Compras.",
        },
      ],
      pasos: [
        "Pulsa «Registrar pago» y elige el proveedor.",
        "Elige la cuenta o caja desde la que pagas y el medio.",
        "Escribe el número de operación.",
        "En cada comprobante escribe el monto o pulsa «Todo».",
        "Revisa el total y pulsa «Pagar».",
      ],
      dudas: [
        {
          pregunta: "Me dice que la cuenta no es la registrada, ¿qué hago?",
          respuesta:
            "Por transferencia solo se paga a la cuenta registrada del proveedor. Si cambió de cuenta, Gerencia debe registrarla en Proveedores antes del pago.",
        },
      ],
      claves: ["pagos", "pagar proveedor", "transferencia", "detracción", "número de operación", "revertir pago", "egreso"],
    },

    "COM-11": {
      queHaces:
        "Ves cómo cumplieron los proveedores con recepciones en el mes elegido: proveedor y tipo, recepciones, puntualidad (en qué % de las recepciones con orden llegó a tiempo, con «N de M»), % de líneas observadas (rechazadas o retenidas para Calidad, en rojo si pasa el 5 %), diferencia de peso entre lo pedido y lo recibido, % de comprobantes con precio observado, el puntaje y la calificación del mes en estrellas, con la anterior si cambió. El puntaje va de 0 a 5: la puntualidad pesa más, luego las observadas, y al final las diferencias de peso y de precio. La lista va del mejor al peor puntaje.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes que quieres evaluar." },
        {
          boton: "Fijar calificaciones",
          hace: "Guarda la calificación del mes en la ficha de cada proveedor evaluado. Lo hace quien tiene permiso de anular en Compras.",
        },
      ],
      pasos: [
        "Elige el mes.",
        "Revisa la puntualidad y las observadas de cada proveedor.",
        "Compara la calificación del mes con la anterior.",
        "Si estás conforme, pulsa «Fijar calificaciones».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece un proveedor?",
          respuesta: "Solo se evalúa a quien tuvo recepciones en el mes elegido.",
        },
      ],
      claves: ["evaluación de proveedores", "calificación", "puntualidad", "estrellas", "desempeño del proveedor", "ranking"],
    },

    "COM-12": {
      queHaces:
        "Ves los seis indicadores de compras del mes elegido: costo por kg comprado (costo de las líneas aceptadas con peso entre sus kg), % de recepciones observadas, cumplimiento de proveedores (órdenes completas en el mes que llegaron a tiempo), días de pago (promedio desde la emisión hasta el pago, pesado por el importe), participación de la granja en las compras de cárnicos y cuentas por pagar vencidas con la cantidad de comprobantes. Debajo están el costo por kg por proveedor y producto (los 10 de mayor costo), las compras por tipo de proveedor según los comprobantes del mes, la granja frente a otros proveedores por semana y la antigüedad de lo que se debe hoy.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes de los indicadores." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Recepciones observadas» abre Recepción, «Cumplimiento de proveedores» abre Evaluación de proveedores, «Días de pago» abre Pagos a proveedores, «Participación de la granja» abre el Tablero de la granja y «Cuentas por pagar vencidas» abre Cuentas por pagar.",
        },
      ],
      pasos: [
        "Elige el mes.",
        "Mira el costo por kg y compáralo por proveedor y producto.",
        "Revisa las recepciones observadas y el cumplimiento de los proveedores.",
        "Revisa lo vencido y abre Cuentas por pagar si hay que programar pagos.",
      ],
      dudas: [
        {
          pregunta: "¿Qué es una recepción observada?",
          respuesta:
            "Una línea de recepción que no se aceptó o que quedó retenida por calidad. El porcentaje se calcula sobre todas las líneas recibidas y registradas en el mes.",
        },
        {
          pregunta: "¿Cómo se mide el cumplimiento de proveedores?",
          respuesta:
            "Toma las órdenes de compra que se completaron en el mes y cuenta cuántas llegaron completas hasta la fecha esperada. Las órdenes que siguen abiertas no entran hasta completarse.",
        },
        {
          pregunta: "¿Por qué el costo por kg no incluye todas las compras?",
          respuesta:
            "Solo usa las líneas aceptadas que tienen peso. Lo que se compra por unidad o se rechazó no entra en el costo por kg.",
        },
        {
          pregunta: "¿La antigüedad de la deuda es del mes elegido?",
          respuesta:
            "No: «Antigüedad de lo que se debe» siempre muestra lo pendiente de hoy. «Cuentas por pagar vencidas» sí se mide al cierre del mes elegido (o a hoy si es el mes en curso).",
        },
      ],
      claves: ["tablero de compras", "indicadores", "costo por kg", "resumen de compras", "participación de la granja", "días de pago"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cuál es el camino de una compra?",
      respuesta:
        "Requerimiento, orden de compra (aprobada sola o por Administración o Gerencia), recepción pesada y con temperatura, comprobante del proveedor con su cruce de tres vías, programación en Cuentas por pagar y pago en Pagos a proveedores.",
    },
    {
      pregunta: "¿Cuándo necesita aprobación una orden de compra?",
      respuesta:
        "Cuando su total supera el umbral de aprobación. Hasta ese monto se aprueba sola al enviarla; sobre él la aprueba Administración o Gerencia, y nunca quien la creó.",
    },
    {
      pregunta: "¿Por qué un comprobante queda observado?",
      respuesta:
        "Porque su precio difiere del de la orden más que la tolerancia o porque la cantidad facturada no es igual a la recibida. Se aprueba la diferencia con motivo en Cruce de tres vías.",
    },
    {
      pregunta: "¿Por qué no puedo pagar a un proveedor por transferencia?",
      respuesta:
        "No tiene cuenta bancaria registrada, tiene un cambio de cuenta pendiente o la cuenta que escribiste no es la registrada. Solo se transfiere a la cuenta registrada y aprobada.",
    },
    {
      pregunta: "¿Cómo corrijo un comprobante que ya tiene pagos?",
      respuesta: "No se anula: registra la nota de crédito del proveedor. Un comprobante sin pagos y con su período abierto sí se puede anular.",
    },
  ],
};
