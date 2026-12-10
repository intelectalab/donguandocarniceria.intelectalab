// Ayuda del módulo Integración con la granja. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaGrj: AyudaModulo = {
  modulo: "GRJ",
  resumen:
    "Aquí llegan los envíos de la granja relacionada: con nota de transferencia interna (sin IGV) mientras comparte RUC con la empresa, o con factura cuando tenga RUC propio. Cada envío crea su comprobante, se recibe pesado en el almacén, se concilia cada mes con la granja y se mide en su tablero.",
  pantallas: {
    "GRJ-01": {
      queHaces:
        "Ves cómo nos llegan los envíos de la granja: cada vínculo con la granja (proveedor) y su RUC emisor, el modo (nota de transferencia interna o factura), la vigencia desde y hasta, la empresa que recibe, el conector con su estado (conectado, por conectar, con error, desconectado o simulado), su identificador y la fecha del último envío, cuántos envíos tiene y su estado: Vigente, Programado, Terminado o Cerrado. Arriba están las cifras del documento esperado hoy, los vínculos vigentes, el último envío por el conector y los programados que empiezan más adelante. Debajo de la tabla aparecen las notas de los vínculos. El documento que corresponde lo decide la fecha del envío, no quien lo emite, y un proveedor no puede tener dos vínculos el mismo día.",
      acciones: [
        {
          boton: "Nuevo vínculo",
          hace: "Pide la granja (un proveedor de tipo granja relacionada), la empresa que recibe, el modo, el RUC emisor, desde, hasta, el identificador del sistema de la granja, su razón social y notas. Con nota de transferencia interna, la granja debe tener el mismo RUC de la empresa; con factura, necesita un RUC propio válido y distinto. No se crea si se cruza con otro vínculo. Lo hace Gerencia.",
        },
        {
          boton: "Terminar",
          hace: "Aparece en un vínculo vigente sin fecha de fin. Pide el último día del vínculo, que no puede ser anterior a su inicio. Para pasar a factura usa mejor Cambio a factura.",
        },
        { boton: "Tarjeta «Último envío por el conector»", hace: "Abre Envíos de la granja." },
      ],
      pasos: [
        "Pulsa «Nuevo vínculo».",
        "Elige la granja y la empresa que recibe.",
        "Elige el modo: nota de transferencia interna si comparten RUC, factura si la granja tiene RUC propio.",
        "Escribe el RUC emisor y la fecha desde la que rige.",
        "Pulsa «Crear vínculo».",
      ],
      dudas: [
        {
          pregunta: "¿Qué significa «Simulado» en el conector?",
          respuesta: "Que todavía no hay conexión real con el sistema de la granja. Los envíos se pueden cargar a mano en Envíos de la granja.",
        },
      ],
      claves: ["vínculo con la granja", "NTI", "nota de transferencia interna", "conector", "RUC de la granja", "vigencia"],
    },

    "GRJ-02": {
      queHaces:
        "La granja usa sus propios códigos. Aquí ves cada ítem de la granja con su código y nombre, la variante del sistema a la que corresponde con su SKU, el factor de conversión, el precio de transferencia por kg, lo recibido (kg y líneas) y su estado. Arriba están las cifras de ítems mapeados y sin mapear; si hay ítems sin mapear, aparecen en la sección «Sin mapear» con su código, nombre, líneas, kg y precio. Un envío con un ítem sin mapear queda detenido hasta que se mapea. Si tu rol no mantiene el mapeo, ves un aviso: lo hacen Compras y Producción.",
      acciones: [
        {
          boton: "Nuevo mapeo",
          hace: "Pide el código de la granja, su nombre, la variante del sistema, el factor de conversión (kg del sistema por kg de la granja, mayor que cero) y el precio de transferencia por kg, que se usa si el envío no trae precio. Aparece si tu rol mantiene el mapeo.",
        },
        {
          boton: "Mapear",
          hace: "En la sección «Sin mapear», abre el formulario con el código, el nombre y el precio del ítem ya puestos.",
        },
        {
          boton: "Clic en un mapeo",
          hace: "Abre el mapeo para cambiar la variante, el factor, el precio o el estado. El código no se cambia.",
        },
        {
          boton: "Guardar",
          hace: "Guarda el mapeo y vuelve a procesar los envíos por recibir que aún no tenían comprobante.",
        },
      ],
      pasos: [
        "Revisa la sección «Sin mapear».",
        "Pulsa «Mapear» en el ítem.",
        "Busca la variante del sistema que corresponde.",
        "Revisa el factor de conversión y el precio de transferencia.",
        "Pulsa «Guardar» y revisa el envío en Envíos de la granja.",
      ],
      claves: ["mapeo", "códigos de la granja", "equivalencias", "factor de conversión", "precio de transferencia", "ítem sin mapear"],
    },

    "GRJ-03": {
      queHaces:
        "Ves cada envío de la granja: número de documento con su tipo (nota de transferencia interna o factura, y «se esperaba …» si no coincide con el de la fecha), fecha y hora de despacho, kg enviados (y recibidos, si ya se recibió), valor, si llegó por el conector o por carga manual con las veces que se repitió, el comprobante y la recepción creados y su estado: Por recibir, Recibido, En disputa, Con error o Conciliado, con el mensaje del problema si lo hay. Arriba están las cifras de por recibir, en disputa, con error y envíos del mes con sus kg y los repetidos ignorados. El buscador encuentra por número de documento, y la barra tiene los filtros «Estado» y «Llegó por». Cada envío entra una sola vez aunque el conector lo repita.",
      acciones: [
        {
          boton: "Cargar envío a mano",
          hace: "Úsalo si el conector falla. Pide documento (nota de transferencia interna o factura), número, fecha y hora de despacho, y una línea por ítem: código | nombre | lote | unidades | kg | precio por kg. Si ese documento ya llegó, no se duplica. Aparece si tu rol puede recibir envíos.",
        },
        {
          boton: "Al llegar un envío",
          hace: "Se crea su comprobante: nota de transferencia interna sin IGV o factura con IGV, según el vínculo vigente en la fecha. Queda con error si no hay vínculo vigente, si llegó sin líneas, si su firma no es válida o si el tipo de documento no es el que corresponde a la fecha. Si un ítem no está mapeado, queda por recibir con el aviso de los ítems que faltan.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Por recibir», «En disputa» y «Con error» filtran la lista por ese estado.",
        },
        { boton: "Clic en un envío", hace: "Abre Recepción de un envío con ese envío." },
      ],
      pasos: [
        "Filtra por «Por recibir».",
        "Si un envío muestra ítems sin mapear, mapéalos en Mapeo de productos.",
        "Si el conector no trajo un envío, pulsa «Cargar envío a mano».",
        "Haz clic en el envío para recibirlo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un envío dice que se esperaba otro documento?",
          respuesta:
            "El documento lo decide la fecha: si en esa fecha rige el vínculo con nota de transferencia interna, una factura no se acepta, y al revés. Pide a la granja que lo emita con el documento correcto.",
        },
      ],
      claves: ["envíos de la granja", "despachos", "NTI", "carga manual", "conector", "envío repetido", "llegadas de la granja"],
    },

    "GRJ-04": {
      queHaces:
        "Pesas lo que llegó de la granja y lo comparas con lo que mandó. Arriba eliges el envío (por recibir o en disputa). Ves su estado, fecha de despacho, el comprobante creado con su total e IGV, lo enviado en kg y valor, la recepción (fecha, quién y número) y cuándo se envió la confirmación a la granja. Cada línea muestra el ítem de la granja con su código, la variante del sistema o «Sin mapear», el lote de la granja, el lote local creado, el origen, lo enviado (kg, unidades y precio por kg) y la diferencia en %, resaltada si pasa la tolerancia. Hasta la tolerancia la diferencia se acepta; si la pasa, exige motivo y el envío queda en disputa.",
      acciones: [
        {
          boton: "Datos de la recepción",
          hace: "Almacén (viene la cámara por defecto), temperatura del vehículo, balanza e inspección. Por cada línea: kg recibidos (viene lo enviado), unidades, temperatura, decisión (Aceptar, Retener para Calidad o Rechazar) y motivo, obligatorio si la diferencia pasa la tolerancia. Aparece si tu rol puede recibir envíos y el envío está por recibir.",
        },
        {
          boton: "Registrar recepción",
          hace: "Crea la recepción de compra del envío: cada línea crea su lote local con el origen de la granja y entra al stock. Los refrigerados y congelados exigen temperatura. No se recibe con ítems sin mapear. Si alguna línea pasa la tolerancia, el envío queda en disputa y se avisa a la contadora y a Compras; si no, queda recibido. La confirmación a la granja queda registrada.",
        },
        {
          boton: "Reprocesar",
          hace: "En un envío con error, vuelve a intentar crear su comprobante. Úsalo después de mapear el ítem que faltaba. Aparece si tu rol mantiene el mapeo.",
        },
        {
          boton: "Registrar acuerdo",
          hace: "En un envío en disputa, elige la decisión (vale lo recibido, vale lo enviado o la granja emite una nota de crédito) y escribe la nota del acuerdo (al menos 5 caracteres). El envío pasa a recibido. Lo hace quien cierra la conciliación o puede editar en la granja.",
        },
      ],
      pasos: [
        "Elige el envío por recibir.",
        "Revisa el almacén y anota la temperatura del vehículo y la balanza.",
        "Pesa cada línea y corrige los kg recibidos y su temperatura.",
        "Si la diferencia pasa la tolerancia, escribe el motivo.",
        "Pulsa «Registrar recepción».",
        "Si quedó en disputa, acuerda con la granja y pulsa «Registrar acuerdo».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si no registro el acuerdo de una disputa?",
          respuesta: "El envío sigue en disputa y la conciliación de ese mes no se puede acordar ni cerrar.",
        },
      ],
      claves: ["recibir envío", "recepción de la granja", "pesar envío", "diferencia de peso", "disputa", "lote de la granja"],
    },

    "GRJ-05": {
      queHaces:
        "Ves lo que mandó la granja frente a lo que se recibió en el mes elegido. Arriba están las cifras de envíos del mes, kg recibidos de los enviados, diferencia de peso en kg y % (resaltada si pasa la tolerancia) y diferencia de valor. La tabla «Por producto» muestra líneas, kg enviados, kg recibidos, diferencia y su valor, con el estado de la conciliación: Abierta, Acordada con la granja o Cerrada. Si hay pendientes, un aviso los lista con enlace a cada envío: por recibir, en disputa, con error o diferencia sin motivo. Debajo están el acuerdo, el cierre y los meses anteriores. Sin esta conciliación cerrada no se cierra el mes contable.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes que quieres conciliar." },
        {
          boton: "Registrar acuerdo",
          hace: "Con la conciliación abierta, escribe qué se acordó con la granja (al menos 5 caracteres). No se puede si hay envíos en disputa o diferencias sin motivo. Lo hace quien cierra la conciliación o puede editar en la granja.",
        },
        {
          boton: "Cerrar conciliación",
          hace: "Necesita el acuerdo registrado y que no queden envíos por recibir, en disputa ni diferencias sin motivo. Los envíos recibidos del mes pasan a conciliados. Lo hace quien tiene permiso de cerrar la conciliación (la contadora).",
        },
        { boton: "Clic en un mes anterior", hace: "Muestra la conciliación de ese mes." },
      ],
      pasos: [
        "Elige el mes.",
        "Resuelve los pendientes del aviso: recibe los envíos, acuerda las disputas y escribe los motivos que faltan.",
        "Revisa las diferencias por producto con la granja.",
        "Escribe el acuerdo y pulsa «Registrar acuerdo».",
        "La contadora pulsa «Cerrar conciliación».",
      ],
      claves: ["conciliación mensual", "cuadre con la granja", "enviado frente a recibido", "cierre de mes", "acuerdo con la granja"],
    },

    "GRJ-06": {
      queHaces:
        "Es el asistente para cuando la granja tenga su propio RUC: deja de mandar notas de transferencia interna y empieza a facturar con IGV. Arriba están las cifras del documento esperado hoy, el vínculo con nota de transferencia interna vigente y el vínculo con factura (si ya está programado, con su RUC). El cambio se hace en una fecha de corte, el último día de un mes, para que la conciliación y el cierre contable no se mezclen. Si el cambio ya está programado, ves desde cuándo factura la granja y con qué RUC. Si tu rol no hace el cambio, ves un aviso: lo hace Gerencia.",
      acciones: [
        {
          boton: "Programar el cambio",
          hace: "Pide la fecha de corte (último día de un mes), el RUC nuevo de la granja (11 dígitos) y la razón social nueva. Cierra el vínculo con nota de transferencia interna en el corte y abre el de factura al día siguiente. No se puede si en el corte no rige la nota de transferencia interna, si ya llegó una nota posterior al corte o si el día siguiente cae en un período cerrado.",
        },
        {
          boton: "Deshacer",
          hace: "Con el cambio programado, lo anula mientras el vínculo con factura no haya empezado y no haya llegado ninguna factura. El vínculo con nota de transferencia interna vuelve a quedar sin fecha de fin.",
        },
      ],
      pasos: [
        "Elige como fecha de corte el último día con nota de transferencia interna (fin de mes).",
        "Escribe el RUC nuevo de la granja y su razón social.",
        "Revisa el resumen: hasta qué día va la nota y desde qué día la factura.",
        "Pulsa «Programar el cambio».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué la fecha de corte debe ser fin de mes?",
          respuesta: "Para que cada mes tenga un solo tipo de documento y su conciliación y su cierre contable no se mezclen.",
        },
      ],
      claves: ["cambio a factura", "spin-off", "RUC propio de la granja", "fecha de corte", "dejar la NTI", "facturación de la granja"],
    },

    "GRJ-07": {
      queHaces:
        "Ves la relación con la granja en el mes elegido: la diferencia de peso con la granja (kg de diferencia sobre los kg enviados de los envíos recibidos), el % de envíos que terminaron en disputa, incluso los ya acordados, y el costo de la granja frente a terceros, donde 100 es igual que otros proveedores y menos es mejor. Si hay envíos por recibir, con error o ítems sin mapear, aparece un aviso. Debajo están el costo por kg de cada producto con lo comprado a la granja y a otros proveedores, y los kg y el valor enviados por la granja en los últimos meses.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes del tablero." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Diferencia de peso con la granja» abre Conciliación mensual y «Envíos en disputa» abre Envíos de la granja.",
        },
      ],
      pasos: [
        "Elige el mes.",
        "Revisa la diferencia de peso y los envíos en disputa.",
        "Mira el índice de costo: sobre 100, la granja sale más cara que otros proveedores.",
        "Compara el costo por kg por producto.",
      ],
      claves: ["tablero de la granja", "indicadores de la granja", "costo de la granja", "disputas", "diferencia de peso"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cuándo llega una nota de transferencia interna y cuándo una factura?",
      respuesta:
        "Lo decide la fecha del envío. Mientras la granja comparte el RUC de la empresa rige la nota de transferencia interna, sin IGV. Desde el día siguiente al corte del cambio a factura, la granja factura con IGV.",
    },
    {
      pregunta: "¿Qué hago si un envío tiene un ítem sin mapear?",
      respuesta: "Mapéalo en Mapeo de productos. Al guardar, los envíos detenidos se vuelven a procesar y ya se pueden recibir.",
    },
    {
      pregunta: "¿Cuánta diferencia de peso se acepta?",
      respuesta:
        "Hasta la tolerancia que se ve en Recepción de un envío. Si una línea la pasa, hay que escribir el motivo y el envío queda en disputa hasta registrar el acuerdo con la granja.",
    },
    {
      pregunta: "¿Qué pasa si el conector manda dos veces el mismo envío?",
      respuesta: "Entra una sola vez. Las repeticiones se cuentan y se ignoran.",
    },
    {
      pregunta: "¿Por qué no se cierra el mes contable?",
      respuesta:
        "Falta cerrar la conciliación de la granja de ese mes. Resuelve sus pendientes, registra el acuerdo y la contadora la cierra en Conciliación mensual.",
    },
  ],
};
