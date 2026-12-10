// Ayuda del módulo Flota avanzada (pantallas del Mapa en vivo a Órdenes de mantenimiento). Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasFlo2 } from "./flo-2";

export const ayudaFlo: AyudaModulo = {
  modulo: "FLO",
  resumen:
    "Aquí se controla cada vehículo del reparto por dentro: la jornada del conductor con odómetro y foto del tablero, su ubicación en el mapa, el combustible y el rendimiento, el mantenimiento, los documentos, las multas, los demás costos y el costo total por km y por entrega. Los problemas abren alertas en una sola bandeja.",
  pantallas: {
    "FLO-01": {
      queHaces:
        "Ves dónde está cada vehículo activo de la flota en este momento. Arriba están las cifras «En jornada» (con cuántos van en movimiento), «GPS silencioso» (más de 10 minutos sin posición, según la configuración), «No pueden salir» (por documentos o mantenimiento) y «Alertas abiertas» de esas unidades. A la izquierda está el mapa con los locales en gris y cada vehículo con su placa y color según su estado; el trazo muestra las últimas 40 posiciones. A la derecha hay una tarjeta por vehículo con su tipo, modalidad, conductor, estado («En movimiento», «Detenido», «GPS silencioso», «Sin jornada», «Bloqueado» o «En mantenimiento»), número y hora de inicio de la jornada, km por GPS, velocidad y hora de la última posición, minutos sin señal, ruta del día, próxima parada con su hora estimada, temperatura del furgón si es refrigerado y hasta tres alertas. La pantalla se recarga sola cada 30 segundos. La ubicación sale solo del teléfono del conductor con la pantalla App · Jornada abierta: no hay un equipo GPS ni un proveedor externo conectado. El fondo del mapa viene de OpenStreetMap; sin internet verás «No se pudo cargar el mapa» con «Reintentar».",
      acciones: [
        { boton: "Filtros «Local» y «Modalidad»", hace: "Dejan solo los vehículos de un local o solo los propios o alquilados." },
        {
          boton: "Actualizar",
          hace: "Vuelve a pedir las posiciones sin esperar los 30 segundos. Cada carga del mapa también revisa documentos por vencer, mantenimientos y GPS silencioso, y abre o cierra esas alertas.",
        },
        {
          boton: "Tocar un vehículo (en el mapa o en su tarjeta)",
          hace: "Muestra solo su trazo y acerca el mapa. Debajo aparecen los enlaces «Ver el recorrido del día», «Ficha del vehículo» y, si tiene alertas, «Sus alertas». «Ver todas» vuelve a mostrar toda la flota.",
        },
      ],
      pasos: [
        "Abre el Mapa en vivo; se actualiza solo cada 30 segundos.",
        "Revisa las cifras de arriba, sobre todo «GPS silencioso» y «No pueden salir».",
        "Filtra por local o modalidad si tienes muchos vehículos.",
        "Toca un vehículo para ver su trazo, su próxima parada y su temperatura.",
        "Si algo falla, entra a «Sus alertas» o llama al conductor.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un vehículo en jornada no aparece en el mapa o sale «GPS silencioso»?",
          respuesta:
            "La posición la manda el navegador del teléfono del conductor solo mientras tiene abierta la pantalla App · Jornada con la ubicación permitida. Si la cierra, la pausa, apaga el GPS o se queda sin señal, no llegan posiciones; pasados los minutos configurados se marca «GPS silencioso» y se abre una alerta. Cuando vuelve la señal, los puntos guardados en el teléfono se envían y la alerta se cierra sola.",
        },
        {
          pregunta: "¿Puedo conectar un equipo GPS del vehículo?",
          respuesta:
            "Hoy no. En la ficha se puede marcar «Equipo GPS», pero es solo una etiqueta: el sistema no recibe posiciones de equipos ni de proveedores de rastreo. La única fuente es el teléfono del conductor.",
        },
        {
          pregunta: "¿Por qué no puedo entrar al Mapa en vivo?",
          respuesta: "Es del coordinador de delivery y de gerencia. Si tu rol no lo tiene, verás el aviso «Esta pantalla no es de tu rol».",
        },
      ],
      claves: ["mapa en vivo", "rastreo", "GPS", "dónde está el motorizado", "ubicación de vehículos", "seguimiento de flota", "GPS silencioso"],
    },

    "FLO-02": {
      queHaces:
        "Reproduces el recorrido de un vehículo en un día. Eliges el vehículo (sin elegir, se abre el primero que no es bicicleta) y la fecha, y debajo aparecen como botones los últimos días que tienen recorrido. Las cifras son «Km por GPS» (con cuántas jornadas), «Velocidad máxima» frente al límite (80 km/h por defecto), «Detenciones» de 2 minutos o más y «Tiempo en jornada» con las posiciones que pasaron el límite. El mapa muestra el trazo, el local en gris, las entregas de sus rutas numeradas por parada y con color según su estado, y las detenciones como puntos ámbar. A la derecha ves sus jornadas (número, conductor, horas, km por odómetro y estado), un gráfico de velocidad del día y la lista de entregas. Abajo está la tabla de detenciones con «Desde», «Hasta» y «Minutos». Solo hay posiciones dentro de una jornada y si el teléfono del conductor las envió.",
      acciones: [
        { boton: "Filtros «Vehículo» y «Fecha»", hace: "Eligen la unidad y el día. La fecha no puede ser futura." },
        { boton: "Días con recorrido", hace: "Cada botón con día y mes te lleva a esa fecha." },
        {
          boton: "Barra «Momento del recorrido»",
          hace: "Al moverla ves la hora y la velocidad de cada punto; al soltarla aparece en el mapa un pin con esa hora.",
        },
      ],
      pasos: [
        "Elige el vehículo y la fecha, o toca uno de los días con recorrido.",
        "Revisa los km, la velocidad máxima y las detenciones.",
        "Mueve la barra para ver dónde estaba a cada hora.",
        "Compara las entregas numeradas con el trazo.",
        "Baja a la tabla de detenciones para ver cuánto tiempo estuvo parado y dónde.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué dice que no hay posiciones ese día?",
          respuesta:
            "Solo se rastrea durante la jornada, y solo si el conductor tuvo abierta la pantalla App · Jornada con la ubicación activa. Sin jornada, o con el teléfono sin enviar, no hay recorrido.",
        },
        {
          pregunta: "¿Por qué una entrega no aparece en el mapa?",
          respuesta: "La dirección del cliente no tiene ubicación (pin). Solo se dibujan las paradas cuya dirección tiene coordenadas.",
        },
      ],
      claves: ["recorrido", "historial de ruta", "trazo GPS", "detenciones", "exceso de velocidad", "dónde estuvo", "reproducir recorrido"],
    },

    "FLO-03": {
      queHaces:
        "Ves las jornadas de cada vehículo por día. Por defecto muestra las últimas dos semanas. Las cifras son «Km reales» (suma de las jornadas cerradas), «Entregas» con los km por entrega, «Fuera de tolerancia» (odómetro frente a GPS) y «Abiertas». La tabla trae fecha y número de jornada con su hora de inicio y fin, vehículo (enlace a su ficha), conductor, ruta, odómetro inicial y final, «Km reales» (odómetro final menos inicial), «Km GPS», «Diferencia» en porcentaje (en rojo si pasa la tolerancia, 15 % por defecto), entregas hechas en sus rutas, km por entrega y estado («Programada», «Abierta», «Cerrada» o «Cancelada»). Si los km del odómetro y del GPS se alejan más que la tolerancia, la jornada queda marcada y se abre una alerta de «Odómetro y km». Cuando el teléfono no mandó posiciones, los km GPS quedan vacíos y no se compara.",
      acciones: [
        { boton: "Filtros «Desde», «Hasta», «Vehículo» y «Estado»", hace: "Cambian las jornadas que ves." },
        { boton: "Recorrido", hace: "Aparece si la jornada tiene posiciones. Abre el Recorrido histórico de ese vehículo y día." },
        { boton: "Tablero", hace: "Abre la foto del tablero que tomó el conductor al iniciar." },
        {
          boton: "Cerrar",
          hace: "Aparece en jornadas abiertas para el coordinador o gerencia. Pide odómetro final (no menor que el inicial ni que la última lectura), foto del tablero y una observación. Úsalo solo si el conductor no pudo cerrarla en la app.",
        },
      ],
      pasos: [
        "Elige el rango de fechas y, si quieres, un vehículo.",
        "Revisa la columna «Diferencia»: en rojo, odómetro y GPS no cuadran.",
        "Abre «Tablero» para ver la foto del odómetro.",
        "Abre «Recorrido» para revisar por dónde fue.",
        "Si una jornada quedó abierta porque el conductor no pudo cerrarla, pulsa «Cerrar», pon el odómetro, la foto y la razón.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué la diferencia sale vacía?",
          respuesta: "La jornada no tiene km por GPS (el teléfono no envió posiciones) o aún está abierta. Sin km de GPS no se compara.",
        },
        {
          pregunta: "Al cerrar desde aquí, ¿se revisa el checklist?",
          respuesta: "No. Al cerrar, tanto aquí como en la app, el checklist se guarda todo como «bien»; solo el inicio de la jornada pide revisar cada punto.",
        },
      ],
      claves: ["jornadas", "kilómetros reales", "odómetro", "km por entrega", "km GPS", "diferencia de km", "cerrar jornada"],
    },

    "FLO-04": {
      queHaces:
        "Ves la ficha completa de un vehículo. Sin elegir ninguno, ves una tarjeta por vehículo con su tipo, modalidad, local, odómetro, tanque, rendimiento esperado y si está «Operativo» o «No sale». Dentro de la ficha ves el aviso rojo con los motivos por los que no sale (inactivo, en mantenimiento, SOAT o revisión técnica vencidos o sin registrar, mantenimiento muy vencido), el aviso «Ficha sin completar» si aún usa los valores de su tipo, y si está en jornada. Las cifras son «Odómetro», «Último rendimiento» frente al esperado y al mínimo, «Costo del mes» con su costo por km (solo lo ve quien puede ver costos) y «Alertas abiertas». En «Datos técnicos» están código interno, placa, marca y modelo, año y color, combustible, capacidad de carga, tanque con su tope, rendimiento esperado, frío (rango y sensor), GPS («App Android» o «Equipo GPS»), y compra y depreciación si es propio o alquiler por día si es alquilado. Abajo hay pestañas «Documentos», «Mantenimiento», «Jornadas», «Cargas», «Multas» y «Odómetro» con su historial y enlaces a cada pantalla.",
      acciones: [
        {
          boton: "Editar ficha",
          hace: "Solo el coordinador de delivery. Pide código interno (no se repite), tanque en galones y rendimiento esperado en km por galón; además marca, modelo, año, color y GPS. Si el vehículo es refrigerado, el frío (refrigerado o congelado) y su mínimo y máximo. Si es propio, fecha y costo de compra, valor residual y vida útil para la depreciación. El rango de frío solo se acepta si el vehículo está marcado como refrigerado en Vehículos de Delivery.",
        },
        {
          boton: "Asignar a ruta",
          hace: "Coordinador o gerencia. Eliges fecha (desde hoy), conductor y, si puedes planificar rutas, una ruta de reparto aún no salida. Con ruta, asigna el vehículo y el conductor a esa ruta; sin ruta, deja una jornada programada ese día. Se frena si el vehículo no puede salir esa fecha o si el conductor no tiene licencia vigente.",
        },
        {
          boton: "Cambio de tablero",
          hace: "Solo gerencia. Registra la lectura del tablero nuevo con un motivo de al menos 10 caracteres; desde ahí el odómetro parte de esa lectura. No se puede si el vehículo está en jornada.",
        },
        { boton: "Todos los vehículos", hace: "Vuelve a la lista de tarjetas." },
      ],
      pasos: [
        "Elige el vehículo en la lista de tarjetas.",
        "Lee el aviso rojo, si aparece: dice por qué no puede salir.",
        "Si dice «Ficha sin completar», pulsa «Editar ficha» y pon tanque y rendimiento reales.",
        "Revisa las pestañas de documentos, mantenimiento, cargas y multas.",
        "Pulsa «Asignar a ruta» para programarlo un día o ponerlo en una ruta.",
      ],
      dudas: [
        {
          pregunta: "¿Dónde cambio la placa, el tipo o la modalidad?",
          respuesta: "En Vehículos, dentro de Delivery. La ficha de Flota avanzada agrega los datos técnicos sobre ese vehículo.",
        },
        {
          pregunta: "¿Para qué sirven el tanque y el rendimiento esperado?",
          respuesta:
            "El tanque pone el tope de cada carga de combustible (capacidad por 1,05). El rendimiento esperado decide cuándo una carga sale «Bajo» y abre una alerta.",
        },
        {
          pregunta: "¿Puedo escribir el número del equipo GPS o del sensor de temperatura?",
          respuesta: "No desde esta pantalla: el formulario no tiene esos campos. Si ya están cargados, se muestran en «Datos técnicos».",
        },
      ],
      claves: ["ficha técnica", "datos del vehículo", "tanque", "rendimiento esperado", "depreciación", "cambio de tablero", "odómetro"],
    },

    "FLO-05": {
      queHaces:
        "Registras y revisas las cargas de combustible. Por defecto ves los últimos 90 días y solo las vigentes. Las cifras son «Importe» (con cuántas cargas), «Galones», «Rendimiento bajo» y cargas sin gasto enlazado. La tabla trae número y fecha de la carga (con «app» si vino del conductor), vehículo, conductor, odómetro, galones (con «parcial» si no fue tanque lleno), importe y precio por galón, km por galón con los km recorridos, grifo y vale, gasto («Sin gasto» o el número del gasto) y estado del rendimiento («En rango», «Bajo», «Sin dato» o «Anulada»). El rendimiento sale solo con tanque lleno: km desde la carga llena anterior entre los galones cargados desde entonces.",
      acciones: [
        {
          boton: "Registrar carga",
          hace: "Lo usan el conductor, el coordinador y administración. Pide vehículo, fecha y hora, odómetro y galones, y precio por galón o importe (deben cuadrar). Opcional: tanque lleno, vale, grifo, foto del vale y el gasto. Antes de guardar muestra el tope y el rendimiento que daría. Se frena si los galones pasan el tanque por 1,05, si el odómetro baja, si el vale ya está en otra carga del vehículo o si el periodo contable está cerrado. El conductor solo registra en su jornada abierta y con la hora del momento.",
        },
        {
          boton: "Gasto",
          hace: "Coordinador o administración. Enlaza la carga a un gasto ya registrado de ese vehículo o crea su borrador en Gastos con el comprobante (si tu rol registra gastos). Cada comprobante se enlaza una sola vez.",
        },
        { boton: "Vale", hace: "Abre la foto del vale o del surtidor." },
        {
          boton: "Anular",
          hace: "Coordinador o administración. Pide un motivo de al menos 10 caracteres; la carga no se borra y el rendimiento del vehículo se recalcula.",
        },
        { boton: "Filtros «Desde», «Hasta», «Vehículo», «Estado» y «Gasto»", hace: "«Estado» muestra vigentes, anuladas o todas; «Gasto» deja solo las que no tienen gasto." },
      ],
      pasos: [
        "Pulsa «Registrar carga» y elige el vehículo.",
        "Escribe el odómetro y los galones; mira el tope del tanque.",
        "Pon el precio por galón o el importe y el número de vale.",
        "Marca «Tanque lleno» si llenaste y revisa el rendimiento que muestra.",
        "Toma la foto del vale y, si puedes, enlaza o crea el gasto.",
        "Guarda: si el rendimiento sale bajo, se abre una alerta.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué una carga sale «Sin dato» en rendimiento?",
          respuesta: "Fue parcial (sin tanque lleno) o es la primera carga llena del vehículo, que sirve de base. El rendimiento se calcula en la siguiente carga llena.",
        },
        {
          pregunta: "¿Por qué no me deja anular con un motivo corto?",
          respuesta: "La pantalla pide 5 caracteres, pero el sistema exige al menos 10. Escribe un motivo más completo.",
        },
      ],
      claves: ["combustible", "gasolina", "petróleo", "grifo", "vale de combustible", "tanque lleno", "galones"],
    },

    "FLO-06": {
      queHaces:
        "Ves cuántos km por galón rinde cada vehículo y cada conductor frente a lo esperado. Por defecto ves los últimos 90 días. Las cifras son «Km recorridos» (con cuántas cargas llenas), «Galones» con el rendimiento de toda la flota, «Cargas con rendimiento bajo» y «Alertas de rendimiento» abiertas o atendidas. La tabla por vehículo trae km por galón real, esperado con su mínimo, desvío en porcentaje, km, galones y cargas llenas con cuántas fueron bajas. Debajo hay un gráfico de tendencia por vehículo con la línea punteada del mínimo y los puntos rojos que quedaron debajo, y una tabla «Por conductor» con su vehículo, km por galón, esperado, desvío y cargas. El mínimo es el esperado menos la tolerancia (15 % por defecto).",
      acciones: [
        { boton: "Filtros «Desde» y «Hasta»", hace: "Eligen el periodo de las cargas llenas que se cuentan." },
        { boton: "Nombre del vehículo", hace: "Abre sus Cargas de combustible." },
      ],
      pasos: [
        "Elige el periodo.",
        "Revisa en la tabla los desvíos en rojo.",
        "Mira el gráfico de tendencia del vehículo para ver si es una carga o algo que se repite.",
        "Compara por conductor si el mismo vehículo rinde distinto con cada uno.",
        "Entra a las cargas del vehículo para revisar vales y odómetros.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un vehículo no aparece?",
          respuesta: "No tiene cargas llenas con rendimiento en ese periodo. Las cargas parciales y la primera carga llena no dan rendimiento.",
        },
      ],
      claves: ["rendimiento", "km por galón", "consumo de combustible", "eficiencia", "desvío", "gasto de combustible por conductor"],
    },

    "FLO-07": {
      queHaces:
        "Llevas el plan de mantenimiento de cada vehículo: tareas como cambio de aceite, llantas o frenos cada cierta cantidad de km, de días o ambos; vence lo que ocurra primero. Las cifras son «Planes activos», «Por vencer» (dentro del aviso, 500 km o 7 días antes por defecto), «Vencidos» y «Bloquean» (pasados por más de 1000 km: el vehículo no sale ni abre jornada). La tabla trae la tarea, el vehículo, «Cada», «Último» hecho (km y fecha), «Próximo» con lo que falta o lo pasado, «Aviso» y el estado («Al día», «Por vencer», «Vencido», «Vencido · bloquea» o «Inactivo»).",
      acciones: [
        {
          boton: "Plan",
          hace: "Solo el coordinador de delivery. Pide vehículo, tarea y al menos un intervalo (km o días, mayores que cero); opcional, cuándo y a cuántos km se hizo por última vez. El último servicio no puede ser futuro ni tener más km que el odómetro actual. Muestra el próximo vencimiento antes de guardar.",
        },
        { boton: "Clic en una fila", hace: "Para el coordinador, abre el plan para editarlo o dejarlo «Inactivo». El vehículo ya no se cambia." },
        { boton: "Orden", hace: "Abre una orden preventiva de ese plan en Órdenes de mantenimiento. Si ya hay una abierta, ves su número." },
        { boton: "Filtros «Vehículo» y «Estado»", hace: "«Con aviso o vencidos» junta los que necesitan atención." },
      ],
      pasos: [
        "Pulsa «Plan» y elige el vehículo.",
        "Escribe la tarea, por ejemplo cambio de aceite.",
        "Pon cada cuántos km, cada cuántos días o ambos.",
        "Indica cuándo y a cuántos km se hizo por última vez y revisa el próximo vencimiento.",
        "Guarda. Cuando se acerque, pulsa «Orden» para mandarlo al taller.",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo un mantenimiento deja al vehículo sin salir?",
          respuesta: "Cuando se pasa por más km que el tope configurado (1000 km por defecto). Vencer por días avisa, pero no bloquea.",
        },
        {
          pregunta: "¿Cómo se actualiza el próximo vencimiento?",
          respuesta: "Al cerrar la orden preventiva: el próximo km es el km del servicio más el intervalo y la próxima fecha es la del servicio más los días.",
        },
      ],
      claves: ["mantenimiento preventivo", "cambio de aceite", "plan de mantenimiento", "llantas", "frenos", "próximo servicio"],
    },

    "FLO-08": {
      queHaces:
        "Registras las órdenes de mantenimiento, preventivas (de un plan) y correctivas (falla o reparación). Las cifras son «En curso» (con cuántas en el taller), «Hechas» (con cuántas preventivas), «Costo» de las hechas y «Preventivo a tiempo» en porcentaje. La tabla trae número y tipo con la descripción, vehículo, taller, fechas de apertura y cierre con los días fuera de servicio o «en el taller», odómetro, total con repuestos y mano de obra, «A tiempo» («Sí» o «Tarde») y estado («En curso», «Hecha» o «Anulada»). Una orden con el vehículo en el taller lo deja sin salir ni abrir jornada hasta cerrarla.",
      acciones: [
        {
          boton: "Orden",
          hace: "Solo el coordinador. Pide tipo, vehículo, plan (si es preventivo), trabajo o falla, taller y fecha de apertura (no futura). «El vehículo queda en el taller» lo pone en mantenimiento. No se abre si el plan ya tiene una orden abierta, ni con el vehículo en jornada si queda en el taller.",
        },
        {
          boton: "Cerrar",
          hace: "Pide fecha del servicio (entre la apertura y hoy), odómetro (no puede bajar), mano de obra, días fuera de servicio (vacío: se cuentan desde la apertura), repuestos con cantidad y costo, foto del comprobante y, si hay monto, el gasto. Si es preventivo, mueve su plan. Si no queda otra orden en taller, el vehículo vuelve a operar. Se frena si el periodo contable está cerrado.",
        },
        {
          boton: "Anular",
          hace: "Pide un motivo de al menos 10 caracteres. El sistema solo anula órdenes en curso: aunque el botón aparezca en una orden hecha, una hecha no se anula.",
        },
        { boton: "Comprobante", hace: "Abre la foto del comprobante del taller." },
        { boton: "Filtros «Vehículo», «Estado» y «Tipo»", hace: "Cambian las órdenes que ves." },
      ],
      pasos: [
        "Pulsa «Orden» (o «Orden» en el plan) y elige el tipo.",
        "Elige el vehículo y, si es preventivo, el plan.",
        "Describe el trabajo, elige el taller y marca si queda en el taller.",
        "Cuando vuelva, pulsa «Cerrar» y escribe odómetro, repuestos y mano de obra.",
        "Toma la foto del comprobante y enlaza o crea el gasto.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo abrir la orden en taller?",
          respuesta: "El vehículo está en jornada. Ábrela cuando la cierre, o desmarca «El vehículo queda en el taller».",
        },
        {
          pregunta: "¿Cuándo una preventiva sale «Tarde»?",
          respuesta: "Cuando se hizo después de la fecha o con más km de lo que marcaba el plan al abrir la orden.",
        },
      ],
      claves: ["orden de mantenimiento", "taller", "reparación", "correctivo", "repuestos", "mano de obra", "días fuera de servicio"],
    },
    // De Documentos en adelante: contenido/flo-2.ts.
    ...pantallasFlo2,
  },
  preguntas: [
    {
      pregunta: "¿De dónde sale la ubicación de los vehículos?",
      respuesta:
        "Del teléfono del conductor: mientras tiene abierta la pantalla App · Jornada con la ubicación permitida, el navegador envía su posición cada 30 segundos (según la configuración). Si se cae la señal, los puntos se guardan en el teléfono y se envían al volver. No hay equipos GPS ni proveedores de rastreo conectados: si el teléfono no envía, el mapa no muestra la unidad y se abre una alerta de «GPS silencioso».",
    },
    {
      pregunta: "¿Por qué un vehículo no puede salir ni abrir jornada?",
      respuesta:
        "Porque está inactivo o en el taller, tiene el SOAT vencido o sin registrar, la revisión técnica vencida, o un mantenimiento pasado por más km que el tope. El motivo exacto aparece en rojo en su ficha y en la app. Además, el conductor necesita su licencia de conducir vigente registrada en Documentos.",
    },
    {
      pregunta: "¿Cómo es una jornada normal del conductor?",
      respuesta:
        "En App · Jornada elige el vehículo, escribe el odómetro, toma la foto del tablero y revisa el checklist. Durante la ruta deja la pantalla abierta para enviar su ubicación y registra las cargas de combustible. Al volver la cierra con el odómetro final y otra foto del tablero; ahí se calculan los km reales, los km por GPS y las entregas.",
    },
    {
      pregunta: "¿Las alertas se revisan solas?",
      respuesta:
        "En parte. Rendimiento bajo, velocidad, odómetro frente a GPS y temperatura se abren al registrar el dato. Documentos por vencer, mantenimientos y GPS silencioso se revisan cuando alguien tiene abierto el Mapa en vivo o pulsa «Revisar ahora» en Alertas de flota; no hay una revisión programada aparte.",
    },
    {
      pregunta: "¿Cómo se conecta con Gastos?",
      respuesta:
        "Cargas, órdenes cerradas, multas pagadas y otros costos pueden enlazarse a un gasto ya registrado del mismo vehículo o crear su borrador en Gastos con el comprobante. Cada comprobante se enlaza una sola vez. Crear el borrador pide que Gastos esté encendido y que tu rol registre gastos.",
    },
  ],
};
