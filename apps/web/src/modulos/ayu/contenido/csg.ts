// Ayuda del módulo Consignación (pantallas de Puntos de consignación a App · Conteo). Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasCsg2 } from "./csg-2";

export const ayudaCsg: AyudaModulo = {
  modulo: "CSG",
  resumen:
    "Aquí se maneja la venta en consignación: dejamos mercadería en bodegas, markets y minimarkets sin que la compren, y cobramos solo lo que venden. Cada punto tiene su contrato, su almacén, sus visitas de conteo y sus liquidaciones, con el plazo de 9 días hábiles para facturar lo vendido siempre a la vista.",
  pantallas: {
    "CSG-01": {
      queHaces:
        "Ves todos los puntos de consignación en una lista y, si tienen ubicación, en un mapa (los que no están activos salen atenuados). Arriba tienes cuatro cifras: «Puntos activos» (activos de total), «Stock en puntos» (valor a precio al punto), «Venta del mes» (lo informado en los conteos) y «Liquidaciones en riesgo» (vencidas y por vencer). Cada punto muestra su nombre con razón social y RUC, el estado (Prospecto, Activo, Suspendido o Cerrado), el visitador, el contrato vigente con su comisión o margen y su fecha de fin (o el aviso «Sin contrato vigente»), el stock en el punto en soles y unidades con cuántos lotes están por vencer, la venta del mes, la última visita con los días que pasaron, el semáforo de liquidación y la cantidad de equipos prestados. Si eres visitador, solo ves tus puntos.",
      acciones: [
        {
          boton: "Nuevo punto",
          hace: "Abre «Nuevo punto de consignación». Pide el cliente (solo aparecen los clientes de tipo punto de consignación que aún no son punto), el local que lo abastece, zona, visitador, cada cuántos días se visita (máximo 7), los días de visita, el costo por visita (vacío usa el de la empresa) y latitud y longitud. El cliente debe tener RUC válido. El punto nace como «Prospecto» con su propio almacén de consignación. Solo aparece si tu rol gestiona los puntos.",
        },
        {
          boton: "Buscador y filtros «Estado» y «Visitador»",
          hace: "El buscador encuentra por nombre del punto, razón social o RUC. Los filtros dejan solo un estado o los puntos de un visitador.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Puntos activos» filtra los activos; «Stock en puntos» abre Stock en puntos y vencimientos; «Venta del mes» abre Rentabilidad por punto y «Liquidaciones en riesgo» abre Liquidaciones.",
        },
        { boton: "Clic en un punto o en su pin del mapa", hace: "Abre la ficha del punto." },
      ],
      pasos: [
        "Revisa las cifras de arriba: si «Liquidaciones en riesgo» está en rojo, hay ventas que ya pasaron el plazo para facturar.",
        "Busca el punto por nombre o RUC, o filtra por estado o visitador.",
        "Mira la columna «Liquidación» y los días desde la última visita para saber qué punto necesita atención.",
        "Haz clic en el punto para abrir su ficha.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece mi cliente al crear un punto?",
          respuesta:
            "Solo se listan los clientes de tipo punto de consignación que todavía no tienen punto. Cambia el tipo en la ficha del cliente y revisa que tenga RUC válido: el punto recibe factura por lo vendido.",
        },
        {
          pregunta: "¿Por qué la frecuencia no puede pasar de 7 días?",
          respuesta:
            "Porque lo vendido se factura dentro de 9 días hábiles desde la venta; si se visita menos seguido, no queda margen para facturar a tiempo.",
        },
      ],
      claves: ["bodegas", "minimarkets", "puntos de venta", "consignatarios", "mapa de puntos", "nuevo punto", "tiendas en consignación"],
    },

    "CSG-02": {
      queHaces:
        "Ves todo lo de un punto: su nombre, RUC, razón social, el almacén de consignación y el local que lo abastece. Si el cliente tiene deuda vencida, aparece un aviso con los días de mora; si no tiene contrato vigente, otro aviso dice que no se le puede entregar. Las cifras muestran la venta del mes con unidades vendidas, el margen neto con la comisión, el avance de la meta del mes y la próxima visita (en ámbar si pasaron más de 7 días desde la última). El panel «Datos del punto» tiene dirección, contacto, zona, visitador, frecuencia y días de visita, costo por visita, fecha de apertura y ubicación; el panel «Contrato vigente» muestra número y versión, vigencia, cómo gana el punto, cada cuántos días se liquida, los días de retiro antes de vencer y el archivo firmado. Abajo hay pestañas: «Stock en el punto» (producto, lote, cantidad, vencimiento, alerta y valor), «Visitas» (las últimas 8), «Equipos» y «Contratos».",
      acciones: [
        {
          boton: "Editar",
          hace: "Cambia local, zona, visitador, frecuencia, días y costo de visita y la ubicación. El cliente no se cambia. Solo aparece si tu rol gestiona los puntos.",
        },
        {
          boton: "Activar / Reactivar",
          hace: "Pasa el punto a «Activo». Solo se puede si tiene un contrato aprobado vigente hoy.",
        },
        { boton: "Suspender", hace: "Deja el punto suspendido con un motivo obligatorio; mientras tanto no recibe entregas." },
        {
          boton: "Cerrar",
          hace: "Cierra el punto con motivo obligatorio. No se puede si tiene equipos prestados sin devolver o si aún queda stock en el punto: primero registra la devolución o baja de los equipos y retira los lotes en una visita.",
        },
        { boton: "Nueva entrega", hace: "Solo con el punto activo: abre Nueva entrega con el punto ya elegido." },
        {
          boton: "Contratos / Productos y precios",
          hace: "Abren los contratos del punto y los productos permitidos del contrato vigente.",
        },
        {
          boton: "Pestañas «Stock en el punto», «Visitas», «Equipos» y «Contratos»",
          hace: "Clic en una visita abre la app de esa visita; en un equipo, Equipos prestados; en un contrato, Contrato del punto.",
        },
      ],
      pasos: [
        "Abre el punto desde Puntos de consignación.",
        "Revisa los avisos de arriba: mora del cliente o falta de contrato vigente.",
        "Mira las cifras del mes y la próxima visita.",
        "En la pestaña «Stock en el punto» revisa los lotes con alerta «Retirar» o «Lote retirado».",
        "Usa «Nueva entrega» si el punto necesita mercadería, o «Editar» para cambiar visitador o frecuencia.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se le puede entregar a un punto con mora?",
          respuesta:
            "Si la deuda vencida más antigua del cliente pasa de 15 días, el sistema no deja crear ni despachar entregas hasta que pague. Con menos días solo se muestra el aviso para cobrar antes.",
        },
        {
          pregunta: "¿De quién es la mercadería que está en el punto?",
          respuesta: "Sigue siendo nuestra hasta que el punto la vende. Por eso cada punto tiene su propio almacén en el sistema.",
        },
      ],
      claves: ["ficha del punto", "datos del punto", "suspender punto", "cerrar punto", "activar punto", "mora", "stock del punto"],
    },

    "CSG-03": {
      queHaces:
        "Ves los contratos de consignación. Cada uno muestra su número, el punto y la versión, el estado (Borrador, Vigente, Vencido o Terminado), la vigencia, cómo gana el punto (comisión con su porcentaje y su escala, si tiene, o margen), cada cuántos días se liquida, cuántos productos tiene, el archivo firmado (o el aviso «Falta el archivo») y quién lo aprobó y cuándo. Las vigencias de un mismo punto no se pueden cruzar. Si hay borradores y tú no apruebas, un aviso te recuerda que esperan a gerencia.",
      acciones: [
        {
          boton: "Nuevo contrato",
          hace: "Primero elige un punto en el filtro. Pide vigente desde, vigente hasta (vacío es indefinido), cómo gana el punto (comisión sobre la venta o margen), la comisión (hasta 40 %), cada cuántos días se liquida, los días para retirar antes de vencer y la ruta del contrato firmado. Queda en borrador. Solo aparece si tu rol gestiona los puntos.",
        },
        {
          boton: "Aprobar",
          hace: "Solo para contratos en borrador y si tu rol aprueba contratos. Exige el archivo firmado, al menos un producto permitido y que la vigencia no choque con otro contrato vigente del punto. En un contrato a margen, cada producto debe tener precio sugerido mayor que el precio al punto.",
        },
        {
          boton: "Nueva versión",
          hace: "En un contrato vigente, abre un contrato nuevo con las mismas condiciones, que empieza donde termina el actual. Queda en borrador hasta que lo aprueben.",
        },
        {
          boton: "Terminar",
          hace: "Pide un motivo y termina el contrato con fecha de hoy; después no se entrega más mercadería con él. Solo funciona en contratos vigentes.",
        },
        { boton: "Productos", hace: "Abre los productos permitidos y precios de ese contrato." },
        { boton: "Filtro «Punto»", hace: "Deja solo los contratos de un punto. Clic en un contrato abre la ficha del punto." },
      ],
      pasos: [
        "Elige el punto en el filtro «Punto».",
        "Pulsa «Nuevo contrato» y llena vigencia, forma de pago al punto, días de liquidación y retiro, y la ruta del archivo firmado.",
        "Pulsa «Productos» y agrega los productos permitidos con sus precios.",
        "Pide a gerencia que lo apruebe con «Aprobar».",
        "Con el contrato vigente, activa el punto desde su ficha.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo aprobar un contrato que yo redacté?",
          respuesta: "La aprobación es de gerencia: solo aparece «Aprobar» si tu rol aprueba contratos.",
        },
        {
          pregunta: "¿Qué diferencia hay entre comisión y margen?",
          respuesta:
            "Con comisión, el punto se queda con un porcentaje de lo que vende y facturamos el resto. Con margen, el punto gana la diferencia entre su precio de venta y el precio al punto de cada producto, y le facturamos el precio al punto.",
        },
        {
          pregunta: "¿Por qué no veo «Terminar» en un borrador?",
          respuesta: "Puede que lo veas, pero el sistema solo termina contratos vigentes: un borrador simplemente no se aprueba.",
        },
      ],
      claves: ["contrato de consignación", "comisión", "margen", "vigencia", "aprobar contrato", "nueva versión", "acta firmada"],
    },

    "CSG-04": {
      queHaces:
        "Ves los productos permitidos de un contrato. Arriba aparece el número del contrato, el punto y su estado. Cada producto muestra su nombre, el código y el costo estándar, el precio al punto, el precio sugerido al público, cuánto gana el punto en soles y %, nuestro margen (en rojo si baja de 15 %, en ámbar si baja de 25 %), el mínimo y máximo en el punto, cuánto hay hoy en el punto (en rojo si pasa el máximo, en ámbar si está bajo el mínimo) y si está habilitado. Solo se entregan los productos habilitados, al precio al punto. Si el contrato ya no está vigente, sus productos se muestran solo como referencia.",
      acciones: [
        {
          boton: "Agregar producto",
          hace: "Pide el producto, precio al punto (mayor que cero), precio sugerido al público, mínimo y máximo en el punto (el máximo es obligatorio y no menor que el mínimo). En contratos a margen, el sugerido debe ser mayor que el precio al punto. Un producto no se repite en el mismo contrato. Solo en contratos en borrador o vigentes y si tu rol gestiona los puntos.",
        },
        { boton: "Clic en un producto", hace: "Abre su edición: cambias precios, mínimo y máximo. El producto no se cambia." },
        { boton: "Interruptor «Habilitado»", hace: "Habilita o deshabilita el producto para nuevas entregas." },
        { boton: "Filtro «Contrato»", hace: "Elige el contrato que ves. Si no eliges, se muestra el primero vigente." },
      ],
      pasos: [
        "Elige el contrato en el filtro «Contrato».",
        "Pulsa «Agregar producto» y elige el producto.",
        "Escribe el precio al punto y el precio sugerido al público.",
        "Pon el mínimo y el máximo que debe haber en el punto.",
        "Revisa la columna «Nuestro margen» para no dejar productos en rojo.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si una entrega deja al punto sobre el máximo?",
          respuesta:
            "La entrega pide un motivo y solo la puede hacer quien tiene autorización de gerencia para superar el máximo.",
        },
      ],
      claves: ["precios de consignación", "precio al punto", "precio sugerido", "stock máximo", "stock mínimo", "productos permitidos", "surtido del punto"],
    },

    "CSG-05": {
      queHaces:
        "Ves las congeladoras, conservadoras, exhibidoras y anaqueles que la empresa presta a los puntos en comodato. Arriba tienes tres cifras: «Equipos prestados» con su valor en activos, «Sin revisar a tiempo» (más de 7 días sin foto) y «Congeladoras sobre −15 °C» en la última lectura. Cada equipo muestra su código y tipo con la descripción, el punto, el estado (Prestado, Devuelto o De baja), la fecha de entrega con el archivo del comodato, el valor, la última revisión con la hora de la foto y la temperatura (en rojo si una congeladora pasa de −15 °C). La revisión se registra sola cuando el visitador cierra una visita con la foto del equipo.",
      acciones: [
        {
          boton: "Prestar equipo",
          hace: "Pide punto (no cerrado), tipo, código de activo, serie, valor, descripción, la ruta del comodato firmado (obligatoria) y la fecha de entrega. Solo aparece si tu rol gestiona los equipos.",
        },
        { boton: "Devuelto", hace: "Registra que el equipo volvió a nuestro almacén, con un motivo opcional." },
        { boton: "Baja", hace: "Da de baja el equipo si se perdió o se dañó sin arreglo. El motivo es obligatorio." },
        {
          boton: "Filtros «Punto», «Estado» y «Tipo»",
          hace: "Al abrir se ven solo los prestados; cambia el estado para ver devueltos o de baja. Las cifras de arriba siguen los filtros.",
        },
        { boton: "Clic en un equipo", hace: "Abre la ficha del punto donde está." },
      ],
      pasos: [
        "Pulsa «Prestar equipo».",
        "Elige el punto y el tipo de equipo.",
        "Escribe el código de activo, la serie y el valor.",
        "Escribe la ruta del comodato firmado y la fecha de entrega.",
        "Pulsa «Registrar préstamo».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cerrar un punto?",
          respuesta: "Tiene equipos prestados sin devolver. Registra «Devuelto» o «Baja» en cada uno antes de cerrarlo.",
        },
        {
          pregunta: "¿Cómo se actualiza la última revisión?",
          respuesta:
            "En cada visita el visitador toma la foto del equipo con la temperatura del termómetro. Al cerrar la visita, esa lectura pasa a ser la última revisión.",
        },
      ],
      claves: ["comodato", "congeladora prestada", "exhibidora", "temperatura del equipo", "activos en puntos", "devolver equipo", "baja de equipo"],
    },

    "CSG-06": {
      queHaces:
        "Ves las entregas de mercadería a los puntos y armas nuevas. La mercadería sale del local que abastece al punto con su guía de remisión de motivo consignación y entra al almacén del punto. Cada entrega muestra su número y el punto, la fecha, el estado (Borrador, Despachada o Anulada), las unidades, el valor a precio al punto y la guía (o el aviso «Sin guía»). Al abrir una entrega ves sus líneas con producto, lote, vencimiento, cantidad e importe, quién la preparó y de qué almacén sale.",
      acciones: [
        {
          boton: "Nueva entrega",
          hace: "Pide el punto (solo activos), la fecha y los productos del contrato con su cantidad; el lote es opcional y, si lo dejas vacío, el sistema toma los que vencen primero. Cada lote debe estar liberado y tener la vida útil mínima (10 días). Debajo de cada línea ves de qué almacén sale y cuánto hay en el punto frente a su máximo. Si se pasa el máximo, pide un motivo y autorización de gerencia. No deja guardar si el punto no tiene contrato vigente o el cliente tiene más de 15 días de mora. Solo aparece si tu rol despacha entregas o gestiona los puntos.",
        },
        {
          boton: "Registrar guía",
          hace: "En una entrega en borrador, escribe la serie y el número de la guía de remisión emitida (por ejemplo T001-00000031). Solo si tu rol despacha entregas.",
        },
        {
          boton: "Despachar",
          hace: "Con la guía registrada, escribe quién recibe en el punto y despacha: el stock sale del local, entra al punto y queda anotado en el Registro de consignaciones. Vuelve a revisar contrato y mora.",
        },
        {
          boton: "Anular",
          hace: "Solo para entregas en borrador, con motivo. Una entrega despachada no se anula: se corrige con un reverso en el Registro y una devolución en la visita.",
        },
        { boton: "Filtros «Punto» y «Estado»", hace: "Dejan solo las entregas de un punto o de un estado." },
      ],
      pasos: [
        "Pulsa «Nueva entrega» y elige el punto y la fecha.",
        "Agrega los productos y la cantidad; deja el lote en automático o elige uno.",
        "Si alguna línea pasa el máximo del punto, escribe el motivo.",
        "Pulsa «Guardar borrador».",
        "Abre la entrega, registra la serie y número de la guía y pulsa «Registrar guía».",
        "Escribe quién recibe y pulsa «Despachar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un lote aparece deshabilitado con «poca vida útil»?",
          respuesta:
            "Le quedan menos días de los que exige la consignación (10). No se deja en el punto porque vencería antes de venderse.",
        },
        {
          pregunta: "¿Por qué no puedo despachar?",
          respuesta:
            "Falta registrar la guía de remisión, el punto ya no tiene contrato vigente o el cliente pasó los 15 días de mora.",
        },
      ],
      claves: ["entrega a consignación", "despacho", "guía de remisión", "reponer mercadería", "lotes por vencimiento", "enviar al punto", "dejar mercadería"],
    },

    "CSG-07": {
      queHaces:
        "Ves el libro de consignaciones: cada entrega, venta informada, devolución, retiro por vencer, sobrante y reverso queda anotado y nunca se edita ni se borra. Cada movimiento muestra la fecha, el tipo, el punto con su RUC, el producto con lote y vencimiento, la cantidad (positiva si entra al punto, negativa si sale), el importe con su precio unitario, la guía, la liquidación y su factura (o «sin facturar») y el motivo. Si eres visitador, solo ves tus puntos.",
      acciones: [
        {
          boton: "Exportar a Excel",
          hace: "Descarga los movimientos con los filtros puestos, en un archivo que se abre en Excel. Solo aparece si tu rol puede exportar el registro.",
        },
        {
          boton: "Reversar",
          hace: "Corrige un error agregando un movimiento inverso con un motivo; el original queda marcado «Reversado». Un reverso no se vuelve a reversar y cada movimiento admite un solo reverso. En pantalla no aparece para movimientos ya liquidados. Solo si tu rol gestiona los puntos.",
        },
        {
          boton: "Buscador y filtros «Punto», «Movimiento», «Desde» y «Hasta»",
          hace: "El buscador encuentra por punto, producto, lote o motivo. Los filtros dejan un punto, un tipo de movimiento o un rango de fechas.",
        },
        { boton: "Ordenar por «Fecha» o «Importe»", hace: "Pulsa el encabezado de la columna para ordenar." },
      ],
      pasos: [
        "Elige el punto y el rango de fechas que necesitas.",
        "Si buscas algo puntual, filtra por tipo de movimiento o escribe el lote.",
        "Si hay un error, pulsa «Reversar» en ese movimiento y escribe el motivo.",
        "Pulsa «Exportar a Excel» para guardar o presentar el libro.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo borrar un movimiento equivocado?",
          respuesta:
            "El libro es la prueba de lo que se dejó y se vendió en cada punto. Un error se corrige con un reverso, que deja el original y explica el motivo.",
        },
      ],
      claves: ["libro de consignaciones", "kardex del punto", "movimientos", "reverso", "exportar registro", "SUNAT", "historial del punto"],
    },

    "CSG-08": {
      queHaces:
        "Ves la agenda de visitas de una semana, de lunes a domingo, en una columna por día. Las visitas salen de la frecuencia y los días de visita de cada punto; los feriados aparecen marcados. Arriba tienes el cumplimiento (hechas sobre las que ya debían hacerse), las programadas de la semana, las hechas con conteo cerrado y las no cumplidas. Cada visita muestra el punto, su estado (Planificada, En curso, Hecha, No cumplida o Cancelada), si es «Urgente», el visitador, de qué fecha se movió y el motivo si no se cumplió. Si eres visitador, solo ves tus visitas.",
      acciones: [
        {
          boton: "Programar la semana",
          hace: "Crea las visitas que faltan en la semana para los puntos activos, según su frecuencia, sin duplicar las que ya existen un día antes o después. Solo si tu rol gestiona los puntos o ve todas las visitas.",
        },
        {
          boton: "Feriados",
          hace: "Agrega o quita feriados. Se usan para no programar visitas y para contar los días hábiles del plazo de facturación.",
        },
        {
          boton: "Mover",
          hace: "Cambia la fecha de una visita planificada con un motivo obligatorio. No deja pasar de 7 días desde la última visita hecha.",
        },
        { boton: "No cumplida", hace: "Marca una visita planificada como no cumplida, con motivo." },
        {
          boton: "Flechas, «Esta semana» y filtro «Visitador»",
          hace: "Cambian la semana que ves o dejan solo las visitas de un visitador.",
        },
        { boton: "Clic en el nombre del punto", hace: "Abre la app de esa visita." },
      ],
      pasos: [
        "Elige la semana con las flechas.",
        "Pulsa «Programar la semana» para crear las visitas que faltan.",
        "Si un punto no puede recibir ese día, pulsa «Mover», elige la nueva fecha y escribe el motivo.",
        "Si la visita no se hizo, pulsa «No cumplida» y escribe el motivo.",
        "Revisa el cumplimiento de la semana arriba.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja mover una visita a más adelante?",
          respuesta:
            "Pasarían más de 7 días desde la última visita hecha y no quedaría margen para facturar lo vendido dentro de los 9 días hábiles.",
        },
        {
          pregunta: "¿De dónde salen las visitas urgentes?",
          respuesta:
            "Cuando calidad retira del mercado un lote que está en un punto, el sistema crea una visita urgente para hoy y avisa al visitador y a administración.",
        },
      ],
      claves: ["agenda de visitas", "ruta del visitador", "reprogramar visita", "feriados", "cumplimiento de visitas", "visita urgente", "calendario"],
    },

    "CSG-09": {
      queHaces:
        "Es la app del visitador para trabajar una visita desde el celular, paso a paso: Conteo, Retiros, Fotos y equipo, y Reposición. Si entras sin elegir visita, ves tus visitas de hoy y las que tienes en curso. Primero registras la llegada con el GPS. En Conteo ves cada producto y lote del punto con lo que había, lo entregado desde entonces y el teórico; escribes lo contado y el sistema calcula lo vendido y su importe (vendido = teórico − contado − devuelto − retirado). Si cuentas más de lo que debería haber, marca un sobrante y pide su motivo. Abajo puedes poner la fecha de la venta si el punto la informa. Con la visita cerrada, ves el resultado del conteo y la venta informada.",
      acciones: [
        {
          boton: "Llegué al punto",
          hace: "Toma tu ubicación y registra la llegada. Debes estar a menos de 150 m del pin del punto; si estás más lejos, te pide un motivo para registrarla. Sin llegada no se puede contar.",
        },
        { boton: "Contado", hace: "Escribe lo que hay en el anaquel y la congeladora. Se guarda solo al salir del campo." },
        {
          boton: "Fecha de la venta (si el punto la informa)",
          hace: "Si la dejas vacía, se toma el día siguiente a la visita anterior. Esta fecha define el plazo de 9 días hábiles para facturar.",
        },
        {
          boton: "Cerrar visita",
          hace: "Registra la venta, los sobrantes, las devoluciones y los retiros con lo contado; después no se edita. Exige contar todas las líneas, el motivo de cada sobrante y devolución, las fotos de exhibición mínimas y la foto de cada equipo prestado con su temperatura.",
        },
        { boton: "Pasos «Conteo», «Retiros», «Fotos y equipo» y «Reposición»", hace: "Cambian de paso dentro de la misma visita." },
      ],
      pasos: [
        "Elige la visita de hoy.",
        "Pulsa «Llegué al punto» con el GPS activado.",
        "Cuenta cada producto y lote y escribe la cantidad en «Contado».",
        "Si sale un sobrante, escribe su motivo.",
        "Completa Retiros y Fotos y equipo.",
        "Pulsa «Cerrar visita» y luego revisa la Reposición.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si se corta la señal mientras cuento?",
          respuesta:
            "Cada cantidad se guarda en el borrador de la visita al salir del campo. Si una no se pudo guardar, verás el aviso de error: vuelve a escribirla cuando tengas señal.",
        },
        {
          pregunta: "¿Por qué vendido sale cero y aparece «Sobran»?",
          respuesta:
            "Contaste más de lo que debería haber. La diferencia es sobrante, nunca venta negativa, y necesita su motivo para cerrar la visita.",
        },
      ],
      claves: ["app del visitador", "conteo en el punto", "inventario del punto", "llegada con GPS", "cerrar visita", "vendido", "sobrante"],
    },

    // De App · Retiros y devoluciones en adelante: contenido/csg-2.ts.
    ...pantallasCsg2,
  },
  preguntas: [
    {
      pregunta: "¿Cuál es el recorrido completo de una consignación?",
      respuesta:
        "Se crea el punto, se le registra un contrato con sus productos y precios, gerencia lo aprueba y el punto se activa. Luego se le hace una entrega con guía de remisión. En cada visita el visitador cuenta, retira lo que vence, toma fotos y cierra la visita: así se registra lo vendido. Lo vendido se liquida, se aprueba y se factura dentro de los 9 días hábiles.",
    },
    {
      pregunta: "¿Cómo se sabe cuánto vendió un punto?",
      respuesta:
        "Por el conteo de la visita: lo que había más lo entregado, menos lo contado, menos lo devuelto y retirado. Esa diferencia es lo vendido y se valoriza al precio al punto del contrato.",
    },
    {
      pregunta: "¿Desde cuándo corre el plazo para facturar?",
      respuesta:
        "Desde la primera venta del período: la fecha que informa el punto o, si no la informa, el día siguiente a la visita anterior. Son 9 días hábiles, sin contar sábados, domingos ni los feriados del calendario.",
    },
    {
      pregunta: "¿Qué hago cuando calidad retira un lote que está en un punto?",
      respuesta:
        "El sistema crea una visita urgente para hoy y avisa al visitador. En la visita, el paso Retiros propone retirar todo ese lote: aplícalo y cierra la visita. Puedes ver dónde está el lote en Stock en puntos y vencimientos.",
    },
    {
      pregunta: "¿Qué ve un visitador?",
      respuesta:
        "Solo sus puntos, sus visitas y lo que corresponde a ellos en las listas del módulo. Quien tiene permiso para ver todas las visitas ve todos los puntos.",
    },
  ],
};
