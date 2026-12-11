// Ayuda del módulo Auditoría. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaAud: AyudaModulo = {
  modulo: "AUD",
  resumen:
    "Aquí se sabe quién hizo qué, cuándo y desde dónde: el antes y el después de cada cambio, los ingresos y accesos, quién vio datos personales, las exportaciones con su aprobación, cuánto se conserva cada registro y la revisión trimestral de accesos. Nadie puede alterar ni borrar la bitácora a mano.",
  pantallas: {
    "AUD-01": {
      queHaces:
        "Ves todos los cambios hechos en el sistema: fecha y hora de Lima con segundos, la persona y su rol, la operación (alta, cambio o borrado), el tipo de registro (pedidos, clientes, trabajadores, tipo de cambio…), el registro y el antes y el después de hasta tres campos. Arriba hay cuatro cifras: cambios en el filtro, usuarios distintos, tipos de registro y cambios de hoy. Sin fechas elegidas muestra los últimos 30 días, y por defecto solo lo que hicieron las personas. La tabla tiene buscador en los valores o por persona, filtros por tipo de registro, usuario, operación y rango de fechas, y columnas ordenables. Los secretos se ven siempre como «***» y el celular, el documento, el correo y la dirección, enmascarados. La bitácora la llena la base de datos sola. Es solo para administración del sistema, gerencia y auditoría.",
      acciones: [
        { boton: "«Incluir la carga inicial y los procesos automáticos»", hace: "Suma los cambios sin persona: la carga inicial de datos y las tareas automáticas, que aparecen como «Sistema». También se ven eligiendo «Sistema» en el filtro de usuario." },
        { boton: "«Mostrar datos personales»", hace: "Muestra completos el celular, el documento, el correo y la dirección. Solo aparece con el permiso de ver datos personales, y cada vez que lo usas queda en Accesos a datos sensibles." },
        { boton: "Filtros «Tabla», «Usuario», «Operación», «Desde» y «Hasta»", hace: "Acotan por tipo de registro, persona, alta, cambio o borrado y fechas. Filtrar por una persona queda anotado en la bitácora de accesos." },
        { boton: "Clic en una fila", hace: "Abre el cambio completo: fecha, persona y rol, operación, tipo de registro, registro, identificador y todos los campos con su antes y después." },
        { boton: "«Ver historia del registro»", hace: "En el detalle del cambio: abre la línea de tiempo completa de ese registro." },
      ],
      pasos: [
        "Elige el rango de fechas con «Desde» y «Hasta».",
        "Filtra por tipo de registro, persona u operación, o busca un valor (por ejemplo, un número de pedido).",
        "Haz clic en el cambio para ver todos los campos con su antes y después.",
        "Pulsa «Ver historia del registro» para ver todo lo que le pasó a ese registro.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo cambios de la carga inicial?", respuesta: "Por defecto se ven solo los cambios de las personas. Marca «Incluir la carga inicial y los procesos automáticos»." },
        { pregunta: "¿Se puede borrar o corregir un cambio de la bitácora?", respuesta: "No. La bitácora solo crece; lo único que la reduce es la depuración según las políticas de retención, que archiva antes de borrar." },
        { pregunta: "¿Por qué los campos aparecen con nombres técnicos?", respuesta: "El antes y el después muestran el nombre del campo tal como se guarda (por ejemplo, el del estado o el del nombre completo). El valor sí es el que se escribió." },
      ],
      claves: ["auditoría", "consulta de cambios", "quién cambió", "bitácora de cambios", "antes y después", "historial de cambios", "log"],
    },
    "AUD-02": {
      queHaces:
        "Ves la línea de tiempo de un registro: cada alta, cambio y borrado con la fecha y hora de Lima, la persona, su rol y el antes y el después campo por campo, junto con los accesos a ese registro (por ejemplo, descargas o vistas de datos sensibles). A la derecha está «Registro actual»: hasta 20 campos tal como están hoy, o el aviso de que fue borrado. Arriba eliges el tipo de registro (pedidos, clientes, marcas, comprobantes, trabajadores, tipo de cambio, medios de pago, productos, proveedores, períodos contables, parámetros y usuarios) y el registro, entre los 40 más recientes que tienen cambios. Es la misma pestaña «Historia» que llevan las fichas. La historia empieza en el alta más reciente del registro. Si tu usuario tiene locales o marcas asignados, solo ves la historia de los registros de esos locales o marcas (trabajadores, pedidos, comprobantes y marcas); un registro fuera de tu alcance responde «No encontrado».",
      acciones: [
        { boton: "«Tipo de registro» y «Registro»", hace: "Eligen qué historia ver. Sin elegir, se abre el primer tipo con historia y su registro más reciente. Los usuarios y otros registros de seguridad solo los ven administración del sistema, gerencia y auditoría. La lista solo trae registros de tus locales o marcas." },
        { boton: "«Mostrar datos personales»", hace: "Muestra completos el celular, el documento, el correo y la dirección. Solo con el permiso de ver datos personales; queda en Accesos a datos sensibles." },
      ],
      pasos: [
        "Elige el tipo de registro.",
        "Elige el registro en la lista.",
        "Recorre la línea de tiempo: verde es alta, azul cambio, rojo borrado y ámbar un acceso.",
        "Compara con «Registro actual» para ver cómo quedó.",
      ],
      dudas: [
        { pregunta: "No encuentro el registro que busco en la lista.", respuesta: "La lista muestra solo los 40 más recientes con cambios y no tiene buscador. Abre la historia desde la ficha del registro o, si puedes, desde la consulta de cambios con «Ver historia del registro»." },
        { pregunta: "Dice «Tu rol no ve la historia de los registros».", respuesta: "Ver historias necesita un permiso que da la administración del sistema." },
        { pregunta: "Abro la historia de un pedido y dice «No encontrado».", respuesta: "Porque ese registro es de un local o una marca que no tienes asignados. Solo ves la historia de los registros de tu alcance; pide la consulta a alguien de ese local o a la gerencia." },
      ],
      claves: ["historia del registro", "línea de tiempo", "historial", "quién modificó", "pestaña historia", "trazabilidad"],
    },
    "AUD-03": {
      queHaces:
        "Ves cada ingreso al sistema, correcto o fallido, el segundo factor, los bloqueos, los cierres de sesión, las recuperaciones de contraseña y los accesos denegados, con la fecha y hora de Lima, la persona (con su rol o correo), el evento, la IP, el dispositivo y el detalle. Arriba hay cuatro cifras: ingresos de hoy, y en los últimos 7 días los ingresos fallidos (incluido el segundo factor), los bloqueos y los accesos denegados (sin permiso o con el módulo apagado). Sin fechas elegidas muestra las últimas dos semanas. La tabla tiene buscador por persona, detalle o IP, filtros por evento, usuario, resultado (correctos o denegados) y fechas, y columnas ordenables. Debajo está «Accesos denegados por usuario y semana» con sin permiso, módulo apagado y total. Solo se agregan filas.",
      acciones: [
        { boton: "Filtros «Evento», «Usuario», «Resultado», «Desde» y «Hasta»", hace: "Acotan la bitácora. Filtrar por una persona queda anotado en la propia bitácora." },
        { boton: "Buscador", hace: "Encuentra por nombre de la persona, texto del detalle o IP." },
      ],
      pasos: [
        "Revisa las cifras: muchos fallidos o bloqueos pueden indicar que alguien prueba contraseñas.",
        "Filtra por «Resultado: Denegados» o por el evento que te interesa.",
        "Elige el rango de fechas.",
        "Revisa la tabla por semana para ver quién intenta entrar a pantallas sin permiso.",
      ],
      dudas: [
        { pregunta: "¿Qué significa un acceso denegado?", respuesta: "Que la persona intentó entrar a algo sin permiso o a un módulo apagado. Muchos intentos pueden indicar un rol mal asignado o alguien probando pantallas." },
        { pregunta: "¿Por qué no veo aquí las descargas de datos personales?", respuesta: "Están en Accesos a datos sensibles, una pantalla aparte." },
      ],
      claves: ["bitácora de accesos", "ingresos", "inicios de sesión", "intentos fallidos", "bloqueos", "accesos denegados", "IP"],
    },
    "AUD-04": {
      queHaces:
        "Ves quién vio o se llevó datos sensibles, según la Ley de Protección de Datos Personales: descargas de archivos confidenciales, grabaciones de llamadas reproducidas, exportaciones con datos personales descargadas y vistas de datos personales sin enmascarar. Cada fila muestra fecha y hora de Lima, persona y rol, tipo, qué se vio o descargó y la IP. Arriba hay una cifra por cada tipo (desde la puesta en marcha, o en el filtro si pusiste uno). A la derecha, «Por usuario» muestra quién accede más; más de 3 accesos se marca para revisar. La tabla tiene buscador por persona, archivo o IP, filtros por tipo, usuario y fechas, y columnas ordenables.",
      acciones: [
        { boton: "Filtros «Tipo», «Usuario», «Desde» y «Hasta»", hace: "Acotan los accesos. Filtrar por una persona queda anotado en la bitácora de accesos." },
        { boton: "Barra de una persona en «Por usuario»", hace: "Filtra la tabla para ver solo los accesos de esa persona." },
        { boton: "Clic en una fila", hace: "Abre el detalle: fecha, persona y rol, IP, dispositivo, tipo de registro y detalle." },
      ],
      pasos: [
        "Revisa las cifras por tipo de acceso.",
        "Mira en «Por usuario» quién aparece marcado.",
        "Haz clic en su barra para ver solo sus accesos.",
        "Abre cada fila para ver qué vio, desde qué IP y dispositivo.",
      ],
      dudas: [
        { pregunta: "¿Por qué aparezco aquí si solo marqué «Mostrar datos personales»?", respuesta: "Porque ver datos personales sin enmascarar también es un acceso sensible y queda registrado." },
      ],
      claves: ["datos sensibles", "datos personales", "protección de datos", "grabaciones escuchadas", "descargas", "ley de datos personales"],
    },
    "AUD-05": {
      queHaces:
        "Pides exportaciones de datos y sigues su estado. Cada una muestra número, fecha, solicitante, reporte, filas, si trae datos personales, motivo, estado (por aprobar, preparando, lista, no se pudo preparar, rechazada o enlace vencido) y botones de aprobar o descargar. Arriba hay cuatro cifras: por aprobar, listas con datos personales este mes, mis exportaciones y rechazadas. Las pestañas son «Mis exportaciones», «Por aprobar» (si apruebas) y «Todas» (gerencia, administración del sistema y auditoría). La tabla tiene buscador por número, persona o motivo, filtros por estado y reporte, y columnas ordenables. Las que traen datos personales necesitan la aprobación de otra persona si pasan de 500 filas o si no tienes el permiso de exportar datos personales. El archivo es un Excel con marca de agua (tu nombre, fecha y número) y el enlace dura 24 horas.",
      acciones: [
        { boton: "«Solicitar exportación»", hace: "Eliges el reporte (contactos de clientes por pedido, clientes con teléfono y correo, trabajadores con documento y celular, pedidos, cobros, comprobantes o bitácora de cambios; esta última solo se ofrece a quien ve la consulta completa de cambios: administración del sistema, gerencia y auditoría), sus filtros (fechas, marca o solo clientes que aceptan publicidad) y escribes el motivo (al menos 10 caracteres). Si no necesita aprobación queda lista al instante; si no, se avisa a quienes aprueban. Solo con el permiso de solicitar exportaciones." },
        { boton: "«Aprobar»", hace: "Deja lista la exportación de otra persona y le avisa que la descargue antes de que venza el enlace. Quien la solicitó no aprueba la suya. Solo con el permiso de aprobar exportaciones." },
        { boton: "«Rechazar»", hace: "En el detalle: rechaza la exportación pendiente con un motivo de al menos 10 caracteres, que ve quien la pidió. Solo quien aprueba, y nunca la propia." },
        { boton: "«Descargar»", hace: "Pide un enlace temporal y descarga el archivo. Solo quien la solicitó, o gerencia y administración del sistema. Cada descarga queda en la exportación y en la bitácora de accesos. Si el enlace venció, hay que pedirla de nuevo." },
        { boton: "Clic en una fila", hace: "Abre el detalle: reporte, filtros, filas, datos personales, motivo, estado, solicitante, quién aprobó o rechazó, enlace hasta, archivo, marca de agua y cada descarga." },
      ],
      pasos: [
        "Pulsa «Solicitar exportación».",
        "Elige el reporte y, si lo pide, las fechas, la marca o el filtro de publicidad.",
        "Escribe para qué la necesitas y pulsa «Solicitar».",
        "Si queda «Por aprobar», espera la aprobación de gerencia o administración del sistema; te llegará un aviso.",
        "Cuando esté «Lista», pulsa «Descargar» antes de que venza el enlace.",
      ],
      dudas: [
        { pregunta: "¿Por qué mi exportación quedó por aprobar?", respuesta: "Porque trae datos personales y pasa de 500 filas, o porque no tienes el permiso de exportar datos personales. Otra persona con permiso de aprobar debe revisarla." },
        { pregunta: "¿Por qué no me aparece el reporte «bitácora de cambios»?", respuesta: "Porque solo lo pide quien ve la consulta completa de cambios: administración del sistema, gerencia y auditoría. A los demás no se les ofrece." },
        { pregunta: "Dice que no tiene archivo guardado.", respuesta: "Es de los datos de demostración. Solicítala de nuevo para descargarla." },
        { pregunta: "¿Puedo pasarle el enlace a otra persona?", respuesta: "No lo hagas: el archivo lleva tu nombre como marca de agua y la descarga queda registrada a tu nombre." },
      ],
      claves: ["exportaciones", "exportar datos", "descargar Excel", "aprobar exportación", "marca de agua", "enlace temporal", "reportes"],
    },
    "AUD-06": {
      queHaces:
        "Ves cuánto tiempo se conserva cada categoría y si se archiva, comprimida y cifrada, antes de depurarse: auditoría de cambios, bitácora de accesos, exportaciones, notificaciones leídas, webhooks recibidos, mensajes salientes, eventos de dominio, grabaciones de llamadas y archivos eliminados. Cada una muestra qué se depura, el plazo, si se archiva, la fecha de corte (se depura lo anterior), la última corrida, las filas actuales, las que ya vencieron y el motivo del último cambio con quién y cuándo. Arriba hay cuatro cifras: categorías, mínimo de conservación de cambios y accesos (5 años), filas para depurar y próxima corrida. Debajo, «Enmascarado de datos sensibles» muestra con un ejemplo cómo quedan contraseñas, secretos, celular, documento y correo en la auditoría. La depuración corre sola el primer día de cada mes. Consultan administración del sistema, gerencia y auditoría.",
      acciones: [
        { boton: "Clic en una categoría", hace: "Abre «Retención» para cambiar el plazo (en días o meses) y si se archiva antes de depurar, con un motivo de al menos 10 caracteres que queda en la política y en la auditoría. Cambios y accesos se conservan al menos 5 años y siempre se archivan. Solo con el permiso de gestionar la retención." },
        { boton: "«Depurar»", hace: "Depura ahora lo vencido de esa categoría: archiva (si la política lo pide) y borra las filas anteriores a la fecha de corte. No se puede deshacer. Si algo falla, no se borra nada. Queda como corrida y te lleva a Corridas de depuración. Solo con el permiso de gestionar la retención y si hay filas vencidas." },
        { boton: "Buscador y filtro «Archiva antes»", hace: "Buscan por categoría o motivo y filtran las que se archivan o no." },
      ],
      pasos: [
        "Revisa el plazo y la fecha de corte de cada categoría.",
        "Para cambiar un plazo, haz clic en la categoría, escribe el nuevo valor y el motivo, y pulsa «Guardar».",
        "Si una categoría tiene filas para depurar y no quieres esperar a la corrida mensual, pulsa «Depurar» y confirma.",
        "Revisa el resultado en Corridas de depuración.",
      ],
      dudas: [
        { pregunta: "¿Puedo bajar los cambios y accesos a menos de 5 años?", respuesta: "No. Se conservan al menos el mínimo indicado y siempre se archivan antes de depurarse." },
        { pregunta: "¿Qué no se borra nunca al depurar?", respuesta: "Según la categoría: las exportaciones por aprobar, las notificaciones no leídas, los webhooks fallidos, los mensajes pendientes y las grabaciones retenidas por un caso legal." },
      ],
      claves: ["retención", "políticas de retención", "depuración", "conservación de datos", "archivar", "borrar datos antiguos", "enmascarado"],
    },
    "AUD-07": {
      queHaces:
        "Ves cada corrida de archivo y depuración: número, inicio, categoría, fecha de corte, filas archivadas y depuradas, archivo generado, quién la ejecutó (o el mantenimiento programado) y resultado (completada o falló). Arriba hay cuatro cifras: corridas (y cuántas fallaron), filas depuradas, filas archivadas (comprimidas y cifradas) y filas pendientes de depurar. La tabla tiene buscador por número o categoría, filtros por categoría, resultado y fechas, y columnas ordenables. Si una corrida falla, no se borra nada y queda el motivo. Las corridas no se modifican ni se borran.",
      acciones: [
        { boton: "«Ejecutar todas las vencidas»", hace: "Depura de una vez todas las categorías con filas vencidas según sus políticas; las que lo piden se archivan antes. Pide confirmación y no se puede deshacer. Si no hay nada vencido, solo avisa. Solo con el permiso de gestionar la retención." },
        { boton: "Clic en una fila", hace: "Abre la corrida: categoría, resultado, fecha de corte, filas depuradas y archivadas, archivo, huella del archivo, inicio, duración, quién la ejecutó y el error si falló." },
        { boton: "Filtros «Categoría», «Resultado», «Desde» y «Hasta»", hace: "Acotan las corridas por categoría, resultado y fecha." },
      ],
      pasos: [
        "Revisa si hay corridas fallidas en las cifras o con el filtro «Resultado».",
        "Abre la corrida fallida para leer el motivo.",
        "Si hay filas pendientes y tienes permiso, pulsa «Ejecutar todas las vencidas» y confirma.",
        "Revisa el resultado de las nuevas corridas en la tabla.",
      ],
      dudas: [
        { pregunta: "Una corrida falló. ¿Se perdió información?", respuesta: "No. Si el archivo no se puede guardar o algo falla, no se borra nada; queda el motivo en la corrida y se puede volver a ejecutar." },
      ],
      claves: ["corridas de depuración", "depurar", "limpieza de datos", "archivo cifrado", "mantenimiento", "historial de depuración"],
    },
    "AUD-08": {
      queHaces:
        "Haces la revisión trimestral de accesos. Ves a todos los usuarios vigentes con su rol, alcance (marcas y locales), último ingreso (en rojo si pasan 60 días o más), hallazgos (rol sensible sin segundo factor, soporte permanente, vendedora sin restricción de marca, cuenta bloqueada, sin trabajador vinculado o trabajador cesado con usuario vigente), la propuesta del sistema y tu decisión: mantener, cambiar o desactivar. Arriba hay cuatro cifras: revisión en curso y su vencimiento, revisiones cerradas a tiempo (meta 100 %), usuarios inactivos y cuántos se desactivarán con la decisión actual. La tabla tiene buscador y filtros por propuesta, decisión y hallazgos. Abajo están las «Revisiones cerradas» con revisor, revisados, desactivados, si fue a tiempo y hallazgos. Deciden y cierran la gerencia y administración del sistema; auditoría solo consulta.",
      acciones: [
        { boton: "«Iniciar revisión de» el trimestre", hace: "Abre la revisión del trimestre si todavía no se abrió (también se abre sola el primer día del trimestre y avisa). Solo quien hace la revisión." },
        { boton: "Lista «Decisión» de cada fila", hace: "Guarda la decisión al elegirla: mantener, cambiar o desactivar. Si no eliges, queda la propuesta del sistema." },
        { boton: "Clic en una fila", hace: "Abre la persona con su alcance, último ingreso, hallazgos y propuesta, para elegir la decisión y dejar una nota (por ejemplo, qué cambiar del rol)." },
        { boton: "«Cerrar la revisión»", hace: "Pide los hallazgos y acuerdos (al menos 10 caracteres). Al confirmar, desactiva a todos los marcados con «Desactivar» (se cierran sus sesiones y se revocan sus celulares), menos a quien cierra. Los de «Cambiar» quedan pendientes para hacerlos en Seguridad. Después no se puede modificar." },
        { boton: "Clic en una revisión cerrada", hace: "Abre su detalle: trimestre, apertura, cierre (a tiempo o no), revisor, hallazgos, desactivados y la decisión y resultado de cada persona." },
      ],
      pasos: [
        "Si la revisión del trimestre no está abierta, pulsa «Iniciar revisión».",
        "Filtra «Con hallazgos» y revisa cada persona.",
        "Elige la decisión de cada fila; haz clic para dejar una nota si hace falta.",
        "Revisa la cifra «Por desactivar» antes de cerrar.",
        "Escribe los hallazgos y acuerdos y pulsa «Cerrar la revisión».",
        "Haz en Seguridad los cambios de rol o alcance marcados como «Cambiar».",
      ],
      dudas: [
        { pregunta: "Si no reviso a alguien, ¿qué decisión queda?", respuesta: "La propuesta del sistema. Ojo: quien no ingresa hace 60 días o tiene el trabajador cesado viene propuesto para desactivar, y se desactiva al cerrar si no lo cambias." },
        { pregunta: "¿«Cambiar» cambia el rol automáticamente?", respuesta: "No. Solo queda anotado; el cambio de rol o alcance se hace en Seguridad, en la ficha del usuario." },
        { pregunta: "Me marqué para desactivar y no pasó nada.", respuesta: "Quien cierra la revisión nunca se desactiva a sí mismo; queda anotado en el resultado." },
      ],
      claves: ["revisión de accesos", "revisión trimestral", "usuarios inactivos", "depurar usuarios", "certificación de accesos", "desactivar usuarios", "hallazgos"],
    },
  },
  preguntas: [
    { pregunta: "¿Cómo sé quién cambió un pedido, un precio o un cliente?", respuesta: "Abre la pestaña «Historia» de su ficha o Auditoría › Historia del registro (solo de los registros de tus locales o marcas). Si tienes acceso a la consulta completa, en Consulta de cambios filtra por tipo de registro y busca el número o el nombre." },
    { pregunta: "¿Por qué veo el celular o el documento con puntos?", respuesta: "Los datos personales se muestran enmascarados. Solo quien tiene el permiso de ver datos personales puede marcar «Mostrar datos personales», y esa vista queda registrada en Accesos a datos sensibles." },
    { pregunta: "¿Por qué mi exportación necesita aprobación?", respuesta: "Las exportaciones con datos personales necesitan la aprobación de otra persona si pasan de 500 filas o si no tienes el permiso de exportar datos personales. Quien la pide nunca la aprueba." },
    { pregunta: "¿Alguien puede borrar la auditoría?", respuesta: "No a mano. Los cambios y accesos se conservan al menos 5 años y, al depurarse según las políticas de retención, se archivan antes comprimidos y cifrados. Cada depuración queda en Corridas de depuración." },
    { pregunta: "¿Cada cuánto se revisan los accesos?", respuesta: "Cada trimestre. La revisión se abre sola el primer día del trimestre y avisa a la gerencia; se cierra con los hallazgos y desactiva a quienes se marcó." },
  ],
};
