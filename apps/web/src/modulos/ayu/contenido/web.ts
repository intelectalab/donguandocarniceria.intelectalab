// Ayuda del módulo Tienda web y Mercado Pago. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaWeb: AyudaModulo = {
  modulo: "WEB",
  resumen:
    "Aquí se une la tienda web (WooCommerce) con el sistema: el catálogo, los precios y el stock salen del sistema por marca, y cada pedido web entra una sola vez como pedido, con su cliente, su dirección y su pago de Mercado Pago verificado. Lo que no entra solo se revisa y se corrige aquí.",
  pantallas: {
    "WEB-01": {
      queHaces:
        "Ves una tarjeta por cada tienda web con su estado («Activa», «En prueba», «Por configurar» o «Desactivada»), su marca, la lista de precios, el margen de seguridad, la vendedora por defecto, qué se sincroniza y el resultado de la última prueba de conexión. Arriba tienes las cifras «Tiendas activas», «Pedidos web hoy», «Productos publicados» y «Último stock enviado». Al pulsar una tarjeta se abre la ficha de la tienda con sus conexiones de WooCommerce y Mercado Pago y su historial.",
      acciones: [
        {
          boton: "Nueva tienda",
          hace: "Abre el formulario para crear una tienda: nombre, URL (solo HTTPS), tema, marca, lista de precios del canal web, vendedora por defecto, local, margen de seguridad (de 0 % a 50 %), almacenes de stock, otras marcas que se venden en la tienda, qué se sincroniza y los conectores de WooCommerce y Mercado Pago. Solo aparece si tu rol administra tiendas.",
        },
        {
          boton: "Probar conexión",
          hace: "En la ficha de la tienda, revisa que tenga conector de WooCommerce con sus claves cargadas en Integraciones y que la tienda responda. El resultado («correcta» o «fallida») queda en la tarjeta y en el historial.",
        },
        {
          boton: "Editar",
          hace: "Abre el mismo formulario con los datos de la tienda. Si cambias el conector o la URL, hay que volver a probar la conexión.",
        },
        {
          boton: "Botones de estado («Activa», «En prueba», «Por configurar», «Desactivada»)",
          hace: "En la ficha, cambian el estado de la tienda. Piden un motivo de al menos 10 caracteres. Para pasarla a «Activa» o «En prueba» la última prueba de conexión debe ser correcta. «Desactivada» deja de sincronizar y de recibir pedidos.",
        },
        { boton: "Clic en una tarjeta", hace: "Abre la ficha de la tienda con todos sus datos, sus conexiones y su historial." },
      ],
      pasos: [
        "Pulsa «Nueva tienda» y escribe el nombre y la URL con https.",
        "Elige la marca y una lista de precios activa del canal web de esa marca.",
        "Elige el local y marca al menos un almacén de venta de ese local; de ahí sale el stock que se publica.",
        "Pon el margen de seguridad, la vendedora por defecto y marca qué se sincroniza (catálogo, precios, stock y pedidos).",
        "Elige los conectores de WooCommerce y Mercado Pago creados en Integraciones y pulsa «Guardar».",
        "En la ficha, pulsa «Probar conexión». Si sale correcta, pasa la tienda a «En prueba» o «Activa».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo activar la tienda?",
          respuesta:
            "Antes de activarla o ponerla en prueba, la prueba de conexión debe salir correcta. Revisa que la tienda tenga conector de WooCommerce, que sus claves estén cargadas en Integraciones y que el conector no esté desactivado; luego pulsa «Probar conexión».",
        },
        {
          pregunta: "¿Qué es el margen de seguridad?",
          respuesta:
            "Es el porcentaje del stock que no se ofrece en la web, para no vender lo que ya se vendió por otro canal. Con 10 %, si hay 20 disponibles se publican 18 (siempre redondeado hacia abajo).",
        },
      ],
      claves: ["alta de tienda", "WooCommerce", "configurar tienda web", "probar conexión", "activar tienda", "margen de seguridad"],
    },

    "WEB-02": {
      queHaces:
        "Ves cada SKU de la tienda web frente a la variante del catálogo a la que está vinculado, con el precio web, el stock, lo pendiente y su estado («Vinculado», «Sin vínculo» o «Error»). Un pedido web con un SKU sin vínculo no se crea, así que aquí se vincula, se publica y se crea en la web lo que falta. Arriba tienes las cifras «Vinculados», «Sin vínculo», «Con error» y «Desactualizados». Debajo de la tabla, si hay, aparece la lista de variantes del catálogo que todavía no tienen producto en la web.",
      acciones: [
        {
          boton: "Vincular SKU",
          hace: "Abre el formulario para unir un SKU de la web con una variante activa del catálogo, con una nota opcional que queda en el historial. La variante debe ser de una marca que se vende en esa tienda. Solo aparece si tu rol puede vincular productos.",
        },
        {
          boton: "Elegir tienda",
          hace: "Si tienes más de una tienda, arriba eliges cuál ver. Por defecto se muestra la primera tienda activa.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado», «Marca» (si la tienda vende varias) y «Pendiente» («Con algo pendiente» o «Al día»). El buscador encuentra por SKU, producto o variante.",
        },
        {
          boton: "Publicado en la web",
          hace: "En la ficha del SKU, el interruptor lo publica o lo retira de la tienda. Solo se publica si la variante está activa, marcada para la web en Catálogo y tiene precio en la lista de la tienda.",
        },
        {
          boton: "Desvincular / «Cambiar variante»",
          hace: "En la ficha, «Desvincular» quita el vínculo y pide un motivo de al menos 10 caracteres; los pedidos web con ese SKU quedarán con error hasta volver a vincularlo. «Cambiar variante» abre el formulario para unirlo a otra variante.",
        },
        {
          boton: "Vincular / «Crear en la web»",
          hace: "En la lista de variantes sin producto en la web: «Vincular» une la variante a un SKU que ya existe en la tienda; «Crear en la web» crea el producto en WooCommerce con su precio y el stock publicado, y lo deja vinculado. «Crear en la web» se desactiva si la variante no tiene precio en la lista.",
        },
      ],
      pasos: [
        "Elige la tienda si tienes más de una.",
        "Filtra «Estado» en «Sin vínculo» para ver los SKU de la web que no tienen variante.",
        "Pulsa el SKU y luego «Vincular»; elige la variante del catálogo y pulsa «Vincular».",
        "Si el SKU esperaba en pedidos con error, ve a la Bandeja de pedidos web y reprocesa esos pedidos.",
        "Para lo que falta en la web, usa «Crear en la web» en la lista de variantes sin producto.",
      ],
      dudas: [
        {
          pregunta: "¿Qué significan «Precio por enviar» y «Stock por enviar»?",
          respuesta:
            "Que el precio o el stock del sistema cambió y la web todavía muestra el valor anterior. Se actualiza solo en la próxima sincronización, o puedes correrla en la pantalla Sincronización.",
        },
        {
          pregunta: "¿Por qué no puedo publicar un SKU?",
          respuesta:
            "Debe estar vinculado a una variante activa, marcada para la web en Catálogo (Publicación web) y con precio vigente en la lista de precios de la tienda. Corrige eso en Catálogo y vuelve a intentarlo.",
        },
      ],
      claves: ["vincular SKU", "mapeo", "productos de la web", "publicar producto", "crear producto en WooCommerce", "SKU sin vínculo"],
    },

    "WEB-03": {
      queHaces:
        "Ves una tarjeta por tienda con lo último que corrió de cada tipo («Catálogo», «Precios», «Stock» y «Pedidos») y su resultado, y debajo la lista de todas las corridas con su tienda, origen («Programada», «Manual» o «Tras una venta»), resultado y estado («Completa», «Parcial» o «Fallida»). El stock se envía cada pocos minutos y después de cada venta; la consulta de pedidos trae los que no llegaron por aviso y reintenta los que quedaron con error.",
      acciones: [
        {
          boton: "Correr",
          hace: "En la tarjeta de la tienda, corre ahora ese tipo de sincronización y abre su detalle. Solo aparece si tu rol puede sincronizar, si la tienda está activa o en prueba y si ese tipo está marcado para sincronizarse en Tiendas.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra las corridas por «Tienda», «Tipo», «Estado» y «Origen».",
        },
        {
          boton: "Clic en una corrida",
          hace: "Abre su detalle: origen, inicio y fin, cuántos ítems salieron bien y cuántos con error, y la lista por SKU con el valor anterior y el nuevo. Puedes filtrarla por «Resultado» («Enviado», «Error» u «Omitido»).",
        },
      ],
      pasos: [
        "Mira las tarjetas de cada tienda para ver si la última corrida de cada tipo salió «Completa».",
        "Si alguna salió «Parcial» o «Fallida», haz clic en ella en la tabla.",
        "En el detalle, filtra «Resultado» en «Error» y lee qué pasó con cada SKU.",
        "Corrige la causa (por ejemplo, un SKU sin precio o mal vinculado) y pulsa «Correr» en la tarjeta de la tienda.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo el botón «Correr»?",
          respuesta:
            "Aparece solo si tu rol puede sincronizar, si la tienda está «Activa» o «En prueba» y si ese tipo está marcado en la tienda. Si dice «No se sincroniza», actívalo en la pantalla Tiendas.",
        },
        {
          pregunta: "¿Qué pasa si una corrida falla?",
          respuesta: "No se pierde nada: la siguiente corrida programada lo vuelve a intentar. Si quieres, puedes correrla a mano después de corregir la causa.",
        },
      ],
      claves: ["sincronizar", "enviar precios", "enviar stock", "actualizar la web", "corrida", "traer pedidos"],
    },

    "WEB-04": {
      queHaces:
        "Ves cada pedido que llegó de la web, por aviso de la tienda o por la consulta de respaldo, con su cliente, total, el pedido que creó, el estado del pago y su estado («Recibido», «Procesado», «Error» o «Ignorado»). Un pedido web crea su pedido una sola vez aunque la tienda lo reenvíe. Arriba tienes las cifras «Recibidos hoy», «Sin intervención» (meta 95 % del mes), «Con error» y «Sin pin». Si hay pedidos con error, un aviso rojo te deja verlos de una vez.",
      acciones: [
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Tienda» (si hay varias), «Estado», «Error», «Origen», «Pin» y «Día de llegada». El buscador encuentra por número de pedido, cliente o celular.",
        },
        {
          boton: "Ver solo los que tienen error",
          hace: "En el aviso rojo, deja la lista solo con los pedidos web que no crearon su pedido. Si tienes acceso, también puedes abrirlos en Resolver error.",
        },
        {
          boton: "Clic en un pedido",
          hace: "Si tienes acceso a Resolver error, lo abre allí con la acción para corregirlo. Si no (por ejemplo, la vendedora), abre el detalle en un panel donde puedes ver el pedido y marcar el pin de la entrega.",
        },
        {
          boton: "Simular pedido",
          hace: "Abre el simulador para mandar un pedido de prueba como si viniera de WooCommerce: eliges la tienda y la plantilla, pulsas «Generar ejemplo», ajustas el contenido y pulsas «Enviar». Puedes simular reenvíos, un aviso perdido o una firma inválida. Solo funciona con conectores de prueba y para roles que pueden sincronizar.",
        },
      ],
      pasos: [
        "Revisa las cifras de arriba: «Con error» y «Sin pin» son lo que necesita atención.",
        "Si hay pedidos con error, pulsa «Ver solo los que tienen error» en el aviso rojo.",
        "Usa el filtro «Pin» en «Solo sin pin» para ver los pedidos que esperan la ubicación del cliente.",
        "Haz clic en el pedido para ver qué falló y corregirlo.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa con un pedido web que quedó con error?",
          respuesta:
            "Se reintenta solo varias veces con la consulta de respaldo. Si sigue fallando, deja de reintentarse y se avisa a la supervisora para que lo corrija y lo reprocese a mano.",
        },
        {
          pregunta: "¿Se duplica el pedido si la tienda reenvía el aviso?",
          respuesta: "No. Cada pedido web crea su pedido una sola vez; los reenvíos se cuentan en la columna «Estado» como «reenvío» y no crean nada nuevo.",
        },
      ],
      claves: ["pedidos de la web", "bandeja web", "pedidos de WooCommerce", "pedido con error", "sin pin", "simular pedido"],
    },

    "WEB-05": {
      queHaces:
        "Ves los pedidos web que no crearon su pedido, o que lo dejaron en borrador por falta de pin, con lo que falta y los intentos. Al abrir uno ves qué falló («SKU sin mapeo», «Producto inactivo», «Celular inválido», «Dirección sin pin», «Sin precio web», «Datos incompletos» o «Error al crear el pedido») con la acción que lo arregla, los productos, los pedidos creados, los pagos de Mercado Pago, lo que llegó de la web, el historial y el cuerpo recibido.",
      acciones: [
        {
          boton: "Filtro «Ver»",
          hace: "En la lista, elige entre los pedidos «Con error» y los que están «Sin pin». El buscador encuentra por número de pedido o cliente.",
        },
        {
          boton: "Vincular",
          hace: "Si el error es un SKU sin mapeo o un producto inactivo, vincula cada SKU a una variante activa del catálogo. Si tu rol no puede vincular, verás que debes pedírselo a quien maneja el mapeo de productos.",
        },
        {
          boton: "Corregir y reprocesar",
          hace: "Si el celular es inválido, escribe el correcto (9 dígitos que empiezan con 9), confírmalo con el cliente y el pedido se reprocesa en el mismo paso.",
        },
        {
          boton: "Guardar pin",
          hace: "Marca el punto de entrega en el mapa (o escribe latitud y longitud), revisa dirección, distrito y referencia, y guarda. Si el pago ya está aprobado, el pedido se confirma; si no, queda en borrador hasta el pago.",
        },
        {
          boton: "Pedir ubicación por WhatsApp / «Usar la que envió el cliente»",
          hace: "El primero crea un enlace para que el cliente marque su ubicación y abre WhatsApp con el mensaje (si no tiene celular, el mensaje se copia). El segundo usa la ubicación que el cliente ya envió por ese enlace.",
        },
        {
          boton: "Reprocesar",
          hace: "Vuelve a intentar crear el pedido después de corregir la causa, sin duplicar nada. Solo aparece en pedidos «Recibido» o «Error» y si tu rol puede resolver.",
        },
        {
          boton: "Ignorar",
          hace: "Descarta el pedido web sin crear ningún pedido. Pide un motivo de al menos 10 caracteres y queda en la bandeja. Un pedido ignorado ya no se reprocesa.",
        },
      ],
      pasos: [
        "Abre el pedido web desde la lista o desde la Bandeja de pedidos web.",
        "Lee el aviso rojo: dice qué falló, cuántos reintentos automáticos lleva y si ya solo se resuelve a mano.",
        "Haz la corrección que se muestra: vincular el SKU, corregir el celular, marcar el pin o cargar el precio en Catálogo.",
        "Pulsa «Reprocesar» y revisa en «Pedidos creados» el pedido que se creó.",
        "Si el pedido no debe entrar (por ejemplo, una prueba o un duplicado del cliente), pulsa «Ignorar» con su motivo.",
      ],
      dudas: [
        {
          pregunta: "Corregí el error pero el pedido sigue en borrador, ¿por qué?",
          respuesta:
            "Un pedido web se confirma solo cuando tiene el pin de entrega y el pago aprobado. Si en «Pedidos creados» dice qué falta, complétalo; si el motivo es otro (por ejemplo, sin stock), está en el historial y se confirma en Pedidos.",
        },
        {
          pregunta: "¿Qué hago si el error es «Sin precio web»?",
          respuesta: "Carga el precio de ese producto en la lista de precios de la tienda, en Catálogo, y luego pulsa «Reprocesar».",
        },
      ],
      claves: ["resolver error", "reprocesar pedido", "SKU sin mapeo", "celular inválido", "marcar pin", "ignorar pedido web"],
    },

    "WEB-06": {
      queHaces:
        "Ves cada pago de Mercado Pago con su medio, monto (y neto de comisión), el cobro creado en Caja, su conciliación y su estado. Cuando Mercado Pago avisa un pago, el sistema lo verifica con Mercado Pago y, si está aprobado y el monto cuadra, registra solo el cobro en Caja y confirma el pedido. Arriba tienes las cifras «Aprobado» (con la comisión), «Pendientes», «Aprobados sin cobro» y «Por conciliar».",
      acciones: [
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Tienda» (si hay varias), «Estado» (incluye «Pendientes (todas)»), «Conciliación», «Desde» y «Hasta». El buscador encuentra por id de Mercado Pago, pedido web, cobro o correo.",
        },
        {
          boton: "Clic en una transacción",
          hace: "Abre su ficha: monto, comisión e IGV, neto, medio, pagador, fechas de aprobación y de liberación del dinero, cobro en Caja, liquidación, pedido web, pedidos, notas de crédito, historial y avisos recibidos.",
        },
        {
          boton: "Registrar cobro",
          hace: "Aparece en un pago aprobado que no tiene cobro en Caja. Se vuelve a verificar con Mercado Pago y el monto debe ser exactamente el aprobado. Necesita que el pedido ya esté creado y una cuenta de pasarela activa en Caja. Solo para roles de caja o con permiso de edición en este módulo.",
        },
        {
          boton: "Avisar por WhatsApp",
          hace: "En un pago rechazado, abre WhatsApp con un mensaje para que el cliente pague de nuevo (si no tiene celular, el mensaje se copia). El pedido queda en borrador.",
        },
        {
          boton: "Conciliar en Caja",
          hace: "Te lleva a Caja para conciliar los pagos con la liquidación de Mercado Pago. Solo aparece si tienes acceso a Caja.",
        },
        {
          boton: "Simular pago",
          hace: "Manda una notificación de pago de prueba (aprobado, pendiente, en revisión, rechazado, reembolsado o contracargo) para un pedido web. Solo funciona con conectores de prueba y para roles que pueden sincronizar.",
        },
      ],
      pasos: [
        "Revisa la cifra «Aprobados sin cobro»; si es mayor que cero, filtra y abre esas transacciones.",
        "En la ficha, revisa que el pedido web ya esté creado y pulsa «Registrar cobro» con el monto aprobado.",
        "Para los pagos rechazados, abre la ficha y pulsa «Avisar por WhatsApp».",
        "Para los liberados por conciliar, pulsa «Conciliar en Caja».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si el cliente pide un reembolso o hay un contracargo?",
          respuesta:
            "Al llegar el aviso, el cobro en Caja se revierte solo, se avisa a administración y se deja preparada la nota de crédito. La nota se emite en Facturación con «Emitir en Facturación».",
        },
        {
          pregunta: "¿Por qué no puedo registrar el cobro?",
          respuesta:
            "Solo se registra un pago aprobado, verificado con Mercado Pago y por el mismo monto. Además, el pedido web ya debe estar creado y debe existir una cuenta de pasarela activa en Caja. Si el pedido aún no se crea, el cobro se registra solo apenas se cree.",
        },
      ],
      claves: ["Mercado Pago", "pagos web", "pasarela", "cobro web", "comisión", "reembolso", "contracargo"],
    },

    "WEB-07": {
      queHaces:
        "Ves cada aviso que mandaron WooCommerce y Mercado Pago tal como llegó: proveedor, referencia, conector (con la marca «Prueba» si es de prueba), resultado y estado («Recibido», «Procesado», «Fallido», «Rechazado» o «Ignorado»). Cada aviso se guarda, se valida su firma y se descarta si es repetido. Arriba tienes las cifras «Recibidos hoy», «Fallidos», «Rechazados» y «Repetidos». Es una pantalla de consulta y diagnóstico.",
      acciones: [
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Proveedor», «Estado» y «Día». El buscador encuentra por clave del evento o referencia.",
        },
        {
          boton: "Clic en un evento",
          hace: "Abre su detalle: el error o el resultado, el conector, cuánto tardó la respuesta al proveedor, cuándo se procesó, los intentos, los repetidos, el pedido web y el pago relacionados, las cabeceras y el cuerpo recibido.",
        },
        {
          boton: "Reprocesar",
          hace: "Vuelve a procesar un aviso «Fallido» sin duplicar nada. Solo aparece en eventos fallidos y si tu rol puede reprocesar avisos.",
        },
      ],
      pasos: [
        "Filtra «Estado» en «Fallido» o «Rechazado».",
        "Abre el evento y lee el error.",
        "Si fue fallido, corrige la causa y pulsa «Reprocesar».",
        "Desde el detalle puedes ir al pedido web o al pago relacionado.",
      ],
      dudas: [
        {
          pregunta: "¿Qué significa «Rechazado»?",
          respuesta:
            "Que el aviso llegó con una firma inválida o sin clave secreta configurada, así que no se procesó. Revisa en la pantalla Conexión con las tiendas que el webhook de WooCommerce use la clave secreta correcta.",
        },
      ],
      claves: ["webhook", "avisos de la tienda", "notificaciones de Mercado Pago", "evento fallido", "firma inválida"],
    },

    "WEB-08": {
      queHaces:
        "Ves, por SKU, cuánto se ofrece en la web y de dónde sale: saldo, disponible (después de restar lo reservado y lo no usable), lo publicado, el último envío y la situación («Agotado», «Por enviar» o «Al día»). Lo publicado es el disponible menos el margen de seguridad, redondeado hacia abajo; solo cuentan los almacenes de la tienda y los lotes usables (no vencidos ni en cuarentena). Arriba tienes las cifras «SKU publicados», «Agotados», «Con stock no usable» y «Por enviar».",
      acciones: [
        {
          boton: "Enviar stock ahora",
          hace: "Corre ya el envío de stock de la tienda y te deja un enlace para ver el detalle en Sincronización. Solo aparece si tu rol puede sincronizar, la tienda está activa o en prueba y tiene el stock marcado para sincronizarse.",
        },
        {
          boton: "Elegir tienda",
          hace: "Si tienes más de una tienda, arriba eliges cuál ver.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Situación» y «Marca» (si la tienda vende varias). El buscador encuentra por SKU o producto.",
        },
        {
          boton: "Clic en un SKU",
          hace: "Abre el cálculo completo: saldo, reservado, no usable, disponible, margen y lo que muestra la web ahora, y la lista de lotes con su almacén, vencimiento, reservado y si es usable o por qué no.",
        },
      ],
      pasos: [
        "Elige la tienda si tienes más de una.",
        "Filtra «Situación» en «Por enviar» para ver lo que la web aún no tiene actualizado.",
        "Haz clic en un SKU para ver de qué lotes sale su stock.",
        "Si quieres actualizar la web sin esperar, pulsa «Enviar stock ahora».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué la web muestra menos de lo que hay en el almacén?",
          respuesta:
            "Porque se resta lo reservado por pedidos, los lotes vencidos o bloqueados y el margen de seguridad de la tienda. Abre el SKU para ver el cálculo paso a paso.",
        },
        {
          pregunta: "Aparece un aviso de que el stock no se sincroniza, ¿qué hago?",
          respuesta: "Activa «Stock» en la pantalla Tiendas. Mientras tanto la web conserva el último stock enviado.",
        },
      ],
      claves: ["stock web", "stock publicado", "agotado en la web", "enviar stock", "lotes", "disponible"],
    },

    "WEB-09": {
      queHaces:
        "Conectas cada tienda WooCommerce con su API REST. Ves la tabla «Tiendas» con su marca, el estado de la conexión («Conectada», «De prueba», «Sin conectar», «Faltan las claves», «Desconectada» o «Con error»), el webhook (con o sin clave y su último aviso), la última revisión de pedidos y los pedidos recibidos; la tabla «Últimos pedidos recibidos»; y una guía «Cómo conectar una tienda WooCommerce». Los pedidos llegan al instante por webhook y una revisión cada 10 minutos recoge los que se pierdan.",
      acciones: [
        {
          boton: "Conectar / «Datos»",
          hace: "Abre el formulario con la dirección de la tienda (con https y publicada en internet), la consumer key, el consumer secret y, opcional, la clave secreta de los webhooks. Al pulsar «Probar y guardar» se prueba la conexión antes de guardar; si la tienda no responde, no se guarda nada. Las claves se guardan cifradas y no se vuelven a mostrar. En una tienda ya conectada, deja las claves vacías para conservar las guardadas.",
        },
        {
          boton: "Copiar",
          hace: "Al conectar, se muestran la dirección del webhook y su clave secreta para crearlos en WooCommerce. Cópialas en ese momento: la clave secreta no se vuelve a mostrar.",
        },
        {
          boton: "Traer pedidos",
          hace: "Corre ahora la revisión de pedidos de la tienda, la misma que corre cada 10 minutos. Los pedidos entran a la Bandeja de pedidos web.",
        },
        {
          boton: "Traer productos",
          hace: "Lee el catálogo de la tienda y vincula por SKU sus productos con tus variantes activas. Lo que no coincide queda en Mapeo de productos para vincularlo a mano; lo ya vinculado no se toca.",
        },
        {
          boton: "Desconectar",
          hace: "Pide un motivo de al menos 10 caracteres. Los pedidos dejan de entrar, el stock deja de enviarse y las claves guardadas se revocan hasta que la conectes de nuevo.",
        },
        {
          boton: "Filtros de las tablas",
          hace: "En «Tiendas», busca por tienda, dirección o marca y filtra por «Conexión». En «Últimos pedidos recibidos», busca por pedido, cliente o tienda y filtra por «Tienda» y «Estado».",
        },
      ],
      pasos: [
        "Crea primero la tienda en la pantalla Tiendas (marca, lista de precios web y almacenes).",
        "En WordPress, crea una clave de la API REST de WooCommerce con permisos de lectura y escritura y copia la consumer key y el consumer secret.",
        "Aquí, pulsa «Conectar», pega las dos claves y pulsa «Probar y guardar».",
        "Copia la dirección del webhook y su clave secreta que te muestra el sistema.",
        "En WordPress, crea dos webhooks activos, «Pedido creado» y «Pedido actualizado», con esa dirección y esa clave.",
        "Pulsa «Traer productos» y vincula a mano en Mapeo de productos lo que no coincidió.",
      ],
      dudas: [
        {
          pregunta: "Perdí la clave secreta del webhook, ¿qué hago?",
          respuesta:
            "No se vuelve a mostrar. Pulsa «Datos», escribe una clave secreta nueva de al menos 12 caracteres, pulsa «Probar y guardar» y actualízala en los dos webhooks de WooCommerce.",
        },
        {
          pregunta: "¿Por qué no se guardaron mis claves?",
          respuesta:
            "Antes de guardar, el sistema prueba la conexión con la tienda. Si la tienda no responde, si las claves no son las de su API REST o si la dirección no está publicada en internet, no se guarda nada y verás el motivo.",
        },
      ],
      claves: ["conectar WooCommerce", "API REST", "claves de la tienda", "webhook", "traer productos", "desconectar tienda"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cómo entra un pedido de la web al sistema?",
      respuesta:
        "La tienda avisa al instante y, si el aviso se pierde, una revisión periódica lo recoge. El pedido entra a la Bandeja de pedidos web, se traducen sus productos por SKU y se crea el pedido una sola vez, con su cliente y su dirección. Se confirma cuando tiene el pin de entrega y el pago de Mercado Pago aprobado.",
    },
    {
      pregunta: "¿Cada cuánto se actualiza el stock de la web?",
      respuesta:
        "Se envía cada pocos minutos y también después de cada venta. Si no quieres esperar, usa «Enviar stock ahora» en Stock publicado o «Correr» en Sincronización.",
    },
    {
      pregunta: "Un pedido web no se creó, ¿dónde lo veo?",
      respuesta:
        "En la Bandeja de pedidos web, con estado «Error». Ábrelo para ver qué falló (por ejemplo, un SKU sin vincular o un celular inválido), corrígelo y pulsa «Reprocesar». No se duplica.",
    },
    {
      pregunta: "¿Cómo se registra el pago de Mercado Pago en Caja?",
      respuesta:
        "Solo, cuando Mercado Pago avisa un pago aprobado y el monto cuadra con lo verificado. Si un pago aprobado quedó sin cobro, regístralo a mano desde Pagos de la pasarela con «Registrar cobro».",
    },
    {
      pregunta: "¿Puedo probar sin vender de verdad?",
      respuesta:
        "Sí. Con una tienda que usa conectores de prueba, usa «Simular pedido» en la Bandeja de pedidos web y «Simular pago» en Pagos de la pasarela. Nada sale a internet.",
    },
  ],
};
