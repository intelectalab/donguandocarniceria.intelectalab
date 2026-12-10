// Ayuda del módulo Recetas y formulación. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaRec: AyudaModulo = {
  modulo: "REC",
  resumen:
    "Aquí se guarda la receta oficial de cada producto elaborado (embutidos, caldos, mermeladas, mantecas, curados y otros) con sus versiones: ingredientes y aditivos con su código SIN, pasos, puntos de control, alérgenos, vida útil y costo por kg. Una versión nace en borrador, pasa a revisión y la aprueba Calidad; una versión aprobada ya no cambia.",
  pantallas: {
    "REC-01": {
      queHaces:
        "Ves todas las recetas de tus marcas en una lista: código, nombre y producto, marca, tipo, la versión vigente (aprobada), la versión en curso (borrador o en revisión), el rendimiento esperado, el costo estándar por kg (si puedes ver costos) y los alérgenos. Arriba tienes las cifras de recetas activas, en revisión, borradores y la de costos que variaron de más (o, sin permiso de costos, la de puntos de control). Al pulsar una receta se abre su ficha con todas sus versiones.",
      acciones: [
        {
          boton: "Nueva receta",
          hace: "Crea la receta y su versión 1 en borrador. Pide el producto terminado, un código que empieza con «RC-», nombre, tipo, kg base de salida, presentación por defecto y línea de producción. La versión toma la vida útil y conservación del producto y te lleva directo a sus ingredientes. Solo aparece para quien crea y edita recetas.",
        },
        {
          boton: "Filtros «Tipo» y «Versión vigente»",
          hace: "Filtran por tipo de receta y por si tienen o no una versión aprobada. El buscador encuentra por código, receta, producto o marca.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Recetas activas» quita el filtro de versión vigente; «En revisión» abre Revisión y aprobación; la de costo que varió abre Costo de la receta.",
        },
        {
          boton: "Clic en una receta",
          hace: "Abre su ficha: producto, marca, tipo, presentación por defecto, línea, estado y la tabla «Versiones» con kg base, rendimiento, costo por kg y fechas de aprobación y retiro. Pulsa una versión para abrirla en el editor.",
        },
        {
          boton: "«Editar receta», «Escalar», «Ficha técnica»",
          hace: "«Editar receta» cambia nombre, tipo, estado, presentación por defecto y línea; los ingredientes, pasos y controles se cambian en una versión. «Escalar» y «Ficha técnica» aparecen si la receta tiene versión vigente.",
        },
        {
          boton: "«Nueva versión» / «Abrir v…»",
          hace: "«Nueva versión» crea un borrador copiado de la vigente; solo aparece si no hay otra versión en curso. Si ya hay un borrador o una versión en revisión, ves «Abrir» con su número para seguir con ella.",
        },
      ],
      pasos: [
        "Usa el buscador o los filtros para ubicar la receta.",
        "Revisa en la fila su versión vigente y si tiene una versión en curso.",
        "Pulsa la receta para ver su ficha y sus versiones.",
        "Para cambiar la receta, pulsa «Nueva versión» (o «Abrir» si ya hay una en curso) y edítala.",
        "Para una receta nueva, pulsa «Nueva receta», completa los datos y pulsa «Crear receta y versión 1».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué veo el aviso «Receta reservada»?",
          respuesta:
            "La receta completa la ven quienes la editan, la aprueban o ven su costo. En producción ves los kg de tu orden en la orden de producción.",
        },
        {
          pregunta: "¿Por qué no aparece «Nueva versión»?",
          respuesta:
            "La receta ya tiene una versión en borrador o en revisión: termínala antes de crear otra. También puede ser que tu rol no edite recetas.",
        },
      ],
      claves: ["lista de recetas", "fórmula", "receta oficial", "crear receta", "versiones", "embutidos"],
    },

    "REC-02": {
      queHaces:
        "Editas los datos generales de una versión: kg base de salida, vida útil, conservación, notas y empaques por lote. Arriba ves los kg de ingredientes, el rendimiento esperado (kg base entre kg de ingredientes, en %), la merma esperada y el costo estándar por kg o la vida útil. A la derecha está el historial de la versión con quién la creó, aprobó o retiró, sus alérgenos y las advertencias que quedaron al aprobarla. Solo se edita mientras está en borrador.",
      acciones: [
        {
          boton: "Selector de versión y enlaces de la versión",
          hace: "Elige la receta y versión que vas a trabajar. Los enlaces «Versión», «Ingredientes», «Pasos», «Puntos de control», «Revisión», «Escalado», «Costo» y «Ficha técnica» llevan a las otras pantallas con la misma versión.",
        },
        {
          boton: "Guardar",
          hace: "Guarda kg base, vida útil, conservación, notas y empaques. Los kg base deben ser mayores que cero y la vida útil de 1 día o más; cada empaque va por unidad o por kg con una cantidad mayor que cero.",
        },
        {
          boton: "Agregar empaque",
          hace: "Agrega una línea de empaque (bandeja, tripa, etiqueta…) por unidad o por kg producido. La «X» la quita.",
        },
        {
          boton: "Enviar a revisión",
          hace: "Pasa el borrador a «En revisión» y avisa a Calidad. Necesita al menos un ingrediente. Mientras está en revisión no se edita.",
        },
        {
          boton: "Revisar y aprobar",
          hace: "Aparece en una versión en revisión y abre Revisión y aprobación.",
        },
        {
          boton: "Nueva versión desde esta",
          hace: "En una versión aprobada o retirada, crea un borrador nuevo copiando esta versión. No se puede si la receta ya tiene otra versión en curso.",
        },
        {
          boton: "Borrar",
          hace: "Borra el borrador con sus ingredientes, pasos y puntos de control, y te devuelve a la lista de recetas. Solo en borrador.",
        },
      ],
      pasos: [
        "Elige la receta y la versión en el selector.",
        "Escribe los kg base de salida: lo que sale de un lote base.",
        "Escribe la vida útil en días y elige la conservación.",
        "Agrega los empaques del lote y anota en «Notas de la versión» qué cambia frente a la anterior.",
        "Pulsa «Guardar». Revisa que el rendimiento esperado salga en verde.",
        "Cuando ingredientes, pasos y puntos de control estén listos, pulsa «Enviar a revisión».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cambiar nada?",
          respuesta:
            "La versión está en revisión, aprobada o retirada. Una en revisión vuelve a borrador desde Revisión y aprobación; una aprobada no cambia: crea una versión nueva desde ella.",
        },
        {
          pregunta: "¿Por qué el rendimiento sale en rojo?",
          respuesta:
            "Está fuera del rango permitido (desde 1 % hasta el máximo que muestra la tarjeta). Revisa los kg base de salida o los kg de los ingredientes; así no se aprueba.",
        },
        {
          pregunta: "¿Es obligatoria la vida útil?",
          respuesta: "Puedes guardar sin ella, pero una versión sin vida útil en días no se aprueba.",
        },
      ],
      claves: ["editar versión", "kg base", "rendimiento", "merma", "vida útil", "conservación", "empaques"],
    },

    "REC-03": {
      queHaces:
        "Ves y editas los ingredientes de la versión: producto o insumo, kg por lote, % del total, tolerancia de pesaje, aditivo con su código SIN, dosis en ppm con su límite y alérgeno. Si puedes ver costos, también el costo promedio y el importe de cada uno. Debajo están los alérgenos de la versión y la validación de cada aditivo. Solo se cambian en borrador.",
      acciones: [
        {
          boton: "Agregar ingrediente",
          hace: "Pide el producto o insumo, los kg por lote base (hasta 4 decimales), la tolerancia de pesaje (de 0 % a 100 %, por defecto 2 %), si es aditivo y el alérgeno. Si el insumo está ligado a un aditivo del catálogo, se marca solo como aditivo con su SIN.",
        },
        {
          boton: "Es aditivo / «Aditivo del catálogo»",
          hace: "Un aditivo exige elegir su aditivo del catálogo con código SIN. Mientras llenas, ves la dosis en ppm y si está dentro del límite, lo supera o no tiene límite cargado.",
        },
        {
          boton: "Lápiz «Editar» / papelera «Quitar»",
          hace: "Cambia los datos del ingrediente o lo quita de la versión, con confirmación. También puedes pulsar la fila para editarla.",
        },
        {
          boton: "Alérgenos de la versión",
          hace: "Junta los alérgenos de todos los ingredientes y aditivos. No se escriben a mano y se fijan al aprobar.",
        },
        {
          boton: "Validación de aditivos",
          hace: "Muestra en verde los aditivos dentro de su límite, en amarillo los que no tienen límite cargado (se puede aprobar, pero queda registrado) y en rojo los que lo superan o no tienen código SIN (así no se aprueba).",
        },
      ],
      pasos: [
        "Elige la versión en borrador en el selector.",
        "Pulsa «Agregar ingrediente» y elige el producto o insumo.",
        "Escribe los kg por lote base y la tolerancia de pesaje.",
        "Si es un aditivo, marca «Es aditivo», elige su código SIN y revisa la dosis.",
        "Escribe el alérgeno si lo tiene (mostaza, apio, sulfitos, gluten…) y pulsa «Agregar».",
        "Revisa el total de kg por lote y la validación de aditivos.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se calcula la dosis en ppm?",
          respuesta:
            "Kg del aditivo entre kg totales de ingredientes, por un millón. Si cambias los kg de otros ingredientes, la dosis también cambia.",
        },
        {
          pregunta: "¿Por qué un aditivo no aparece para elegir?",
          respuesta: "Está inactivo en el catálogo de aditivos o todavía no existe. Pide a Calidad que lo active o lo cree.",
        },
      ],
      claves: ["insumos", "kg por lote", "aditivos", "código SIN", "ppm", "dosis", "alérgenos", "tolerancia de pesaje"],
    },

    "REC-04": {
      queHaces:
        "Mantienes el catálogo de aditivos: código SIN, nombre, función, límite máximo en ppm con la norma de la que sale, alérgeno, en cuántas versiones se usa y su estado. Arriba ves cuántos aditivos hay, cuántos tienen límite cargado, cuántos no y cuántos se usan en recetas. Sin límite cargado, la aprobación de una receta avisa y queda registrada.",
      acciones: [
        {
          boton: "Nuevo aditivo",
          hace: "Pide código SIN (como 250, 451(i) o 1422), nombre, función, estado, límite máximo en ppm, norma o fuente del límite, alérgeno e insumo de almacén. Si pones límite, la fuente es obligatoria; el límite vacío significa «sin límite». No se repite un código SIN. Solo lo ven Calidad y el jefe de producción.",
        },
        {
          boton: "Filtros «Función» y «Límite»",
          hace: "Filtran por función (conservante, antioxidante, espesante, acidulante…) y por si tienen límite cargado. El buscador encuentra por SIN, nombre o alérgeno.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Aditivos» quita el filtro de límite; «Con límite cargado» y «Sin límite» filtran la lista.",
        },
        {
          boton: "Clic en un aditivo",
          hace: "Abre su ficha con función, límite, fuente, alérgeno, insumo de almacén y estado, y la tabla «Uso en recetas» con cada versión, sus kg y su dosis. La dosis en rojo supera el límite. Desde ahí pulsas «Editar».",
        },
        {
          boton: "Insumo de almacén",
          hace: "Liga el aditivo a un insumo. Al elegir ese insumo en los ingredientes de una receta, se marca solo como aditivo con su SIN.",
        },
      ],
      pasos: [
        "Busca el aditivo por su código SIN o su nombre.",
        "Si no existe, pulsa «Nuevo aditivo».",
        "Escribe el código SIN, el nombre y elige la función.",
        "Escribe el límite máximo en ppm y la norma de la que sale, o déjalo vacío si no hay límite.",
        "Completa el alérgeno y el insumo de almacén si aplica, y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si un aditivo no tiene límite?",
          respuesta:
            "La receta que lo use se puede aprobar, pero la validación muestra un aviso y la aprobación queda registrada con esa advertencia. Lo mejor es que Calidad cargue el límite con su norma.",
        },
        {
          pregunta: "¿Por qué no veo «Nuevo aditivo»?",
          respuesta: "El catálogo lo editan solo Calidad y el jefe de producción. Los demás lo consultan.",
        },
      ],
      claves: ["aditivos", "código SIN", "conservante", "límite máximo", "ppm", "norma", "catálogo"],
    },

    "REC-05": {
      queHaces:
        "Ves y editas los pasos de la versión en orden: descripción, tiempo, equipo que usan (olla, cocina, embutidora, selladora, molino, ahumador…) y los puntos de control colgados de cada paso, en rojo si son críticos. Arriba ves el número de pasos, el tiempo total (incluye reposos y curados) y cuántos puntos de control hay. Solo se cambian en borrador.",
      acciones: [
        {
          boton: "Agregar paso",
          hace: "Pide la descripción (obligatoria), el tiempo en minutos (un reposo de 12 h son 720) y el equipo. El paso se agrega al final.",
        },
        {
          boton: "Flechas «Subir» y «Bajar»",
          hace: "Cambian el orden del paso. El primero no sube y el último no baja.",
        },
        {
          boton: "Lápiz «Editar» / papelera «Quitar»",
          hace: "Cambia el paso o lo quita con confirmación. Si el paso tenía puntos de control, esos puntos quedan sin paso.",
        },
        {
          boton: "Columna «Control»",
          hace: "Muestra los puntos de control de cada paso; se agregan en la pantalla Puntos de control.",
        },
      ],
      pasos: [
        "Elige la versión en borrador en el selector.",
        "Pulsa «Agregar paso» y describe lo que se hace, con temperaturas o medidas si importan.",
        "Escribe el tiempo en minutos y elige el equipo; pulsa «Guardar».",
        "Repite con cada paso y ordénalos con las flechas.",
        "Ve a Puntos de control para colgar de cada paso lo que se mide.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo los botones para editar?",
          respuesta: "La versión no está en borrador o tu rol no edita recetas. Una versión aprobada no cambia: crea una nueva.",
        },
      ],
      claves: ["pasos", "procedimiento", "modo de preparación", "tiempo", "equipo", "orden de pasos"],
    },

    "REC-06": {
      queHaces:
        "Ves y editas los puntos de control de la versión: código, variable que se mide (temperatura interna, tiempo, pH, % de salmuera, °Brix, actividad de agua u otra), rango mínimo y máximo con su unidad, paso al que pertenece, si es crítico y la acción correctiva. Arriba ves cuántos puntos hay y si la receta cumple con el punto crítico de temperatura o tiempo. Solo se cambian en borrador.",
      acciones: [
        {
          boton: "Agregar punto",
          hace: "Pide código (sugiere PC1, PC2…), variable, mínimo, máximo, unidad (se sugiere al elegir la variable), paso, si es crítico y la acción correctiva. El mínimo no puede ser mayor que el máximo y no se repite un código en la misma versión.",
        },
        {
          boton: "Es crítico",
          hace: "Marca el punto como crítico: si la lectura sale del rango, el lote se detiene.",
        },
        {
          boton: "Lápiz «Editar» / papelera «Quitar»",
          hace: "Cambia el punto o lo quita con confirmación. También puedes pulsar la fila para editarlo.",
        },
        {
          boton: "Tarjeta «Punto crítico de temperatura o tiempo»",
          hace: "Dice «Cumple», «Falta» o «No aplica» según el tipo de receta. Embutidos, caldos, mermeladas, mantecas y curados necesitan al menos uno.",
        },
        {
          boton: "Tarjeta «Lecturas fuera de rango»",
          hace: "Por ahora muestra una raya: esas lecturas llegan con las órdenes de producción.",
        },
      ],
      pasos: [
        "Primero arma los pasos de la versión.",
        "Pulsa «Agregar punto» y elige la variable, por ejemplo temperatura interna.",
        "Escribe el mínimo, el máximo y la unidad, y elige el paso donde se mide.",
        "Marca «Es crítico» si salir del rango debe detener el lote.",
        "Escribe la acción correctiva y pulsa «Guardar».",
        "Revisa que la tarjeta del punto crítico diga «Cumple» o «No aplica».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué dice «Falta un punto crítico»?",
          respuesta:
            "La receta es de un tipo cocido o curado y no tiene un punto crítico de temperatura interna o de tiempo. Sin él, la versión no se aprueba.",
        },
        {
          pregunta: "¿Es obligatoria la acción correctiva?",
          respuesta: "Sí. Cada punto necesita su rango y qué hacer si la lectura sale de él.",
        },
      ],
      claves: ["puntos de control", "punto crítico", "temperatura interna", "pH", "salmuera", "acción correctiva", "HACCP"],
    },

    "REC-07": {
      queHaces:
        "Calidad revisa una versión en revisión o en borrador antes de aprobarla. Ves la lista de validaciones (ingredientes, vida útil, aditivos y su dosis, punto crítico, puntos de control, rendimiento y quién la creó) marcadas como «OK», «Aviso» o «Bloquea», y la comparación con la versión vigente o anterior: kg base, kg de ingredientes, rendimiento, vida útil, conservación, costo por kg, alérgenos, pasos y puntos de control, y el cambio de cada ingrediente. Arriba ves cuántas versiones esperan revisión, cuántas están en borrador y cuántas se aprobaron en 30 días.",
      acciones: [
        {
          boton: "Aprobar versión",
          hace: "Aprueba la versión, fija sus alérgenos, rendimiento y costo estándar, y pasa la vigente anterior a retirada. Solo lo hace quien tiene el permiso de aprobar recetas (Calidad o gerencia) y no creó la versión; se bloquea mientras haya alguna validación en «Bloquea». Los avisos quedan registrados.",
        },
        {
          boton: "Devolver a borrador",
          hace: "Solo en una versión en revisión. Pide escribir qué debe corregirse (al menos 5 caracteres) y el autor recibe tu comentario. Lo pueden hacer quien edita y quien aprueba recetas.",
        },
        { boton: "Ver versión", hace: "Abre la versión en el editor." },
        {
          boton: "Selector de versión",
          hace: "Muestra las versiones en revisión y en borrador. Sin elegir, abre primero la que espera revisión.",
        },
      ],
      pasos: [
        "Elige la versión que vas a revisar; empieza por las que están en revisión.",
        "Lee las validaciones: todo lo que dice «Bloquea» debe corregirse antes de aprobar.",
        "Compara con la versión vigente: ingredientes nuevos, quitados o con otros kg, y los cambios de rendimiento, alérgenos y costo.",
        "Si algo está mal, pulsa «Devolver a borrador» y escribe qué corregir.",
        "Si todo está bien, pulsa «Aprobar versión» y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo aprobar una versión que hice yo?",
          respuesta: "Quien crea la versión no la aprueba: debe aprobarla otra persona con el permiso de aprobar recetas.",
        },
        {
          pregunta: "¿Qué pasa con la versión anterior al aprobar?",
          respuesta:
            "Pasa a retirada. Una receta tiene una sola versión vigente, y es la que usa la orden de producción.",
        },
      ],
      claves: ["aprobar receta", "revisión", "Calidad", "devolver", "validaciones", "comparar versiones"],
    },

    "REC-08": {
      queHaces:
        "Escribes los kg que quieres producir y ves cuánto lleva de cada ingrediente. El factor es kg deseados entre kg base, y cada ingrediente es su kg base por el factor, redondeado a 3 decimales. La orden de producción usa este mismo cálculo. Es una pantalla de consulta: no guarda nada.",
      acciones: [
        {
          boton: "Selector de versión y «Kg deseados»",
          hace: "Elige una versión aprobada y escribe los kg a producir (por defecto 25). El cálculo se actualiza solo.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "Muestran el factor de escala, los kg de ingredientes, el rendimiento esperado y, si puedes ver costos, el costo estándar del lote.",
        },
        {
          boton: "Tabla de ingredientes",
          hace: "Para cada ingrediente ves kg base, kg escalados, tolerancia en kg y stock liberado. El stock en rojo no alcanza para esa cantidad.",
        },
      ],
      pasos: [
        "Elige la receta y su versión aprobada.",
        "Escribe los kg que quieres producir.",
        "Revisa el factor y los kg escalados de cada ingrediente.",
        "Mira la columna «Stock liberado»: si alguno sale en rojo, no hay suficiente para ese lote.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué sale el aviso de versión no aprobada?",
          respuesta: "Elegiste una versión que no está aprobada. La orden de producción solo usa la versión vigente.",
        },
      ],
      claves: ["escalar receta", "factor", "cantidad a producir", "kg por lote", "calcular ingredientes"],
    },

    "REC-09": {
      queHaces:
        "Ves el costo por kg de cada receta aprobada: el que se fijó al aprobar, el de hoy con el costo promedio de cada insumo y la variación entre los dos, ordenadas de mayor a menor variación. Arriba ves la variación promedio, cuántas recetas pasan el límite de aviso y cuántas recetas aprobadas hay. Solo la ven quienes tienen permiso de costos.",
      acciones: [
        {
          boton: "Recalcular y avisar",
          hace: "Guarda el costo de hoy de cada receta aprobada y avisa al jefe de producción de las que variaron más que el límite. No cambia el costo fijado al aprobar.",
        },
        {
          boton: "Clic en una receta",
          hace: "Abre el detalle con cada ingrediente: kg por lote, costo promedio, importe y % del costo; y el costo del lote base, los kg base, el costo por kg hoy, el costo al aprobar y la variación.",
        },
        {
          boton: "Columnas «Al aprobar», «Hoy», «Variación» y «Último recálculo»",
          hace: "La variación en rojo pasa el límite de aviso. «Último recálculo» muestra cuándo se pulsó «Recalcular y avisar».",
        },
      ],
      pasos: [
        "Revisa la cifra de recetas sobre el límite.",
        "Mira las primeras filas: son las que más variaron.",
        "Pulsa una receta para ver qué insumo pesa más en su costo.",
        "Pulsa «Recalcular y avisar» para guardar el costo de hoy y avisar al jefe de producción.",
      ],
      dudas: [
        {
          pregunta: "¿De dónde sale el costo de cada insumo?",
          respuesta:
            "Del costo promedio del stock en almacén. Si el insumo no tiene stock, se usa su costo estándar; al pasar el cursor sobre el nombre ves cuál se usó.",
        },
        {
          pregunta: "¿Recalcular cambia el costo de la receta?",
          respuesta: "No. El costo al aprobar queda igual; el recálculo solo guarda el de hoy para comparar y avisar.",
        },
      ],
      claves: ["costo de receta", "costo por kg", "variación de costo", "costo promedio", "recalcular"],
    },

    "REC-10": {
      queHaces:
        "Ves la ficha técnica de una versión, lista para imprimir o guardar en PDF: marca y empresa, producto, registro sanitario con su vencimiento, ingredientes de mayor a menor con su %, aditivos con su función, código SIN y dosis, alérgenos, vida útil, conservación, presentaciones y controles del proceso. Al pie dice cuándo y quién la aprobó. Es una pantalla de solo lectura.",
      acciones: [
        { boton: "Imprimir / PDF", hace: "Abre la impresión del navegador. Elige tu impresora o «Guardar como PDF»." },
        {
          boton: "Selector de versión",
          hace: "Elige la receta y versión. Si la versión no está aprobada, la ficha sale como borrador de ficha.",
        },
        {
          boton: "Registro sanitario",
          hace: "Sale del registro sanitario del producto. Si ya venció, ves la etiqueta «Vencido»; si no tiene, dice «no aplica».",
        },
      ],
      pasos: [
        "Elige la receta y su versión aprobada.",
        "Revisa ingredientes, aditivos, alérgenos y el registro sanitario.",
        "Pulsa «Imprimir / PDF» y elige imprimir o guardar como PDF.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el registro sanitario sale vencido?",
          respuesta: "La fecha de vencimiento del registro del producto ya pasó. Pide a Calidad que lo renueve y lo actualice.",
        },
      ],
      claves: ["ficha técnica", "imprimir receta", "PDF", "registro sanitario", "etiqueta", "alérgenos"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué estados tiene una versión de receta?",
      respuesta:
        "Borrador (se edita), En revisión (espera a Calidad), Aprobada (es la vigente y ya no cambia) y Retirada (la reemplazó otra aprobada). Una receta tiene una sola versión vigente y una sola versión en curso a la vez.",
    },
    {
      pregunta: "¿Cómo cambio una receta que ya está aprobada?",
      respuesta:
        "Crea una versión nueva desde la vigente («Nueva versión» en la lista de recetas o «Nueva versión desde esta» en el editor), haz los cambios, envíala a revisión y que Calidad la apruebe. Al aprobarla, la anterior pasa a retirada.",
    },
    {
      pregunta: "¿Qué necesita una versión para aprobarse?",
      respuesta:
        "Ingredientes, vida útil en días, rendimiento dentro del rango, aditivos con código SIN y dosis dentro del límite, puntos de control con rango y acción correctiva y, si es embutido, caldo, mermelada, manteca o curado, un punto crítico de temperatura interna o de tiempo. La aprueba alguien con permiso que no la creó.",
    },
    {
      pregunta: "¿Quién ve la receta completa y su costo?",
      respuesta:
        "La receta la ven quienes la editan, la aprueban o ven su costo; en producción solo ves los kg de tu orden. El costo lo ven quienes tienen permiso de costos, como el jefe de producción, gerencia o contabilidad.",
    },
  ],
};
