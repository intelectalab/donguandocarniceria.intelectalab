// Ayuda del módulo Plataforma (de Armazón de la aplicación a Centros de costo). Describe lo que cada pantalla muestra y hace hoy.
// De Series y numeración en adelante: contenido/plt-2.ts.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasPlt2 } from "./plt-2";

export const ayudaPlt: AyudaModulo = {
  modulo: "PLT",
  resumen:
    "Aquí se arma la base sobre la que trabaja todo el sistema: las empresas (RUC), los locales, las marcas y sus colores, los centros de costo, las series de comprobantes, los meses abiertos y cerrados, los parámetros, los módulos encendidos y la dirección web de acceso. Lo que se configura aquí lo usan todos los demás módulos.",
  pantallas: {
    "PLT-01": {
      queHaces:
        "Ves y ajustas lo que rodea a cada pantalla del sistema. Arriba tienes cuatro cifras: módulos en tu menú (encendidos y permitidos para tu rol), módulos apagados (con la lista), marcas y locales de tu alcance, y notificaciones sin leer. Debajo hay una vista previa de la barra y el menú con los colores de la marca elegida, el bloque «Tus preferencias» (marca, local y modo de color), la lista de tus últimas notificaciones y la tabla «Módulos y tu acceso», con cada módulo, su grupo, si está encendido, qué puedes hacer en él (ver, crear, editar, aprobar) y si aparece en tu menú.",
      acciones: [
        { boton: "Marca y Local", hace: "Cambian la marca y el local con los que trabajas, igual que los selectores de la barra de arriba. Solo salen los de tu alcance; las marcas inactivas o separadas no aparecen. Si tienes más de una, puedes elegir «Todas las marcas» o «Todos los locales»." },
        { boton: "Modo de color", hace: "Elige claro, oscuro o «El del sistema» (sigue la configuración de tu equipo). Se guarda solo en este navegador." },
        { boton: "«Marcar todas como leídas»", hace: "Marca como leídas todas tus notificaciones. Solo aparece si tienes alguna sin leer." },
        { boton: "«Abrir» y «Marcar leída»", hace: "«Abrir» te lleva a la pantalla de la notificación y la marca como leída; «Marcar leída» la marca sin salir." },
        { boton: "«Ver todas»", hace: "Abre la lista completa de tus notificaciones." },
        { boton: "Colores por marca (enlace)", hace: "Lleva a la pantalla donde se cambian los colores. Una marca sin colores propios usa los generales." },
      ],
      pasos: [
        "Revisa las cifras de arriba para ver cuántos módulos tienes en tu menú y si hay alguno apagado.",
        "En «Tus preferencias», elige la marca y el local con los que vas a trabajar.",
        "Elige el modo de color que te resulte más cómodo.",
        "Revisa tus notificaciones y ábrelas o márcalas como leídas.",
        "Si te falta un módulo en el menú, búscalo en «Módulos y tu acceso»: verás si está apagado o si tu rol no tiene acceso.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo un módulo en mi menú?", respuesta: "Porque está apagado para la empresa o porque tu rol no tiene acceso. La tabla «Módulos y tu acceso» te dice cuál de las dos. Para encenderlo, quien administra el sistema usa Módulos activables; para darte acceso, se cambia tu rol en Seguridad." },
        { pregunta: "¿Por qué mi modo oscuro no se mantiene en otro equipo?", respuesta: "Porque el modo de color se guarda en cada navegador. Tienes que elegirlo en cada equipo donde entres." },
      ],
      claves: ["menú", "modo oscuro", "modo claro", "cambiar marca", "cambiar local", "notificaciones", "campana", "mis módulos"],
    },
    "PLT-02": {
      queHaces:
        "Buscas en todo el sistema desde un solo lugar: clientes, pedidos, comprobantes, productos, trabajadores, conversaciones, llamadas, los datos de Plataforma y lo que publican los demás módulos. Escribes desde 3 letras (nombre, número de pedido, RUC, SKU, serie…) y los resultados salen agrupados por tipo, con cuántos hay de cada uno. Cada resultado muestra su título y un detalle (documento y teléfono del cliente, total y fecha del pedido o comprobante, etc.). Solo salen registros de los módulos encendidos que tu rol puede ver y de tus marcas y locales. La búsqueda queda en la dirección de la página, para volver a ella o compartirla.",
      acciones: [
        { boton: "Caja de búsqueda", hace: "Busca mientras escribes, desde 3 letras. Si hay más resultados de los que se muestran, lo indica arriba (por ejemplo «25 resultados, se muestran 20»)." },
        { boton: "Clic en un resultado", hace: "Abre la ficha o pantalla de ese registro." },
        { boton: "Ctrl K o /", hace: "Desde cualquier pantalla abre la búsqueda de la barra de arriba sin entrar aquí." },
      ],
      pasos: [
        "Escribe al menos 3 letras de lo que buscas: un nombre, un número de pedido, un RUC, un SKU o una serie.",
        "Espera un momento: los resultados aparecen agrupados por tipo.",
        "Revisa el detalle de cada resultado para reconocer el correcto.",
        "Haz clic en el resultado para abrirlo.",
      ],
      dudas: [
        { pregunta: "¿Por qué no encuentro un pedido que sé que existe?", respuesta: "Puede ser de una marca o un local fuera de tu alcance, o de un módulo que tu rol no puede ver o que está apagado. También revisa que hayas escrito al menos 3 letras." },
      ],
      claves: ["buscar", "buscador", "búsqueda", "encontrar cliente", "encontrar pedido", "buscar RUC", "buscar SKU", "Ctrl K"],
    },
    "PLT-03": {
      queHaces:
        "Ves las razones sociales (RUC) con las que factura tu negocio. Cada empresa sale en una tarjeta con su razón social, nombre comercial, RUC, estado (activa, inactiva o en preparación), régimen tributario, moneda, domicilio fiscal y distrito. Abajo tiene tres accesos con cifras: sus marcas (y cuántas activas), sus locales (con sus nombres) y sus series (y cuántas electrónicas), y la lista de marcas que facturan con ella, cada una con su color. Varias marcas pueden facturar con la misma empresa. Las empresas no se borran: se desactivan.",
      acciones: [
        { boton: "«Nueva empresa»", hace: "Abre el formulario para crear una empresa. Solo con permiso para administrar empresas. Si se crea activa, cuenta para el límite de empresas de tu plan." },
        { boton: "«Editar»", hace: "Abre el formulario con los datos de la empresa para cambiarlos. Mismo permiso." },
        { boton: "«Crear empresa» / «Guardar cambios»", hace: "Guarda la empresa. Pide razón social (se guarda en mayúsculas), RUC de 11 dígitos que empiece en 10, 15, 17 o 20 y con su dígito verificador correcto, régimen (MYPE Tributario, Especial, General o Nuevo RUS), domicilio fiscal, moneda (soles o dólares) y estado. El ubigeo es de 6 dígitos y el nombre comercial, si se deja vacío, toma la razón social. No se repite un RUC." },
        { boton: "Marcas, Locales y Series", hace: "Cada recuadro con su cifra te lleva a la pantalla de marcas, locales o series." },
      ],
      pasos: [
        "Pulsa «Nueva empresa» (o «Editar» en una existente).",
        "Escribe la razón social tal como figura en la ficha RUC y el RUC: verás «RUC válido» si el número es correcto.",
        "Elige el régimen tributario, la moneda y el estado.",
        "Escribe el domicilio fiscal y busca el distrito en el campo de ubigeo.",
        "Pulsa «Crear empresa» o «Guardar cambios».",
      ],
      dudas: [
        { pregunta: "¿Por qué me dice que el RUC no es válido?", respuesta: "El sistema revisa que tenga 11 dígitos, que empiece en 10, 15, 17 o 20 y que el último dígito (el verificador) cuadre con los demás. Revisa que lo hayas copiado bien de la ficha RUC." },
        { pregunta: "¿Puedo borrar una empresa?", respuesta: "No. Cámbiale el estado a «Inactiva». Así se conservan sus comprobantes e historial." },
      ],
      claves: ["razón social", "RUC", "empresa", "domicilio fiscal", "régimen tributario", "MYPE", "nueva empresa"],
    },
    "PLT-04": {
      queHaces:
        "Ves las plantas, tiendas, almacenes, oficinas y locales mixtos de cada empresa. La tabla muestra código interno, nombre corto y nombre, tipo, empresa, código de establecimiento anexo SUNAT, dirección y distrito, si tiene mostrador (POS), si tiene pin en el mapa, cuántos almacenes y zonas de reparto tiene y su estado. Puedes buscar por código, nombre o dirección y filtrar por empresa, tipo y estado. Al lado hay un mapa con los locales que tienen pin; los que no tienen pin no aparecen en él. Un local que ya no se usa se desactiva.",
      acciones: [
        { boton: "«Nuevo local»", hace: "Abre el formulario para crear un local. Solo con permiso para administrar locales y si ya hay al menos una empresa. Si se crea activo, cuenta para el límite de locales de tu plan." },
        { boton: "Clic en una fila o en un pin del mapa", hace: "Abre el local para editarlo. Solo con el mismo permiso." },
        { boton: "«Crear local» / «Guardar cambios»", hace: "Pide empresa, código interno de 1 a 6 letras o números (único), nombre corto (el de los selectores), nombre, tipo, código anexo SUNAT de 4 dígitos (0000 es el domicilio fiscal; no se repite dentro de la empresa), dirección y estado. El ubigeo, el pin y el mostrador son opcionales. Reactivar un local también revisa el límite del plan." },
        { boton: "Ubicación", hace: "Haz clic en el mapa para fijar el pin, o escribe la latitud y la longitud. Se ven también los otros locales como referencia." },
        { boton: "«Tiene mostrador (POS)»", hace: "Solo los locales con mostrador abren turnos de caja y venden en el punto de venta." },
      ],
      pasos: [
        "Pulsa «Nuevo local».",
        "Elige la empresa y escribe el código interno, el nombre corto y el nombre completo.",
        "Elige el tipo y escribe el código anexo SUNAT de 4 dígitos.",
        "Escribe la dirección, busca el distrito y fija el pin en el mapa.",
        "Marca «Tiene mostrador (POS)» si en el local se vende al público.",
        "Pulsa «Crear local».",
      ],
      dudas: [
        { pregunta: "¿Dónde saco el código anexo SUNAT?", respuesta: "Es el código de establecimiento anexo que figura en la ficha RUC de la empresa. El domicilio fiscal es 0000." },
        { pregunta: "¿Por qué un local no sale en el mapa?", respuesta: "Porque no tiene pin. Ábrelo, haz clic en el mapa del formulario para fijar su ubicación y guarda." },
      ],
      claves: ["local", "planta", "tienda", "almacén", "sucursal", "anexo SUNAT", "establecimiento", "mostrador"],
    },
    "PLT-05": {
      queHaces:
        "Ves las marcas con las que vendes. La tabla muestra orden, código, nombre con su color y qué vende, la empresa que factura (si hay más de una), el nombre en WhatsApp, la web, cuántas series, pedidos y comprobantes tiene, si usa colores propios o los generales, y su estado (activa, inactiva o separada). Puedes buscar por código, nombre o web y filtrar por empresa y estado. Una marca inactiva o separada no aparece en los selectores ni admite pedidos o comprobantes nuevos; lo anterior se sigue consultando.",
      acciones: [
        { boton: "«Nueva marca»", hace: "Abre el formulario para crear una marca. Solo con permiso para administrar marcas. Si se crea activa, cuenta para el límite de marcas de tu plan." },
        { boton: "Clic en una fila", hace: "Abre la marca para editarla, con su uso: pedidos, comprobantes, productos, series propias y colores." },
        { boton: "«Crear marca» / «Guardar cambios»", hace: "Pide código de 2 a 6 letras o números (único y no cambia después: lo usan series, productos y reportes), nombre, empresa que factura, nombre en WhatsApp, color principal, orden y pie legal del comprobante. La web, qué vende, las leyendas del impreso y el logo son opcionales." },
        { boton: "«Subir logo» / «Cambiar» / «Quitar»", hace: "Elige el logo de la marca: PNG, JPG o WEBP de hasta 1 MB. Se guarda al guardar la marca; si solo falla el logo, la marca queda guardada igual y te avisa." },
        { boton: "«Activar» / «Desactivar»", hace: "Marca varias filas y cámbiales el estado a la vez. Pide confirmación. Las marcas separadas no se pueden marcar. Activar revisa el límite de marcas del plan." },
      ],
      pasos: [
        "Pulsa «Nueva marca».",
        "Escribe el código (no podrás cambiarlo después) y el nombre.",
        "Elige la empresa que factura y escribe el nombre que verá el cliente en WhatsApp.",
        "Elige el color principal y el orden en los selectores.",
        "Escribe el pie legal del comprobante y, si quieres, las leyendas del impreso; sube el logo.",
        "Pulsa «Crear marca».",
      ],
      dudas: [
        { pregunta: "¿Puedo reactivar una marca separada?", respuesta: "No desde aquí. Una marca separada salió del negocio por el proceso de separación de marcas y aquí solo se consulta." },
        { pregunta: "¿El color principal cambia los colores de la pantalla?", respuesta: "No. Se usa en chips, etiquetas y reportes. Los colores de la barra y los botones se cambian en Colores por marca." },
      ],
      claves: ["marca", "logo", "pie legal", "nombre en WhatsApp", "desactivar marca", "nueva marca", "leyendas del comprobante"],
    },
    "PLT-06": {
      queHaces:
        "Cambias los colores con los que se ve el sistema: los generales y los de cada marca, en modo claro y oscuro. Hay una pestaña «General» y una por marca. Por cada modo eliges siete colores (primario, primario oscuro, acento, fondo, superficie, texto y texto sobre primario) y ves una vista previa con la barra, botones, una tabla y un comprobante. La tabla «Contraste calculado» revisa en los dos modos si se lee bien el texto sobre fondo, el texto sobre superficie y el texto sobre primario (necesitan un contraste mínimo, por defecto 4,5:1). Abajo están las versiones anteriores con su color primario, quién las hizo, fecha y estado. En la pestaña General está también el logo general.",
      acciones: [
        { boton: "«Guardar colores»", hace: "Guarda los colores de la pestaña abierta y pasan a regir al momento. No se puede si algún par no se lee bien. La versión anterior se conserva. Solo con permiso para administrar los colores." },
        { boton: "«Usar los generales»", hace: "Quita los colores propios de una marca: vuelve a usar los generales. Las versiones anteriores se conservan. Solo aparece en una marca con colores propios." },
        { boton: "«Subir logo» / «Cambiar» / «Quitar» (logo general)", hace: "El logo general sale en la pantalla de ingreso y en el menú, para todas las empresas y marcas. PNG, JPG o WEBP de hasta 1 MB. Al quitarlo vuelven a salir las iniciales." },
        { boton: "Selector de color o código #RRGGBB", hace: "Cambia cada color con la paleta o escribiendo su código. Un código mal escrito se marca en rojo." },
      ],
      pasos: [
        "Elige la pestaña «General» o la de una marca.",
        "Cambia los colores del modo claro y del modo oscuro, mirando la vista previa.",
        "Revisa «Contraste calculado»: todos los pares deben decir «Cumple».",
        "Pulsa «Guardar colores».",
        "Si una marca debe volver a los colores generales, abre su pestaña y pulsa «Usar los generales».",
      ],
      dudas: [
        { pregunta: "¿Por qué no se activa el botón «Guardar colores»?", respuesta: "Porque algún par de texto y fondo no se lee bien o porque no cambiaste nada. Revisa la tabla de contraste y oscurece o aclara el color que no cumple." },
        { pregunta: "¿Qué colores usa una marca sin colores propios?", respuesta: "Los generales, que son los mismos para todas las empresas del grupo. Al abrir su pestaña verás un aviso; si cambias y guardas, la marca tendrá los suyos." },
      ],
      claves: ["colores", "tema", "paleta", "modo oscuro", "contraste", "logo general", "apariencia"],
    },
    "PLT-07": {
      queHaces:
        "Ves los centros de costo a los que se imputan los gastos y costos, en árbol por área: producción, calidad, almacén, delivery, ventas, marketing, administración, finanzas y RR. HH. Arriba hay cuatro cifras: centros de costo (y activos), áreas con centros, nivel máximo usado frente al límite (por defecto 4 niveles) y centros por marca. Cada área sale en una tarjeta con su árbol, el local y la marca de cada centro si los tiene. Debajo, una tabla con código, nombre, área, de qué centro depende, nivel, local, marca y estado, con buscador por código o nombre y filtros por área y estado. Un centro que ya no se usa se desactiva.",
      acciones: [
        { boton: "«Nuevo centro de costo»", hace: "Abre el formulario para crear un centro raíz o con padre. Solo con permiso para administrar centros de costo." },
        { boton: "«+ hijo»", hace: "En el árbol, crea un centro debajo de otro. No aparece en los centros que ya están en el último nivel." },
        { boton: "Clic en un centro o en una fila", hace: "Abre el centro para editarlo, con su nivel, sus centros de abajo y cuántos gastos tiene imputados." },
        { boton: "«Crear centro» / «Guardar cambios»", hace: "Pide código de 2 a 12 letras, números o guiones (único), nombre, área y estado. «Depende de», local y marca son opcionales; el local y la marca deben ser de la misma empresa. Un hijo toma el área de su padre, y si cambias el área de un centro, sus centros de abajo también cambian. No se permiten ciclos ni pasar el límite de niveles." },
        { boton: "«Activar» / «Desactivar»", hace: "Marca varias filas y cámbiales el estado. Un centro inactivo no admite gastos ni costos nuevos; lo ya imputado no cambia y sus centros de abajo siguen como están." },
      ],
      pasos: [
        "Pulsa «Nuevo centro de costo», o «+ hijo» junto al centro del que dependerá.",
        "Escribe el código (por ejemplo VEN-WEB) y el nombre.",
        "Si no tiene padre, elige el área; si tiene padre, toma la del padre.",
        "Si el costo es de un local o de una marca, elígelo.",
        "Pulsa «Crear centro».",
      ],
      dudas: [
        { pregunta: "¿Por qué no puedo elegir cierto centro como padre?", respuesta: "Porque está en el último nivel permitido, es de otra empresa o está debajo del centro que editas (se formaría un ciclo)." },
        { pregunta: "¿Qué pasa con los gastos si desactivo un centro?", respuesta: "Los ya imputados se quedan como están. Solo deja de admitir gastos y costos nuevos." },
      ],
      claves: ["centro de costo", "imputar gastos", "árbol de costos", "área", "centro de costos", "nuevo centro"],
    },
    // De Series y numeración en adelante: contenido/plt-2.ts.
    ...pantallasPlt2,
  },
  preguntas: [
    {
      pregunta: "¿En qué orden configuro la empresa por primera vez?",
      respuesta:
        "Sigue el Asistente de configuración inicial: datos de la empresa, marcas y colores, locales, centros de costo, series, usuarios iniciales, medios de pago y módulos. Cada paso te lleva a su pantalla y se marca solo cuando el dato está completo.",
    },
    {
      pregunta: "¿Por qué no puedo registrar un documento con fecha de un mes pasado?",
      respuesta:
        "Porque ese mes está cerrado en Períodos. Un mes cerrado no admite documentos con esa fecha en ningún módulo. Quien tiene permiso puede reabrirlo con motivo, siempre que no haya meses posteriores cerrados.",
    },
    {
      pregunta: "¿Se puede borrar una empresa, un local, una marca o una serie?",
      respuesta:
        "No. Se desactivan para conservar su historial: dejan de aparecer en los selectores y no admiten documentos nuevos, pero lo anterior se sigue consultando.",
    },
    {
      pregunta: "¿Qué pasa con los datos si apago un módulo?",
      respuesta:
        "Se ocultan sus pantallas, botones e indicadores y sus permisos dejan de valer, pero todo lo registrado se conserva. Al volver a encenderlo, aparece como estaba.",
    },
    {
      pregunta: "¿Por qué me dice que llegué al límite de mi plan?",
      respuesta:
        "Las empresas, los locales y las marcas activas cuentan para los límites de tu plan. Desactiva lo que ya no uses o cambia de plan en Mi suscripción.",
    },
  ],
};
