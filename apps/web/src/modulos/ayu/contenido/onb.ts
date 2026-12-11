// Ayuda del módulo Alta de empresas, primera parte: de la Lista de pasos a los Números de WhatsApp.
// La segunda parte (zonas, plantilla, importadores, usuarios y salida a producción) está en contenido/onb-2.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasOnb2 } from "./onb-2";

export const ayudaOnb: AyudaModulo = {
  modulo: "ONB",
  resumen:
    "Aquí se pone en marcha una empresa nueva paso a paso: datos de la empresa, marcas, locales y almacenes, series y comprobante electrónico, medios de pago, WhatsApp, zonas de reparto, plantilla de su rubro, importación de datos, usuarios y salida a producción. Cada paso se marca solo al hacer lo que pide.",
  pantallas: {
    "ONB-02": {
      queHaces:
        "Ves todos los pasos del alta de tu empresa y cuánto falta. Arriba tienes cinco cifras: el avance (obligatorios hechos de los obligatorios), los pasos completados del total y cuántos quedan pendientes, los días desde el inicio del alta, el fin de la prueba gratuita con el plan (o «Sin suscripción (piloto)») y el tiempo de alta hasta el primer comprobante. La tabla muestra cada paso con su número, nombre, si es obligatorio u opcional, su estado (Hecho, Pendiente, Omitido o Bloqueado), sus prerrequisitos (en amarillo los que faltan), el responsable sugerido y cuándo y quién lo hizo. Si pasaron varios días con pasos pendientes, aparece un aviso; cuando el alta termina, ves la fecha de inicio de operación.",
      acciones: [
        { boton: "«Continuar donde quedé»", hace: "Te lleva al siguiente paso que puedes hacer. Solo aparece mientras el alta está en proceso." },
        { boton: "«Actualizar»", hace: "Vuelve a cargar el avance." },
        { boton: "«Abrir»", hace: "Abre la pantalla del paso." },
        { boton: "«Marcar hecho»", hace: "Marca un paso pendiente como hecho, pero solo si ya están sus prerrequisitos y lo que pide existe (por ejemplo, al menos una marca activa o un almacén). Si falta algo, te dice qué. La salida a producción no se marca aquí. Solo con permiso para configurar el alta." },
        { boton: "«Omitir»", hace: "Salta un paso opcional pendiente. Los obligatorios no se omiten." },
        { boton: "«Hacer opcional» / «Hacer obligatorio»", hace: "Cambia si un paso pendiente es obligatorio. Empresa, marcas, locales, series, comprobante electrónico y salida a producción son obligatorios siempre." },
      ],
      pasos: [
        "Abre Lista de pasos y revisa el avance.",
        "Pulsa «Continuar donde quedé» para ir al siguiente paso.",
        "Completa lo que pide esa pantalla: el paso se marca solo.",
        "Omite los pasos opcionales que no usarás.",
        "Cuando todo esté hecho u omitido, ve a Salida a producción.",
      ],
      dudas: [
        { pregunta: "¿Por qué un paso dice «Bloqueado» o no me deja marcarlo?", respuesta: "Porque le falta un prerrequisito (en amarillo en su fila) o todavía no existe lo que pide. Por ejemplo, las series necesitan la empresa y al menos un local." },
        { pregunta: "¿Tengo que marcar los pasos a mano?", respuesta: "Casi nunca. Cada paso se marca solo cuando guardas lo que pide en su pantalla; «Marcar hecho» es para cuando ya lo hiciste por otro lado." },
        { pregunta: "¿Por qué no me abre una pantalla del alta?", respuesta: "Porque ver cada pantalla pide el mismo permiso que sus acciones: configurar el alta, aplicar plantillas o importar. La Lista de pasos se ve con cualquiera de esos permisos. Si te falta uno, pídelo a quien administra los usuarios." },
      ],
      claves: ["alta de empresa", "pasos del alta", "configuración inicial", "puesta en marcha", "avance", "empezar", "onboarding"],
    },
    "ONB-03": {
      queHaces:
        "Completas los datos de tu empresa. La razón social, el RUC y el estado y condición ante SUNAT vienen del registro y no se editan. Tú completas el nombre comercial, el régimen tributario (MYPE Tributario, Especial, General o Nuevo RUS), el domicilio fiscal, el ubigeo, el logo (una imagen que subes) y los colores principal y secundario. A la derecha ves una vista previa con el logo (o las iniciales si aún no hay), los colores y la razón social con el RUC. Arriba está el avance del alta y el estado de este paso.",
      acciones: [
        { boton: "Logo", hace: "Elige una imagen PNG, JPG o WEBP de hasta 1 MB. Se sube y se guarda en cuanto la eliges, sin esperar a «Guardar empresa». Solo con permiso para configurar el alta." },
        { boton: "«Guardar empresa»", hace: "Guarda los datos. Exige nombre comercial y domicilio fiscal, y el color principal en formato #RRGGBB. Al guardar, el paso Empresa queda hecho. Solo con permiso para configurar el alta." },
        { boton: "«Volver a la lista de pasos»", hace: "Regresa a la Lista de pasos." },
      ],
      pasos: [
        "Revisa la razón social y el RUC traídos de SUNAT.",
        "Escribe el nombre comercial y el domicilio fiscal.",
        "Elige el régimen tributario y, si lo sabes, el ubigeo.",
        "Elige los colores y, si quieres, sube la imagen del logo.",
        "Pulsa «Guardar empresa».",
      ],
      dudas: [
        { pregunta: "¿Cómo cambio la razón social o el RUC?", respuesta: "Aquí no se cambian: vienen de SUNAT al registrarte. Si están mal, pide ayuda a soporte de GestionCarnica." },
        { pregunta: "No me acepta el logo", respuesta: "Debe ser una imagen PNG, JPG o WEBP de hasta 1 MB. Si es más grande, redúcela o guárdala en otro formato y vuelve a elegirla." },
      ],
      claves: ["datos de la empresa", "nombre comercial", "domicilio fiscal", "régimen tributario", "logo", "colores", "RUC"],
    },
    "ONB-04": {
      queHaces:
        "Registras las marcas con las que vende tu empresa. Arriba ves cuántas marcas activas tienes y cuántas permite tu plan; cuando te queda una, aparece un aviso de que al pasarte necesitarás un complemento de marcas. La tabla muestra cada marca con su código, nombre y color, si tiene logo subido, el nombre visible en WhatsApp, el pie legal y su estado. Abajo está el formulario «Nueva marca».",
      acciones: [
        { boton: "«Agregar marca»", hace: "Pide código (de 2 a 6 letras o números, único) y nombre; el color, el nombre visible en WhatsApp (si no, usa el nombre), el logo y la descripción son opcionales. El logo es una imagen PNG, JPG o WEBP de hasta 1 MB que se sube al agregar la marca; si la imagen no sirve, la marca se agrega igual y te avisa que el logo no se guardó. El pie legal se arma solo con la razón social y el RUC. No deja pasar el límite de marcas del plan. Necesita el paso Empresa hecho y permiso para configurar el alta." },
      ],
      pasos: [
        "Revisa cuántas marcas te permite el plan.",
        "Escribe el código corto de la marca y su nombre.",
        "Elige el color y, si quieres, el nombre que se verá en WhatsApp y la imagen del logo.",
        "Pulsa «Agregar marca».",
        "Repite por cada marca: con la primera, el paso queda hecho.",
      ],
      dudas: [
        { pregunta: "¿Por qué no me deja agregar otra marca?", respuesta: "Llegaste al límite de marcas de tu plan. Sube de plan o contrata un complemento de marcas en Mi suscripción." },
        { pregunta: "¿Dónde edito el pie legal?", respuesta: "Aquí no se edita: se arma solo como «Marca es una marca de Razón social · RUC» con los datos de tu empresa." },
      ],
      claves: ["marcas", "nueva marca", "agregar marca", "límite de marcas", "pie legal", "nombre en WhatsApp"],
    },
    "ONB-05": {
      queHaces:
        "Registras tus locales y sus almacenes. A la izquierda, la tabla de locales con código, nombre, anexo SUNAT, tipo (Producción y tienda, Tienda, Planta o Almacén) y si tiene mostrador, y el formulario «Agregar local». A la derecha, la tabla de almacenes con código, nombre, local, tipo (principal seco, cámara de frío, congeladora, tienda o exhibidora, cuarentena o sala de producción) y rango de temperatura («Ambiente» si no tiene), y el formulario «Agregar almacén». Arriba ves el estado de los pasos Locales y Almacenes.",
      acciones: [
        { boton: "«Agregar local»", hace: "Pide código y nombre únicos y el anexo SUNAT de 4 dígitos (0000 es el domicilio fiscal; no se repite entre locales); el tipo, la dirección y el mostrador son opcionales. No deja pasar el límite de locales del plan. Necesita el paso Empresa hecho y permiso para configurar el alta." },
        { boton: "«Agregar almacén»", hace: "Pide local, tipo, código único y nombre, y la temperatura mínima y máxima. La mínima debe ser menor que la máxima; una cámara de frío exige máxima de hasta 4 °C y una congeladora de -18 °C o menos. Solo aparece si ya hay un local." },
      ],
      pasos: [
        "Escribe el código, el nombre y el anexo SUNAT del local.",
        "Elige su tipo y marca si tiene mostrador; pulsa «Agregar local».",
        "Para cada local, elige el tipo de almacén y escribe código y nombre.",
        "Si es de frío, pon la temperatura mínima y máxima.",
        "Pulsa «Agregar almacén».",
      ],
      dudas: [
        { pregunta: "¿Qué es el anexo SUNAT?", respuesta: "El código de 4 dígitos con el que SUNAT conoce cada establecimiento. El domicilio fiscal es 0000; los demás locales tienen el suyo (0001, 0002…), que ves en tu ficha RUC." },
        { pregunta: "¿Por qué no me deja guardar la cámara de frío?", respuesta: "Porque falta la temperatura máxima o pasa de 4 °C. Una congeladora debe trabajar a -18 °C o menos." },
      ],
      claves: ["locales", "sucursales", "almacenes", "cámara de frío", "congeladora", "anexo SUNAT", "establecimiento"],
    },
    "ONB-06": {
      queHaces:
        "Preparas la emisión electrónica. Arriba eliges si quieres una serie por marca o una para toda la empresa y generas las series propuestas: factura (F001), boleta (B001), notas de crédito (FC01 y BC01) y una guía de remisión por local (T001, T002…). La tabla muestra cada serie con tipo, marca, local, el último número que usaste en tu sistema anterior y el primer número que saldrá en GestionCarnica. Abajo registras las credenciales del OSE y envías una boleta de prueba; a la derecha ves el resultado de la última prueba (aceptado o rechazado, fecha, serie, ticket, entorno y los 4 últimos caracteres de la clave).",
      acciones: [
        { boton: "«Generar series propuestas»", hace: "Crea las series que faltan (no repite las que ya existen). Necesita la empresa y al menos un local, y permiso para configurar el alta." },
        { boton: "«Último correlativo»", hace: "Pide el último número que emitiste con esa serie en tu sistema anterior; el siguiente en GestionCarnica será ese más uno. No deja reutilizar un número ya emitido en GestionCarnica." },
        { boton: "«Guardar y enviar comprobante de prueba»", hace: "Pide proveedor, usuario SOL u OSE y clave (al menos 8 caracteres) y envía una boleta de prueba al entorno de homologación. Si se acepta, el paso Comprobante electrónico queda hecho. Hoy esta prueba es simulada dentro del sistema: no se conecta con el OSE real. En producción solo se ofrecen el OSE homologado y el SEE SUNAT; el proveedor «Simulado (solo pruebas)» aparece solo en los entornos de prueba. Necesita las series creadas." },
      ],
      pasos: [
        "Elige una serie por marca o una para toda la empresa.",
        "Pulsa «Generar series propuestas».",
        "Si venías de otro sistema, pulsa «Último correlativo» en cada serie y escribe el último número usado.",
        "Elige el proveedor y escribe el usuario y la clave del OSE.",
        "Pulsa «Guardar y enviar comprobante de prueba» y revisa que salga «Aceptado».",
      ],
      dudas: [
        { pregunta: "¿Para qué sirve el último correlativo?", respuesta: "Para seguir la numeración de tu sistema anterior sin repetir números ante SUNAT. Si tu última boleta fue B001-00000350, escribe 350 y la primera en GestionCarnica será la 351." },
        { pregunta: "¿Se guarda mi clave del OSE?", respuesta: "No: por seguridad el sistema guarda solo sus 4 últimos caracteres, que son los que ves en el resultado de la prueba." },
      ],
      claves: ["series", "correlativo", "numeración", "OSE", "facturación electrónica", "comprobante de prueba", "SUNAT"],
    },
    "ONB-07": {
      queHaces:
        "Eliges con qué te pagan y creas tus cajas. A la izquierda marcas los medios de pago: Efectivo, Yape, Plin, Tarjeta (POS), Pasarela web y Transferencia bancaria (los que exigen número de operación lo indican). A la derecha, la tabla «Cajas y cuentas» con código, nombre, tipo y local («Empresa» si es de toda la empresa), y el formulario para agregar una caja de local, caja chica, cuenta bancaria, billetera (Yape o Plin), pasarela o POS de tarjeta con su número de cuenta o celular.",
      acciones: [
        { boton: "«Guardar medios y crear cajas por local»", hace: "Activa los medios marcados y desactiva los demás, y crea una caja por cada local (por ejemplo «Caja Planta y tienda») si aún no existe. Exige al menos un medio. Con un medio activo y una caja, el paso queda hecho. Solo con permiso para configurar el alta." },
        { boton: "«Agregar caja o cuenta»", hace: "Pide código y nombre; el tipo, el local y el número son opcionales. También guarda los medios de pago tal como estén marcados en ese momento. Si el código ya existe, no crea otra." },
      ],
      pasos: [
        "Marca los medios de pago que aceptas.",
        "Pulsa «Guardar medios y crear cajas por local».",
        "Para cada cuenta bancaria o billetera, escribe código, nombre y tipo.",
        "Escribe el número de cuenta o celular y pulsa «Agregar caja o cuenta».",
      ],
      dudas: [
        { pregunta: "Agregué una caja y se desactivó un medio de pago, ¿por qué?", respuesta: "«Agregar caja o cuenta» también guarda los medios tal como están marcados. Marca de nuevo los que usas y pulsa «Guardar medios y crear cajas por local»." },
      ],
      claves: ["medios de pago", "formas de pago", "Yape", "Plin", "cajas", "cuentas bancarias", "POS"],
    },
    "ONB-08": {
      queHaces:
        "Registras los números de WhatsApp de tus marcas. Arriba ves cuántos números conectados tienes y cuántos permite tu plan. La tabla muestra cada número con su nombre visible, la marca (o «Compartido»), si tiene coexistencia («Sí (app + API)» o «Solo API»), la calidad y el estado. Abajo está el formulario para conectar un número por el registro integrado del proveedor oficial; no se permiten conectores por QR.",
      acciones: [
        { boton: "«Conectar con el proveedor oficial»", hace: "Pide un celular peruano de 9 dígitos, el nombre visible y la marca, o marcarlo como compartido por varias marcas; la coexistencia (seguir usando la app WhatsApp Business) viene marcada. No deja repetir un número ya conectado ni pasar el límite del plan. Hoy el número queda registrado como conectado en el sistema sin abrir el registro del proveedor. Necesita el paso Marcas hecho y permiso para configurar el alta." },
      ],
      pasos: [
        "Revisa cuántos números permite tu plan.",
        "Escribe el celular de 9 dígitos y el nombre que verán tus clientes.",
        "Elige la marca o marca «Número compartido por varias marcas».",
        "Deja la coexistencia si seguirás usando la app en el celular.",
        "Pulsa «Conectar con el proveedor oficial».",
      ],
      dudas: [
        { pregunta: "¿Qué es la coexistencia?", respuesta: "Que el número sigue funcionando en la app WhatsApp Business del celular mientras el sistema también lo usa." },
        { pregunta: "¿Por qué no me deja agregar otro número?", respuesta: "Llegaste al límite de números de tu plan. Contrata un complemento de números de WhatsApp en Mi suscripción." },
      ],
      claves: ["WhatsApp", "número de WhatsApp", "conectar WhatsApp", "coexistencia", "canal", "WhatsApp Business"],
    },
    ...pantallasOnb2,
  },
  preguntas: [
    {
      pregunta: "¿En qué orden hago el alta?",
      respuesta: "Sigue la Lista de pasos: primero Empresa, luego Marcas y Locales, después Series y Comprobante electrónico. Lo opcional (almacenes, medios de pago, WhatsApp, zonas, plantilla, importaciones y usuarios) puedes hacerlo u omitirlo. Al final, Salida a producción. «Continuar donde quedé» te lleva siempre al siguiente paso posible.",
    },
    {
      pregunta: "¿Qué pasos son obligatorios?",
      respuesta: "Empresa, Marcas, Locales, Series de comprobantes, Comprobante electrónico y Salida a producción. Los demás son opcionales y se pueden omitir, salvo que alguien los marque como obligatorios.",
    },
    {
      pregunta: "Ya tengo mis productos y clientes en Excel, ¿los tengo que escribir uno por uno?",
      respuesta: "No. En Importar: subir y mapear descargas la plantilla en Excel, pegas tus datos, la subes, revisas los errores y la ejecutas. También puedes aplicar la plantilla de tu rubro para empezar con un catálogo de ejemplo.",
    },
    {
      pregunta: "¿Puedo deshacer una importación?",
      respuesta: "Sí, con «Revertir importación» en Importar: ejecución, escribiendo el motivo. No se revierte si los clientes ya tienen pedidos, si el stock ya se consumió o si los saldos ya tienen cobros o pagos.",
    },
    {
      pregunta: "¿Cuándo empiezo a operar de verdad?",
      respuesta: "Cuando todos los pasos están hechos u omitidos, emites el primer comprobante real y SUNAT lo acepta de verdad (si queda pendiente, esperas a que lo acepte) y pulsas «Salir a producción» con la fecha de inicio de operación.",
    },
  ],
};
