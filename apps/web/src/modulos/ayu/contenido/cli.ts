import type { AyudaModulo } from "../tipos";

/** Ayuda del módulo Clientes y zonas de reparto. */
export const ayudaCli: AyudaModulo = {
  modulo: "CLI",
  resumen:
    "Aquí vive cada cliente una sola vez para todas las marcas, con su celular, su documento y sus direcciones con pin en el mapa. También defines las zonas de reparto, con su local, su tarifa y desde cuándo el delivery es gratis.",
  pantallas: {
    "CLI-01": {
      queHaces:
        "Ves la lista de todos los clientes de la empresa, un solo registro por persona o negocio para todas las marcas. Arriba tienes las cifras del mes (activos, nuevos, recurrentes, duplicados por revisar y bloqueados) y abajo la tabla con su celular, documento, zona, última compra, pedidos, vendedora, si acepta publicidad y su estado. Haz clic en un cliente para abrir su ficha.",
      acciones: [
        { boton: "Buscar", hace: "Escribe el celular como sea (987 654 321, +51…), el nombre, el DNI o RUC, o el correo. El celular es la búsqueda principal." },
        { boton: "Filtros de la tabla", hace: "Filtra por tipo de cliente, marca de su última compra, zona, estado (activo, bloqueado, inactivo) y vendedora asignada." },
        { boton: "Pestañas «Activos y bloqueados», «Bloqueados», «Fusionados» y «Todos»", hace: "Cambian qué clientes se listan. Los fusionados son registros que se juntaron con otro y ya no se usan." },
        { boton: "«Alta rápida»", hace: "Abre la pantalla para crear un cliente con lo mínimo. Solo la ves si tu rol puede gestionar clientes." },
        { boton: "«Importar»", hace: "Abre la importación de clientes desde Excel o CSV. Solo con permiso para gestionar clientes." },
        { boton: "«Exportar»", hace: "Descarga la lista de clientes en Excel. Solo la ves si tu rol puede exportar, y la descarga queda registrada en la bitácora." },
      ],
      pasos: [
        "Escribe en el buscador el celular, nombre, documento o correo del cliente.",
        "Si hay muchos resultados, usa los filtros de la tabla (tipo, marca, zona, estado o vendedora).",
        "Haz clic en la fila del cliente para abrir su ficha.",
        "Si no existe, usa «Alta rápida» para crearlo.",
      ],
      dudas: [
        { pregunta: "¿Qué significa «Posible duplicado» junto al nombre?", respuesta: "Que el sistema encontró otro cliente con el mismo celular, documento o correo, o con nombre y dirección parecidos. Revísalo en Duplicados y fusiónalos si son la misma persona." },
        { pregunta: "¿Puedo cambiar el mes de las cifras?", respuesta: "Sí. Usa el selector «Cifras del mes» debajo de las tarjetas. Solo cambia las cifras, no la tabla." },
      ],
      claves: ["lista de clientes", "buscar cliente", "cartera", "base de clientes", "celular"],
    },
    "CLI-02": {
      queHaces:
        "Ves todo de un cliente en un solo lugar: sus datos, documento y si está validado, celulares, correo, vendedora asignada, canal por donde llegó, si acepta publicidad, saldo a favor, lo que debe, sus pedidos por marca y canal y sus direcciones. Si está bloqueado, fusionado, sin dirección con pin o es un posible duplicado, aparece un aviso arriba.",
      acciones: [
        { boton: "«Editar»", hace: "Cambia nombre, nombre comercial, tipo, celulares, correo, documento, vendedora asignada y notas. Si cambias el documento, se borra su validación y hay que validarlo de nuevo. No se puede editar un cliente fusionado." },
        { boton: "«Validar documento»", hace: "Te lleva a consultar su DNI o RUC y guardar la validación." },
        { boton: "«Nueva dirección» y «Enviar enlace de ubicación»", hace: "Agregas una dirección con pin en el mapa, o le generas un enlace para que el cliente marque su ubicación desde su celular." },
        { boton: "«Bloquear» / «Desbloquear»", hace: "Bloquear pide un motivo (fraude, deuda, maltrato…) de al menos 5 caracteres; mientras esté bloqueado no se le confirman pedidos nuevos. Desbloquear acepta una nota opcional. Solo lo ve quien tiene permiso para bloquear clientes." },
        { boton: "«Registrar alta» / «Registrar baja»", hace: "Deja constancia, con fecha y tu usuario, de que el cliente acepta o ya no quiere recibir promociones. Sin consentimiento no recibe campañas, pero sí los avisos de su pedido." },
        { boton: "Pestañas «Pedidos», «Comprobantes», «Direcciones» y «Por cobrar»", hace: "Muestran el detalle de sus pedidos, sus comprobantes con saldo y vencimiento, sus direcciones (para predeterminar o desactivar) y lo que tiene pendiente de pago." },
      ],
      pasos: [
        "Busca al cliente con el buscador de arriba o ábrelo desde la lista de clientes.",
        "Revisa los avisos: bloqueado, posible duplicado o sin dirección con pin.",
        "Mira las cifras de pedidos, compras, saldo a favor y por cobrar.",
        "Si falta algo, usa «Editar», «Validar documento» o «Nueva dirección».",
        "Consulta sus pedidos, comprobantes o deudas en las pestañas de abajo.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo el botón «Editar»?", respuesta: "Porque tu rol no puede gestionar clientes o porque el cliente fue fusionado en otro. En ese caso, el aviso te lleva a la ficha del que quedó." },
        { pregunta: "¿Se puede reactivar un cliente fusionado?", respuesta: "No. La fusión no se deshace: todo pasó al cliente que quedó y ese es el que debes usar." },
      ],
      claves: ["ficha", "detalle del cliente", "bloquear cliente", "consentimiento", "promociones", "saldo a favor", "deuda"],
    },
    "CLI-03": {
      queHaces:
        "Creas un cliente con lo mínimo para tomar su pedido: celular, nombre o razón social, tipo y canal por donde llegó. Mientras escribes el celular, el sistema revisa si ya es de otro cliente para que no lo crees dos veces. El documento y la dirección se completan después. A la derecha ves las altas de los últimos 7 días.",
      acciones: [
        { boton: "Celular", hace: "Escríbelo como sea; se guarda en formato internacional (+51…). Debe ser un celular peruano: 9 dígitos que empiezan con 9." },
        { boton: "«Abrir su ficha» / «Usar este cliente»", hace: "Aparecen si el celular ya pertenece a un cliente. Abren ese cliente en vez de crear otro." },
        { boton: "Canal por donde llegó", hace: "WhatsApp, redes, web, mostrador, teléfono, etc. Si es WhatsApp, puedes anotar el número de la empresa que lo atendió (opcional)." },
        { boton: "Acepta recibir promociones", hace: "Márcalo solo si el cliente lo dijo. Queda la constancia con fecha y usuario." },
        { boton: "«Crear cliente»", hace: "Crea el cliente y abre su ficha. Si se parece a otro, se crea igual pero queda marcado como posible duplicado. Solo con permiso para gestionar clientes." },
      ],
      pasos: [
        "Escribe el celular del cliente.",
        "Si sale el aviso «Ese celular ya es de un cliente», usa «Usar este cliente».",
        "Si no existe, escribe el nombre o razón social y elige el tipo.",
        "Elige el canal por donde llegó y, si aceptó, marca que recibe promociones.",
        "Pulsa «Crear cliente»: se abre su ficha para seguir con el pedido.",
      ],
      dudas: [
        { pregunta: "¿Por qué me dice que el número no es válido?", respuesta: "Solo se aceptan celulares peruanos de 9 dígitos que empiezan con 9. Revisa que no falte o sobre un número." },
      ],
      claves: ["nuevo cliente", "crear cliente", "registrar cliente", "alta"],
    },
    "CLI-04": {
      queHaces:
        "Consultas el DNI en RENIEC o el RUC en SUNAT y guardas la respuesta con su fuente y fecha. Así el nombre o la razón social quedan correctos para facturar. A la derecha ves los clientes con documento escrito pero sin validar y las últimas consultas guardadas.",
      acciones: [
        { boton: "Buscador de cliente", hace: "Elige el cliente por celular, nombre o documento, o haz clic en uno de la lista «Documentos sin validar»." },
        { boton: "«Consultar»", hace: "Pregunta al proveedor y muestra nombre o razón social, estado, condición y dirección fiscal. Solo funciona con DNI y RUC. No guarda nada todavía." },
        { boton: "Validar a mano (sin proveedor)", hace: "Para carné de extranjería, pasaporte o cuando el proveedor no responde. Pide una nota de al menos 5 caracteres con lo que viste. Solo lo ve quien tiene ese permiso." },
        { boton: "«Guardar validación»", hace: "Guarda la validación en el cliente. Si el nombre que devolvió el proveedor es distinto, reemplaza el del cliente. Se activa después de una consulta correcta o con la nota de la validación manual." },
        { boton: "«Volver a la ficha»", hace: "Regresa a la ficha del cliente sin guardar." },
      ],
      pasos: [
        "Elige el cliente con el buscador o desde «Documentos sin validar».",
        "Revisa el tipo de documento y el número (DNI 8 dígitos, RUC 11).",
        "Pulsa «Consultar» y revisa la respuesta.",
        "Si el contribuyente no figura como habido, consúltalo con contabilidad antes de facturar.",
        "Pulsa «Guardar validación».",
      ],
      dudas: [
        { pregunta: "¿Qué hago si el proveedor no responde?", respuesta: "Marca «Validar a mano», escribe qué documento viste y guarda. Queda tu nombre y la nota." },
        { pregunta: "¿Por qué me dice que el documento ya pertenece a otro cliente?", respuesta: "Un cliente es único por tipo y número de documento. Si es la misma persona, fusiónalos desde Duplicados." },
      ],
      claves: ["DNI", "RUC", "RENIEC", "SUNAT", "razón social", "validar documento"],
    },
    "CLI-05": {
      queHaces:
        "Ves las direcciones de un cliente con su zona de reparto, pin, quién recibe y la última vez que se usaron. Además, para toda la base, ves qué direcciones falta confirmar o están fuera de cobertura, y qué porcentaje de pedidos del mes tuvo pin confirmado.",
      acciones: [
        { boton: "Buscador de cliente", hace: "Muestra las direcciones del cliente elegido." },
        { boton: "«Nueva dirección»", hace: "Abre el mapa para agregar una dirección con pin y referencia." },
        { boton: "«Enviar enlace»", hace: "Genera un enlace para que el cliente marque su ubicación desde su celular." },
        { boton: "«Predeterminar» y «Desactivar»", hace: "Predeterminar deja esa dirección como la primera que se propone en un pedido nuevo. Desactivar la quita de la lista; los pedidos que ya la usaron la conservan." },
        { boton: "Tabla «Por revisar en toda la base»", hace: "Lista las direcciones con pin sin confirmar (salió de la búsqueda por texto o de una importación) o sin zona. Haz clic en una para abrirla en el mapa y corregirla." },
      ],
      pasos: [
        "Busca al cliente para ver sus direcciones.",
        "Revisa la zona de cada una: si dice «Fuera de cobertura», ninguna zona la cubre.",
        "Haz clic en una dirección para corregir su pin o sus datos en el mapa.",
        "Usa «Predeterminar» en la que más usa el cliente.",
      ],
      dudas: [
        { pregunta: "¿Por qué un pin aparece «por confirmar»?", respuesta: "Porque salió de buscar la dirección por texto con poca confianza, o vino de una importación. Muévelo en el mapa al lugar exacto o pídele al cliente que lo marque con el enlace." },
      ],
      claves: ["direcciones", "pin", "fuera de cobertura", "dirección predeterminada"],
    },
    "CLI-06": {
      queHaces:
        "Marcas o corriges la dirección de un cliente con un pin en el mapa. Escribes la dirección, el distrito, una referencia para el motorizado y quién recibe. Mientras mueves el pin, el sistema te dice en qué zona cae, cuánto cuesta el delivery, desde cuánto es gratis y de qué local sale.",
      acciones: [
        { boton: "«Buscar»", hace: "Busca la dirección escrita y pone el pin. Si sale con poca confianza, te pide moverlo al lugar exacto para confirmarlo." },
        { boton: "«Mi ubicación»", hace: "Pone el pin donde estás tú ahora (necesita el permiso de ubicación del navegador)." },
        { boton: "Coordenadas y «Usar»", hace: "Pega coordenadas como «-12.1325, -76.9921» y pulsa «Usar» para poner el pin ahí." },
        { boton: "«Que la marque el cliente»", hace: "Te lleva a generar un enlace para que el cliente marque su pin desde su celular." },
        { boton: "«Guardar dirección»", hace: "Guarda la dirección. Exige pin dentro del Perú, dirección, distrito y una referencia de al menos 10 caracteres. No se puede agregar a un cliente fusionado." },
      ],
      pasos: [
        "Busca la dirección por texto, usa «Mi ubicación» o haz clic en el mapa.",
        "Arrastra el pin hasta la puerta exacta.",
        "Revisa el aviso de zona: tarifa, pedido mínimo y local que despacha.",
        "Completa distrito, dirección y referencia (lo que ve el motorizado al llegar).",
        "Si recibe otra persona, escribe su nombre y celular.",
        "Pulsa «Guardar dirección».",
      ],
      dudas: [
        { pregunta: "¿Puedo guardar si dice «Fuera de cobertura»?", respuesta: "Sí, pero el pedido no tendrá tarifa de delivery hasta que se cree una zona que cubra ese punto o distrito." },
        { pregunta: "¿Por qué no me deja guardar?", respuesta: "Revisa que haya pin, que esté en el Perú, que la referencia tenga al menos 10 caracteres y, si el pin salió de la búsqueda con poca confianza, muévelo para confirmarlo." },
      ],
      claves: ["mapa", "pin", "referencia", "ubicación", "nueva dirección", "coordenadas"],
    },
    "CLI-07": {
      queHaces:
        "Generas un enlace para que el cliente marque su ubicación desde su celular, sin crear cuenta. Lo envías por WhatsApp; cuando el cliente marca su pin y escribe la referencia, la dirección queda guardada en su ficha. Abajo ves todos los enlaces con su estado y la dirección que se marcó.",
      acciones: [
        { boton: "«Generar enlace» / «Generar otro»", hace: "Crea un enlace de un solo uso que vence en unas horas (24 por defecto). Si generas otro, el anterior se anula. El cliente debe tener celular y no estar fusionado." },
        { boton: "«Enviar por WhatsApp»", hace: "Abre WhatsApp con el mensaje y el enlace listos para el celular del cliente." },
        { boton: "«Copiar mensaje»", hace: "Copia el mensaje con el enlace para pegarlo en el chat del cliente." },
        { boton: "«Anular»", hace: "Anula un enlace pendiente; el cliente ya no podrá usarlo." },
        { boton: "Pestañas «Pendientes», «Usados», «Vencidos» y «Anulados»", hace: "Filtran los enlaces por estado. Con un cliente elegido, puedes ver solo los suyos o los de todos." },
      ],
      pasos: [
        "Elige al cliente con el buscador.",
        "Pulsa «Generar enlace».",
        "Usa «Enviar por WhatsApp» o «Copiar mensaje» y pégalo en su chat.",
        "Cuando el cliente lo use, el enlace pasa a «Usados» y la dirección aparece en su ficha.",
      ],
      dudas: [
        { pregunta: "¿Puedo volver a ver un enlace que ya generé?", respuesta: "No. El enlace se muestra solo al crearlo. Si lo perdiste, genera otro: el anterior se anula." },
        { pregunta: "El cliente dice que el enlace no funciona.", respuesta: "Puede haber vencido o ya se usó, porque sirve una sola vez. Genérale uno nuevo." },
      ],
      claves: ["enlace", "link de ubicación", "WhatsApp", "que el cliente marque su dirección"],
    },
    "CLI-08": {
      queHaces:
        "Defines dónde se reparte, desde qué local y cuánto cuesta. Cada zona puede ser un polígono dibujado en el mapa o una lista de distritos, con su tarifa, pedido mínimo, delivery gratis desde unidades, kilos o monto, y su prioridad. Arriba ves las zonas activas, la tarifa promedio en Lima y las direcciones fuera de cobertura.",
      acciones: [
        { boton: "«Nueva zona» / «Editar»", hace: "Abre el formulario de la zona: código, nombre, local que la atiende, tarifa, pedido mínimo, gratis desde, prioridad, distritos, si es de provincia y estado. Solo con permiso para gestionar zonas." },
        { boton: "«Dibujar en el mapa»", hace: "Haz clic en el mapa en cada esquina de la zona (mínimo 3 puntos). «Quitar el último punto» corrige y «Borrar polígono» la deja solo por distritos." },
        { boton: "Prioridad", hace: "Si un pin cae en dos zonas, gana la de prioridad menor. El polígono se revisa antes que el distrito." },
        { boton: "Es de provincia", hace: "Para envíos por agencia. Esas zonas no entran en el promedio de Lima." },
        { boton: "«Guardar zona»", hace: "Guarda la zona. Necesita un polígono o al menos un distrito, y el código no puede repetirse." },
      ],
      pasos: [
        "Pulsa «Nueva zona».",
        "Escribe código y nombre, y elige el local que la atiende.",
        "Pon la tarifa, el pedido mínimo y, si aplica, desde cuánto es gratis.",
        "Dibuja el polígono en el mapa o escribe los distritos separados por coma.",
        "Ajusta la prioridad si se cruza con otra zona.",
        "Pulsa «Guardar zona».",
      ],
      dudas: [
        { pregunta: "¿Qué pasa si una dirección queda fuera de cobertura?", respuesta: "Se puede guardar, pero el pedido no tendrá tarifa de delivery. Revisa la cifra «Direcciones fuera de cobertura» para ver si falta una zona." },
      ],
      claves: ["zonas", "tarifa de delivery", "costo de envío", "polígono", "distritos", "delivery gratis"],
    },
    "CLI-09": {
      queHaces:
        "Pruebas una dirección y un carrito para ver en qué zona cae, qué local despacha, cuánto cuesta el delivery y si llega al delivery gratis. Sirve para responder al cliente o revisar las zonas. No guarda nada.",
      acciones: [
        { boton: "Pestañas «Pin en el mapa», «Distrito» y «Zona»", hace: "Eliges cómo indicar el lugar: un pin en el mapa, un distrito o una zona directamente." },
        { boton: "«Agregar producto…»", hace: "Agrega productos al carrito y escribe la cantidad. Con productos, calcula si llega al gratis y al pedido mínimo." },
        { boton: "Canal del precio", hace: "Web, WhatsApp, Mostrador o B2B: usa los precios de ese canal para el carrito." },
        { boton: "Resultado", hace: "Muestra la zona, cómo se encontró (polígono o distrito), el local, la prioridad, el pedido mínimo, el carrito y la tarifa o «Delivery gratis». Avisa si el carrito no llega al mínimo o si está fuera de cobertura." },
      ],
      pasos: [
        "Elige cómo indicar el lugar: pin, distrito o zona.",
        "Pon el pin en el mapa o elige el distrito o la zona.",
        "Si quieres, agrega productos y sus cantidades al carrito.",
        "Revisa el resultado a la derecha.",
      ],
      claves: ["simular", "cuánto cuesta el delivery", "costo de envío", "probar zona"],
    },
    "CLI-10": {
      queHaces:
        "Revisas los pares de clientes que podrían ser la misma persona: por mismo celular, mismo documento, mismo correo o nombre y dirección parecidos, con un puntaje. Si son la misma persona los fusionas; si no, los descartas con un motivo y el par no vuelve a aparecer.",
      acciones: [
        { boton: "«Fusionar»", hace: "Abre la fusión de ese par para elegir quién queda. Solo con permiso para fusionar clientes." },
        { boton: "«Descartar»", hace: "Marca que no son el mismo cliente. Pide un motivo de al menos 5 caracteres (por ejemplo: hermanos que comparten celular)." },
        { boton: "«Buscar en toda la base»", hace: "Revisa todos los clientes y agrega los pares nuevos que encuentre." },
        { boton: "Pestañas «Por revisar», «Resueltos» y «Todos»", hace: "Filtran los pares por estado. En los resueltos ves quién lo resolvió y la nota." },
        { boton: "«Fusiones registradas»", hace: "La tarjeta te lleva al historial de fusiones." },
      ],
      pasos: [
        "Abre la pestaña «Por revisar».",
        "Compara los dos clientes: celular, pedidos y motivo.",
        "Si son la misma persona, pulsa «Fusionar».",
        "Si no lo son, pulsa «Descartar» y escribe el motivo.",
      ],
      claves: ["duplicados", "clientes repetidos", "mismo celular", "doble registro"],
    },
    "CLI-11": {
      queHaces:
        "Juntas dos registros de la misma persona. Eliges cuál sobrevive, ves todo lo que pasará a él (pedidos, comprobantes, direcciones, saldo a favor, por cobrar, constancias de publicidad) y escribes el motivo. El otro queda inactivo como fusionado. No se puede deshacer. Abajo está el historial de fusiones.",
      acciones: [
        { boton: "«Invertir»", hace: "Cambia cuál de los dos sobrevive." },
        { boton: "«Ver ficha»", hace: "Abre la ficha de cada cliente para revisarla antes de fusionar." },
        { boton: "Motivo de la fusión", hace: "Es obligatorio, de al menos 5 caracteres. Queda en el historial." },
        { boton: "«Fusionar (no se deshace)»", hace: "Pasa todo al que sobrevive y marca al otro como fusionado. Los datos que le falten al sobreviviente (correo, documento, celular alterno) se completan con los del otro. Ninguno de los dos puede estar ya fusionado." },
        { boton: "Historial de fusiones", hace: "Lista las fusiones con fecha, quién la hizo, quién sobrevive, qué se movió y el motivo. Puedes buscar por nombre o motivo." },
      ],
      pasos: [
        "Llega desde Duplicados con «Fusionar», o desde el aviso de la ficha del cliente.",
        "Revisa los dos lados y usa «Invertir» si debe quedar el otro.",
        "Revisa la lista de lo que pasará al que sobrevive.",
        "Escribe el motivo y pulsa «Fusionar (no se deshace)».",
      ],
      dudas: [
        { pregunta: "¿Puedo deshacer una fusión?", respuesta: "No. Por eso revisa bien antes. El cliente fusionado no puede volver a activarse." },
      ],
      claves: ["fusionar", "juntar clientes", "unir clientes", "historial de fusiones"],
    },
    "CLI-12": {
      queHaces:
        "Traes clientes de la agenda de WhatsApp, de la web u otra fuente. Primero el sistema revisa todo: pasa los celulares a formato internacional, marca los errores y los posibles duplicados con la base o dentro del mismo archivo. Nada se guarda hasta que confirmes. Las direcciones no se importan: se piden después con el enlace de ubicación.",
      acciones: [
        { boton: "«Descargar modelo en Excel»", hace: "Baja la plantilla con las columnas: nombre, celular, correo, documento y distrito." },
        { boton: "«Subir Excel o CSV»", hace: "Carga el archivo lleno. También puedes pegar las filas en el cuadro de texto. «Ver un ejemplo» llena el cuadro con filas de muestra." },
        { boton: "«Revisar»", hace: "Revisa las filas y muestra cuántas son nuevas, posibles duplicados o con error. Máximo 2000 filas por archivo." },
        { boton: "«Qué hacer» en cada fila", hace: "Elige «Crear», «Crear y marcar duplicado» u «Omitir». Las filas con error, o con un documento que ya existe, se omiten siempre." },
        { boton: "«Confirmar importación»", hace: "Crea los clientes elegidos y te lleva a la lista. Si cambias el texto después de revisar, tienes que revisarlo otra vez." },
      ],
      pasos: [
        "Descarga el modelo en Excel y llénalo, o prepara tu CSV.",
        "Elige «De dónde vienen» (agenda de WhatsApp, base de la web u otro).",
        "Sube el archivo o pega las filas, y pulsa «Revisar».",
        "Revisa las cifras y decide qué hacer con cada posible duplicado.",
        "Pulsa «Confirmar importación».",
      ],
      dudas: [
        { pregunta: "¿Por qué no se importan las direcciones?", respuesta: "Porque una dirección sin pin en el mapa no se guarda. Después de importar, envía a cada cliente el enlace de ubicación." },
      ],
      claves: ["importar", "cargar clientes", "Excel", "CSV", "agenda de WhatsApp", "migrar clientes"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Por qué el sistema exige pin y referencia en la dirección?",
      respuesta: "Para que el repartidor llegue sin llamar. La primera vez se pide el pin en el mapa y una referencia, y en las siguientes compras se reutilizan. Si el cliente no sabe explicar, envíale el enlace de ubicación.",
    },
    {
      pregunta: "¿Cómo evito crear un cliente dos veces?",
      respuesta: "Busca siempre por celular antes de crear. En «Alta rápida», si el celular ya existe, el sistema te ofrece abrir ese cliente. Si igual quedan dos, fusiónalos desde Duplicados.",
    },
    {
      pregunta: "¿Qué pasa cuando bloqueo a un cliente?",
      respuesta: "No se le confirman pedidos nuevos hasta que alguien lo desbloquee. El bloqueo pide un motivo y queda quién lo hizo y cuándo.",
    },
    {
      pregunta: "¿Cómo sale la tarifa de delivery de un pedido?",
      respuesta: "De la zona donde cae el pin de la dirección: primero se busca en los polígonos y después por distrito. La zona define la tarifa, el pedido mínimo y desde cuándo es gratis. Puedes probarlo en el Simulador de zona y tarifa.",
    },
    {
      pregunta: "¿Puedo mandar promociones a todos mis clientes?",
      respuesta: "Solo a los que aceptaron recibirlas. Esa aceptación se registra en la ficha del cliente con fecha y usuario. Los avisos de su pedido sí se envían a todos.",
    },
  ],
};
