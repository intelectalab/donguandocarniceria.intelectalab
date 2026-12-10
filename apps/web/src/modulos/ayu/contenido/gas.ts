// Ayuda del módulo Gastos. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaGas: AyudaModulo = {
  modulo: "GAS",
  resumen:
    "Aquí se registra cada gasto desde el celular con la foto del comprobante, su categoría y su centro de costo. El gasto se envía a aprobación según su monto, se paga por tesorería o con la caja chica del local, y la contadora revisa los que no tienen comprobante válido.",
  pantallas: {
    "GAS-01": {
      queHaces:
        "Registras un gasto nuevo, pensado para hacerlo desde el celular. Tomas la foto del comprobante, eliges la categoría y el tipo de comprobante, escribes la serie, el número, la fecha y el proveedor, los montos y a qué se imputa (local, centro de costo y marca). Lo que pide cada categoría (vehículo, galones, repartidor, ruta o campaña) aparece solo. Si abres un borrador o un gasto rechazado tuyo, la pantalla sirve para corregirlo y volver a enviarlo; un gasto ya enviado, aprobado o pagado no se cambia aquí.",
      acciones: [
        {
          boton: "Foto del comprobante / «Tomar o elegir la foto»",
          hace: "Abre la cámara o la galería. La foto es obligatoria para enviar el gasto a aprobación, salvo que elijas «Sin comprobante».",
        },
        {
          boton: "Categoría",
          hace: "Elige la categoría (las ves con su grupo). Al elegirla se ponen solos el centro de costo y el comprobante habitual de esa categoría, y aparecen los datos que exige: vehículo, galones del vale, repartidor o trabajador, proveedor o campaña.",
        },
        {
          boton: "RUC del proveedor",
          hace: "Al escribir los 11 dígitos se busca el proveedor. Si está en el maestro de Compras, la razón social se llena sola y no se cambia; si no, la escribes tú. La factura y el recibo por honorarios exigen RUC, razón social, serie y número.",
        },
        {
          boton: "«IGV 18 % del total»",
          hace: "Solo en factura: calcula el IGV a partir del total. En los demás comprobantes el IGV queda en cero y el total va completo.",
        },
        {
          boton: "Se paga: «Por pagar (tesorería)» o «Con caja chica»",
          hace: "«Con caja chica» solo aparece si el local tiene un fondo activo, y muestra el máximo por gasto. Si el total pasa ese máximo o el saldo del fondo, no se acepta: regístralo «por pagar».",
        },
        {
          boton: "Guardar borrador",
          hace: "Guarda el gasto sin enviarlo. Lo encuentras en Mis gastos para terminarlo después.",
        },
        {
          boton: "Enviar a aprobación",
          hace: "Guarda y envía el gasto. El nivel que debe aprobarlo sale del monto en soles. Al terminar te lleva a Mis gastos con la ficha del gasto abierta.",
        },
      ],
      pasos: [
        "Toma la foto del comprobante.",
        "Elige la categoría y revisa el tipo de comprobante que se puso solo.",
        "Escribe la serie, el número y la fecha. Si es factura o recibo por honorarios, escribe el RUC del proveedor.",
        "Escribe el total en soles o dólares; en factura pon el IGV o pulsa «IGV 18 % del total».",
        "Elige si se paga por tesorería o con caja chica.",
        "Escribe la descripción, revisa el local, el centro de costo y la marca, y llena lo que pida la categoría.",
        "Pulsa «Enviar a aprobación» (o «Guardar borrador» si aún te falta algo).",
      ],
      dudas: [
        {
          pregunta: "¿Puedo registrar un gasto sin comprobante?",
          respuesta:
            "Sí. Elige «Sin comprobante», «Recibo simple» o «Planilla de movilidad». Se acepta, pero queda marcado como sin comprobante válido para la contadora y no da crédito fiscal.",
        },
        {
          pregunta: "¿Por qué no me deja guardar el gasto?",
          respuesta:
            "Revisa el aviso rojo de arriba. Suele faltar la descripción, la categoría o el centro de costo, o algo que exige la categoría. Tampoco se acepta una fecha futura, una fecha de un mes ya cerrado, un local fuera de tu alcance, ni un comprobante del mismo proveedor que ya está registrado en otro gasto no anulado.",
        },
        {
          pregunta: "¿Qué pasa si el gasto es en dólares?",
          respuesta:
            "Elige «Dólares» en Moneda. Se convierte a soles con el tipo de cambio de venta de la fecha del comprobante, y el monto en soles es el que decide quién lo aprueba.",
        },
      ],
      claves: ["nuevo gasto", "registrar gasto", "foto del comprobante", "factura de gasto", "boleta", "RUC", "combustible"],
    },

    "GAS-02": {
      queHaces:
        "Ves tus gastos con su estado (Borrador, Enviado, Aprobado, Rechazado, Pagado o Anulado) y, si corresponde, la marca de la contadora («Sin comprobante válido» u «Observado»). Arriba tienes las cifras de la vista: cuántos gastos hay, el monto de la página y cuántos tienes por corregir. Al abrir un gasto ves su ficha con el detalle, la foto del comprobante, el reparto si lo tiene, el historial y los botones que te tocan según el estado.",
      acciones: [
        { boton: "Registrar gasto", hace: "Abre la pantalla para registrar un gasto nuevo. Solo aparece si tu rol registra gastos." },
        {
          boton: "Pestañas «Mis gastos» y «Todos»",
          hace: "«Todos» aparece solo si tu rol ve los gastos de otros (aprobadores, contadora o administración) y muestra todos los gastos dentro de tu alcance.",
        },
        {
          boton: "Filtro «Estado» y buscador",
          hace: "Filtra por estado. El buscador encuentra por número, descripción o proveedor.",
        },
        {
          boton: "«Corregir y reenviar» / «Enviar a aprobación»",
          hace: "En un borrador o un rechazado tuyo: el primero abre el formulario para corregirlo; el segundo lo envía tal como está. Un gasto rechazado muestra arriba el motivo del rechazo.",
        },
        {
          boton: "Corregir lo observado",
          hace: "Aparece cuando la contadora te pide corregir. Cambias el tipo de comprobante, la serie, el número, el RUC, la razón social o la foto, y pulsas «Enviar corrección». Los montos, la categoría y el centro de costo no cambian.",
        },
        {
          boton: "Repartir",
          hace: "Abre Reparto entre centros de costo para dividir el gasto. Solo antes de que se apruebe.",
        },
        {
          boton: "Anular",
          hace: "Pide un motivo. Tu propio gasto lo anulas mientras no esté aprobado; uno aprobado lo anula administración o gerencia. Un gasto no se borra, queda anulado.",
        },
      ],
      pasos: [
        "Mira la cifra «Por corregir»: son tus gastos rechazados u observados.",
        "Usa el filtro «Estado» o el buscador para encontrar un gasto.",
        "Haz clic en el gasto para abrir su ficha y leer el motivo del rechazo o la observación.",
        "Corrige con «Corregir y reenviar» (si fue rechazado) o «Corregir lo observado» (si lo pidió la contadora).",
        "Revisa el historial al pie de la ficha para ver quién hizo qué y cuándo.",
      ],
      dudas: [
        {
          pregunta: "¿Qué diferencia hay entre «Rechazado» y «Observado»?",
          respuesta:
            "Rechazado lo decide quien aprueba: el gasto vuelve a ti para corregirlo y reenviarlo. Observado lo marca la contadora: el gasto sigue su camino, pero te pide corregir los datos del comprobante.",
        },
        {
          pregunta: "¿Puedo anular un gasto ya pagado?",
          respuesta:
            "Si se pagó por tesorería, primero administración revierte el pago en Gastos por pagar y pagados, y luego se anula. Si fue de caja chica, se anula solo mientras su rendición siga abierta.",
        },
      ],
      claves: ["mis gastos", "estado del gasto", "gasto rechazado", "corregir gasto", "anular gasto", "historial"],
    },

    "GAS-03": {
      queHaces:
        "Ves los gastos enviados que te toca aprobar según tu nivel (jefe de área, administración o gerencia). Los más antiguos van primero. Arriba tienes cuántos hay por aprobar y su monto total. Nunca ves aquí tus propios gastos: un gasto siempre lo decide otra persona. Si tu rol no aprueba gastos, la pantalla te lo dice.",
      acciones: [
        { boton: "Buscador", hace: "Encuentra por número, descripción o quién lo registró." },
        {
          boton: "Clic en un gasto",
          hace: "Abre su ficha con la foto del comprobante, los montos, la categoría, el centro de costo, el reparto si lo tiene y el historial.",
        },
        {
          boton: "Aprobar",
          hace: "Pide confirmar y deja un comentario opcional. Si el gasto es de caja chica, queda pagado con el fondo y entra a su rendición. Si es de una categoría de reparto, entra a los costos de Delivery sin IGV. Quien lo registró recibe un aviso.",
        },
        {
          boton: "Rechazar",
          hace: "Pide escribir qué hay que corregir (al menos 5 caracteres). El gasto vuelve a quien lo registró con ese motivo y le llega un aviso.",
        },
      ],
      pasos: [
        "Revisa la cifra «Por aprobar».",
        "Haz clic en el gasto más antiguo para abrir su ficha.",
        "Mira la foto del comprobante y compara el monto, la fecha y el proveedor.",
        "Revisa la categoría y el centro de costo.",
        "Pulsa «Aprobar» (con comentario si quieres) o «Rechazar» explicando qué hay que corregir.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo aprobar un gasto que veo?",
          respuesta:
            "El gasto pide un nivel más alto que el tuyo (el nivel sale del monto y de las Reglas de aprobación), o el reparto entre centros de costo no suma el 100 %, o la fecha del gasto cae en un mes ya cerrado.",
        },
        {
          pregunta: "¿Por qué no aparecen mis gastos en la bandeja?",
          respuesta: "Nadie aprueba su propio gasto. Tus gastos los aprueba otra persona con el nivel necesario.",
        },
      ],
      claves: ["aprobar gasto", "rechazar gasto", "bandeja", "pendientes de aprobación", "jefe de área", "gerencia"],
    },

    "GAS-04": {
      queHaces:
        "Ves los gastos aprobados que falta pagar y los ya pagados, con el monto total de cada grupo arriba. Los gastos de caja chica no salen aquí: se pagan con el fondo y se reponen con la rendición. Un recibo por honorarios con retención se paga por el total menos la retención. La pantalla la ven administración, gerencia y contabilidad; registrar o revertir pagos lo hace administración.",
      acciones: [
        {
          boton: "Pestañas «Por pagar» y «Pagados»",
          hace: "«Por pagar» muestra los aprobados, los más antiguos primero, con su fecha de aprobación. «Pagados» muestra la fecha de pago y el número de operación, y tiene el filtro «Desde».",
        },
        { boton: "Buscador", hace: "Encuentra por número, proveedor o descripción." },
        {
          boton: "Registrar pago",
          hace: "En la ficha de un gasto aprobado: eliges la cuenta de Caja y bancos de donde sale (banco, billetera o caja), el «N.º de operación» y la fecha, y pulsas «Confirmar pago». Un pago por banco o billetera exige el número de operación. Quien registró el gasto recibe un aviso.",
        },
        {
          boton: "Revertir pago",
          hace: "En un gasto pagado por tesorería: pide el motivo y deja el gasto otra vez por pagar. Es el paso previo para anular un gasto pagado.",
        },
      ],
      pasos: [
        "Abre la pestaña «Por pagar».",
        "Haz clic en el gasto para abrir su ficha y revisa el monto a pagar.",
        "Pulsa «Registrar pago».",
        "Elige la cuenta, escribe el número de operación y la fecha.",
        "Pulsa «Confirmar pago». El gasto pasa a «Pagados».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece la caja chica entre las cuentas?",
          respuesta:
            "Los gastos por tesorería no se pagan desde una caja chica, la caja del repartidor ni una pasarela. Elige un banco, una billetera o una caja.",
        },
        {
          pregunta: "Pagué un gasto por error, ¿qué hago?",
          respuesta: "Abre el gasto en «Pagados» y pulsa «Revertir pago» con el motivo. Vuelve a «Por pagar».",
        },
      ],
      claves: ["pagar gasto", "tesorería", "cuentas por pagar", "número de operación", "revertir pago", "retención"],
    },

    "GAS-05": {
      queHaces:
        "Ves las categorías de gasto con su grupo, área, costo de reparto, lo que exigen al registrar, el comprobante habitual, el centro de costo por defecto y su estado. La categoría decide qué datos pide el registro y, si es de reparto, a qué costo de Delivery va el gasto al aprobarse. Si tu rol solo ve las categorías, un aviso te dice que las cambia administración.",
      acciones: [
        { boton: "Categoría", hace: "Abre el formulario para crear una categoría. Solo aparece si tu rol puede cambiar categorías." },
        { boton: "Buscador", hace: "Encuentra por código, nombre o grupo." },
        {
          boton: "Clic en una categoría",
          hace: "Abre el formulario para editarla (solo si puedes cambiarlas). Si ya tiene gastos, los cambios valen para los gastos nuevos.",
        },
        {
          boton: "Formulario de la categoría",
          hace: "Pide código (en mayúsculas, sin espacios, único), nombre, grupo, área por defecto, centro de costo por defecto y comprobante habitual. Si el grupo es Reparto, pide también el tipo de costo de reparto.",
        },
        {
          boton: "«Qué exige al registrar»",
          hace: "Marca si el gasto debe llevar vehículo, galones del vale, repartidor o trabajador, proveedor o campaña de publicidad.",
        },
        { boton: "Estado «Activa» / «Inactiva»", hace: "Una categoría inactiva ya no aparece al registrar gastos." },
      ],
      pasos: [
        "Pulsa «Categoría» para crear una, o haz clic en una existente para editarla.",
        "Escribe el código y el nombre.",
        "Elige el grupo y el área. Si el grupo es Reparto, elige el tipo de costo de reparto.",
        "Elige el centro de costo por defecto y el comprobante habitual.",
        "Marca lo que exige al registrar y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Para qué sirve el tipo de costo de reparto?",
          respuesta:
            "Cuando se aprueba un gasto de una categoría de Reparto, entra a los costos de Delivery como ese tipo de costo (combustible, peaje, mantenimiento…), sin IGV y con su vehículo, ruta, repartidor y galones.",
        },
      ],
      claves: ["categorías de gasto", "tipo de gasto", "grupo de gasto", "centro de costo por defecto", "configurar gastos"],
    },

    "GAS-06": {
      queHaces:
        "Ves las reglas que deciden quién aprueba cada gasto: un rango de monto en soles, el nivel que aprueba (jefe de área, administración o gerencia), para qué gastos vale (todos, una categoría o un local), una nota y su estado. Una regla para una categoría o un local manda sobre la general. Si no hay reglas, se usan los topes de S/ 300 y S/ 2000.",
      acciones: [
        { boton: "Regla", hace: "Abre el formulario para crear una regla. Solo aparece si tu rol puede cambiar la configuración de gastos." },
        { boton: "Clic en una regla", hace: "La abre para editarla (solo si puedes cambiarlas)." },
        {
          boton: "Formulario de la regla",
          hace: "Pide «Desde (S/)», «Hasta (S/)» (vacío es sin tope), el nivel que aprueba y, si quieres, «Solo para la categoría» y «Solo para el local». El monto hasta no puede ser menor que el desde.",
        },
        {
          boton: "Estado «Activa» / «Inactiva»",
          hace: "Las reglas activas del mismo alcance no pueden cruzar sus rangos; si se cruzan, te dice con cuál.",
        },
      ],
      pasos: [
        "Pulsa «Regla».",
        "Escribe el rango de monto en soles.",
        "Elige el nivel que aprueba.",
        "Si la regla es solo para una categoría o un local, elígelo; si no, déjalo en «Todas» o «Todos».",
        "Pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Qué regla manda si hay varias?",
          respuesta:
            "La más específica: primero la que es de categoría y local, luego la de categoría, luego la de local y al final la general. Entre iguales, la de nivel más alto. El nivel se vuelve a revisar al aprobar, por si la regla cambió después del envío.",
        },
      ],
      claves: ["reglas de aprobación", "niveles de aprobación", "topes", "monto máximo", "quién aprueba"],
    },

    "GAS-07": {
      queHaces:
        "Ves los fondos de caja chica, uno por local, cada uno en una tarjeta con su saldo, una barra de cuánto se usó, el responsable, el máximo por gasto, lo gastado sin reponer, lo rendido por reponer y la cuenta. Arriba tienes el saldo de todos los fondos, lo gastado sin reponer y los días sin rendir del gasto más antiguo. Administración ve todos los fondos; el responsable ve solo el suyo.",
      acciones: [
        { boton: "Fondo", hace: "Abre el formulario para crear un fondo. Solo aparece para administración." },
        {
          boton: "Botón de la rendición abierta",
          hace: "Muestra el número y el total de la rendición abierta del fondo y la abre en Rendición de caja chica.",
        },
        {
          boton: "Editar",
          hace: "Cambia el responsable, el monto del fondo, el máximo por gasto, la cuenta o el estado. El local no se cambia.",
        },
        {
          boton: "Formulario del fondo",
          hace: "Pide local, responsable, «Monto del fondo (S/)», «Máximo por gasto (S/)» y la cuenta de caja chica (opcional). El máximo por gasto no pasa el monto del fondo y cada local tiene un solo fondo activo.",
        },
      ],
      pasos: [
        "Pulsa «Fondo» (o «Editar» en una tarjeta).",
        "Elige el local y el responsable que custodia el efectivo.",
        "Escribe el monto del fondo y el máximo por gasto.",
        "Elige la cuenta de caja chica si la tienes y pulsa «Guardar».",
        "Revisa las tarjetas: si un fondo pasa de 7 días sin rendir, verás el aviso en amarillo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo desactivar un fondo o bajar su monto?",
          respuesta:
            "Un fondo con gastos sin reponer no se desactiva: primero envía y repone la rendición. Tampoco puede quedar por debajo de lo ya gastado sin reponer.",
        },
        {
          pregunta: "¿Qué significa el aviso de que el responsable no tiene acceso?",
          respuesta:
            "Esa persona no tiene acceso a Gastos y no puede ver el fondo ni enviar la rendición. Dale acceso en Seguridad o envía tú la rendición.",
        },
      ],
      claves: ["caja chica", "fondo fijo", "saldo de caja chica", "responsable del fondo", "efectivo del local"],
    },

    "GAS-08": {
      queHaces:
        "Ves las rendiciones de caja chica: cada una junta los gastos pagados con el fondo de un local. La lista muestra el número, el local, el periodo, el total de gastos, la reposición y el estado (Abierta, Enviada, Aprobada, Repuesta o Devuelta), con las cifras de rendiciones por aprobar y por reponer arriba. Al abrir una ves su seguimiento (enviada, aprobada, repuesta), el saldo del fondo y la tabla de sus gastos.",
      acciones: [
        { boton: "Filtro «Estado» y buscador", hace: "Filtra por estado y encuentra por número o local." },
        {
          boton: "Enviar rendición",
          hace: "La envía el responsable del fondo o administración. Necesita al menos un gasto aprobado. Los gastos que aún no están aprobados pasan a la siguiente rendición.",
        },
        {
          boton: "Aprobar",
          hace: "Lo hace administración. Quien envió la rendición no puede aprobarla: lo hace otra persona.",
        },
        {
          boton: "Devolver",
          hace: "Administración la devuelve escribiendo qué hay que corregir. Sus gastos vuelven a la rendición abierta del fondo.",
        },
        {
          boton: "Registrar reposición",
          hace: "En una rendición aprobada: eliges la cuenta de donde sale el dinero y pulsas «Confirmar reposición». No puede salir de la misma caja chica. El fondo vuelve a su monto.",
        },
        { boton: "Clic en un gasto de la rendición", hace: "Abre la ficha del gasto con su foto y su historial." },
      ],
      pasos: [
        "Abre la rendición abierta de tu fondo (también desde Caja chica).",
        "Revisa los gastos y el total rendido.",
        "Pulsa «Enviar rendición» y confirma.",
        "Administración la revisa: pulsa «Aprobar» o «Devolver» con el motivo.",
        "Con la rendición aprobada, administración pulsa «Registrar reposición», elige la cuenta y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el botón «Enviar rendición» está apagado?",
          respuesta: "La rendición todavía no tiene ningún gasto aprobado. Se envía cuando tiene al menos uno.",
        },
        {
          pregunta: "Me devolvieron la rendición, ¿qué hago?",
          respuesta:
            "Lee el motivo en el aviso rojo. Los gastos volvieron a la rendición abierta del fondo: corrige lo que pidieron y envíala de nuevo desde ahí.",
        },
      ],
      claves: ["rendición", "reponer caja chica", "reposición", "rendir gastos", "devolver rendición"],
    },

    "GAS-09": {
      queHaces:
        "Es la bandeja de contabilidad. En «Por revisar» ves los gastos sin comprobante válido que aún no confirmas y los observados que esperan corrección; en «Revisados», los que ya revisaste en los últimos 120 días. Cada gasto muestra su origen (registro, caja chica o ruta de reparto) y la observación. Desde aquí también traes los gastos de ruta ya liquidados en Delivery.",
      acciones: [
        {
          boton: "«Traer N gastos de ruta»",
          hace: "Trae a Gastos los gastos del repartidor de las rutas ya liquidadas en Delivery. Entran aprobados: pagados si salieron del efectivo de la ruta, o por pagar si el repartidor puso su dinero. No duplican el costo de reparto. Los de un mes cerrado quedan fuera.",
        },
        { boton: "Pestañas «Por revisar» y «Revisados»", hace: "Cambian el grupo de gastos y las cifras de arriba." },
        { boton: "Comprobante válido", hace: "En la ficha, confirma que el comprobante sirve para la contabilidad. Un gasto «Sin comprobante» no puede quedar como válido." },
        { boton: "Confirmar sin comprobante válido", hace: "Confirma que el gasto queda sin comprobante válido y lo pasa a «Revisados»." },
        {
          boton: "Pedir corrección",
          hace: "Pide escribir qué hay que corregir. El gasto queda «Observado» y quien lo registró recibe un aviso para corregir los datos del comprobante.",
        },
      ],
      pasos: [
        "Si el botón dice «Traer N gastos de ruta», púlsalo y confirma.",
        "En «Por revisar», haz clic en un gasto para ver su ficha y la foto del comprobante.",
        "Decide: «Comprobante válido», «Confirmar sin comprobante válido» o «Pedir corrección».",
        "Revisa en «Revisados» lo que ya clasificaste.",
      ],
      dudas: [
        {
          pregunta: "¿Qué gastos llegan a esta bandeja?",
          respuesta:
            "Los registrados con «Sin comprobante», «Recibo simple» o «Planilla de movilidad», los gastos traídos de las rutas y los que tú observaste. Un observado sale de la bandeja cuando lo vuelves a clasificar.",
        },
      ],
      claves: ["contadora", "contabilidad", "comprobante válido", "observar gasto", "gastos de ruta", "sin comprobante"],
    },

    "GAS-10": {
      queHaces:
        "Divides un gasto compartido entre varios centros de costo, marcas y canales por porcentaje. Primero eliges el gasto de una lista de gastos aún sin aprobar (borrador, enviado o rechazado), que muestra si ya está repartido. Luego armas las partes: cada línea lleva centro de costo, marca, canal opcional y porcentaje, y ves el monto de cada parte y la suma. Al aprobarse el gasto, el reporte cuenta cada parte en su centro de costo, marca y canal.",
      acciones: [
        {
          boton: "«Todos los que veo» / «Mis gastos»",
          hace: "Aparecen si apruebas gastos o eres la contadora: cambian entre todos los gastos sin aprobar a tu alcance y solo los tuyos.",
        },
        { boton: "Línea", hace: "Agrega una parte al reparto (hasta 30)." },
        { boton: "Quitar línea", hace: "Borra una parte. El reparto siempre tiene al menos dos líneas." },
        {
          boton: "Guardar reparto",
          hace: "Se activa cuando la suma da 100 % y cada línea tiene centro de costo, marca y un porcentaje mayor que cero. La última parte absorbe el redondeo para que cuadre con el total. Al guardar te lleva a la ficha del gasto en Mis gastos.",
        },
        { boton: "Quitar reparto", hace: "Deja el gasto sin reparto, todo en su centro de costo." },
        { boton: "Elegir otro gasto", hace: "Vuelve a la lista de gastos." },
      ],
      pasos: [
        "Haz clic en el gasto que quieres repartir (también puedes llegar con «Repartir» desde su ficha).",
        "Revisa las dos líneas que vienen al 50 % y elige el centro de costo y la marca de cada una.",
        "Ajusta los porcentajes o agrega líneas hasta que la suma diga 100 %.",
        "Elige el canal si la parte es de un canal de venta.",
        "Pulsa «Guardar reparto».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo repartir este gasto?",
          respuesta:
            "Ya está aprobado, pagado o anulado: el reparto se define antes de aprobar. Además solo lo define quien registró el gasto, quien aprueba gastos o la contadora.",
        },
        {
          pregunta: "¿Puedo poner dos líneas iguales?",
          respuesta: "No. Dos líneas con el mismo centro de costo, marca y canal se deben juntar en una.",
        },
      ],
      claves: ["reparto", "dividir gasto", "prorrateo", "centros de costo", "porcentaje por marca", "gasto compartido"],
    },

    "GAS-11": {
      queHaces:
        "Ves el reporte de los gastos aprobados y pagados en soles de un periodo. Arriba tienes el total del periodo, el porcentaje sin comprobante válido, los gastos por aprobar y los días de caja chica sin rendir. Debajo, una tabla agrupada (por categoría o lo que elijas) con número de gastos, total, porcentaje del total y monto sin comprobante válido; las barras por mes, y la mediana del tiempo de aprobación por nivel. Si un gasto está repartido, cada parte cuenta en su centro de costo, marca y canal. Lo ven gerencia, administración y contabilidad.",
      acciones: [
        { boton: "Filtros «Desde» y «Hasta»", hace: "Eligen el periodo. Empiezan en el primer día del mes y hoy." },
        {
          boton: "Agrupar por",
          hace: "Cambia cómo se agrupa la tabla: por categoría (lo normal), grupo, centro de costo, local, marca, canal o mes.",
        },
        { boton: "Filtros «Local» y «Categoría»", hace: "Limitan el reporte a un local o a una categoría." },
        {
          boton: "Exportar a Excel",
          hace: "Descarga un Excel con el detalle del periodo y los filtros puestos: una fila por gasto, o por parte si el gasto está repartido.",
        },
      ],
      pasos: [
        "Elige el periodo con «Desde» y «Hasta».",
        "Si quieres, filtra por local o categoría.",
        "Elige cómo agrupar en «Agrupar por».",
        "Revisa las cifras de arriba, la tabla, las barras por mes y el tiempo de aprobación.",
        "Pulsa «Exportar a Excel» para llevarte el detalle.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un gasto no sale en el reporte?",
          respuesta:
            "El reporte solo cuenta gastos aprobados o pagados con fecha dentro del periodo. Los borradores, enviados, rechazados y anulados no entran; los enviados se ven en la cifra «Por aprobar».",
        },
      ],
      claves: ["reporte de gastos", "gastos del mes", "gastos por categoría", "exportar gastos", "Excel", "indicadores de gastos"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué camino sigue un gasto?",
      respuesta:
        "Se registra (Borrador), se envía a aprobación (Enviado) y quien tiene el nivel lo aprueba (Aprobado) o lo rechaza (Rechazado, vuelve para corregir). Un aprobado por tesorería se paga en Gastos por pagar y pagados (Pagado); uno de caja chica queda pagado al aprobarse y se repone con la rendición. En cualquier momento se puede anular con motivo, según las reglas de cada estado.",
    },
    {
      pregunta: "¿Quién aprueba cada gasto?",
      respuesta:
        "Depende del monto en soles y de las Reglas de aprobación: nivel 1 (jefe de área), nivel 2 (administración) o nivel 3 (gerencia). Sin reglas, hasta S/ 300 aprueba el nivel 1, hasta S/ 2000 el nivel 2 y más arriba el nivel 3. Nadie aprueba su propio gasto.",
    },
    {
      pregunta: "¿Cuándo uso la caja chica y cuándo «por pagar»?",
      respuesta:
        "Usa caja chica para gastos pequeños pagados con el efectivo del fondo del local, hasta su máximo por gasto y su saldo disponible. Lo demás va «por pagar» y lo paga administración desde un banco, una billetera o una caja.",
    },
    {
      pregunta: "¿Qué pasa con los gastos sin comprobante válido?",
      respuesta:
        "Se aceptan, pero quedan marcados para la contadora y no dan crédito fiscal. Ella confirma si el comprobante es válido o no, o pide corregirlo; en el reporte ves cuánto del total no tiene comprobante válido.",
    },
  ],
};
