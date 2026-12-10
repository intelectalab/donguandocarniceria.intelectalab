// Ayuda del módulo Catálogo y listas de precio. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaCat: AyudaModulo = {
  modulo: "CAT",
  resumen:
    "Aquí vive todo lo que vende cada marca, una sola vez: productos, variantes por corte con su modo de venta y su peso, listas de precio por canal y tipo de cliente, combos, publicación web, registros sanitarios y etiquetas de balanza. Una variante sin precio vigente en un canal no se puede vender en ese canal.",
  pantallas: {
    "CAT-01": {
      queHaces:
        "Ves todos los productos de tus marcas en una lista. Arriba tienes las cifras de la vista: «Productos activos», «Variantes vendibles», «Cobertura de precios WhatsApp» y «Registros por vencer o vencidos». Cada producto muestra su marca, cuántas variantes activas tiene, el precio vigente de WhatsApp (uno solo o el rango entre sus variantes), el estado de su registro sanitario, los lotes bloqueados, si está publicado en la web y si está activo. Si hay variantes activas sin precio de WhatsApp, un aviso amarillo te dice cuáles.",
      acciones: [
        {
          boton: "Nuevo producto",
          hace: "Abre la Ficha del producto con el formulario de alta. Solo aparece si tu rol administra el catálogo.",
        },
        { boton: "Simulador de precio", hace: "Abre el Simulador de precio para ver qué precio se cobraría en un caso concreto." },
        {
          boton: "Pestañas «Productos de venta», «Insumos, materia prima y empaques» y «Todos»",
          hace: "Separan lo que se vende de lo que solo se usa en producción o empaque. Las cifras de arriba siguen a la pestaña elegida.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Marca» (si ves varias), «Línea», «Categoría», «Estado», «Almacenamiento» (refrigerado, congelado o ambiente) y «Web». El buscador encuentra por nombre, código o SKU.",
        },
        { boton: "Clic en un producto", hace: "Abre su Ficha del producto con datos, variantes, precios e historial." },
      ],
      pasos: [
        "Elige la pestaña: «Productos de venta» para lo que se vende.",
        "Usa los filtros de línea, categoría, estado, almacenamiento o web para acotar la lista.",
        "Mira la columna «Precio WhatsApp»: «Sin precio» en rojo significa que ese producto no se puede vender por ese canal.",
        "Revisa la columna «Registro sanitario» para ver los registros vencidos o por vencer y los lotes bloqueados.",
        "Haz clic en el producto para abrir su ficha.",
      ],
      dudas: [
        {
          pregunta: "¿Qué significa «Sin precio» en la columna de WhatsApp?",
          respuesta:
            "Ninguna lista de precio activa tiene hoy un precio para ese producto en el canal WhatsApp. Hasta que se cargue en Precios de la lista, no se puede vender por ese canal.",
        },
        {
          pregunta: "¿Por qué no veo «Nuevo producto»?",
          respuesta: "Crear y editar productos es solo para quien administra el catálogo. Puedes consultar la lista y las fichas.",
        },
      ],
      claves: ["lista de productos", "catálogo", "buscar producto", "SKU", "sin precio", "insumos"],
    },

    "CAT-02": {
      queHaces:
        "Ves la ficha completa de un producto: código, marca, categoría, línea, tipo (bien, servicio, combo, insumo o empaque), origen, almacenamiento, vida útil, control por lote, afectación del IGV, código SUNAT, si admite descuento y si ya tiene ventas. A la derecha está el registro sanitario (autoridad, número, vencimiento, semáforo y certificado) y sus datos web. Abajo, en pestañas, sus variantes, sus precios por lista, sus componentes si es combo y el historial de cambios.",
      acciones: [
        { boton: "Producto", hace: "El selector de arriba cambia de producto sin volver a la lista." },
        {
          boton: "Nuevo producto / «Editar»",
          hace: "Abre el formulario con código (único en la empresa), nombre, marca, categoría, tipo, origen, almacenamiento, vida útil, afectación del IGV, código SUNAT de 8 dígitos, registro sanitario, «Controla lote», «Admite descuento» y estado. Un producto DIGESA activo exige número de registro y vencimiento.",
        },
        {
          boton: "Copiar a otra marca",
          hace: "Crea un producto nuevo con los mismos datos para otra de tus marcas. Úsalo porque un producto es de una sola marca y, si ya tiene ventas, su marca no se cambia.",
        },
        {
          boton: "Inactivar / «Activar»",
          hace: "Inactivar pide confirmación: el producto y sus variantes activas dejan de venderse en pedidos, mostrador y la web. No se borra. Al activarlo, sus variantes se activan una por una en Variantes y cortes.",
        },
        {
          boton: "Pestañas «Variantes y cortes», «Precios por lista», «Componentes del combo» e «Historial»",
          hace: "Muestran sus presentaciones con modo de venta, peso, PLU y precio de WhatsApp; los precios vigentes hoy en cada lista; las partes del combo; y quién creó o modificó el producto o sus variantes y cuándo.",
        },
      ],
      pasos: [
        "Elige el producto en el selector de arriba o llega desde la lista de productos.",
        "Revisa los avisos rojos o amarillos: registro sanitario vencido o faltante, o lotes bloqueados.",
        "Revisa los datos del producto y el registro sanitario.",
        "Si necesitas cambiar algo, pulsa «Editar», corrige y pulsa «Guardar cambios».",
        "Abre la pestaña «Precios por lista» para confirmar que tiene precio en los canales donde se vende.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cambiar la marca del producto?",
          respuesta:
            "El producto ya tiene ventas con esa marca. Para venderlo en otra marca, usa «Copiar a otra marca» y se crea un producto aparte.",
        },
        {
          pregunta: "¿Por qué no puedo cambiar la afectación del IGV?",
          respuesta:
            "En un producto con ventas, ese cambio solo lo hace quien tiene un permiso especial, y pide un motivo de al menos 10 caracteres que queda en la auditoría.",
        },
        {
          pregunta: "¿Qué pasa si el registro sanitario está vencido?",
          respuesta: "El producto no se publica en la web y el pedido muestra la alerta. Renuévalo en Registros sanitarios.",
        },
      ],
      claves: ["ficha", "crear producto", "editar producto", "IGV", "código SUNAT", "inactivar producto", "copiar producto"],
    },

    "CAT-03": {
      queHaces:
        "Ves las variantes: un SKU por cada corte o presentación de un producto. Cada una tiene su modo de venta (por unidad, por kg o unidad de peso variable), peso nominal, mínimo y máximo, tolerancia, PLU de balanza, cantidad mínima y múltiplo de pedido, precio de WhatsApp y estado. Arriba ves cuántas variantes hay de cada modo y cuántas tienen PLU. Si llegas desde una ficha, solo ves las de ese producto.",
      acciones: [
        {
          boton: "Nueva variante",
          hace: "Abre el formulario: producto, SKU (único en la empresa), nombre de la presentación, tipo de corte, modo de venta, pesos, tolerancia, código de barras, PLU de 5 dígitos, cantidad mínima, múltiplo, costo estándar, estado y «Publicar en la web». Solo aparece si tu rol administra el catálogo.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Marca», «Modo», «Corte» y «Estado». El buscador encuentra por SKU, nombre, código de barras o PLU.",
        },
        {
          boton: "Clic en una variante",
          hace: "Abre su detalle con todos sus datos, el stock, si tiene movimientos y sus precios vigentes en cada lista.",
        },
        {
          boton: "Editar / «Inactivar» / «Activar»",
          hace: "Están en el detalle. Una variante inactiva deja de aparecer en pedidos, mostrador y la web. No se activa una variante si su producto está inactivo.",
        },
        {
          boton: "Borrar",
          hace: "Pide confirmación y solo funciona si la variante no tiene ventas ni movimientos; sus precios se borran con ella. Si ya tiene movimientos, inactívala.",
        },
      ],
      pasos: [
        "Pulsa «Nueva variante» y elige el producto.",
        "Escribe el SKU y el nombre de la presentación, y elige el tipo de corte (solo salen los que aplican a la línea del producto).",
        "Elige el modo de venta. Para unidad de peso variable, escribe el peso nominal por unidad; el recuadro azul te muestra el cálculo y el rango que no requiere aviso al cliente.",
        "Completa peso mínimo y máximo, PLU de balanza, cantidad mínima y múltiplo de pedido si aplican.",
        "Pulsa «Crear variante». Luego dale precio en Precios de la lista para poder venderla.",
      ],
      dudas: [
        {
          pregunta: "¿Qué es «Unidad de peso variable»?",
          respuesta:
            "Se pide por unidad y se cobra por kg con el peso real, como un cuy entero. Exige el peso nominal por unidad para estimar el total del pedido.",
        },
        {
          pregunta: "¿Por qué me dice que el PLU ya está en uso?",
          respuesta: "Una etiqueta de balanza debe identificar un solo producto: dos variantes activas no pueden tener el mismo PLU.",
        },
        {
          pregunta: "¿Qué es la tolerancia?",
          respuesta:
            "Es cuánto puede alejarse el peso real del estimado sin avisar al cliente. Si la dejas vacía, vale la de la empresa.",
        },
      ],
      claves: ["SKU", "presentación", "corte", "peso variable", "PLU", "tolerancia", "código de barras"],
    },

    "CAT-04": {
      queHaces:
        "Mantienes el catálogo de tipos de corte y presentaciones (entero, sin cabeza, deshuesado, presas…) con las líneas a las que aplica cada uno. Cuando creas una variante, solo se ofrecen los cortes de la línea de su producto. Arriba ves los cortes activos, cuántas líneas tienen cortes y cuántos cortes activos no usa ninguna variante.",
      acciones: [
        {
          boton: "Nuevo corte",
          hace: "Pide código, nombre, orden, estado y las líneas a las que aplica (al menos una). El código no se repite. Solo aparece si tu rol administra el catálogo.",
        },
        { boton: "Clic en un corte", hace: "Abre el mismo formulario para editarlo, si tienes permiso." },
        { boton: "Línea", hace: "Filtra los cortes que aplican a una línea. El buscador encuentra por código o nombre." },
      ],
      pasos: [
        "Pulsa «Nuevo corte» o haz clic en uno existente.",
        "Escribe el código y el nombre, por ejemplo «Sin cabeza y sin patas».",
        "Marca las líneas a las que aplica (cuy, conejo, aves…).",
        "Ajusta el orden: el número menor aparece primero en los selectores.",
        "Pulsa «Crear corte» o «Guardar cambios».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo inactivar un corte?",
          respuesta: "Hay variantes activas que lo usan. Cámbialas de corte o inactívalas primero.",
        },
        {
          pregunta: "¿Por qué no puedo quitar una línea del corte?",
          respuesta: "Hay variantes activas de esa línea con este corte. No se quita la línea mientras las usen.",
        },
      ],
      claves: ["cortes", "presentaciones", "entero", "deshuesado", "sin cabeza", "presas"],
    },

    "CAT-05": {
      queHaces:
        "Ves las listas de precio de tus marcas: a qué marca, canales y tipos de cliente aplica cada una, su prioridad, si incluye IGV, su vigencia, cuántos precios vigentes y programados tiene y su estado. Cuando varias listas aplican a una venta, gana la de menor prioridad y, a igual prioridad, la más específica. Una lista en borrador o inactiva no se usa para vender.",
      acciones: [
        {
          boton: "Nueva lista / «Editar»",
          hace: "Pide código (único), nombre, marca (vacía = todas), prioridad (menor número gana; por defecto 100), vigencia desde y hasta, estado, «Los precios incluyen IGV», canales y tipos de cliente (sin marcar = cualquiera). Una lista para todas las marcas solo la edita quien ve todas las marcas.",
        },
        { boton: "¿Qué lista aplica?", hace: "Abre el Simulador de precio para ver qué lista y qué precio se elegirían en un caso." },
        { boton: "Clic en una lista", hace: "Abre su ficha con sus datos y los precios vigentes, programados e históricos." },
        { boton: "Activar / «Inactivar»", hace: "En la ficha. Solo una lista activa se usa para vender." },
        {
          boton: "Copiar",
          hace: "Crea una lista nueva en borrador con los precios vigentes de esta y un ajuste en % (por ejemplo 5 sube 5 %, -3 baja 3 %). Pide código, nombre, vigencia desde y prioridad.",
        },
        {
          boton: "Programar vigencia",
          hace: "Programa un cambio de toda la lista desde una fecha futura (desde mañana) con un ajuste en % y un motivo. Cada precio vigente se cierra el día anterior y se abre otro con el ajuste.",
        },
        { boton: "Ver precios", hace: "Abre Precios de la lista con esa lista elegida." },
      ],
      pasos: [
        "Pulsa «Nueva lista» o abre una existente.",
        "Elige la marca, los canales y los tipos de cliente a los que aplica.",
        "Define la prioridad y la vigencia, y marca si los precios incluyen IGV.",
        "Guarda la lista y carga sus precios en Precios de la lista.",
        "Cuando esté lista, ábrela y pulsa «Activar».",
      ],
      dudas: [
        {
          pregunta: "¿Cómo sube los precios de toda una lista desde el próximo mes?",
          respuesta:
            "Abre la lista, pulsa «Programar vigencia», elige la fecha, el ajuste en % y el motivo. Los precios actuales siguen hasta el día anterior.",
        },
        {
          pregunta: "¿Qué lista gana si dos aplican?",
          respuesta:
            "La de menor número de prioridad. Si empatan, la más específica (la que indica canal o tipo de cliente). Compruébalo en el Simulador de precio.",
        },
      ],
      claves: ["lista de precios", "tarifa", "prioridad", "vigencia", "copiar lista", "subir precios"],
    },

    "CAT-06": {
      queHaces:
        "Ves y cargas los precios de una lista: por cada variante, su base (por unidad o por kg), la cantidad mínima del tramo, el precio, el precio anterior con su variación, la vigencia y quién lo cargó. Arriba ves cuántos precios hay vigentes hoy, programados e históricos, y cuántas variantes no tienen precio en esa lista. Nada se sobreescribe: cada cambio cierra la vigencia anterior.",
      acciones: [
        { boton: "Lista", hace: "El selector de arriba elige la lista cuyos precios ves." },
        {
          boton: "Pestañas «Vigentes», «Programados», «Históricos» y «Todos»",
          hace: "Separan los precios de hoy, los que empiezan en una fecha futura y las vigencias ya cerradas. El buscador encuentra por SKU o variante.",
        },
        {
          boton: "Agregar precio",
          hace: "Eliges la variante (de la marca de la lista), precio, base, cantidad mínima, vigencia y motivo. Si la variante ya tiene precio vigente, marca «Si ya tiene un precio vigente, cerrarlo el día anterior»; sin marcar, un precio que se superpone se rechaza.",
        },
        {
          boton: "Cambiar",
          hace: "Pone un precio nuevo a esa variante desde la fecha que elijas; el precio actual se cierra el día anterior.",
        },
        {
          boton: "Cerrar",
          hace: "Termina la vigencia de un precio en el último día que indiques. Después de esa fecha la variante queda sin precio en esta lista.",
        },
        {
          boton: "Importar CSV",
          hace: "Sube un archivo o pega filas con el formato sku;precio;desde;cant_min. Primero pulsa «Revisar» para ver el precio actual, el nuevo, la diferencia y si cada fila se aplica o tiene error; luego «Aplicar». Las filas con error no se aplican.",
        },
      ],
      pasos: [
        "Elige la lista en el selector de arriba.",
        "Revisa la cifra «Variantes sin precio»: esas variantes no se pueden vender con esta lista.",
        "Pulsa «Agregar precio» para una variante nueva, o «Cambiar» en la fila de un precio vigente.",
        "Escribe el precio, la fecha desde la que vale y un motivo, y guarda.",
        "Para muchos precios a la vez, usa «Importar CSV», revisa la vista previa y aplica.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué me rechaza el precio por superponerse?",
          respuesta:
            "La variante ya tiene un precio vigente en esas fechas. Marca la opción para cerrar el anterior el día previo, o usa «Cambiar» en la fila del precio actual.",
        },
        {
          pregunta: "¿Qué es la cantidad mínima?",
          respuesta: "Es un tramo por volumen: el precio vale desde esa cantidad. Con 0 vale desde la primera unidad.",
        },
        {
          pregunta: "¿Por qué no veo «Agregar precio» ni «Importar CSV»?",
          respuesta: "Cargar precios es solo para quien administra los precios. Puedes consultarlos.",
        },
      ],
      claves: ["precios", "cambiar precio", "importar precios", "CSV", "tramo por volumen", "vigencia"],
    },

    "CAT-07": {
      queHaces:
        "Pruebas un caso y ves qué lista y qué precio elegiría el sistema, y por qué. Llenas la variante, el canal, el tipo de cliente, la fecha y la cantidad, y el resultado se actualiza solo. Es solo de consulta: no cambia nada.",
      acciones: [
        { boton: "Buscar variante / «Variante»", hace: "Busca por SKU o nombre y elige la variante vendible que quieres probar." },
        {
          boton: "Canal, «Tipo de cliente», «Fecha» y «Cantidad»",
          hace: "Definen el caso. La fecha sirve para ver precios programados; la cantidad, para ver tramos por volumen.",
        },
        {
          boton: "Cifras del resultado",
          hace: "Muestran el «Precio elegido» con su lista, el peso estimado o la cantidad, el «Importe estimado» y si la variante «Admite descuento». Debajo, «Por qué» explica la elección.",
        },
        {
          boton: "Listas evaluadas en orden",
          hace: "Tabla con cada lista de la marca, su prioridad, cuántos criterios específicos tiene, si aplica o por qué no, y su precio. La que gana lleva la etiqueta «Elegida».",
        },
      ],
      pasos: [
        "Busca y elige la variante.",
        "Elige el canal y el tipo de cliente.",
        "Ajusta la fecha (hoy o una futura) y la cantidad.",
        "Lee el precio elegido y el «Por qué».",
        "Si sale en rojo que no tiene precio, revisa en la tabla qué listas no aplican y carga el precio que falta.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué dice que no tiene precio vigente?",
          respuesta:
            "Ninguna lista activa que aplica a ese canal, tipo de cliente y fecha tiene precio para esa variante. En ese canal no se puede vender hasta cargarlo.",
        },
        {
          pregunta: "¿Qué significa el aviso amarillo de cantidad?",
          respuesta: "La cantidad no cumple el mínimo o el múltiplo de pedido de la variante. Ajusta la cantidad.",
        },
      ],
      claves: ["simulador", "qué precio", "qué lista aplica", "probar precio", "precio por canal"],
    },

    "CAT-08": {
      queHaces:
        "Ves cada combo con sus componentes: cantidad, peso estimado, porcentaje del precio, importe y stock disponible. El reparto del precio debe sumar 100 %. Arriba ves cuántos combos hay, cuántos tienen el reparto válido y cuántos no alcanzan por falta de stock de algún componente. Cada combo indica para cuántos combos alcanza el stock; el stock y el comprobante salen por componente.",
      acciones: [
        {
          boton: "Nuevo combo",
          hace: "Pide marca, código, nombre y precio público. Crea el producto combo, su variante por unidad y su precio en las listas generales activas de la marca (en B2B con 10 % menos). Después agregas los componentes. Solo aparece si tu rol administra el catálogo.",
        },
        {
          boton: "Agregar componente",
          hace: "Eliges una variante vendible activa de la misma marca, su cantidad, peso estimado (vacío: se calcula con el peso nominal) y % del precio. Un combo no contiene otro combo, no se repite un componente y el reparto no puede pasar de 100 %.",
        },
        { boton: "Clic en un componente", hace: "Abre el componente para cambiar su cantidad, peso o porcentaje." },
        {
          boton: "Quitar (papelera)",
          hace: "Pide confirmación y saca el componente del combo. El reparto dejará de sumar 100 % hasta que lo ajustes.",
        },
      ],
      pasos: [
        "Pulsa «Nuevo combo», elige la marca y escribe código, nombre y precio público.",
        "En la tarjeta del combo, pulsa «Agregar componente».",
        "Elige la variante, la cantidad y el % del precio que le toca.",
        "Repite hasta que el total diga 100 % y el aviso del combo salga en verde.",
        "Revisa «Stock disp.»: si un componente sale en rojo, no alcanza para un combo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el combo sale en rojo?",
          respuesta:
            "El reparto del precio no suma 100 %, o algún componente es otro combo o ya no es una variante vendible activa. El aviso dice qué corregir.",
        },
        {
          pregunta: "¿Para qué sirve el % del precio?",
          respuesta: "Reparte el precio del combo entre sus componentes para el comprobante y los reportes de cada producto.",
        },
      ],
      claves: ["combos", "packs", "componentes", "reparto del precio", "paquete"],
    },

    "CAT-09": {
      queHaces:
        "Ves los productos de venta de cada tienda web: título, imagen, cuántas variantes van a la web, el stock publicable, el registro sanitario, si está publicado y el estado de sincronización con la tienda (no publicado, pendiente, sincronizado o retirado). Arriba ves los productos publicados, los pendientes de envío, el porcentaje de publicados sin stock y los bloqueados por registro vencido.",
      acciones: [
        {
          boton: "Publicar / «Retirar»",
          hace: "Marca o quita el producto de la web y lo deja pendiente de envío. Al publicar por primera vez, sus variantes activas van con él. No se publica un producto inactivo, sin registro sanitario o con el registro vencido.",
        },
        {
          boton: "Enviar",
          hace: "Aparece cuando hay cambios pendientes. Manda ahora el producto a cada tienda donde está vinculado: lo publica o lo pasa a borrador según lo marcado, con su título y su descripción. Si llega bien, queda «Sincronizado»; si alguna tienda falla, sigue pendiente y te dice por qué. La imagen se sube en la tienda.",
        },
        {
          boton: "Clic en un producto",
          hace: "Abre sus datos web: «Título en la tienda» (vacío usa el nombre del producto), «Descripción», «Imagen» y las variantes que se publican, con su stock. Al guardar un producto publicado, queda pendiente de envío.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Tienda», «Web» (publicados o no) y «Sincronización». El buscador encuentra por producto o título web.",
        },
      ],
      pasos: [
        "Filtra por la tienda que vas a revisar.",
        "Haz clic en el producto y completa el título, la descripción, la imagen y las variantes que se publican; pulsa «Guardar».",
        "Pulsa «Publicar» en la fila del producto.",
        "Los cambios pendientes se envían solos en unos minutos. Si los quieres en la tienda ya, pulsa «Enviar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja publicar un producto?",
          respuesta:
            "El producto está inactivo, no tiene registro sanitario o lo tiene vencido. Renueva el registro en Registros sanitarios y vuelve a intentarlo.",
        },
        {
          pregunta: "Pulso «Enviar» y dice que no está vinculado en ninguna tienda, ¿qué hago?",
          respuesta: "El producto todavía no está unido a su producto de WooCommerce. Pide a quien maneja la tienda web que lo vincule en Tienda web → Mapeo de productos (o que lo cree en la web desde ahí) y vuelve a pulsar «Enviar».",
        },
        {
          pregunta: "¿Por qué no veo los botones «Publicar» y «Enviar»?",
          respuesta: "Publicar en la web es solo para quien tiene ese permiso. Puedes consultar el estado de cada producto.",
        },
      ],
      claves: ["tienda web", "publicar", "web", "sincronización", "título web", "imagen del producto"],
    },

    "CAT-10": {
      queHaces:
        "Ves el registro sanitario de cada producto: autoridad (SENASA para carne fresca, DIGESA para industrializados y envasados), número de registro, fecha de vencimiento, días que faltan y un semáforo: vigente, ámbar (por vencer dentro de los días de aviso), rojo (30 días o menos) y vencido o sin registro. Un producto vencido o sin registro no se publica en la web.",
      acciones: [
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Marca», «Autoridad» y «Semáforo». El buscador encuentra por producto o número de registro.",
        },
        { boton: "Ver (certificado)", hace: "Abre el certificado adjunto del registro en otra pestaña." },
        {
          boton: "Clic en un producto / «Guardar registro»",
          hace: "Abre el registro. Si tienes permiso, registras la renovación: autoridad, número, nueva fecha de vencimiento (no puede haber pasado), días de aviso propios y el certificado en PDF, JPG o PNG de hasta 5 MB. Si el producto está inactivo, puedes marcar «Activar el producto».",
        },
      ],
      pasos: [
        "Filtra por «Semáforo» rojo o vencido para ver lo urgente.",
        "Haz clic en el producto.",
        "Escribe el nuevo número de registro y la nueva fecha de vencimiento.",
        "Adjunta el certificado renovado.",
        "Pulsa «Guardar registro».",
      ],
      dudas: [
        {
          pregunta: "¿Qué son los «Días de aviso propios»?",
          respuesta:
            "Cuántos días antes del vencimiento el registro pasa a ámbar para ese producto. Si los dejas vacíos, se usan los de la empresa.",
        },
        {
          pregunta: "¿Por qué solo puedo consultar?",
          respuesta: "Renovar registros sanitarios es solo para quien tiene ese permiso.",
        },
      ],
      claves: ["registro sanitario", "SENASA", "DIGESA", "vencimiento", "certificado", "semáforo"],
    },

    "CAT-11": {
      queHaces:
        "Configuras cómo se leen las etiquetas de la balanza: código de barras EAN-13 que empieza con el prefijo, con la posición y el largo del PLU y del valor, que puede ser peso en gramos o precio en céntimos. Puedes probar la lectura de una etiqueta, generar una etiqueta de prueba y ver todas las variantes activas que tienen PLU.",
      acciones: [
        {
          boton: "Formato vigente / «Guardar formato»",
          hace: "Defines «Prefijo», «Valor», «PLU: posición», «PLU: largo», «Valor: posición» y «Valor: largo», con un motivo del cambio obligatorio. Solo lo cambia quien administra el catálogo; los demás lo ven sin editar.",
        },
        {
          boton: "Prueba de lectura / «Leer»",
          hace: "Escribe o escanea los 13 dígitos de una etiqueta y verás si el dígito de control es correcto, el PLU, la variante, el peso o el importe, el precio de mostrador, el importe y el rango de peso por unidad. Si el peso sale del rango, el mostrador pedirá confirmación.",
        },
        {
          boton: "Generar etiqueta de prueba / «Generar»",
          hace: "Eliges una variante con PLU y un peso (o importe), y se arma el código con su vista de etiqueta. El código se lee solo en la prueba de lectura. Si el valor no cabe en los dígitos del formato, te avisa.",
        },
        { boton: "Variantes con PLU de balanza", hace: "Lista de variantes activas con PLU. El buscador encuentra por PLU, SKU o nombre." },
      ],
      pasos: [
        "Revisa el «Formato vigente» y compáralo con la configuración de tu balanza.",
        "Si hay que cambiarlo, ajusta las posiciones, escribe el motivo y pulsa «Guardar formato».",
        "Imprime una etiqueta en la balanza y escribe su código en «Prueba de lectura»; pulsa «Leer».",
        "Comprueba que el PLU, la variante y el peso salgan bien.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué la lectura dice que ningún producto tiene ese PLU?",
          respuesta:
            "El código es válido, pero ninguna variante activa tiene ese PLU. Asígnalo en Variantes y cortes o revisa la posición del PLU en el formato.",
        },
      ],
      claves: ["balanza", "etiqueta", "EAN-13", "PLU", "código de barras", "peso en gramos"],
    },

    "CAT-12": {
      queHaces:
        "Consultas todos los cambios de precio por variante y lista: desde cuándo vale, el precio anterior, el nuevo, el porcentaje de cambio, hasta cuándo valió y quién lo registró, cuándo y con qué motivo. Arriba ves los cambios registrados, los de este mes, los programados y la variación promedio. Es solo de consulta: cada vigencia cerrada queda como historia y nada se sobreescribe.",
      acciones: [
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Lista» y por «Tipo» («Cambio de precio» o «Precio inicial»). El buscador encuentra por SKU, variante, lista o usuario.",
        },
        { boton: "Etiqueta «Programado»", hace: "Marca los precios que empiezan en una fecha futura." },
        { boton: "Columnas ordenables", hace: "Ordena por vigencia, SKU, precio, cambio o fecha de registro." },
      ],
      pasos: [
        "Elige la lista que quieres revisar o déjala en todas.",
        "Busca la variante por su SKU o nombre.",
        "Lee el precio anterior, el nuevo y el porcentaje de cambio.",
        "Mira la columna «Registró» para saber quién hizo el cambio, cuándo y por qué.",
      ],
      dudas: [
        {
          pregunta: "¿Qué significa «Inicial» en la columna Cambio?",
          respuesta: "Es el primer precio de esa variante en esa lista: no tenía un precio anterior con qué comparar.",
        },
      ],
      claves: ["historial", "cambios de precio", "precio anterior", "auditoría de precios", "quién cambió el precio"],
    },

    "CAT-13": {
      queHaces:
        "Ves cómo agrupa tu empresa sus productos (res, cerdo, pollo, menudencia, embutidos…). Las categorías ordenan la caja, el catálogo del pedido y la tienda web. Para cada una ves su color, código, especie o línea, cuántos productos tiene, sus ventas, kilos y unidades del periodo, dónde se muestra (caja, web o solo catálogo) y su estado. Arriba ves las categorías activas, los productos sin categoría, las ventas del periodo y la categoría que más vende.",
      acciones: [
        {
          boton: "Nueva categoría / clic en una categoría",
          hace: "Pide nombre, código, especie o línea, orden, color, estado, «Se muestra en la caja», «Se muestra en la tienda web» y una descripción para la web. No se repite el código ni el nombre. Solo para quien administra el catálogo.",
        },
        { boton: "Pestañas «7 días», «30 días» y «90 días»", hace: "Cambian el periodo de las ventas, los kilos y las unidades." },
        {
          boton: "Flechas subir y bajar",
          hace: "Cambian el orden en que se muestran las categorías. Para usarlas, quita el buscador y los filtros.",
        },
        {
          boton: "Mover productos",
          hace: "Pasa los productos marcados a otra categoría activa. Si la línea cambia, solo se mueven si los cortes de sus variantes valen para la nueva línea.",
        },
        {
          boton: "Crear las de una carnicería",
          hace: "Aparece cuando tu empresa aún no tiene categorías: crea de una vez las categorías típicas de una carnicería.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Línea», «Estado» y «Se muestra en». El buscador encuentra por categoría, código o línea.",
        },
      ],
      pasos: [
        "Pulsa «Nueva categoría» y escribe el nombre y el código.",
        "Elige la especie o línea: define qué tipos de corte se ofrecen a sus productos.",
        "Elige el color y marca si se muestra en la caja y en la tienda web.",
        "Pulsa «Crear categoría».",
        "Ordénala con las flechas para que aparezca en el lugar que quieres.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo inactivar una categoría o cambiar su línea?",
          respuesta:
            "Tiene productos activos. Primero muévelos a otra categoría con «Mover productos» y luego inactívala o cambia su línea.",
        },
        {
          pregunta: "¿Qué pasa con los productos sin categoría?",
          respuesta: "No se agrupan en la caja ni en la web. Asígnales una categoría desde la Ficha del producto.",
        },
      ],
      claves: ["categorías", "agrupar productos", "familias", "orden de la caja", "ventas por categoría"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Por qué un producto no se puede vender en un canal?",
      respuesta:
        "No tiene precio vigente en ninguna lista activa que aplique a ese canal. Revísalo en el Simulador de precio y carga el precio en Precios de la lista.",
    },
    {
      pregunta: "¿Cuál es la diferencia entre un producto y una variante?",
      respuesta:
        "El producto es lo que se vende (por ejemplo, cuy) y pertenece a una sola marca. Cada variante es un corte o presentación con su propio SKU, modo de venta, peso y precio (por ejemplo, cuy entero o en mitades).",
    },
    {
      pregunta: "¿Cómo cambio un precio sin perder el anterior?",
      respuesta:
        "En Precios de la lista pulsa «Cambiar»: el precio anterior se cierra el día previo y queda en el historial. Para toda una lista, usa «Programar vigencia» en Listas de precio.",
    },
    {
      pregunta: "¿Se puede borrar un producto o una variante?",
      respuesta:
        "Un producto no se borra: se inactiva. Una variante solo se borra si no tiene ventas ni movimientos; si los tiene, se inactiva y deja de aparecer en pedidos, mostrador y la web.",
    },
    {
      pregunta: "¿Qué bloquea la publicación en la web?",
      respuesta: "Un producto inactivo, sin registro sanitario o con el registro vencido no se publica. Renueva el registro en Registros sanitarios.",
    },
  ],
};
