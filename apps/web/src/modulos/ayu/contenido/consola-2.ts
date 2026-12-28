// Ayuda de la consola de la plataforma, segunda parte: Operación, Producto y Plataforma. Se une en consola.ts.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasConsola2: Record<string, AyudaPantalla> = {
  "/consola/salud": {
    queHaces:
      "Ves el estado de cada pieza de la plataforma. La aplicación, la base de datos, las colas y el almacenamiento se leen solos cada minuto; los servicios externos todavía no tienen lectura automática y quedan «sin lectura» hasta que ingeniería registre su estado a mano. Cifras: operativos (con cuántos sin lectura), degradados, caídos, disponibilidad de 7 días de todos los componentes e incidentes abiertos (lleva a Incidentes). La tabla, o las tarjetas si cambias la vista, muestra componente, estado, latencia, porcentaje de errores, cola, disponibilidad de 24 horas y de 7 días, última lectura e incidente abierto. La disponibilidad son las lecturas operativas sobre el total (degradado cuenta la mitad). La pantalla se actualiza sola cada minuto. Al abrir un componente ves desde cuándo está en su estado y sus últimas lecturas (automáticas o a mano, con quién).",
    acciones: [
      { boton: "Vista tabla o tarjetas", hace: "Cambia cómo se ven los componentes; el navegador lo recuerda." },
      { boton: "«Registrar» (lectura a mano)", hace: "Guarda el estado de un componente (operativo, degradado o caído), la latencia y lo que se observó, por ejemplo cuando un proveedor avisa una caída. Si lo marcas caído y no había incidente abierto para él, se abre uno automático. Solo administración de plataforma e ingeniería." },
      { boton: "Clic en un incidente", hace: "Abre el incidente abierto de ese componente." },
    ],
    pasos: [
      "Mira las cifras: si hay degradados o caídos, ábrelos.",
      "Revisa las últimas lecturas para ver desde cuándo falla.",
      "Si un servicio externo avisó un problema, registra la lectura a mano con lo observado.",
      "Sigue el incidente desde Incidentes y avisa a los clientes si es grave.",
    ],
    claves: ["salud", "estado de la plataforma", "componentes", "disponibilidad", "uptime", "caída", "latencia", "monitoreo"],
  },

  "/consola/incidentes": {
    queHaces:
      "Registras y sigues los problemas de la plataforma. Cifras: abiertos, los de severidad Crítico y Mayor del mes, avisos fuera de plazo (con el plazo en minutos) y tiempo medio de resolución. La tabla muestra incidente (título, número y si lo abrió la lectura de salud), severidad (Crítico, Mayor, Menor o Bajo), componente, estado (investigando, causa identificada, en observación o resuelto) con el plazo del aviso a clientes, inicio, duración, empresas afectadas y minutos hasta el aviso. Filtros: estado (por defecto, abiertos) y severidad. Al abrir uno ves la línea de tiempo, el mensaje público, componente, inicio, duración, a quién afecta, quién lo abrió, los tickets vinculados y, si está resuelto, la causa raíz y el post mortem. Un incidente Crítico o Mayor debe avisarse a las empresas afectadas dentro del plazo (30 minutos por defecto).",
    acciones: [
      { boton: "«Nuevo incidente»", hace: "Abre un incidente: título, severidad, componente, si afecta a todas o a empresas elegidas, el mensaje público (lo que leerán las empresas, mínimo 10 caracteres) y una primera nota interna. Solo administración de plataforma e ingeniería." },
      { boton: "«Avisar a los clientes afectados»", hace: "Publica el mensaje público como anuncio en el sistema de las empresas afectadas y, si es Crítico o Mayor, avisa en la campana a sus administradores. Se hace una sola vez; después se informa con actualizaciones públicas. Administración e ingeniería." },
      { boton: "«Agregar nota» / «Publicar»", hace: "Suma una entrada a la línea de tiempo con su estado. Marcada como pública, la ven las empresas afectadas en su sistema. Administración e ingeniería." },
      { boton: "«Resolver»", hace: "Cierra el incidente con hora de cierre (vacía = ahora; posterior al inicio y no futura), causa raíz obligatoria, post mortem opcional y mensaje de cierre, que se publica si ya se había avisado. No se reabre. Administración e ingeniería." },
      { boton: "«Editar datos del incidente»", hace: "Cambia título, severidad, componente y empresas afectadas mientras está abierto. Administración e ingeniería." },
      { boton: "«Guardar post mortem»", hace: "Completa o corrige el post mortem después de resolverlo. Administración e ingeniería." },
    ],
    pasos: [
      "Pulsa «Nuevo incidente», elige la severidad y a quién afecta, y escribe el mensaje público.",
      "Si es Crítico o Mayor, pulsa «Avisar a los clientes afectados» antes de que venza el plazo.",
      "Ve agregando notas a la línea de tiempo; marca como públicas las que deban leer los clientes.",
      "Vincula desde la bandeja de tickets los tickets que causó.",
      "Al solucionarlo, pulsa «Resolver» con la causa raíz y, luego, completa el post mortem.",
    ],
    dudas: [
      { pregunta: "¿Qué pasa si no aviso a tiempo?", respuesta: "El incidente queda marcado con «Venció el aviso a los clientes» o «avisados fuera de plazo» y cuenta en la cifra de avisos fuera de plazo." },
      { pregunta: "¿Por qué hay incidentes que nadie abrió?", respuesta: "Cuando una lectura de salud marca un componente como caído y no había incidente para él, el sistema abre uno de severidad Mayor solo." },
    ],
    claves: ["incidentes", "caída", "sev1", "sev2", "post mortem", "causa raíz", "aviso a clientes", "falla del sistema"],
  },

  "/consola/anuncios": {
    queHaces:
      "Redactas, programas y publicas avisos que las empresas ven como una franja en su sistema mientras dure la ventana. La tabla muestra anuncio (título y texto), tipo (información, novedad, mantenimiento o incidente, con su número), para quién (todas, por plan o empresas elegidas), cuándo se ve (desde, hasta y la hora del mantenimiento) y estado (borrador, programado, publicado, terminado o cancelado). Filtros: estado y tipo. Al abrir uno ves sus datos y cómo lo ve la empresa. Un mantenimiento se anuncia con la anticipación mínima de la plataforma (48 horas por defecto). Los anuncios de incidentes se publican desde el incidente.",
    acciones: [
      { boton: "«Nuevo anuncio» / «Editar»", hace: "Guarda como borrador: título, texto, tipo (información, novedad o mantenimiento), destinatarios, inicio y fin del mantenimiento si aplica y la ventana en que se ve (vacía = desde que se publica / hasta cancelarlo o hasta que termina el mantenimiento). Los de incidente no se editan aquí. Solo administración de plataforma e ingeniería." },
      { boton: "«Publicar»", hace: "Publica un borrador: se ve ya, o queda programado si su inicio es futuro. Llega a todas las empresas destinatarias. Administración e ingeniería." },
      { boton: "«Cancelar»", hace: "Deja de mostrarse en las empresas. Un anuncio cancelado o terminado ya no se cambia: hay que crear otro. Administración e ingeniería." },
    ],
    pasos: [
      "Pulsa «Nuevo anuncio» y escribe título y texto como los leerá la empresa.",
      "Elige el tipo y a quién va dirigido.",
      "Si es un mantenimiento, pon su inicio y fin respetando la anticipación mínima.",
      "Guarda el borrador, revisa cómo se ve y pulsa «Publicar».",
    ],
    dudas: [
      { pregunta: "¿Esto pone la plataforma en mantenimiento?", respuesta: "No. Solo avisa a las empresas. La consola no tiene un botón que detenga el sistema." },
    ],
    claves: ["anuncios", "avisos", "comunicado", "mantenimiento programado", "novedades", "franja", "aviso a empresas"],
  },

  "/consola/blog": {
    queHaces:
      "Administras los artículos del blog de la página de GestionCarnica, que aparecen en /blog al publicarlos o en su fecha programada. Las empresas no ven esta sección. Cifras: publicados (y el total), programados, borradores y suscriptores activos del boletín. Pestañas por estado (todos, publicados, programados, borradores) y una tabla con artículo (portada, título, destacado y resumen), categoría, autor, minutos de lectura, estado con su fecha, fecha de edición y enlace para verlo en la página. Hay buscador (título, resumen o autor) y filtro de categoría.",
    acciones: [
      { boton: "«Nuevo artículo»", hace: "Crea un borrador con su título y abre el editor. Solo quien administra la plataforma." },
      { boton: "«Suscriptores»", hace: "Muestra los correos del boletín con fecha de consentimiento, origen y estado (activo o de baja), con buscador y filtro. Solo lo ve quien administra el blog, porque son datos personales." },
      { boton: "«Ver»", hace: "Abre el artículo publicado en la página, en otra pestaña." },
      { boton: "Clic en una fila", hace: "Abre el editor del artículo (en solo lectura si tu rol no escribe)." },
    ],
    pasos: [
      "Pulsa «Nuevo artículo» y escribe el título.",
      "Completa el texto, la portada y los datos en el editor.",
      "Publícalo o prográmalo desde el editor.",
      "Revisa en la pestaña «Publicados» que salga y pulsa «Ver» para mirarlo en la página.",
    ],
    claves: ["blog", "artículos", "contenido", "boletín", "newsletter", "suscriptores", "página web"],
  },

  "/consola/blog/editar": {
    queHaces:
      "Escribes un artículo del blog. Arriba ves los minutos de lectura, cuándo se editó y se publicó, su estado y un enlace a la página si ya está publicado. A la izquierda: título, resumen (hasta 300 caracteres; se ve en la lista y en buscadores), el texto con formato (títulos, listas, enlaces e imágenes) y las preguntas frecuentes (hasta 12) que salen al final y como datos para buscadores. A la derecha: portada con su texto alternativo; datos (categoría, autor, cargo del autor, enlace del artículo y si es destacado) y buscadores (título y descripción para buscadores; vacíos usan el título y el resumen). Si sales con cambios sin guardar, el navegador avisa. Quien no administra la plataforma lo ve en solo lectura.",
    acciones: [
      { boton: "«Guardar»", hace: "Guarda los cambios (el asterisco indica que hay cambios). El texto se limpia al guardar y el editor muestra lo guardado. Si otra persona lo cambió mientras tanto, avisa. Solo administración de plataforma." },
      { boton: "«Publicar»", hace: "Guarda y publica ya en la página. Solo administración de plataforma." },
      { boton: "«Programar»", hace: "Guarda y lo deja programado para la fecha y hora elegidas; sale solo. Solo administración de plataforma." },
      { boton: "«Despublicar»", hace: "Lo quita de la página y vuelve a borrador. Solo administración de plataforma." },
      { boton: "«Borrar»", hace: "Elimina para siempre un borrador; uno publicado o programado hay que despublicarlo antes. No se deshace. Solo administración de plataforma." },
      { boton: "«Subir imagen» / «Cambiar» / «Quitar» (portada) e imagen en el texto", hace: "Sube imágenes JPG, PNG o WebP para la portada o para el cuerpo." },
    ],
    pasos: [
      "Escribe el título y un resumen claro.",
      "Redacta el texto usando los botones de formato e inserta imágenes si hace falta.",
      "Sube la portada y escribe su texto alternativo.",
      "Completa categoría, autor y, si quieres, los datos para buscadores y las preguntas frecuentes.",
      "Pulsa «Guardar» y luego «Publicar» o «Programar».",
    ],
    claves: ["editar artículo", "escribir blog", "publicar artículo", "programar publicación", "seo", "portada"],
  },

  "/consola/legales": {
    queHaces:
      "Administras los términos del servicio y la política de privacidad que se ven en la página (/terminos y /privacidad) y que acepta cada empresa al registrarse. Cada cambio es una versión nueva: lo publicado no se modifica, para poder demostrar qué texto aceptó cada una. Pestañas por documento. Cifras: versión vigente y desde cuándo, revisión legal (pendiente o revisada, con fecha y quién), aceptaciones de la vigente y en total. La tabla muestra cada versión con su resumen de cambios, estado (borrador, publicada o reemplazada), vigencia, revisión legal, quién la publicó y cuántas aceptaciones tuvo. Si la vigente no tiene revisión legal, la página muestra el aviso «Borrador pendiente de revisión legal».",
    acciones: [
      { boton: "«Nueva versión»", hace: "Crea un borrador con el texto de la versión publicada y abre el editor. Solo hay un borrador por documento: si ya existe, el botón dice «Seguir con el borrador». Solo administración de plataforma." },
      { boton: "«Marcar revisada»", hace: "Indica que el abogado ya revisó la versión publicada: la página deja de mostrar el aviso de borrador. Queda en la bitácora y no se deshace. Solo administración de plataforma." },
      { boton: "«Ver aceptaciones» o el número de aceptaciones", hace: "Muestra quién aceptó cada versión: correo, empresa y RUC, estado del registro, fecha, IP y navegador, con buscador y filtro por versión. Solo administración de plataforma, porque son datos personales." },
      { boton: "«Ver en la página»", hace: "Abre la versión publicada en la página, en otra pestaña." },
      { boton: "Clic en una fila", hace: "Abre la versión: el borrador para editarlo; las publicadas y reemplazadas, en solo lectura." },
    ],
    pasos: [
      "Elige la pestaña del documento que quieres cambiar.",
      "Pulsa «Nueva versión» y haz los cambios en el editor.",
      "Escribe qué cambió, guarda y publica.",
      "Cuando el abogado lo revise, pulsa «Marcar revisada».",
    ],
    claves: ["términos", "términos y condiciones", "política de privacidad", "privacidad", "documentos legales", "ley 29733", "datos personales", "aceptación", "abogado", "versiones"],
  },

  "/consola/legales/editar": {
    queHaces:
      "Preparas una versión de los términos del servicio o de la política de privacidad. Arriba ves el documento, el número de versión, sus fechas y su estado. A la izquierda: el título y el texto con formato (títulos de sección, listas, negritas y enlaces). A la derecha: el resumen de los cambios, obligatorio para publicar, que queda en el historial y en la bitácora, y lo que conviene revisar antes de publicar (los datos entre corchetes y los plazos). Una versión publicada o reemplazada se ve en solo lectura: su texto ya no se cambia. Si sales con cambios sin guardar, el navegador avisa.",
    acciones: [
      { boton: "«Guardar»", hace: "Guarda el borrador (el asterisco indica que hay cambios). El texto se limpia al guardar. Si otra persona lo cambió mientras tanto, avisa. Solo administración de plataforma." },
      { boton: "«Publicar»", hace: "Guarda y publica: la versión pasa a verse en la página, la anterior queda reemplazada y los registros nuevos aceptan esta. Puedes marcar que el abogado ya la revisó. No se deshace. Solo administración de plataforma." },
      { boton: "«Borrar»", hace: "Elimina el borrador. La versión publicada no cambia. Solo administración de plataforma." },
      { boton: "«Ver en la página»", hace: "Abre la versión publicada en la página, en otra pestaña." },
    ],
    pasos: [
      "Haz los cambios en el texto y completa los datos entre corchetes.",
      "Escribe en «Qué cambió» un resumen claro.",
      "Pulsa «Guardar» y revisa el texto.",
      "Pulsa «Publicar» y marca si ya lo revisó el abogado.",
    ],
    claves: ["editar términos", "editar privacidad", "publicar términos", "nueva versión", "revisión legal"],
  },

  "/consola/ayuda": {
    queHaces:
      "Ves y editas lo que cada empresa lee en «Manual y autoayuda» y en el PDF del manual. El texto del sistema llega con cada versión; lo que se escribe aquí manda sobre él y se ve al instante en todas las empresas. Cifras: pantallas con ayuda (y el porcentaje del sistema), editadas en la consola, pantallas sin ayuda todavía y ayudas cuyo texto del sistema cambió después de editarlas (con un aviso para revisarlas). La tabla muestra de qué es la ayuda (pantalla, resumen de un módulo o preguntas del sistema), el módulo, el estado (texto del sistema, editada en la consola, editada con el sistema cambiado, o sin ayuda) y la última edición con quién y la versión. Hay buscador (pantalla, módulo o persona) y filtros de módulo, estado y tipo. Esta ayuda de la consola no se edita aquí.",
    acciones: [
      { boton: "Buscar y filtros", hace: "Encuentran una pantalla, las de un módulo o las que están sin ayuda o con el sistema cambiado." },
      { boton: "Clic en una fila", hace: "Abre el editor de esa ayuda. Editar lo pueden soporte nivel 2, ingeniería y administración de plataforma; los demás solo leen." },
    ],
    pasos: [
      "Filtra por estado «Editada · el sistema cambió» para revisar lo que puede estar desactualizado.",
      "Filtra «Sin ayuda todavía» para ver las pantallas pendientes.",
      "Abre la que quieras corregir o escribir.",
    ],
    claves: ["manual", "ayuda", "autoayuda", "contenido del manual", "documentación", "editar ayuda"],
  },

  "/consola/ayuda/editar": {
    queHaces:
      "Editas la ayuda de una pantalla, el resumen y las preguntas de un módulo o las preguntas frecuentes del sistema. Arriba ves de qué pantalla y módulo es, su estado y, si se editó, la versión, quién y cuándo. Para una pantalla: «¿Qué estás haciendo en esta pantalla?», acciones y botones (hasta 30), paso a paso (hasta 30), dudas frecuentes y palabras para el buscador. Para un módulo: resumen y preguntas (hasta 50); para el sistema, hasta 80 preguntas. Las filas se suben, bajan y quitan. A la derecha está la vista previa tal como la ven las empresas y abajo el historial de versiones. Si sales con cambios sin guardar, el navegador avisa.",
    acciones: [
      { boton: "«Guardar»", hace: "Pide qué cambiaste y publica la ayuda al instante en el manual y el PDF de todas las empresas. Soporte nivel 2, ingeniería y administración de plataforma." },
      { boton: "«Volver al texto del sistema» / «Quitar»", hace: "Deja de usar lo escrito en la consola (o deja la pantalla sin ayuda si el sistema no trae texto), con motivo. Lo escrito queda en el historial. Mismos roles." },
      { boton: "«Usar esta versión»", hace: "Carga una versión anterior del historial en el editor; no se guarda hasta pulsar «Guardar»." },
      { boton: "«Cargar el texto del sistema»", hace: "Pone en el editor el texto que trae el sistema, por ejemplo cuando cambió después de tu edición." },
    ],
    pasos: [
      "Lee el estado: si el sistema cambió, carga su texto y compáralo.",
      "Escribe o corrige el párrafo principal, los botones, los pasos y las dudas, sin códigos internos.",
      "Revisa la vista previa.",
      "Pulsa «Guardar» y escribe qué cambiaste.",
    ],
    claves: ["editar ayuda", "manual", "texto de ayuda", "historial de ayuda", "vista previa"],
  },

  "/consola/planes": {
    queHaces:
      "Administras los planes que vende la plataforma, con sus módulos, límites y precio mensual más IGV. Un plan publicado no cambia: el cambio es una versión nueva, y las empresas conservan la versión que contrataron. Cifras: planes publicados (y módulos del catálogo), borradores, empresas suscritas en cualquier versión y precio desde. En vista de tarjetas, cada plan muestra su versión publicada (descripción, precio, límites, módulos, empresas con esa versión y fecha), su borrador y las versiones retiradas, con un aviso si faltan módulos de los que dependen otros. En vista de tabla, una fila por versión con plan, código, versión, estado, precio, módulos, prueba, límites, suscripciones, publicación y dependencias, con filtro de estado. Al abrir una versión ves precio, código, prueba, empresas, fechas, cada límite (valor y si bloquea o solo avisa) y los módulos con sus dependencias.",
    acciones: [
      { boton: "«Nuevo plan»", hace: "Crea el borrador de un plan nuevo con código (mayúsculas, no cambia) y nombre. Administración de plataforma y cobranza." },
      { boton: "«Nueva versión»", hace: "Crea un borrador copiando la versión publicada. Un plan solo tiene un borrador a la vez. Administración y cobranza." },
      { boton: "«Editar» (borrador)", hace: "Cambia nombre, precio sin IGV, a quién va dirigido, días de prueba, cada límite (vacío = sin límite, 0 = no incluido; usuarios, marcas y locales al menos 1; bloquea o solo avisa), módulos (o todos), lo que incluye para la página, orden y si es destacado. Avisa en vivo si faltan dependencias. Administración y cobranza." },
      { boton: "«Publicar»", hace: "Desde ahora se vende con esos datos y la versión publicada anterior se retira; las empresas que ya la tienen la conservan. Exige precio mayor que cero, al menos un módulo y sus dependencias. No se deshace. Administración y cobranza." },
      { boton: "«Retirar plan»", hace: "Pide motivo; deja de mostrarse en la página y no se puede elegir en el alta. Las empresas que lo tienen lo conservan. Administración y cobranza." },
      { boton: "«Borrar» (borrador)", hace: "Elimina el borrador. Administración y cobranza." },
    ],
    pasos: [
      "Pulsa «Nueva versión» en el plan a cambiar (o «Nuevo plan»).",
      "Edita el borrador: precio, límites y módulos.",
      "Corrige las dependencias que falten.",
      "Pulsa «Publicar» y confirma.",
    ],
    dudas: [
      { pregunta: "Si subo el precio, ¿les cambia a las empresas que ya tienen el plan?", respuesta: "No. Conservan la versión que contrataron; la nueva versión solo vale para las nuevas suscripciones y cambios de plan." },
    ],
    claves: ["planes", "precios", "catálogo de planes", "límites", "versión de plan", "módulos del plan", "tarifas"],
  },

  "/consola/complementos": {
    queHaces:
      "Administras los complementos: encienden un módulo que el plan no trae o suman unidades a uno de los límites (usuarios, empresas por RUC, locales, marcas, pedidos del mes, números de WhatsApp, minutos de telefonía, llamadas de API o almacenamiento). Nacen en borrador, se publican con su precio, se cobran en la corrida del mes y, retirados, ya no se contratan. La tabla muestra código, complemento con su descripción, qué hace, cómo se cobra (fijo al mes, por unidad o por paquete), precio al mes, cuántos hay contratados y en cuántas empresas, y estado, con filtro de estado y orden por columnas.",
    acciones: [
      { boton: "«Nuevo complemento»", hace: "Crea uno en borrador: código, nombre, descripción, si sube un límite (cuál y cuántas unidades) o enciende un módulo (no del núcleo), y precio al mes sin IGV (vacío mientras no se apruebe). Administración de plataforma y cobranza." },
      { boton: "«Editar»", hace: "En borrador cambia todo; publicado solo cambian el nombre y la descripción. Para otro precio, crea otro y retira este. Administración y cobranza." },
      { boton: "«Publicar»", hace: "Lo deja contratable desde «Mi suscripción» de las empresas. Exige precio. Administración y cobranza." },
      { boton: "«Retirar»", hace: "Ya no se podrá contratar; las empresas que lo tienen lo conservan hasta quitarlo. No se vuelve a publicar. Administración y cobranza." },
    ],
    pasos: [
      "Pulsa «Nuevo complemento» y elige si sube un límite o enciende un módulo.",
      "Escribe el precio aprobado.",
      "Guarda y revisa la fila.",
      "Pulsa «Publicar» para que las empresas puedan contratarlo.",
    ],
    claves: ["complementos", "add-ons", "extras", "más usuarios", "paquetes", "módulos adicionales"],
  },

  "/consola/catalogos": {
    queHaces:
      "Actualizas los catálogos de toda la plataforma: catálogos de SUNAT, ubigeo y entidades financieras. Las empresas solo los consultan en Maestros. Eliges el catálogo, subes un archivo .txt o .csv (hasta 5 MB, una fila por línea separada por punto y coma; las líneas que empiezan con # se saltan; el formato de columnas se muestra según el catálogo) y lo revisas sin grabar. La revisión muestra filas válidas, nuevas, que cambian, que quedan igual y con error (con el número de línea), y algunos ejemplos de lo que cambia campo por campo. Solo quien administra la plataforma ve esta pantalla.",
    acciones: [
      { boton: "«Revisar sin grabar»", hace: "Lee el archivo y muestra qué cambiaría y los errores por línea. No graba nada." },
      { boton: "«Importar … filas»", hace: "Graba las filas nuevas y las que cambian. Solo aparece si el archivo no tiene errores y trae algo nuevo; con errores no se importa nada. Pide motivo y queda en la bitácora con la huella del archivo. Cambia el catálogo que ven todas las empresas y no se deshace (se corrige subiendo otro archivo). Solo administración de plataforma." },
    ],
    pasos: [
      "Elige el catálogo.",
      "Sube el archivo con el formato indicado.",
      "Pulsa «Revisar sin grabar» y corrige las líneas con error si las hay.",
      "Escribe el motivo y pulsa «Importar».",
    ],
    claves: ["catálogos globales", "sunat", "ubigeo", "bancos", "entidades financieras", "importar catálogo"],
  },

  "/consola/usuarios": {
    queHaces:
      "Administras al personal de Intelectalab que entra a la consola. Cada cuenta se activa con su contraseña y, si se le pide, su segundo factor, y el rol define lo que hace (administrador de plataforma, cobranza, soporte nivel 1, soporte nivel 2, ingeniería o solo consulta). La tabla muestra usuario (nombre, correo y «tú»), rol, estado (activo, invitado, bloqueado o de baja, con el motivo), segundo factor (activo, desactivado o pendiente), último ingreso y sesiones abiertas. Abajo, «Qué hace cada rol» lista en palabras lo que puede cada uno. Los correos deben ser de los dominios permitidos (se cambian en Parámetros de plataforma).",
    acciones: [
      { boton: "«Nuevo usuario»", hace: "Crea la cuenta con correo, nombre y rol; queda como invitado y le llega un código para activar su cuenta. Si desmarcas «Pedir segundo factor», entra solo con su contraseña, sin app. Solo quien administra la plataforma." },
      { boton: "«Editar nombre o rol»", hace: "Cambia nombre y rol; el correo no cambia. Nadie cambia su propio rol. Solo administración de plataforma." },
      { boton: "«Reenviar invitación»", hace: "Manda un código nuevo a un usuario invitado. Solo administración." },
      { boton: "«Bloquear» / «Dar de baja»", hace: "Con motivo; cierran sus sesiones abiertas de la consola. No puedes hacerlo contigo, ni dejar la plataforma sin ningún administrador activo. Solo administración." },
      { boton: "«Reactivar»", hace: "Devuelve a activo a un bloqueado o de baja que ya había activado su cuenta. Con motivo. Solo administración." },
      { boton: "«No pedir segundo factor»", hace: "En un invitado que aún no activó su cuenta: la activa solo con su contraseña, con el mismo código que ya le llegó. Con motivo. Solo administración." },
      { boton: "«Desactivar segundo factor»", hace: "Con motivo: esa persona entra solo con su correo y su contraseña, y se cierran sus sesiones. Quien consiga esa contraseña podrá entrar con su rol, así que úsalo solo si hace falta. Solo administración." },
      { boton: "«Tu segundo factor»", hace: "Desactiva el tuyo con un código de tu app, o lo vuelve a activar escaneando el código QR. Lo usa cualquier rol." },
      { boton: "«Reiniciar segundo factor» / «Reiniciar acceso»", hace: "Para quien perdió el celular o su contraseña: vuelve a invitado, se cierran sus sesiones y le llega un código para crear su contraseña y, si usa segundo factor, configurar su app de nuevo. No para el tuyo propio ni para alguien de baja. Solo administración." },
    ],
    pasos: [
      "Pulsa «Nuevo usuario», escribe correo, nombre y rol, y guarda.",
      "La persona activa su cuenta con el código del correo, su contraseña y, si se le pide, su app autenticadora.",
      "Si se va del equipo, usa «Dar de baja» con el motivo.",
      "Si pierde su celular, usa «Reiniciar segundo factor».",
    ],
    dudas: [
      { pregunta: "¿Puedo borrar un usuario?", respuesta: "No. Se da de baja para conservar su historial en la bitácora." },
    ],
    claves: ["usuarios de plataforma", "personal", "equipo intelectalab", "roles", "segundo factor", "dar de baja", "invitar"],
  },

  "/consola/negocio": {
    queHaces: "Pones los datos de GestionCarnica que ven las personas en la página: razón social, RUC, dirección, WhatsApp, teléfono, horario, correos y redes. Al guardar cambian en el pie, Contacto, el botón de WhatsApp, el Libro de Reclamaciones y los documentos legales.",
    acciones: [
      { boton: "«Guardar datos»", hace: "Revisa los datos y los publica al momento. Queda en la bitácora con lo que había antes. Solo quien administra la plataforma." },
      { boton: "«Ver la página»", hace: "Abre Contacto en otra pestaña para comprobar cómo se ven." },
    ],
    pasos: ["Escribe o corrige los datos.", "Pulsa «Guardar datos».", "Abre «Ver la página» y comprueba que salgan bien."],
    dudas: [
      { pregunta: "¿Qué pasa si dejo un dato vacío?", respuesta: "No se muestra en la página. En los documentos legales queda el corchete, por ejemplo [RUC], para que se note que falta." },
      { pregunta: "¿Quién recibe el aviso de un reclamo?", respuesta: "El correo que pongas en «Correo que recibe los reclamos». Ese correo no sale en la página." },
    ],
    claves: ["datos del negocio", "ruc de gestioncarnica", "dirección", "whatsapp de ventas", "redes sociales", "correo de soporte", "pie de página"],
  },

  "/consola/parametros": {
    queHaces:
      "Ves y cambias los valores que valen para toda la plataforma, agrupados en «Consola, soporte y operación», «Suscripciones y cobro» y «Registro de empresas». Entre ellos: duración de la sesión de la consola, redes permitidas para entrar, dominios de correo del personal, días de prueba por defecto y su tope, cierre automático de tickets, horas máximas de un acceso de soporte, plazo para avisar incidentes, anticipación de los mantenimientos, pesos y cortes de la salud de las empresas, días de vencimiento de comprobantes, días de gracia y de solo lectura de la mora, máximo de prórroga, y RUC y nombre con que factura Intelectalab. Cada uno muestra su nombre técnico, descripción, valor, si está modificado o por defecto y su último cambio. Hay buscador (nombre, descripción o valor) y, abajo, el historial de cambios (fecha, parámetro, antes, después, motivo y quién).",
    acciones: [
      { boton: "Lápiz «Cambiar»", hace: "Cambia el valor con motivo obligatorio; se valida el rango y que no rompa otras reglas (por ejemplo, la prueba por defecto no pasa el tope, y en las redes permitidas debe estar tu IP o te quedarías sin acceso). Afecta de inmediato a toda la plataforma y a las empresas. Solo quien administra la plataforma." },
      { boton: "Reloj «Ver historial»", hace: "Muestra los cambios de ese parámetro con motivo, fecha y quién." },
    ],
    pasos: [
      "Busca el parámetro por su descripción.",
      "Pulsa el lápiz y escribe el nuevo valor.",
      "Escribe el motivo y guarda.",
      "Comprueba el cambio en el historial de abajo.",
    ],
    dudas: [
      { pregunta: "¿Qué pasa si dejo vacío el RUC emisor?", respuesta: "La corrida de cobro solo arma comprobantes en borrador: no se emiten ni se cobran." },
    ],
    claves: ["parámetros", "configuración", "ajustes de plataforma", "ruc emisor", "días de prueba", "redes permitidas", "mora"],
  },

  "/consola/respaldos": {
    queHaces:
      "Ves los respaldos de toda la plataforma: la base completa y los archivos subidos, con la huella de cada parte. Se hacen solos cada madrugada y cuando ingeniería o administración los piden; se conservan los últimos en el servidor (14 por defecto). Avisos: si aún no hay respaldos, si alguno falló en 7 días y que están en el mismo servidor (hay que descargar uno con regularidad y guardarlo fuera, cifrado). Cifras: último respaldo, tamaño de la base y tablas, respaldos en el servidor y disco libre. La tabla muestra número, fecha, origen, quién lo pidió, motivo, tamaño, estado y resultado de la prueba de restauración, con buscador y filtros de estado, origen y fechas. Al abrir uno ves duración, versión del sistema, descargas, cada parte con su huella y los pasos de la prueba. Restaurar la base de producción se hace a mano en el servidor, nunca desde aquí.",
    acciones: [
      { boton: "«Respaldar ahora»", hace: "Pide un respaldo con motivo: tarda unos minutos y no detiene el sistema. Uno a la vez y con límite por hora. Administración de plataforma e ingeniería." },
      { boton: "«Probar» / «Probar restauración»", hace: "Revisa las huellas y el contenido; si hay base de prueba, lo restaura allí (nunca en producción). Administración e ingeniería." },
      { boton: "«Descargar»", hace: "Baja la base o los archivos. Pide el código de tu app autenticadora cada vez, salvo que hayas desactivado tu segundo factor; el enlace vale pocos minutos. Trae los datos de todas las empresas: guárdalo cifrado. Queda en la bitácora, también los códigos errados. Solo quien administra la plataforma." },
    ],
    pasos: [
      "Revisa que el último respaldo sea de esta madrugada y esté correcto.",
      "De vez en cuando, pulsa «Probar» en uno reciente para comprobar que se restaura.",
      "Descarga uno con regularidad y guárdalo fuera del servidor, cifrado.",
      "Antes de un cambio grande, pulsa «Respaldar ahora» con el motivo.",
    ],
    claves: ["respaldos", "backup", "copia de seguridad", "restaurar", "descargar respaldo", "base de datos"],
  },

  "/consola/mantenimiento": {
    queHaces:
      "Ves cómo está la aplicación por dentro. Si la depuración está encendida en producción o la configuración no está en caché, sale un aviso. Cifras: entorno con versiones, trabajos en cola por procesar, trabajos fallidos (y en las últimas 24 horas) y disco libre. «Caché» muestra qué está en caché, la última limpieza y las dos cachés que se pueden limpiar. «Cola de trabajos» muestra cada cola con pendientes, en proceso y el más antiguo. «Trabajos fallidos» lista trabajo, cola, cuándo falló y el error, con buscador y filtros de cola y fechas; al abrir uno ves conexión, intentos y el error completo. «Tareas programadas» lista cada tarea con cuándo corre, la próxima vez y si evita solaparse. Se actualiza sola cada minuto. Esta pantalla no pone la plataforma en modo mantenimiento.",
    acciones: [
      { boton: "«Avisar un mantenimiento»", hace: "Lleva a Anuncios para avisar a las empresas. No detiene nada." },
      { boton: "«Limpiar» (caché de datos)", hace: "Vacía parámetros, menús y contadores guardados; se recalculan solos. Afecta a toda la plataforma. Pide motivo. Administración de plataforma e ingeniería." },
      { boton: "«Limpiar» (caché de la aplicación)", hace: "Borra y vuelve a armar configuración, rutas, eventos y vistas, además de la de datos, como en un despliegue. Afecta a toda la plataforma. Pide motivo. Administración e ingeniería." },
      { boton: "«Reintentar» / «Reintentar todos»", hace: "Devuelven trabajos fallidos a la cola. Si un trabajo envía mensajes o cobra, podría repetirse: revísalo antes. Administración e ingeniería." },
      { boton: "«Descartar»", hace: "Borra un trabajo fallido con motivo; no se vuelve a procesar ni se deshace. Administración e ingeniería." },
    ],
    pasos: [
      "Mira las cifras: si hay trabajos fallidos, abre la lista.",
      "Lee el error de cada uno antes de decidir.",
      "Reintenta los que sean seguros y descarta los que ya no sirvan, con motivo.",
      "Si un cambio de parámetros no se ve, limpia la caché de datos.",
    ],
    claves: ["mantenimiento", "caché", "cola", "trabajos fallidos", "tareas programadas", "cron", "servidor"],
  },

  "/consola/manual": {
    queHaces:
      "Lees la ayuda de cada pantalla de la consola. Arriba está el resumen de la consola y un buscador por acción, pantalla o palabra. A la izquierda, los grupos del menú con cuántas pantallas tienen ayuda; a la derecha, las pantallas del grupo elegido en pestañas, con qué haces en ella, sus botones con quién puede usarlos, el paso a paso, sus dudas y un enlace para ir a la pantalla (las internas, como la ficha o los editores, se abren desde su lista). Al final, las preguntas frecuentes de la consola, filtradas por lo que busques. La pantalla elegida queda en la dirección, para volver o compartir el enlace.",
    acciones: [
      { boton: "Buscador", hace: "Filtra pantallas y preguntas por las palabras que escribas." },
      { boton: "Grupo de la izquierda y pestañas", hace: "Eligen qué pantalla leer." },
      { boton: "«Ir a esta pantalla»", hace: "Abre la pantalla descrita." },
    ],
    pasos: [
      "Escribe lo que necesitas hacer, por ejemplo «suspender» o «respaldo».",
      "Elige el grupo y la pestaña de la pantalla.",
      "Lee los botones y el paso a paso, y pulsa «Ir a esta pantalla».",
    ],
    claves: ["manual de la consola", "ayuda", "cómo se usa", "guía", "preguntas frecuentes"],
  },

  "/consola/bitacora": {
    queHaces:
      "Ves todo lo que se hace en la consola: ingresos e intentos fallidos, altas y cambios de empresas, suscripciones, planes, usuarios, parámetros, catálogos, cobranza, tickets, accesos de soporte, incidentes, anuncios, blog, respaldos, mantenimiento y manual, con quién, el motivo y la IP. Nadie la puede cambiar ni borrar. Cifras: acciones registradas, de hoy, acciones del soporte dentro de empresas e intentos rechazados. La tabla muestra cuándo, acción, quién, empresa, motivo y detalle, e IP, con buscador (persona, motivo, empresa o IP), filtros de acción, usuario, empresa y fechas, orden y paginación. Al abrir una fila ves sus datos, el detalle y el registro completo.",
    acciones: [
      { boton: "Buscar y filtros", hace: "Acotan por acción, persona, empresa y rango de fechas. «Limpiar filtros» los quita." },
      { boton: "Clic en una fila", hace: "Abre el detalle de la acción con el registro completo tal como se guardó." },
    ],
    pasos: [
      "Filtra por empresa o por persona según lo que investigues.",
      "Acota las fechas.",
      "Abre la acción para ver el motivo y el detalle.",
    ],
    claves: ["bitácora", "auditoría", "registro de acciones", "quién hizo", "historial de la consola", "log"],
  },
};
