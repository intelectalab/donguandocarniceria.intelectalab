// Ayuda del módulo Publicidad y atribución. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

/** Barra de período que comparten Resultados, Embudo, Creadores y Comparativo. */
const accionPeriodo = {
  boton: "Barra de período («Setiembre 2026», «Octubre 2026», «Desde» y «Hasta»)",
  hace: "Elige las fechas que se miran. Los dos botones son atajos fijos a setiembre y a los primeros días de octubre de 2026 (los meses de los datos de demostración); para cualquier otro período usa «Desde» y «Hasta». Si no eliges nada, se abre en setiembre de 2026 mientras el gasto cargado sea de esos meses y, si no, en el mes actual.",
};

export const ayudaAds: AyudaModulo = {
  modulo: "ADS",
  resumen:
    "Aquí se mide cuánto deja cada sol invertido en Google Ads, Meta Ads y TikTok Ads: se importa el gasto diario por anuncio, cada pedido se une al anuncio que lo trajo y el retorno se calcula solo con lo realmente cobrado. También se concilian las facturas de las plataformas y se registra lo que se paga a creadores de contenido.",
  pantallas: {
    "ADS-01": {
      queHaces:
        "Ves las cuentas publicitarias de cada marca en Google Ads, Meta Ads y TikTok Ads. Arriba tienes cuatro cifras: «Cuentas conectadas» (con el total), «Inversión» del mes en soles, «Cuentas en dólares» (con el tipo de cambio de venta de hoy) y «Última importación fallida», que lleva a Importaciones. Si la corrida diaria falló para alguna cuenta, sale un aviso rojo con sus nombres. La tabla muestra plataforma, cuenta, marca, ID externo, moneda, zona horaria, proveedor para la factura, inversión del mes, última importación con su resultado y estado (Activa, Pausada o Desconectada), con buscador por cuenta, ID externo o marca y filtros de plataforma, marca y estado. Importante: registrar una cuenta aquí no la enlaza con la plataforma. El gasto real solo llega si en Integraciones hay un conector de esa plataforma en producción con sus credenciales cargadas (Meta y TikTok piden un token de acceso; Google pide el token de desarrollador, el cliente de Google Cloud y un token de actualización). Sin ese conector, la importación llena el gasto con cifras simuladas de demostración, no con el gasto real.",
      acciones: [
        {
          boton: "Conectar cuenta",
          hace: "Registra una cuenta nueva: plataforma, marca, ID de la cuenta en la plataforma, nombre, moneda (soles o dólares), zona horaria y proveedor para la factura. No se puede repetir el mismo ID en la misma plataforma. Solo aparece para Marketing y el administrador del sistema. Pese a lo que dice la ventana, no pide autorizar nada en la plataforma: la conexión real se hace con el conector de Integraciones.",
        },
        {
          boton: "Clic en una cuenta",
          hace: "Abre su ficha: plataforma, marca, ID externo, moneda con el tipo de cambio de hoy, zona horaria (el gasto se asigna al día de esa zona), proveedor, desde cuándo está conectada, última importación, estado y la lista de campañas de la cuenta con sus anuncios.",
        },
        {
          boton: "Importar ayer",
          hace: "Importa el gasto del día de ayer para esa cuenta y te dice cuántas filas leyó y actualizó. Si la cuenta estaba pausada, al importar vuelve a quedar activa. Una cuenta desconectada no se importa. Solo Marketing y el administrador del sistema.",
        },
        {
          boton: "Pausar / Reconectar",
          hace: "Pausar saca la cuenta de la corrida diaria sin borrar nada; Reconectar la vuelve a activar. Solo Marketing y el administrador del sistema.",
        },
        {
          boton: "Desconectar",
          hace: "Deja la cuenta desconectada: no entra en la corrida diaria ni se puede reimportar hasta reconectarla. Lo ya importado se conserva.",
        },
      ],
      pasos: [
        "Antes de registrar la cuenta, pide al administrador que cargue en Integraciones el conector de la plataforma con sus credenciales; sin eso el gasto será simulado.",
        "Pulsa «Conectar cuenta» y elige plataforma y marca.",
        "Escribe el ID de la cuenta tal como lo da la plataforma: en Meta el número de la cuenta publicitaria (act_…), en Google el ID de cliente de 10 dígitos y en TikTok el ID de anunciante.",
        "Elige la moneda en que factura la plataforma, la zona horaria de la cuenta y el proveedor que emite la factura.",
        "Guarda y, al día siguiente, revisa la columna «Última importación» o la pantalla Importaciones.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué la inversión no coincide con lo que veo en la plataforma?",
          respuesta:
            "Si no hay conector de esa plataforma en Integraciones, el sistema usa gasto simulado de demostración. Con conector, el gasto en dólares se pasa a soles con el tipo de cambio de venta del día y se asigna al día según la zona horaria de la cuenta; revisa ambos datos.",
        },
        {
          pregunta: "«Importar ayer» me dice que solo se importan días cerrados. ¿Por qué?",
          respuesta:
            "El botón calcula «ayer» con la hora universal, así que entre las 7 de la noche y la medianoche de Lima pide el día de hoy, que todavía no ha cerrado. Espera a pasada la medianoche o usa «Reimportar un rango» en Importaciones con la fecha de ayer.",
        },
      ],
      claves: ["cuentas publicitarias", "conectar Meta", "conectar Google Ads", "TikTok Ads", "cuenta de anuncios", "Facebook Ads", "act_"],
    },

    "ADS-02": {
      queHaces:
        "Ves las campañas y los anuncios de todas las cuentas con lo necesario para saber de qué anuncio viene cada pedido. Arriba tienes «Campañas activas», «Anuncios activos», «Clic a WhatsApp (Meta)» y «Activos sin rastreo» (al pulsarla te lleva a esa pestaña). Hay tres pestañas: «Anuncios», «Sin rastreo» y «Campañas». La de anuncios muestra rastreo, anuncio, campaña, plataforma, marca, destino, número de WhatsApp, UTM, estado de rastreo y estado, con buscador por anuncio, código o campaña y filtros de plataforma, marca, destino y estado. La de campañas muestra código, nombre, plataforma, marca, objetivo, presupuesto diario, cantidad de anuncios y estado. Un anuncio activo queda «sin rastreo» si va a WhatsApp sin número de la marca, con un número de otra marca o sin código (salvo que sea de clic a WhatsApp), si su código tiene mal formato o está repetido, o si va a la web sin UTM. Esos anuncios no muestran retorno. En esta pantalla no se crean campañas ni anuncios: solo se edita su rastreo.",
      acciones: [
        {
          boton: "Corregir / Rastreo",
          hace: "Abre la edición del rastreo del anuncio («Corregir» si tiene observaciones). Solo para Marketing y el administrador del sistema.",
        },
        {
          boton: "Guardar rastreo",
          hace: "Guarda destino, estado, si es anuncio de clic a WhatsApp, número de WhatsApp de la marca, código de rastreo (letras y números con un guion, por ejemplo DG-A12, único en la empresa), utm_source, utm_medium, utm_campaign, utm_content y página de destino. Un anuncio activo hacia WhatsApp exige el número de su propia marca y un código (o ser de clic a WhatsApp); uno activo hacia la web exige al menos utm_source y utm_campaign.",
        },
        {
          boton: "Clic en un anuncio",
          hace: "Abre su ficha con todos sus datos y un aviso si está sin rastreo. Desde ahí tienes «Editar rastreo», «Enlace y QR» (abre Enlaces de rastreo con ese anuncio) y «Ver resultados» (abre Resultados por anuncio filtrado).",
        },
        { boton: "Pestañas «Anuncios», «Sin rastreo» y «Campañas»", hace: "Cambian la lista. «Sin rastreo» explica qué le falta a cada anuncio para que sus pedidos se atribuyan." },
      ],
      pasos: [
        "Pulsa la cifra «Activos sin rastreo» o la pestaña del mismo nombre.",
        "Lee en la columna «Estado de rastreo» qué le falta a cada anuncio.",
        "Pulsa «Corregir» y completa el número de WhatsApp de la marca y el código, o los parámetros UTM si va a la web.",
        "Pulsa «Guardar rastreo». Si algo no cumple, el sistema te dice qué falta.",
        "Copia el enlace generado desde «Enlace y QR» y úsalo en el anuncio de la plataforma.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo agrego una campaña o un anuncio nuevo?",
          respuesta:
            "Hoy el sistema no tiene pantalla para crearlos: las campañas y anuncios que ves vienen cargados de antemano. La importación desde la plataforma tampoco los crea; si la plataforma informa gasto de un anuncio que no está aquí, la corrida queda parcial y avisa qué anuncios faltan. Pide al equipo de sistemas que los cargue.",
        },
        {
          pregunta: "¿Qué es un anuncio de clic a WhatsApp?",
          respuesta:
            "Es un anuncio de Meta que abre WhatsApp directamente. La plataforma manda con el primer mensaje el dato del anuncio de origen, así que no necesita código; aun así conviene ponerle uno de respaldo por si el cliente reenvía el enlace.",
        },
      ],
      claves: ["campañas", "anuncios", "código de rastreo", "UTM", "sin rastreo", "clic a WhatsApp", "destino del anuncio"],
    },

    "ADS-03": {
      queHaces:
        "Generas el enlace que se pone en cada anuncio para que el pedido llegue rastreado. Eliges un anuncio activo en «Anuncio» y ves dos recuadros: el enlace (el enlace directo a WhatsApp con el mensaje «Hola, vi el anuncio» y su código, o la URL con parámetros UTM si el anuncio va a la web) y su código QR para afiches, empaques y la vitrina del mostrador. Si el anuncio tiene observaciones de rastreo, sale un aviso; si es de clic a WhatsApp, una nota de que el código sirve de respaldo. Debajo está la tabla de todos los anuncios con rastreo, anuncio, marca, plataforma y enlace generado (o «Sin rastreo»), con buscador por anuncio, código o marca. El enlace solo existe si el anuncio tiene código y número de WhatsApp, o parámetros UTM.",
      acciones: [
        { boton: "Copiar enlace / Copiar", hace: "Copia el enlace al portapapeles para pegarlo en la plataforma de anuncios o en un mensaje." },
        { boton: "Editar rastreo", hace: "Te lleva a Campañas y anuncios para completar el código, el número o los UTM del anuncio." },
        { boton: "Clic en una fila de la tabla", hace: "Muestra arriba el enlace y el QR de ese anuncio." },
      ],
      pasos: [
        "Elige el anuncio en «Anuncio» o haz clic en su fila.",
        "Revisa que no tenga aviso de observaciones; si lo tiene, corrígelo con «Editar rastreo».",
        "Pulsa «Copiar enlace» y pégalo como destino del anuncio en la plataforma.",
        "Si es para material impreso, usa el código QR del recuadro de la derecha.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un anuncio dice «Sin enlace para generar código QR»?",
          respuesta:
            "Le falta el código de rastreo o el número de WhatsApp (o los UTM si va a la web). Complétalo en Campañas y anuncios y el enlace aparece solo.",
        },
      ],
      claves: ["enlace de WhatsApp", "wa.me", "código QR", "link del anuncio", "URL con UTM", "Hola, vi el anuncio"],
    },

    "ADS-04": {
      queHaces:
        "Ves cada corrida de importación del gasto de anuncios. La importación corre sola cada día a las 06:00 de Lima y trae los últimos 3 días de cada cuenta activa, para recoger los ajustes que hacen las plataformas. Arriba tienes «Corridas exitosas» (de cuántas en total), «Con error», «Filas de gasto» (una por campaña, anuncio y día) y «Último día importado». La tabla muestra inicio, cuenta, plataforma, rango importado, filas leídas, filas actualizadas, estado (OK, Fallida o Parcial) y el detalle del error o quién la ejecutó, con buscador por cuenta, usuario o error y filtros de estado y cuenta. Una corrida queda «Parcial» si trajo algunos días y falló en otros, o si la plataforma informó gasto de anuncios que no están cargados en Campañas y anuncios. El gasto es real solo si la cuenta tiene un conector de su plataforma en Integraciones; si no, se llena con cifras simuladas.",
      acciones: [
        {
          boton: "Correr importación diaria",
          hace: "Corre en el momento la misma importación de las 06:00: los últimos 3 días de todas las cuentas activas. Solo Marketing y el administrador del sistema.",
        },
        {
          boton: "Reimportar un rango",
          hace: "Vuelve a traer el gasto de una cuenta entre dos fechas. Reemplaza el valor de cada día por campaña y anuncio sin duplicar filas. Solo días cerrados (hasta ayer); una cuenta desconectada no se reimporta y una pausada vuelve a quedar activa. Solo Marketing y el administrador del sistema.",
        },
        {
          boton: "Clic en una corrida / Reimportar este rango",
          hace: "Abre el detalle (cuenta, rango, filas leídas y actualizadas, inicio, fin, quién la ejecutó, estado y error) y permite repetir exactamente ese rango.",
        },
      ],
      pasos: [
        "Filtra por estado «Fallida» o «Parcial» para ver lo que salió mal.",
        "Abre la corrida y lee el error: suele ser una credencial vencida en Integraciones o anuncios que faltan cargar.",
        "Corrige la causa (credenciales del conector, cuenta reconectada en Cuentas publicitarias o anuncios cargados).",
        "Pulsa «Reimportar este rango» o «Reimportar un rango» con las fechas afectadas.",
        "Comprueba que la nueva corrida quede en «OK».",
      ],
      dudas: [
        {
          pregunta: "¿Reimportar duplica el gasto?",
          respuesta: "No. Cada campaña, anuncio y día tiene una sola fila: reimportar la reemplaza si el monto o el tipo de cambio cambiaron.",
        },
        {
          pregunta: "¿Qué tipo de cambio se usa?",
          respuesta:
            "El de venta del día del gasto. Si ese día no tiene, el último anterior; si no hay ninguno, el primero posterior; y si no hay ningún tipo de cambio cargado, 3,75.",
        },
      ],
      claves: ["importación de gasto", "reimportar", "corrida diaria", "error de importación", "sincronizar anuncios", "gasto diario"],
    },

    "ADS-05": {
      queHaces:
        "Ves cuánto rinde cada anuncio o campaña en el período elegido. Arriba hay seis cifras: «Inversión», «Leads» (con su costo), «Pedidos» (con su costo), «Clientes nuevos» (con su costo), «Cobrado» (pagos confirmados) y «Retorno (ROAS)», que son los soles cobrados por cada sol invertido. Puedes ver la tabla «Por anuncio» o «Por campaña». Muestra anuncio o campaña, plataforma, marca, (por campaña) lo pagado a creadores, inversión, leads, pedidos, clientes nuevos, cobrado, costo por lead, por pedido, por cliente nuevo y retorno, con buscador y filtros de plataforma, marca y campaña. Lo cobrado suma solo pagos confirmados de pedidos atribuidos que no están anulados: un pedido solo confirmado o un cobro revertido no suma. Los anuncios marcados «sin rastreo» no muestran retorno. Los pedidos se atribuyen cuando nacen desde una conversación del chat que vino por un anuncio, o con la corrección manual del Embudo de atribución.",
      acciones: [
        accionPeriodo,
        { boton: "Por anuncio / Por campaña", hace: "Cambia el nivel de la tabla. Por campaña aparece además la columna «Creadores» con lo aprobado o pagado a creadores en esa campaña." },
        { boton: "Filtros de la tabla", hace: "Plataforma, marca y campaña. El buscador encuentra por anuncio, código o campaña." },
        {
          boton: "Clic en una fila",
          hace: "Abre los pedidos atribuidos a ese anuncio o campaña en el período, con número, fecha, cliente, método de atribución, si es cliente nuevo, estado y lo cobrado, y sus totales arriba.",
        },
      ],
      pasos: [
        "Elige el período con la barra de fechas.",
        "Elige «Por anuncio» o «Por campaña» y filtra por plataforma o marca si lo necesitas.",
        "Compara el retorno y el costo por cliente nuevo de cada fila.",
        "Haz clic en una fila para ver qué pedidos forman su cobrado.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un anuncio tiene pedidos pero retorno «—»?",
          respuesta:
            "Está marcado «sin rastreo» (le falta número, código o UTM) o no tiene inversión en el período. Corrige su rastreo en Campañas y anuncios.",
        },
        {
          pregunta: "¿Quién ve esta pantalla?",
          respuesta: "Marketing, Gerencia, Auditoría y el administrador del sistema. Otros roles reciben un aviso de que no tienen permiso.",
        },
      ],
      claves: ["resultados por anuncio", "ROAS", "retorno de la inversión", "costo por lead", "costo por pedido", "costo por cliente nuevo", "rendimiento de anuncios"],
    },

    "ADS-06": {
      queHaces:
        "Ves el embudo completo del período en cinco cifras: «1. Inversión», «2. Leads atribuidos», «3. Pedidos atribuidos» (con su porcentaje sobre los leads), «4. Pedidos con cobro» y «5. Cobrado» con el retorno. Debajo tienes «Pedidos digitales por método de atribución» (referral de clic a WhatsApp, código en el mensaje, UTM de la web, mensaje de TikTok, heredado del lead, corrección manual o sin atribución) y «Cobertura de atribución digital»: pedidos digitales, porcentaje con atribución, cuántos sin atribución y la ventana de herencia (30 días: un pedido hereda el anuncio del lead del mismo cliente si nace dentro de ese plazo). Se cuentan como digitales los pedidos de web, WhatsApp, TikTok, Facebook e Instagram que no son borradores ni están cancelados. Hay dos pestañas, «Pedidos digitales sin atribución» y «Pedidos atribuidos», con buscador por pedido, cliente o anuncio y filtro de marca.",
      acciones: [
        accionPeriodo,
        {
          boton: "Atribuir / Corregir",
          hace: "Abre la corrección de la atribución del pedido: eliges el anuncio (o «Sin atribución») y escribes un motivo de al menos 5 caracteres. El anuncio tiene que ser de la misma marca del pedido. Queda en la auditoría con quién lo hizo y el valor anterior. Solo Marketing y Gerencia.",
        },
        { boton: "Pestañas", hace: "«Pedidos digitales sin atribución» muestra pedido, fecha, canal, marca, cliente y estado; «Pedidos atribuidos» añade anuncio, método, cliente nuevo, cobrado y motivo manual." },
      ],
      pasos: [
        "Elige el período y, si quieres, la marca.",
        "Mira la cobertura: si el porcentaje con atribución es bajo, revisa los anuncios sin rastreo.",
        "Abre la pestaña «Pedidos digitales sin atribución».",
        "En un pedido que sabes de qué anuncio vino, pulsa «Atribuir», elige el anuncio y escribe el motivo.",
        "Pulsa «Guardar corrección»; el pedido pasa a la pestaña de atribuidos con método «Corrección manual».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué hay tantos pedidos sin atribución?",
          respuesta:
            "Hoy el sistema atribuye solo los pedidos que nacen desde una conversación del chat que llegó por un anuncio (con su código o el dato de clic a WhatsApp). Los pedidos web y los creados directamente en Pedidos quedan sin atribución aunque traigan UTM o código, salvo que los corrijas a mano aquí.",
        },
        {
          pregunta: "¿Quién ve esta pantalla?",
          respuesta: "Quien puede ver los resultados publicitarios (Marketing, Gerencia, Auditoría y el administrador del sistema); los demás reciben un aviso de permiso.",
        },
      ],
      claves: ["embudo", "atribución", "pedidos sin atribución", "corregir atribución", "cobertura", "de qué anuncio vino", "atribuir pedido"],
    },

    "ADS-07": {
      queHaces:
        "Concilias la factura o recibo de Google, Meta o TikTok contra el gasto importado de esa cuenta en el mismo período. Arriba tienes «Facturas», «Conciliadas», «Observadas», «Pendientes» y cuántas están conciliadas y todavía sin pasar a Gastos. Un aviso explica la tolerancia: la factura queda conciliada si la diferencia es menor o igual al mayor entre S/ 5 y el 2 % del gasto importado. La tabla muestra factura, cuenta, plataforma, emisión, período, monto en su moneda, en soles, gasto importado, diferencia, estado (Pendiente, Conciliada u Observada) y si ya está en Gastos, con buscador por número de factura o cuenta y filtros de estado y cuenta. La trabajan Administración y la Contadora, aunque no tengan acceso al resto de Publicidad.",
      acciones: [
        {
          boton: "Registrar factura",
          hace: "Pide cuenta publicitaria, número de factura o recibo (no se repite en la misma cuenta), fecha de emisión, período desde y hasta, moneda, monto y una nota opcional. Al guardar se concilia sola. En dólares se pasa a soles con el tipo de cambio de venta de la fecha de emisión. Solo Administración y la Contadora.",
        },
        {
          boton: "Clic en una factura",
          hace: "Abre su detalle: cuenta, proveedor, tipo de documento, fechas, monto original, tipo de cambio, monto en soles, gasto importado, tolerancia, diferencia, estado, quién la concilió y el gasto creado en Gastos.",
        },
        { boton: "Conciliar", hace: "Vuelve a comparar la factura con el gasto importado (útil después de reimportar el período). Queda Conciliada u Observada." },
        {
          boton: "Enviar a Gastos",
          hace: "Solo con la factura conciliada y sin gasto previo: crea en Gastos un gasto de publicidad ya aprobado, como factura del exterior, en el centro de costo de la marca. El mes de la fecha de emisión debe estar abierto. Se hace una sola vez.",
        },
      ],
      pasos: [
        "Pulsa «Registrar factura» y elige la cuenta publicitaria.",
        "Copia número, fecha de emisión, período facturado, moneda y monto tal como figuran en la factura.",
        "Guarda: verás si quedó conciliada o la diferencia si quedó observada.",
        "Si quedó observada, revisa en Importaciones que el período esté completo, reimporta si hace falta y pulsa «Conciliar» otra vez.",
        "Con la factura conciliada, pulsa «Enviar a Gastos».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué mi factura queda observada?",
          respuesta:
            "La diferencia con el gasto importado supera la tolerancia. Suele pasar por créditos o ajustes de la plataforma, días sin importar o porque el gasto importado es simulado (cuenta sin conector en Integraciones).",
        },
      ],
      claves: ["facturas de plataformas", "conciliar factura", "factura de Meta", "factura de Google", "recibo de TikTok", "enviar a gastos", "conciliación"],
    },

    "ADS-08": {
      queHaces:
        "Registras lo que se paga a creadores de contenido (con recibo por honorarios) y ves cuánto pesa en el costo de cada campaña. Arriba tienes «Costo de creadores» (solo aprobados o pagados), «Campañas con creadores» y «Pendientes de aprobar» en Gastos, con filtro de marca y la barra de período. La tabla «Peso en el costo de cada campaña» muestra campaña, plataforma, marca, lo de creadores, inversión en anuncios, costo total y el porcentaje que representan los creadores. La tabla «Recibos por honorarios de creadores» muestra gasto, fecha, creador, recibo, campaña, detalle, monto, retención de cuarta categoría y estado (Enviado, Aprobado o Pagado), con buscador por creador, recibo o campaña y filtro de estado.",
      acciones: [
        accionPeriodo,
        {
          boton: "Registrar gasto de creador",
          hace: "Pide creador de contenido (un proveedor activo de ese tipo), campaña publicitaria (obligatoria), número del recibo, fecha de emisión, monto en soles y el contenido entregado. Sobre S/ 1 500 calcula 8 % de retención de cuarta categoría. Crea el gasto en Gastos como enviado a aprobación; suma al costo de la campaña recién cuando lo aprueban. El mes de la fecha debe estar abierto. El botón aparece para Marketing, el administrador del sistema y quien puede crear gastos.",
        },
      ],
      pasos: [
        "Pulsa «Registrar gasto de creador».",
        "Elige el creador y la campaña a la que corresponde el contenido.",
        "Escribe el número del recibo, la fecha, el monto y qué contenido entregó.",
        "Guarda: el gasto queda enviado a aprobación en Gastos.",
        "Cuando lo aprueben en Gastos, aparece en «Costo de creadores» y en el peso de la campaña.",
      ],
      dudas: [
        {
          pregunta: "No encuentro al creador en la lista. ¿Qué hago?",
          respuesta: "Tiene que estar registrado como proveedor activo de tipo creador de contenido. Pide que lo den de alta en Proveedores.",
        },
      ],
      claves: ["creadores de contenido", "influencers", "recibo por honorarios", "retención de cuarta", "costo de campaña", "UGC"],
    },

    "ADS-09": {
      queHaces:
        "Comparas Google Ads, Meta Ads y TikTok Ads lado a lado en el período. Arriba tienes «Inversión total», «Ventas cobradas del período» (todas las ventas, no solo las atribuidas), «Inversión sobre ventas» y «Leads por clic a WhatsApp». Hay una tarjeta por plataforma con inversión, leads atribuidos, pedidos atribuidos, clientes nuevos, ventas cobradas atribuidas, retorno, costo por pedido, costo por cliente nuevo, inversión sobre ventas y porcentaje de leads de clic a WhatsApp. Debajo están el gráfico «Inversión y cobrado por plataforma» y la tabla «Retorno (ROAS) por marca y plataforma», con el retorno de cada marca en cada plataforma pintado en verde (4 o más), amarillo (de 2 a 4) o rojo (menos de 2). Se filtra por marca.",
      acciones: [
        accionPeriodo,
        { boton: "Marca", hace: "Limita todas las cifras a una marca." },
      ],
      pasos: [
        "Elige el período y, si quieres, una marca.",
        "Compara el retorno y el costo por cliente nuevo de cada plataforma.",
        "Revisa en la tabla por marca dónde rinde mejor cada plataforma.",
        "Para bajar al detalle, ve a Resultados por anuncio con la misma plataforma.",
      ],
      dudas: [
        {
          pregunta: "¿Quién ve el comparativo?",
          respuesta: "Marketing, Gerencia, Auditoría y el administrador del sistema.",
        },
      ],
      claves: ["comparativo de plataformas", "Google vs Meta", "TikTok", "inversión sobre ventas", "retorno por plataforma", "mejor plataforma"],
    },
  },
  preguntas: [
    {
      pregunta: "¿El gasto de anuncios que veo es real?",
      respuesta:
        "Solo si la plataforma está conectada en Integraciones: un conector de Meta, Google o TikTok en producción con sus credenciales cargadas. Si no lo hay, cada importación llena el gasto con cifras simuladas de demostración, y con ellas también salen simulados el retorno, los costos y la conciliación de facturas. Registrar la cuenta en Cuentas publicitarias no basta.",
    },
    {
      pregunta: "¿Qué cuenta como «cobrado» para el retorno?",
      respuesta:
        "Solo los pagos confirmados aplicados a pedidos atribuidos a un anuncio que no están anulados. Un pedido confirmado sin cobrar, un cobro revertido o una venta no atribuida no suman.",
    },
    {
      pregunta: "¿Cómo sabe el sistema de qué anuncio viene un pedido?",
      respuesta:
        "Por el dato que manda Meta en los anuncios de clic a WhatsApp, por el código del anuncio en el primer mensaje del cliente («Hola, vi el anuncio DG-A12»), por los UTM o por un mensaje de TikTok. Hoy esa unión se hace al crear el pedido desde la conversación del chat; los demás pedidos digitales quedan sin atribución hasta que alguien los corrige en el Embudo de atribución.",
    },
    {
      pregunta: "¿Cada cuánto se importa el gasto?",
      respuesta:
        "Cada día a las 06:00 de Lima, con los últimos 3 días de cada cuenta activa. Las cuentas pausadas o desconectadas no entran. También se puede correr a mano en Importaciones.",
    },
    {
      pregunta: "¿Quién puede hacer qué en Publicidad?",
      respuesta:
        "Marketing y el administrador del sistema conectan cuentas, editan el rastreo e importan. Marketing, Gerencia y Auditoría ven resultados, embudo y comparativo. Marketing y Gerencia corrigen la atribución. Administración y la Contadora concilian facturas y las envían a Gastos.",
    },
  ],
};
