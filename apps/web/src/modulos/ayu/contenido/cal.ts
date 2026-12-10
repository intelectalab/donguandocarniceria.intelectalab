// Ayuda del módulo Calidad. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaCal: AyudaModulo = {
  modulo: "CAL",
  resumen:
    "Aquí queda la evidencia de calidad e inocuidad: checklists por etapa, temperaturas de cámaras, vitrinas y vehículos, liberación de lotes, no conformidades con sus acciones, registros sanitarios DIGESA y SENASA, reclamos de clientes y el plan de limpieza y BPM. Solo Calidad libera, retiene o rechaza un lote.",
  pantallas: {
    "CAL-01": {
      queHaces:
        "Armas las plantillas de checklist que luego se llenan en las inspecciones. Cada checklist tiene una etapa (recepción, proceso, producción, empaque, almacenamiento, despacho, limpieza o buenas prácticas) y sus preguntas. En la lista ves el código, la versión, cuántas preguntas tiene (y cuántas son críticas), en cuántas programaciones se usa, su último uso y su estado: «Borrador», «Activo» o «Retirado». Arriba se recuerda la regla: una inspección es conforme con el puntaje mínimo o más y sin ningún ítem crítico no conforme.",
      acciones: [
        { boton: "Nuevo checklist", hace: "Abre el formulario para crear un checklist en borrador con código, nombre, etapa y preguntas. Solo aparece si tu rol gestiona checklists (Calidad)." },
        {
          boton: "Agregar pregunta",
          hace: "Agrega una pregunta y eliges su tipo de respuesta: «Sí o no», «Número», «Texto» o «Foto». En «Número» pones el mínimo y el máximo aceptables. Marca «Crítico» si una respuesta no conforme debe hacer fallar toda la inspección, y «Pide foto» si la respuesta necesita foto.",
        },
        { boton: "Guardar", hace: "Guarda el checklist mientras está en borrador. Un checklist activo o retirado ya no se edita." },
        {
          boton: "Activar",
          hace: "Pone en uso el borrador. Necesita al menos una pregunta. Si había una versión activa del mismo código, esa pasa a retirada y sus programaciones pasan a la nueva versión.",
        },
        {
          boton: "Crear nueva versión",
          hace: "En un checklist activo o retirado, copia sus preguntas a una nueva versión en borrador para que la cambies. Solo puede haber un borrador por código.",
        },
        { boton: "Filtro «Etapa» y buscador", hace: "Filtra la lista por etapa y busca por código o nombre." },
      ],
      pasos: [
        "Pulsa «Nuevo checklist» y escribe el código, el nombre y la etapa.",
        "Agrega las preguntas con su tipo de respuesta; en las numéricas pon el rango aceptable.",
        "Marca como «Crítico» lo que no puede fallar (por ejemplo, la temperatura de recepción) y «Pide foto» donde haga falta evidencia.",
        "Pulsa «Guardar» y revisa el borrador.",
        "Cuando esté listo, pulsa «Activar» para que se pueda usar en inspecciones y programaciones.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cambiar las preguntas de un checklist?",
          respuesta:
            "Un checklist activo o retirado no se edita, para no alterar las inspecciones ya hechas con él. Ábrelo, pulsa «Crear nueva versión», cambia el borrador y actívalo.",
        },
        {
          pregunta: "¿Qué pasa con las programaciones al activar una nueva versión?",
          respuesta: "Pasan solas a la nueva versión y la anterior queda retirada. No tienes que volver a programar nada.",
        },
      ],
      claves: ["plantilla", "checklist", "lista de verificación", "preguntas", "ítem crítico", "versión"],
    },

    "CAL-02": {
      queHaces:
        "Defines qué checklist se hace, en qué local y área, cada cuánto y qué rol lo hace. Cada mañana el sistema genera las tareas del día a partir de estas programaciones: por turno (mañana y tarde), diarias, semanales en su día y mensuales el día 1. En la columna «Hoy» ves las tareas del día con su color: verde si se hizo, ámbar si está pendiente y rojo si quedó incumplida. Una tarea sin hacer al final del día queda incumplida.",
      acciones: [
        {
          boton: "Nueva programación",
          hace: "Abre el formulario con «Checklist», «Local», «Área», «Frecuencia», «Día» (solo si es semanal), «Responsable» (el rol), «Desde» y «Estado». Solo aparece si tu rol gestiona checklists.",
        },
        { boton: "Clic en una programación", hace: "Abre la programación para editarla o ponerla «Inactiva». Solo si gestionas checklists." },
        { boton: "Filtro «Frecuencia»", hace: "Muestra solo las programaciones por turno, diarias, semanales o mensuales." },
      ],
      pasos: [
        "Pulsa «Nueva programación».",
        "Elige el checklist, el local y escribe el área (por ejemplo, «Sala de despiece»).",
        "Elige la frecuencia; si es semanal, elige el día.",
        "Elige el rol responsable y, si quieres, la fecha desde la que rige.",
        "Pulsa «Guardar». Las tareas aparecerán desde la siguiente generación diaria.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo dejo de generar tareas sin borrar la programación?",
          respuesta: "Abre la programación y cambia «Estado» a «Inactiva». Las inactivas no generan tareas.",
        },
      ],
      claves: ["programar checklist", "frecuencia", "turno", "tareas del día", "calendario de inspecciones"],
    },

    "CAL-03": {
      queHaces:
        "Llenas un checklist desde el celular o la tableta y consultas las inspecciones hechas. En «Nueva inspección» eliges el checklist, el lote si aplica, el área y el turno, y respondes cada pregunta. Mientras respondes ves el puntaje en vivo y un aviso si un ítem crítico quedó no conforme. En «Inspecciones» ves el historial con número, checklist, lote u orden, fecha, inspector, puntaje y resultado.",
      acciones: [
        {
          boton: "Pestañas «Nueva inspección» e «Inspecciones»",
          hace: "Cambian entre llenar una inspección y ver el historial. Al terminar una inspección pasas solo al historial.",
        },
        {
          boton: "«Sí, conforme» / «No», «Conforme» / «No conforme»",
          hace: "Responden las preguntas. Las de número se marcan solas como conformes si el valor cae dentro del rango que se muestra. Las preguntas con foto piden la ruta de la foto.",
        },
        {
          boton: "Terminar inspección",
          hace: "Se habilita cuando respondiste todas las preguntas. Calcula el resultado: no conforme si algún ítem crítico falló, aunque el puntaje alcance el mínimo; si no, conforme con el puntaje mínimo o más. Una inspección no conforme avisa a Calidad.",
        },
        { boton: "Filtros «Resultado» y «Etapa»", hace: "En «Inspecciones», filtran el historial. El buscador encuentra por número, checklist, lote o inspector." },
        { boton: "Clic en una inspección", hace: "Abre sus respuestas, una por una, con su conformidad y las observaciones." },
      ],
      pasos: [
        "En «Nueva inspección», elige el checklist.",
        "Si inspeccionas un lote de recepción, proceso o empaque, elígelo en «Lote». Escribe el área y elige el turno.",
        "Responde cada pregunta; en las numéricas escribe el valor medido.",
        "Si alguna pregunta pide foto, escribe la ruta de la foto.",
        "Agrega «Observaciones» si hace falta y pulsa «Terminar inspección».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué salió no conforme si el puntaje era alto?",
          respuesta: "Porque un ítem marcado como crítico quedó no conforme. Un solo crítico fallido hace no conforme toda la inspección.",
        },
        {
          pregunta: "¿Para qué sirve elegir el lote?",
          respuesta:
            "Una inspección conforme de proceso, producción o empaque del lote es lo que Calidad necesita para liberarlo en Lotes por liberar. Sin ella el lote no se libera.",
        },
      ],
      claves: ["inspeccionar", "llenar checklist", "auditoría", "puntaje", "conforme", "no conforme"],
    },

    "CAL-04": {
      queHaces:
        "Registras los puntos donde se controla la temperatura: cámaras de frío, congeladoras, ollas o marmitas, vehículos, vitrinas y producto. Cada punto tiene su rango en °C, cada cuánto se lee y, si corresponde, su equipo, almacén o vehículo. En la lista ves la última lectura (verde si estuvo en rango, roja si no) y el estado del punto: «Al día», «Lectura atrasada» o «Excursión abierta».",
      acciones: [
        {
          boton: "Nuevo punto",
          hace: "Abre el formulario con código, nombre, tipo, local, equipo o vehículo, almacén, mínimo y máximo en °C, cada cuántos minutos se lee y estado. Solo aparece si tu rol gestiona checklists (Calidad).",
        },
        {
          boton: "«Tiene sensor»",
          hace: "Indica que las lecturas llegan solas desde un sensor. Igual se puede registrar a mano.",
        },
        { boton: "Clic en un punto", hace: "Abre el punto para editar su rango, frecuencia o estado. Un punto «Inactivo» ya no aparece para registrar lecturas." },
        { boton: "Filtro «Tipo»", hace: "Muestra solo cámaras, congeladoras, ollas, vehículos, vitrinas o producto." },
      ],
      pasos: [
        "Pulsa «Nuevo punto».",
        "Escribe el código y el nombre, y elige el tipo y el local.",
        "Si es un vehículo, elige su placa; si no, elige el equipo si lo tiene.",
        "Elige el almacén si el punto guarda stock: así la excursión sabrá qué lotes estuvieron expuestos.",
        "Escribe el mínimo, el máximo y cada cuántos minutos se lee, y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo un punto queda «Lectura atrasada»?",
          respuesta: "Cuando pasa su tiempo de lectura, más un margen de tolerancia, sin que nadie registre la temperatura.",
        },
      ],
      claves: ["cámara de frío", "congeladora", "termómetro", "rango de temperatura", "cadena de frío", "vitrina"],
    },

    "CAL-05": {
      queHaces:
        "Registras la temperatura leída en un punto, pensado para hacerlo rápido desde el celular. Al elegir el punto ves su tipo, su rango y la última lectura; si el valor que escribes está fuera de rango, se avisa antes de guardar. Abajo está la lista de lecturas con hora, punto, temperatura, rango y quién leyó (o «sensor»).",
      acciones: [
        {
          boton: "Registrar lectura",
          hace: "Guarda la temperatura con su comentario. Una lectura fuera de rango abre una excursión (o suma a la que ya está abierta) y avisa a Calidad, Producción y Almacén. Una lectura en rango marca el fin de la excursión, pero esta sigue abierta hasta que Calidad la cierre.",
        },
        {
          boton: "Aprobar carga",
          hace: "Aparece en la lista para un vehículo con lectura fuera de rango. Solo Calidad la aprueba; mientras no la apruebe, el vehículo no puede cargar. Los demás ven «Por aprobar».",
        },
        { boton: "Buscador", hace: "Encuentra lecturas por punto." },
      ],
      pasos: [
        "Elige el punto. Los atrasados aparecen marcados como «atrasado».",
        "Mira el rango y escribe la temperatura en °C.",
        "Si quieres, escribe un comentario (por ejemplo, «Puerta abierta por carga»).",
        "Pulsa «Registrar lectura» y revisa el mensaje: dentro o fuera de rango.",
      ],
      dudas: [
        {
          pregunta: "Me equivoqué al escribir una temperatura, ¿la puedo borrar?",
          respuesta: "No. Las lecturas no se editan ni se borran. Registra la lectura correcta y explícalo en el comentario.",
        },
        {
          pregunta: "¿Por qué el vehículo no puede cargar?",
          respuesta: "Su última lectura está fuera de rango o no tiene lectura. Registra la temperatura y, si sigue fuera, pide a Calidad que pulse «Aprobar carga».",
        },
      ],
      claves: ["temperatura", "lectura", "registrar temperatura", "termómetro", "vehículo", "cadena de frío"],
    },

    "CAL-06": {
      queHaces:
        "Ves cada salida de rango de un punto agrupada en una excursión: cuándo empezó, cuánto duró (o «Sigue fuera»), la peor lectura y cuántos grados se salió, el rango, cuántas lecturas tuvo y la no conformidad si se abrió una. Una excursión empieza con la primera lectura fuera de rango y termina cuando vuelve al rango, pero sigue abierta hasta que Calidad registre la acción tomada.",
      acciones: [
        { boton: "Filtro «Estado»", hace: "Muestra las excursiones «Abierta» (así abre la pantalla) o «Cerrada»." },
        { boton: "Clic en una excursión", hace: "Abre su detalle con todas sus lecturas: hora, temperatura y quién leyó." },
        {
          boton: "Cerrar excursión",
          hace: "Pide la «Acción tomada». Si marcas «Abrir una no conformidad» y eliges la gravedad, se crea la no conformidad de temperatura junto con el cierre. Solo Calidad cierra excursiones.",
        },
      ],
      pasos: [
        "Deja el filtro en «Abierta» para ver las pendientes.",
        "Abre la excursión y revisa sus lecturas y la peor temperatura.",
        "Escribe la acción tomada (por ejemplo, traslado de producto a otra cámara).",
        "Si el producto pudo afectarse, marca «Abrir una no conformidad» y elige la gravedad.",
        "Pulsa «Cerrar excursión».",
      ],
      dudas: [
        {
          pregunta: "La temperatura ya volvió al rango, ¿por qué la excursión sigue abierta?",
          respuesta: "Volver al rango solo marca su fin. La excursión se cierra cuando Calidad escribe la acción tomada.",
        },
      ],
      claves: ["excursión", "alerta de temperatura", "fuera de rango", "desviación", "lotes expuestos"],
    },

    "CAL-07": {
      queHaces:
        "Decides sobre los lotes de producción y despiece, que nacen en cuarentena. La lista muestra lote, producto, fecha de producción, vencimiento (con los días que faltan o «vencido»), stock, la última inspección y alertas como no conformidades abiertas, «Desvío crítico» o «DIGESA». Al abrir un lote ves sus inspecciones, los puntos de control de su orden, sus no conformidades, las decisiones anteriores y los avisos de lo que impide liberarlo.",
      acciones: [
        {
          boton: "Filtro «Estado»",
          hace: "Muestra «Por decidir» (en cuarentena y retenidos, así abre la pantalla), «En cuarentena», «Retenidos», «Liberados» o «Rechazados». El buscador encuentra por lote, producto, SKU u orden.",
        },
        {
          boton: "Liberar / «Liberar con observación»",
          hace: "Liberan el lote para la venta. En «Mover a» puedes pasar el stock fuera de cuarentena a otro almacén. «Liberar con observación» exige escribir la observación. Se rechaza si hay algún aviso pendiente en la ficha.",
        },
        { boton: "Retener", hace: "Deja el lote retenido. Exige motivo." },
        { boton: "Rechazar", hace: "Rechaza el lote. Exige motivo y destino: «Merma» o «Reproceso»." },
      ],
      pasos: [
        "Deja el filtro en «Por decidir» y abre el lote.",
        "Lee los avisos amarillos: dicen qué falta para poder liberar.",
        "Revisa las inspecciones, los puntos de control de la orden y las no conformidades.",
        "En «Decisión», elige «Liberar», «Liberar con observación», «Retener» o «Rechazar».",
        "Escribe el motivo u observación (obligatorio salvo en «Liberar») y, si liberas, elige a dónde mover el stock.",
        "Pulsa el botón de la decisión.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo liberar el lote?",
          respuesta:
            "Un lote no se libera si: no tiene una inspección conforme de proceso, producción o empaque; tiene no conformidades abiertas; su orden tuvo un punto crítico fuera de rango sin una no conformidad cerrada; es un producto DIGESA sin registro sanitario vigente; o ya venció. Tampoco lo libera quien registró el lote o supervisó su orden: lo hace otra persona de Calidad.",
        },
        {
          pregunta: "¿Por qué no veo el bloque «Decisión»?",
          respuesta: "Solo Calidad decide sobre los lotes. Si tu rol no puede, verás el aviso «Solo Calidad decide sobre el lote».",
        },
      ],
      claves: ["liberar lote", "cuarentena", "retener lote", "rechazar lote", "liberación", "lote bloqueado"],
    },

    "CAL-08": {
      queHaces:
        "Registras y sigues las no conformidades: qué pasó, su origen (recepción, proceso, empaque, temperatura, proveedor, reclamo de cliente, auditoría, equipo, punto crítico u otro), su gravedad, el lote, proveedor o equipo afectado, el responsable y el plazo. La lista muestra el avance de sus acciones (hechas sobre total) y su estado: «Abierta», «En curso», «En verificación» o «Cerrada». El plazo vencido se ve en rojo.",
      acciones: [
        {
          boton: "Nueva no conformidad",
          hace: "Abre el formulario con origen, gravedad, descripción, local, lote, proveedor, equipo, responsable y plazo. Si no eliges responsable, queda una persona de Calidad; si no pones plazo, se calcula por la gravedad (2 días crítica, 7 mayor, 15 menor). Una crítica sobre un lote lo retiene al momento.",
        },
        { boton: "Agregar acción", hace: "En la ficha, agrega una corrección, acción correctiva o preventiva con descripción, responsable y plazo. La primera acción pasa la no conformidad a «En curso»." },
        { boton: "Hecha / «Verificar»", hace: "«Hecha» marca la acción terminada y pide su evidencia. «Verificar» lo hace Calidad sobre una acción hecha." },
        {
          boton: "Cerrar",
          hace: "Abre el cierre con «Causa raíz» (obligatoria), «Notas de cierre» y la casilla «Se verificó la eficacia de las acciones». Solo Calidad cierra. Pide al menos una acción correctiva y ninguna acción pendiente.",
        },
        { boton: "Filtros «Estado» y «Gravedad»", hace: "Filtran la lista. El buscador encuentra por número, descripción, lote o responsable." },
      ],
      pasos: [
        "Pulsa «Nueva no conformidad», elige origen y gravedad y describe lo que pasó.",
        "Indica el lote, proveedor o equipo afectado, el responsable y el plazo, y pulsa «Registrar».",
        "En la ficha, pulsa «Agregar acción» para cada corrección o acción correctiva.",
        "Cuando cada acción se termine, márcala «Hecha» con su evidencia; Calidad la verifica.",
        "Con las acciones terminadas, pulsa «Cerrar», escribe la causa raíz y «Confirmar cierre».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja cerrar la no conformidad?",
          respuesta:
            "Falta la causa raíz, no hay ninguna acción correctiva registrada, o queda alguna acción pendiente. Termina las acciones pendientes y vuelve a intentarlo.",
        },
        {
          pregunta: "¿Qué pasa con el lote cuando la no conformidad es crítica?",
          respuesta:
            "Queda retenido al registrarla. Mientras la no conformidad siga abierta, el lote no se puede liberar en Lotes por liberar.",
        },
      ],
      claves: ["no conformidad", "NC", "desvío", "incidencia", "causa raíz", "acción correctiva"],
    },

    "CAL-09": {
      queHaces:
        "Ves todas las acciones de las no conformidades en una sola lista: correcciones, acciones correctivas y preventivas, con su no conformidad, gravedad, responsable, plazo, evidencia y estado («Pendiente», «Hecha», «Verificada» o «Anulada»). Abre mostrando las pendientes, ordenadas por plazo; el plazo vencido se ve en rojo. Quien hace la acción adjunta su evidencia y Calidad la verifica.",
      acciones: [
        {
          boton: "Hecha",
          hace: "En una acción pendiente, pide la evidencia (foto, documento u orden, al menos 3 caracteres) y la marca hecha. Aparece si tu rol puede registrar acciones.",
        },
        { boton: "Verificar", hace: "En una acción hecha, Calidad confirma que se cumplió y queda verificada." },
        { boton: "Número de la no conformidad", hace: "Abre esa no conformidad en No conformidades, donde se agregan acciones y se cierra." },
        { boton: "Filtros «Estado» y «Tipo»", hace: "Filtran por estado de la acción y por tipo: corrección, acción correctiva o preventiva." },
      ],
      pasos: [
        "Revisa las acciones pendientes, empezando por las de plazo en rojo.",
        "Cuando termines una, pulsa «Hecha» y escribe la evidencia.",
        "Calidad revisa las acciones hechas y pulsa «Verificar».",
        "Para agregar acciones o cerrar la no conformidad, pulsa su número.",
      ],
      dudas: [
        {
          pregunta: "¿Dónde agrego una acción nueva?",
          respuesta: "Aquí no se crean acciones. Pulsa el número de la no conformidad y usa «Agregar acción» en su ficha.",
        },
      ],
      claves: ["acción correctiva", "acción preventiva", "corrección", "evidencia", "verificación", "pendientes de calidad"],
    },

    "CAL-10": {
      queHaces:
        "Ves los productos con autoridad sanitaria (DIGESA o SENASA) con su registro vigente, su vencimiento y su estado, y el historial de todos sus registros y renovaciones. Si hay productos sin registro vigente, un aviso rojo dice cuántos: sus lotes no se liberan ni se etiquetan hasta renovarlo. Al registrar uno nuevo, el anterior queda como reemplazado y el producto toma el número y la fecha del nuevo.",
      acciones: [
        {
          boton: "Registrar / «Renovar»",
          hace: "Abre el formulario con producto, autoridad, tipo (registro sanitario, autorización sanitaria o certificado sanitario), número, emisión, vencimiento, archivo y notas. «Renovar» trae el producto ya elegido. Solo aparecen si tu rol gestiona registros sanitarios (Calidad o Gerencia).",
        },
        { boton: "Historial", hace: "Muestra todos los registros del producto con número, tipo, emisión, vencimiento, «Vigente» o «Reemplazado» y su archivo." },
        {
          boton: "Filtro «Estado» y buscador",
          hace: "Filtra por «Vencidos», «Sin registro», «Vencen en 30 días», «Por vencer» o «Vigentes». El buscador encuentra por producto o número.",
        },
      ],
      pasos: [
        "Filtra por «Vencidos» o «Vencen en 30 días» para ver qué renovar.",
        "Pulsa «Renovar» en el producto.",
        "Elige la autoridad y el tipo, y escribe el número, la fecha de emisión y la de vencimiento.",
        "Escribe la ruta del PDF del registro en «Archivo».",
        "Pulsa «Registrar». El registro anterior queda reemplazado.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se guarda el registro?",
          respuesta: "Revisa que el vencimiento sea posterior a la emisión y que hayas escrito la ruta del archivo: el registro no se guarda sin su archivo.",
        },
        {
          pregunta: "¿Me avisan antes de que venza?",
          respuesta: "Sí. Calidad recibe un aviso antes del vencimiento para iniciar la renovación, y al vencer el registro pasa a vencido.",
        },
      ],
      claves: ["registro sanitario", "DIGESA", "SENASA", "autorización sanitaria", "vencimiento", "renovar registro"],
    },

    "CAL-11": {
      queHaces:
        "Registras los reclamos de calidad de los clientes y los resuelves. Cada reclamo tiene cliente, producto, tipo (producto en mal estado, cuerpo extraño, temperatura, peso, envase, sabor, etiqueta u otro), canal, lote si se conoce y foto. La lista muestra número, reclamo, cliente y pedido, fecha, no conformidad, resolución y estado: «Abierto», «En investigación», «Resuelto» o «No procede».",
      acciones: [
        {
          boton: "Nuevo reclamo",
          hace: "Abre el formulario con cliente, tipo, canal, lote, producto, qué pasó, fecha de recepción y foto. Si el tipo es mal estado, cuerpo extraño o temperatura y eliges el lote, se abre al momento una no conformidad mayor y el reclamo pasa a «En investigación».",
        },
        {
          boton: "Guardar resolución",
          hace: "En la ficha eliges la decisión: «Resolver» (con su compensación), «Seguir investigando» o «No procede» (exige notas). Resolver lo hace Calidad o Supervisión de ventas.",
        },
        {
          boton: "Compensación",
          hace: "Al resolver, eliges «Sin compensación», «Reposición», «Nota de crédito», «Devolución de dinero» o «Devolución del producto». La nota de crédito se elige entre las ya emitidas al cliente en Facturación.",
        },
        { boton: "Filtros «Estado» y «Tipo»", hace: "Filtran la lista. El buscador encuentra por número, cliente, producto, lote o pedido." },
      ],
      pasos: [
        "Pulsa «Nuevo reclamo» y busca al cliente.",
        "Elige el tipo y el canal, y el lote si el cliente lo tiene en la etiqueta (si no, elige el producto).",
        "Describe en «Qué pasó» y, si hay foto, escribe su ruta. Pulsa «Registrar».",
        "Cuando sepas qué hacer, abre el reclamo, elige la decisión y la compensación, y pulsa «Guardar resolución».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece la nota de crédito para elegir?",
          respuesta: "El cliente no tiene notas de crédito emitidas. Emítela primero en Facturación y luego vuelve a resolver el reclamo.",
        },
      ],
      claves: ["reclamo", "queja de cliente", "producto en mal estado", "devolución", "nota de crédito", "reposición"],
    },

    "CAL-12": {
      queHaces:
        "Sigues las tareas de limpieza y buenas prácticas que salen de la programación. En «Hoy» ves las tareas del día con área, checklist, local, quién la hizo y su estado; en «Cumplimiento del mes» ves por local y área cuántas tareas hubo, hechas, incumplidas, pendientes y el porcentaje de cumplimiento (verde, ámbar o rojo); en «Todas las tareas» ves las del mes elegido. Una tarea sin marcar al cerrar el día queda incumplida.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes que se muestra en «Cumplimiento del mes» y «Todas las tareas»." },
        { boton: "Pestañas «Hoy», «Cumplimiento del mes» y «Todas las tareas»", hace: "Cambian la vista. «Hoy» muestra cuántas tareas siguen pendientes." },
        {
          boton: "Hecha",
          hace: "En una tarea pendiente, pide la evidencia (ruta de la foto) y notas, y la marca hecha. Una tarea de un día que ya cerró no se puede marcar.",
        },
        { boton: "Filtro «Estado»", hace: "En «Todas las tareas», muestra solo las pendientes, hechas o incumplidas." },
      ],
      pasos: [
        "Abre la pestaña «Hoy» para ver lo que falta hacer.",
        "Cuando termines una limpieza, pulsa «Hecha» en su tarea.",
        "Escribe la ruta de la foto de evidencia y, si hace falta, una nota. Pulsa «Marcar hecha».",
        "A fin de mes, revisa «Cumplimiento del mes» para ver qué áreas fallaron.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo marcar una tarea de ayer?",
          respuesta: "No. Al cerrar el día, la tarea pendiente queda incumplida y ya no se marca.",
        },
      ],
      claves: ["limpieza", "BPM", "buenas prácticas", "plan de limpieza", "saneamiento", "cumplimiento"],
    },

    "CAL-13": {
      queHaces:
        "Ves los indicadores de calidad del mes y lo que necesita atención. Es una pantalla de consulta. Las tarjetas muestran: liberación a la primera, lotes retenidos o rechazados, lecturas fuera de rango, no conformidades abiertas (con su antigüedad promedio), checklists cumplidos, limpieza cumplida, reclamos por mil pedidos entregados y productos DIGESA sin registro. Abajo ves un gráfico de lecturas fuera de rango por punto, los puntos sin lectura a tiempo y los productos DIGESA sin registro vigente.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el período de los indicadores." },
        {
          boton: "Tarjetas",
          hace: "Cada tarjeta abre su pantalla: Lotes por liberar, Excursiones y alertas, No conformidades, Programación, Limpieza y BPM, Reclamos de calidad o Historial de registros sanitarios.",
        },
      ],
      pasos: [
        "Elige el mes que quieres revisar.",
        "Mira primero el aviso rojo de productos DIGESA sin registro, si aparece.",
        "Revisa las tarjetas en ámbar o rojo y pulsa la que quieras atender.",
        "Revisa «Puntos sin lectura a tiempo» para pedir las lecturas que faltan.",
      ],
      dudas: [
        {
          pregunta: "¿Qué es «Liberación a la primera»?",
          respuesta: "El porcentaje de lotes decididos en el mes cuya primera decisión fue liberarlos, sin haberlos retenido ni rechazado antes.",
        },
      ],
      claves: ["tablero", "indicadores de calidad", "resumen de calidad", "métricas", "cumplimiento"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Quién puede liberar un lote?",
      respuesta:
        "Solo Calidad, desde Lotes por liberar. Además, quien registró el lote o supervisó su orden no lo libera: lo hace otra persona de Calidad. El lote necesita una inspección conforme, ninguna no conformidad abierta y, si es DIGESA, su registro sanitario vigente.",
    },
    {
      pregunta: "¿Qué hago si una cámara marca fuera de rango?",
      respuesta:
        "Registra la lectura en Registro de temperaturas: se abre la excursión y se avisa a Calidad. Toma la acción (por ejemplo, mover el producto) y Calidad cierra la excursión en Excursiones y alertas con la acción tomada, abriendo una no conformidad si el producto pudo afectarse.",
    },
    {
      pregunta: "¿Cuándo se cierra una no conformidad?",
      respuesta:
        "Cuando tiene su causa raíz, al menos una acción correctiva y ninguna acción pendiente. La cierra Calidad desde su ficha en No conformidades.",
    },
    {
      pregunta: "¿Puedo corregir una lectura o una decisión sobre un lote?",
      respuesta:
        "No se editan ni se borran: quedan como evidencia. Registra una lectura nueva o toma una nueva decisión sobre el lote con su motivo.",
    },
  ],
};
