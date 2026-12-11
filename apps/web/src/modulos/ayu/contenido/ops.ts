// Ayuda del módulo Consola de plataforma y soporte: solo las pantallas que usa la empresa (Accesos de soporte y Mis tickets).
// Las pantallas de la consola de Intelectalab tienen su propia ayuda. Ambas viven en «Ayuda y soporte» (menú de la cuenta).
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaOps: AyudaModulo = {
  modulo: "OPS",
  resumen:
    "Aquí pides ayuda al equipo de GestionCarnica y controlas cuándo puede entrar a tu empresa. Abres tickets, sigues la conversación y calificas la atención; y revocas los accesos de soporte o apruebas y rechazas los que piden cambiar datos o exportar, viendo todo lo que hizo el soporte.",
  pantallas: {
    "OPS-14": {
      queHaces:
        "Controlas las solicitudes del equipo de GestionCarnica para entrar a los datos de tu empresa. Está en la pestaña «Accesos de soporte» de Ayuda y soporte. El acceso de solo lectura sin exportar (supervisor) queda vigente al pedirse, sin tu aprobación, y dura 30 minutos: te llega el aviso en la campana y puedes revocarlo en cualquier momento; el de lectura y escritura, o con exportación, espera tu aprobación. Arriba hay cuatro cifras: solicitudes por aprobar, accesos vigentes (con lo que le queda al próximo en vencer), horas de soporte del mes (desde que el soporte entra hasta que termina) y acciones del soporte. Debajo están las solicitudes por aprobar, cada una con quién la pide, el nivel (solo lectura o lectura y escritura), si pide exportar, el motivo, el ticket, los módulos, las horas sugeridas y la fecha del pedido; la tabla de accesos vigentes con el tiempo que queda; «Lo que hizo el soporte», con fecha, persona, acción (entró, consultó, modificó, exportó, intento rechazado, salió), módulo, IP y acceso, con buscador y filtro por acción; y el historial de accesos terminados, con buscador. Para cambiar o exportar nadie de soporte entra sin tu aprobación; cada acceso es temporal, personal y queda registrado.",
      acciones: [
        { boton: "«Aprobar»", hace: "Abre la ventana para aprobar el acceso por un número de horas (vacío toma el valor por defecto; hay un máximo, por defecto 72 horas). Al aprobar empieza a correr el tiempo. Solo la administración del sistema o la gerencia; los demás ven el botón desactivado." },
        { boton: "«Rechazar»", hace: "Rechaza la solicitud. Pide un motivo de al menos 5 caracteres. Mismo permiso que aprobar." },
        { boton: "«Revocar»", hace: "Termina un acceso vigente antes de tiempo: el soporte sale de inmediato y su usuario técnico queda inactivo. Pide un motivo. Solo con permiso para revocar accesos." },
        { boton: "Clic en una solicitud o fila", hace: "Abre la ficha del acceso: motivo, ticket, pedido, quién lo aprobó o rechazó, hasta cuándo vale, primer uso, cuándo terminó, cuántas consultas, cambios, exportaciones e intentos rechazados, y el detalle de lo que hizo (si tu rol puede verlo)." },
        { boton: "Buscar y filtro «Acción»", hace: "En «Lo que hizo el soporte», busca por persona o lo que consultó y filtra por tipo de acción. En el historial, busca por soporte, motivo o ticket. «Lo que hizo el soporte» solo lo ve quien tiene permiso para ver la bitácora." },
      ],
      pasos: [
        "Revisa la solicitud en «Solicitudes por aprobar»: quién la pide, el motivo y el ticket.",
        "Fíjate en el nivel (solo lectura o lectura y escritura), si pide exportar y qué módulos.",
        "Si estás de acuerdo, pulsa «Aprobar», ajusta las horas y confirma; si no, pulsa «Rechazar» y escribe el motivo.",
        "Mientras el acceso está vigente, sigue en «Lo que hizo el soporte» cada consulta o cambio.",
        "Cuando el problema esté resuelto, pulsa «Revocar» si aún le queda tiempo.",
      ],
      dudas: [
        { pregunta: "¿Qué pasa cuando se acaba el tiempo de un acceso?", respuesta: "Vence solo: el soporte ya no puede entrar y el acceso pasa al historial como «Vencido». Si necesita más tiempo, tiene que pedir un acceso nuevo." },
        { pregunta: "¿Por qué el botón «Aprobar» está desactivado?", respuesta: "Porque tu rol puede ver los accesos pero no aprobarlos. Solo la administración del sistema o la gerencia los aprueban." },
        { pregunta: "¿Se puede borrar lo que hizo el soporte?", respuesta: "No. Es una bitácora que no se puede borrar: queda cada entrada, consulta, cambio, exportación e intento rechazado." },
      ],
      claves: ["acceso de soporte", "aprobar acceso", "revocar acceso", "soporte técnico", "permiso a soporte", "bitácora de soporte", "entrada de soporte"],
    },
    "OPS-15": {
      queHaces:
        "Pides ayuda al equipo de GestionCarnica con tickets y sigues la respuesta. Está en la pestaña «Tickets» de Ayuda y soporte. Arriba hay cuatro cifras: abiertos, los que esperan tu respuesta, por calificar y el tiempo de resolución (mediana del mes, en horas). La tabla muestra cada ticket con asunto, número y categoría, quién lo abrió (si ves los de toda la empresa), prioridad, estado, fecha de apertura, plazo de primera respuesta y calificación. Puedes buscar por asunto o número y filtrar por estado y prioridad. Ves tus propios tickets; los de toda la empresa los ve quien tiene permiso para ver todos.",
      acciones: [
        { boton: "«Nuevo ticket»", hace: "Abre el formulario: asunto (de 5 a 150 caracteres), categoría (facturación del servicio, alta, comprobantes y SUNAT, WhatsApp, pedidos, inventario, contabilidad, integraciones, error del sistema, pedido de mejora u otro), prioridad y qué pasó (de 10 a 5000 caracteres), con adjuntos opcionales. La primera respuesta llega, por defecto, en 1 hora si es urgente (las 24 horas) y en 4, 8 o 24 horas hábiles si es alta, normal o baja. Solo con permiso para abrir tickets." },
        { boton: "«Enviar»", hace: "En el ticket, manda tu mensaje al soporte. Si el ticket estaba resuelto, lo reabre; si esperaba tu respuesta, vuelve a «en proceso». No se escribe en un ticket cerrado." },
        { boton: "«Agregar adjunto»", hace: "Sube capturas, XML o archivos del error, hasta 10 por ticket. Se revisa que cada archivo sea lo que dice ser. No se puede en un ticket cerrado." },
        { boton: "«Ya no necesito ayuda»", hace: "Cierra el ticket sin calificar." },
        { boton: "«Cerrar ticket» / «Enviar calificación»", hace: "Cuando el soporte marca el ticket como resuelto, eliges de 1 a 5 estrellas y lo cierras. Si se cerró sin calificar, puedes calificarlo después. Un ticket resuelto sin respuesta tuya se cierra solo a los días." },
      ],
      pasos: [
        "Pulsa «Nuevo ticket».",
        "Escribe un asunto claro y elige la categoría.",
        "Elige la prioridad: «Urgente» solo si el negocio está detenido.",
        "En «Qué pasó», cuenta los pasos, la pantalla, el número de pedido o comprobante y desde cuándo; agrega capturas si puedes.",
        "Pulsa «Enviar». Te avisamos en la campana cuando soporte responda.",
        "Cuando esté resuelto, califica la atención y cierra el ticket.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo el botón «Nuevo ticket»?", respuesta: "Porque tu rol no tiene permiso para abrir tickets. Pide a quien administra el sistema en tu empresa que lo abra por ti." },
        { pregunta: "¿Qué hago si el problema vuelve después de cerrar el ticket?", respuesta: "Un ticket cerrado no se reabre: abre uno nuevo y menciona el número del anterior." },
      ],
      claves: ["ticket", "soporte", "ayuda", "reportar error", "pedir ayuda", "mesa de ayuda", "reclamo", "calificar atención"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cómo pido ayuda al equipo de GestionCarnica?",
      respuesta:
        "Entra a Ayuda y soporte desde el menú de tu cuenta, pestaña «Tickets», y pulsa «Nuevo ticket». Te avisamos en la campana cuando haya respuesta.",
    },
    {
      pregunta: "¿Puede el soporte ver mis datos?",
      respuesta:
        "Para mirar sin cambiar nada (solo lectura y sin descargar archivos) el soporte entra sin esperar tu aprobación, pero te llega el aviso en la campana al momento y puedes revocarlo. Para cambiar datos o exportar necesita que alguien de la administración o la gerencia lo apruebe. Cada acceso es temporal y personal, se puede revocar en cualquier momento y todo lo que hace queda registrado en Accesos de soporte.",
    },
    {
      pregunta: "¿Mi plan necesita algo especial para tener soporte?",
      respuesta: "No. Cualquier empresa puede abrir tickets y aprobar accesos de soporte, tenga el plan que tenga.",
    },
  ],
};
