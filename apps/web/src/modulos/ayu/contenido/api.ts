// Ayuda del módulo API pública y webhooks. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona (los alcances y eventos sí, porque se escriben en la integración).
import type { AyudaModulo } from "../tipos";

export const ayudaApi: AyudaModulo = {
  modulo: "API",
  resumen:
    "Aquí conectas GestionCarnica con otros sistemas sin pedir desarrollos: creas claves para que un ERP, una tienda online o el contador lean y escriban datos por la API, y destinos de webhooks para recibir avisos firmados cuando pasa algo. También tienes la documentación, un entorno de pruebas y el uso de cada clave.",
  pantallas: {
    "API-01": {
      queHaces:
        "Ves todas las claves de API de tu empresa. Arriba tienes las cifras: claves activas de un total (cuántas de producción y cuántas de pruebas), las que vencen en 15 días con sus nombres, revocadas, vencidas (responden 401), llamadas de hoy contra el límite del día y el porcentaje de llamadas rechazadas por límite en los últimos 30 días. La tabla muestra nombre (y cliente vinculado, si tiene), entorno (Producción o Pruebas), prefijo, alcances (los de escritura resaltados), marcas, vencimiento con los días que faltan, último uso con su IP y estado. Tiene buscador por nombre, prefijo, cliente o descripción y filtros por entorno, estado, escritura (con alcances de escritura o solo lectura) y alcance. Los sistemas llaman a /api/publica/v1 con la cabecera Authorization: Bearer y la clave.",
      acciones: [
        { boton: "«Crear clave»", hace: "Abre el formulario de una clave nueva. Solo aparece para el administrador del sistema y la gerencia." },
        { boton: "«Revocar»", hace: "En una clave activa, la deja sin efecto de inmediato: la siguiente llamada responde 401. Pide un motivo de al menos 10 caracteres y no tiene vuelta. Solo administrador del sistema y gerencia." },
        { boton: "Tarjetas de cifras", hace: "«Vencen en 15 días», «Revocadas» y «Vencidas» filtran la tabla; «Llamadas de hoy» y «Rechazadas por límite» abren Uso de la API." },
        { boton: "Clic en una clave", hace: "Abre el detalle de la clave." },
      ],
      pasos: [
        "Revisa las cifras, sobre todo las claves que vencen en 15 días.",
        "Filtra por entorno, estado o alcance si tienes muchas.",
        "Haz clic en una clave para ver su uso y sus datos.",
        "Si una clave ya no se usa o se filtró, pulsa «Revocar» y escribe el motivo.",
      ],
      dudas: [
        { pregunta: "¿Puedo ver aquí la clave completa?", respuesta: "No. Solo se guarda el prefijo y una huella del secreto. La clave completa se ve una sola vez, al crearla." },
      ],
      claves: ["claves de API", "API key", "token", "integraciones", "revocar clave", "conectar sistema"],
    },

    "API-02": {
      queHaces:
        "Creas una clave nueva. En «Datos de la clave» escribes el nombre (quién la usa y para qué, mínimo 3 caracteres), eliges el entorno (Producción, prefijo ak_live_, o Pruebas, prefijo ak_test_), el vencimiento (por defecto 180 días y como máximo 365), un cliente vinculado opcional (buscador por nombre o RUC), el canal que define la lista de precios, las IP permitidas (separadas por coma, hasta 20 IP o rangos; vacío es cualquier IP) y una descripción. En «Alcances» marcas lo que la clave puede hacer, agrupado por módulo, con los de escritura marcados como «Escritura» (por ejemplo orders:read, orders:write, customers:read, stock:read o webhooks:write). En «Marcas» eliges cuáles ve; sin marcar, todas. El «Resumen» de la derecha muestra el formato del prefijo, cuándo vence, los alcances y las marcas elegidas.",
      acciones: [
        { boton: "«Crear clave»", hace: "Crea la clave y abre la ventana «Copia tu clave ahora» con la clave completa: el prefijo (ak_live_ o ak_test_ más 8 caracteres) y un secreto de 40 caracteres. Es la única vez que se ve: el sistema guarda solo el prefijo y una huella del secreto. Se activa con nombre, al menos un alcance y un vencimiento válido. Solo administrador del sistema y gerencia." },
        { boton: "«Copiar clave»", hace: "Copia la clave completa al portapapeles. Si no se puede, selecciónala y cópiala a mano." },
        { boton: "«Ya la guardé»", hace: "Cierra la ventana y abre el detalle de la clave. La ventana no se cierra tocando fuera de ella, para que no pierdas el secreto." },
      ],
      pasos: [
        "Escribe un nombre que diga quién usará la clave.",
        "Elige Producción o Pruebas y la fecha de vencimiento.",
        "Si la usará un cliente empresarial, búscalo en «Cliente vinculado»: solo verá y creará sus propios pedidos.",
        "Marca solo los alcances que necesita y, si corresponde, las marcas.",
        "Si sabes desde qué IP llamará, escríbelas en «IP permitidas».",
        "Pulsa «Crear clave», cópiala y guárdala en el gestor de secretos del otro sistema antes de pulsar «Ya la guardé».",
      ],
      dudas: [
        { pregunta: "Perdí la clave, ¿cómo la recupero?", respuesta: "No se puede: nadie puede volver a verla. Revoca esa clave y crea otra." },
        { pregunta: "¿Qué hace una clave de pruebas?", respuesta: "Funciona solo con los datos de prueba del sandbox: no lee ni escribe los datos reales, y sus comprobantes y mensajes son simulados." },
      ],
      claves: ["crear clave", "nueva clave de API", "secreto", "alcances", "IP permitidas", "vencimiento de clave", "ak_live"],
    },

    "API-03": {
      queHaces:
        "Ves el detalle de una clave. Arriba: prefijo, entorno, fecha de creación y quién la creó, nombre y estado, con avisos si está revocada (cuándo, por quién y motivo), vencida o vence en 15 días o menos. «Datos» muestra prefijo, secreto (no se muestra; solo el inicio de su huella), vencimiento, marcas, cliente vinculado, canal de pedidos y precios, IP permitidas, último uso con IP y descripción. «Alcances» lista todo el catálogo con «Sí» o «No». Las cifras de 30 días muestran llamadas (y promedio por día con uso), rechazadas por límite, errores 4xx y 5xx y pedidos creados con la clave. Hay un gráfico de uso por día (correctas, errores 4xx, rechazadas por límite y errores 5xx) y la tabla de las últimas llamadas con fecha, llamada, código HTTP, código de error, tiempo e IP, con buscador.",
      acciones: [
        { boton: "«Editar»", hace: "Cambia el nombre, las IP permitidas, la descripción y adelanta el vencimiento (nunca lo extiende). El secreto, el prefijo, el entorno, los alcances, las marcas y el cliente no cambian: para eso se crea otra clave. Solo en claves activas, con administrador del sistema o gerencia." },
        { boton: "«Revocar»", hace: "Deja la clave sin efecto de inmediato, con motivo de al menos 10 caracteres. No se reactiva." },
        { boton: "«Probar esta clave»", hace: "Consola para llamar a la API con esta clave, sin pegar el secreto. Si la clave es de producción, solo quien administra las claves la prueba así, y solo para leer. Cada llamada cuenta en su uso y en el límite del día." },
        { boton: "«Claves»", hace: "Vuelve a la lista." },
      ],
      pasos: [
        "Revisa los avisos de arriba: si vence pronto, crea la clave de reemplazo y pásala al otro sistema antes de la fecha.",
        "Mira el gráfico y las últimas llamadas para ver si el sistema conectado tiene errores.",
        "Si necesitas cambiar el nombre o las IP, pulsa «Editar».",
        "Si la clave ya no se usa, pulsa «Revocar».",
      ],
      dudas: [
        { pregunta: "¿Cómo amplío los alcances de una clave?", respuesta: "No se puede editar. Crea una clave nueva con los alcances correctos, cámbiala en el otro sistema y revoca la anterior." },
      ],
      claves: ["detalle de clave", "uso de la clave", "editar clave", "últimas llamadas", "errores de la API", "probar clave"],
    },

    "API-04": {
      queHaces:
        "Ves los destinos de webhooks: las direcciones https que reciben los eventos firmados de tu empresa. Las cifras muestran destinos activos de un total, desactivados o pausados (y cuántos por racha de fallos), porcentaje de entregas a la primera en 30 días y entregas en cola muerta sin reenviar. La tabla muestra nombre y URL, eventos suscritos, entorno, racha de fallos contra el límite (50), última entrega con «OK» o «Falló», cantidad de entregas y estado (Activo, Pausado o Desactivado). Tiene buscador por nombre o URL y filtros por estado y entorno. Los destinos de producción reciben las entregas de verdad: un POST https firmado, sin seguir redirecciones, y bloqueado si la dirección resuelve a una red privada. Los destinos de pruebas (y los receptores de ejemplo de la demostración) siguen simulados: su respuesta sale del «Comportamiento del receptor (demostración)» de cada destino.",
      acciones: [
        { boton: "«Nuevo destino»", hace: "Abre el formulario de un destino nuevo. Solo con permiso para gestionar webhooks (administrador del sistema)." },
        { boton: "«Ver»", hace: "Abre el detalle: URL, IP resuelta al enviar (en producción, la IP a la que se envió la última vez; con aviso si es de red privada y se bloqueará), entorno, estado, eventos, marcas, cliente, secreto de firma (versión y últimos 4 caracteres), racha de fallos, comportamiento de demostración y últimas entregas." },
        { boton: "«Pausar», «Reanudar» y «Reactivar con motivo»", hace: "Pausar deja las entregas pendientes. Reanudar vuelve a activarlo y procesa lo pendiente. Un destino desactivado por fallos se reactiva explicando qué se corrigió (mínimo 10 caracteres). Solo con permiso para gestionar webhooks." },
        { boton: "«Probar» o «Enviar prueba»", hace: "Envía el evento webhook.test firmado a un destino activo y muestra si se entregó; si falla, queda programado su reintento." },
        { boton: "«Procesar reintentos vencidos»", hace: "Hace ahora los intentos cuya hora ya pasó (el sistema también los procesa solo cada minuto). Solo aparece con permiso para reenviar o gestionar webhooks." },
        { boton: "«Editar» y «Ver entregas»", hace: "Abren el formulario del destino o sus entregas." },
      ],
      pasos: [
        "Revisa la cifra de cola muerta y los destinos desactivados.",
        "Pulsa «Ver» en un destino para revisar su racha de fallos y sus últimas entregas.",
        "Si el receptor estaba caído y ya se corrigió, pulsa «Reactivar con motivo».",
        "Pulsa «Enviar prueba» para confirmar que vuelve a recibir.",
      ],
      dudas: [
        { pregunta: "¿Las entregas llegan de verdad al otro sistema?", respuesta: "Sí, las de los destinos de producción: salen como un POST https firmado. No siguen redirecciones y se bloquean si la dirección apunta a una red privada. Las de los destinos de pruebas siguen simuladas y no salen por internet." },
        { pregunta: "¿Por qué se desactivó solo un destino?", respuesta: "Porque acumuló 50 intentos fallidos seguidos. Una entrega correcta reinicia la racha. El administrador del sistema recibe un aviso cuando pasa." },
      ],
      claves: ["webhooks", "destinos", "receptor", "notificaciones a otro sistema", "pausar webhook", "cola muerta", "racha de fallos"],
    },

    "API-05": {
      queHaces:
        "Creas o editas un destino de webhook. En «Datos del destino» escribes el nombre, eliges el entorno (Producción o Pruebas; no cambia después de crear), la URL del receptor (debajo ves al instante si es válida y a qué IP resuelve hoy, con el DNS real; si no resuelve a ninguna, te avisa que revises el dominio), si solo recibe eventos de un cliente, el comportamiento del receptor de demostración (responde 200 al instante, falla el primer intento, caído, tarda más de 10 s o responde 500; solo se usa en los destinos simulados, no en los de producción) y una descripción. En «Eventos suscritos» marcas los eventos vigentes del catálogo, con su módulo, descripción, alcance y aviso si el módulo está apagado. En «Marcas» eliges de cuáles recibe; sin marcar, todas. Al editar, a la derecha ves el «Secreto de firma» (versión, últimos 4 caracteres y hasta cuándo firma el anterior) y el «Envío de prueba».",
      acciones: [
        { boton: "«Crear destino»", hace: "Crea el destino y muestra su secreto de firma (empieza con whsec_) una sola vez, para que lo configures en el receptor. Exige nombre y al menos un evento. La URL debe ser https y pública: se rechazan localhost, nombres locales y direcciones IP privadas. Solo con permiso para gestionar webhooks." },
        { boton: "«Guardar cambios»", hace: "Guarda nombre, URL, eventos, marcas, cliente, comportamiento y descripción. No cambia el secreto." },
        { boton: "«Rotar secreto»", hace: "Genera un secreto nuevo y lo muestra una sola vez. Durante 24 horas cada entrega lleva dos firmas v1 (la nueva y la anterior) para que actualices el receptor sin perder eventos." },
        { boton: "«Enviar prueba»", hace: "Envía el evento webhook.test firmado y registra la respuesta. Solo con el destino activo." },
        { boton: "«Copiar secreto» y «Listo»", hace: "Copian el secreto y cierran la ventana. Después ya no se puede volver a ver: solo rotarlo." },
      ],
      pasos: [
        "Escribe el nombre y la URL https del receptor y revisa el aviso de validación.",
        "Elige el entorno y marca los eventos que el otro sistema necesita.",
        "Si corresponde, limita por marca o por cliente.",
        "Pulsa «Crear destino», copia el secreto y configúralo en el receptor.",
        "Pulsa «Enviar prueba» y revisa que se entregue.",
      ],
      dudas: [
        { pregunta: "¿Cómo se firma cada entrega?", respuesta: "Con la cabecera GestionCarnica-Signature: t=<segundos Unix>, v1=<HMAC-SHA256 en hexadecimal de «t.cuerpo» con el secreto del destino>. El receptor calcula lo mismo con el cuerpo crudo, acepta si alguna v1 coincide y rechaza firmas con más de 300 segundos de antigüedad." },
        { pregunta: "La URL es válida pero dice que se bloqueará, ¿por qué?", respuesta: "Porque el nombre resuelve hoy, con el DNS real, a una IP de red privada. Cada envío vuelve a revisar la IP y, si es privada, el intento se bloquea antes de salir." },
      ],
      claves: ["crear webhook", "URL del receptor", "secreto de firma", "rotar secreto", "eventos suscritos", "whsec", "firma HMAC"],
    },

    "API-06": {
      queHaces:
        "Ves el historial de entregas de webhooks. Las cifras muestran pendientes, reintentando, entregadas, cola muerta (y cuántas sin reenviar) y porcentaje de entregas a la primera en 30 días. La tabla muestra el número de entrega (y si es reenvío de otra o una prueba), cuándo se creó, destino, evento con su identificador, intentos de un máximo de 8, última respuesta (código HTTP y error), siguiente intento o cuándo se entregó o reenvió, y estado (Pendiente, Reintentando, Entregado o Cola muerta). Tiene buscador por número, identificador del evento, evento o destino y filtros por estado, destino, evento y fecha. Los reintentos esperan 1, 5, 30, 120, 360, 720 y 1440 minutos; al octavo intento fallido la entrega pasa a la cola muerta.",
      acciones: [
        { boton: "«Procesar vencidas ahora»", hace: "Hace los intentos cuya hora ya llegó, del destino filtrado o de todos. El sistema también lo hace solo cada minuto." },
        { boton: "«Adelantar al siguiente reintento»", hace: "Hace de inmediato un intento más de cada entrega pendiente, aunque su hora no haya llegado. Ambos botones solo aparecen con permiso para reenviar o gestionar webhooks." },
        { boton: "Clic en el número de entrega", hace: "Abre el detalle de la entrega." },
      ],
      pasos: [
        "Filtra por «Cola muerta» para ver lo que no llegó.",
        "Filtra por destino o evento si buscas algo puntual.",
        "Abre la entrega para ver sus intentos y reenviarla si hace falta.",
      ],
      claves: ["entregas", "historial de webhooks", "reintentos", "cola muerta", "eventos enviados", "fallos de entrega"],
    },

    "API-07": {
      queHaces:
        "Ves todo sobre una entrega de webhook. Arriba, si está en cola muerta, desde cuándo y tras cuántos intentos (o a qué entrega se reenvió); si es un reenvío, de cuál viene (mismo identificador de evento: el receptor debe descartar duplicados por event_id). Las cifras muestran estado, intentos de un máximo, horas entre el primer y el último intento y el siguiente intento. «Cuerpo enviado» muestra el contenido tal cual se envió. «Cabeceras y firma» muestra las cabeceras con GestionCarnica-Signature y explica cómo se calcula v1. La tabla de intentos (registro que no se modifica) muestra número, fecha, código, tiempo, respuesta recortada o error, espera hasta el siguiente e IP destino.",
      acciones: [
        { boton: "«Copiar cuerpo crudo»", hace: "Copia el cuerpo exacto que se firmó, para probar la verificación en el receptor." },
        { boton: "«Verificar como el receptor»", hace: "Muestra si la firma sería válida recibida a los 30 segundos del envío y si se recibiera recién ahora (con más de 300 segundos se rechaza)." },
        { boton: "«Intentar ahora»", hace: "En una entrega pendiente o reintentando, hace un intento inmediato. Solo con permiso para gestionar webhooks." },
        { boton: "«Reenviar»", hace: "En una entrega entregada o en cola muerta, crea una entrega nueva del mismo evento y la intenta enseguida. No se puede si el destino está desactivado. Solo con permiso para reenviar o gestionar webhooks." },
      ],
      pasos: [
        "Revisa el estado y la tabla de intentos para ver qué respondió el receptor.",
        "Si el error era del receptor y ya se corrigió, pulsa «Reenviar».",
        "Si la firma no le cuadra al receptor, copia el cuerpo crudo y usa «Verificar como el receptor».",
      ],
      dudas: [
        { pregunta: "¿Por qué al receptor no le cuadra la firma?", respuesta: "Casi siempre porque calcula el HMAC sobre el cuerpo ya convertido y no sobre el cuerpo crudo, porque usa el secreto anterior o porque su reloj está desfasado más de 300 segundos." },
      ],
      claves: ["detalle de entrega", "reenviar webhook", "cabeceras", "verificar firma", "intentos", "cuerpo enviado"],
    },

    "API-08": {
      queHaces:
        "Consultas la documentación de la API. Arriba ves la dirección base de producción y la del sandbox, cómo autenticarse (Authorization: Bearer ak_live_xxxxxxxx_secreto) y la regla de versiones: agregar campos no rompe compatibilidad y una versión nueva se anuncia con meses de aviso. A la derecha, la lista de operaciones agrupadas por alcance; al elegir una ves su método y ruta, el alcance requerido, si exige Idempotency-Key, los parámetros, un ejemplo de petición y la respuesta ejecutada en el sandbox. También hay una tabla de códigos de error (HTTP, código y cuándo ocurre) con un ejemplo de cuerpo de error, la guía de firma de webhooks con una calculadora (secreto, marca de tiempo y cuerpo crudo dan el mensaje firmado, v1 y la cabecera) y ejemplos de verificación en Node.js y PHP, y una consola de prueba.",
      acciones: [
        { boton: "«Descargar openapi.json»", hace: "Descarga la especificación OpenAPI 3.0.3 de la API." },
        { boton: "Calculadora de firma", hace: "Calcula la firma de ejemplo con los datos que escribas, para comparar con tu receptor." },
        { boton: "«Enviar llamada» y «Repetir la misma llamada»", hace: "La consola llama a la API con la clave elegida de la lista (sin escribir su secreto) o con una clave completa pegada. Una clave de producción elegida de la lista solo la usa quien administra las claves, y solo para leer: para escribir en producción pega la clave completa. Con claves de pruebas puedes simular la IP de origen; en producción se usa tu IP real. En escrituras puedes poner la Idempotency-Key: repetirla devuelve la respuesta guardada sin duplicar. Muestra código, tiempo, cabeceras, el equivalente en curl y el cuerpo. Las llamadas cuentan en el uso, y una escritura con clave de producción crea datos reales." },
      ],
      pasos: [
        "Elige una operación en la lista de la derecha y lee su alcance y parámetros.",
        "Revisa el ejemplo de respuesta.",
        "Si vas a recibir webhooks, copia el ejemplo de verificación en tu lenguaje.",
        "Prueba la operación en la consola, mejor con una clave de pruebas.",
        "Descarga el openapi.json para el equipo que hará la integración.",
      ],
      dudas: [
        { pregunta: "¿Qué es la Idempotency-Key?", respuesta: "Un texto único que el otro sistema envía en cada escritura (crear pedido, crear cliente, emitir comprobante). Si repite la llamada con la misma clave y el mismo cuerpo, recibe la misma respuesta sin duplicar; con otro cuerpo recibe 409. Sin ella, la escritura se rechaza." },
      ],
      claves: ["documentación", "OpenAPI", "consola de prueba", "códigos de error", "firma de webhooks", "Idempotency-Key", "curl"],
    },

    "API-09": {
      queHaces:
        "Ves el sandbox: el entorno de pruebas donde operan las claves de pruebas (ak_test_) con datos de demostración, sin tocar los reales. Las cifras muestran el estado y la empresa de pruebas emparejada, el último reinicio (cuántos y por quién), el próximo reinicio automático (cada 30 días) y las claves de prueba activas. «Proveedores del sandbox» explica que los comprobantes van a un OSE de prueba que acepta al instante y nunca llega a SUNAT, que la mensajería y los pagos son simulados, la dirección del sandbox y cuántos datos de demostración hay. «Claves de prueba» lista nombre, prefijo, vencimiento y estado. Las pestañas muestran pedidos (número, fecha, cliente, referencia externa, total, clave y estado), comprobantes, mensajes simulados y clientes y productos de prueba (SKU, precio y stock). Abajo hay una consola fija en pruebas.",
      acciones: [
        { boton: "«Reiniciar sandbox»", hace: "Borra los pedidos, comprobantes y clientes creados en pruebas y restaura los datos de demostración. Las claves de prueba siguen vigentes. Solo con permiso para reiniciar el sandbox o gestionar claves." },
        { boton: "«Crear clave de prueba»", hace: "Abre Crear clave; elige el entorno Pruebas." },
        { boton: "Consola «Probar en el sandbox»", hace: "Llama a la API solo con claves de pruebas y trae un pedido de ejemplo listo para enviar." },
      ],
      pasos: [
        "Si no tienes clave de prueba, pulsa «Crear clave de prueba» y elige Pruebas.",
        "Revisa los clientes y productos de prueba para armar tus llamadas.",
        "Prueba crear un pedido en la consola y míralo en la pestaña «Pedidos».",
        "Cuando termines, pulsa «Reiniciar sandbox» si quieres dejarlo limpio.",
      ],
      claves: ["sandbox", "pruebas", "entorno de pruebas", "clave de prueba", "reiniciar sandbox", "datos de demostración"],
    },

    "API-10": {
      queHaces:
        "Ves cuánto usa la API cada sistema conectado. Las cifras muestran llamadas de hoy contra el límite del día, llamadas del período, el día con más llamadas, errores 4xx (sin contar los rechazos por límite), errores 5xx y el porcentaje rechazado por límite. Si hoy ya va el 80 % del límite, aparece un aviso. Un recuadro indica el límite del día y la ráfaga por minuto por clave. El gráfico «Llamadas por día» se filtra por entorno, clave y fechas. «Producción frente al límite» dibuja las llamadas aceptadas contra la línea del límite, y «Plan» dice de dónde sale el límite (tu plan, un parámetro o sin límite), cuántas llamadas por día y qué pasa al superarlo. Hay tres tablas con buscador: por clave (llamadas, errores, rechazadas y último día con uso), detalle por día y clave, y operaciones más usadas.",
      acciones: [
        { boton: "Filtros de entorno, clave, desde y hasta", hace: "Cambian el período y lo que se cuenta en cifras, gráfico y tablas." },
        { boton: "«Parámetros»", hace: "Enlace para cambiar el límite y la ráfaga; solo aparece si tu rol puede editar parámetros." },
        { boton: "Clic en una clave", hace: "Abre el detalle de esa clave." },
      ],
      pasos: [
        "Revisa las llamadas de hoy contra el límite.",
        "Mira qué clave tiene más errores o rechazos en la tabla «Por clave».",
        "Filtra por clave y fechas para ver su comportamiento por día.",
        "Si se rechazan muchas llamadas, pide al otro sistema que reparta sus llamadas o amplía el límite.",
      ],
      dudas: [
        { pregunta: "¿Qué pasa al llegar al límite?", respuesta: "Las llamadas responden 429 con la cabecera Retry-After: hasta la medianoche si es el límite del día, o unos segundos si es la ráfaga por minuto de la clave. Las rechazadas por límite no consumen el límite del día." },
      ],
      claves: ["uso de la API", "límite de llamadas", "429", "consumo", "errores 5xx", "ráfaga por minuto"],
    },

    "API-11": {
      queHaces:
        "Consultas el catálogo de eventos y alcances. Un aviso recuerda que cada webhook va firmado en la cabecera GestionCarnica-Signature y cada cuánto se reintenta. La tabla «Eventos» muestra el evento (por ejemplo order.created, order.delivered o stock.low), cuándo se envía, módulo, alcance que exige, versión, destinos activos suscritos y estado (vigente o retirado con su fecha), con buscador y filtros por módulo, estado y alcance. La tabla «Alcances» muestra cada alcance (por ejemplo orders:read o customers:write) con su nombre, módulo, tipo (Lectura o Escritura), qué permite, sus operaciones, los eventos que habilita y cuántas claves activas lo tienen, con buscador.",
      acciones: [
        { boton: "Clic en un evento", hace: "Abre su detalle con módulo, alcance, versión del contenido, estado, destinos suscritos y un ejemplo del contenido que se envía. Todo evento lleva su identificador, tipo, fecha y versión." },
        { boton: "Buscadores y filtros", hace: "Encuentran eventos por nombre o descripción y alcances por código, módulo, operación o evento." },
      ],
      pasos: [
        "Busca el evento que necesita el otro sistema.",
        "Ábrelo y revisa el ejemplo de contenido.",
        "Anota el alcance que exige y la versión.",
        "Suscribe un destino a ese evento en Crear o editar destino.",
      ],
      dudas: [
        { pregunta: "¿Puedo suscribirme a un evento retirado?", respuesta: "No. Solo se pueden elegir los eventos vigentes. Si el módulo dueño del evento está apagado, el evento no se envía." },
        { pregunta: "¿Qué eventos se envían hoy de verdad?", respuesta: "Los de la API y también los de la app, que se publican solos a los destinos suscritos: pedidos creados, confirmados, en ruta, entregados, no entregados y cancelados; comprobantes aceptados y rechazados; y cobros confirmados y revertidos. Además está el envío de prueba. El aviso de stock bajo todavía no sale." },
      ],
      claves: ["eventos", "alcances", "catálogo de eventos", "scopes", "ejemplo de evento", "versión del evento"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cuándo puedo ver la clave de API completa?",
      respuesta:
        "Una sola vez: en la ventana «Copia tu clave ahora» que aparece al crearla. Después solo se ve el prefijo y el inicio de una huella. Si se pierde, revócala y crea otra.",
    },
    {
      pregunta: "¿Cómo compruebo que un webhook viene de GestionCarnica?",
      respuesta:
        "Lee la cabecera GestionCarnica-Signature: t=<segundos Unix>, v1=<firma>. Calcula HMAC-SHA256 en hexadecimal de «t.cuerpo crudo» con el secreto del destino y acepta si alguna v1 coincide y la marca de tiempo no tiene más de 300 segundos. Tras rotar el secreto llegan dos v1 durante 24 horas. Descarta duplicados por event_id. Hay ejemplos en Node.js y PHP en Documentación.",
    },
    {
      pregunta: "¿Quién puede crear claves y destinos?",
      respuesta:
        "Las claves las crean, editan y revocan el administrador del sistema y la gerencia. Los destinos de webhooks los gestiona quien tiene permiso para ello (el administrador del sistema). El auditor y soporte pueden ver claves y entregas, y marketing la documentación.",
    },
    {
      pregunta: "¿Una clave vence siempre?",
      respuesta:
        "Sí. Por defecto a los 180 días y como máximo a los 365. El vencimiento se puede adelantar, nunca extender. Una clave vencida responde 401: crea la de reemplazo antes de la fecha.",
    },
    {
      pregunta: "¿Qué pasa si el receptor del webhook está caído?",
      respuesta:
        "En producción la entrega sale de verdad hacia su URL; si el receptor no responde bien, se reintenta a los 1, 5, 30, 120, 360, 720 y 1440 minutos. Tras 8 intentos fallidos pasa a la cola muerta y se avisa al administrador del sistema; luego se puede reenviar. Con 50 fallos seguidos el destino se desactiva y se reactiva con motivo.",
    },
  ],
};
