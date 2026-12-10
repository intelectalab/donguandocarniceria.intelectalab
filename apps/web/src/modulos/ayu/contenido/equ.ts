// Ayuda del módulo Equipos y mantenimiento. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaEqu: AyudaModulo = {
  modulo: "EQU",
  resumen:
    "Aquí se lleva cada equipo de los locales (empacadoras, cocinas, ollas, balanzas, cámaras, congeladoras, moledoras y embutidoras) con su QR, la calibración de balanzas y termómetros con certificado, el mantenimiento preventivo y correctivo con su costo, y las horas de uso que van al costo de producción. Un equipo fuera de servicio o con la calibración vencida no se usa.",
  pantallas: {
    "EQU-01": {
      queHaces:
        "Ves la lista de equipos del local con su código, QR, nombre, marca, modelo y serie, categoría, local y almacén asociado, calibración, horómetro y estado. La columna «Uso hoy» dice si el equipo está «Apto» o no («Calibración vencida» o «No usar»). Arriba tienes las cifras: equipos, fuera de servicio, balanzas no aptas y valor de compra.",
      acciones: [
        {
          boton: "Nuevo equipo",
          hace: "Abre el formulario para crear un equipo: código, nombre, categoría, local, almacén asociado, centro de costo, marca, modelo, serie, capacidad, compra, vida útil, potencia, carga por hora, estado, manual y notas. Solo aparece si tu rol puede crear y editar equipos (lo hace el jefe de producción). Al guardar te lleva a su ficha.",
        },
        {
          boton: "Filtros «Categoría», «Estado» y «Uso hoy»",
          hace: "Filtran la lista por tipo de equipo, por estado («Activo», «Fuera de servicio» o «De baja») y por si es apto o no para usarse hoy. El buscador encuentra por código, nombre, marca, modelo o serie.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Equipos» quita los filtros de estado y uso; «Fuera de servicio» muestra solo esos equipos; «Balanzas no aptas» abre el Calendario de calibraciones.",
        },
        { boton: "Clic en el QR", hace: "Abre el QR grande del equipo con el botón «Imprimir», para pegarlo en el equipo. Al escanearlo con el celular se abre el Reporte de falla con ese equipo elegido." },
        { boton: "Clic en un equipo", hace: "Abre su ficha con todo su historial." },
      ],
      pasos: [
        "Pulsa «Nuevo equipo».",
        "Escribe el código y el nombre, y elige la categoría y el local. El QR se arma solo a partir del código.",
        "Si es cámara, congeladora o balanza de mostrador, elige su almacén asociado. Elige el centro de costo donde se cargarán sus mantenimientos.",
        "Llena los datos de compra, vida útil y carga por hora si los tienes.",
        "Pulsa «Crear equipo». Luego imprime su QR y pégalo en el equipo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo guardar una cámara o congeladora como activa?",
          respuesta:
            "Toda cámara y congeladora necesita su punto de temperatura registrado en Calidad antes de quedar activa. Créalo primero, o guarda el equipo como fuera de servicio mientras tanto.",
        },
        {
          pregunta: "¿Por qué la casilla «Exige calibración» está marcada y no la puedo quitar?",
          respuesta: "Toda balanza exige calibración. En otros equipos, como los termómetros, la marcas tú si corresponde.",
        },
      ],
      claves: ["lista de equipos", "maestro de equipos", "QR del equipo", "máquinas", "balanzas", "cámaras de frío"],
    },

    "EQU-02": {
      queHaces:
        "Ves todo sobre un equipo: un aviso verde si está apto para usarse hoy o rojo con el motivo si no se usa, las cifras de costo acumulado, fallas, horas de uso y horómetro, sus datos (categoría, local, almacén, marca, serie, capacidad, potencia, compra, vida útil, carga por hora, centro de costo, manual) y su QR. Abajo, cuatro pestañas con su historial.",
      acciones: [
        { boton: "Selector de equipo", hace: "Cambia el equipo que ves. Puedes buscar por código o nombre." },
        {
          boton: "Editar",
          hace: "Abre el formulario del equipo para cambiar sus datos o su estado. Un equipo con una orden correctiva abierta o fuera de servicio por calibración no conforme no se pasa a activo a mano; para darlo de baja, primero cierra o anula sus órdenes abiertas.",
        },
        { boton: "Registrar calibración", hace: "Solo en equipos que exigen calibración y si tu rol puede registrarlas. Abre el formulario de calibración con este equipo." },
        { boton: "Reportar falla", hace: "Abre el Reporte de falla con este equipo elegido. No aparece si el equipo está de baja." },
        {
          boton: "Aplicar (carga por hora sugerida)",
          hace: "Debajo del QR ves la carga por hora sugerida: lo que se deprecia al mes más el mantenimiento mensual, entre las horas de uso al mes de los últimos 90 días. Si tu rol gestiona equipos y es distinta a la actual, el botón la aplica.",
        },
        {
          boton: "Pestañas «Calibraciones», «Mantenimientos y fallas», «Planes preventivos» y «Uso y horómetro»",
          hace: "Muestran su historial. En «Mantenimientos y fallas» un clic en una orden abre su ficha. En «Uso y horómetro» ves las horas por orden de producción y las lecturas del horómetro, con un enlace a Uso del equipo para registrar.",
        },
      ],
      pasos: [
        "Elige el equipo en el selector de arriba.",
        "Mira el aviso: si está en rojo, te dice por qué no se usa (fuera de servicio, de baja o calibración vencida).",
        "Revisa las cifras de costo, fallas y horas de uso. Las tarjetas «Fallas» y «Horas de uso» te llevan a su pestaña.",
        "Usa las pestañas para ver calibraciones, órdenes, planes o uso.",
        "Si hace falta, registra una calibración o reporta una falla desde los botones de arriba.",
      ],
      dudas: [
        {
          pregunta: "¿Qué suma el «Costo acumulado»?",
          respuesta: "Suma el costo de todos sus mantenimientos y sus calibraciones. Las horas de uso cargadas a producción se ven aparte, en la tarjeta «Horas de uso».",
        },
      ],
      claves: ["ficha del equipo", "historial del equipo", "costo del equipo", "carga por hora", "depreciación", "hoja de vida"],
    },

    "EQU-03": {
      queHaces:
        "Ves todas las calibraciones registradas con su fecha, equipo, vigencia, número y archivo del certificado, proveedor, error máximo encontrado, resultado («Conforme» o «No conforme»), costo y quién la registró. Arriba están las calibraciones del año, las no conformes, el costo del año y la vigencia sugerida para balanzas. Las calibraciones no se editan ni se borran.",
      acciones: [
        {
          boton: "Registrar calibración",
          hace: "Abre el formulario: equipo, fecha, vigencia (se sugiere según los meses para balanzas), proveedor registrado o su nombre, número y archivo del certificado, resultado, error máximo, costo y notas. Mientras llenas, un aviso te dice cómo quedará el equipo. Lo hacen Calidad o el jefe de producción.",
        },
        { boton: "Filtros «Resultado» y «Categoría»", hace: "Filtran por conforme o no conforme, y por balanzas o termómetros. El buscador encuentra por equipo, certificado o proveedor." },
        { boton: "Tarjeta «No conformes»", hace: "Filtra las calibraciones no conformes. «Vigencia sugerida» abre el Calendario de calibraciones." },
        { boton: "Clic en una calibración", hace: "Abre la ficha del equipo calibrado." },
      ],
      pasos: [
        "Pulsa «Registrar calibración» y elige el equipo.",
        "Pon la fecha de calibración (no puede ser futura) y la fecha de vigencia, que debe ser posterior.",
        "Elige el proveedor registrado o escribe el nombre del laboratorio.",
        "Escribe el número de certificado y la ruta o enlace del archivo; los dos son obligatorios.",
        "Elige el resultado, anota el error máximo y el costo, y pulsa «Registrar».",
      ],
      dudas: [
        {
          pregunta: "Me equivoqué en una calibración, ¿cómo la corrijo?",
          respuesta: "Las calibraciones no se editan ni se borran. Registra otra calibración con los datos correctos.",
        },
        {
          pregunta: "¿Qué pasa si el resultado es «No conforme»?",
          respuesta:
            "El equipo queda fuera de servicio y se avisa al jefe de producción. No se usa hasta que registres una nueva calibración conforme.",
        },
      ],
      claves: ["certificado de calibración", "calibrar balanza", "laboratorio", "no conforme", "error máximo"],
    },

    "EQU-04": {
      queHaces:
        "Ves las balanzas y termómetros que exigen calibración, con el estado de su calibración («Vencida o bloqueada», «Por vencer» o «Vigente»), la fecha de vigencia, los días que faltan, el último certificado y si son aptos hoy. Con la calibración vencida no pesan ventas ni lotes, ni se usan en producción. Arriba ves las vencidas, las que vencen en 30 días, las que ya tienen aviso y el porcentaje de balanzas con calibración vigente (la meta es 100 %).",
      acciones: [
        { boton: "Pestañas «Todos», «Vencidas», «Por vencer» y «Vigentes»", hace: "Cambian el grupo de equipos que ves según el estado de su calibración." },
        { boton: "Botones «Todos», «Balanzas» y «Termómetros»", hace: "Muestran todos o solo un tipo de equipo." },
        {
          boton: "Calibrar",
          hace: "Abre el formulario de calibración con ese equipo elegido. Aparece si tu rol puede registrar calibraciones; en las vencidas se resalta.",
        },
        { boton: "Tarjetas de cifras", hace: "«Vencidas o bloqueadas» y «Vencen en 30 días» abren su pestaña." },
        { boton: "Clic en un equipo", hace: "Abre su ficha." },
      ],
      pasos: [
        "Empieza por la pestaña «Vencidas»: esos equipos no se pueden usar.",
        "Pulsa «Calibrar» en cada uno y registra su certificado.",
        "Luego revisa «Por vencer» y programa con el laboratorio las que vencen pronto.",
        "Comprueba que la tarjeta de balanzas con calibración vigente llegue al 100 %.",
      ],
      dudas: [
        {
          pregunta: "¿Quién recibe el aviso de calibración por vencer?",
          respuesta:
            "Calidad y el jefe de producción reciben un aviso unos días antes del vencimiento (los días salen en la descripción de la pantalla). Calidad recibe también un aviso diario de los equipos con la calibración ya vencida.",
        },
      ],
      claves: ["vencimiento de calibración", "balanzas vencidas", "termómetros", "agenda de calibraciones", "calibraciones pendientes"],
    },

    "EQU-05": {
      queHaces:
        "Ves los planes de mantenimiento preventivo: equipo, actividad, frecuencia (cada tantos días o cada tantas horas de uso), próxima fecha u horas, responsable, repuestos esperados, última vez que se hizo y estado («Al día», «Toca», «Vencido» o «Inactivo»). Si el plan ya tiene una orden abierta, ves su número. Arriba están los planes activos, los que tocan ahora, los vencidos y el cumplimiento del preventivo del mes.",
      acciones: [
        {
          boton: "Nuevo plan",
          hace: "Abre el formulario: equipo, actividad, frecuencia por días o por horas de uso, próxima fecha u horas, responsable, repuestos esperados y estado. Si no pones la próxima fecha u horas, se calcula desde hoy o desde el horómetro actual. Lo hace el jefe de producción.",
        },
        {
          boton: "Generar órdenes que tocan",
          hace: "Crea en el momento las órdenes preventivas de los planes que ya tocan, una por plan; si un plan ya tiene su orden abierta, no la duplica. El sistema lo hace solo cada mañana.",
        },
        { boton: "Filtro «Estado» y buscador", hace: "Filtran por estado del plan y buscan por equipo, actividad o responsable." },
        { boton: "Clic en un plan", hace: "Si gestionas mantenimiento, abre el plan para editarlo. El número de orden abierta abre la ficha de esa orden." },
        { boton: "Tarjetas de cifras", hace: "«Tocan ahora» y «Vencidos» filtran esos planes; «Cumplimiento del preventivo» abre el Tablero de equipos." },
      ],
      pasos: [
        "Pulsa «Nuevo plan» y elige el equipo.",
        "Escribe la actividad, por ejemplo cambio de aceite o limpieza profunda.",
        "Elige si la frecuencia va por «Días» o por «Horas de uso» y escribe cada cuánto.",
        "Elige el responsable y anota los repuestos que se esperan usar.",
        "Pulsa «Guardar plan». Cuando llegue la fecha o las horas, se abrirá su orden preventiva.",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo un plan pasa a «Vencido»?",
          respuesta:
            "Cuando su fecha pasó hace más días de los permitidos (lo ves en la tarjeta «Vencidos»). En ese caso se avisa al jefe de producción.",
        },
        {
          pregunta: "¿Cómo se mueve la próxima fecha del plan?",
          respuesta:
            "Al terminar su orden preventiva, el plan corre su próxima fecha desde el día en que se terminó, o sus próximas horas desde el horómetro de ese momento.",
        },
      ],
      claves: ["mantenimiento preventivo", "plan de mantenimiento", "frecuencia", "horas de uso", "cumplimiento"],
    },

    "EQU-06": {
      queHaces:
        "Ves las órdenes de mantenimiento: preventivas (de un plan) y correctivas (de una falla), con equipo, falla o actividad, urgencia, quién y cuándo la reportó, horas de parada, costo y estado («Abierta», «En curso», «Terminada» o «Anulada»). Una correctiva deja el equipo fuera de servicio hasta cerrarla. Arriba están las abiertas, las correctivas abiertas, el costo del mes y la disponibilidad del mes.",
      acciones: [
        {
          boton: "Nueva orden",
          hace: "Abre una orden «Correctiva (falla)» o «Preventiva (de un plan)», con equipo, urgencia y la falla o actividad. La preventiva pide elegir un plan activo del equipo y la abre solo el jefe de producción.",
        },
        { boton: "Filtros «Estado» y «Tipo»", hace: "Por defecto ves las «Abiertas o en curso». El buscador encuentra por orden, equipo o falla." },
        {
          boton: "Empezar trabajo",
          hace: "Dentro de la ficha de una orden abierta, la pasa a «En curso».",
        },
        {
          boton: "Terminar y costear",
          hace: "Cierra la orden con diagnóstico, horas y costo de mano de obra, repuestos (cantidad y costo), servicio externo con su proveedor y tiempo fuera de servicio. El total es mano de obra + repuestos + servicio externo y se carga al centro de costo del equipo.",
        },
        { boton: "Anular", hace: "Anula una orden abierta con un motivo de al menos 5 caracteres. Solo aparece si tu rol puede aprobar en este módulo." },
        { boton: "Tarjetas de cifras", hace: "«Abiertas» y «Correctivas abiertas» filtran la lista; «Costo del mes» y «Disponibilidad del mes» abren el Tablero de equipos." },
      ],
      pasos: [
        "Haz clic en la orden para abrir su ficha.",
        "Cuando el técnico empiece, pulsa «Empezar trabajo».",
        "Al terminar, pulsa «Terminar y costear».",
        "Escribe el diagnóstico, las horas y el costo de mano de obra, y agrega cada repuesto con su cantidad y costo.",
        "Si hubo servicio externo, pon su costo y elige el proveedor. Deja el tiempo fuera de servicio vacío para que se calcule solo.",
        "Pulsa «Terminar orden».",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo vuelve a «Activo» un equipo con una correctiva?",
          respuesta:
            "Al terminar o anular la correctiva, si no le queda otra correctiva abierta. Si además está fuera de servicio por una calibración no conforme, sigue así hasta una nueva calibración conforme.",
        },
        {
          pregunta: "¿Cómo se calcula el tiempo fuera de servicio si lo dejo vacío?",
          respuesta: "En una correctiva, desde el reporte hasta el cierre. En una preventiva, lo que duró el trabajo.",
        },
      ],
      claves: ["orden de mantenimiento", "correctivo", "preventivo", "reparación", "costo de mantenimiento", "repuestos"],
    },

    "EQU-07": {
      queHaces:
        "Reportas una falla desde el celular. Escaneas el QR pegado en el equipo (se abre esta pantalla con el equipo ya elegido), escribes su código o lo eliges de la lista, describes la falla, eliges la urgencia y tomas una foto. Se abre una orden correctiva y el equipo queda fuera de servicio. A la derecha ves «Mis últimos reportes».",
      acciones: [
        { boton: "Buscar", hace: "Busca el equipo por el código del QR que escribiste. También puedes pulsar Enter." },
        { boton: "O elige el equipo", hace: "Elige el equipo de la lista si no tienes el QR a mano." },
        {
          boton: "Foto («Tomar o elegir foto»)",
          hace: "Abre la cámara del celular o tus archivos. Se guarda el nombre del archivo de la foto en la orden.",
        },
        {
          boton: "Reportar falla",
          hace: "Abre la orden correctiva, deja el equipo fuera de servicio y avisa al jefe de producción. Si el equipo ya tenía una correctiva abierta, tu reporte se suma a esa orden en vez de abrir otra.",
        },
      ],
      pasos: [
        "Escanea el QR del equipo con la cámara del celular, o escribe su código y pulsa «Buscar».",
        "Revisa que el equipo mostrado sea el correcto. Si ya tiene una orden abierta, verás su número.",
        "Describe qué falla en «¿Qué falla?», por ejemplo «no sella» o «no enfría».",
        "Elige la urgencia: «Baja», «Normal» o «Alta».",
        "Toma la foto y pulsa «Reportar falla».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué me sale «Sin permiso para reportar fallas»?",
          respuesta: "Tu usuario no tiene permiso para reportar fallas de equipos. Pídeselo al administrador del sistema.",
        },
        {
          pregunta: "¿Puedo reportar una falla de un equipo dado de baja?",
          respuesta: "No. Un equipo de baja ya no se usa ni recibe órdenes.",
        },
      ],
      claves: ["reportar falla", "equipo malogrado", "avería", "escanear QR", "desde el celular"],
    },

    "EQU-08": {
      queHaces:
        "Registras las horas que cada equipo trabajó en una orden de producción y las lecturas del horómetro. Las horas entran al costo de la orden con la carga por hora del equipo. Ves las cifras del mes (horas, costo de equipos cargado, órdenes con equipos y equipos usados), un gráfico de horas del mes por equipo y la lista de registros con fecha, orden, equipo, horas, soles por hora, costo y quién registró.",
      acciones: [
        {
          boton: "Registrar horas",
          hace: "Pide equipo, número de la orden de producción, horas y fecha. Al elegir el equipo ves si está apto, su carga por hora y su horómetro, y el costo que se cargará. Solo se registran equipos aptos: ni fuera de servicio ni con la calibración vencida. Lo hacen el jefe de producción y los operarios de producción.",
        },
        {
          boton: "Lectura de horómetro",
          hace: "Pide el equipo y la lectura. La lectura no puede ser menor que la acumulada. Si con ella un plan por horas ya toca, te avisa.",
        },
        { boton: "Filtro «Equipo» y buscador", hace: "Filtran los registros por equipo y buscan por equipo u orden." },
      ],
      pasos: [
        "Pulsa «Registrar horas».",
        "Elige el equipo y revisa el aviso: debe decir que está apto.",
        "Escribe el número de la orden de producción.",
        "Escribe las horas trabajadas y la fecha (no puede ser futura).",
        "Revisa el costo que se mostrará y pulsa «Registrar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece la cámara o la congeladora para registrar horas?",
          respuesta: "Las cámaras, congeladoras e impresoras de etiquetas no se registran por horas de uso en producción.",
        },
        {
          pregunta: "¿Hay un límite de horas por registro?",
          respuesta: "Sí: las horas deben ser mayores que cero y un registro no pasa de 24 horas.",
        },
      ],
      claves: ["horas de uso", "horómetro", "uso de máquina", "costo por hora", "orden de producción"],
    },

    "EQU-09": {
      queHaces:
        "Ves los indicadores de equipos del mes, por equipo y local: disponibilidad (con las horas fuera de servicio), balanzas con calibración vigente (meta 100 %), costo de mantenimiento de las órdenes cerradas y cumplimiento del preventivo. Abajo hay gráficos de disponibilidad por equipo, costo por local y por equipo, costo preventivo y correctivo de los últimos meses, y la lista de balanzas con «Pesa ventas» sí o no. Es una pantalla de consulta.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes de los indicadores. Sin mes elegido ves el mes actual." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Disponibilidad» y «Costo de mantenimiento» abren las Órdenes de mantenimiento; «Balanzas con calibración vigente» abre el Calendario de calibraciones; «Cumplimiento del preventivo» abre los Planes preventivos.",
        },
        { boton: "Clic en una balanza", hace: "Abre la ficha de esa balanza." },
      ],
      pasos: [
        "Elige el mes que quieres revisar.",
        "Mira las cuatro tarjetas; las que están en rojo piden atención.",
        "Revisa qué equipos tuvieron más paradas en «Disponibilidad por equipo».",
        "Compara el costo preventivo con el correctivo en el gráfico por mes.",
        "En la lista de balanzas, abre las que dicen «No» en «Pesa ventas» para calibrarlas.",
      ],
      claves: ["indicadores de equipos", "disponibilidad", "costo de mantenimiento", "tablero", "reporte de equipos"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cuándo un equipo no se puede usar?",
      respuesta:
        "Cuando está fuera de servicio (por una orden correctiva abierta, por una calibración no conforme o puesto así a mano), cuando está de baja, o cuando exige calibración y no tiene una calibración conforme vigente. Una balanza así no pesa ventas ni lotes, y no se pueden registrar sus horas en producción.",
    },
    {
      pregunta: "¿Quién hace qué en Equipos?",
      respuesta:
        "El jefe de producción crea y edita equipos, fija la carga por hora y gestiona planes y órdenes. Calidad o el jefe de producción registran calibraciones. Las fallas las reporta quien tenga ese permiso, y las horas de uso el jefe y los operarios de producción.",
    },
    {
      pregunta: "¿Para qué sirve el QR pegado en el equipo?",
      respuesta: "Al escanearlo con el celular se abre el Reporte de falla con ese equipo ya elegido, para avisar una falla en segundos.",
    },
    {
      pregunta: "¿Cómo se calcula el costo de un mantenimiento?",
      respuesta:
        "Es la mano de obra más los repuestos (cantidad por costo) más el servicio externo. Se carga al centro de costo del equipo al terminar la orden.",
    },
  ],
};
