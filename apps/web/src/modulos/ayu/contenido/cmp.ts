// Ayuda del módulo Campañas y fidelización. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaCmp: AyudaModulo = {
  modulo: "CMP",
  resumen:
    "Aquí armas audiencias con el historial de compras, mandas campañas de WhatsApp a quienes aceptaron promociones de la marca y mides cuánto vendieron. También manejas los cupones, el programa de puntos, los referidos, los consentimientos y la recompra esperada.",
  pantallas: {
    "CMP-01": {
      queHaces:
        "Ves todos los segmentos (audiencias) de las marcas que te tocan. Arriba hay tres cifras: «Segmentos activos», «Clientes alcanzables» (los que aceptan promociones en el segmento más grande) y «Usados en campañas». La tabla muestra de cada segmento su nombre y código con la marca (o «Todas las marcas»), la regla escrita en palabras, el tipo («Dinámico» o «Lista fija»), cuántos clientes tiene, cuántos aceptan promociones con su porcentaje, en cuántas campañas se usó, cuándo se actualizó (y cada cuántas horas, si es dinámico) y su estado («Activo» o «Archivado»). Puedes filtrar por «Marca» y por «Tipo».",
      acciones: [
        {
          boton: "Nuevo segmento",
          hace: "Abre el constructor de segmento vacío. Solo aparece si tu rol puede manejar segmentos.",
        },
        {
          boton: "Actualizar",
          hace: "Aparece en cada segmento dinámico si tu rol puede manejar segmentos. Vuelve a calcular en el momento quiénes cumplen la regla y cuántos aceptan promociones, sin esperar la actualización automática de cada día. Un aviso te dice cuántos clientes quedaron.",
        },
        {
          boton: "Usados en campañas",
          hace: "La tarjeta te lleva a la lista de Campañas.",
        },
        { boton: "Filtros «Marca» y «Tipo»", hace: "Muestran solo los segmentos de una marca o de un tipo." },
        { boton: "Clic en un segmento", hace: "Abre el segmento en el constructor para ver su regla y sus miembros (y cambiarlo, si tu rol puede)." },
      ],
      pasos: [
        "Si quieres afinar, elige la marca o el tipo en los filtros.",
        "Revisa la columna «Aceptan promociones»: es a cuántos les puede llegar una campaña.",
        "Si la fecha de «Actualizado» es antigua, pulsa «Actualizar» en ese segmento.",
        "Haz clic en el segmento para ver su regla y sus clientes, o pulsa «Nuevo segmento» para crear otro.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el segmento tiene muchos clientes pero pocos aceptan promociones?",
          respuesta:
            "Solo reciben campañas los clientes que aceptaron promociones de esa marca. El resto está en el segmento, pero nunca le llega un mensaje de marketing.",
        },
        {
          pregunta: "¿Qué diferencia hay entre «Dinámico» y «Lista fija»?",
          respuesta:
            "Un dinámico se recalcula con su regla cada cierto número de horas, así que entran y salen clientes solos. Una lista fija conserva siempre los mismos clientes. Desde esta pantalla los segmentos nuevos se crean como dinámicos.",
        },
      ],
      claves: ["audiencias", "lista de segmentos", "público objetivo", "grupos de clientes", "segmentación", "actualizar segmento"],
    },

    "CMP-02": {
      queHaces:
        "Creas o cambias un segmento marcando reglas sobre el historial de compras. En «Datos» pones el código, el nombre, la marca de la audiencia (para contar el consentimiento de esa marca) y cada cuántas horas se actualiza. En «Qué compró» eliges marcas, líneas de producto, productos, ticket promedio desde y pedidos desde. En «Cuándo compró» pones los días desde la última compra (mínimo y máximo), «Inactivos», «Nunca compraron», «Les toca recomprar según su frecuencia» (con un producto, si quieres) y el grupo RFM (Campeones, Leales, Prometedores, Nuevos, En riesgo o Dormidos). En «Dónde y cómo» eliges zonas de reparto, canal por el que compró, si son personas, empresas o ambos, y las etiquetas que deben tener. Si en «Tipo» eliges «Lista fija», no hay reglas: la llenan los flujos de Automatizaciones con el paso «Agregar a un segmento». A la derecha, la «Vista previa» cuenta en vivo cuántos clientes cumplen todas las reglas, cuántos aceptan promociones, la regla escrita en palabras y una muestra de clientes. Si abriste un segmento guardado, ves también sus «Miembros guardados» con sus pedidos, ticket y grupo.",
      acciones: [
        {
          boton: "Marcar una regla",
          hace: "Cada regla que marques achica el segmento: el cliente debe cumplir todas. La vista previa se recalcula sola un momento después de cada cambio.",
        },
        {
          boton: "Guardar",
          hace: "Guarda el segmento como dinámico, calcula sus miembros en el momento y vuelve a la lista. Pide código y nombre; el código va en mayúsculas, letras, números o guiones (3 a 30) y no puede repetirse. Solo aparece si tu rol puede manejar segmentos y solo puedes usar marcas de tu alcance.",
        },
        { boton: "Cancelar", hace: "Vuelve a la lista sin guardar." },
      ],
      pasos: [
        "Escribe el código y el nombre, y elige la marca de la audiencia.",
        "Marca qué compró: marca, línea, productos, ticket o cantidad de pedidos.",
        "Marca cuándo compró: días desde la última compra, inactivos, nunca compraron, recompra o grupo RFM.",
        "Si hace falta, elige zonas, canales y si son personas o empresas.",
        "Mira la vista previa: cuántos cumplen y cuántos aceptan promociones.",
        "Pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Quiénes entran a un segmento?",
          respuesta:
            "Solo clientes activos que tienen celular. Los clientes «varios» no entran. Con «Nunca compraron» entran los contactos sin pedidos y se ignoran las demás reglas de compra.",
        },
        {
          pregunta: "¿Por qué no puedo cambiar el segmento?",
          respuesta: "Tu rol puede verlo pero no cambiarlo; lo dice el aviso de abajo a la derecha. Pídelo a quien maneje segmentos.",
        },
      ],
      claves: ["crear segmento", "reglas de segmento", "filtrar clientes", "RFM", "inactivos", "vista previa", "clientes empresa"],
    },

    "CMP-03": {
      queHaces:
        "Ves todas las campañas de WhatsApp de tus marcas, primero las que esperan aprobación, luego las aprobadas y los borradores. Arriba hay cuatro cifras: «Cobrado por campañas» (de las enviadas), «Costo de mensajes» con su retorno, «Por aprobar» y «Próximas» (aprobadas, con la fecha de la siguiente). La tabla muestra de cada campaña su nombre, código, marca y objetivo; el segmento y el cupón; la fecha de envío (enviada o programada); los destinatarios (cuántos de cuántos, y el grupo de control); el costo estimado o real; el retorno con pedidos y cobrado (solo enviadas) y el estado: «Borrador», «Por aprobar», «Aprobada», «Enviada» o «Cancelada». Puedes filtrar por «Estado» y «Marca». Arriba se recuerda el tope de mensajes de marketing por cliente a la semana.",
      acciones: [
        { boton: "Calendario", hace: "Abre el Calendario de campañas." },
        { boton: "Nueva campaña", hace: "Abre el formulario de una campaña nueva. Solo aparece si tu rol puede manejar campañas." },
        { boton: "Por aprobar", hace: "La tarjeta filtra la lista para ver solo las campañas que esperan aprobación." },
        { boton: "Filtros «Estado» y «Marca»", hace: "Muestran solo las campañas de un estado o de una marca." },
        {
          boton: "Clic en una campaña",
          hace: "Una enviada abre sus Resultados; un borrador, una por aprobar o una aprobada abre Estimación y aprobación; una cancelada abre su ficha sin poder cambiarla.",
        },
      ],
      pasos: [
        "Mira la tarjeta «Por aprobar» para saber si hay campañas esperando.",
        "Usa los filtros de estado o marca si buscas algo puntual.",
        "Revisa el retorno de las enviadas: cuánto se cobró por cada sol gastado.",
        "Haz clic en la campaña para seguirla o pulsa «Nueva campaña».",
      ],
      dudas: [
        {
          pregunta: "¿Qué es el retorno?",
          respuesta:
            "Cuánto se ganó, neto, por cada sol que costó la campaña. Se calcula con lo cobrado sin IGV de los pedidos atribuidos, menos el costo de los mensajes y los descuentos dados, entre ese mismo costo.",
        },
      ],
      claves: ["lista de campañas", "marketing", "promociones por WhatsApp", "difusión", "retorno de campaña", "campañas por aprobar"],
    },

    "CMP-04": {
      queHaces:
        "Armas una campaña en borrador. En «Campaña» pones el nombre, la marca, el objetivo (Recompra, Reactivación, Lanzamiento, Promoción o Fidelización), el segmento (ves cuántos aceptan de cuántos), el número de WhatsApp de la marca, la plantilla, el cupón (opcional), la fecha y hora de envío, la ventana de atribución en días y el porcentaje del grupo de control. En «Mensaje» ves cómo se lee la plantilla, a cuántos clientes con consentimiento puede llegar como máximo y el costo aproximado por mensaje de marketing.",
      acciones: [
        {
          boton: "Guardar y estimar",
          hace: "Guarda la campaña en borrador, calcula en el momento a cuántos llega y cuánto cuesta, y te lleva a Estimación y aprobación. Solo aparece mientras la campaña está en borrador y si tu rol puede manejar campañas.",
        },
        {
          boton: "Marca",
          hace: "Al cambiarla se vacían el segmento, el número, la plantilla y el cupón, porque todos deben ser de esa marca. Solo ves marcas de tu alcance.",
        },
        {
          boton: "Plantilla",
          hace: "Solo se eligen plantillas de marketing de la marca aprobadas por Meta; las que están «en revisión» aparecen grises.",
        },
      ],
      pasos: [
        "Escribe el nombre y elige la marca y el objetivo.",
        "Elige el segmento: verás cuántos clientes aceptan promociones.",
        "Elige el número de WhatsApp de la marca (los inactivos no se pueden elegir) y una plantilla aprobada.",
        "Si quieres, elige un cupón de la marca.",
        "Revisa la fecha de envío, la ventana de atribución (1 a 60 días) y el grupo de control (0 a 50 %).",
        "Pulsa «Guardar y estimar».",
      ],
      dudas: [
        {
          pregunta: "¿La campaña sale sola en la fecha de envío?",
          respuesta:
            "No. La fecha sirve para programarla y verla en el calendario, pero hoy los mensajes salen solo cuando alguien pulsa «Enviar ahora» en una campaña aprobada.",
        },
        {
          pregunta: "¿Para qué sirve el grupo de control?",
          respuesta:
            "Es una parte de los clientes, elegida al azar, que no recibe el mensaje. Al comparar cuánto compraron unos y otros se ve el efecto real de la campaña.",
        },
        {
          pregunta: "¿Puedo cambiar una campaña que ya pedí aprobar?",
          respuesta: "No. Solo se edita en borrador. Si ya salió del borrador, cancélala y arma otra.",
        },
      ],
      claves: ["crear campaña", "plantilla de WhatsApp", "programar campaña", "grupo de control", "ventana de atribución", "cupón de campaña"],
    },

    "CMP-05": {
      queHaces:
        "Ves la campaña antes de enviarla. Al abrirla se recalcula sola la estimación. En «A cuántos llega» ves el embudo: clientes del segmento, menos los que no aceptan promociones de la marca, menos los que ya recibieron el tope de mensajes de la semana, los que pueden recibir, menos el grupo de control y, al final, los que reciben el mensaje. En «Cuánto cuesta» ves el costo por mensaje, el costo de mensajes, el descuento estimado del cupón (si canjea el 8 %) y quién debe aprobar. En «Mensaje» ves el número, la plantilla, el texto, el cupón y la ventana de atribución. En «Historial» ves cada cambio de estado con fecha, persona y motivo, quién la armó y quién la aprobó.",
      acciones: [
        { boton: "Editar", hace: "Vuelve al formulario de la campaña. Solo en borrador y si tu rol puede manejar campañas." },
        {
          boton: "Pedir aprobación",
          hace: "Recalcula la estimación, pasa la campaña a «Por aprobar» y avisa a Administración o, si el costo supera el tope, a Gerencia. Solo en borrador y si tu rol puede manejar campañas.",
        },
        {
          boton: "Aprobar",
          hace: "Pide confirmar cuántos mensajes salen y por cuánto. La aprueba quien tenga permiso para aprobar campañas; si el costo estimado supera el tope, solo Gerencia. Quien armó la campaña no puede aprobarla.",
        },
        {
          boton: "Enviar ahora",
          hace: "Solo en una campaña aprobada y si tu rol puede manejar campañas. El sistema manda los mensajes solo, sin abrir ningún chat: vuelve a calcular los destinatarios, revisa otra vez el consentimiento de cada uno y deja cada mensaje con su nombre y el cupón en la cola de envío del número de WhatsApp de la marca. No se puede deshacer.",
        },
        {
          boton: "Cancelar",
          hace: "Cancela una campaña en borrador, por aprobar o aprobada. Pide un motivo. Una campaña enviada o ya cancelada no se cancela.",
        },
      ],
      pasos: [
        "Revisa el embudo: cuántos reciben el mensaje al final.",
        "Revisa el costo y quién aprueba.",
        "Si está en borrador, pulsa «Pedir aprobación».",
        "Otra persona con permiso la revisa y pulsa «Aprobar».",
        "Cuando quieras que salga, pulsa «Enviar ahora» y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo el botón «Aprobar»?",
          respuesta:
            "Porque tú la armaste (la aprueba otra persona), porque tu rol no aprueba campañas o porque cuesta más que el tope y solo la aprueba Gerencia. El aviso de arriba te dice cuál es el caso.",
        },
        {
          pregunta: "¿Por qué la cifra cambió al enviarla?",
          respuesta:
            "Al enviar se recalcula el segmento, el consentimiento y el tope semanal. Si un cliente se dio de baja o ya recibió otras promociones esa semana, no recibe nada.",
        },
      ],
      claves: ["aprobar campaña", "estimación de costo", "enviar campaña", "cancelar campaña", "destinatarios", "tope semanal"],
    },

    "CMP-06": {
      queHaces:
        "Ves cómo le fue a una campaña enviada y hasta qué día cuenta pedidos. Arriba hay cuatro cifras: «Cobrado» (con pedidos y pagados), «Retorno» (con el costo total y el costo por pedido), «Compraron» (el porcentaje de los que recibieron, contra el del grupo de control) y «Efecto real» (puntos de diferencia entre ambos). En «Mensajes» ves enviados, entregados, leídos, respondieron y pidieron la baja, con el porcentaje de bajas. En «Pedidos atribuidos» ves los que usaron el cupón, los que compraron en la ventana y los canjes del cupón, con los descuentos dados. Abajo, la pestaña «Pedidos» lista cada pedido atribuido (cliente, cómo se atribuyó, cobrado sin IGV, descuento y fecha) y la pestaña «Destinatarios» lista a cada cliente con su estado, si pidió la baja, cuándo se envió, cuándo lo leyó y el costo de su mensaje.",
      acciones: [
        {
          boton: "Atribuir pedidos nuevos",
          hace: "Revisa en el momento los pedidos de los últimos 60 días de quienes recibieron campañas y los asigna a la campaña que corresponde, sin esperar la tarea de cada día. Te dice cuántos pedidos nuevos se atribuyeron. Necesitas permiso para manejar campañas.",
        },
        { boton: "Pestañas «Pedidos» y «Destinatarios»", hace: "Cambian la tabla de abajo." },
      ],
      pasos: [
        "Mira «Cobrado» y «Retorno» para saber si la campaña se pagó sola.",
        "Compara «Compraron» con el grupo de control en «Efecto real».",
        "Revisa las bajas en «Mensajes».",
        "Si acaban de entrar pedidos, pulsa «Atribuir pedidos nuevos».",
        "Abre las pestañas para ver el detalle por pedido o por cliente.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se decide a qué campaña va un pedido?",
          respuesta:
            "Un pedido cuenta para una sola campaña: la del cupón que usó o, si no usó cupón, la del último mensaje que recibió el cliente dentro de la ventana de atribución.",
        },
        {
          pregunta: "¿Por qué se cuenta lo cobrado y no lo pedido?",
          respuesta: "Para medir la venta real. Se toma lo pagado del pedido, sin IGV.",
        },
      ],
      claves: ["resultados de campaña", "retorno", "atribución", "pedidos de la campaña", "efecto real", "bajas", "leídos"],
    },

    "CMP-07": {
      queHaces:
        "Ves los cupones de tus marcas, primero los activos. De cada uno ves el código y la marca (y la campaña, si tiene); el descuento (porcentaje con tope, monto fijo o delivery gratis) y el pedido mínimo; la vigencia y si vale hoy; los límites (usos en total, usos por cliente, si es personal y en qué canales vale); los usos con el descuento dado y cuántos clientes lo usaron; y el estado: «Activo», «Pausado» o «Vencido». Puedes filtrar por «Estado» y por «Personales»: por defecto se ocultan los cupones personales.",
      acciones: [
        {
          boton: "Probar en un pedido",
          hace: "Escribes el número del pedido y el código, y te dice si el cupón vale y cuánto descuenta, sin aplicarlo. Si vale, el pedido está en borrador o confirmado y tu rol puede manejar cupones, el botón cambia a «Aplicar al pedido».",
        },
        {
          boton: "Aplicar al pedido",
          hace: "Aplica el cupón al pedido: baja el total (o quita el costo del delivery) y registra el uso. Un pedido acepta un solo cupón.",
        },
        {
          boton: "Nuevo cupón",
          hace: "Abre el formulario del cupón. Solo aparece si tu rol puede manejar cupones.",
        },
        {
          boton: "Guardar",
          hace: "Guarda el cupón. El código va en mayúsculas, de 3 a 20 letras, números o guiones, y no se repite. La fecha «Desde» debe ser menor que «Hasta», un porcentaje no pasa de 100 y los usos deben ser mayores que cero.",
        },
        { boton: "Clic en un cupón", hace: "Abre el cupón para cambiarlo, si tu rol puede manejar cupones." },
      ],
      pasos: [
        "Pulsa «Nuevo cupón».",
        "Escribe el código y elige la marca (o todas) y el tipo de descuento con su valor; si es porcentaje, puedes poner un descuento máximo.",
        "Pon el pedido mínimo (suma de productos, sin delivery) y la vigencia.",
        "Pon los usos en total (vacío es sin tope), los usos por cliente y, si quieres, los canales donde vale.",
        "Pulsa «Guardar». Para revisarlo, usa «Probar en un pedido».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el cupón no vale para el pedido?",
          respuesta:
            "El mensaje te dice la razón: está pausado o vencido, está fuera de su vigencia, el pedido ya tiene otro cupón, es de otra marca o de otro canal, es personal de otro cliente, ya llegó a sus usos o el pedido no llega al mínimo.",
        },
        {
          pregunta: "¿Qué es un cupón personal?",
          respuesta:
            "Uno que solo puede usar un cliente, como el de bienvenida que se crea al registrar un referido. Para verlos, cambia el filtro «Personales» a «Con personales».",
        },
      ],
      claves: ["códigos de descuento", "crear cupón", "promoción", "delivery gratis", "aplicar cupón", "canje de cupón"],
    },

    "CMP-08": {
      queHaces:
        "Ves el programa de puntos de la empresa. Arriba hay cuatro cifras: «Puntos vigentes» (con lo que equivalen en descuentos), «Clientes con puntos», «Canjeados» de los ganados y «Vencidos». En «Reglas del programa» ves el nombre y estado, la marca, cuántos puntos se ganan por cada S/ 1 cobrado, cuánto vale cada punto, el canje mínimo, a cuántos meses vencen y el bono por referido. Abajo, un ejemplo con números reales del programa. Si no hay programa activo, un aviso te dice que los cobros no suman puntos ni se pueden canjear.",
      acciones: [
        {
          boton: "Crear programa / Editar programa",
          hace: "Abre el formulario con nombre, puntos por cada S/ 1, valor de cada punto, canje mínimo, meses para vencer (1 a 60), bono por referido y estado. Los cambios valen para los puntos que se ganen desde ahora; los ya ganados conservan su vencimiento. Solo aparece si tu rol puede manejar cupones.",
        },
        { boton: "Puntos vigentes / Clientes con puntos", hace: "Las tarjetas te llevan a Puntos del cliente." },
      ],
      pasos: [
        "Revisa las reglas actuales y el ejemplo.",
        "Pulsa «Editar programa» (o «Crear programa» si aún no existe).",
        "Ajusta los puntos por sol, el valor del punto, el canje mínimo, el vencimiento y el bono.",
        "Pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo gana puntos el cliente?",
          respuesta:
            "Cuando su cobro queda confirmado, no cuando hace el pedido. Los puntos se calculan sobre lo cobrado sin IGV y se cargan en la revisión automática de cada día. Si el cobro se anula, sus puntos se revierten.",
        },
        {
          pregunta: "¿Qué pasa si pongo el programa como «Inactivo»?",
          respuesta:
            "Mientras no haya un programa activo, los cobros no suman puntos, no se canjea ni se ajusta, y la pantalla te mostrará el aviso de que no hay programa.",
        },
      ],
      claves: ["programa de fidelidad", "puntos", "lealtad", "valor del punto", "vencimiento de puntos", "bono por referido"],
    },

    "CMP-09": {
      queHaces:
        "Primero ves la lista de clientes que tienen movimientos de puntos, de mayor a menor saldo, con su teléfono, saldo y fecha del último movimiento; puedes buscar por nombre o teléfono. Al abrir un cliente ves su nombre, teléfono y código de referido; tres cifras: «Saldo» (con lo que equivale en soles), «Por vencer en 60 días» (y cuándo vencen los primeros) y «Canje mínimo»; y la tabla de «Movimientos» con fecha, tipo (Ganó, Canjeó, Venció, Reverso, Ajuste o Bono por referido), puntos, detalle con pedido y cobro, y fecha de vencimiento. Un movimiento revertido lleva la marca «Revertido».",
      acciones: [
        { boton: "Todos los clientes", hace: "Vuelve a la lista de clientes." },
        {
          boton: "Canjear",
          hace: "Descuenta puntos del saldo y registra el canje con su valor en soles. Pide al menos el canje mínimo y no puede pasar del saldo. Se activa solo si hay programa activo y el saldo llega al mínimo. Lo usan los roles que manejan cupones o ajustan puntos.",
        },
        {
          boton: "Ajustar",
          hace: "Suma o quita puntos (con número negativo) y exige un motivo. No puede ser cero ni dejar el saldo negativo. Queda en el historial con tu nombre. Solo para quien puede ajustar puntos.",
        },
        {
          boton: "Revertir",
          hace: "Crea un movimiento contrario a uno anterior; el original queda en el historial. Pide motivo. No se revierte un vencimiento, un reverso ni algo ya revertido, ni si deja el saldo negativo. Solo para quien puede ajustar puntos.",
        },
      ],
      pasos: [
        "Busca al cliente por nombre o teléfono y haz clic en él.",
        "Revisa su saldo, lo que vence pronto y sus movimientos.",
        "Para canjear, pulsa «Canjear», escribe los puntos y mira el descuento que equivale.",
        "Para corregir, pulsa «Ajustar» con el motivo, o «Revertir» en el movimiento equivocado.",
      ],
      dudas: [
        {
          pregunta: "¿El canje de esta pantalla baja el total de un pedido?",
          respuesta:
            "No. Aquí el canje solo descuenta los puntos del saldo y deja anotado su valor en soles. El descuento en el pedido se registra aparte, en el pedido.",
        },
        {
          pregunta: "¿Por qué no puedo borrar un movimiento?",
          respuesta: "El historial de puntos nunca se borra ni se edita. Un error se corrige con «Revertir» o con un ajuste.",
        },
      ],
      claves: ["saldo de puntos", "canjear puntos", "ajuste de puntos", "historial de puntos", "puntos por vencer", "revertir puntos"],
    },

    "CMP-10": {
      queHaces:
        "Ves quién refirió a quién. La tabla muestra al cliente que refirió con su código, al cliente nuevo y desde cuándo, su cupón de bienvenida, su primer pedido (o «Aún no»), el bono en puntos y el estado: «Pendiente», «En curso», «Premiado» o «Rechazado» (con el motivo). Puedes filtrar por «Estado». A la derecha, «Los que más refieren» muestra el ranking con cuántos refirió cada uno y cuántos fueron premiados. Arriba se recuerda cuántos puntos gana el que refiere.",
      acciones: [
        {
          boton: "Registrar referido",
          hace: "Eliges quién refiere y al cliente nuevo (por nombre, teléfono o documento). Se le crea al cliente nuevo un cupón personal de bienvenida (10 % con tope de S/ 30, válido 60 días y de un solo uso). El cliente nuevo no puede tener pedidos, no puede ser el mismo que refiere ni haber sido referido antes. Solo para roles que manejan cupones o campañas.",
        },
        {
          boton: "Rechazar",
          hace: "Aparece en referidos pendientes o en curso. Pide un motivo, no da el bono y pausa el cupón de bienvenida. Un referido premiado ya no se rechaza.",
        },
        { boton: "Filtro «Estado»", hace: "Muestra solo los referidos de un estado." },
      ],
      pasos: [
        "Pulsa «Registrar referido».",
        "Busca y elige al cliente que refiere.",
        "Busca y elige al cliente nuevo; si ya tiene pedidos, verás un aviso.",
        "Pulsa «Registrar». El cliente nuevo ya tiene su cupón de bienvenida.",
        "Sigue el estado: cuando su primer pedido quede entregado y cobrado, el que refirió recibe su bono.",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo recibe el bono el que refirió?",
          respuesta:
            "Cuando el primer pedido del cliente nuevo queda entregado y además cobrado por completo. Si solo está entregado o solo cobrado, el referido queda «En curso». La revisión es automática cada día y necesita un programa de puntos activo.",
        },
      ],
      claves: ["referir amigo", "recomendados", "código de referido", "cupón de bienvenida", "bono por referido", "ranking de referidos"],
    },

    "CMP-11": {
      queHaces:
        "Ves quién acepta promociones de cada marca. Arriba hay una tarjeta por marca con cuántos aceptan, cuántos no aceptan y cuántas bajas fueron por palabra. La tabla muestra cada registro con el cliente y su teléfono, la marca, si acepta o no, el origen (Primer pedido, Palabra de baja, Registro manual, Tienda web, Portal o Importación) con su fecha y la evidencia. Puedes buscar por cliente o teléfono y filtrar por «Marca», «Origen» y «Promociones». A la derecha, «Bajas por campaña» muestra cuántas bajas generó cada campaña y las palabras de baja vigentes.",
      acciones: [
        { boton: "Tarjeta de una marca", hace: "Filtra la tabla por esa marca; púlsala otra vez para quitar el filtro." },
        {
          boton: "Registrar consentimiento",
          hace: "Eliges el cliente, la marca (o todas), si acepta o no y escribes la evidencia, que es obligatoria. Este registro reemplaza al anterior de esa marca. Solo para roles que manejan consentimientos o campañas.",
        },
        {
          boton: "Probar baja por palabra",
          hace: "Registra un mensaje del cliente al número de la marca. Si empieza con una palabra de baja, el cliente deja de recibir promociones de esa marca al instante, la baja se anota en su última campaña y el sistema deja en cola, solo, un WhatsApp de confirmación al cliente. Ojo: no es un simulacro, la baja queda registrada de verdad.",
        },
        { boton: "Buscador y filtros", hace: "Encuentran registros por cliente, teléfono, marca, origen o si acepta." },
      ],
      pasos: [
        "Pulsa la tarjeta de la marca que quieres revisar.",
        "Busca al cliente por nombre o teléfono.",
        "Si el cliente te dio o retiró su permiso, pulsa «Registrar consentimiento».",
        "Elige la marca, si acepta o no, y escribe la evidencia (por ejemplo, lo que escribió).",
        "Pulsa «Registrar».",
      ],
      dudas: [
        {
          pregunta: "¿Qué registro vale si hay varios?",
          respuesta:
            "Vale el más reciente para esa marca (o para todas las marcas). Si el cliente no tiene ningún registro, vale lo que dice su ficha sobre recibir promociones.",
        },
        {
          pregunta: "¿Qué palabras dan de baja?",
          respuesta: "Las que ves abajo de «Bajas por campaña», por ejemplo BAJA, STOP o NO QUIERO, sin importar tildes ni mayúsculas.",
        },
      ],
      claves: ["consentimiento", "permiso de promociones", "darse de baja", "opt out", "baja por palabra", "no molestar"],
    },

    "CMP-12": {
      queHaces:
        "Ves a los clientes a los que ya les tocaba volver a comprar un producto. Arriba hay tres cifras: «Recompras pendientes» (cliente y producto), «Clientes» con al menos una pendiente y «En riesgo» (más de un ciclo sin volver). La tabla muestra el cliente (y si no tiene consentimiento de promociones), el producto y su marca, la última compra con cuántas compras lleva, cada cuántos días compra (su ritmo o el promedio del producto), qué día le tocaba y hace cuántos días, y el estado: «Le toca» o «En riesgo». Puedes filtrar por «Marca», «Zona» y «Estado». Se muestran hasta 500 filas, las de más atraso.",
      acciones: [
        {
          boton: "Armar segmento de recompra",
          hace: "Abre el constructor de segmento para que marques «Les toca recomprar según su frecuencia». Solo aparece si tu rol puede manejar segmentos.",
        },
        { boton: "Recompras pendientes", hace: "La tarjeta quita el filtro de estado." },
        { boton: "En riesgo", hace: "La tarjeta muestra solo los clientes en riesgo." },
        { boton: "Filtros «Marca», «Zona» y «Estado»", hace: "Afinan la lista." },
      ],
      pasos: [
        "Mira la tarjeta «En riesgo» para ver a quién estás por perder.",
        "Filtra por marca o zona.",
        "Revisa si el cliente tiene consentimiento de promociones.",
        "Pulsa «Armar segmento de recompra» para preparar una campaña con ellos.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se calcula cuándo le toca comprar?",
          respuesta:
            "Con dos o más compras de un producto se usa el ritmo del propio cliente; con una sola, el promedio de todos los que lo compran. Solo cuentan productos con suficiente historial de recompra.",
        },
      ],
      claves: ["recompra", "frecuencia de compra", "clientes por volver", "clientes en riesgo", "ciclo de compra", "reactivar clientes"],
    },

    "CMP-13": {
      queHaces:
        "Ves las campañas del mes en un calendario, en el día en que se enviaron o están programadas (las que no tienen fecha aparecen el día en que se crearon; las canceladas no aparecen). Cada campaña muestra su nombre, marca y destinatarios. Las semanas en que dos o más campañas comparten clientes se pintan de color de aviso, y abajo, en «Clientes en más de una campaña la misma semana», ves cuántos clientes se repiten. En el celular se ve como lista por día. Arriba se recuerda el tope de mensajes de promoción por cliente a la semana.",
      acciones: [
        { boton: "Mes anterior / Hoy / Mes siguiente", hace: "Cambian el mes que ves; «Hoy» vuelve al mes actual." },
        { boton: "Nueva campaña", hace: "Abre el formulario de una campaña nueva. Solo aparece si tu rol puede manejar campañas." },
        {
          boton: "Clic en una campaña",
          hace: "Una enviada abre sus Resultados; las demás abren Estimación y aprobación.",
        },
      ],
      pasos: [
        "Ubica el mes con las flechas.",
        "Mira si hay semanas pintadas de aviso.",
        "Lee abajo cuántos clientes se repiten entre campañas.",
        "Si hace falta, cambia la fecha de una campaña en borrador o elige otro segmento para no saturar a los mismos clientes.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa con los clientes que caen en dos campañas la misma semana?",
          respuesta:
            "Los que ya llegaron a su tope semanal de mensajes de promoción no reciben la siguiente campaña: el envío se los salta.",
        },
      ],
      claves: ["calendario", "agenda de campañas", "planificar campañas", "saturación", "campañas del mes", "choque de campañas"],
    },

    "CMP-14": {
      queHaces:
        "Ves las plantillas de correo de tus marcas: nombre, asunto, en cuántas campañas se usan y su estado (borrador, activa o archivada). Arriba cuentas cuántas hay en cada estado; al pulsar una tarjeta filtras la lista. Las archivadas no salen salvo que las filtres.",
      acciones: [
        { boton: "Nueva plantilla", hace: "Abre el constructor para armar un correo nuevo. Solo aparece si tu rol puede manejar campañas." },
        { boton: "Clic en una plantilla", hace: "La abre en el constructor: en borrador se edita; activa o archivada se ve y se puede duplicar." },
      ],
      pasos: [
        "Filtra por marca o busca por nombre, asunto o código.",
        "Abre la plantilla que quieras revisar o pulsa «Nueva plantilla».",
        "Cuando esté lista, actívala en el constructor para poder elegirla en una campaña por correo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cambiar una plantilla activa?",
          respuesta:
            "Porque una campaña aprobada mandaría otra cosa de la que se aprobó. Duplícala, edita la copia y actívala; luego elige la copia en la campaña.",
        },
      ],
      claves: ["plantillas de correo", "mailing", "correo de promoción", "email", "newsletter", "boletín"],
    },

    "CMP-15": {
      queHaces:
        "Armas un correo de promoción con bloques, sin escribir código: título, texto, imagen, botón, cupón, separador y espacio. A la izquierda escribes el nombre, el asunto, el preencabezado y los colores, y ordenas los bloques; a la derecha ves el correo como le llega al cliente, en computadora o en celular, con un cliente de ejemplo. Al pie de cada correo va siempre el enlace para darse de baja.",
      acciones: [
        { boton: "Agregar bloque (Título, Texto, Imagen…)", hace: "Pone el bloque al final. Con las flechas lo subes o bajas, y con la papelera lo quitas." },
        { boton: "Guardar", hace: "Guarda el borrador. El sistema revisa cada bloque y te dice cuál falta completar." },
        { boton: "Activar", hace: "La deja lista para las campañas por correo. Desde ahí ya no se edita." },
        { boton: "Enviarme una prueba", hace: "Manda el correo a tu propio correo, con «[Prueba]» en el asunto. Necesita el conector de correo de la marca activo." },
        { boton: "Duplicar", hace: "Crea una copia en borrador de una plantilla activa o archivada, para cambiarla." },
        { boton: "Archivar", hace: "La saca de la lista de las campañas nuevas. No se puede si una campaña por enviar la usa." },
      ],
      pasos: [
        "Elige la marca y escribe el nombre, el asunto y el preencabezado.",
        "Arma el cuerpo con los bloques; usa {{nombre}} para saludar al cliente por su nombre.",
        "Revisa la vista previa en computadora y en celular.",
        "Guarda, envíate una prueba y, si todo está bien, actívala.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo pongo negrita o un enlace en un texto?",
          respuesta: "Escribe **así** para negrita y [el texto](https://tu-enlace) para un enlace. Los enlaces deben empezar con https://.",
        },
        {
          pregunta: "¿Qué imágenes puedo subir?",
          respuesta:
            "PNG, JPG o GIF de hasta 2 MB, de la misma marca. Para que carguen rápido en el celular, mejor de 1200 píxeles de ancho o menos. Escribe siempre el texto alternativo: algunos programas de correo no muestran las imágenes hasta que el cliente lo permite.",
        },
        {
          pregunta: "¿Para qué sirve el bloque Cupón?",
          respuesta: "Muestra en un recuadro el código del cupón de la campaña. Si la campaña no tiene cupón, el recuadro sale vacío: úsalo solo en campañas con cupón.",
        },
      ],
      claves: ["constructor de correo", "diseñar correo", "plantilla de email", "bloques", "vista previa", "imagen del correo", "asunto"],
    },

    "CMP-16": {
      queHaces:
        "Ves los flujos automáticos de tus marcas: qué los dispara (un chat que se cierra, un pedido entregado), cuántos clientes van dentro, cuántos entraron, cuántos mensajes se mandaron y cuánto costaron. Arriba cuentas cuántos hay en cada estado; al pulsar una tarjeta filtras la lista.",
      acciones: [
        { boton: "Nuevo flujo", hace: "Abre el constructor con un ejemplo: el seguimiento a las 12 horas de cerrar un chat." },
        { boton: "Clic en un flujo", hace: "Lo abre en el constructor, con sus resultados por paso." },
      ],
      pasos: ["Filtra por marca o estado, o busca por nombre o código.", "Abre el flujo que quieras revisar o arma uno nuevo."],
      dudas: [
        {
          pregunta: "¿Una automatización puede mandar más mensajes de la cuenta?",
          respuesta:
            "No. Pasa por los mismos frenos que una campaña: consentimiento del canal y de la marca, el tope de mensajes de marketing por semana (cuenta campañas y automatizaciones juntas) y la lista de supresión del correo. Además no manda entre las 21:00 y las 8:00.",
        },
      ],
      claves: ["automatizaciones", "flujos", "mensajes automáticos", "seguimiento automático", "marketing automático", "disparador"],
    },

    "CMP-17": {
      queHaces:
        "Armas un flujo sin programar: eliges qué lo dispara y pones los pasos uno debajo del otro. Esperar deja pasar horas o días; Condición revisa algo (que no haya pedido, que no haya escrito, que esté en un segmento, que tenga correo o una etiqueta, o que haya calificado mal la entrega) y, si no se cumple, el cliente sale o sigue en otro paso de más abajo; Enviar mensaje le escribe; Crear tarea le deja un pendiente a la vendedora; Poner etiqueta lo marca; Agregar a un segmento lo suma a una lista fija; y Terminar el flujo cierra un camino. A la derecha lees en palabras cómo funciona y, cuando ya corre, cuántos pasaron por cada paso.",
      acciones: [
        { boton: "Agregar paso (Esperar, Condición, Enviar mensaje, Crear tarea, Poner etiqueta, Agregar a un segmento, Terminar el flujo)", hace: "Pone el paso al final. Con las flechas lo subes o bajas, y con la papelera lo quitas. Si una condición salta a ese paso, el salto lo sigue." },
        { boton: "Guardar", hace: "Guarda el borrador y te dice qué paso falta completar." },
        { boton: "Activar / Reanudar", hace: "Lo pone a correr. Solo cuenta lo que pase desde ese momento. Lo hace quien aprueba campañas." },
        { boton: "Pausar", hace: "No entran clientes nuevos y los de dentro esperan donde van." },
        { boton: "Clientes", hace: "Abre el seguimiento: quién está en qué paso y qué se le hizo." },
        { boton: "Duplicar", hace: "Crea una copia en borrador para cambiar un flujo activo o pausado." },
        { boton: "Archivar", hace: "Lo apaga para siempre y saca a los clientes que estaban dentro." },
      ],
      pasos: [
        "Elige la marca, el nombre y qué lo dispara.",
        "Arma los pasos. En Enviar mensaje conviene «WhatsApp si su conversación está abierta; si no, correo»: dentro de la conversación no se paga plantilla.",
        "Guarda y revisa el resumen de la derecha.",
        "Actívalo y mira en Clientes cómo va.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cambiar un flujo activo?",
          respuesta: "Porque hay clientes a mitad de camino y cambiar los pasos los movería de lugar. Páusalo, duplícalo, cambia la copia y actívala.",
        },
        {
          pregunta: "¿Qué pasa si el cliente no tiene la conversación abierta ni correo?",
          respuesta: "Ese paso queda registrado como «sin canal» o «sin correo» y el flujo sigue con el siguiente paso (por ejemplo, la tarea para la vendedora).",
        },
        {
          pregunta: "¿Cómo armo dos caminos?",
          respuesta: "En la condición elige «Si no se cumple: sigue en otro paso de más abajo» y el paso donde empieza el segundo camino. Debajo de la condición van los pasos de los que cumplen; ciérralos con «Terminar el flujo» para que no sigan al otro camino.",
        },
        {
          pregunta: "¿Para qué sirven las etiquetas?",
          respuesta: "Para marcar al cliente («Pidió por la web», «Calificó mal»). Se ven en su ficha, otro flujo puede revisarlas como condición y un segmento puede pedirlas como regla. Si ya la tiene, no se repite.",
        },
        {
          pregunta: "¿Qué se pone en el mensaje de WhatsApp?",
          respuesta: "Texto libre con {{cliente}} y {{marca}}; si el flujo lo dispara un pedido, también {{pedido}} y {{total}}. Sale solo si la conversación está abierta.",
        },
      ],
      claves: ["constructor de flujo", "pasos", "esperar", "condición", "tarea automática", "activar flujo", "pausar flujo"],
    },

    "CMP-18": {
      queHaces:
        "Ves cada cliente que entró al flujo: en qué paso va y cuándo le toca el siguiente, si terminó o por qué salió. Al pulsar uno ves todo lo que se le hizo: los mensajes enviados (con su costo), las tareas creadas y los envíos frenados por consentimiento, por el tope de la semana o por no tener canal.",
      acciones: [
        { boton: "Ver el flujo", hace: "Vuelve al constructor del flujo." },
        { boton: "Clic en un cliente", hace: "Abre el detalle de lo que se le hizo, paso por paso." },
      ],
      pasos: ["Filtra por estado o busca al cliente por nombre o teléfono.", "Pulsa al cliente para ver el detalle."],
      dudas: [
        {
          pregunta: "Un cliente salió del flujo, ¿por qué?",
          respuesta: "Porque no cumplió una condición (por ejemplo, ya hizo un pedido o ya escribió) o porque se archivó el flujo. Lo ves en la columna «Dónde va».",
        },
      ],
      claves: ["seguimiento del flujo", "clientes en automatización", "quién recibió", "mensajes frenados"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Las campañas se mandan solas o tengo que enviar cada WhatsApp?",
      respuesta:
        "Se mandan solas. Al pulsar «Enviar ahora» en una campaña aprobada, el sistema deja cada mensaje en la cola de envío del número de WhatsApp de la marca; no se abre ningún chat. No salen automáticamente en la fecha programada: alguien tiene que pulsar «Enviar ahora».",
    },
    {
      pregunta: "¿A quién le llega una campaña?",
      respuesta:
        "A los clientes del segmento que aceptaron promociones de esa marca y que no han recibido ya el tope de mensajes de marketing de la semana, menos el grupo de control. El consentimiento se vuelve a revisar justo antes de cada mensaje.",
    },
    {
      pregunta: "¿Quién aprueba una campaña?",
      respuesta:
        "Quien tenga permiso para aprobar campañas, normalmente Marketing o Administración. Si el costo estimado supera el tope configurado, solo Gerencia. Nunca la aprueba quien la armó.",
    },
    {
      pregunta: "¿Cómo se da de baja un cliente de las promociones?",
      respuesta:
        "Escribiendo una palabra de baja (como BAJA o STOP) al número de la marca, o registrando la baja a mano en Consentimientos por marca. La baja vale solo para esa marca y detiene los envíos de inmediato.",
    },
    {
      pregunta: "¿Qué tareas hace el sistema solo cada día?",
      respuesta:
        "Actualiza los segmentos dinámicos, carga los puntos de los cobros confirmados y revierte los de cobros anulados, vence los puntos viejos, atribuye pedidos a las campañas y premia a los referidos cuyo primer pedido ya está entregado y cobrado.",
    },
  ],
};
