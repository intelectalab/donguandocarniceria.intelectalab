// Ayuda del módulo Presupuesto. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaPrs: AyudaModulo = {
  modulo: "PRS",
  resumen:
    "Aquí armas el presupuesto anual de la empresa por concepto, mes, marca, local y centro de costo, lo envías a Gerencia para que lo apruebe y luego comparas mes a mes lo presupuestado con lo que de verdad se vendió y se gastó. Si un gasto se proyecta por encima de lo previsto, se abre una alerta para su responsable.",
  pantallas: {
    "PRS-01": {
      queHaces:
        "Ves los presupuestos de la empresa, uno por año, con todas sus versiones. Arriba hay cuatro cifras: «Ingresos (vigente)» del año en curso con el nombre de la versión aprobada, «Costo y gasto (vigente)» con el resultado presupuestado, «Versiones por aprobar» (las decide Gerencia) y «Alertas de desviación» abiertas o en seguimiento; las dos últimas te llevan a sus pantallas. Debajo, cada año es un bloque con su tabla de versiones: versión y nombre (con quién la creó y cuándo), estado (Borrador, Por aprobar, Aprobada · vigente, Rechazada o Reemplazada), Ingresos, Costo de ventas, Gastos y Resultado (en rojo si es negativo). Todo está en soles sin IGV. Si el resultado de la versión vigente es negativo, aparece un aviso. Si no tienes acceso a todo el presupuesto, los totales solo suman las líneas de tus centros de costo y marcas.",
      acciones: [
        {
          boton: "Nuevo presupuesto",
          hace: "Crea el presupuesto de un año (por defecto, el siguiente) con su versión 1 en borrador. Pides año, nombre, «Empezar desde» (el real del año anterior, la versión aprobada del año anterior o vacío) y un ajuste % de -90 a 300. Solo hay un presupuesto por empresa y año: si ya existe, crea una versión dentro de él. Si eliges copiar la versión aprobada y el año anterior no tiene, no se crea. Solo lo ve y lo hace Administración.",
        },
        {
          boton: "Nueva revisión de la vigente",
          hace: "Crea una versión nueva en borrador copiando todas las líneas de la versión aprobada y te lleva a editarla. Solo Administración.",
        },
        {
          boton: "Versión vacía",
          hace: "Crea una versión nueva en borrador sin líneas y te lleva a Carga y copia para llenarla. Solo Administración.",
        },
        {
          boton: "Crear revisión",
          hace: "En una versión aprobada, reemplazada o por aprobar, crea una copia en borrador para seguir trabajando sobre ella. Solo Administración.",
        },
        { boton: "Comparar", hace: "Abre el Comparativo de versiones con esa versión frente a la vigente." },
        {
          boton: "Envío y aprobación",
          hace: "Aparece en las versiones en borrador, rechazadas o por aprobar y abre su pantalla de envío y aprobación.",
        },
        { boton: "Real frente a presupuesto", hace: "Atajo a la pantalla que compara lo presupuestado con lo real." },
        { boton: "Clic en una fila", hace: "Abre la matriz de esa versión en Edición de versión." },
      ],
      pasos: [
        "Revisa las cifras de arriba: lo vigente del año, cuántas versiones esperan aprobación y cuántas alertas siguen abiertas.",
        "Busca el bloque del año que te interesa y mira sus versiones con su estado y totales.",
        "Si eres de Administración y no existe el año, pulsa «Nuevo presupuesto», elige desde dónde empezar y el ajuste %, y pulsa «Crear».",
        "Para cambiar un presupuesto ya aprobado, pulsa «Nueva revisión de la vigente»: la aprobada no se toca.",
        "Haz clic en una versión para ver y editar su matriz.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo «Nuevo presupuesto» ni los botones de versión?",
          respuesta:
            "Crear presupuestos y versiones es solo de Administración. Gerencia, la Contadora y Auditoría pueden ver la lista, pero no crear.",
        },
        {
          pregunta: "¿Qué toma «El real del año anterior»?",
          respuesta:
            "De los meses cerrados toma el real congelado, de los meses vencidos el real, del mes en curso la proyección y de los meses que faltan el presupuesto aprobado. Aplica el ajuste % y redondea a soles enteros.",
        },
      ],
      claves: ["presupuesto anual", "versiones del presupuesto", "crear presupuesto", "versión vigente", "revisión", "budget", "plan anual"],
    },

    "PRS-02": {
      queHaces:
        "Ves el árbol de conceptos del presupuesto: grupos (ingresos, costo de ventas, personal, publicidad, delivery, empaques y otros) y, dentro de cada uno, los conceptos de detalle. La tabla muestra Concepto (con su código y si está inactivo), Tipo (Ingreso, Costo de ventas o Gasto), Comportamiento (Fijo o Variable), «De dónde sale el real» y el Centro sugerido. «De dónde sale el real» es el mapeo: ventas aceptadas menos notas de crédito, costo de ventas de los comprobantes, una categoría de gasto, un costo de personal (planilla y cargas, comisiones de vendedoras o bonos por entrega) o una cuenta contable. Si un concepto de costo o gasto activo no tiene mapeo, sale «Sin mapeo» en rojo y arriba un aviso con la lista: su real no se calcula y ninguna versión que lo use puede enviarse.",
      acciones: [
        {
          boton: "Nuevo concepto",
          hace: "Crea un concepto: código (letras, números y guiones, hasta 20, sin repetir), nombre, estado y, si no es grupo, su grupo, si es fijo o variable y un centro de costo sugerido. El tipo lo hereda del grupo. Solo Administración y la Contadora.",
        },
        {
          boton: "Clic en una fila",
          hace: "Abre el concepto. Quien puede administrar conceptos lo edita y pulsa «Guardar»; los demás solo lo ven. Un grupo no se vuelve concepto de detalle ni al revés, y un concepto que ya tiene líneas en un presupuesto no cambia de tipo.",
        },
        {
          boton: "Agregar (en «De dónde sale el real»)",
          hace: "Suma una fuente al concepto de detalle: eliges la fuente y, según el caso, la categoría de gasto, el costo de personal o la cuenta contable (solo números, de 2 a 8 dígitos). Un ingreso solo se mapea a ventas o a cuentas; las ventas solo a ingresos; el costo de ventas de los comprobantes solo a un concepto de costo de ventas. Cada fuente cuenta una sola vez: si ya está en otro concepto, no se deja. Tampoco se mezclan categorías de gasto de personal con el personal de planillas.",
        },
        {
          boton: "Quitar mapeo (papelera)",
          hace: "Quita la fuente después de confirmar. Desde ese momento ese real ya no entra en el concepto.",
        },
      ],
      pasos: [
        "Revisa el aviso de arriba: los conceptos sin mapeo frenan el envío de versiones.",
        "Para crear uno, pulsa «Nuevo concepto», llena código, nombre y grupo, elige Fijo o Variable y guarda.",
        "Abre el concepto ya guardado y, en «De dónde sale el real», elige la fuente y pulsa «Agregar».",
        "Comprueba que en la tabla ya no diga «Sin mapeo».",
      ],
      dudas: [
        {
          pregunta: "¿Qué cambia si un concepto es fijo o variable?",
          respuesta:
            "En la proyección de cierre, un concepto fijo se completa con su presupuesto (o con el real si ya lo pasó); uno variable se proyecta al ritmo diario de lo gastado hasta la fecha.",
        },
        {
          pregunta: "¿Las cuentas contables ya aportan al real?",
          respuesta: "Solo cuando la Contabilidad está instalada y en uso para tu empresa. Mientras tanto, el real sale de ventas, gastos y personal.",
        },
      ],
      claves: ["conceptos", "partidas presupuestales", "mapeo", "categorías de gasto", "cuentas contables", "fijo o variable", "plan de cuentas"],
    },

    "PRS-03": {
      queHaces:
        "Ves y editas una versión del presupuesto como una matriz: cada fila es un concepto con su dimensión (marca, local y centro de costo), las columnas son los 12 meses del año presupuestal y al final el total. Las filas van agrupadas con su subtotal por grupo, y abajo hay tres filas fijas: Ingresos, «Costo y gasto» y Resultado por mes. Arriba tienes los filtros Versión, Marca, Local y Centro, el estado de la versión (con quién la aprobó o envió) y cuatro cifras del año: Ingresos, Costo de ventas, Gastos y Resultado. Todo va en soles sin IGV. Cada celda es una línea: solo hay una por concepto, mes, marca, local y centro de costo. Si la versión ya no está en borrador o rechazada, verás que no se modifica; si fue rechazada, verás el motivo; y si usa conceptos sin mapeo, un aviso para mapearlos antes de enviarla.",
      acciones: [
        {
          boton: "Clic en una celda",
          hace: "Abre el importe de ese mes con su nota. Escribe el importe (no negativo) y pulsa «Guardar»; si lo dejas vacío en una celda que ya tenía importe, la línea se quita. Solo Administración y solo en versiones en borrador o rechazadas.",
        },
        {
          boton: "Agregar fila",
          hace: "Agrega un concepto con su dimensión y los 12 importes. Pide concepto activo, al menos una dimensión (marca, local o centro de costo) y el importe de al menos un mes. Con «Mismo importe en los 12 meses» y «Aplicar» llenas todos de golpe. Si ya existe una fila con ese concepto y esas dimensiones, no se deja: edítala en la matriz. Solo Administración.",
        },
        {
          boton: "Clic en el nombre de una fila",
          hace: "Abre la fila para cambiar su concepto, sus dimensiones o sus 12 importes de una vez. El botón muestra el total: «Guardar · S/ …».",
        },
        {
          boton: "Quitar fila (papelera)",
          hace: "Quita los 12 meses de esa fila de la versión en borrador, después de confirmar.",
        },
        {
          boton: "Crear revisión en borrador",
          hace: "Aparece cuando la versión no se puede modificar. Crea una copia en borrador con todas sus líneas y te lleva a ella. Solo Administración.",
        },
        { boton: "Carga y copia", hace: "Abre la pantalla para llenar la versión desde Excel o copiando otra versión o el real." },
        { boton: "Envío y aprobación", hace: "Abre la pantalla para enviar la versión o, si eres de Gerencia, aprobarla o rechazarla." },
      ],
      pasos: [
        "Elige la versión en el filtro Versión; si no eliges, se abre la vigente.",
        "Usa Marca, Local o Centro si quieres ver solo una parte.",
        "Pulsa una celda para cambiar su importe, o «Agregar fila» para sumar un concepto con sus 12 meses.",
        "Revisa las cifras de arriba y la fila Resultado de abajo.",
        "Cuando esté lista, pasa a «Envío y aprobación».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo hacer clic en las celdas?",
          respuesta:
            "Solo se editan las versiones en borrador o rechazadas, y solo Administración. Una versión por aprobar, aprobada o reemplazada queda como está: crea una revisión en borrador para cambiarla.",
        },
        {
          pregunta: "¿Por qué no veo todas las líneas?",
          respuesta:
            "Si tu rol no ve todo el presupuesto, solo aparecen las líneas de los centros de costo de tu área y de tus marcas. También revisa que no tengas un filtro puesto.",
        },
      ],
      claves: ["matriz", "editar presupuesto", "importes por mes", "líneas", "agregar fila", "concepto por mes", "dimensiones"],
    },

    "PRS-04": {
      queHaces:
        "Llenas de golpe una versión en borrador o rechazada, elegida en el filtro Versión (solo salen esas). Hay tres bloques. «1. Importar desde Excel»: bajas la plantilla, subes el archivo o pegas las filas (concepto; mes; marca; local; centro de costo; importe; nota), pulsas «Revisar» y ves una tabla con Fila, Concepto, Mes, Dimensión e Importe, más la lista de filas con error. «2. Copiar otra versión»: eliges la versión de origen y un ajuste %. «3. Copiar el real del año anterior»: tomas lo que realmente pasó ese año (meses cerrados: real congelado; vencidos: real; mes en curso: proyección; los que faltan: presupuesto aprobado), con un ajuste % que empieza en 8 y redondeo a soles enteros. Si no hay versiones en borrador, verás un aviso para crear una en Presupuestos. Esta pantalla es solo de Administración.",
      acciones: [
        {
          boton: "Descargar modelo en Excel / Subir Excel o CSV",
          hace: "El primero baja la plantilla de Excel con las listas de conceptos, marcas, locales y centros de costo. El segundo lee tu archivo y pone sus filas en el cuadro de texto, listas para revisar. Hasta 3000 filas.",
        },
        {
          boton: "Revisar",
          hace: "Valida cada fila sin grabar nada: concepto de detalle activo, mes del año presupuestal (1 a 12 o AAAA-MM), al menos una dimensión que exista, importe numérico y no negativo, y que no se repita la misma combinación dentro del archivo.",
        },
        {
          boton: "Cargar",
          hace: "Solo se activa si todas las filas son válidas. Graba las líneas en la versión: si una fila coincide en concepto, mes y dimensiones con una línea que ya está, reemplaza su importe; las demás líneas de la versión se quedan.",
        },
        {
          boton: "Copiar",
          hace: "Copia todas las líneas de la versión de origen, mes a mes, con el ajuste % (de -90 a 300). Antes pide confirmar porque borra las líneas que ya tiene la versión en borrador. Luego te lleva a la matriz.",
        },
        {
          boton: "Copiar el real",
          hace: "Reemplaza las líneas de la versión con el real del año anterior más el ajuste %. Solo copia lo que tiene marca, local o centro de costo y es mayor que cero. Pide confirmar porque borra las líneas actuales.",
        },
        { boton: "Ver matriz", hace: "Abre la versión en Edición de versión." },
      ],
      pasos: [
        "Elige la versión en borrador que quieres llenar.",
        "Para Excel: baja la plantilla, llénala, súbela y pulsa «Revisar».",
        "Corrige las filas con error y revisa de nuevo hasta que no quede ninguna.",
        "Pulsa «Cargar» y comprueba el resultado en la matriz.",
        "O bien copia otra versión o el real del año anterior con su ajuste % y confirma el reemplazo.",
      ],
      dudas: [
        {
          pregunta: "¿Cargar desde Excel borra lo que ya tenía la versión?",
          respuesta:
            "No. Solo reemplaza el importe de las líneas que coinciden y agrega las nuevas. En cambio, «Copiar» y «Copiar el real» sí borran todas las líneas antes de copiar.",
        },
        {
          pregunta: "¿Por qué me dice que la pantalla no es de mi rol?",
          respuesta: "Cargar y copiar líneas es solo de Administración. Los demás roles pueden ver la matriz, pero no llenarla.",
        },
      ],
      claves: ["importar Excel", "cargar presupuesto", "plantilla", "copiar versión", "copiar real", "ajuste porcentual", "carga masiva"],
    },

    "PRS-05": {
      queHaces:
        "Llevas una versión de borrador a aprobada. Eliges la versión en el filtro (si no eliges, se abre la que está por aprobar o la primera en borrador) y ves su estado, cuatro cifras (Ingresos, Costo de ventas y Gastos, cada una con el valor de la versión base al lado, y Líneas con cuántos conceptos cambian) y la tabla «Diferencias con…» por concepto: valor base, valor de esta versión y diferencia en soles y en %. La base es la versión vigente o, si no hay, la versión de la que se copió. Abajo está el Historial con cada paso: creada, copiada, enviada, aprobada o rechazada, con quién, cuándo y su comentario. Si la versión usa conceptos sin mapeo, un aviso rojo te dice que aún no se puede enviar.",
      acciones: [
        {
          boton: "Enviar a aprobación",
          hace: "Pasa la versión a «Por aprobar» con un comentario opcional y avisa a Gerencia. Desde ese momento sus líneas no cambian. No se envía si no tiene líneas o si usa conceptos sin mapeo. Solo Administración, con la versión en borrador o rechazada.",
        },
        {
          boton: "Aprobar",
          hace: "La versión pasa a ser la vigente del año y la que estaba aprobada queda reemplazada; solo hay una vigente por año. Comentario opcional. Avisa a quien la envió. Solo Gerencia y nunca quien la elaboró o la envió.",
        },
        {
          boton: "Rechazar",
          hace: "Devuelve la versión a Administración con el motivo (mínimo 5 letras), que se ve en la versión. Así se puede corregir y volver a enviar. Solo Gerencia y nunca quien la elaboró o la envió.",
        },
        { boton: "Ver matriz", hace: "Abre la versión en Edición de versión." },
        { boton: "Comparativo de versiones (enlace)", hace: "Abre las mismas dos versiones comparadas mes a mes." },
      ],
      pasos: [
        "Elige la versión en el filtro y revisa sus totales y las diferencias con la vigente.",
        "Si hay un aviso de conceptos sin mapeo, mapéalos primero en Conceptos presupuestales.",
        "Administración pulsa «Enviar a aprobación» y, si quiere, deja un comentario para Gerencia.",
        "Gerencia revisa las diferencias y pulsa «Aprobar» o «Rechazar» con su motivo.",
        "Mira el Historial para ver quién hizo cada paso.",
      ],
      dudas: [
        {
          pregunta: "Soy de Gerencia, veo «Aprobar» y me sale un error, ¿por qué?",
          respuesta:
            "Quien elaboró o envió la versión no puede decidirla, aunque tenga el permiso. La debe aprobar o rechazar otra persona de Gerencia.",
        },
        {
          pregunta: "¿Qué pasa con la versión aprobada anterior?",
          respuesta: "Queda como «Reemplazada»: no se borra y la puedes seguir consultando y comparando.",
        },
      ],
      claves: ["aprobar presupuesto", "enviar a aprobación", "rechazar versión", "diferencias", "historial", "visto bueno", "autorizar"],
    },

    "PRS-06": {
      queHaces:
        "Comparas lo presupuestado con lo real. Filtros: Mes, Al (fecha de corte, por defecto hoy), Período (solo el mes o acumulado del año), Ver (por concepto, marca, local o centro de costo) y Semáforo (verde, ámbar o rojo). Arriba hay cuatro cifras: «Gasto real» frente al presupuesto con su % de ejecución, «Desviación de gasto» con la proyección, «Ingresos reales» frente a lo presupuestado y «Conceptos en rojo» con cuántos van en ámbar (lleva a las alertas). La tabla tiene Concepto (con su dimensión), Presupuesto, Real (y cuánto real no cae en ninguna línea), Diferencia, % ejecución, Proyección y Semáforo. El real sale de ventas, gastos aprobados y personal, sin IGV, y se compara con la versión vigente del año. En el mes en curso el semáforo usa la proyección: un gasto va en ámbar si pasa el presupuesto hasta en 5 % y en rojo si lo pasa más; un ingreso al revés. Si hay real sin concepto, un aviso te lo dice. Abajo, en los meses cerrados, ves las corridas del real congelado.",
      acciones: [
        {
          boton: "Exportar",
          hace: "Descarga en Excel la tabla con los filtros que tienes puestos: código, concepto, tipo, dimensión, presupuesto, real, diferencia, % de ejecución, proyección y semáforo, con un resumen arriba. Hasta 10 descargas por minuto.",
        },
        {
          boton: "Recalcular",
          hace: "Aparece en cada mes cerrado. Congela una corrida nueva con el real de hoy y la anterior queda guardada; vale la última. Pide un motivo de al menos 10 letras. Solo Administración, la Contadora y Gerencia, y solo en meses cerrados.",
        },
        { boton: "Clic en una fila o en el concepto", hace: "Abre el Detalle del real con ese concepto, mes, corte y dimensión." },
        { boton: "Proyección de cierre", hace: "Atajo a la proyección del mismo mes y corte." },
      ],
      pasos: [
        "Elige el mes y, si quieres, la fecha de corte para ver cómo iba a ese día.",
        "Elige «Solo el mes» o «Acumulado del año» y cómo quieres verlo: por concepto, marca, local o centro de costo.",
        "Revisa las cifras de arriba y filtra por semáforo para ver primero lo que va en rojo.",
        "Haz clic en una fila para ver los documentos que forman su real.",
        "Si hay real sin concepto, mapéalo en Conceptos presupuestales.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el real de un mes pasado ya no cambia?",
          respuesta:
            "Cuando el período se cierra, su real se congela la primera vez que se consulta. Si después se registra algo de ese mes, alguien con permiso debe pulsar «Recalcular» con un motivo.",
        },
        {
          pregunta: "¿Qué significa «sin línea» debajo del real?",
          respuesta:
            "Es real de un concepto que no tiene línea presupuestal con esa marca, local o centro de costo. Se muestra para que no se pierda, pero no tiene presupuesto contra qué compararse.",
        },
        {
          pregunta: "¿Por qué dice que el año no tiene versión aprobada?",
          respuesta: "Sin versión vigente solo se ve el real. Pide a Gerencia que apruebe una versión del año.",
        },
      ],
      claves: ["real vs presupuesto", "ejecución presupuestal", "desviación", "semáforo", "presupuesto contra real", "control de gastos", "exportar ejecución"],
    },

    "PRS-07": {
      queHaces:
        "Ves de dónde sale el real de un concepto en un mes (o acumulado), y si llegaste desde una dimensión, solo de esa marca, local o centro de costo. Arriba hay cuatro cifras: Presupuesto (con la versión vigente), Real (con cuántos movimientos), Diferencia (en rojo si un gasto se pasa o un ingreso no llega) y % de ejecución. Dos bloques explican el origen: «De dónde sale el real», con el monto por origen (ventas, gastos, personal, planilla estimada, contabilidad o real congelado al cierre), y «Qué entra en este concepto», con sus mapeos. La tabla lista cada movimiento: Documento (con su detalle), Fecha, Origen, Dimensión con la línea presupuestal en la que cae (o «sin línea presupuestal»), Flota e «Importe sin IGV». En los gastos de vehículos, la columna Flota muestra la carga de combustible, el mantenimiento, la multa u otro costo enlazado, con la placa. En un mes cerrado verás las corridas congeladas en lugar de los documentos. Se muestran hasta 1500 movimientos, los más recientes primero.",
      acciones: [
        { boton: "Volver a la ejecución", hace: "Regresa a Real frente a presupuesto con el mismo mes, corte y período." },
        {
          boton: "Conceptos presupuestales (enlace)",
          hace: "Aparece si el concepto no tiene mapeos: sin ellos no recibe real. Te lleva a mapearlo.",
        },
      ],
      pasos: [
        "Entra desde Real frente a presupuesto, Proyección de cierre o Alertas de desviación haciendo clic en un concepto.",
        "Compara Presupuesto, Real y Diferencia arriba.",
        "Mira en «De dónde sale el real» qué origen pesa más.",
        "Revisa en la tabla los documentos más grandes o los que caen «sin línea».",
        "Vuelve a la ejecución para seguir con otro concepto.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué me pide elegir un concepto?",
          respuesta: "Esta pantalla siempre muestra un solo concepto. Ábrela haciendo clic en un concepto desde Real frente a presupuesto.",
        },
        {
          pregunta: "¿Por qué hay importes en negativo?",
          respuesta: "Son, por ejemplo, notas de crédito que restan a las ventas del período.",
        },
      ],
      claves: ["detalle del real", "documentos del gasto", "de dónde sale", "movimientos", "flota", "combustible", "comprobantes"],
    },

    "PRS-08": {
      queHaces:
        "Ves cómo cerraría el mes si sigue el ritmo actual. Filtros: Mes, Al (corte) y Ver (todo, solo las que alertan, solo gastos y costos o solo ingresos). Una línea te dice la versión vigente, el estado del mes, el día que va de los que tiene y el umbral de alerta (10 % si no se cambió). Las cifras: «Gasto proyectado» frente al presupuesto con su %, «Gasto real a la fecha», «Ingreso proyectado» y «Líneas que alertan» (lleva a las alertas). La tabla muestra Concepto (con su dimensión, si es fijo o no tiene línea), Presupuesto, «Real a la fecha» con su %, «Proyección al cierre» y Semáforo, con la marca «Alerta» si la proyección de un costo o gasto pasa el umbral. Los conceptos fijos se completan con su presupuesto y los variables al ritmo diario. Si el mes ya terminó, la proyección es igual al real. Abajo están las últimas proyecciones guardadas del mes.",
      acciones: [
        {
          boton: "Guardar proyección",
          hace: "Guarda una foto de la proyección del mes a la fecha de corte para compararla después. Cada vez queda una nueva. Lo pueden hacer quienes ven todo el presupuesto: Gerencia, Administración, la Contadora y Auditoría. Hasta 20 por minuto.",
        },
        {
          boton: "Generar alertas",
          hace: "Revisa todas las líneas de costo y gasto del mes: abre una alerta en las que se proyectan por encima del umbral (o actualiza sus cifras si ya estaba abierta) y avisa al responsable del centro de costo y a Gerencia. Las abiertas que volvieron al rango quedan resueltas. El mes debe ser del año de la versión. Mismos roles que «Guardar proyección».",
        },
        { boton: "Clic en un concepto", hace: "Abre el Detalle del real de ese concepto." },
        { boton: "Real frente a presupuesto", hace: "Atajo a la ejecución del mismo mes y corte." },
      ],
      pasos: [
        "Elige el mes y la fecha de corte (por defecto hoy).",
        "Revisa el gasto proyectado frente al presupuesto y cuántas líneas alertan.",
        "Filtra «Solo las que alertan» para ver dónde está el problema.",
        "Pulsa «Generar alertas» para avisar a los responsables.",
        "Si quieres guardar la foto del día, pulsa «Guardar proyección».",
      ],
      dudas: [
        {
          pregunta: "¿Las alertas se crean solas?",
          respuesta:
            "No. La marca «Alerta» de la tabla solo te muestra qué líneas pasan el umbral. La alerta se abre y se avisa a los responsables cuando alguien pulsa «Generar alertas».",
        },
        {
          pregunta: "¿Cómo se calcula la proyección de un concepto variable?",
          respuesta:
            "Real a la fecha dividido entre los días que van del mes, por los días que tiene el mes. Si el mes aún no empieza, se usa el presupuesto.",
        },
      ],
      claves: ["proyección", "cierre de mes", "pronóstico", "forecast", "cómo cerrará el mes", "generar alertas", "ritmo de gasto"],
    },

    "PRS-09": {
      queHaces:
        "Pones dos versiones lado a lado, del mismo año o de años distintos, con los filtros «Versión A» y «Versión B». Si no eliges, compara la vigente más reciente con otra. Arriba hay cuatro cifras con la diferencia de B menos A en Ingresos, Costo de ventas, Gastos y Resultado, cada una con el paso de un valor al otro. La tabla tiene Concepto, el total de cada versión, Diferencia y %; la diferencia se pinta en rojo cuando empeora (más gasto o menos ingreso) y en verde cuando mejora. Al hacer clic en un concepto se abre debajo su detalle mes a mes con las dos versiones y la diferencia. Si los años son distintos, se compara el mes 1 con el mes 1 y así.",
      acciones: [
        { boton: "Versión A / Versión B", hace: "Elige las dos versiones que quieres comparar. Deben ser distintas." },
        { boton: "Clic en un concepto", hace: "Abre o cierra su comparación mes a mes." },
      ],
      pasos: [
        "Elige la versión A (por ejemplo, la vigente).",
        "Elige la versión B (por ejemplo, la revisión o el año siguiente).",
        "Lee las cuatro diferencias de arriba para ver el efecto en el resultado.",
        "Haz clic en los conceptos que más cambian para verlos mes a mes.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me compara nada?",
          respuesta: "Hacen falta al menos dos versiones y deben ser distintas. Si ambas no tienen líneas, la tabla sale vacía.",
        },
      ],
      claves: ["comparar versiones", "diferencias entre versiones", "versión A y B", "reformulación", "año contra año", "comparativo"],
    },

    "PRS-10": {
      queHaces:
        "Ves las alertas de desviación: se abren cuando la proyección de cierre de una línea de costo o gasto pasa el umbral (10 % sobre su presupuesto, si no se cambió) y alguien genera las alertas. Filtros: Estado (abiertas y en seguimiento, abiertas, en seguimiento, cerradas, resueltas o todas) y Mes, con el botón «Todos los meses». Arriba hay tres cifras de todos los meses: Abiertas, En seguimiento y «Cerradas o resueltas». Cada alerta es una tarjeta con el concepto, su estado, la dimensión, el mes, la fecha de corte y el día, Presupuesto, Real y Proyección con su %, el responsable, a quiénes se avisó y los comentarios con quién y cuándo. Al costado está el «Semáforo por centro de costo» del mes con los centros que van en ámbar o rojo y su responsable. Si tu rol no ve todo, solo ves las alertas de tus centros de costo y las tuyas.",
      acciones: [
        {
          boton: "Comentar",
          hace: "Deja el comentario o la acción tomada (mínimo 5 letras, hasta 1000) y elige el estado: Abierta, En seguimiento o Cerrada. Al cerrar, la alerta deja de avisar este mes. Lo hacen el responsable del centro de costo, quienes fueron avisados y quienes ven todo el presupuesto. No aparece en alertas cerradas o resueltas.",
        },
        { boton: "Clic en el nombre del concepto", hace: "Abre el Detalle del real de ese concepto en ese mes." },
        { boton: "Ver la proyección de cierre", hace: "Abre la proyección del mismo mes." },
      ],
      pasos: [
        "Deja el filtro en «Abiertas y en seguimiento» para ver lo pendiente.",
        "Abre el detalle del concepto para entender qué causó la desviación.",
        "Pulsa «Comentar», explica la causa y lo que se hará, y pasa la alerta a «En seguimiento».",
        "Cuando esté resuelto, comenta de nuevo y ciérrala.",
        "Revisa el semáforo por centro de costo para adelantarte a nuevas alertas.",
      ],
      dudas: [
        {
          pregunta: "¿Qué diferencia hay entre «Cerrada» y «Resuelta»?",
          respuesta:
            "«Cerrada» la pone una persona al comentar. «Resuelta» la pone el sistema cuando, al generar de nuevo las alertas, la proyección volvió a estar dentro del umbral.",
        },
        {
          pregunta: "¿Quién es el responsable de una alerta?",
          respuesta:
            "El responsable del área del centro de costo: por ejemplo, el Jefe de producción para producción y almacén, el Coordinador de delivery para delivery o Marketing para publicidad. Además se avisa a Gerencia.",
        },
        {
          pregunta: "¿Se puede reabrir una alerta cerrada?",
          respuesta: "Desde esta pantalla no: el botón «Comentar» no aparece en las alertas cerradas o resueltas.",
        },
      ],
      claves: ["alertas", "desviaciones", "sobrecosto", "gasto excedido", "responsable", "comentar alerta", "semáforo por centro"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué estados tiene una versión del presupuesto?",
      respuesta:
        "Borrador (se edita), Por aprobar (enviada a Gerencia, ya no se edita), Aprobada · vigente (la que se compara con el real; solo una por año), Rechazada (vuelve a Administración para corregirla y se puede editar) y Reemplazada (la que estaba vigente antes de aprobar otra).",
    },
    {
      pregunta: "¿Quién hace qué en Presupuesto?",
      respuesta:
        "Administración crea presupuestos y versiones, carga líneas y envía a aprobación. Gerencia aprueba o rechaza, pero nunca una versión que ella misma elaboró o envió. Administración y la Contadora manejan los conceptos y su mapeo. Gerencia, Administración, la Contadora y Auditoría ven todo; los demás roles solo ven las líneas de los centros de costo de su área y de sus marcas.",
    },
    {
      pregunta: "¿De dónde sale el real?",
      respuesta:
        "De las ventas aceptadas menos notas de crédito, del costo de ventas de los comprobantes, de los gastos aprobados según su categoría y del personal (planilla y cargas, comisiones y bonos), todo sin IGV. Cada fuente entra en un solo concepto, según lo mapeado en Conceptos presupuestales.",
    },
    {
      pregunta: "¿Cómo funciona el semáforo?",
      respuesta:
        "Para un gasto: verde si va hasta el 100 % del presupuesto, ámbar si lo pasa hasta en 5 % y rojo si lo pasa más. Para un ingreso al revés: verde desde el 100 %, ámbar si le falta hasta 5 % y rojo si le falta más. Un gasto sin presupuesto pero con real va en rojo.",
    },
    {
      pregunta: "¿Por qué no puedo enviar mi versión?",
      respuesta:
        "Una versión no se envía si no tiene líneas o si usa conceptos de costo o gasto sin mapeo. Mapéalos en Conceptos presupuestales y vuelve a intentarlo desde Envío y aprobación.",
    },
  ],
};
