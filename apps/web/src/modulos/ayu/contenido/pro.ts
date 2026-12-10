// Ayuda del módulo Órdenes de producción. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaPro: AyudaModulo = {
  modulo: "PRO",
  resumen:
    "Aquí se planifica y se registra lo que se fabrica en planta: recetas (embutidos, manteca, caldos…), despieces y envasados. Cada orden se hace en una línea del local, registra insumos, lecturas, producción, personal y equipos, y al cerrarse fija el rendimiento, la merma y el costo de los lotes producidos.",
  pantallas: {
    "PRO-01": {
      queHaces:
        "Ves las líneas de producción del local elegido arriba. Cada orden se hace en una línea: de su almacén de insumos se consume y a su almacén de salida va lo producido. La tabla muestra «Código», «Línea» con su tipo, «Local», «Insumos → salida», «Centro de costo», «Merma máx.», «Órdenes abiertas», «Último cierre» y «Estado».",
      acciones: [
        {
          boton: "Nueva línea",
          hace: "Abre el formulario para crear una línea. Solo aparece si tu rol puede crear órdenes de producción (normalmente el jefe de producción).",
        },
        {
          boton: "Clic en una línea",
          hace: "Abre la línea para editarla, si tienes permiso. El local de una línea ya creada no se cambia.",
        },
        {
          boton: "Formulario de la línea",
          hace: "Pide «Local», «Tipo» (Cortes y despiece, Envasado al vacío, Manteca, Caldos, Embutidos, Mermeladas u Otra), «Código», «Nombre», «Almacén de insumos», «Almacén de salida», «Centro de costo», «Merma máxima», «Estado» y «Notas». Los dos almacenes deben ser del mismo local. Si no eliges centro de costo, se usa el de producción del local.",
        },
        {
          boton: "Guardar",
          hace: "Guarda la línea. El código no puede repetirse. Una línea «Inactiva» ya no se puede elegir en una orden nueva.",
        },
      ],
      pasos: [
        "Revisa que arriba esté elegido el local correcto.",
        "Pulsa «Nueva línea» o haz clic en la línea que quieres cambiar.",
        "Elige el tipo de línea y escribe código y nombre.",
        "Elige el almacén de donde salen los insumos y el almacén adonde entra lo producido.",
        "Escribe la merma máxima en %: si una orden la pasa, al cerrarla se pedirá el motivo.",
        "Pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Para qué sirve la merma máxima?",
          respuesta:
            "Es el límite de merma aceptado en esa línea. Si al cerrar una orden la merma lo pasa, el cierre pide escribir el motivo de la merma.",
        },
        {
          pregunta: "¿Qué tipo de línea elijo para un despiece?",
          respuesta:
            "«Cortes y despiece». Las órdenes de despiece solo se pueden hacer en ese tipo de línea; las de envasado, en «Envasado al vacío» u «Otra».",
        },
      ],
      claves: ["línea de producción", "planta", "almacén de insumos", "merma máxima", "centro de costo", "crear línea"],
    },

    "PRO-02": {
      queHaces:
        "Ves lo que hay que producir en la semana, producto por producto (solo los que tienen receta activa con versión aprobada). Para cada uno se calcula: pedidos confirmados de la semana + stock de seguridad − stock liberado − órdenes abiertas. Si falta, sugiere los kg a producir redondeados a lotes completos de la receta. Es una pantalla de consulta: solo crea órdenes cuando tú lo pides.",
      acciones: [
        {
          boton: "Semana desde",
          hace: "Elige el día en que empieza la semana. Si no eliges, se toma el lunes de esta semana. Arriba ves los días de stock de seguridad (venta promedio de las últimas 4 semanas).",
        },
        {
          boton: "Columnas «Pedidos», «Seguridad», «Stock liberado», «Órdenes abiertas», «Falta» y «Sugerido»",
          hace: "Muestran cada parte del cálculo. «Falta» sale en ámbar cuando hay que producir. «Sugerido» indica el tamaño del lote de la receta.",
        },
        {
          boton: "Crear orden",
          hace: "Crea al momento una orden planificada con los kg sugeridos, para el primer día de la semana y en la línea de la columna «Línea» (la última que hizo esa receta en el local). Si la receta nunca se hizo en el local, no hay línea y verás un aviso. Solo aparece si puedes crear órdenes.",
        },
        {
          boton: "Clic en un producto",
          hace: "Abre Nueva orden con la receta y los kg sugeridos ya puestos, para que elijas línea, fecha y supervisor.",
        },
      ],
      pasos: [
        "Elige la semana que quieres planificar (o deja la actual).",
        "Lee el aviso de arriba: cuántos productos faltan y cuántos kg en total.",
        "Revisa la columna «Falta» de cada producto y de dónde sale (pedidos, seguridad, stock, órdenes abiertas).",
        "Pulsa «Crear orden» para crearla con lo sugerido, o haz clic en el producto para ajustarla en Nueva orden.",
      ],
      dudas: [
        {
          pregunta: "¿Qué stock cuenta en el plan?",
          respuesta:
            "Solo el stock liberado por Calidad. Los lotes en cuarentena o retenidos no se descuentan de lo que hay que producir.",
        },
        {
          pregunta: "¿Por qué «Crear orden» dice que la receta no tiene línea?",
          respuesta:
            "La línea se sugiere con la última orden de esa receta en el local. Si es la primera vez, haz clic en el producto y elige la línea en Nueva orden.",
        },
      ],
      claves: ["plan de producción", "qué producir", "necesidad", "stock de seguridad", "planificar semana", "sugerido"],
    },

    "PRO-03": {
      queHaces:
        "Ves los insumos que piden las órdenes de receta planificadas y liberadas del período, con la receta escalada a los kg de cada orden, frente al stock liberado y sin vencer del almacén de insumos de cada línea. Es solo de consulta: lo que falta lo pasas a Compras; desde aquí no se genera la orden de compra.",
      acciones: [
        {
          boton: "Desde / Hasta",
          hace: "Elige el período. Si no eliges, va de hoy a seis días después. Arriba ves cuántas órdenes entran en el cálculo.",
        },
        {
          boton: "Columnas de la tabla",
          hace: "«Insumo» (los empaques llevan la marca «empaque»), «Almacén», «Necesario», «Stock liberado», «Falta» (en rojo, o «Cubierto»), «Costo estimado» a costo estándar y «Órdenes» que lo piden.",
        },
        {
          boton: "Aviso de arriba",
          hace: "Dice cuántos insumos hay que comprar y unos cuántos soles cuestan a costo estándar, o que el stock cubre todas las órdenes.",
        },
      ],
      pasos: [
        "Elige el rango de fechas de las órdenes que quieres revisar.",
        "Lee el aviso: cuántos insumos faltan y el costo estimado.",
        "Revisa primero las filas con «Falta» en rojo; aparecen arriba.",
        "Pasa a Compras la lista de lo que falta para su pedido.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparecen los despieces?",
          respuesta:
            "El cálculo usa la receta de cada orden. Los despieces y envasados no tienen receta, así que no entran en esta pantalla.",
        },
      ],
      claves: ["insumos", "requerimiento", "qué comprar", "faltantes", "explosión de receta", "materia prima"],
    },

    "PRO-04": {
      queHaces:
        "Ves todas las órdenes del local: recetas, despieces y envasados. Arriba tienes cuatro cifras: «Abiertas», «Producido este mes», «Merma del mes» y «Cumplimiento del plan». En la tabla, el semáforo compara el rendimiento real con el esperado y el costo por kg con el estándar de la receta. Una orden con un punto crítico fuera de rango lleva la etiqueta «Desvío crítico».",
      acciones: [
        {
          boton: "Nueva orden",
          hace: "Abre la pantalla Nueva orden. Solo aparece si tu rol puede crear órdenes.",
        },
        {
          boton: "Tarjetas de cifras",
          hace: "«Abiertas» filtra las órdenes planificadas, liberadas y en proceso. Las otras tres abren el Tablero de producción.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado» (Planificada, Liberada, En proceso, Cerrada, Anulada), «Tipo» (Receta, Despiece, Envasado) y «Línea». El buscador encuentra por número de orden, producto, línea o supervisor.",
        },
        {
          boton: "Semáforo de «Rendimiento» y «Costo por kg»",
          hace: "Rendimiento: verde dentro de la tolerancia, ámbar hasta el doble y rojo si pasa más. Costo: verde hasta 5 % sobre el estándar, ámbar hasta 10 % y rojo si pasa más. La columna de costo solo se ve con permiso de costos.",
        },
        { boton: "Clic en una orden", hace: "Abre la Ficha de la orden con toda su historia." },
      ],
      pasos: [
        "Usa los filtros de estado, tipo o línea, o busca la orden por número o producto.",
        "Pulsa la tarjeta «Abiertas» para ver solo lo que está en curso.",
        "Revisa el semáforo y la etiqueta «Desvío crítico» para encontrar las órdenes con problemas.",
        "Haz clic en la orden para ver su ficha y seguir trabajándola.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo la columna «Costo por kg»?",
          respuesta: "Tu rol no tiene permiso para ver costos. Las demás cifras sí se muestran.",
        },
      ],
      claves: ["lista de órdenes", "órdenes de producción", "buscar orden", "semáforo", "producción del mes", "OP"],
    },

    "PRO-05": {
      queHaces:
        "Creas una orden de producción. Eliges el tipo (Receta, Despiece o Envasado), la línea y lo que se produce. La orden toma la versión aprobada de la receta o la plantilla activa de despiece y la deja fija. Con una receta, ves cuántas veces es el lote base y el rendimiento esperado. Al crearla te lleva a la Ficha de la orden.",
      acciones: [
        {
          boton: "Tipo y Línea",
          hace: "Las líneas se filtran por tipo: un despiece solo va en líneas de cortes y despiece; un envasado, en envasado al vacío u otra; una receta, en cualquier otra línea. La línea debe estar activa y ser de tu local.",
        },
        {
          boton: "Receta / Plantilla de despiece / Producto a envasar",
          hace: "Con «Receta» eliges la receta (ves su versión y lote base); necesita una versión aprobada. Con «Despiece» eliges la plantilla, que debe estar activa. Con «Envasado» eliges el «Producto a envasar» y la «Presentación que sale».",
        },
        {
          boton: "Kg a producir / «Kg de entrada planificados»",
          hace: "Los kg deben ser mayores que cero. En un despiece son los kg de canal o pieza que entran.",
        },
        {
          boton: "Fecha, Supervisor y Notas",
          hace: "Si no eliges fecha, se toma hoy. Si no eliges supervisor, quedas tú. Quien supervisa la orden no puede liberar su lote en Calidad.",
        },
        {
          boton: "Liberarla ahora",
          hace: "Crea la orden ya liberada, lista para registrar en planta. Si no la marcas, queda planificada y se libera después desde la Ficha de la orden.",
        },
        {
          boton: "Crear orden",
          hace: "Crea la orden con su número. Solo puede hacerlo quien tiene permiso para crear órdenes (normalmente el jefe de producción).",
        },
      ],
      pasos: [
        "Elige el tipo de orden.",
        "Elige la línea donde se hará.",
        "Elige la receta, la plantilla de despiece o los productos del envasado.",
        "Escribe los kg y revisa el factor y el rendimiento esperado que aparecen debajo.",
        "Pon la fecha, el supervisor y alguna nota si hace falta.",
        "Marca «Liberarla ahora» si ya se va a empezar, y pulsa «Crear orden».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece mi receta?",
          respuesta:
            "Solo se puede producir con recetas activas que tengan una versión aprobada. Pide que aprueben la versión en el módulo de recetas.",
        },
        {
          pregunta: "Si cambian la receta después, ¿cambia mi orden?",
          respuesta: "No. La orden se queda con la versión que tenía al crearla; los insumos teóricos salen de esa versión.",
        },
      ],
      claves: ["crear orden", "nueva orden de producción", "orden de despiece", "envasado", "lote base", "factor de escala"],
    },

    "PRO-06": {
      queHaces:
        "Registras los insumos que se usan en una orden, pensada para la tableta de planta. Arriba eliges la orden (se muestran las liberadas y en proceso del local). Ves el consumo teórico de la receta escalada frente a lo consumido, con el lote que sugiere el sistema por vencer primero (FEFO), y la lista de consumos ya registrados.",
      acciones: [
        {
          boton: "Elige la orden",
          hace: "Cambia la orden en la que registras. Si entras sin elegir, se abre la primera orden abierta del local.",
        },
        {
          boton: "Tabla «Consumo teórico y real»",
          hace: "Muestra por insumo su tipo (Materia prima, Insumo o Empaque), lo «Teórico», lo «Consumido», la «Diferencia» (en ámbar si pasa la tolerancia de la receta) y el «Lote sugerido (FEFO)» con su vencimiento.",
        },
        {
          boton: "Insumo / Lote / Peso o cantidad",
          hace: "Al elegir el insumo se pone el lote sugerido. Puedes escanear o escribir otro lote. También puedes elegir un insumo fuera de la receta si se controla por lote.",
        },
        {
          boton: "Motivo para no usar el lote sugerido",
          hace: "Aparece si escribes un lote distinto del sugerido. Usar otro lote cuando hay uno que vence antes lo autoriza solo el jefe de producción, con su motivo.",
        },
        {
          boton: "Registrar consumo",
          hace: "Descuenta el insumo del almacén de insumos de la línea. Solo se consume un lote liberado por Calidad y sin vencer. El primer registro pasa la orden a «En proceso».",
        },
      ],
      pasos: [
        "Elige la orden en el selector de arriba.",
        "Revisa en la tabla qué insumos faltan consumir y qué lote se sugiere.",
        "Elige el insumo; el lote sugerido aparece solo.",
        "Escanea o confirma el lote y escribe el peso o la cantidad.",
        "Si usas otro lote, escribe el motivo (lo autoriza el jefe de producción).",
        "Pulsa «Registrar consumo» y revisa que aparezca en «Consumos registrados».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja consumir un lote?",
          respuesta:
            "El lote no está liberado por Calidad (está en cuarentena, retenido o rechazado), ya venció, o hay otro lote que vence antes y no tienes permiso para saltarlo.",
        },
        {
          pregunta: "¿Por qué no veo el formulario para registrar?",
          respuesta:
            "La orden está planificada (falta liberarla), cerrada o anulada, o tu rol no puede registrar en órdenes de producción.",
        },
      ],
      claves: ["consumo", "insumos", "FEFO", "escanear lote", "materia prima", "tableta de planta"],
    },

    "PRO-07": {
      queHaces:
        "Registras las lecturas de los puntos de control de la receta de una orden: temperatura interna o de cocción, tiempo, pH, grados Brix, vacío u otras, cada una con su rango. Arriba eliges la orden. Solo las órdenes de receta tienen puntos de control. Ves la lista de lecturas con su resultado y quién leyó.",
      acciones: [
        {
          boton: "Punto de control",
          hace: "Lista los puntos de la receta con su variable, su rango y si es crítico.",
        },
        {
          boton: "Valor medido",
          hace: "Escribe lo que marcó el instrumento. Si queda fuera del rango, aparece «Fuera de rango».",
        },
        {
          boton: "Acción correctiva",
          hace: "Es obligatoria cuando la lectura está fuera de rango. Debajo ves la acción que indica la receta.",
        },
        {
          boton: "Registrar lectura",
          hace: "Guarda la lectura. Si un punto crítico queda fuera de rango, la orden se marca con desvío crítico, se avisa a Calidad y al jefe de producción, y el lote no se libera sin una no conformidad cerrada.",
        },
      ],
      pasos: [
        "Elige la orden en el selector de arriba.",
        "Elige el punto de control que vas a medir.",
        "Escribe el valor medido.",
        "Si sale «Fuera de rango», escribe la acción correctiva que tomaste.",
        "Pulsa «Registrar lectura» y revisa el resultado en la lista «Lecturas».",
      ],
      dudas: [
        {
          pregunta: "Dice «La receta no tiene puntos de control». ¿Qué hago?",
          respuesta:
            "La orden es un despiece o un envasado, o su receta no tiene puntos de control definidos. En ese caso no hay lecturas que registrar.",
        },
        {
          pregunta: "¿Qué pasa con el lote si un punto crítico salió mal?",
          respuesta:
            "El lote queda retenido: Calidad decide sobre él con una no conformidad cerrada. Lo verás en la pestaña «Calidad» de la Ficha de la orden.",
        },
      ],
      claves: ["punto de control", "temperatura", "pH", "lectura", "acción correctiva", "punto crítico", "inocuidad"],
    },

    "PRO-08": {
      queHaces:
        "Registras lo que sale de una orden: el producto principal, los subproductos y la merma, pesados en balanza. Arriba eliges la orden. En un despiece se pesa corte por corte. Cada pesada de producto crea su lote nuevo, que queda en cuarentena hasta que Calidad lo libere. Abajo ves la producción registrada y el rendimiento hasta el momento.",
      acciones: [
        {
          boton: "Qué se registra",
          hace: "Elige «Producto principal», «Subproducto» o «Merma». En un despiece, en su lugar eliges el «Corte» de la plantilla, con su rol y su rendimiento estándar.",
        },
        { boton: "Peso", hace: "Los kg pesados, mayores que cero." },
        {
          boton: "Balanza",
          hace: "Elige la balanza del local que usaste. Las balanzas sin calibración vigente aparecen como «no apta» y no se pueden elegir.",
        },
        { boton: "Motivo de la merma", hace: "Es obligatorio al registrar merma." },
        {
          boton: "Registrar",
          hace: "Guarda la pesada y avisa el código del lote creado. El lote entra al almacén de salida de la línea. En un despiece, si el corte se aleja de su estándar más de lo permitido, se avisa al momento.",
        },
      ],
      pasos: [
        "Elige la orden en el selector de arriba.",
        "Elige qué registras (o el corte, si es un despiece).",
        "Pesa en una balanza con la calibración vigente y escribe el peso.",
        "Elige la balanza usada; si es merma, escribe el motivo.",
        "Pulsa «Registrar» y anota el código del lote que aparece.",
        "Revisa el recuadro «Rendimiento» para ver cómo va la orden.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el lote producido está «En cuarentena»?",
          respuesta:
            "Todo lote nuevo espera la decisión de Calidad. No se puede vender ni consumir hasta que Calidad lo libere.",
        },
        {
          pregunta: "¿Por qué el rendimiento no aparece?",
          respuesta:
            "El rendimiento real, la merma y el desvío aparecen al registrar la primera pesada de producto. Antes solo ves la entrada y lo esperado.",
        },
      ],
      claves: ["registro de producción", "pesar", "lote nuevo", "cuarentena", "merma", "subproducto", "balanza"],
    },

    "PRO-09": {
      queHaces:
        "Registras las horas de cada persona y de cada equipo en una orden; ambas entran a su costo. Arriba eliges la orden. Tienes dos recuadros: «Personal» y «Equipos», cada uno con su formulario y su lista.",
      acciones: [
        {
          boton: "Personal: Persona, Función y Horas",
          hace: "Elige al trabajador (del local de la orden o sin local), su función (Despostador, Embutidor, Cocinero, Envasador, Ayudante o Supervisor) y las horas. Se aplica la tarifa por hora vigente; el operario no puede cambiarla.",
        },
        {
          boton: "Equipos: Equipo y Horas",
          hace: "Elige el equipo del local y sus horas de uso. Un equipo fuera de servicio o con la calibración vencida aparece deshabilitado. El costo sale de la carga por hora del equipo.",
        },
        {
          boton: "Agregar",
          hace: "Guarda el registro. Las horas deben ser mayores que cero y no pasar el máximo por registro (12 horas, salvo otro ajuste); el resto se registra aparte.",
        },
        {
          boton: "Columnas de costo",
          hace: "«Costo» y «Tarifa» solo se ven si tu rol tiene permiso de costos.",
        },
      ],
      pasos: [
        "Elige la orden en el selector de arriba.",
        "En «Personal», elige a la persona, su función y las horas trabajadas; pulsa «Agregar».",
        "Repite por cada persona que trabajó en la orden.",
        "En «Equipos», elige el equipo y sus horas de uso; pulsa «Agregar».",
        "Revisa las listas para confirmar que todo quedó registrado.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece la balanza o la cámara en la lista de equipos?",
          respuesta:
            "Las balanzas, cámaras de frío, congeladoras e impresoras de etiquetas no se cargan por horas a la orden, por eso no salen en la lista.",
        },
      ],
      claves: ["horas", "mano de obra", "personal", "equipos", "operarios", "tarifa por hora"],
    },

    "PRO-10": {
      queHaces:
        "Revisas y cierras una orden. Arriba eliges la orden. Ves el recuadro «Rendimiento» (entrada, producto principal, subproductos, merma, rendimiento real frente al esperado y desvío) y, con permiso de costos, el «Costo de la orden» desglosado. En un despiece ves además el «Balance de masa» y el «Costeo conjunto por valor de mercado».",
      acciones: [
        {
          boton: "Costo de la orden",
          hace: "Muestra materia prima, insumos, empaques, mano de obra, equipos, costo total, costo por kg y costo estándar con su diferencia en %. El costo por kg es el total entre los kg de producto principal.",
        },
        {
          boton: "Motivo del desvío de rendimiento",
          hace: "Aparece si el rendimiento real se aleja del esperado más que la tolerancia (3 puntos, salvo otro ajuste). Es obligatorio para cerrar.",
        },
        {
          boton: "Motivo de la merma",
          hace: "Aparece si la merma pasa la merma máxima de la línea. Es obligatorio para cerrar.",
        },
        {
          boton: "Cerrar aunque el balance de masa no cuadre",
          hace: "Solo en un despiece fuera de tolerancia. Lo autoriza el jefe de producción y queda registrado con su nombre.",
        },
        {
          boton: "Cerrar orden",
          hace: "Cierra la orden y fija el costo de cada lote producido. Solo lo hace el jefe de producción. Necesita al menos un producto registrado y no se puede cerrar en un período contable cerrado. Una orden cerrada ya no se modifica.",
        },
      ],
      pasos: [
        "Elige la orden en el selector de arriba.",
        "Revisa el rendimiento, la merma y el desvío.",
        "Si tienes permiso, revisa el costo total y el costo por kg frente al estándar.",
        "Si aparecen campos de motivo, explica el desvío o la merma.",
        "Pulsa «Cerrar orden».",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se calcula la merma?",
          respuesta:
            "Es lo que entró (materia prima e insumos consumidos) menos todo lo producido (principal y subproductos), en % de lo que entró. La merma no lleva costo: lo absorbe el producto.",
        },
        {
          pregunta: "¿Por qué no veo el botón «Cerrar orden»?",
          respuesta: "La orden no está liberada ni en proceso, o tu rol no puede cerrar órdenes. Cerrar lo hace el jefe de producción.",
        },
      ],
      claves: ["cerrar orden", "cierre", "rendimiento", "costo por kg", "merma", "desvío"],
    },

    "PRO-11": {
      queHaces:
        "Ves toda la historia de una orden, desde su creación hasta el cierre. Arriba eliges la orden (de cualquier estado) y ves su cabecera con número, estado, producto, línea, fecha y kg planificados. Las pestañas muestran cada parte, y en una orden abierta puedes registrar desde aquí mismo.",
      acciones: [
        {
          boton: "Liberar orden",
          hace: "Aparece en una orden planificada si puedes crear órdenes. La deja lista para registrar consumos, lecturas y producción en planta.",
        },
        {
          boton: "Pestaña «Resumen»",
          hace: "Datos de la orden (tipo, receta o plantilla, qué sale, marca, línea, supervisor, fechas de liberación, inicio y cierre, motivos) y su «Historial» con cada acción, fecha y persona.",
        },
        {
          boton: "Pestañas «Consumo», «Puntos de control», «Producción» o «Cortes», «Personal y equipos» y «Cierre y costo»",
          hace: "Son los mismos pasos de las pantallas de planta. «Puntos de control» solo sale en órdenes de receta; en un despiece, «Producción» se llama «Cortes».",
        },
        {
          boton: "Pestaña «Calidad»",
          hace: "Muestra las «Decisiones de Calidad sobre los lotes» (lote, decisión, fecha y motivo) y las «No conformidades» con su gravedad y estado.",
        },
      ],
      pasos: [
        "Elige la orden en el selector de arriba, o llega aquí desde la lista de órdenes.",
        "Si está planificada y ya se va a empezar, pulsa «Liberar orden».",
        "Revisa la pestaña «Resumen» y su historial.",
        "Abre la pestaña del paso que necesites para revisar o registrar.",
        "Mira la pestaña «Calidad» para saber si sus lotes ya se liberaron.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo editar una orden cerrada desde la ficha?",
          respuesta: "No. Una orden cerrada o anulada se puede consultar, pero ya no acepta registros.",
        },
      ],
      claves: ["ficha de la orden", "historial", "detalle de orden", "liberar orden", "trazabilidad", "calidad del lote"],
    },

    "PRO-12": {
      queHaces:
        "Ves los indicadores de producción del mes elegido, con las órdenes cerradas del local. Arriba hay seis cifras: «Producido», «Rendimiento vs esperado», «Merma», «Costo por kg», «Productividad» y «Cumplimiento del plan». Debajo, la merma por línea, lo producido en los últimos seis meses y el detalle por línea y por producto. Es solo de consulta.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes. Si no eliges, ves el mes actual." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Producido» abre la lista de órdenes. «Rendimiento vs esperado» se pone en verde si el desvío está dentro de 3 puntos. «Productividad» son kg por hora de personal. «Cumplimiento del plan» son las órdenes planificadas en el mes cerradas a tiempo.",
        },
        {
          boton: "Tablas «Por línea» y «Por producto»",
          hace: "Muestran «Órdenes», «Producido», «Rend. vs esperado» y «Merma»; con permiso de costos, también «Costo por kg» y «Real vs receta».",
        },
      ],
      pasos: [
        "Elige el mes que quieres revisar.",
        "Revisa las seis cifras de arriba.",
        "Mira «Merma por línea» para ver qué línea pierde más.",
        "Compara con los meses anteriores en «Producido en los últimos meses».",
        "Baja a las tablas para ver el detalle por línea y por producto.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el costo dice «Sin permiso de costos»?",
          respuesta: "Tu rol no puede ver costos. Las cifras de kg, rendimiento, merma y cumplimiento sí se muestran.",
        },
      ],
      claves: ["tablero", "indicadores", "producción del mes", "productividad", "cumplimiento", "merma por línea"],
    },

    "PRO-13": {
      queHaces:
        "Anulas una orden que no se va a hacer. Solo se anula una orden planificada o liberada que aún no tiene consumos ni producción. Una orden con consumos o producción ya no se anula: se cierra con su merma. La anulación deja el motivo y quién la hizo.",
      acciones: [
        {
          boton: "Pestañas «Se pueden anular» y «Anuladas»",
          hace: "La primera muestra las órdenes planificadas y liberadas; la segunda, las ya anuladas.",
        },
        {
          boton: "Anular",
          hace: "Pide confirmación y un motivo de al menos 5 caracteres. Solo aparece si tu rol puede anular órdenes. Si la orden ya tiene consumos o producción, no se anula.",
        },
        { boton: "Clic en una orden", hace: "Abre la Ficha de la orden." },
      ],
      pasos: [
        "Abre la pestaña «Se pueden anular».",
        "Busca la orden por número, producto, línea o fecha.",
        "Pulsa «Anular» en su fila.",
        "Escribe el motivo y confirma.",
        "Revisa la pestaña «Anuladas» para ver que quedó registrada.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece mi orden en «Se pueden anular»?",
          respuesta:
            "Ya está en proceso, cerrada o anulada. Si ya tiene consumos o producción, termínala y ciérrala explicando la merma.",
        },
      ],
      claves: ["anular orden", "cancelar orden", "anulación", "motivo", "órdenes anuladas"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué estados tiene una orden de producción?",
      respuesta:
        "Planificada (recién creada), Liberada (lista para registrar en planta), En proceso (desde el primer registro), Cerrada (con su rendimiento y costo fijados) y Anulada (sin consumos ni producción, con motivo).",
    },
    {
      pregunta: "¿Cuál es el orden de trabajo en planta?",
      respuesta:
        "Libera la orden, registra los insumos en Consumo de insumos, las lecturas en Puntos de control, lo producido en Registro de producción y las horas en Personal y equipos. Al final, el jefe de producción la cierra en Cierre de la orden.",
    },
    {
      pregunta: "¿Qué es FEFO y quién puede saltarlo?",
      respuesta:
        "FEFO significa que primero se usa el lote que vence primero. El sistema sugiere ese lote; usar otro exige un motivo y solo lo autoriza el jefe de producción.",
    },
    {
      pregunta: "¿Cómo se calcula el rendimiento?",
      respuesta:
        "Rendimiento real = kg producidos (principal y subproductos) entre kg que entraron, por 100. Se compara con el rendimiento esperado de la receta o la plantilla; si el desvío pasa la tolerancia, el cierre pide el motivo.",
    },
    {
      pregunta: "¿Quién ve los costos?",
      respuesta:
        "Solo los roles con permiso de costos. Sin ese permiso, las pantallas muestran kg, rendimiento y merma, pero no soles.",
    },
  ],
};
