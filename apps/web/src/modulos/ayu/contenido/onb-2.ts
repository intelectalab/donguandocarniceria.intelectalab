// Ayuda del módulo Alta de empresas, segunda parte: de Zonas de reparto a Salida a producción.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/onb.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasOnb2: Record<string, AyudaPantalla> = {
  "ONB-09": {
    queHaces:
      "Registras las zonas donde repartes. La tabla muestra cada zona con su código, nombre, el local que la despacha, sus distritos, la tarifa de delivery, desde cuántas unidades o kilos el envío es gratis y el pedido mínimo. Abajo está el formulario «Nueva zona de reparto». Aquí la zona se define por distritos; el dibujo en el mapa (polígono) se hace en Clientes.",
    acciones: [
      { boton: "«Agregar zona»", hace: "Pide código y nombre (el código no se repite), el local que despacha y al menos un distrito separado por comas; la tarifa (no negativa), el gratis desde unidades o kilos, el pedido mínimo y si es envío a provincia por agencia son opcionales. Necesita el paso Locales hecho y permiso para configurar el alta. Solo aparece si ya hay un local." },
    ],
    pasos: [
      "Escribe el código y el nombre de la zona.",
      "Elige el local que la despacha.",
      "Escribe los distritos separados por comas.",
      "Pon la tarifa y, si das envío gratis, desde cuántas unidades o kilos.",
      "Pulsa «Agregar zona».",
    ],
    dudas: [
      { pregunta: "¿Puedo dibujar la zona en un mapa?", respuesta: "Aquí no: aquí se registra por distritos. El polígono en el mapa se dibuja después en Clientes." },
    ],
    claves: ["zonas de reparto", "delivery", "distritos", "tarifa de envío", "envío gratis", "pedido mínimo", "provincia"],
  },
  "ONB-10": {
    queHaces:
      "Aplicas la plantilla de tu rubro a una marca para empezar con datos de ejemplo. Arriba eliges la plantilla publicada (con su versión) y la marca destino, y lees su descripción; un aviso recuerda que los rendimientos de despiece y las fórmulas se crean como borrador de ejemplo para ajustarlos con tus pesadas. Las cifras cuentan cuántos elementos crea de cada tipo (categorías, productos, despieces, recetas, checklists, metas y otros) y si requieren un módulo apagado, en cuyo caso se omitirán. La tabla muestra cada elemento con su tipo, código, qué crea, el módulo que necesita (encendido o apagado) y su detalle (modo de venta y precio, porcentajes del despiece, puntos del checklist o la meta). Abajo, «Aplicaciones realizadas» lista cada aplicación con fecha, plantilla, marca, creados, omitidos, fallidos y estado (Aplicada, Parcial o Fallida).",
    acciones: [
      { boton: "Plantilla publicada y marca destino", hace: "Cambian la plantilla que ves en la vista previa y la marca a la que se aplicará." },
      { boton: "Filtro «Tipo»", hace: "Deja en la tabla solo un tipo de elemento." },
      { boton: "«Aplicar a la marca»", hace: "Crea lo que trae la plantilla en esa marca (y su lista de precios pública si no existe). Lo que necesita un módulo apagado se omite. Una plantilla se aplica una sola vez por marca. Necesita el paso Marcas hecho y permiso para aplicar plantillas." },
      { boton: "Clic en una aplicación", hace: "Abre su resultado: cada elemento con su tipo, código, nombre, si se creó, se omitió o falló, y el motivo." },
    ],
    pasos: [
      "Elige la plantilla de tu rubro.",
      "Elige la marca destino.",
      "Revisa en la tabla qué se creará y qué se omitirá.",
      "Pulsa «Aplicar a la marca».",
      "Abre la aplicación en «Aplicaciones realizadas» para revisar lo omitido o fallido.",
    ],
    dudas: [
      { pregunta: "¿Puedo aplicar la plantilla dos veces?", respuesta: "No a la misma marca: se aplica una vez por marca. Sí puedes aplicarla a otra marca." },
      { pregunta: "¿Por qué hay elementos omitidos?", respuesta: "Porque necesitan un módulo que tu plan no tiene encendido, o porque ya existían. El motivo está en el detalle de la aplicación." },
    ],
    claves: ["plantilla", "plantilla por rubro", "catálogo de ejemplo", "datos de ejemplo", "aplicar plantilla", "rubro"],
  },
  "ONB-11": {
    queHaces:
      "Preparas una importación de datos desde Excel. Primero eliges qué importar: Productos y presentaciones, Clientes con dirección, Proveedores, Precios, Stock inicial, Saldos por cobrar o Saldos por pagar. Descargas la plantilla en Excel (con colores, instrucciones y opciones desplegables), la llenas y la subes en Excel o CSV; ves el nombre del archivo y cuántas filas tiene, las columnas que espera (las obligatorias con asterisco) y el máximo de filas por archivo. Luego asocias cada campo del sistema con una columna de tu archivo, con un ejemplo de la fila 2 (el sistema propone la asociación sola). Por último eliges el modo y, según el tipo, la marca, el almacén por defecto, la empresa o la fecha de corte.",
    acciones: [
      { boton: "Descargar plantilla y subir archivo", hace: "Bajan la plantilla de Excel del tipo elegido y leen tu archivo lleno." },
      { boton: "«Usar archivo de ejemplo»", hace: "Carga un archivo de ejemplo del tipo elegido para probar cómo funciona." },
      { boton: "Columna del archivo", hace: "En cada campo, elige qué columna de tu archivo le corresponde, o «— sin asociar —»." },
      { boton: "Modo de importación", hace: "«Solo nuevos» deja fuera lo que ya existe; «Nuevos y actualizar existentes» también actualiza lo que ya está." },
      { boton: "«Validar archivo»", hace: "Revisa cada fila y te lleva a Importar: validación. No acepta un archivo sin filas de datos, uno que pase el máximo de filas ni uno que ya se importó (salvo que la importación anterior se haya cancelado o revertido). El stock y los saldos exigen fecha de corte anterior al primer día de operación. Solo con permiso para importar; los saldos piden su propio permiso." },
    ],
    pasos: [
      "Elige el tipo de datos a importar.",
      "Descarga la plantilla en Excel, llénala con tus datos y súbela.",
      "Revisa que cada campo esté asociado a la columna correcta.",
      "Elige el modo y, si te lo pide, la marca, el almacén, la empresa o la fecha de corte.",
      "Pulsa «Validar archivo».",
    ],
    dudas: [
      { pregunta: "¿En qué orden importo?", respuesta: "Primero productos (o aplica la plantilla del rubro, porque los productos necesitan categorías), luego precios y stock inicial. Los clientes van después de las zonas de reparto, y los saldos por cobrar después de los clientes." },
      { pregunta: "¿Qué es la fecha de corte?", respuesta: "El día al que corresponden tu stock o tus saldos. Debe ser anterior al primer día de operación en GestionCarnica." },
      { pregunta: "Uso varias listas de precio, ¿cómo las importo?", respuesta: "Crea antes las listas en Catálogo, Listas de precio, para que salgan en el desplegable del Excel. Si solo usas un precio general, deja la columna de la lista vacía." },
    ],
    claves: ["importar", "importar Excel", "cargar productos", "cargar clientes", "plantilla de Excel", "migrar datos", "stock inicial"],
  },
  "ONB-12": {
    queHaces:
      "Revisas el resultado de la validación antes de importar. Arriba eliges la importación (por fecha, tipo, archivo y estado). Las cifras muestran filas leídas, válidas, con advertencia, con error y el porcentaje de filas con error. Si el archivo entero tiene un problema, aparece un aviso. El bloque «Decisión» muestra el archivo con su huella, el tipo, el modo, el estado y, si aplica, la fecha de corte y el almacén. La tabla lista cada fila con su número, estado (Válida, Advertencia, Error, Importada u Omitida), sus primeros datos y los errores y advertencias por columna.",
    acciones: [
      { boton: "Buscador y filtro «Estado de fila»", hace: "Buscan por número de fila, dato o error, y filtran por estado de la fila." },
      { boton: "«Acepto importar solo las … filas válidas»", hace: "Aparece si hay filas con error. Sin marcarla no se puede ejecutar la importación." },
      { boton: "«Descargar Excel con errores»", hace: "Baja tu archivo en Excel con una columna que explica el error de cada fila, para corregirlo." },
      { boton: "«Ejecutar importación»", hace: "Importa las filas válidas por lotes y te lleva a Importar: ejecución. Solo para una importación validada y con permiso para importar." },
      { boton: "«Volver a validar»", hace: "Vuelve a revisar las filas (por ejemplo, después de crear categorías o zonas que faltaban)." },
      { boton: "«Cancelar importación»", hace: "Descarta una importación que aún no se ejecutó; después puedes volver a subir el mismo archivo." },
      { boton: "«Nueva importación»", hace: "Vuelve a Importar: subir y mapear." },
    ],
    pasos: [
      "Elige la importación que acabas de validar.",
      "Filtra por «Error» y lee qué falla en cada fila.",
      "Si son pocos, marca la casilla para importar solo las válidas; si no, descarga el Excel con errores y corrígelo.",
      "Pulsa «Ejecutar importación».",
    ],
    dudas: [
      { pregunta: "¿Qué diferencia hay entre error y advertencia?", respuesta: "Una fila con error no se importa. Una con advertencia sí se importa, pero conviene revisarla." },
      { pregunta: "Corregí el archivo, ¿cómo lo subo de nuevo?", respuesta: "Cancela esta importación con «Cancelar importación» y sube el archivo corregido en «Nueva importación»." },
    ],
    claves: ["validación", "errores de importación", "revisar archivo", "filas con error", "Excel con errores", "ejecutar importación"],
  },
  "ONB-13": {
    queHaces:
      "Ves cómo terminó una importación ejecutada. Arriba eliges la importación. Las cifras muestran las filas importadas, las omitidas por duplicadas, las fallidas y los lotes procesados (de 500 filas), con una barra del porcentaje procesado y la hora de inicio y fin. En el stock inicial ves también el valor del inventario inicial (cantidad por costo del archivo) y cuántos lotes siguen en cuarentena esperando a Calidad. La tabla de lotes muestra cada uno con sus filas, importadas, omitidas, fallidas y si se confirmó o se revirtió por un error. Si la importación se revirtió o se canceló, ves cuándo, quién y el motivo.",
    acciones: [
      { boton: "«Ver lo creado»", hace: "Abre la lista de cada fila importada con lo que creó (producto, cliente, movimiento de stock, etc.), con buscador y páginas." },
      { boton: "«Descargar Excel con errores»", hace: "Baja el Excel con la columna de errores de las filas que fallaron." },
      { boton: "«Liberar … lotes (Calidad)»", hace: "Libera los lotes del stock inicial que entraron en cuarentena para que se puedan vender. Solo con el permiso de liberar el stock inicial." },
      { boton: "«Revertir importación»", hace: "Pide un motivo y deshace lo importado: desactiva productos, clientes y proveedores, cierra los precios, reversa el stock y anula los saldos; deja la importación cancelada para que puedas volver a subirla. No se puede si los clientes ya tienen pedidos, si el stock ya se consumió o si los saldos ya tienen cobros o pagos." },
    ],
    pasos: [
      "Elige la importación ejecutada.",
      "Revisa importadas, omitidas y fallidas.",
      "Pulsa «Ver lo creado» para comprobar los registros.",
      "Si es stock inicial, pide a Calidad que libere los lotes en cuarentena.",
      "Si algo salió mal, pulsa «Revertir importación» y escribe el motivo.",
    ],
    dudas: [
      { pregunta: "¿Por qué no puedo vender el stock que importé?", respuesta: "Porque el stock inicial entra en cuarentena. Alguien con el permiso de Calidad debe pulsar «Liberar … lotes (Calidad)»." },
      { pregunta: "¿Qué pasa si falla un lote?", respuesta: "Cada lote de 500 filas va completo o no va: si una fila falla de forma inesperada, ese lote se revierte y los demás quedan. En los entornos de prueba hay un error simulado para ensayarlo; en producción no existe." },
    ],
    claves: ["resultado de importación", "lo importado", "revertir importación", "deshacer importación", "cuarentena", "liberar stock"],
  },
  "ONB-14": {
    queHaces:
      "Creas los usuarios del personal de tu empresa. Arriba ves los usuarios del personal frente al límite del plan, las invitaciones pendientes y cuántos tienen segundo factor. La tabla muestra cada usuario con nombre, correo, rol, alcance (sus marcas y locales, o «Todo»), segundo factor (Activo, Obligatorio u Opcional) y estado (Activo o Invitado). Abajo está el formulario «Invitar usuario». Gerencia, administración del sistema, administración y contabilidad exigen segundo factor.",
    acciones: [
      { boton: "«Enviar invitación»", hace: "Crea el usuario como invitado con su nombre, correo (único), rol y, si quieres, sus marcas y locales. Una vendedora necesita al menos una marca. No deja pasar el límite de usuarios del plan. Además le envía el correo «Invitación a GestionCarnica» con su código, el mismo que manda Seguridad; solo a esa persona, nunca a los demás invitados. Necesita los pasos Marcas y Locales hechos y permiso para configurar el alta." },
      { boton: "«Aceptar invitación (simulado)»", hace: "Aparece en los usuarios invitados: atajo de demostración que solo existe fuera de producción (en producción no aparece). Deja activo al invitado como si hubiera aceptado, pero no da por hecho el segundo factor: si su rol lo exige, la persona lo activa al ingresar." },
    ],
    pasos: [
      "Escribe el nombre completo y el correo.",
      "Elige el rol (los marcados con 2FA exigen segundo factor).",
      "Marca las marcas y los locales que verá.",
      "Pulsa «Enviar invitación».",
      "Revisa que quede como «Invitado»: el correo con su código ya salió. Si no le llega, usa «Reenviar invitación» en su ficha de Seguridad.",
    ],
    dudas: [
      { pregunta: "¿Cómo entra la persona invitada?", respuesta: "Con el código de invitación que le llega por correo al pulsar «Enviar invitación». Si no lo recibió o venció, abre su ficha en Seguridad, Ficha del usuario, y pulsa «Reenviar invitación». Con ese código entra desde «¿Olvidaste tu contraseña?» y «Ya tengo un código»." },
    ],
    claves: ["invitar usuario", "usuarios", "personal", "accesos", "segundo factor", "roles", "invitaciones"],
  },
  "ONB-15": {
    queHaces:
      "Cierras el alta y empiezas a operar. A la izquierda, el checklist final con cada paso, si es obligatorio y su estado, más el primer comprobante real aceptado. A la derecha, «Primer comprobante real»: si SUNAT ya lo aceptó, ves su número, total y cliente; si no, eliges la serie (con el número que saldrá), la descripción y el total con IGV para emitirlo. Si el último que emitiste quedó en cola de SUNAT, un aviso lo muestra como pendiente; si SUNAT lo rechazó, lo muestra como rechazado con su motivo. Debajo, «Inicio de operación» con la fecha en que empiezas a operar; si quedan pasos pendientes, un aviso los nombra. Cuando el alta termina, ves desde qué fecha opera la empresa.",
    acciones: [
      { boton: "«Emitir y enviar a SUNAT»", hace: "Emite un comprobante real a «Clientes varios» con la serie, descripción y total que pusiste, y lo envía a SUNAT. Solo cuenta para el alta cuando SUNAT lo acepta de verdad: si queda en cola, se muestra pendiente (se reintenta solo y puedes ver su estado en Comprobantes); si lo rechaza, se muestra rechazado y puedes emitir otro. Necesita el paso Comprobante electrónico hecho y permiso para configurar el alta." },
      { boton: "«Salir a producción»", hace: "Completa el alta con la fecha de inicio de operación (no anterior a hoy). Exige que todos los pasos estén hechos u omitidos, los obligatorios hechos, y el primer comprobante real aceptado." },
    ],
    pasos: [
      "Revisa el checklist: todo debe estar hecho u omitido.",
      "Elige la serie, escribe la descripción y el total del primer comprobante.",
      "Pulsa «Emitir y enviar a SUNAT» y espera el «Aceptado»; si sale pendiente, vuelve cuando SUNAT lo acepte.",
      "Elige la fecha de inicio de operación.",
      "Pulsa «Salir a producción».",
    ],
    dudas: [
      { pregunta: "¿Por qué no me deja salir a producción?", respuesta: "Porque queda algún paso pendiente (el aviso lo nombra) o falta el primer comprobante real aceptado por SUNAT." },
      { pregunta: "Mi comprobante quedó «Pendiente de SUNAT», ¿qué hago?", respuesta: "Esperar: queda en la cola de reintentos y se reenvía solo. Puedes ver su estado en Comprobantes. La salida a producción se habilita cuando SUNAT lo acepte; si lo rechaza, revisa el motivo y emite otro." },
      { pregunta: "¿El primer comprobante es de verdad?", respuesta: "Sí: es una venta real con número de tu serie, enviada a SUNAT. Úsalo con una venta que de verdad hagas." },
    ],
    claves: ["salida a producción", "empezar a operar", "primer comprobante", "inicio de operación", "checklist final", "go live"],
  },
};
