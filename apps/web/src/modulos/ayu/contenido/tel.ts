// Ayuda del módulo Telefonía. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

/** Duda común a todas las pantallas: el módulo llega apagado. */
const dudaApagada = {
  pregunta: "¿Por qué la pantalla solo dice que Telefonía está apagada?",
  respuesta:
    "Telefonía viene incluida pero apagada. Mientras lo esté, sus pantallas solo muestran ese aviso, no se configura nada y no se cursa ninguna llamada. Se enciende en Módulos activables, después de completar los primeros pasos de su lista de activación.",
};

/** Duda común: sin permiso para la configuración de la central. */
const dudaSoloConsulta = {
  pregunta: "¿Por qué no puedo cambiar nada aquí?",
  respuesta:
    "La configuración de la central la cambia el administrador del sistema (y Gerencia). Supervisión de ventas la puede consultar; las vendedoras no entran a esta pantalla.",
};

export const ayudaTel: AyudaModulo = {
  modulo: "TEL",
  resumen:
    "La central de llamadas de la empresa: los clientes llaman a números de la empresa y las vendedoras llaman con el número de la marca, nunca con su celular. Las llamadas se graban con aviso, las perdidas dejan una tarea de devolverlas y la supervisión ve todo en un panel. Viene incluida pero apagada, y las llamadas reales solo funcionan con Twilio conectado en Integraciones.",
  pantallas: {
    "TEL-01": {
      queHaces:
        "Ves los 6 pasos para que la central funcione y en qué etapa está. Arriba tienes tres cifras: «Etapa» («En configuración» o «En vivo», con desde cuándo), «Lista de activación» (cuántos pasos de 6 están hechos) y «Proveedor» (se cambia en Ajustes). La tabla muestra cada paso con número, qué se hace, estado (Hecho o Pendiente), responsable, fecha y evidencia. Los pasos son: proveedor y números contratados, desvío del operador, aviso de grabación, usuarias de las vendedoras, política de grabación firmada y encendido. Al encender Telefonía en Módulos activables queda «En configuración»: se prepara todo pero no entran ni salen llamadas. Si volvió a configuración, verás el motivo. Solo se ve con el módulo encendido.",
      acciones: [
        {
          boton: "Marcar hecho / Actualizar",
          hace: "Marca un paso con su responsable (si lo dejas vacío, quedas tú) y la evidencia: qué se hizo y dónde está el respaldo, con al menos 5 caracteres. El paso 6, «Encendido», no se marca aquí: se marca solo al encender en Módulos activables. Solo el administrador del sistema y Gerencia.",
        },
        {
          boton: "Pasar a en vivo",
          hace: "Pone la central en vivo: desde ahí entran y salen llamadas. Solo se activa con los 6 pasos hechos; si falta alguno, el sistema dice cuáles.",
        },
        {
          boton: "Volver a configuración",
          hace: "Detiene las llamadas sin borrar nada. Pide un motivo de al menos 10 caracteres, que queda registrado. Sirve, por ejemplo, para cambiar de proveedor.",
        },
      ],
      pasos: [
        "Enciende Telefonía en Módulos activables (pide los 5 primeros pasos con su evidencia).",
        "Entra a esta pantalla y revisa que cada paso tenga responsable, fecha y evidencia; usa «Actualizar» si hace falta.",
        "Configura Ajustes, Números y desvíos, Menú de voz y horario y Grupos de llamada.",
        "Cuando esté todo listo, pulsa «Pasar a en vivo».",
        "Si necesitas detener las llamadas, usa «Volver a configuración» con el motivo.",
      ],
      dudas: [
        dudaApagada,
        {
          pregunta: "¿Qué pasa con lo registrado si se apaga Telefonía?",
          respuesta:
            "Se conserva todo: llamadas, grabaciones y ajustes. La central vuelve a configuración y las pantallas se bloquean hasta encenderla otra vez.",
        },
      ],
      claves: ["lista de activación", "encender telefonía", "pasar a en vivo", "central telefónica", "activar llamadas", "puesta en marcha"],
    },

    "TEL-02": {
      queHaces:
        "Defines cómo funciona la central. En «Proveedor y grabación» eliges el proveedor (Twilio, el adaptador de prueba sin llamadas reales u otro con números de Lima) y el conector de Integraciones donde están sus credenciales, si se graban y si se transcriben las llamadas, el texto del aviso de grabación (obligatorio si se graba), los días que se guardan las grabaciones (180 mientras el abogado de datos personales lo valida, de 1 a 3650) y si solo se llama a clientes o leads registrados. En «Reparto de llamadas» van el reparto por defecto (por turno o a todas a la vez), los segundos que suena cada vendedora (5 a 120) y los minutos para devolver una perdida. En «Tarifas del proveedor» van los precios en dólares por minuto que se usan para el costo. Al costado están el audio del aviso, una nota sobre las llamadas de WhatsApp (no pasan por la central ni se graban) con el número de la central, y otra sobre datos personales. Las llamadas reales solo funcionan con el proveedor Twilio y su conector listo (Account SID, credencial y dirección de avisos activa en Integraciones); «Otro con números de Lima» todavía no cursa llamadas, y el adaptador de prueba no funciona en producción.",
      acciones: [
        {
          boton: "Guardar ajustes",
          hace: "Guarda todo. Si cambias la retención, los plazos, la transcripción o «solo registrados», pide un motivo de al menos 10 caracteres y el cambio queda en el historial de parámetros. Con la central en vivo no se puede cambiar el proveedor ni el conector. Solo el administrador del sistema y Gerencia.",
        },
        {
          boton: "Subir audio / Reemplazar",
          hace: "Carga el audio del aviso de grabación (mp3, ogg o wav), que se guarda con los archivos de la empresa. Con Twilio, en las llamadas reales el aviso se lee con voz sintética a partir del texto del aviso; el audio subido queda como respaldo del paso 3 de la lista.",
        },
        { boton: "Escuchar", hace: "Reproduce el audio del aviso con un enlace temporal." },
      ],
      pasos: [
        "Elige el proveedor Twilio y el conector de Integraciones que tiene su Account SID y su credencial.",
        "Decide si se graban y transcriben las llamadas y escribe el aviso de grabación.",
        "Fija los días de retención y si solo se llama a registrados.",
        "Completa el reparto, los segundos de timbre, los minutos para devolver y las tarifas.",
        "Si cambiaste un parámetro de la empresa, escribe el motivo y pulsa «Guardar ajustes».",
        "Sube el audio del aviso.",
      ],
      dudas: [
        dudaApagada,
        {
          pregunta: "¿Por qué no puedo cambiar el proveedor?",
          respuesta: "Porque la central está en vivo. Vuelve a configuración en la Lista de activación, cambia el proveedor y vuelve a pasar a en vivo.",
        },
      ],
      claves: ["ajustes de telefonía", "Twilio", "proveedor de telefonía", "aviso de grabación", "retención de grabaciones", "tarifas", "tiempo de timbre"],
    },

    "TEL-03": {
      queHaces:
        "Ves los números a los que llaman los clientes: normalmente uno general con el menú de voz y, si se quiere, números por marca que suenan directo en su grupo. La tabla muestra número (con la referencia del proveedor), tipo (fijo de Lima, móvil virtual o línea gratuita 0800), marca, con qué atiende, los celulares desviados y el estado (Activo o Inactivo), con buscador por número o celular desviado y filtros de estado, tipo y marca. Los celulares de la publicidad no cambian: el operador desvía sus llamadas a la central. Un aviso recuerda que los números de WhatsApp siguen en la app y solo se desvían sus llamadas de voz.",
      acciones: [
        {
          boton: "Agregar número",
          hace: "Pide número (con código de país; si lo escribes local se guarda con +51), tipo, marca (o general), si atiende con el menú de voz o con un grupo de llamada (uno de los dos), estado, celulares desviados separados por coma y la referencia del proveedor. Solo el administrador del sistema y Gerencia.",
        },
        {
          boton: "Clic en un número",
          hace: "Abre su ficha para editarla. Un número que deja de usarse se pasa a inactivo: no se borra. Un número inactivo puede quedar sin menú ni grupo.",
        },
      ],
      pasos: [
        "Pulsa «Agregar número» y escribe el número que dio el proveedor.",
        "Elige si es general o de una marca y con qué atiende.",
        "Escribe los celulares de la publicidad que el operador desvía a este número.",
        "Guarda y pide al operador la constancia del desvío (paso 2 de la lista).",
      ],
      dudas: [
        dudaApagada,
        {
          pregunta: "¿Qué celulares puedo poner como desviados?",
          respuesta:
            "Celulares peruanos distintos del número de la central, y cada celular se desvía a un solo número. Si ya está en otro, el sistema lo rechaza.",
        },
        dudaSoloConsulta,
      ],
      claves: ["números de la central", "desvío de llamadas", "número general", "0800", "celulares de la publicidad", "línea telefónica"],
    },

    "TEL-04": {
      queHaces:
        "Configuras lo que escucha el cliente al llamar a la central. Defines el nombre del menú, qué pasa fuera de horario (tarea de devolver la llamada, buzón de voz que también deja la tarea, o desvío a la supervisora), el saludo (con grabación, debe incluir el aviso), las opciones del 1 al 9 (cada una lleva a una marca, donde suena su grupo, o a Supervisión de ventas) y el horario de atención: lunes a sábado obligatorio y domingo opcional; los feriados la central está cerrada. Al costado ves «Así lo escucha el cliente» y el resumen del horario. Si alguna marca no tiene grupo de llamada, un aviso lo dice: no se puede ofrecer en el menú hasta crearle su grupo.",
      acciones: [
        { boton: "Agregar opción", hace: "Añade una opción con el siguiente dígito libre. No se repiten dígitos ni marcas." },
        { boton: "Quitar (icono de papelera)", hace: "Quita esa opción del menú." },
        { boton: "Domingo cerrado / Se atiende el domingo", hace: "Activa o cierra la atención del domingo con su horario." },
        {
          boton: "Guardar menú",
          hace: "Guarda el menú. Rechaza un saludo sin aviso cuando se graba, dígitos o marcas repetidos, marcas sin grupo, supervisoras que no lo son y horarios inválidos. Solo el administrador del sistema y Gerencia.",
        },
      ],
      pasos: [
        "Escribe el saludo con el aviso de grabación.",
        "Agrega una opción por marca y, si quieres, una para Supervisión de ventas.",
        "Fija el horario de lunes a sábado y decide si se atiende el domingo.",
        "Elige qué pasa fuera de horario.",
        "Revisa «Así lo escucha el cliente» y pulsa «Guardar menú».",
      ],
      dudas: [dudaApagada, dudaSoloConsulta],
      claves: ["menú de voz", "IVR", "horario de atención", "saludo", "fuera de horario", "buzón de voz", "opciones del menú"],
    },

    "TEL-05": {
      queHaces:
        "Ves los grupos de llamada: las personas de cada marca que atienden sus llamadas, en orden de prioridad. Hay un grupo por marca. Cada tarjeta muestra el grupo con sus personas (vendedoras y supervisoras), su estado y el «Orden de timbre» en segundos. Por turno, cada persona suena sus segundos y pasa a la siguiente; todas a la vez, suenan juntas. Si nadie contesta, la llamada va al buzón o queda como perdida. En el orden de timbre solo cuentan las personas activas con usuario activo. Tienes buscador por grupo, marca o vendedora y filtros de marca y estrategia.",
      acciones: [
        { boton: "Nuevo grupo", hace: "Crea el grupo de una marca que no tiene: marca, nombre, estrategia y segundos que suena (5 a 120). Solo aparece si hay marcas sin grupo." },
        { boton: "Editar grupo", hace: "Cambia nombre, estrategia y segundos." },
        {
          boton: "Agregar vendedora",
          hace: "Suma a una vendedora de esa marca (o de todas las marcas) o a una supervisora de ventas, al final de la prioridad. Si no hay a quién agregar, primero hay que darle la marca en Usuarios.",
        },
        { boton: "Subir / Bajar (flechas)", hace: "Intercambia la prioridad con la persona de al lado." },
        { boton: "Pausar / Activar", hace: "Saca a la persona del timbre sin quitarla del grupo, o la devuelve. Las personas no se borran de un grupo." },
      ],
      pasos: [
        "Si una marca no tiene grupo, pulsa «Nuevo grupo» y elige la estrategia.",
        "Pulsa «Agregar vendedora» para sumar a cada persona que atenderá.",
        "Ordena la prioridad con las flechas.",
        "Pausa a quien no esté atendiendo (vacaciones, descanso).",
        "Revisa el «Orden de timbre» de la tarjeta.",
      ],
      dudas: [dudaApagada, dudaSoloConsulta],
      claves: ["grupos de llamada", "orden de timbre", "prioridad", "por turno", "todas a la vez", "quién contesta"],
    },

    "TEL-06": {
      queHaces:
        "Ves el teléfono de la central: arriba su número, el proveedor, si está en horario de atención y si está «En línea» o «Sin servicio» (en configuración no entran ni salen llamadas). A la derecha están las últimas llamadas entrantes. Cuando se atiende una llamada, el sistema busca al cliente por su celular y muestra su ficha con sus pedidos y el enlace a la ficha 360; si el número no está registrado ni tiene un lead abierto, crea el lead con origen teléfono. Si la llamada quedó perdida, avisa de la tarea de devolverla. En el entorno de prueba hay un simulador para hacer como si alguien llamara. Ojo: hoy no hay teléfono dentro de la app. Con Twilio conectado, las llamadas suenan en el celular de cada vendedora registrado en su ficha de empleado, no en esta pantalla, aunque el aviso de la pantalla diga que aquí sonarán.",
      acciones: [
        {
          boton: "Contestar / No contestar / Al buzón",
          hace: "Solo en el entorno de prueba: simulan una llamada entrante con quién llama, el número de la central, la opción que marca y cuánto dura. Contestar abre la ficha; no contestar o al buzón dejan la tarea de devolverla. Solo con la central en vivo.",
        },
        { boton: "Abrir la ficha 360 / Abrir el lead", hace: "Lleva a la ficha del cliente o al lead de la llamada." },
        { boton: "Colgar", hace: "Cierra la ficha de la llamada en la pantalla." },
      ],
      pasos: [
        "Revisa que la central diga «En línea» y si está en horario.",
        "Cuando atiendas una llamada, revisa la ficha del cliente o el lead creado.",
        "Si quedó una tarea de devolverla, búscala en Mis tareas o en Llamadas perdidas.",
        "Consulta las últimas entrantes en la lista de la derecha.",
      ],
      dudas: [
        dudaApagada,
        {
          pregunta: "¿Dónde me suena la llamada?",
          respuesta:
            "Con Twilio, en tu celular registrado en tu ficha de empleado. Si tu ficha no tiene celular, no te sonará. No hay teléfono dentro del navegador.",
        },
      ],
      claves: ["teléfono", "softphone", "contestar llamada", "llamada entrante", "simular llamada", "ficha del cliente al llamar"],
    },

    "TEL-07": {
      queHaces:
        "Llamas a un cliente con el número de la marca de su pedido (o el general): el cliente nunca ve tu celular. En «Llamar por un pedido» buscas el pedido (vacío muestra los que se entregan hoy; también por número, cliente o celular) y ves cliente, celular, marca y con qué número sale. Al lado, «Cómo funciona». Debajo está «Llamadas salientes» con inicio, cliente, número con que sale, vendedora, pedido, estado y duración, con buscador por cliente, celular o pedido y filtros de estado, vendedora y fechas. La vendedora ve sus llamadas; la supervisión y Gerencia, todas las de sus marcas. El botón «Llamar» también está en la ficha 360 y en las tareas de devolver llamadas de Mis tareas; no aparece con Telefonía apagada ni sin permiso para llamar.",
      acciones: [
        {
          boton: "Llamar",
          hace: "Inicia la llamada. Con Twilio, primero te llama a tu celular de la ficha de empleado y, al contestar, marca al cliente con el número de la marca. Exige la central en vivo, que el cliente tenga celular válido y, con «solo llamar a registrados», que sea cliente o lead. Lo usan las vendedoras y Supervisión de ventas.",
        },
        {
          boton: "Registrar (en prueba)",
          hace: "Solo en el entorno de prueba: eliges cómo terminó la llamada (atendió con su duración, no contestó, ocupado o falló). Con Twilio, el resultado llega solo.",
        },
        { boton: "Clic en una llamada", hace: "Muestra su detalle: estado, número con que salió, celular, vendedora, pedido, marca, duración, aviso de grabación y costo en dólares." },
      ],
      pasos: [
        "Busca el pedido por número, cliente o celular, o elige uno de los de hoy.",
        "Revisa el celular del cliente y con qué número saldrá la llamada.",
        "Pulsa «Llamar» y contesta en tu celular cuando Twilio te llame.",
        "Al terminar, revisa la llamada en «Llamadas salientes».",
      ],
      dudas: [
        dudaApagada,
        {
          pregunta: "Me sale que mi ficha de empleado no tiene celular.",
          respuesta: "Twilio te llama primero a tu celular y luego conecta al cliente. Pide que registren tu celular en tu ficha de empleado.",
        },
      ],
      claves: ["llamar al cliente", "click to call", "llamar desde el pedido", "número de la marca", "llamadas salientes", "botón Llamar"],
    },

    "TEL-08": {
      queHaces:
        "Ves cada llamada de la central, entrante o saliente. Arriba tienes «Llamadas», «Atendidas», «Perdidas» (entrantes perdidas, sin respuesta o al buzón) y «Terminan en pedido» (porcentaje de las atendidas). La tabla muestra inicio, dirección, cliente o lead con su número, marca, vendedora, estado, espera, duración, si tiene grabación (Sí, No o Purgada) y pedido, con buscador por número, cliente, lead o pedido y filtros de dirección, estado, vendedora, marca, grabación, pedido y fechas. La vendedora ve solo sus llamadas; la supervisión y Gerencia ven todas las de sus marcas.",
      acciones: [
        {
          boton: "Clic en una llamada",
          hace: "Abre el detalle: estado, marca, desde y hacia, cliente o lead (con enlace), vendedora, opción del menú, pedido, horas de atención y fin, espera, duración, aviso de grabación, grabación con su fecha de vencimiento o retención legal, costo, identificador del proveedor y la tarea de devolver si la hubo.",
        },
        { boton: "Filtros de la tabla", hace: "Dirección, estado, vendedora, marca, con o sin grabación, con o sin pedido y rango de fechas." },
      ],
      pasos: [
        "Elige el rango de fechas.",
        "Filtra por dirección, estado o vendedora según lo que busques.",
        "Haz clic en una llamada para ver su detalle.",
      ],
      dudas: [dudaApagada],
      claves: ["historial de llamadas", "registro de llamadas", "llamadas atendidas", "llamadas de un cliente", "duración", "espera"],
    },

    "TEL-09": {
      queHaces:
        "Ves las tareas de devolver llamadas. Cada llamada perdida, sin respuesta o al buzón deja una tarea para la primera persona del grupo, que vence a los minutos fijados en Ajustes (30 por defecto). La tarea se cierra sola si el cliente vuelve a llamar y lo atienden, o si le devuelves la llamada y contesta; también se cierra con su resultado en Mis tareas. Arriba tienes «Abiertas», «Vencidas», «Hechas» (al pulsarlas filtran la tabla) y «Devueltas a tiempo». La tabla muestra vencimiento (en rojo si está vencida), cliente o lead, marca, responsable, estado (Abierta, Hecha a tiempo o Hecha tarde) y cuándo se hizo con su resultado, con buscador por número, cliente o detalle y filtros de estado, marca y responsable. La vendedora ve sus tareas; la supervisión y Gerencia, todas.",
      acciones: [
        {
          boton: "Devolver",
          hace: "Llama al cliente o lead con el número de la marca, igual que «Llamar». Si contesta, se cierran solas sus tareas de devolver abiertas. Solo para quien puede llamar y si la tarea tiene cliente o lead.",
        },
        { boton: "Clic en una fila", hace: "Abre el detalle de la llamada perdida." },
      ],
      pasos: [
        "Pulsa «Vencidas» para empezar por las más atrasadas.",
        "Pulsa «Devolver» en la tarea.",
        "Si el cliente contesta, la tarea se cierra sola; si no, ciérrala con su resultado en Mis tareas.",
      ],
      dudas: [dudaApagada],
      claves: ["llamadas perdidas", "devolver llamada", "callback", "tareas de llamadas", "vencidas", "no contestadas"],
    },

    "TEL-10": {
      queHaces:
        "Ves las grabaciones de las llamadas atendidas con aviso. Arriba tienes «Grabaciones disponibles», «Con transcripción» y «Con alertas» (estas dos filtran al pulsarlas) y «En retención legal». La tabla muestra llamada (fecha y dirección), cliente o lead, vendedora, marca, duración, transcripción, alertas y hasta cuándo se conserva (con aviso si vence en 30 días o si está en retención legal), con buscador por número, cliente, vendedora o pedido y filtros de estado, transcripción, alertas, vendedora, marca y fechas. La vendedora escucha solo sus grabaciones; la supervisión y Gerencia, todas las de sus marcas. Cada escucha o descarga queda en la bitácora con tu nombre. Con Twilio, el audio se queda guardado en Twilio y se escucha a través del sistema con un enlace de pocos minutos; con el proveedor de prueba no hay audio real.",
      acciones: [
        { boton: "Reproducir / Pausa", hace: "Escucha la grabación y deja la escucha en la bitácora. Una grabación purgada ya no se escucha." },
        { boton: "Descargar", hace: "Solo Gerencia. Pide un motivo de al menos 5 caracteres (reclamo, pedido de autoridad, revisión), que queda en la bitácora." },
        {
          boton: "Transcribir",
          hace: "Lo pide la supervisión o Gerencia con la transcripción encendida en Ajustes. El texto pasa por las reglas de control (celular ajeno, cuenta ajena, frases de control, productos fuera del catálogo) y cada coincidencia es una alerta para revisar en Alertas. Una sola vez por grabación. Hoy solo funciona con el proveedor de prueba, que da un texto de muestra; con Twilio en producción responde que la transcripción todavía no está conectada.",
        },
        { boton: "Retención legal / Quitar retención legal", hace: "La supervisión o Gerencia la ponen o quitan con motivo. Mientras siga, la grabación no se purga aunque venza." },
      ],
      pasos: [
        "Filtra por vendedora, fechas o «Con alertas».",
        "Haz clic en la grabación para abrir su detalle.",
        "Pulsa «Reproducir»; si hace falta, «Transcribir».",
        "Revisa las alertas encontradas y ábrelas con «Revisar en Alertas».",
        "Si hay un reclamo o proceso, pon la grabación en «Retención legal».",
      ],
      dudas: [
        dudaApagada,
        {
          pregunta: "¿Por qué una llamada atendida no tiene grabación?",
          respuesta: "Solo se guarda si la grabación está encendida en Ajustes y el cliente escuchó el aviso antes de hablar.",
        },
      ],
      claves: ["grabaciones", "escuchar llamada", "transcripción", "alertas de llamadas", "descargar grabación", "audio de la llamada"],
    },

    "TEL-11": {
      queHaces:
        "Supervisas la central en tres bloques. En vivo: «En curso» y «Sonando o en espera», y la tabla de llamadas en este momento (desde, número y dirección, cliente, marca, vendedora y estado), que se refresca cada 20 segundos. Del día elegido: «Atendidas» (porcentaje y cuántas de las entrantes), «Perdidas», «Espera promedio» con la duración promedio, «Alertas del mes» de las transcripciones, y la tabla por vendedora con llamadas, atendidas, perdidas, espera y duración promedio, con pedido y alertas del mes. Del mes: el costo de telefonía con minutos, voz, grabación, transcripción, total en dólares y en soles (con el tipo de cambio de venta; si no hay, 3,75), pedidos con llamada y costo por pedido. Al final, un simulador de costo con las tarifas de Ajustes. Lo ven Supervisión de ventas y Gerencia.",
      acciones: [
        { boton: "Día", hace: "Elige el día de las cifras y de la tabla por vendedora." },
        { boton: "Mes del costo", hace: "Elige el mes del costo; por defecto, el mes del día elegido." },
        { boton: "Clic en una llamada en vivo", hace: "Abre su detalle." },
        { boton: "Simulador de costo", hace: "Calcula el costo de un mes con minutos salientes a celular, pedidos con llamada y, si quieres, transcripción. No guarda nada." },
      ],
      pasos: [
        "Mira el bloque en vivo para ver si hay llamadas esperando.",
        "Elige el día y revisa atendidas, perdidas y tiempos por vendedora.",
        "Revisa las alertas del mes y el costo por pedido.",
        "Usa el simulador para estimar el costo de un mes.",
      ],
      dudas: [dudaApagada],
      claves: ["panel de supervisión", "llamadas en vivo", "costo de telefonía", "llamadas por vendedora", "tiempo de espera", "monitor"],
    },

    "TEL-12": {
      queHaces:
        "Controlas quién escucha las grabaciones y cuánto se guardan. Un aviso recuerda la Ley de Protección de Datos Personales: se avisa al inicio, se conservan solo el plazo definido, cada escucha y descarga queda registrada y al vencer se elimina el audio. Arriba tienes «Grabaciones disponibles», «Vencen en 30 días», «En retención legal», «Purgadas» (con la última corrida) y «Escuchas y descargas»; al pulsarlas abren su pestaña. Las pestañas son «Bitácora» (fecha, quién, acción, llamada y motivo; filtros de acción, persona y fechas), «Por vencer», «Retención legal», «Corridas de purga» (corrida, fecha, fecha de corte, purgadas, resultado y quién la ejecutó) y «Purgadas», todas con buscador. Cada noche a las 03:00 se purga el audio de las grabaciones vencidas sin retención legal; los datos de la llamada se conservan. Con Twilio, el audio también se borra allá. Lo ven Supervisión de ventas y Gerencia.",
      acciones: [
        {
          boton: "Correr purga de hoy",
          hace: "Corre la purga en el momento, tras confirmar. Elimina el audio de las grabaciones vencidas que no están en retención legal y no se puede deshacer. Lo pueden hacer Supervisión de ventas, Gerencia y el administrador del sistema.",
        },
        { boton: "Retención legal / Quitar retención", hace: "Pone o quita la retención de una grabación con motivo de al menos 5 caracteres." },
        { boton: "Clic en una escucha o grabación", hace: "Abre el detalle de la grabación." },
      ],
      pasos: [
        "Revisa «Vencen en 30 días» para ver qué se purgará pronto.",
        "Si alguna grabación es parte de un reclamo o proceso, ponla en retención legal.",
        "Consulta la «Bitácora» para ver quién escuchó o descargó.",
        "Revisa en «Corridas de purga» que la purga de cada noche termine bien.",
      ],
      dudas: [
        dudaApagada,
        {
          pregunta: "¿Se puede recuperar una grabación purgada?",
          respuesta: "No. El audio se elimina y no vuelve; solo quedan los datos de la llamada.",
        },
      ],
      claves: ["escuchas", "bitácora de grabaciones", "retención legal", "purga", "datos personales", "Ley 29733", "vencimiento de grabaciones"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Telefonía ya funciona?",
      respuesta:
        "Viene incluida pero apagada. Para usarla hay que encenderla en Módulos activables, completar la lista de activación, configurar la central y pasarla a en vivo. Las llamadas reales necesitan Twilio conectado en Integraciones; sin él, solo en el entorno de prueba se simulan llamadas, y en producción no se cursa ninguna.",
    },
    {
      pregunta: "¿El cliente ve el celular de la vendedora?",
      respuesta:
        "No. Las entrantes llegan a los números de la central y «Llamar» sale con el número de la marca del cliente o del pedido (o el general).",
    },
    {
      pregunta: "¿Qué pasa si nadie contesta?",
      respuesta:
        "La llamada queda perdida, sin respuesta o en el buzón y deja una tarea de devolverla para la primera persona del grupo, que vence a los minutos fijados en Ajustes. Se cierra sola si el cliente vuelve a llamar y lo atienden o si le devuelves la llamada y contesta.",
    },
    {
      pregunta: "¿Cuánto tiempo se guardan las grabaciones?",
      respuesta:
        "Los días fijados en Ajustes (180 por defecto). Al vencer, la purga de cada noche elimina el audio, salvo que la grabación esté en retención legal. Los datos de la llamada se conservan.",
    },
    {
      pregunta: "¿Se graban las llamadas de WhatsApp?",
      respuesta: "No. Las llamadas de WhatsApp no pasan por la central; solo se graban las llamadas de los números de la central, y solo si el cliente escuchó el aviso.",
    },
  ],
};
