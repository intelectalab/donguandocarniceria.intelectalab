// Ayuda del módulo Integraciones (pantallas de Conectores a Cola muerta). Describe lo que cada pantalla muestra y hace hoy.
// La segunda parte (Corridas programadas a Simulador) está en contenido/int-2.ts.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasInt2 } from "./int-2";

export const ayudaInt: AyudaModulo = {
  modulo: "INT",
  resumen:
    "Aquí se cuida todo lo que el sistema conversa con los proveedores de afuera: WhatsApp, comprobantes, pagos, anuncios, la tienda web, mapas, correo y más. Ves cada conector y sus claves (siempre ocultas), los avisos que llegan de los proveedores, los mensajes que salen y sus reintentos, las corridas programadas, tus notificaciones y los archivos adjuntos.",
  pantallas: {
    "INT-01": {
      queHaces:
        "Ves todos los conectores de la empresa: cada proveedor externo (WhatsApp, comprobantes, pagos, anuncios, telefonía, mapas, tienda web, balanzas, delivery, granja, correo, notificaciones push, tipo de cambio…) se usa a través de uno. Arriba tienes las cifras «Conectores activos» (cuántos de cuántos), «En error», «Números de WhatsApp» (los conectores de WhatsApp en producción) y «Entorno de prueba» (los que usan el adaptador falso, que no sale a internet). La tabla muestra por cada conector su nombre y código, tipo, adaptador, marca y local («Empresa» si es de toda la empresa), entorno («Producción» o «Prueba»), módulo dueño, última conexión correcta («Nunca» si no hubo), último error con su fecha y estado («Activo», «En error», «Desactivado» o «Por configurar»). Todas las columnas se ordenan. Los secretos no están aquí: van en Credenciales.",
      acciones: [
        { boton: "Buscador", hace: "Encuentra por nombre, código o adaptador del conector, sin importar tildes ni mayúsculas." },
        { boton: "Filtros «Tipo», «Marca», «Entorno» y «Estado»", hace: "Muestran solo los conectores de un tipo (mensajería, comprobantes, pagos…), de una marca, del entorno de producción o de prueba, o en un estado." },
        { boton: "Clic en una fila", hace: "Abre la ficha del conector, donde se prueba la conexión, se activa o desactiva y se ve su historial de errores." },
        { boton: "Nuevo conector", hace: "Crea un conector: proveedor, entorno (producción, o prueba con el adaptador falso que nunca sale a internet), marca y local opcionales y nombre. Al elegir el proveedor muestra lo que hay que tramitar antes con él y los pasos para dejarlo funcionando. Nace «Por configurar» y, si el proveedor envía avisos (WhatsApp, Mercado Pago, GPS…), con su webhook de entrada. Los de toda la empresa (correo, SIRE, mapas, anuncios…) van uno por entorno. Solo con el permiso de gestionar conectores." },
      ],
      pasos: [
        "Mira la cifra «En error»: si no es cero, hay proveedores que no responden.",
        "Filtra por «Estado: En error» o por el tipo que te interesa.",
        "Revisa la columna «Último error» para ver qué dijo el proveedor.",
        "Haz clic en el conector para abrir su ficha y probar la conexión.",
      ],
      dudas: [
        { pregunta: "¿Cómo agrego un conector nuevo?", respuesta: "Con «Nuevo conector»: elige el proveedor y el entorno, y la marca o el local si va por uno. Al elegir el proveedor verás «Antes de empezar»: lo que se tramita con el proveedor (cuentas, número, verificación de la empresa, tarjeta) y cuánto suele tardar. Nace «Por configurar» y se abre su ficha, donde la tarjeta «Cómo dejarlo funcionando» te dice paso a paso qué copiar del proveedor y dónde pegarlo; al final, «Probar conexión» y «Activar». El de WooCommerce no se crea aquí: se crea solo al conectar la tienda en Tienda web." },
        { pregunta: "¿Qué es el entorno de prueba?", respuesta: "Son conectores que usan un adaptador falso: responden como el proveedor pero no salen a internet ni mandan nada real. Sirven para probar los flujos sin riesgo. El adaptador falso nunca se puede activar en producción." },
      ],
      claves: ["conectores", "integraciones", "proveedores externos", "conexiones", "api", "whatsapp", "adaptador", "estado de conexión"],
    },
    "INT-02": {
      queHaces:
        "Ves todo sobre un conector: arriba su nombre, estado y entorno, y una línea con su tipo, proveedor y módulo dueño. La tarjeta «Configuración (no secreta)» muestra código, proveedor, tipo, entorno, módulo dueño, marca, local, los datos de configuración del proveedor (por ejemplo servidor de correo, remitente o versión de la API), la latencia, la última conexión correcta, los fallos seguidos (por ejemplo «1 de 3 para pasar a «En error»») y el motivo del último cambio de estado. A la derecha ves «Qué falta para que funcione» (arriba, en los conectores de producción: datos, credenciales, secreto de los avisos, prueba y activación, con un botón en cada punto pendiente), «Credenciales» (las vigentes, solo con sus últimos 4 caracteres, su versión y vencimiento), «Webhooks de entrada» (nombre y dirección de cada uno), «Actividad» (mensajes enviados, reintentando y en cola muerta, webhooks recibidos y corridas) y, abajo, el «Historial de errores» con los últimos 30. Si el conector está en error o su módulo está apagado, lo ves en un aviso arriba.",
      acciones: [
        { boton: "Probar conexión", hace: "Llama al proveedor y muestra el resultado en pantalla. Si falla 3 veces seguidas (entre pruebas, envíos y corridas), el conector pasa a «En error» y llega un aviso crítico a la administración del sistema; la siguiente conexión correcta lo devuelve a «Activo» y también avisa. Si el adaptador real de ese proveedor todavía no está instalado, lo dice y no lo cuenta como falla. No se puede probar un conector desactivado. Hasta 20 pruebas por minuto." },
        { boton: "Activar / Desactivar", hace: "Un conector desactivado o «Por configurar» muestra «Activar»; los demás, «Desactivar». Pide un motivo de al menos 10 caracteres, que queda en la bitácora y en la ficha. Al activar uno que estaba en error, sus fallos seguidos vuelven a cero. Desactivado, sus envíos no salen y sus pruebas no se hacen. No se activa si su módulo está apagado (primero hay que encenderlo) ni si es un adaptador falso en producción." },
        { boton: "Editar", hace: "En «Configuración (no secreta)»: cambia los datos que pide el proveedor (servidor, remitente, versión de la API…). Solo aparece si el proveedor tiene campos configurables. El cambio queda en la bitácora con el valor anterior y el nuevo. Las claves no van aquí: van en Credenciales." },
        { boton: "Gestionar", hace: "En la tarjeta «Credenciales»: lleva a la pantalla de Credenciales filtrada por este conector." },
        { boton: "Simular caída del proveedor", hace: "Casilla que solo aparece en conectores de prueba: hace que el adaptador falso deje de responder, para ver los reintentos y el paso a «En error». Desmárcala para que vuelva a responder." },
      ],
      pasos: [
        "Abre el conector desde la lista de Conectores.",
        "Revisa el estado, los fallos seguidos y el último error.",
        "Mira «Qué falta para que funcione»: cada punto pendiente tiene un botón para completarlo (datos, claves, secreto de los avisos, prueba y activación).",
        "Pulsa «Probar conexión» y lee el resultado.",
        "Si el conector estaba desactivado o «Por configurar», pulsa «Activar» y escribe el motivo.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo los botones?", respuesta: "Probar, activar, desactivar, editar y simular la caída son solo para quien tiene el permiso de gestionar conectores (por defecto, la administración del sistema). Los demás pueden ver la ficha." },
        { pregunta: "¿Por qué una credencial de «Qué falta» sale pendiente si en Credenciales aparece?", respuesta: "Las credenciales de los datos de demostración traen un valor de ejemplo que no se puede usar. Solo cuentan como cargadas las que se cargaron de verdad en esta empresa." },
      ],
      claves: ["ficha del conector", "probar conexión", "activar conector", "desactivar conector", "configuración", "historial de errores", "simular caída", "latencia"],
    },
    "INT-03": {
      queHaces:
        "Ves y manejas los secretos de cada conector: tokens, claves de API y secretos de webhooks. El secreto se cifra al guardarlo con la clave de la aplicación, que vive fuera de la base de datos; en la base solo queda cifrado, junto con sus últimos 4 caracteres. Nunca vuelve completo a ninguna pantalla ni a la bitácora: en todas partes se ve como «••••» más sus últimos 4 caracteres (por ejemplo «••••3456»), y no existe ningún botón para verlo. Arriba salen avisos de las credenciales vencidas y de las que vencen en los próximos 7 días. La tabla muestra conector, nombre de la credencial, valor enmascarado, versión, vencimiento (con «en N días», en ámbar si está por vencer y en rojo si venció; «No vence» si no tiene fecha), quién la cargó y cuándo, y estado («Vigente», «Revocada» o «Vencida»), con el motivo si fue revocada. Hay una sola vigente por conector y nombre. Una credencial vencida ya no se entrega al proveedor: el conector deja de usarla aunque nadie la haya revocado, así que conviene rotarla antes de que venza.",
      acciones: [
        { boton: "Filtros «Conector» y «Estado»", hace: "Muestran las de un conector y las vigentes o revocadas. Al entrar se ven solo las vigentes; las vencidas siguen dentro de «Vigente» con la etiqueta «Vencida»." },
        { boton: "Cargar credencial", hace: "Eliges el conector y salen las claves que pide, cada una con su nombre, de dónde se saca y si ya está cargada. Pega las que falten (al menos 8 caracteres cada una) y, si vencen, su fecha (posterior a hoy). El ojo del campo solo muestra lo que estás escribiendo. «Cifrar y guardar» las guarda juntas y cifradas. Las que ya están cargadas se cambian con «Rotar»." },
        { boton: "Rotar", hace: "Pide el secreto nuevo y su vencimiento. Crea la versión siguiente y deja revocada la anterior con el motivo «Rotación», todo junto. Úsalo cuando el proveedor te da una clave nueva o la actual está por vencer." },
        { boton: "Revocar", hace: "Pide un motivo de al menos 10 caracteres. La credencial deja de usarse en el momento; si el proveedor la sigue necesitando, carga una nueva." },
      ],
      pasos: [
        "Revisa los avisos de credenciales vencidas o por vencer.",
        "Para una clave nueva, pulsa «Cargar credencial», elige el conector y mira qué claves pide y de dónde se sacan.",
        "Pega el secreto, pon la fecha de vencimiento si tiene, y pulsa «Cifrar y guardar».",
        "Para cambiar una clave existente, pulsa «Rotar» en su fila y pega la nueva.",
        "Vuelve a la ficha del conector y pulsa «Probar conexión».",
      ],
      dudas: [
        { pregunta: "Olvidé qué clave cargué, ¿puedo verla?", respuesta: "No. El sistema nunca la muestra de vuelta, ni a la administración: solo sus últimos 4 caracteres para reconocerla. Si necesitas la clave, sácala del panel del proveedor; si no estás seguro de cuál quedó, rótala con una nueva." },
        { pregunta: "Una credencial venció y el conector empezó a fallar, ¿por qué?", respuesta: "Porque una credencial vencida ya no se entrega al proveedor, aunque siga en la lista con la etiqueta «Vencida». Pulsa «Rotar», pega la clave nueva con su nuevo vencimiento y vuelve a probar la conexión." },
        { pregunta: "¿Quién puede cargar, rotar o revocar?", respuesta: "Solo quien tiene el permiso de manejar credenciales (por defecto, la administración del sistema). Cada carga, rotación y revocación queda en la bitácora, siempre con el valor enmascarado." },
      ],
      claves: ["credenciales", "claves de api", "tokens", "secretos", "rotar clave", "revocar", "contraseña del proveedor", "vencimiento de clave"],
    },
    "INT-04": {
      queHaces:
        "Ves las direcciones donde los proveedores (Mercado Pago, WooCommerce, WhatsApp, el OSE…) avisan al sistema, una por proveedor. La tabla muestra por cada una su nombre y dirección completa (y, si se regeneró, hasta cuándo vale la anterior), el esquema de firma, el módulo dueño (con «Apagado» si lo está), el entorno, cuántos eventos llegaron, el último recibido, si el secreto de firma está «Cargado» o «Falta cargar», y el estado. Todas las columnas se ordenan. Si hay direcciones activas sin secreto, un aviso arriba te lo dice: todo lo que llegue a ellas se rechaza. Lo que llega sin firma válida se responde con un rechazo, se guarda como rechazado, no se procesa y avisa a la administración del sistema (una vez por hora y dirección). Lo que llega repetido se procesa una sola vez. Nunca se guardan las cabeceras de sesión ni de autorización.",
      acciones: [
        { boton: "Copiar URL", hace: "Copia la dirección para pegarla en el panel del proveedor. Cualquiera que vea la pantalla puede copiarla." },
        { boton: "Cargar secreto / Cambiar secreto", hace: "Pide el secreto que da el proveedor para firmar sus avisos (al menos 8 caracteres). «Cifrar y guardar» lo guarda cifrado y no vuelve a mostrarse: en la tabla solo se ve «Cargado». Si ya había uno, lo reemplaza. Solo con el permiso de manejar credenciales." },
        { boton: "Regenerar token", hace: "Crea una dirección nueva. La anterior sigue funcionando 24 horas para que alcances a cambiarla en el proveedor; después deja de servir. Solo con el permiso de gestionar conectores." },
        { boton: "Número de «Eventos»", hace: "Abre la bitácora de webhooks con solo los avisos de esa dirección." },
      ],
      pasos: [
        "Busca la dirección del proveedor que vas a conectar.",
        "Pulsa «Copiar URL» y pégala en el panel del proveedor.",
        "Copia del panel del proveedor su secreto de firma.",
        "Pulsa «Cargar secreto», pégalo y pulsa «Cifrar y guardar».",
        "Haz una prueba desde el proveedor y revísala en la bitácora de webhooks.",
      ],
      dudas: [
        { pregunta: "¿Por qué se rechaza todo lo que llega?", respuesta: "Porque falta el secreto de firma o no es el mismo que tiene el proveedor. Las direcciones de los datos de demostración traen un secreto de ejemplo que no sirve: aparecen como «Falta cargar» hasta que cargues el real." },
        { pregunta: "¿Cuándo conviene regenerar el token?", respuesta: "Si crees que la dirección se filtró o la compartiste por error. Cámbiala en el proveedor dentro de las 24 horas siguientes." },
      ],
      claves: ["webhooks", "url del proveedor", "secreto de firma", "regenerar token", "avisos de entrada", "endpoint", "notificaciones del proveedor"],
    },
    "INT-05": {
      queHaces:
        "Ves cada aviso que mandó un proveedor, guardado tal como llegó: cabeceras y cuerpo, sin modificar. Arriba tienes las cifras «Recibidos en el mes», «Repetidos» (porcentaje y cuántos en 30 días, que no se procesaron dos veces), «Tiempo de proceso (p95)» (el 95 % se procesó en ese tiempo o menos; meta 60 s o menos), «Fallidos por reprocesar» y «Rechazados por firma». La tabla muestra recibido, conector, clave del evento, módulo, repetidos, intentos, tiempo de proceso, estado («Recibido», «Procesado», «Fallido», «Rechazado» o «Ignorado») y el resultado o error. Todas las columnas se ordenan. Un aviso que falla se reintenta solo hasta 5 veces; después queda «Fallido» y solo se reprocesa a mano. Si el módulo dueño todavía no instaló su procesador, el aviso queda «Recibido» con esa nota, sin contar como falla. Si el módulo está apagado o el conector desactivado, queda «Ignorado».",
      acciones: [
        { boton: "Buscador", hace: "Busca en la clave del evento y en el cuerpo del aviso." },
        { boton: "Filtros «Estado», «Conector» y «Fecha de recepción»", hace: "Muestran solo los avisos en un estado, de un conector o de un día. Si llegaste desde Webhooks de entrada, un aviso arriba dice de qué dirección son, con «Ver todos» para quitar el filtro." },
        { boton: "Clic en una fila", hace: "Abre la ficha del aviso: conector, dirección, recibido, respuesta enviada (código y milisegundos), procesado, intentos, repetidos con el último, estado, módulo, clave, resultado o error, y abajo las cabeceras y el cuerpo crudo." },
        { boton: "Reprocesar", hace: "En la ficha de un aviso fallido: lo vuelve a procesar y dice si quedó procesado o volvió a fallar. Solo con el permiso de reprocesar webhooks. Queda en la bitácora." },
      ],
      pasos: [
        "Mira las cifras «Fallidos por reprocesar» y «Rechazados por firma».",
        "Filtra por «Estado: Fallido» o por el conector que te preocupa.",
        "Abre el aviso y lee el error y el cuerpo crudo.",
        "Corrige la causa (por ejemplo, el dato que faltaba en el sistema).",
        "Pulsa «Reprocesar» y confirma que quede «Procesado».",
      ],
      dudas: [
        { pregunta: "¿Qué significa «Rechazado»?", respuesta: "Que llegó sin firma o con una firma que no coincide con el secreto cargado. No se procesa. Si el proveedor es legítimo, revisa que el secreto de firma en Webhooks de entrada sea el mismo que tiene su panel." },
        { pregunta: "¿Por qué un aviso tiene repetidos?", respuesta: "Los proveedores reintentan cuando no reciben respuesta a tiempo. El sistema reconoce la misma clave y solo suma al contador: nunca procesa dos veces el mismo aviso." },
      ],
      claves: ["bitácora de webhooks", "avisos recibidos", "reprocesar", "webhook fallido", "rechazado por firma", "repetidos", "cuerpo crudo"],
    },
    "INT-06": {
      queHaces:
        "Ves cada mensaje que el sistema manda hacia afuera (un WhatsApp, un comprobante al OSE, una sincronización). Se registra junto con el cambio que lo origina y se envía después: si ese cambio se deshace, el mensaje no existe. Si el envío falla, se reintenta con una espera que se duplica (30 s, 1 min, 2 min… hasta 1 hora); al fallar 8 veces pasa a la cola muerta y avisa a la administración del sistema. Arriba tienes «Éxito de entrega» (enviados sobre enviados más cola muerta en 30 días; meta 99,5 % o más, con un aviso si está debajo), «Pendientes», «Reintentando» y «Cola muerta», que abre esa pantalla. La pestaña «Mensajes» muestra número, creado, módulo, evento, tipo, conector, referencia, intentos (por ejemplo «2 de 8»), próximo intento, estado («Pendiente», «Reintentando», «Enviado», «Cola muerta» o «Cancelado») y último error; todas las columnas se ordenan. La pestaña «Eventos de dominio» muestra fecha y hora, evento, usuario («Sistema» si no hubo), datos y estado («Registrado»), con filtro por evento; son de solo lectura y quedan para la auditoría.",
      acciones: [
        { boton: "Filtros «Estado», «Conector», «Módulo», «Tipo» y «Fecha de creación»", hace: "Muestran solo los mensajes que cumplen esos criterios." },
        { boton: "Procesar la cola", hace: "Envía en el momento todo lo pendiente y lo que espera reintento, sin esperar al envío automático de cada minuto. Dice cuántos procesó. Solo con el permiso de la cola de mensajes; hasta 10 veces por minuto." },
        { boton: "Clic en un mensaje", hace: "Abre su ficha: conector, módulo, evento, tipo, referencia, clave de idempotencia (la que evita que un reintento se envíe dos veces), estado, intentos, próximo intento, enviado, respuesta del proveedor, cada intento con su error y la espera hasta el siguiente, las acciones hechas a mano con su motivo y el contenido." },
        { boton: "Reintentar / Cancelar el mensaje", hace: "En la ficha de un mensaje en cola muerta, para quien tiene el permiso de la cola. Funcionan igual que en la pantalla Cola muerta." },
      ],
      pasos: [
        "Revisa el «Éxito de entrega» y la cifra de cola muerta.",
        "Filtra por «Estado: Reintentando» para ver lo que está fallando ahora.",
        "Abre un mensaje y lee el error de cada intento.",
        "Si el problema es del conector, revísalo en su ficha.",
        "Cuando esté resuelto, pulsa «Procesar la cola» para no esperar.",
      ],
      dudas: [
        { pregunta: "¿Cada cuánto se envían los pendientes?", respuesta: "Cada minuto se mandan solos los pendientes y los reintentos cuya espera ya pasó. «Procesar la cola» solo adelanta ese envío." },
        { pregunta: "¿Por qué no se creó un mensaje?", respuesta: "Si el módulo que lo registra o el dueño del conector está apagado, el mensaje no se crea. Tampoco existe si el cambio que lo originaba no llegó a guardarse." },
      ],
      claves: ["mensajes salientes", "cola de envío", "reintentos", "éxito de entrega", "eventos de dominio", "procesar la cola", "envíos al proveedor"],
    },
    "INT-07": {
      queHaces:
        "Ves los mensajes que fallaron 8 veces seguidas y ya no se reintentan solos, junto con los que ya se atendieron a mano. Arriba tienes «En cola muerta» (meta 0) y «Atendidos a mano» (reintentados o cancelados). La tabla muestra número, cuándo cayó, conector, evento, referencia, intentos, último error y estado. Aquí revisas el error, corriges la causa (la plantilla, la credencial, el proveedor) y lo reintentas, o lo cancelas si ya no hace falta. Si tu rol solo puede consultar, un aviso arriba te lo dice.",
      acciones: [
        { boton: "Reintentar", hace: "Pide un motivo de al menos 10 caracteres y envía el mensaje una vez más por su conector. Si sale, queda «Enviado»; si vuelve a fallar, sigue en la cola muerta. Solo con el permiso de la cola de mensajes. Queda en la bitácora." },
        { boton: "Cancelar", hace: "Pide un motivo de al menos 10 caracteres. El mensaje no se enviará nunca; úsalo cuando ya no hace falta (por ejemplo, se anuló el comprobante o se avisó por otro medio). Un mensaje cancelado no se toca otra vez." },
        { boton: "Clic en una fila", hace: "Abre la ficha del mensaje con sus intentos, el contenido y las acciones a mano anteriores." },
      ],
      pasos: [
        "Abre el mensaje y lee el último error.",
        "Corrige la causa: rota la credencial, revisa el conector o la plantilla.",
        "Pulsa «Reintentar», escribe el motivo y confirma.",
        "Si el mensaje ya no sirve, pulsa «Cancelar» y escribe por qué.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo «Reintentar» ni «Cancelar»?", respuesta: "Porque tu rol puede consultar la cola muerta pero no actuar sobre ella. Lo hace quien tiene el permiso de la cola de mensajes (por defecto, la administración del sistema y soporte de la plataforma)." },
      ],
      claves: ["cola muerta", "mensajes fallidos", "reintentar mensaje", "cancelar mensaje", "envíos fallidos", "dead letter"],
    },
    ...pantallasInt2,
  },
  preguntas: [
    {
      pregunta: "¿Dónde veo de un vistazo si alguna integración está fallando?",
      respuesta:
        "En Integraciones → Salud de integraciones: ahí ves el éxito de los mensajes, la cola muerta, el tiempo de proceso de los webhooks, los conectores en error y las credenciales por vencer. Cada cifra te lleva a su pantalla. Además, cuando un conector pasa a «En error» o un mensaje cae en la cola muerta, llega un aviso crítico a la administración del sistema.",
    },
    {
      pregunta: "¿Puedo ver una clave o token que ya cargué?",
      respuesta:
        "No. Las claves se guardan cifradas con una clave que vive fuera de la base de datos y nunca vuelven a mostrarse completas, a nadie: solo se ven sus últimos 4 caracteres, como «••••3456». Si necesitas la clave, sácala del panel del proveedor; para cambiarla usa «Rotar» en Credenciales.",
    },
    {
      pregunta: "¿Qué pasa si un proveedor manda el mismo aviso dos veces?",
      respuesta:
        "El sistema reconoce que es el mismo (por su clave) y lo procesa una sola vez: los repetidos solo suman al contador de la bitácora de webhooks. Así un pago o un pedido nunca entra dos veces.",
    },
    {
      pregunta: "Un WhatsApp o un comprobante no salió, ¿qué hago?",
      respuesta:
        "Búscalo en Mensajes salientes y abre su ficha para ver el error de cada intento. Si agotó sus 8 intentos estará en la Cola muerta: corrige la causa (la credencial, el conector o la plantilla) y pulsa «Reintentar» con un motivo.",
    },
    {
      pregunta: "¿Cómo dejo de recibir un tipo de aviso?",
      respuesta:
        "En el centro de notificaciones pulsa «Preferencias» y apaga «En la app» para ese tipo: deja de verse en la campana y en el centro. Si también te llega por correo o push, apaga «Correo» o «Push (Android)». Los avisos críticos llegan siempre y no se pueden apagar.",
    },
  ],
};
