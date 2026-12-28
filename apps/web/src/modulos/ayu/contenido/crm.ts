// Ayuda del módulo Bandeja omnicanal (pantallas de la Bandeja a Respuestas rápidas y catálogo). Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasCrm2 } from "./crm-2";

export const ayudaCrm: AyudaModulo = {
  modulo: "CRM",
  resumen:
    "Aquí se atienden todos los chats de WhatsApp, Messenger, Instagram y TikTok en un solo lugar: cada chat se reparte a una vendedora en turno, se mide cuánto espera el cliente, se crea el pedido desde la conversación y se siguen los leads. La supervisión controla en vivo, revisa alertas y muestras, y se cuidan el costo de WhatsApp, los consentimientos, la recompra y la encuesta posentrega.",
  pantallas: {
    "CRM-01": {
      queHaces:
        "Ves los chats de los números y cuentas donde atiendes. Arriba tienes cinco cifras que filtran la lista al tocarlas: «Abiertas» (con cuántas están asignadas a ti), «En cola» (sin vendedora asignada), «Sin responder» más del límite de minutos (el cliente espera), «Ventana por vencer» (menos de 2 h para responder gratis) y «Llegaron por anuncio». La lista se divide en Abiertas, Cerradas o Todas, con buscador por contacto, número o anuncio y filtros por Número, Red y Asignada, más las casillas «Sin responder», «Ventana por vencer» y «Por anuncio». Cada chat muestra la red, el número, el último mensaje, si llegó por anuncio, si es lead, cuánto lleva sin respuesta (contado solo en el horario de atención), cuánto le queda a la ventana o si ya solo admite plantilla, y quién lo atiende. A la derecha se abre la conversación elegida; en el celular se abre en su propia pantalla. La bandeja se actualiza sola cada 20 segundos.",
      acciones: [
        {
          boton: "Mi estado (En línea, Ausente, Desconectada)",
          hace: "Solo aparece si eres miembro de algún número. En línea recibes chats nuevos; ausente o desconectada no. El cambio queda en el historial y no se borra.",
        },
        {
          boton: "Cifras de arriba",
          hace: "Cada cifra filtra la lista: «En cola» muestra los chats sin vendedora, «Sin responder» los que esperan más del límite, y así.",
        },
        {
          boton: "Filtros Número, Red y Asignada, y casillas",
          hace: "Acotan la lista. «Asignada» ofrece «A mí», «En cola» o una persona. Si atiendes chats sin ver todo el equipo, la lista empieza en «A mí».",
        },
        {
          boton: "Abrir",
          hace: "En la conversación de la derecha, abre el chat en su pantalla completa, con el panel del cliente o lead al costado.",
        },
        {
          boton: "Simular chat nuevo",
          hace: "Solo en el entorno de prueba. Hace entrar un chat como si llegara del proveedor, con número, nombre, mensaje y un código de anuncio opcional (abre la ventana gratis de 72 h). Pasa por el aviso de registro, el reparto y el lead.",
        },
      ],
      pasos: [
        "Marca tu estado «En línea» para empezar a recibir chats.",
        "Toca «Sin responder» o «Ventana por vencer» para ver primero lo urgente.",
        "Elige un chat de la lista; se abre a la derecha.",
        "Responde dentro de la ventana, o usa una plantilla si ya venció.",
        "Al terminar el día, márcate «Desconectada» para no recibir chats nuevos.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un chat dice «Solo plantilla»?",
          respuesta: "Pasaron más de 24 horas desde el último mensaje del cliente en WhatsApp. Ya no se puede escribir libre: solo una plantilla aprobada. En Messenger e Instagram, vencida la ventana hay que esperar a que el cliente escriba.",
        },
        {
          pregunta: "¿Por qué veo chats en cola y no los puedo responder?",
          respuesta: "Un chat en cola no tiene vendedora. Solo la supervisión lo asigna o lo toma; también entra al reparto cuando alguien del número queda en turno, en línea y bajo su tope.",
        },
        {
          pregunta: "¿Cuenta el tiempo de noche o el domingo?",
          respuesta: "No. El tiempo sin respuesta cuenta solo dentro del horario de atención; fuera de él el reloj se detiene.",
        },
      ],
      claves: ["bandeja de entrada", "chats", "whatsapp", "mensajes de clientes", "conversaciones", "cola de chats", "sin responder", "omnicanal"],
    },

    "CRM-02": {
      queHaces:
        "Atiendes un chat completo. El encabezado muestra el contacto, si la conversación está abierta o cerrada, si es cliente o lead, la red, el número, cómo entró (orgánico, anuncio de clic a WhatsApp, código de anuncio, TikTok…), quién lo atiende, la ventana con su cuenta regresiva (24 h; 48 h y máximo 10 mensajes seguidos en TikTok), la ventana gratis de 72 h si llegó por anuncio y las etiquetas. El hilo va por día, con texto, fotos, notas de voz con su transcripción, documentos, ubicación, productos del catálogo, notas internas (solo las ve el equipo) y mensajes automáticos; cada mensaje enviado muestra su hora, quién lo envió, su costo y su estado (en cola de envío, no enviado, enviado, entregado, leído o falló). Debajo está la caja de respuesta, que dice cuánto costará el próximo mensaje o por qué no se puede escribir. Al costado ves el cliente (pedidos recientes, documento y si acepta promociones) o el lead, el pedido de este chat y las tareas abiertas. Si el número no tiene el proveedor oficial conectado, un aviso lo dice: lo que escribas queda guardado como «No enviado» y no le llega al cliente. La pantalla se actualiza sola cada 15 segundos.",
      acciones: [
        {
          boton: "Enviar",
          hace: "Envía tu mensaje. Solo la vendedora asignada (miembro del número), la supervisión o la gerencia; solo dentro de la ventana. Enter también envía. Con el proveedor conectado el mensaje sale y se cobra según la regla del mes; sin proveedor queda «No enviado» y no se cobra. Lo que escribes se revisa con las reglas de control.",
        },
        {
          boton: "Atajos y «Respuestas rápidas»",
          hace: "Escribe un atajo (por ejemplo /delivery) y un espacio, o elígelo de la lista, y se reemplaza por su texto. Ves tus respuestas personales y las de la marca del número.",
        },
        {
          boton: "Plantilla",
          hace: "Solo en WhatsApp. Eliges una plantilla aprobada de la marca y, si aplica, el pedido. Se puede enviar fuera de la ventana y con el chat cerrado. Máximo 2 de utilidad por pedido (una más, como adicional, solo la supervisora). Las de marketing exigen el consentimiento vigente, un rol que las envíe, y llevan la opción de baja. Muestra la vista previa y el costo. Si falta un dato del pedido, no sale.",
        },
        {
          boton: "Catálogo",
          hace: "Dentro de la ventana, envía un producto activo con su precio de WhatsApp vigente. Tiene buscador.",
        },
        {
          boton: "Nota interna",
          hace: "Agrega una nota que el cliente nunca ve. Las notas solo se agregan, no se editan.",
        },
        {
          boton: "Reasignar",
          hace: "Para la supervisión: pasa el chat a otro miembro del número, lo toma para sí o lo devuelve a la cola, con una nota opcional. Queda el historial de asignaciones.",
        },
        {
          boton: "Etiquetas",
          hace: "Marca el chat con etiquetas de la lista (Cliente frecuente, Anuncio, Recompra, Reclamo, Mayorista, Evento, Provincia, Pregunta de precio).",
        },
        {
          boton: "Cerrar y Reabrir",
          hace: "Cerrar pide el motivo: Pedido creado (solo si hay pedido vinculado), Sin compra, Solo información, Spam, Derivado o Sin actividad. Lo cierra quien atiende o la supervisión. Reabrir lo hace quien lo atendió o la supervisión.",
        },
        {
          boton: "Clic en un mensaje",
          hace: "Abre su detalle: fecha, origen, quién lo envió, tipo, costo, transcripción, referencia del proveedor y la historia de estados. Los mensajes no se editan ni se borran; si el cliente borra uno, se conserva el original.",
        },
        {
          boton: "Promociones › Registrar",
          hace: "En el panel del cliente, registra si acepta recibir promociones o pide la baja, con la evidencia (al menos 5 caracteres o su último mensaje). Vale el último registro.",
        },
        {
          boton: "Crear pedido, Completar en Pedidos y Enviar resumen",
          hace: "En «Pedido de este chat»: «Crear pedido» abre Crear pedido desde el chat; «Completar en Pedidos» abre el pedido; «Enviar resumen» manda el pedido con el cobro en un solo mensaje (en WhatsApp con la plantilla de confirmación aprobada). Se apaga si el pedido aún no tiene productos.",
        },
        {
          boton: "Simular cliente",
          hace: "Solo en el entorno de prueba: hace llegar un texto del cliente, una foto «ver una vez» o una ubicación en vivo (llegan como no disponibles), un mensaje de grupo (se descarta) o el borrado de su último mensaje.",
        },
      ],
      pasos: [
        "Lee el encabezado: mira si la ventana sigue abierta y cuánto le queda.",
        "Escribe tu respuesta o un atajo y pulsa «Enviar».",
        "Si la ventana venció, pulsa «Plantilla», elige la plantilla y el pedido, y envíala.",
        "Cuando el cliente confirme, pulsa «Crear pedido» en el panel y complétalo en Pedidos.",
        "De vuelta en el chat, pulsa «Enviar resumen» para mandarle el pedido y el cobro.",
        "Cierra la conversación con su motivo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué mi mensaje tiene una X roja y dice «No enviado»?",
          respuesta: "El número no tiene el proveedor oficial conectado (o está en «solo app»). El mensaje queda guardado en el chat, pero no le llega al cliente y no se cobra. Escríbele desde el celular o pide que conecten el número.",
        },
        {
          pregunta: "¿Cuánto cuesta responder?",
          respuesta: "La caja te lo dice antes de enviar. Cada número tiene 1000 respuestas gratis al mes; dentro de la ventana la utilidad es gratis; si el chat llegó por un anuncio, todo es gratis por 72 h. Pasada la cuota, cada respuesta se cobra con la tarifa vigente.",
        },
        {
          pregunta: "¿Puedo corregir un mensaje que envié mal?",
          respuesta: "No. Los mensajes no se editan ni se borran, tampoco por otro medio. Envía un mensaje nuevo con la corrección.",
        },
      ],
      claves: ["chat", "responder cliente", "hilo", "plantilla de whatsapp", "nota interna", "cerrar chat", "reasignar chat", "ventana de 24 horas"],
    },

    "CRM-03": {
      queHaces:
        "Creas el pedido de un cliente desde su chat. Si entras sin elegir chat, ves tus chats abiertos (contacto, número, entrada y si es cliente o lead) con buscador, para escoger uno: un pedido pertenece a una sola conversación. Con el chat elegido ves el «Origen del pedido», que no se cambia: conversación, canal, número de origen, marca, vendedora y anuncio (u orgánico). Debajo, el cliente con su nombre, celular y documento; si es un lead, pides los datos del cliente nuevo: nombre completo, celular del chat y DNI opcional. También eliges la dirección de entrega entre las guardadas (se propone la última; las que no tienen pin lo dicen). A la derecha están los pedidos que ya nacieron de este chat, con sus productos y si se envió el resumen.",
      acciones: [
        {
          boton: "Crear pedido y completarlo",
          hace: "Crea un borrador en Pedidos con el origen ya lleno y bloqueado, lo vincula al chat, pasa el lead a ganado (y a cliente con su primer pedido; si su celular ya es de un cliente, usa ese) y registra de qué anuncio vino. Luego abre el formulario de Pedidos para los productos, la fecha, la franja y el pago. Solo la vendedora asignada al chat o la supervisión.",
        },
        { boton: "Volver al chat", hace: "Regresa a la conversación sin crear nada." },
        { boton: "Número de pedido", hace: "En «Pedidos de este chat», abre ese pedido en Pedidos." },
      ],
      pasos: [
        "Desde el chat, pulsa «Crear pedido» (o elige el chat de la lista).",
        "Revisa el origen: canal, número, marca, vendedora y anuncio.",
        "Si es cliente nuevo, escribe su nombre completo y, si lo tienes, su DNI.",
        "Elige la dirección de entrega.",
        "Pulsa «Crear pedido y completarlo» y termina el pedido en Pedidos.",
        "Vuelve al chat y pulsa «Enviar resumen».",
      ],
      dudas: [
        {
          pregunta: "¿El resumen se envía solo al crear el pedido?",
          respuesta: "No. Primero completas los productos en Pedidos; luego, en el chat, pulsas «Enviar resumen». Va en un solo mensaje con el pago de la empresa (el enlace de pago de la marca si está configurado; si no, el Yape oficial). Sin proveedor conectado, ese mensaje queda «No enviado».",
        },
        {
          pregunta: "¿Puedo cambiar la vendedora o el anuncio del pedido?",
          respuesta: "No. El origen queda bloqueado para que la venta y el anuncio se atribuyan bien.",
        },
      ],
      claves: ["pedido desde whatsapp", "crear pedido chat", "venta por chat", "borrador de pedido", "lead a cliente", "origen del pedido"],
    },

    "CRM-04": {
      queHaces:
        "Ves todo un cliente en un lugar. Sin cliente elegido, tienes la lista con buscador por nombre, celular o documento, filtros «Tipo» y «Chats» (con chats), y columnas Cliente, Celular, Tipo, Pedidos, Último pedido y Chats. Al abrir un cliente ves su tipo, documento, celular y desde cuándo es cliente, si está bloqueado, y cinco cifras: Pedidos (sin borradores ni anulados), Valor de vida (lo cobrado), Por cobrar o Saldo a favor, Chats de todos los números y redes, y Marketing (último consentimiento). Las pestañas son: Datos y direcciones (con mapa de los pines y aviso de las que no tienen pin), Pedidos (marca, canal, fecha, estado, total, pagado y vendedora), Chats (número, abierta, estado, quién atendió y entrada), Llamadas, Encuestas (atención, producto, señal y comentario), Consentimientos (propósito, estado, evidencia y quién registró) y Recompra (pedidos, cada cuántos días, último, esperado y estado). Cada pestaña tiene su buscador. La vendedora ve solo los clientes de los chats de sus números.",
      acciones: [
        { boton: "Clic en un cliente", hace: "Abre su ficha completa." },
        { boton: "Pestañas", hace: "Cambian lo que ves. Cada una tiene buscador y se puede ordenar por columna." },
        {
          boton: "Número de pedido o número del chat",
          hace: "Abre el pedido en Pedidos o la conversación. Un chat de un número donde no atiendes aparece sin enlace.",
        },
        {
          boton: "Llamar",
          hace: "Solo aparece si la telefonía está encendida en la empresa y tu rol hace llamadas. Si está apagada, la pestaña Llamadas lo avisa.",
        },
        { boton: "Clientes", hace: "Vuelve a la lista de clientes." },
      ],
      pasos: [
        "Busca al cliente por nombre, celular o documento.",
        "Ábrelo y revisa sus cifras: pedidos, valor de vida y saldo.",
        "Mira en Datos y direcciones si su dirección tiene pin.",
        "Revisa en Chats y Pedidos su historia reciente.",
        "Antes de ofrecerle promociones, mira la cifra Marketing o la pestaña Consentimientos.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no encuentro a un cliente?",
          respuesta: "Si eres vendedora, solo ves los clientes que escribieron a tus números. La supervisión ve los de sus marcas.",
        },
        {
          pregunta: "¿Qué es el valor de vida?",
          respuesta: "Todo lo que el cliente ya pagó. Lo que debe aparece en «Por cobrar»; si tiene saldo a favor para su próximo pedido, la cifra cambia a «Saldo a favor».",
        },
      ],
      claves: ["ficha del cliente", "historial del cliente", "cliente 360", "valor de vida", "saldo del cliente", "direcciones del cliente", "perfil del cliente"],
    },

    "CRM-05": {
      queHaces:
        "Sigues a cada persona que escribe y aún no compra (lead) hasta su primer pedido. Arriba está el embudo con Nuevo, Contactado, Calificado, Ganado, Perdido y Descartado, con cuántos hay y su porcentaje; al tocar una etapa se filtra. Un aviso muestra la conversión del mes (ganados sobre leads nuevos). Se ve como «Kanban» (columnas Nuevo, Contactado, Calificado, Ganado y Perdido, hasta 25 tarjetas por columna) o como «Lista» (columnas Lead con celular, Red, Número o «Cargado a mano», Marca, Anuncio u orgánico, Vendedora, Primer contacto, Estado y Motivo). Hay buscador por nombre, celular o anuncio y filtros Estado (solo en lista), Marca, Red, Número, Anuncio (con anuncio u orgánico), Vendedora, Desde y Hasta. La vista elegida se recuerda en tu navegador.",
      acciones: [
        {
          boton: "Nuevo lead",
          hace: "Para quien llama, visita el local, llega referido, por formulario u otro. Pide nombre, celular (9 dígitos o con +51), marca, origen y notas. No se crea si el celular ya es de un cliente o ya hay un lead abierto con ese celular. Solo si tu rol gestiona leads.",
        },
        {
          boton: "Arrastrar tarjeta o botones «Contactado» y «Calificado»",
          hace: "En el kanban mueven el lead de etapa. Llevarlo a Perdido abre la ficha para pedir el motivo. A Ganado no se puede mover a mano. Las tarjetas ganadas o perdidas no se arrastran.",
        },
        {
          boton: "Clic en un lead",
          hace: "Abre su ficha: estado, celular, anuncio, vendedora, primer contacto, primera respuesta, pedido, motivo de pérdida y notas.",
        },
        {
          boton: "Calificado, Descartar y Marcar perdido",
          hace: "En la ficha cambian el estado. «Marcar perdido» pide el motivo (Precio, Sin stock, Fuera de zona, No respondió, Plazo de entrega, Producto que no vendemos, Duplicado, Spam u Otro) y una nota opcional, que se agrega con fecha y tu nombre. Un lead ganado ya no cambia.",
        },
        { boton: "Abrir el chat / Chat", hace: "Abre la conversación del lead, si puedes verla." },
      ],
      pasos: [
        "Elige la vista Kanban o Lista.",
        "Filtra por marca, número o anuncio para ver tu parte.",
        "Abre los leads nuevos y escríbeles desde su chat.",
        "Cuando muestre interés real, márcalo «Calificado».",
        "Si compra, crea su pedido desde el chat: pasa solo a Ganado.",
        "Si no compra, márcalo perdido con su motivo o descártalo.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo marco un lead como ganado?",
          respuesta: "No se marca a mano: pasa a Ganado solo cuando se crea su pedido desde el chat.",
        },
        {
          pregunta: "¿De dónde salen los leads?",
          respuesta: "Se crean solos cuando escribe un número que no es cliente, cuando llega un formulario de la web, o a mano con «Nuevo lead». Pasan a Contactado solos con la primera respuesta de una persona.",
        },
      ],
      claves: ["leads", "prospectos", "embudo de ventas", "kanban de leads", "conversión", "lead perdido", "interesados"],
    },

    "CRM-06": {
      queHaces:
        "Para la supervisión: controlas en vivo los chats de tus números. Eliges Día, Marca y Número. Ves cinco cifras: Chats abiertos, En cola (cuántos pasaron el límite de minutos, el aviso llega a los 5), Sin responder más de 15 min (en horario de atención), Primera respuesta del día (mediana, con la meta y cuántos chats) y Vendedoras en línea. Hay dos tablas, «Cola sin asignar» y «Sin responder», con contacto y celular, número y entrada, quién atiende y cuánto lleva esperando, cada una con buscador. Abajo, la tabla de Vendedoras con sus números, estado, chats abiertos sobre su tope (con barra), sin responder, primera respuesta del día, pedidos del día y alertas abiertas, con buscador y filtro Estado. Si eliges otro día, la primera respuesta y los pedidos son de ese día, pero la cola y los sin responder siempre son de ahora. Se actualiza sola cada 20 segundos.",
      acciones: [
        {
          boton: "Reasignar",
          hace: "Pasa el chat a un miembro del número o lo devuelve a la cola, con una nota opcional. Queda el historial de asignaciones.",
        },
        { boton: "Tomar", hace: "Te asigna el chat. Solo aparece si eres miembro de ese número y el chat no es tuyo." },
        {
          boton: "Estado de cada vendedora",
          hace: "La supervisión o quien administra los números cambia a una vendedora a En línea, Ausente o Desconectada (solo las de sus números). Queda en el historial.",
        },
        { boton: "Clic en un chat", hace: "Abre la conversación." },
      ],
      pasos: [
        "Elige la marca o el número que supervisas.",
        "Mira la cifra En cola: si hay chats, reasígnalos o tómalos.",
        "Revisa «Sin responder» y avisa a la vendedora o reasigna.",
        "En Vendedoras, mira quién está en su tope o con alertas abiertas.",
        "Si una vendedora salió sin desconectarse, cámbiale el estado a Desconectada.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo «Tomar» en un chat?",
          respuesta: "Solo puedes tomar chats de números donde eres miembro. Si no lo eres, usa «Reasignar» para dárselo a otra persona del número.",
        },
      ],
      claves: ["supervisión", "monitoreo en vivo", "cola de chats", "tiempo de respuesta", "vendedoras en línea", "tomar chat", "control de vendedoras"],
    },

    "CRM-07": {
      queHaces:
        "Conectas cada número de WhatsApp o cuenta de Messenger, Instagram o TikTok una sola vez. Arriba ves Números de WhatsApp (activos sobre el total y cuántos con coexistencia), Redes sociales activas, Respuestas gratis usadas del mes sobre la cuota, y Calidad media o baja. La tabla tiene buscador por nombre, número o marca y filtros Red, Marca, Estado y Mes (por defecto, el último mes con uso); sus columnas son Red, Nombre, Número o cuenta, Marca, Conexión, Respuestas gratis usadas (con barra), Calidad, Asignación y Estado. Al tocar una fila se abre la ficha: marca, estado, conexión, conector en Integraciones, asignación, miembros y chats abiertos; en WhatsApp además las respuestas gratis del mes, la calidad y el límite de mensajería en Meta, desde cuándo se sincronizó el historial, los mensajes de grupo descartados y los identificadores en Meta; y al final el saludo automático y el aviso de registro. Las credenciales están cifradas en Integraciones y las vendedoras nunca las ven.",
      acciones: [
        {
          boton: "Conectar WhatsApp",
          hace: "Abre un solo formulario con todos los datos que da Meta: número, nombre, marca, identificador del número, identificador de la cuenta, clave de acceso, clave secreta de la aplicación y aviso de registro. «Probar y guardar» comprueba con Meta el número, la clave de acceso, la clave secreta y la cuenta, y la enlaza con tu app para recibir mensajes: si algo no está bien, no cambia nada. «Probar conexión» dice si puedes enviar y recibir. Las claves guardadas se ven como «•••••••• (guardada)»; en blanco se conservan. Al conectar otro número, «Claves de Meta» permite usar las mismas de uno ya conectado. También da la dirección y la frase que se pegan en Meta para recibir mensajes. Lo ven quienes administran los números y las integraciones (gerencia y administrador del sistema).",
        },
        {
          boton: "Conectar número o cuenta",
          hace: "Pide red, número (WhatsApp en formato internacional, por ejemplo +51987650101) o cuenta, nombre visible, marca, modo de conexión (API oficial con coexistencia, API oficial sola o «solo app» en WhatsApp; API de mensajes directos o «solo app» en Messenger e Instagram), el conector de Integraciones de esa red con sus identificadores, asignación de chats, estado, saludo automático y aviso de registro. No hay conexión por QR. Con la API oficial el conector es obligatorio y uno de WhatsApp atiende un solo número; WhatsApp exige el aviso de registro. Solo quien administra los números.",
        },
        {
          boton: "Probar conexión",
          hace: "Con la API oficial, consulta al conector y dice si respondió o el error. En «solo app» o TikTok no disponible explica que no hay nada que probar.",
        },
        {
          boton: "Editar",
          hace: "Cambia nombre, marca, modo, conector, asignación, estado, saludo y aviso. La red y el número no cambian: otro número se conecta aparte. El cambio queda en la auditoría.",
        },
      ],
      pasos: [
        "Para WhatsApp: pulsa «Conectar WhatsApp», llena los datos de Meta y pulsa «Probar y guardar». Después pega en Meta la dirección y la frase que aparecen a la derecha.",
        "Para otro número de WhatsApp: en «¿Qué número vas a conectar?» elige «Otro número nuevo», escribe su número, nombre, marca e identificador, deja «Claves de Meta» en «Usar las mismas de…» si está en la misma app de Meta, y pulsa «Probar y guardar». Después elige quién lo atiende en Equipos y turnos.",
        "Para Messenger, Instagram o TikTok: pide al administrador que cargue las credenciales en Integraciones.",
        "Pulsa «Conectar número o cuenta» y elige la red.",
        "Escribe el número o la cuenta, el nombre visible y la marca.",
        "Elige el modo de conexión y el conector, y llena los identificadores de Meta.",
        "Escribe el saludo automático y el aviso de registro, y pulsa «Conectar».",
        "Abre la ficha y pulsa «Probar conexión».",
      ],
      dudas: [
        {
          pregunta: "¿Dónde pongo las claves de WhatsApp que da Meta?",
          respuesta: "En Números y cuentas, botón «Conectar WhatsApp». Ahí van todas juntas y el sistema guarda cada una, cifrada, en su lugar. También se llega desde Conectores y desde la ficha del conector de WhatsApp.",
        },
        {
          pregunta: "Puedo enviar por WhatsApp, pero no me llegan los mensajes. ¿Qué falta?",
          respuesta: "Pegar en Meta la dirección y la frase de verificación (developers.facebook.com › tu app › WhatsApp › Configuración › Webhook) y suscribir «messages». Las dos salen en «Conectar WhatsApp». Si olvidaste la frase, escribe una nueva y guarda. «Probar conexión» te dice qué falta; lo más común es haber pegado la clave de acceso en «Clave secreta de la aplicación», que es corta, de 32 letras y números.",
        },
        {
          pregunta: "¿Puedo conectar varios números de WhatsApp?",
          respuesta: "Sí: en «Conectar WhatsApp» elige «Otro número nuevo» y guarda sus datos. En «Claves de Meta» puedes usar las mismas de un número ya conectado, sin volver a pegarlas; si más adelante cambias la clave de uno, cámbiala también en los otros. Si los números están en la misma app de Meta, la dirección y la frase se pegan una sola vez y cada mensaje llega a su número. Cuentan el límite de tu plan y el de Meta.",
        },
        {
          pregunta: "¿Qué pasa si un número queda en «solo app»?",
          respuesta: "Se atiende desde el celular. En el sistema, lo que se escriba queda registrado como no enviado y los pedidos de ese número se registran a mano.",
        },
        {
          pregunta: "¿Qué es la coexistencia?",
          respuesta: "El número sigue funcionando en la app WhatsApp Business del celular y a la vez entra al sistema por la API oficial, con 6 meses de historial. Los mensajes de grupos no se sincronizan: se descartan y se cuentan.",
        },
      ],
      claves: ["conectar whatsapp", "datos de meta", "clave de acceso", "identificador del número", "números de whatsapp", "cuentas de redes", "coexistencia", "api oficial", "aviso de registro", "saludo automático", "cuota de respuestas"],
    },

    "CRM-08": {
      queHaces:
        "Decides quién atiende cada número, en qué turno y cuántos chats abiertos puede tener. Arriba ves Vendedoras (activas en algún número), En línea ahora (y cuántas en turno), Chats abiertos sobre la capacidad y En cola. Un aviso recuerda que el tope y los turnos están por confirmar con la gerencia (hoy 25 chats y de 08:00 a 20:00). Eliges el número o cuenta, ves su asignación de chats, a quién iría el próximo chat y cuántos hay en cola. La tabla de miembros muestra nombre y correo, Rol (Vendedora o Supervisión), Estado, Turnos, En turno ahora, Abiertos sobre tope y Activo, con buscador y filtros Rol, Estado, En turno y Miembros (solo activos o todos). Un chat nuevo va a una vendedora del número que esté en turno (hora de Lima), en línea y bajo su tope; si nadie cumple, queda en cola. Sin turnos propios vale el horario de atención de la marca.",
      acciones: [
        {
          boton: "Asignación de chats",
          hace: "Cambia el modo del número: Turno rotativo (gana quien recibió su último chat hace más tiempo), Menos chats abiertos o Manual (todo queda en cola). Solo quien administra los números.",
        },
        {
          boton: "Agregar miembro",
          hace: "Agrega una persona con su tope (de 1 a 100, solo cuenta para vendedoras). Solo vendedoras de la marca del número y supervisión de ventas; una vez por número.",
        },
        {
          boton: "Clic en una persona",
          hace: "Abre sus turnos de la semana (un turno por día, que termina después de empezar) y su tope de chats abiertos. Sin días marcados vale el horario de atención.",
        },
        {
          boton: "Quitar y Activar",
          hace: "Quitar deja a la persona inactiva en el número: deja de recibir chats, pero su historial sigue. Si tiene chats abiertos en el número, antes hay que reasignarlos. Activar la devuelve.",
        },
      ],
      pasos: [
        "Elige el número o cuenta.",
        "Revisa el modo de asignación y cámbialo si hace falta.",
        "Pulsa «Agregar miembro» para sumar a una vendedora o supervisora.",
        "Toca a la persona y marca sus días y horas de turno y su tope.",
        "Pulsa «Guardar» y revisa a quién iría el próximo chat.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se asignan los chats y quedan en cola?",
          respuesta: "Nadie del número cumple las tres condiciones: estar en turno, en línea y bajo su tope. O el número está en asignación manual o no está activo.",
        },
        {
          pregunta: "¿Puedo agregar a alguien de gerencia?",
          respuesta: "No. Solo atienden chats las vendedoras de la marca del número y la supervisión de ventas.",
        },
      ],
      claves: ["equipos de venta", "turnos", "horarios de vendedoras", "tope de chats", "reparto de chats", "turno rotativo", "miembros del número"],
    },

    "CRM-09": {
      queHaces:
        "Administras las plantillas de WhatsApp de cada marca, que son los únicos mensajes que se pueden enviar fuera de la ventana de 24 h. Arriba ves Aprobadas (y cuántas en borrador), En revisión de Meta, Rechazadas y el Tope por pedido (2 de utilidad). Un aviso explica que la encuesta posentrega se trata como utilidad hasta que Meta lo confirme. La tabla tiene buscador por nombre o texto y filtros Marca, Categoría (Utilidad, Marketing, Autenticación), Estado y Propósito; sus columnas son Marca, Nombre, Categoría, Propósito, estado en Meta, costo Fuera de ventana y En ventana (con 4 decimales) y Envíos. Al abrir una plantilla ves marca, categoría, propósito, estado, identificador en Meta, variables, costo, envíos, motivo del rechazo, el texto (las de marketing con la opción de baja) y cómo le llega al cliente con datos de ejemplo. Una plantilla aprobada o en revisión ya no cambia su texto.",
      acciones: [
        {
          boton: "Nueva plantilla",
          hace: "Pide marca, nombre (minúsculas, números y guion bajo, sin repetir en la marca), categoría, propósito y texto con variables entre llaves dobles, como {{cliente}} o {{pedido}}. Queda en borrador. Solo el administrador y marketing.",
        },
        { boton: "Editar", hace: "Solo en borradores y rechazadas." },
        {
          boton: "Enviar a revisión",
          hace: "Pasa la plantilla a «En revisión de Meta». Si el número de la marca está conectado a Meta, se envía de verdad por la API; si Meta no la recibe, sale el error.",
        },
        {
          boton: "Registrar aprobación y Registrar rechazo",
          hace: "Mientras no hay proveedor conectado, anotas a mano lo que respondió Meta; el rechazo pide el motivo. Si el número ya está conectado a Meta, la respuesta llega sola y estos botones dan error.",
        },
      ],
      pasos: [
        "Pulsa «Nueva plantilla».",
        "Elige marca, categoría y propósito, y escribe el texto con sus variables.",
        "Pulsa «Guardar borrador» y revisa la vista con datos de ejemplo.",
        "Pulsa «Enviar a revisión».",
        "Cuando Meta responda, registra la aprobación o el rechazo (o espera que llegue sola).",
      ],
      dudas: [
        {
          pregunta: "¿Puedo corregir una plantilla aprobada?",
          respuesta: "No: lo que sale es lo que Meta aprobó. Crea otra con el texto corregido y envíala a revisión.",
        },
        {
          pregunta: "¿Por qué una vendedora no puede enviar una plantilla de marketing?",
          respuesta: "Las de marketing solo las envían los roles autorizados (como la supervisora) y solo a clientes con su «sí» a promociones vigente.",
        },
      ],
      claves: ["plantillas de whatsapp", "templates", "mensajes aprobados", "meta", "plantilla de marketing", "plantilla de utilidad", "fuera de ventana"],
    },

    "CRM-10": {
      queHaces:
        "Tienes dos pestañas. En «Respuestas rápidas» están los atajos para responder: cada uno con su Atajo (por ejemplo /delivery), Alcance (personal o de una marca), Texto y Estado, con buscador por atajo o texto y filtros Alcance, Marca y Estado. En la conversación se escribe el atajo y un espacio y se reemplaza por el texto. En «Catálogo de WhatsApp» ves los productos de cada marca con Marca, SKU, Producto, Precio WhatsApp (por kg o por unidad) y si está «Publicado» o fuera (inactivo o sin precio), con buscador por producto o SKU y filtros Marca y En el catálogo. Arriba dice cuántos están publicados, cuántos fuera y la fecha de la última sincronización. Solo entra lo activo y vendible con precio vigente en la lista de WhatsApp.",
      acciones: [
        {
          boton: "Nueva respuesta",
          hace: "Pide atajo (empieza con /, minúsculas, números o guion bajo, de 2 a 30), alcance, texto y estado. Las personales las crea cada quien; las de la marca, la supervisión o el administrador. El atajo no se repite en su alcance, y una respuesta activa no puede llevar un texto que daría una alerta de control.",
        },
        {
          boton: "Clic en una respuesta",
          hace: "Abre la edición si es tuya o si puedes cambiar las de la marca; si no, te avisa que las cambia la supervisión.",
        },
        {
          boton: "Sincronizar con el catálogo",
          hace: "Solo para quien administra los números o las plantillas. Hoy solo deja la fecha de sincronización en los números de WhatsApp: no publica el catálogo en WhatsApp. Lo que se envía al cliente siempre sale del catálogo y los precios vigentes del sistema.",
        },
      ],
      pasos: [
        "En «Respuestas rápidas», pulsa «Nueva respuesta».",
        "Escribe el atajo, por ejemplo /pago, y el texto.",
        "Elige si es personal o de la marca, y guarda.",
        "En la conversación, escribe el atajo y un espacio para usarla.",
        "En «Catálogo de WhatsApp», revisa qué productos quedaron fuera y por qué.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué un producto dice «Fuera: sin precio»?",
          respuesta: "No tiene precio vigente en la lista de WhatsApp. Ponle precio en el catálogo y aparece como publicado.",
        },
      ],
      claves: ["respuestas rápidas", "atajos", "mensajes guardados", "catálogo de whatsapp", "productos whatsapp", "precio whatsapp"],
    },

    ...pantallasCrm2,
  },
  preguntas: [
    {
      pregunta: "¿Qué mensajes se envían solos y cuáles no?",
      respuesta:
        "Se envían solos tres: el aviso de registro al primer mensaje de un contacto nuevo, el saludo automático cuando un contacto conocido abre una conversación nueva, y la encuesta posentrega (de 2 a 48 h después de entregado el pedido). Todo lo demás lo envía una persona: respuestas, plantillas, productos del catálogo, el resumen del pedido y la plantilla de recompra. Si el cliente escribe «BAJA», se registra su baja de promociones sin que nadie intervenga. Si el número no tiene el proveedor oficial conectado, ningún mensaje sale: todos quedan guardados como «No enviado» y no se cobran.",
    },
    {
      pregunta: "¿Cómo se reparte un chat nuevo?",
      respuesta:
        "Va a una vendedora del número que esté en turno, en línea y bajo su tope de chats abiertos. En turno rotativo gana quien recibió su último chat hace más tiempo; en «menos chats abiertos», quien tiene menos. Si nadie cumple o el número está en manual, queda en cola y la supervisión lo asigna.",
    },
    {
      pregunta: "¿Qué es la ventana y por qué importa?",
      respuesta:
        "Es el tiempo para responder libre desde el último mensaje del cliente: 24 h en WhatsApp, Messenger e Instagram, y 48 h (con máximo 10 mensajes seguidos) en TikTok. Pasada la ventana, en WhatsApp solo sale una plantilla aprobada; en las demás redes hay que esperar a que el cliente escriba. Si el chat llegó por un anuncio, además todo es gratis por 72 h.",
    },
    {
      pregunta: "¿Qué ve una vendedora y qué no?",
      respuesta:
        "Ve los chats y clientes de los números donde es miembro, sus leads y sus tareas. No ve las alertas de control sobre ella, el costo de WhatsApp, la revisión por muestreo ni las plantillas. Solo responde los chats asignados a ella.",
    },
    {
      pregunta: "¿Se puede borrar un mensaje, una nota o un consentimiento?",
      respuesta:
        "No. Los mensajes, sus estados, las notas, los consentimientos, las alertas y las revisiones solo se agregan. Si el cliente borra un mensaje, se conserva el original; si se borra desde la app del celular de la empresa, se conserva y se alerta a la supervisión.",
    },
  ],
};
