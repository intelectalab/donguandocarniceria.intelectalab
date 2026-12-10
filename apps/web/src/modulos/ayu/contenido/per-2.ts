// Ayuda del módulo Personal, segunda parte: de Adelantos a Intercambio con Ayni HR.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/per.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasPer2: Record<string, AyudaPantalla> = {
  "PER-09": {
    queHaces:
      "Pides y controlas los adelantos de sueldo. Arriba tienes «Por aprobar», «Por pagar» (aprobados), «Abiertos» (aún no descontados) y «Monto abierto». La tabla muestra trabajador con el número del adelanto y la fecha, el monto con su tope, el motivo (y la nota de quien decidió), en qué mes se descuenta, quién aprobó y, si se pagó, la fecha, la cuenta y el número de operación, y el estado: Por aprobar, Por pagar, Rechazado, «Pagado · por descontar», Descontado o Anulado. Se filtra por estado. El adelanto no puede pasar del 30 % de la remuneración mensual (o el porcentaje que tenga configurado la empresa), cada persona tiene uno abierto a la vez, lo aprueba alguien distinto de quien lo pide y se descuenta en el pago del período elegido. Cada persona ve los suyos; RR. HH. y Gerencia ven todos.",
    acciones: [
      {
        boton: "Pedir adelanto",
        hace: "Pide monto, mes en que se descuenta (este mes o los dos siguientes) y motivo. Quien administra el personal puede pedirlo para otra persona. No se acepta si pasa el tope o si la persona ya tiene un adelanto por aprobar, por pagar o pagado sin descontar. Avisa a RR. HH. que hay un adelanto por aprobar.",
      },
      {
        boton: "Aprobar / Rechazar",
        hace: "Para quien aprueba adelantos, nunca sobre el suyo ni sobre uno que pidió. Al rechazar pide una nota. Aprobado, queda «Por pagar».",
      },
      {
        boton: "Pagar",
        hace: "Para quien aprueba pagos al personal, en adelantos aprobados. Pide la cuenta de salida y el número de operación; queda «Pagado · por descontar».",
      },
      {
        boton: "Anular",
        hace: "Aparece en adelantos por aprobar y por pagar, pero hoy solo se puede anular uno que aún no se aprueba; en uno aprobado el sistema lo rechaza. Lo anula quien lo pidió o quien aprueba adelantos.",
      },
      { boton: "Filtro «Estado»", hace: "Muestra solo los adelantos de ese estado." },
    ],
    pasos: [
      "Pulsa «Pedir adelanto».",
      "Escribe el monto, sin pasar el tope que aparece abajo del formulario.",
      "Elige en qué mes se descuenta y escribe el motivo.",
      "Pulsa «Pedir»: queda por aprobar.",
      "Cuando esté aprobado, tesorería lo paga con «Pagar» indicando cuenta y número de operación.",
    ],
    dudas: [
      {
        pregunta: "¿Cuándo se descuenta el adelanto?",
        respuesta:
          "En la liquidación del período que elegiste en Pagos al personal. Si el neto del mes no alcanza, lo que falta queda para el mes siguiente. Al pagarse la liquidación, el adelanto pasa a «Descontado». Ojo: se descuenta aunque todavía no se haya pagado, si ya estaba aprobado.",
      },
      {
        pregunta: "¿Por qué no me deja pedir otro adelanto?",
        respuesta: "Porque tienes uno abierto (por aprobar, por pagar o pagado sin descontar). Se descuenta primero y luego puedes pedir otro.",
      },
    ],
    claves: ["adelanto de sueldo", "préstamo al trabajador", "anticipo", "vale", "descuento", "tope de adelanto"],
  },

  "PER-10": {
    queHaces:
      "Defines los planes de comisión de las vendedoras y de bono de los repartidores. La tabla muestra el plan (nombre, código y tipo: «Comisión sobre lo cobrado» o «Bono por entrega»), a qué aplica (marca o todas, y canal o todos los canales), el monto (el porcentaje de lo cobrado sin IGV, los tramos por lo cobrado en el mes, o el monto por entrega), el castigo por alerta grave, la vigencia, cuántos registros ha generado y su estado. La comisión se calcula sobre lo cobrado sin IGV y se reversa si el cobro se anula; el bono se paga por pedido de delivery entregado. Para cada cobro o entrega se usa el plan vigente más específico: primero el de marca y canal, luego solo marca, luego solo canal y al final el general.",
    acciones: [
      {
        boton: "Plan",
        hace: "Abre «Nuevo plan»: código (único), tipo, nombre, marca, canal, porcentaje (o monto por entrega), castigo por alerta grave (hasta 50 %), vigente desde, hasta, estado y, en comisión, tramos opcionales «Desde (S/)» y «%». Solo para quien maneja las comisiones.",
      },
      {
        boton: "Editar",
        hace: "Si el plan ya generó registros, solo puedes cambiar el nombre, la fecha «Hasta», el castigo y el estado; los montos, el tipo, la marca, el canal y el inicio quedan fijos. Para cambiar montos, cierra el plan con «Hasta» y crea otro.",
      },
      { boton: "Tramo", hace: "Agrega un tramo: desde cuánto cobrado en el mes rige un porcentaje. Si hay tramos, el tramo manda sobre el porcentaje." },
    ],
    pasos: [
      "Pulsa «Plan».",
      "Escribe el código y el nombre y elige el tipo: comisión sobre cobrado o bono por entrega.",
      "Elige la marca y el canal, o déjalos en «Todas» y «Todos».",
      "Escribe el porcentaje (o los tramos) o el monto por entrega.",
      "Pon el castigo por alerta grave y la vigencia, y pulsa «Guardar».",
    ],
    dudas: [
      {
        pregunta: "¿Cómo funcionan los tramos?",
        respuesta:
          "Se suma lo cobrado sin IGV de la persona en el período con ese plan; cada cobro nuevo toma el porcentaje del tramo más alto que ya alcanzó. Los cobros anteriores no se recalculan.",
      },
      {
        pregunta: "¿Qué es el castigo por alerta grave?",
        respuesta:
          "Al liquidar, por cada alerta grave del mes cerrada con llamada de atención verbal o escrita se descuenta ese porcentaje de la comisión neta, hasta un máximo de 50 %. Se usa el castigo del plan general de comisión (sin marca ni canal).",
      },
    ],
    claves: ["comisiones", "plan de comisión", "bono por entrega", "tramos", "porcentaje de venta", "incentivos", "repartidor"],
  },

  "PER-11": {
    queHaces:
      "Ves las comisiones y bonos de un período (mes). Junto al mes ves si está «Abierto · cierra el …» o «Cerrado el …»: las comisiones de un mes cierran el día 5 del mes siguiente (o el día configurado). Arriba tienes «Comisión neta» (con los registros y el porcentaje sobre lo cobrado), «Cobrado sin IGV», «Reversos» y «Bonos por entrega» (con las entregas); quien no ve sueldos no ve estos montos. La tabla muestra por persona los cobros y entregas, lo cobrado sin IGV, la comisión, los reversos, los bonos, el total y el estado de su pago si ya se liquidó. Al tocar una persona ves el detalle: fecha y hora, pedido y cobro (o el plan) con la marca, base, porcentaje y monto, con el motivo en los reversos. Cada cobro confirmado de un pedido de la vendedora genera su comisión una sola vez; cada pedido de delivery entregado genera el bono del repartidor; si un cobro se anula, el reverso negativo entra en el período abierto. Lo que se procesa después del cierre de un mes entra al período abierto. Cada vendedora y repartidor ve lo suyo; RR. HH. ve todo.",
    acciones: [
      {
        boton: "Procesar cobros y entregas",
        hace: "Busca cobros confirmados, cobros anulados y pedidos entregados de los últimos meses que aún no tienen su comisión, reverso o bono, y los registra sin duplicar. Solo para quien maneja las comisiones. Al abrir un período abierto esto también se hace solo.",
      },
      { boton: "Filtro «Período»", hace: "Elige el mes que ves." },
      { boton: "Tocar una persona", hace: "Abre el detalle de sus comisiones, reversos y bonos del período." },
    ],
    pasos: [
      "Elige el período.",
      "Si faltan cobros o entregas recientes, pulsa «Procesar cobros y entregas».",
      "Revisa los totales por persona y los reversos.",
      "Toca a una persona para ver de qué pedidos y cobros sale su comisión.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué un cobro no generó comisión?",
        respuesta:
          "Debe estar confirmado, el pedido debe tener una vendedora con usuario vinculado a su ficha y debe haber un plan de comisión vigente para la marca y el canal del pedido en la fecha del cobro.",
      },
      {
        pregunta: "Se anuló un cobro de un mes ya cerrado, ¿qué pasa?",
        respuesta: "El reverso negativo entra en el período abierto y se descuenta de la comisión de ese período.",
      },
    ],
    claves: ["comisiones del mes", "bonos", "reversos", "cierre de comisiones", "vendedora", "cobrado sin IGV", "liquidar comisión"],
  },

  "PER-12": {
    queHaces:
      "Liquidas lo que se paga a cada persona por período, una vez cerrado el período de comisiones (por defecto ves el mes anterior). Junto al mes ves si está cerrado o «Abierto hasta el …: aún no se liquida». Arriba tienes «Neto del período» (con el número de liquidaciones), «Por aprobar», «Retenidos» (por alertas graves) y «Pagados» (con los aprobados por pagar). La tabla muestra persona y número, conceptos, bruto, descuentos, neto y estado (Por aprobar, Retenido, Aprobado, Pagado o Anulado). Al tocar una liquidación ves sus líneas con nota: comisiones, bono por entrega, jornales (días trabajados × jornal, o horas trabajadas sin el tiempo no autorizado × tarifa) y, como descuentos, adelantos, multas de tránsito y la penalidad por alertas graves; el neto es siempre bruto menos descuentos y los descuentos nunca lo dejan negativo (lo que no alcanza pasa al mes siguiente). El sueldo mensual no se liquida aquí: va por la planilla de Ayni HR o del contador. Cada persona ve sus pagos; RR. HH. y Administración ven todos.",
    acciones: [
      {
        boton: "Generar liquidaciones",
        hace: "Solo con el período cerrado, para quien maneja comisiones o aprueba pagos. Procesa lo pendiente y crea una liquidación por persona con comisiones o bonos del período, o con jornal o tarifa por hora. No duplica a quien ya tiene una. Si la persona tiene alertas graves abiertas, su liquidación queda «Retenido».",
      },
      { boton: "Aprobar", hace: "Para quien aprueba pagos, en liquidaciones por aprobar; nadie aprueba su propio pago." },
      {
        boton: "Liberar",
        hace: "En un pago retenido, pide el motivo y lo deja por aprobar. Solo funciona cuando la persona ya no tiene alertas graves abiertas: primero se atienden en Supervisión.",
      },
      {
        boton: "Pagar",
        hace: "En un pago aprobado: cuenta de salida y número de operación. Queda pagado y sus adelantos y multas pasan a descontados.",
      },
      {
        boton: "Anular",
        hace: "En el detalle, para quien aprueba pagos, si aún no está pagado. Pide un motivo de al menos 10 letras. Los adelantos y multas vuelven a quedar por descontar.",
      },
    ],
    pasos: [
      "Elige el período y comprueba que diga «Período cerrado».",
      "Pulsa «Generar liquidaciones».",
      "Toca cada liquidación y revisa sus líneas y el neto.",
      "Pulsa «Aprobar» en las que estén bien.",
      "Quien paga registra «Pagar» con la cuenta y el número de operación.",
      "Si hay retenidas, atiende las alertas en Supervisión y luego pulsa «Liberar».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué está desactivado «Generar liquidaciones»?",
        respuesta: "Porque el período de comisiones de ese mes aún no cierra. Se puede generar desde el día siguiente al cierre.",
      },
      {
        pregunta: "Un trabajador con sueldo mensual no tiene liquidación, ¿es normal?",
        respuesta:
          "Sí, si no tuvo comisiones ni bonos: su sueldo va por la planilla externa. Ten en cuenta que en ese caso su adelanto no se descuenta aquí y debe considerarse en la planilla (sale en las variables del mes).",
      },
    ],
    claves: ["pagos al personal", "liquidación", "planilla de comisiones", "jornales", "descuentos", "pago retenido", "neto a pagar"],
  },

  "PER-13": {
    queHaces:
      "Llevas la supervisión del personal. Llegan aquí solas las alertas de control de los chats, las llamadas observadas, las alertas de la flota y las multas de tránsito del conductor, cada una con el trabajador y su supervisor; también puedes registrar observaciones de asistencia u otras. Arriba tienes «Por atender», «Graves abiertas», «Atendidas este mes» y «Pagos retenidos». La tabla muestra trabajador con su supervisor, origen con fecha y hora, qué pasó, gravedad (Grave, Media o Leve), la acción registrada con quién y cuándo, y el estado (Por atender o Atendida). Se filtra por estado (por defecto Por atender) y por origen. Mientras la persona tenga alertas graves abiertas, su liquidación de comisiones queda retenida. La llevan los supervisores y RR. HH.; cada supervisor ve a su equipo.",
    acciones: [
      {
        boton: "Registrar acción",
        hace: "En un caso por atender: elige la acción (Observación, Llamada de atención verbal o escrita, Capacitación o Sin acción) y escribe el detalle (al menos 10 letras, salvo «Sin acción»). El caso queda cerrado y no se edita. Si viene de una alerta de control, esta queda confirmada, o descartada si eliges «Sin acción». Solo para quien maneja la supervisión y nunca sobre sus propias alertas.",
      },
      {
        boton: "Observación",
        hace: "Registra un caso nuevo: trabajador (no tú), origen (Asistencia u Otro), gravedad y qué pasó (al menos 10 letras). Para quien maneja la supervisión o aprueba asistencia.",
      },
      { boton: "Filtros «Estado» y «Origen»", hace: "Muestran casos por atender o atendidos, y de un origen." },
    ],
    pasos: [
      "Revisa los casos «Por atender», empezando por los graves.",
      "Habla con el trabajador y decide la acción.",
      "Pulsa «Registrar acción», elige la acción y escribe el detalle.",
      "Si el caso era grave y su pago estaba retenido, avisa para que lo liberen en Pagos al personal.",
    ],
    dudas: [
      {
        pregunta: "¿Una llamada de atención afecta la comisión?",
        respuesta:
          "Sí. Una alerta grave cerrada con llamada de atención verbal o escrita aplica en la liquidación del mes el castigo por alerta del plan de comisión, hasta 50 % de la comisión neta.",
      },
      {
        pregunta: "Me equivoqué al registrar la acción, ¿puedo cambiarla?",
        respuesta: "No; una vez registrada no se cambia. Registra una nueva observación con la aclaración.",
      },
    ],
    claves: ["supervisión", "alertas de control", "llamada de atención", "amonestación", "observación", "multas de tránsito", "disciplina"],
  },

  "PER-14": {
    queHaces:
      "Ves cuánto cuesta el personal en un mes, hasta hoy si es el mes en curso. Arriba tienes «Costo de personal», «Planilla» (importada o estimada), «Comisiones y bonos» y «Costo por pedido entregado» (con el número de pedidos y el costo de ventas, almacén y reparto). Un aviso dice si la planilla del mes ya se importó (con la fecha) o si el monto es una estimación: sin importación se usa la remuneración vigente × 1,215 (aportes 9 % y provisiones 12,5 %), sin contar a quien está «Sin planilla (externo)». La planilla se reparte por los porcentajes de los centros de costo de cada persona; las comisiones y bonos van a su asignación principal. Las pestañas «Por área», «Por local», «Por marca» y «Por centro de costo» muestran cada grupo con barra, planilla, comisiones, bonos y total. Abajo, «Últimos 6 meses» muestra el total de cada mes en barras. Se filtra por mes, local y marca. La ven Gerencia, Administración, RR. HH. y Contabilidad.",
    acciones: [
      {
        boton: "Exportar a Excel",
        hace: "Descarga un Excel con una hoja por área, por local, por marca y por centro de costo, con el mes, la fecha de corte y si la planilla es importada o estimada.",
      },
      { boton: "Filtros «Mes», «Local» y «Marca»", hace: "Cambian el mes y recortan el costo a un local o una marca." },
      { boton: "Pestañas de agrupación", hace: "Cambian cómo se agrupa la tabla." },
    ],
    pasos: [
      "Elige el mes.",
      "Revisa el aviso: si la planilla aún no se importa, el monto es estimado.",
      "Cambia de pestaña para verlo por área, local, marca o centro de costo.",
      "Si lo necesitas, filtra por local o marca y pulsa «Exportar a Excel».",
    ],
    dudas: [
      {
        pregunta: "¿Cómo se calcula el costo por pedido entregado?",
        respuesta:
          "Es el costo de las áreas de Ventas, Almacén y preparación y Reparto dividido entre los pedidos entregados del mes. Con el filtro de marca, los pedidos no se filtran por marca, así que tómalo como referencia.",
      },
      {
        pregunta: "¿Por qué cambia el costo de planilla cuando importo?",
        respuesta: "Porque reemplaza la estimación por el costo real que trajo Ayni HR o el archivo del contador.",
      },
    ],
    claves: ["costo de personal", "costo laboral", "planilla", "costo por pedido", "centro de costo", "gasto en personal"],
  },

  "PER-15": {
    queHaces:
      "Intercambias la planilla del mes con Ayni HR o con el contador (por defecto el mes anterior). Tiene dos partes. «Importar costo de planilla» trae, por DNI, el sueldo bruto, los aportes del empleador y las provisiones, y lo reparte por los centros de costo de cada persona para el costo de personal; volver a importar un mes reemplaza la importación anterior. «Exportar variables del mes» descarga un Excel con días trabajados, faltas, permisos, tardanzas y sus minutos, horas extra autorizadas, comisiones, bonos y descuentos (adelantos y multas) de cada persona. La pestaña «Variables del mes» muestra esa misma tabla en pantalla, con DNI (oculto si no puedes ver datos personales) y código externo; «Historial» lista cada importación y exportación con período, si importa o exporta, con quién, total y filas, cuándo y quién, y estado (Listo, En proceso, Con error o Reemplazado) con sus avisos. Lo que pasa hoy con Ayni HR: no hay conexión real. Importar «desde Ayni HR» no consulta Ayni HR; calcula el costo con las condiciones de pago (remuneración + 9 % + 12,5 %), y mientras el conector no esté activo lo marca como simulado. Exportar «Para Ayni HR» solo descarga el Excel y lo anota en el historial; no envía nada. Lo usan RR. HH. y Contabilidad.",
    acciones: [
      {
        boton: "Importar",
        hace: "Elige «Ayni HR (API)» o «Archivo del contador». Con el archivo, sube un Excel o CSV de hasta 2 MB con DNI, sueldo, aportes y provisiones; las filas con un DNI que no es de ningún trabajador se saltan con aviso, y quien no tiene centro de costo no se importa. No se importa un mes futuro.",
      },
      { boton: "Descargar modelo en Excel", hace: "Baja el modelo del archivo del contador con sus columnas y un ejemplo." },
      {
        boton: "«Para Ayni HR» y «Para el contador»",
        hace: "Descargan el Excel de variables del mes y lo anotan en el historial. Hoy los dos botones generan el mismo archivo; solo cambia con quién queda anotado.",
      },
      { boton: "Filtro «Mes» y pestañas", hace: "Cambian el mes y alternan entre las variables y el historial." },
    ],
    pasos: [
      "Elige el mes que vas a cerrar.",
      "Revisa la pestaña «Variables del mes».",
      "Pulsa «Para Ayni HR» o «Para el contador» y entrega el Excel descargado.",
      "Cuando tengas la planilla calculada, pulsa «Importar», elige «Archivo del contador» y sube el archivo con el modelo.",
      "Revisa en «Historial» que quede «Listo» y lee los avisos.",
    ],
    dudas: [
      {
        pregunta: "¿La importación desde Ayni HR trae el costo real?",
        respuesta:
          "Hoy no. Se calcula con las condiciones de pago y queda marcada como simulada si el conector no está activo. Para el costo real usa el archivo del contador.",
      },
      {
        pregunta: "¿Qué pasa si importo dos veces el mismo mes?",
        respuesta: "La importación nueva reemplaza a la anterior, que queda como «Reemplazado» en el historial.",
      },
    ],
    claves: ["Ayni HR", "planilla", "contador", "importar planilla", "exportar asistencia", "variables de planilla", "PLAME"],
  },
};
