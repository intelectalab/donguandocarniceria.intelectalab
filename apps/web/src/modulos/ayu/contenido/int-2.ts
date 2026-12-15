// Ayuda del módulo Integraciones, segunda parte: de Corridas programadas a Simulador de integraciones.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/int.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasInt2: Record<string, AyudaPantalla> = {
  "INT-08": {
    queHaces:
      "Ves las importaciones y sincronizaciones con los proveedores: el tipo de cambio de SUNAT, el gasto de anuncios, el catálogo y el stock a WooCommerce, los lotes de la granja, el estado de los comprobantes en el OSE y las propuestas SIRE. Arriba tienes las cifras «Corridas en 7 días», «Fallidas» y «Parciales» (en los mismos 7 días) y «Última corrida» con su fecha y hora. Si tienes permiso, la tarjeta «Ejecutar ahora» muestra un recuadro por proceso con un botón por cada conector que se puede usar («(prueba)» si es de prueba) y, para los que no, el motivo: conector desactivado, módulo apagado o proceso todavía no instalado. La tabla muestra inicio, fin (al pasar el cursor, cuánto duró), proceso, conector (con «Prueba» si lo es), ítems correctos y fallidos, resultado («Completada», «Parcial» o «Fallida»), detalle y origen (quién la ejecutó o «Programador de tareas»).",
    acciones: [
      { boton: "Botón con el nombre del conector (en «Ejecutar ahora»)", hace: "Corre ese proceso en el momento con ese conector y avisa el resultado. En un conector de prueba usa el adaptador falso y no trae datos reales. No corre si el conector está desactivado o su módulo apagado, ni en producción si el proceso todavía no está instalado. Solo con el permiso de gestionar conectores; hasta 10 por minuto. El resultado cuenta para el estado del conector, salvo cuando falta la conexión con SUNAT." },
      { boton: "Filtros «Proceso», «Resultado» y «Fecha»", hace: "Muestran solo las corridas de un proceso, con un resultado o de un día." },
    ],
    pasos: [
      "Revisa las cifras de fallidas y parciales de la semana.",
      "Filtra por «Resultado: Fallida» y lee el detalle.",
      "Corrige la causa (credencial, conector o módulo apagado).",
      "En «Ejecutar ahora», pulsa el conector del proceso para volver a correrlo.",
      "Confirma en la tabla que la nueva corrida quedó «Completada».",
    ],
    dudas: [
      { pregunta: "¿Por qué falla el tipo de cambio?", respuesta: "Mientras no esté conectada la fuente de SUNAT, la carga automática falla con ese aviso, sin culpar al conector. A la tercera falla del día se avisa a Administración para que cargue el tipo de cambio a mano, una vez por día." },
      { pregunta: "¿Qué significa «todavía no está instalado»?", respuesta: "Que ese proceso lo trae el módulo que lo usa (por ejemplo, Publicidad o Tienda web) y aún no está listo para ese proveedor. Mientras tanto se puede probar con un conector de prueba." },
    ],
    claves: ["corridas programadas", "sincronización", "importación", "tipo de cambio", "ejecutar ahora", "stock woocommerce", "procesos automáticos"],
  },
  "INT-09": {
    queHaces:
      "Ves tus avisos: los dirigidos a ti y los de tu rol, con su severidad y el enlace al registro que los originó. Es la misma lista que la campana de arriba. Arriba tienes «Sin leer», «Críticas sin leer» y «Recibidas en 30 días». La tabla muestra un punto si está sin leer, fecha, severidad («Crítica», «Advertencia», «Información» o «Correcto»), el aviso con su título y texto, tipo (pedidos y entregas, stock, comprobantes, cobros, aprobaciones, integraciones, seguridad, exportaciones o críticos) y módulo. No ves los tipos que apagaste «En la app» en Preferencias, salvo los críticos, que llegan siempre. Gerencia, administración del sistema y auditoría ven además la pestaña «Todas (por destinatario)», con todos los avisos de la empresa y a quién iban.",
    acciones: [
      { boton: "Buscador y filtros «Severidad», «Tipo» y «Lectura»", hace: "Buscan en el título y el texto del aviso, y muestran solo una severidad, un tipo, o los sin leer o leídos. «Lectura» no aparece en la pestaña de todas." },
      { boton: "Leída / No leída", hace: "Marca el aviso para ti. Los avisos de rol se marcan solo para ti, no para tus compañeros. Los avisos de otras personas (en la pestaña de todas) no se pueden marcar." },
      { boton: "Abrir ›", hace: "Lo marca como leído (si es tuyo) y te lleva al registro que lo originó. Hacer clic en la fila hace lo mismo." },
      { boton: "Marcar todas como leídas", hace: "Marca como leídos todos tus avisos pendientes y dice cuántos fueron." },
      { boton: "Preferencias", hace: "Abre tus preferencias de notificación para elegir qué avisos recibir y por qué canal." },
    ],
    pasos: [
      "Atiende primero las «Críticas sin leer».",
      "Filtra por «Lectura: Sin leer» para ver lo pendiente.",
      "Pulsa «Abrir ›» para ir al registro y resolverlo.",
      "Cuando hayas revisado todo, pulsa «Marcar todas como leídas».",
    ],
    dudas: [
      { pregunta: "¿Por qué no me llega un aviso que sí ve mi compañero?", respuesta: "Cada aviso llega solo a su destinatario: a una persona o a un rol. Si va a otro rol, no lo ves. También puede ser que apagaste ese tipo «En la app» en Preferencias." },
    ],
    claves: ["notificaciones", "campana", "avisos", "alertas", "mensajes del sistema", "marcar como leída", "sin leer"],
  },
  "INT-10": {
    queHaces:
      "Eliges, por tipo de aviso, en qué canal recibirlo. La tabla tiene una fila por tipo (pedidos y entregas, stock y vencimientos, comprobantes y SUNAT, cobros y conciliación, aprobaciones pendientes, integraciones, seguridad y accesos, exportaciones y avisos críticos) y tres interruptores: «En la app», «Correo» y «Push (Android)». Si nunca cambiaste un tipo, «En la app» está encendido y lo demás apagado. Los avisos críticos dicen «Siempre activos» y no se pueden apagar. Apagar «En la app» oculta ese tipo en la campana y en el centro de notificaciones. El push llega a cada navegador o celular donde activaste las notificaciones desde «Mi cuenta», si la empresa tiene conectadas las notificaciones push; aunque la columna diga «Android», también vale para el navegador. El correo sí se envía: un barrido de cada minuto manda cada aviso a quien activó «Correo» para ese tipo o, si nunca cambió ese tipo, a quien activó los «avisos por correo» en «Mi cuenta». Los avisos críticos llegan por correo a todos sus destinatarios. Solo se mandan los avisos de la última hora y cada uno una sola vez; si el correo falla, el aviso sigue igual en la campana. Gerencia y administración del sistema ven además el selector «Persona» para ajustar las de otra persona.",
    acciones: [
      { boton: "Interruptores «En la app», «Correo» y «Push (Android)»", hace: "Cada cambio se guarda al instante y lo confirma con «Preferencia guardada». Si falla, vuelve a mostrar lo guardado. Los de avisos críticos están bloqueados." },
      { boton: "Selector «Persona»", hace: "Solo para gerencia y administración del sistema: elige a quién le cambias las preferencias. Los demás solo pueden cambiar las suyas." },
    ],
    pasos: [
      "Abre Preferencias desde el centro de notificaciones.",
      "Busca el tipo de aviso que quieres cambiar.",
      "Apaga o enciende «En la app», «Correo» o «Push (Android)».",
      "Si quieres el push, actívalo también en ese dispositivo desde «Mi cuenta».",
    ],
    dudas: [
      { pregunta: "Activé el correo y no me llega nada, ¿por qué?", respuesta: "Revisa que tu usuario tenga correo y mira la carpeta de no deseados. El correo sale en el barrido de cada minuto y solo con los avisos de la última hora: los anteriores a que lo activaras no llegan. Si la empresa no tiene configurado el envío de correos, el aviso queda solo en la campana." },
      { pregunta: "Activé el push y no me llega nada, ¿por qué?", respuesta: "Además de la preferencia, tienes que activar las notificaciones en ese navegador o celular desde «Mi cuenta», y la empresa debe tener conectadas las notificaciones push. Los avisos de más de 15 minutos ya no se mandan por push." },
    ],
    claves: ["preferencias de notificación", "apagar avisos", "push", "correo", "canales", "silenciar notificaciones"],
  },
  "INT-11": {
    queHaces:
      "Ves todos los archivos adjuntos de la empresa: fotos de entrega, vouchers, comprobantes, documentos del personal. Arriba tienes «Archivos activos», «Espacio usado», «Confidenciales o personales» (descargarlos pide permiso) y «Eliminados» (se depuran por retención). Sin el permiso de ver archivos confidenciales, en la lista y en las cifras no aparecen los archivos confidenciales ni los de datos personales, ni los adjuntos de los tickets de soporte (y ese tipo tampoco sale en el filtro «Registro»). La tabla muestra el archivo con el inicio de su huella digital, el registro al que pertenece (pedido, cobro, comprobante, trabajador, proveedor…; si no tienes acceso al módulo de ese registro, solo ves el tipo, sin su nombre), tamaño, clasificación («Público», «Interno», «Confidencial» o «Datos personales»), cuándo y quién lo subió, y estado («Activo» o «Eliminado», con el motivo al pasar el cursor). A la derecha está el panel «Adjuntar a un registro», el mismo que aparece en las fichas. Nunca hay una dirección pública de un archivo: se descarga con un enlace firmado que vence a los 10 minutos. Al subir se revisa el contenido real del archivo, no solo su nombre, y se guarda con un nombre propio en un lugar privado.",
    acciones: [
      { boton: "Buscador y filtros «Registro», «Clasificación» y «Estado»", hace: "Buscan por nombre del archivo y muestran solo los de un tipo de registro, una clasificación, o los activos o eliminados." },
      { boton: "Descargar", hace: "Pide un enlace temporal y lo muestra con el archivo, la clasificación, cuándo vence y su huella; ahí pulsas «Descargar». Los confidenciales y de datos personales piden el permiso de ver archivos confidenciales, y tanto la descarga como el intento sin permiso quedan en la bitácora. Los archivos de los datos de demostración no tienen contenido y lo dicen." },
      { boton: "Tipo de registro y Registro", hace: "En «Adjuntar a un registro»: eliges pedido, cobro, comprobante, trabajador o proveedor, y uno de sus 30 más recientes. Solo se ofrecen los tipos cuyo módulo puedes ver (por ejemplo, pedidos si tienes acceso a Pedidos). La clasificación se sugiere sola: datos personales para trabajadores, confidencial para cobros y proveedores, interno para lo demás." },
      { boton: "«Subir archivo» o «Subir archivo o tomar foto»", hace: "Sube un archivo con la clasificación elegida; en pedidos, el celular ofrece también la cámara. Solo los tipos que se listan debajo y hasta el tamaño máximo (20 MB). Se rechaza si el contenido no corresponde a su extensión o si el mismo archivo ya está adjunto a ese registro. Solo con el permiso de adjuntar archivos." },
      { boton: "Eliminar", hace: "En el panel: pide un motivo de al menos 10 caracteres. El archivo se marca como eliminado y ya no se descarga; el contenido se depura después. Solo con el permiso de eliminar archivos." },
    ],
    pasos: [
      "En «Adjuntar a un registro», elige el tipo de registro y el registro.",
      "Revisa la clasificación sugerida y cámbiala si hace falta.",
      "Pulsa «Subir archivo» y elige el archivo o toma la foto.",
      "Para bajarlo, pulsa «Descargar» y luego «Descargar» en el enlace temporal.",
    ],
    dudas: [
      { pregunta: "¿Por qué no puedo descargar un archivo?", respuesta: "Si es confidencial o de datos personales, necesitas el permiso de ver archivos confidenciales; tu intento queda registrado. Si es de los datos de demostración, no tiene contenido guardado." },
      { pregunta: "¿Por qué no veo algunos archivos o tipos de registro?", respuesta: "Sin el permiso de ver archivos confidenciales no se muestran los confidenciales, los de datos personales ni los adjuntos de tickets de soporte, y las cifras tampoco los cuentan. Además, para adjuntar a un pedido, cobro, comprobante, trabajador o proveedor, o ver su nombre en la lista, necesitas acceso a su módulo; sin él solo ves el tipo de registro." },
      { pregunta: "Me dice que el contenido no corresponde, ¿qué pasa?", respuesta: "El sistema revisa lo que el archivo es de verdad, no solo su nombre. Un archivo renombrado (por ejemplo, una imagen con «.pdf») o dañado se rechaza. Guárdalo de nuevo en su formato real." },
    ],
    claves: ["archivos adjuntos", "subir archivo", "fotos", "documentos", "descargar", "voucher", "adjuntar", "confidencial"],
  },
  "INT-12": {
    queHaces:
      "Ves el estado de todas las integraciones en una sola vista. Arriba hay cinco cifras y cada una lleva a su pantalla: «Éxito de los mensajes» (meta 99,5 % o más), «Cola muerta» (meta 0), «Webhooks repetidos» (informativo, con cuántos en 30 días), «Tiempo de proceso (p95)» (meta 60 s o menos) y «Conectores en error» (meta 0). En «Por día» hay dos gráficos: el tiempo de proceso de los webhooks por día, con la línea de meta, y los mensajes salientes por día según su estado actual (enviados, pendientes o reintentando, y cola muerta). Al pasar el cursor sobre una barra ves su detalle. Abajo hay dos tablas: «Conectores con problemas» (conector, fallos seguidos, último error con su fecha, y si la caída es simulada, y estado) y «Credenciales que vencen en 30 días» (conector, credencial y vencimiento, en rojo si ya venció).",
    acciones: [
      { boton: "Clic en una cifra", hace: "Abre su pantalla: mensajes salientes, cola muerta, bitácora de webhooks o conectores." },
      { boton: "Filtro «Período»", hace: "Por defecto los gráficos muestran los últimos 10 días con actividad; puedes elegir un mes para verlo completo." },
      { boton: "Clic en una fila de las tablas", hace: "Un conector abre su ficha; una credencial abre Credenciales filtrada por su conector." },
    ],
    pasos: [
      "Revisa las cinco cifras: las que están en rojo o ámbar no cumplen su meta.",
      "Haz clic en la cifra que falla para ir a su pantalla.",
      "Mira los gráficos para ver desde qué día empezó el problema.",
      "Atiende los conectores con problemas y rota las credenciales por vencer.",
    ],
    dudas: [
      {
        pregunta: "¿De qué período es el éxito de los mensajes?",
        respuesta:
          "De los últimos 30 días con mensajes: cuántos se enviaron de todos los que ya terminaron, es decir, los enviados más los que fueron a la cola muerta. Los que siguen pendientes o reintentando no cuentan todavía.",
      },
      {
        pregunta: "¿Cuándo un conector pasa a «En error»?",
        respuesta:
          "Después de varios fallos seguidos (3 si no se cambió en Parámetros). Mientras falla menos veces aparece en «Conectores con problemas» con sus fallos seguidos, pero sigue activo.",
      },
      {
        pregunta: "¿Los webhooks repetidos son un problema?",
        respuesta:
          "No necesariamente: los proveedores reenvían el mismo aviso cuando no reciben respuesta a tiempo. El sistema procesa solo el primero y cuenta los demás; la cifra es informativa.",
      },
      {
        pregunta: "¿Qué hago con una credencial que vence pronto?",
        respuesta:
          "Pide al proveedor una nueva y cárgala en Credenciales antes de la fecha. Al hacer clic en la fila se abre Credenciales filtrada por ese conector.",
      },
    ],
    claves: ["salud de integraciones", "tablero", "indicadores", "estado general", "monitoreo", "dashboard integraciones"],
  },
  "INT-13": {
    queHaces:
      "Solo en los ambientes de prueba: disparas avisos de ejemplo firmados contra los conectores de prueba, que usan un adaptador falso y no salen a internet. Hay tres ejemplos: «Pago aprobado de Mercado Pago», «Mensaje entrante de WhatsApp» y «Pedido de WooCommerce». Debajo del ejemplo elegido se ve a qué dirección se envía o, si no hay un conector de prueba para él, que no está disponible. Pasan por el mismo camino que un aviso real: se valida la firma, se detectan los repetidos y todo queda en la bitácora de webhooks con tu usuario. Al disparar ves la «Respuesta»: una fila por envío con su código, estado y si fue repetido, más la dirección, la clave, los repetidos, el resultado, la firma enviada y el cuerpo. En producción esta pantalla no aparece en el menú y no funciona.",
    acciones: [
      { boton: "Ejemplo (Mercado Pago, WhatsApp o WooCommerce)", hace: "Elige qué aviso simular. Los que no tienen un conector de prueba salen apagados." },
      { boton: "Firma inválida", hace: "Manda el aviso con una firma que no coincide, para ver el rechazo." },
      { boton: "Veces", hace: "«Enviar 1 vez» o «Enviar 3 veces (reintentos del proveedor)»: con 3 ves que el sistema procesa solo el primero y cuenta los otros como repetidos." },
      { boton: "Disparar", hace: "Envía el aviso. Si la dirección de prueba no tenía secreto de firma, el simulador le genera uno de prueba y lo deja en la bitácora. Solo con el permiso de usar el simulador; hasta 20 por minuto." },
      { boton: "Verlo en la bitácora de webhooks", hace: "Abre la ficha del aviso en la bitácora de webhooks." },
    ],
    pasos: [
      "Elige el ejemplo que quieres probar.",
      "Deja «Firma inválida» sin marcar para un envío correcto, o márcala para ver el rechazo.",
      "Elige «Enviar 3 veces» si quieres ver cómo se evitan los duplicados.",
      "Pulsa «Disparar» y revisa la respuesta.",
      "Pulsa «Verlo en la bitácora de webhooks» para ver el aviso guardado.",
    ],
    dudas: [
      { pregunta: "¿Puede afectar datos reales?", respuesta: "No manda nada a internet: solo dispara contra conectores de prueba con adaptador falso. Aun así, el aviso se procesa en el sistema como uno real del entorno de prueba, así que úsalo en los ambientes de prueba." },
    ],
    claves: ["simulador", "probar webhook", "prueba de integración", "mercado pago prueba", "duplicados", "firma inválida"],
  },
};
