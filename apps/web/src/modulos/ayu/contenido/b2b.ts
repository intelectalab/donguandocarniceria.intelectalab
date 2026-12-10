// Ayuda del módulo Clientes empresariales (pantallas de Clientes empresariales a Recordatorios y promesas). Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasB2b2 } from "./b2b-2";

export const ayudaB2b: AyudaModulo = {
  modulo: "B2B",
  resumen:
    "Aquí se atiende a restaurantes, empresas y puntos de consignación que compran a crédito: su límite y plazo, sus precios pactados, las excepciones de crédito, los pedidos recurrentes, la cobranza y los reclamos. También incluye el portal donde el propio cliente pide, ve sus comprobantes y su estado de cuenta, y reclama.",
  pantallas: {
    "B2B-01": {
      queHaces:
        "Ves la lista de clientes empresariales (restaurantes, empresas y puntos de consignación, y cualquier cliente que ya tenga crédito). Arriba tienes las cifras «Cartera» (saldo por cobrar y cuántos clientes tienen crédito), «Vencido» (con el % de la cartera), «Bloqueados» y «Clientes». Cada fila muestra el nombre comercial con su razón social y RUC, el tipo, la vendedora, el límite con su plazo en días (o «Contado» si no tiene crédito), el saldo (y lo que está en pedidos por facturar), el disponible (en rojo si es negativo), lo vencido con su tramo de antigüedad, los días de mora y el estado del crédito: «Al día», «Bloqueado» o «Suspendido», con el motivo del bloqueo. Un pedido a crédito pasa si cabe en el disponible y la deuda vencida no supera los días de gracia; si no, necesita una excepción.",
      acciones: [
        { boton: "Tarjeta «Cartera»", hace: "Abre Cartera por antigüedad." },
        { boton: "Tarjeta «Vencido»", hace: "Abre Recordatorios y promesas para seguir la cobranza." },
        { boton: "Tarjeta «Bloqueados»", hace: "Deja en la lista solo a los clientes con el crédito bloqueado." },
        {
          boton: "Buscador y filtros de la tabla",
          hace: "El buscador encuentra por razón social o RUC. Los filtros son «Crédito» (estado), «Tipo», «Vendedora», «Antigüedad» (tramo de la deuda; solo muestra clientes con saldo), «Zona» (la de su dirección principal) y «Marca». Las cifras de arriba se recalculan con los filtros.",
        },
        { boton: "Clic en un cliente", hace: "Abre su Ficha de crédito." },
      ],
      pasos: [
        "Mira las cifras de arriba para saber cuánto se debe y cuánto está vencido.",
        "Si buscas a alguien, escribe su razón social o su RUC.",
        "Usa los filtros para ver, por ejemplo, los bloqueados de una vendedora o los que deben más de 30 días.",
        "Revisa el disponible y la mora de cada cliente antes de tomarle un pedido a crédito.",
        "Haz clic en el cliente para ver o cambiar su crédito.",
      ],
      dudas: [
        {
          pregunta: "¿Qué significa «+ por facturar» debajo del saldo?",
          respuesta:
            "Son pedidos a crédito ya confirmados que todavía no tienen comprobante. Cuentan para el disponible igual que el saldo, para que el cliente no pase su límite antes de facturarse.",
        },
        {
          pregunta: "¿Por qué un cliente sale «Bloqueado» si nadie lo bloqueó?",
          respuesta:
            "Si su ficha tiene el bloqueo automático y tiene un comprobante vencido más días que su gracia, el sistema lo bloquea solo. Se desbloquea solo cuando paga lo vencido.",
        },
      ],
      claves: ["clientes a crédito", "restaurantes", "empresas", "cartera", "deudores", "mora", "límite de crédito", "clientes B2B"],
    },

    "B2B-02": {
      queHaces:
        "Ves y cambias la condición de crédito de un cliente. Arriba aparece su nombre comercial y documento, la razón social, el tipo, la vendedora y la etiqueta de estado. Las cifras muestran el «Disponible» (de cuánto límite y a cuántos días), el «Saldo» (con lo que está en pedidos por facturar), lo «Vencido» con los días de mora y la gracia, y las «Promesas de pago» cumplidas, incumplidas y abiertas. El panel «Condiciones» tiene límite, plazo, días de gracia, si el bloqueo por mora es automático o manual, la fecha de revisión, la vendedora, el teléfono y el correo. Al lado está el «Historial de cambios» con quién cambió qué, cuándo y por qué. Abajo están los «Comprobantes abiertos» (emitido, vence, total, saldo y mora) y, si las hay, las últimas excepciones de crédito del cliente.",
      acciones: [
        {
          boton: "Dar crédito / «Editar crédito»",
          hace: "Abre el formulario con límite, plazo en días (0 a 120), días de gracia (0 a 60), fecha de revisión, vendedora, la casilla «Bloquear solo cuando pase la gracia» y el motivo, que es obligatorio. Cada cambio queda en el historial. Solo aparece si tu rol gestiona el crédito (por lo general gerencia y administración) y si el cliente puede tener crédito: RUC válido y tipo empresa, restaurante o punto de consignación.",
        },
        {
          boton: "Bloquear",
          hace: "Bloquea el crédito con un motivo de al menos 5 letras. Sus pedidos a crédito quedan retenidos hasta que se desbloquee o se apruebe una excepción. Solo para quien gestiona el crédito.",
        },
        {
          boton: "Desbloquear",
          hace: "Levanta el bloqueo con un motivo. No se puede si el cliente aún tiene deuda vencida más allá de su gracia y su bloqueo por mora es automático: primero tiene que pagar lo vencido. Una promesa de pago no desbloquea.",
        },
        { boton: "Precios del cliente", hace: "Abre los precios pactados de este cliente." },
        { boton: "Estado de cuenta", hace: "Abre el estado de cuenta de este cliente. La tarjeta «Saldo» hace lo mismo." },
        { boton: "Accesos al portal", hace: "Abre los usuarios del portal de este cliente; entre paréntesis ves cuántos tiene." },
        { boton: "Ver bandeja", hace: "En el panel de excepciones, abre Excepciones de crédito." },
      ],
      pasos: [
        "Entra desde Clientes empresariales haciendo clic en el cliente.",
        "Revisa el disponible, el saldo y lo vencido en las cifras de arriba.",
        "Pulsa «Dar crédito» o «Editar crédito», ajusta límite, plazo, gracia y vendedora.",
        "Escribe el motivo del cambio y pulsa «Guardar».",
        "Comprueba en el «Historial de cambios» que quedó registrado.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo el botón «Dar crédito»?",
          respuesta:
            "Puede que tu rol no gestione el crédito, o que el cliente no califique: necesita un RUC válido y ser empresa, restaurante o punto de consignación. Un cliente persona compra al contado.",
        },
        {
          pregunta: "¿Qué hace la casilla «Bloquear solo cuando pase la gracia»?",
          respuesta:
            "Con la casilla marcada, el sistema bloquea solo al cliente cuando su deuda vencida pasa los días de gracia, y lo desbloquea solo cuando paga. Sin marcar, el bloqueo es manual.",
        },
        {
          pregunta: "Si no pongo fecha de revisión, ¿qué pasa?",
          respuesta: "Al dar crédito por primera vez, la revisión queda a seis meses de hoy. Puedes cambiarla cuando quieras.",
        },
      ],
      claves: ["ficha de crédito", "límite", "plazo de pago", "días de gracia", "bloquear cliente", "desbloquear", "línea de crédito", "condición de crédito"],
    },

    "B2B-03": {
      queHaces:
        "Registras el precio pactado de un cliente por producto, con su vigencia. Ese precio reemplaza al de la lista del canal en sus pedidos, en el portal y en los pedidos recurrentes. Eliges al cliente en el filtro «Cliente». La tabla muestra el producto con su código, el precio pactado por kilo o por unidad, el precio de lista con la diferencia en %, el margen sobre el costo promedio (en rojo si está bajo el mínimo), la vigencia (con «vigente hoy»), el estado («Vigente», «Por aprobar» o «Rechazado» con su motivo) y quién lo pidió y quién lo aprobó. Si apruebas precios, arriba ves el panel «Precios bajo margen por aprobar» con los de todos los clientes.",
      acciones: [
        {
          boton: "Nuevo precio",
          hace: "Abre «Nuevo precio pactado»: producto, precio, si es por unidad o por kilo, desde, hasta (opcional) y nota. Al elegir el producto ves su precio de lista, su costo y el mínimo sin aprobación. Las vigencias de un mismo producto no se pueden cruzar: cierra antes el precio anterior. Si el precio queda bajo el mínimo, se guarda como «Por aprobar» y se avisa a gerencia. Solo aparece si tu rol registra precios por cliente.",
        },
        {
          boton: "Aprobar / «Rechazar»",
          hace: "Deciden un precio bajo el margen mínimo. Al rechazar pides una nota de al menos 5 letras, que se ve como motivo. Solo para quien aprueba precios bajo margen, y nunca quien lo registró. Si quien registra el precio ya tiene ese permiso, el precio queda vigente sin pasar por aprobación.",
        },
        {
          boton: "Cerrar",
          hace: "Pone el último día de un precio vigente sin fecha de fin. La fecha no puede ser anterior al inicio. Así puedes cargar un precio nuevo desde el día siguiente.",
        },
        { boton: "Filtro «Cliente»", hace: "Elige de qué cliente ves los precios. Sin cliente elegido la tabla queda vacía." },
      ],
      pasos: [
        "Elige al cliente en el filtro «Cliente» (o entra desde su Ficha de crédito).",
        "Si el producto ya tiene un precio sin fin, pulsa «Cerrar» y pon su último día.",
        "Pulsa «Nuevo precio» y elige el producto.",
        "Escribe el precio y revisa la lista, el costo y el margen que aparecen debajo.",
        "Pon desde cuándo rige (y hasta cuándo, si aplica) y pulsa «Guardar».",
        "Si quedó «Por aprobar», espera a que gerencia lo apruebe; hasta entonces el cliente paga el de lista.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se calcula el mínimo sin aprobación?",
          respuesta:
            "Es el costo promedio del producto (o su costo estándar si no hay stock) más el porcentaje de margen mínimo de la empresa, que por defecto es 10 %.",
        },
        {
          pregunta: "¿Por qué no puedo guardar un precio nuevo?",
          respuesta:
            "Seguramente choca con otro precio del mismo producto en esas fechas. Cierra el precio anterior el día antes de que empiece el nuevo.",
        },
      ],
      claves: ["precio pactado", "precio especial", "tarifa del cliente", "precio por cliente", "margen", "aprobar precio", "vigencia de precio"],
    },

    "B2B-04": {
      queHaces:
        "Atiendes los pedidos a crédito que no pasan el control: porque no caben en el disponible o porque el cliente tiene deuda vencida. Arriba está el panel «Pedidos a crédito por confirmar» con los pedidos del canal en borrador que aún no tienen excepción: número, cliente, monto, fecha de entrega y si cabe en el crédito o por qué no (y qué datos le faltan). Debajo está la bandeja de excepciones con el pedido, el cliente y su entrega, el motivo («Supera el límite» o «Deuda vencida») con la explicación, el monto y cuánto excede, quién la pidió y cuándo, y el estado: «Por aprobar», «Aprobada» (con hasta cuándo vale), «Rechazada», «Usada» o «Vencida». Una excepción la aprueba otra persona, vale 48 horas y solo para ese pedido.",
      acciones: [
        {
          boton: "Confirmar",
          hace: "En un pedido que cabe en el crédito, lo confirma y pasa a preparación. Se desactiva si al pedido le falta la dirección, la fecha, la franja, el método de pago o productos.",
        },
        {
          boton: "Pedir excepción",
          hace: "En un pedido que no cabe, pide la excepción con un motivo de al menos 10 letras. Se avisa a gerencia y administración. Solo aparece si tu rol puede pedir excepciones (por lo general vendedoras y supervisora de ventas). Un pedido no puede tener dos excepciones pendientes o aprobadas a la vez.",
        },
        {
          boton: "Aprobar / «Rechazar»",
          hace: "Deciden una excepción pendiente, con una nota (obligatoria al rechazar). Solo para quien aprueba excepciones (por lo general gerencia y administración). Quien la pidió no puede decidirla: verá «Lo aprueba otra persona». Quien la pidió recibe el aviso de la decisión.",
        },
        {
          boton: "Confirmar pedido",
          hace: "Aparece en una excepción aprobada cuyo pedido sigue en borrador. Confirma el pedido usando la excepción, que queda como «Usada».",
        },
        { boton: "Filtro «Estado»", hace: "Muestra solo las excepciones en un estado." },
      ],
      pasos: [
        "Revisa el panel «Pedidos a crédito por confirmar».",
        "Si el pedido cabe en el crédito, pulsa «Confirmar».",
        "Si no cabe, pulsa «Pedir excepción» y explica el motivo.",
        "Quien aprueba revisa la bandeja y pulsa «Aprobar» o «Rechazar».",
        "Con la excepción aprobada, pulsa «Confirmar pedido» antes de que venzan las 48 horas.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si la excepción vence sin usarse?",
          respuesta: "Queda «Vencida» y el pedido sigue retenido. Hay que pedir una nueva excepción.",
        },
        {
          pregunta: "¿Por qué no puedo aprobar mi propia excepción?",
          respuesta: "Por control: la excepción la decide siempre otra persona de gerencia o administración.",
        },
      ],
      claves: ["excepción de crédito", "pedido retenido", "sobregiro", "aprobar crédito", "deuda vencida", "supera el límite", "autorizar pedido"],
    },

    "B2B-05": {
      queHaces:
        "Programas los pedidos que un cliente repite siempre, como «Cuy de la semana (lunes y jueves)». Cada día, a la hora de la corrida (18:00 por defecto), se generan los pedidos de las plantillas que entregan dentro de su anticipación. Si la entrega cae en feriado se salta; si el crédito no alcanza, el pedido queda retenido. La tabla muestra la plantilla con su cliente y marca, cuándo entrega (días de la semana o cada cierto número de días) y en qué horario, los productos (con aviso «Producto inactivo»), la dirección, las próximas tres entregas y si se confirma sola o queda por confirmar, el resultado de la última corrida y el estado: «Activo», «Pausado» o «Terminado».",
      acciones: [
        {
          boton: "Nuevo pedido recurrente",
          hace: "Abre el formulario: cliente, dirección de entrega, nombre, frecuencia (días de la semana o cada cierto número de días, de 1 a 60), horario, con cuántos días de anticipación se genera (1 a 7), fechas de inicio y fin, la casilla de confirmación automática, los productos con cantidad e indicación de corte, y notas. Todos los productos deben ser de una sola marca: para otra marca crea otra plantilla. Solo aparece si tu rol programa pedidos recurrentes (por lo general vendedoras y supervisora de ventas).",
        },
        {
          boton: "Clic en una plantilla",
          hace: "Abre la plantilla para editarla. El cliente no se cambia. Solo si puedes programar pedidos recurrentes.",
        },
        { boton: "Pausar / «Reactivar»", hace: "Detiene o retoma la generación de pedidos de la plantilla." },
        {
          boton: "Terminar",
          hace: "Termina la plantilla con fecha de fin de hoy. No se puede reactivar: para volver a programar, crea una nueva.",
        },
        { boton: "Filtros «Cliente» y «Estado»", hace: "Muestran las plantillas de un cliente con crédito o en un estado." },
      ],
      pasos: [
        "Pulsa «Nuevo pedido recurrente» y elige al cliente; luego su dirección de entrega.",
        "Ponle un nombre y elige la frecuencia: marca los días o escribe cada cuántos días.",
        "Ajusta el horario, la anticipación y las fechas de inicio y fin.",
        "Agrega los productos con su cantidad e indicación de corte, todos de la misma marca.",
        "Decide si se confirma sola marcando la casilla, y pulsa «Guardar».",
        "Revisa las próximas entregas en la tabla o en Calendario de corridas.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si un producto se desactiva o pierde su precio?",
          respuesta:
            "En la corrida se omite ese producto y se anota en el pedido. Si todos los productos quedan fuera, la corrida sale como «Falló» y no se crea pedido.",
        },
        {
          pregunta: "Marqué la confirmación automática, ¿por qué quedó por confirmar?",
          respuesta:
            "Se confirma sola solo si el crédito alcanza y el pedido tiene todos sus datos (dirección, franja, método de pago). Si algo falla, queda en borrador para que la vendedora lo revise; el motivo se ve en la última corrida.",
        },
        {
          pregunta: "¿A qué precio se generan los pedidos?",
          respuesta: "Al precio vigente el día de la entrega: el pactado con el cliente si lo tiene, o el de la lista del canal.",
        },
      ],
      claves: ["pedido recurrente", "pedido fijo", "pedido programado", "suscripción", "pedido semanal", "plantilla de pedido", "pedido automático"],
    },

    "B2B-06": {
      queHaces:
        "Ves qué pedidos recurrentes se van a generar y qué pasó con los anteriores. Arriba se indica la hora de la corrida diaria (hora de Lima): corre una sola vez por plantilla y fecha de entrega, así que volver a correrla no duplica pedidos. El panel «Próximos 14 días» agrupa por día de corrida cada cliente con su plantilla y fecha de entrega, con avisos «Feriado: se salta», «Ya corrió» y «Por confirmar» (si no se confirma sola); el día de hoy va resaltado. Debajo, la tabla de corridas muestra cuándo corrió, la plantilla y el cliente, la entrega, el resultado («Pedido creado», «Confirmado», «Saltado», «Retenido por crédito» o «Falló», con su explicación) y el pedido generado con su total estimado.",
      acciones: [
        {
          boton: "Correr ahora",
          hace: "Ejecuta la corrida de hoy sin esperar la hora. Al terminar te dice cuántos pedidos se crearon, cuántos quedaron retenidos y cuántos se saltaron. Solo aparece si tu rol programa pedidos recurrentes.",
        },
        { boton: "Correr", hace: "En una plantilla del día de hoy que aún no corrió, ejecuta solo esa." },
        { boton: "Pedir excepción", hace: "En una corrida retenida por crédito, abre Excepciones de crédito para pedir la excepción del pedido." },
        { boton: "Filtro «Resultado»", hace: "Muestra solo las corridas con un resultado." },
      ],
      pasos: [
        "Revisa el panel «Próximos 14 días» para saber qué se va a generar.",
        "Fíjate en los avisos de feriado y en las plantillas que quedan por confirmar.",
        "Si necesitas adelantar la corrida de hoy, pulsa «Correr ahora».",
        "En la tabla, revisa los resultados; si alguno quedó «Retenido por crédito», pulsa «Pedir excepción».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa cuando una corrida queda retenida por crédito?",
          respuesta:
            "El pedido se crea en borrador, se avisa a la vendedora y se le manda un WhatsApp al cliente diciendo que su pedido quedó en espera por saldo vencido.",
        },
        {
          pregunta: "Si pulso «Correr ahora» dos veces, ¿se duplican los pedidos?",
          respuesta: "No. Cada plantilla corre una sola vez por fecha de entrega; la segunda vez no hay nada por correr.",
        },
      ],
      claves: ["corridas", "calendario de pedidos", "generación automática", "pedidos de mañana", "correr pedidos recurrentes", "resultado de corrida"],
    },

    "B2B-07": {
      queHaces:
        "Ves todo lo que un cliente compró a crédito, pagó y se le abonó, con el saldo después de cada movimiento. Eliges al cliente en el filtro «Cliente» (solo clientes con crédito) o entras desde su ficha. Arriba tienes las cifras «Saldo» (con lo que está en pedidos por facturar), «Vencido» con los días de atraso, «Línea de crédito» con su plazo y «Disponible». Si tiene promesas de pago, ves su monto, fecha, comprobante, nota, quién la registró y su estado. La tabla de movimientos muestra fecha, tipo («Comprobante», «Nota de crédito» o «Pago»), referencia, vencimiento, cargo, abono, saldo acumulado y la mora de cada comprobante (o «Pagado»).",
      acciones: [
        {
          boton: "Exportar a Excel",
          hace: "Descarga los movimientos del cliente (fecha, tipo, referencia, vence, cargo, abono, saldo y días de mora) en un archivo que se abre en Excel. Aparece al elegir un cliente.",
        },
        { boton: "Filtro «Cliente»", hace: "Elige de qué cliente ves el estado de cuenta." },
      ],
      pasos: [
        "Elige al cliente en el filtro «Cliente».",
        "Revisa el saldo, lo vencido y el disponible en las cifras.",
        "Recorre los movimientos para ver qué comprobantes siguen abiertos y con cuánta mora.",
        "Si el cliente lo pide, pulsa «Exportar a Excel» y envíaselo.",
      ],
      dudas: [
        {
          pregunta: "¿Qué comprobantes entran en el estado de cuenta?",
          respuesta:
            "Las facturas, boletas y notas de débito emitidas a crédito (no las anuladas), las notas de crédito que las rebajan y los cobros confirmados aplicados a ellas.",
        },
      ],
      claves: ["estado de cuenta", "cuenta corriente", "movimientos del cliente", "saldo del cliente", "extracto", "deuda del cliente"],
    },

    "B2B-08": {
      queHaces:
        "Ves el saldo por cobrar de los comprobantes a crédito repartido por días desde su vencimiento, ya descontados pagos y notas de crédito. Las cifras muestran «Cartera total», «Por vencer», «Vencido» (con su % de la cartera) y «Más de 30 días» (riesgo alto). El panel «Distribución» dibuja una barra de colores con el monto de cada tramo: «Por vencer», «1–15», «16–30», «31–60» y «Más de 60» días. La tabla tiene una columna por tramo, el total y una barrita por fila, ordenada de mayor a menor saldo.",
      acciones: [
        {
          boton: "Pestañas «Por cliente», «Por vendedora» y «Por marca»",
          hace: "Cambian cómo se agrupa la tabla.",
        },
        { boton: "Filtro «Vendedora»", hace: "Muestra solo la cartera de los clientes de una vendedora." },
        { boton: "Tarjeta «Vencido»", hace: "Abre Recordatorios y promesas." },
        { boton: "Clic en un cliente", hace: "En la pestaña «Por cliente», abre su Estado de cuenta." },
      ],
      pasos: [
        "Mira cuánto de la cartera está vencido y cuánto pasa de 30 días.",
        "Elige la pestaña según lo que quieras revisar: cliente, vendedora o marca.",
        "Si revisas a una vendedora, elígela en el filtro.",
        "Haz clic en un cliente para ver su estado de cuenta y decidir la cobranza.",
      ],
      claves: ["antigüedad de saldos", "cartera vencida", "cuentas por cobrar", "aging", "tramos de deuda", "morosidad"],
    },

    "B2B-09": {
      queHaces:
        "Sigues la cobranza. El cliente recibe un WhatsApp 3 días antes de que venza cada comprobante a crédito, el día que vence y a los 3 y 7 días de atraso; si ya pagó, el aviso se cancela solo. Las cifras muestran «Avisos enviados», «Por enviar hoy», «Promesas abiertas» (monto y cuántas) y «Promesas incumplidas». La pestaña «Recordatorios» lista fecha (y cuándo se envió), cliente con su comprobante y vencimiento, tipo de aviso, saldo y estado («Programado», «Enviado», «Cancelado» o «Falló»), con filtros «Estado» y «Cliente». La pestaña «Promesas de pago» lista la fecha en que paga, el cliente con su comprobante (o «Saldo general») y nota, el monto con el saldo del comprobante, quién la registró y el estado: «Abierta», «Cumplida», «Incumplida» o «Cancelada».",
      acciones: [
        {
          boton: "Enviar avisos de hoy",
          hace: "Programa los avisos de los comprobantes a crédito que aún no los tienen y envía los que tocan hasta hoy. Te dice cuántos se enviaron, cuántos se cancelaron porque ya pagaron y cuántos fallaron. Esto también ocurre solo cada día.",
        },
        {
          boton: "Revisar promesas",
          hace: "Marca como «Cumplida» la promesa cuyo comprobante ya está pagado (o, sin comprobante, si el cliente ya no tiene vencido) y como «Incumplida» la que pasó su fecha sin pago. También se hace solo cada día.",
        },
        {
          boton: "Promesa de pago",
          hace: "Abre el formulario: comprobante (trae su saldo como monto), fecha en que paga (no pasada), monto y nota. Una promesa no levanta el bloqueo del crédito.",
        },
        { boton: "Cancelar", hace: "Cancela una promesa abierta." },
      ],
      pasos: [
        "Revisa la cifra «Por enviar hoy» y pulsa «Enviar avisos de hoy» si hace falta.",
        "Cuando un cliente te diga cuándo paga, pulsa «Promesa de pago».",
        "Elige el comprobante, ajusta el monto y la fecha, y pulsa «Registrar».",
        "Pulsa «Revisar promesas» para actualizar las cumplidas e incumplidas.",
        "Llama primero a los clientes con promesas incumplidas.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo los botones de arriba?",
          respuesta: "Solo aparecen si tu rol gestiona la cobranza (por lo general administración). Los demás solo pueden consultar.",
        },
        {
          pregunta: "¿Por qué un aviso salió «Falló»?",
          respuesta: "El envío por WhatsApp dio un error. Revisa la conexión de WhatsApp de la empresa; el aviso no se vuelve a intentar solo.",
        },
      ],
      claves: ["cobranza", "recordatorio de pago", "aviso de vencimiento", "promesa de pago", "compromiso de pago", "WhatsApp de cobranza", "cobrar"],
    },

    ...pantallasB2b2,
  },
  preguntas: [
    {
      pregunta: "¿Cuándo pasa un pedido a crédito?",
      respuesta:
        "Cuando el saldo del cliente, más sus pedidos a crédito confirmados sin facturar, más el nuevo pedido, no superan su límite, y su deuda vencida no pasa los días de gracia. Si no, el pedido queda en borrador y se pide una excepción, que aprueba otra persona y vale 48 horas para ese pedido.",
    },
    {
      pregunta: "¿Qué precio paga un cliente empresarial?",
      respuesta:
        "Su precio pactado vigente para ese producto, si lo tiene. Si no, el de la lista del canal para su tipo de cliente. Un precio pactado bajo el margen mínimo no rige hasta que gerencia lo apruebe.",
    },
    {
      pregunta: "¿Cómo entra un cliente al portal?",
      respuesta:
        "Desde Accesos al portal se invita a una persona de la empresa con su nombre y correo; le llega un correo para crear su contraseña. El dueño de la cuenta puede después invitar a compradores y a contabilidad desde el propio portal.",
    },
    {
      pregunta: "¿Cuándo se bloquea y desbloquea el crédito?",
      respuesta:
        "Se bloquea a mano desde la ficha, o solo cuando la deuda vencida pasa los días de gracia si el bloqueo por mora es automático. El automático se levanta solo al pagar lo vencido; una promesa de pago no desbloquea.",
    },
    {
      pregunta: "¿Qué pasa con un reclamo del cliente?",
      respuesta:
        "Llega a Reclamos B2B con su foto si es de calidad o peso. Hay 48 horas para responder; luego se resuelve con nota de crédito, reposición o sin acción, o se rechaza con motivo. El cliente ve la respuesta en su portal.",
    },
  ],
};
