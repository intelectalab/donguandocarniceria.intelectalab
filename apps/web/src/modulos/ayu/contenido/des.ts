// Ayuda del módulo Despiece y costeo conjunto. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaDes: AyudaModulo = {
  modulo: "DES",
  resumen:
    "Aquí se define cómo se despieza cada especie (plantillas con sus cortes y rendimientos estándar), se pesan los cortes de cada canal, se revisa el balance de masa y se reparte el costo de la canal entre los cortes según su valor de mercado. Un despiece es una orden de producción de tipo despiece.",
  pantallas: {
    "DES-01": {
      queHaces:
        "Ves las plantillas de despiece: una por especie y producto de entrada (canal, pieza o animal entero). Cada plantilla dice qué cortes principales, subproductos y merma salen, y sus rendimientos estándar deben sumar 100 %. La tabla muestra «Código», «Plantilla» con lo que entra, «Especie», «Versión», «Cortes», «Suma de rendimientos», «Tolerancia del balance», «Despieces», «Activa desde» y «Estado».",
      acciones: [
        {
          boton: "Nueva plantilla",
          hace: "Abre el Editor de plantilla vacío. Solo aparece si tu rol puede editar plantillas de despiece (normalmente el jefe de producción).",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado» (Borrador, Activa, Retirada) y «Especie». El buscador encuentra por código, nombre o especie.",
        },
        {
          boton: "Suma de rendimientos",
          hace: "Si la suma no da 100 %, se marca en rojo: esa plantilla no se puede activar así.",
        },
        { boton: "Clic en una plantilla", hace: "Abre la plantilla en el Editor de plantilla." },
      ],
      pasos: [
        "Filtra por especie o busca la plantilla por su nombre.",
        "Revisa su estado y que la suma de rendimientos dé 100 %.",
        "Haz clic en la plantilla para ver o editar sus cortes.",
        "Para una especie nueva, pulsa «Nueva plantilla».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cambiar una plantilla activa?",
          respuesta:
            "Una plantilla usada en despieces no se edita. Ábrela y pulsa «Crear nueva versión»: se copia en borrador, la cambias y la activas.",
        },
      ],
      claves: ["plantilla de despiece", "cortes", "rendimiento estándar", "canal", "especie", "despiece"],
    },

    "DES-02": {
      queHaces:
        "Creas o editas una plantilla de despiece. En «Datos» pones código, nombre, especie, lo que entra y la tolerancia del balance de masa. En «Cortes» pones cada corte con su rol, el producto que sale y su rendimiento estándar; arriba ves la suma, que debe dar 100 %. Solo una plantilla en borrador se edita; una activa o retirada se muestra bloqueada con un aviso.",
      acciones: [
        {
          boton: "Datos de la plantilla",
          hace: "«Código» (no se cambia después de crearla), «Nombre», «Especie», «Lo que entra» (el producto de entrada), «Tolerancia del balance de masa» en % (2 % si no cambias) y «Notas».",
        },
        {
          boton: "Cortes: Orden, Corte, Rol, Producto que sale, Estándar",
          hace: "El rol puede ser «Corte principal», «Subproducto» o «Merma». Todo corte que no es merma necesita su producto que sale. El estándar es el % de la entrada que se espera de ese corte, entre 0 y 100. Dos cortes no pueden tener el mismo orden.",
        },
        {
          boton: "VNR por kg",
          hace: "Solo en subproductos. Es lo que cuesta vender ese subproducto por kg: se descuenta de su precio de referencia para calcular su valor neto de realización (VNR). Los subproductos se valoran a su VNR y no reciben reparto del costo conjunto.",
        },
        {
          boton: "Agregar corte / quitar corte",
          hace: "«Agregar corte» suma una fila al final; el ícono de papelera la quita. Solo en borrador.",
        },
        {
          boton: "Guardar borrador / «Guardar cambios»",
          hace: "Guarda la plantilla en borrador. Puedes guardar aunque la suma todavía no dé 100 %.",
        },
        {
          boton: "Activar",
          hace: "Solo en borrador. Exige que la suma dé 100 % (con un margen de 0,5 %, salvo otro ajuste) y al menos un corte principal. Si había otra versión activa del mismo producto de entrada, queda retirada.",
        },
        {
          boton: "Crear nueva versión",
          hace: "En una plantilla activa o retirada, copia todo en un borrador con la versión siguiente. Solo puede haber un borrador a la vez por plantilla.",
        },
        {
          boton: "Retirar",
          hace: "Retira una plantilla activa. No se puede si hay despieces abiertos con ella: ciérralos o anúlalos antes.",
        },
      ],
      pasos: [
        "Llena los datos: código, nombre, especie y lo que entra.",
        "Agrega cada corte con su rol, el producto que sale y su rendimiento estándar.",
        "En los subproductos, escribe su costo de venta por kg en «VNR por kg» si lo tiene.",
        "Revisa que la suma de arriba dé 100 % (en verde).",
        "Pulsa «Guardar borrador».",
        "Cuando esté lista, pulsa «Activar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no se activa mi plantilla?",
          respuesta:
            "La suma de los rendimientos no da 100 % dentro del margen permitido, o no tiene ningún corte principal. Corrige los estándares, guarda y vuelve a activar.",
        },
        {
          pregunta: "¿Qué pasa con los despieces que usaban la versión anterior?",
          respuesta:
            "Siguen con la versión con la que se crearon. Las órdenes nuevas toman la versión activa.",
        },
      ],
      claves: ["editar plantilla", "rendimiento estándar", "suma 100 %", "VNR", "subproducto", "nueva versión", "activar plantilla"],
    },

    "DES-03": {
      queHaces:
        "Ves el precio de referencia por kg de cada corte que sale en las plantillas no retiradas. Ese precio sirve para repartir el costo de la canal entre los cortes según su valor de mercado. Arriba te avisa cuántos cortes no tienen precio: sus despieces no se pueden cerrar hasta registrarlo. La tabla muestra «Corte», «Especie», «Rol», «Precio por kg», «Desde» y «Origen».",
      acciones: [
        { boton: "Buscador", hace: "Encuentra el corte por nombre, SKU o especie." },
        {
          boton: "Historial",
          hace: "Abre todos los precios del corte con su vigencia («Desde», «Hasta»), origen, nota y quién lo registró.",
        },
        {
          boton: "Nuevo precio",
          hace: "Abre el formulario con «Origen», «Precio por kg», «Desde» y «Nota». Solo aparece si tu rol puede cargar precios de referencia.",
        },
        {
          boton: "Origen «Manual» o «Lista web sin IGV»",
          hace: "Con «Manual» escribes el precio. Con «Lista web sin IGV» puedes dejar el precio vacío: se toma el precio de la lista web a esa fecha y se le quita el IGV. Si el corte no tiene precio en la lista web, escríbelo a mano.",
        },
        {
          boton: "Guardar precio",
          hace: "El precio debe ser mayor que cero. La nueva vigencia debe empezar después del último precio; el anterior queda en el historial con su fecha de fin.",
        },
      ],
      pasos: [
        "Lee el aviso de arriba para saber si hay cortes sin precio.",
        "Busca el corte en la tabla; los que no tienen precio dicen «Sin precio».",
        "Pulsa «Nuevo precio».",
        "Elige el origen, escribe el precio (o déjalo vacío con lista web) y la fecha desde la que vale.",
        "Pulsa «Guardar precio».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo cerrar un despiece?",
          respuesta:
            "Uno de sus cortes o subproductos no tiene precio de referencia vigente a la fecha. Regístralo aquí y vuelve a cerrar.",
        },
      ],
      claves: ["precio de referencia", "precio por kg", "valor de mercado", "lista web", "sin IGV", "historial de precios"],
    },

    "DES-04": {
      queHaces:
        "Registras un despiece en curso, pensado para la tableta. Arriba eliges el despiece (órdenes de despiece liberadas o en proceso). Ves el «Avance por corte» con lo pesado, el % real, el estándar y el desvío. Mientras no se haya registrado la canal, aparece el registro de consumo para cargarla; después, el formulario para pesar cada corte.",
      acciones: [
        {
          boton: "Tabla «Avance por corte»",
          hace: "Muestra cada corte con su rol, kg pesados, % real sobre la canal, estándar y desvío en puntos: verde dentro de lo permitido y rojo si se aleja.",
        },
        {
          boton: "Registrar consumo (la canal)",
          hace: "Escanea o escribe el lote de la canal y su peso. El lote debe estar liberado por Calidad y sin vencer; usar otro lote que el sugerido por vencer primero lo autoriza el jefe de producción. Este bloque desaparece después del primer consumo; si entra otra canal, regístrala en Consumo de insumos.",
        },
        {
          boton: "Pesar un corte",
          hace: "Elige el «Corte» de la plantilla, escribe el «Peso» y la «Balanza» (con calibración vigente). Si el corte es merma, pide su motivo.",
        },
        {
          boton: "Registrar",
          hace: "Guarda la pesada y crea el lote del corte. Si el corte se aleja de su estándar más de lo permitido (3 puntos, salvo otro ajuste), te avisa al momento con el % real y el estándar.",
        },
      ],
      pasos: [
        "Elige el despiece en el selector de arriba.",
        "Registra la canal que entra: lote y peso.",
        "Pesa el primer corte, elígelo en «Corte» y escribe el peso.",
        "Elige la balanza y pulsa «Registrar».",
        "Repite con cada corte, subproducto y merma.",
        "Revisa el «Avance por corte»: los desvíos en rojo merecen atención.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece el % real de un corte?",
          respuesta: "El % real se calcula sobre la canal registrada. Si aún no registraste la canal, no hay base para calcularlo.",
        },
        {
          pregunta: "Me avisó que un corte está fuera de estándar. ¿Qué hago?",
          respuesta:
            "Revisa que la pesada sea correcta y que estés eligiendo el corte correcto. Si el desvío es real, al cerrar el despiece se avisa al jefe de producción y queda en Rendimiento por corte.",
        },
      ],
      claves: ["despiece", "pesar cortes", "canal", "tableta", "desvío", "corte fuera de estándar"],
    },

    "DES-05": {
      queHaces:
        "Revisas el balance de masa de un despiece: lo que entra debe salir como cortes, subproductos o merma. Arriba eliges el despiece (liberado, en proceso o cerrado). Es solo de consulta: ves el «Balance» y los «Kg por corte».",
      acciones: [
        {
          boton: "Recuadro «Balance»",
          hace: "Muestra «Entrada», lo «Registrado (cortes + subproductos + merma)», «Cortes principales», «Subproductos», «Merma» y la «Diferencia» en kg y % frente a la tolerancia de la plantilla: verde si cuadra y rojo si no.",
        },
        {
          boton: "Tabla «Kg por corte»",
          hace: "Suma los kg pesados de cada corte con su rol.",
        },
      ],
      pasos: [
        "Elige el despiece en el selector de arriba.",
        "Mira la «Diferencia» del balance.",
        "Si está en rojo, revisa en «Kg por corte» qué corte o merma falta pesar.",
        "Pesa lo que falta en Despiece en curso y vuelve a revisar.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si el balance no cuadra?",
          respuesta:
            "El despiece no se cierra. Pesa lo que falta (por ejemplo la merma) o pide al jefe de producción que lo cierre igual; ese cierre queda registrado con su nombre.",
        },
      ],
      claves: ["balance de masa", "diferencia", "tolerancia", "kg de entrada", "cuadre", "merma"],
    },

    "DES-06": {
      queHaces:
        "Ves cómo se reparte el costo de un despiece entre sus cortes. El costo conjunto es la canal más la mano de obra y los equipos. Los subproductos se valoran a su VNR y el resto se reparte entre los cortes principales según peso × precio de referencia. La merma no lleva costo. Arriba eliges el despiece; si aún no está cerrado, debajo puedes cerrarlo.",
      acciones: [
        {
          boton: "Tabla «Reparto del costo»",
          hace: "Por corte: «Lote», «Peso», «Rend. real», «Estándar», «Precio ref.» (o el VNR en subproductos), «Valor de mercado», «Costo asignado» y «Costo por kg». Necesita el permiso de costos.",
        },
        {
          boton: "Totales del reparto",
          hace: "«Costo conjunto», «Subproductos al VNR», «Por repartir entre cortes», «Valor de mercado total», «Asignado» y «Redondeo». Cada importe va a 2 decimales y la diferencia de redondeo se suma al corte principal de mayor valor de mercado.",
        },
        {
          boton: "Avisos en rojo",
          hace: "Salen si un corte no tiene precio de referencia vigente, o si el VNR de los subproductos iguala o supera el costo conjunto. Con esos avisos el despiece no se cierra.",
        },
        {
          boton: "Cerrar orden",
          hace: "Es el mismo cierre de la orden: pide los motivos de desvío o de merma si hacen falta, y fija el costo de cada lote. Solo lo hace el jefe de producción.",
        },
      ],
      pasos: [
        "Elige el despiece en el selector de arriba.",
        "Revisa que no haya avisos en rojo; si falta un precio, cárgalo en Precios de referencia.",
        "Revisa el costo asignado y el costo por kg de cada corte.",
        "Si el despiece sigue abierto, revisa el rendimiento y el balance de masa más abajo.",
        "Pulsa «Cerrar orden» para fijar el costo en los lotes.",
      ],
      dudas: [
        {
          pregunta: "Dice «Ver el costeo requiere el permiso de costos». ¿Qué significa?",
          respuesta: "Tu rol no puede ver costos. Pide a tu supervisora o al administrador que te dé ese permiso si lo necesitas.",
        },
        {
          pregunta: "¿Por qué el costo por kg de los cortes es distinto?",
          respuesta:
            "El costo se reparte por valor de mercado: un corte más caro en el mercado recibe más costo por kg. Así cada corte tiene un margen parecido.",
        },
      ],
      claves: ["costeo conjunto", "costo por corte", "valor de mercado", "VNR", "reparto de costo", "redondeo"],
    },

    "DES-07": {
      queHaces:
        "Comparas el rendimiento real de los cortes con su estándar, en los despieces cerrados del mes. Arriba ves el período y cuántos puntos de desvío marcan un corte como fuera de estándar. Es solo de consulta.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes. Si no eliges, ves el mes actual." },
        {
          boton: "Pestañas «Por corte», «Por operario», «Por proveedor» y «Por especie»",
          hace: "Cambian cómo se agrupan las pesadas. El operario es quien registró la pesada; el proveedor es el de la canal.",
        },
        { boton: "Especie", hace: "Filtra por especie." },
        {
          boton: "Columnas",
          hace: "«Pesadas», «Kg», «Estándar» (solo por corte), «Real promedio», «Desvío promedio» (rojo si pasa el límite) y «Fuera de estándar» (cuántas pesadas se alejaron).",
        },
      ],
      pasos: [
        "Elige el mes.",
        "Empieza por la pestaña «Por corte» y busca los desvíos en rojo.",
        "Cambia a «Por operario» o «Por proveedor» para ver si el desvío se repite con una persona o una canal.",
        "Filtra por especie si quieres afinar.",
      ],
      claves: ["rendimiento por corte", "real vs estándar", "operario", "proveedor", "desvío", "fuera de estándar"],
    },

    "DES-08": {
      queHaces:
        "Comparas a los proveedores de canal (camal, productores o la granja propia) por rendimiento útil, merma y costo por kg de corte útil, en los despieces cerrados del mes. El kg útil es lo que sale como corte principal. Es solo de consulta.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes. Si no eliges, ves el mes actual." },
        {
          boton: "Columnas",
          hace: "«Proveedor», «Especie», «Despieces», «Kg de entrada», «Kg útiles», «Rendimiento útil», «Contra el estándar» (verde, ámbar o rojo según el desvío), «Merma» y «Costo por kg útil».",
        },
        {
          boton: "Costo por kg útil",
          hace: "Solo se ve con permiso de costos. Las filas salen ordenadas por especie y, dentro de cada una, del más barato al más caro.",
        },
      ],
      pasos: [
        "Elige el mes.",
        "Compara a los proveedores de la misma especie.",
        "Mira el rendimiento útil y la columna «Contra el estándar».",
        "Revisa el costo por kg útil: es el dato para decidir a quién comprar.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué dice «Sin proveedor»?",
          respuesta: "El lote de la canal se registró sin proveedor. Revisa el ingreso del lote en Almacenes.",
        },
      ],
      claves: ["proveedores", "camal", "comparar proveedores", "costo por kg útil", "rendimiento útil", "granja"],
    },

    "DES-09": {
      queHaces:
        "Ves los indicadores de despiece del mes elegido, con los despieces cerrados del local. Arriba hay cuatro cifras: «Rendimiento vs estándar», «Merma», «Costo por kg útil» y «Cortes fuera de estándar». Debajo, la merma por especie, una tabla por especie y los cortes fuera de estándar recientes. Es solo de consulta.",
      acciones: [
        { boton: "Mes", hace: "Elige el mes. Si no eliges, ves el mes actual." },
        {
          boton: "Tarjetas de cifras",
          hace: "«Rendimiento vs estándar» y «Cortes fuera de estándar» abren Rendimiento por corte; «Costo por kg útil» abre Comparación de proveedores. El costo solo se ve con permiso de costos.",
        },
        {
          boton: "Tabla «Por especie»",
          hace: "Por especie: «Despieces», «Kg», «Cortes» (% que salió como corte principal), «Merma» y «Costo/kg útil».",
        },
        {
          boton: "Cortes fuera de estándar recientes",
          hace: "Muestra los últimos despieces con cortes que se alejaron del estándar: corte, real, estándar, desvío y operario. Clic en el número abre la Ficha de la orden.",
        },
      ],
      pasos: [
        "Elige el mes.",
        "Revisa las cuatro cifras de arriba.",
        "Mira la merma por especie para ver dónde se pierde más.",
        "Revisa los cortes fuera de estándar recientes y abre el despiece si necesitas el detalle.",
      ],
      dudas: [
        {
          pregunta: "¿Qué despieces entran en las cifras?",
          respuesta:
            "Solo los despieces cerrados en el mes y en tu local. Los que siguen abiertos aparecen cuando se cierran, con la fecha de cierre.",
        },
        {
          pregunta: "¿Cuándo un corte queda fuera de estándar?",
          respuesta:
            "Cuando su rendimiento real se aleja del estándar de la plantilla en más de 3 puntos (o el margen que se haya fijado en Parámetros), hacia arriba o hacia abajo.",
        },
        {
          pregunta: "¿Cómo se calcula la merma?",
          respuesta:
            "Es el peso registrado como merma dividido entre los kilos que entraron al despiece, por especie y en total.",
        },
        {
          pregunta: "¿Por qué no veo el costo por kg útil?",
          respuesta:
            "El costo solo se muestra a quien tiene permiso para ver costos. Sin ese permiso, la cifra y la columna de costo salen vacías.",
        },
      ],
      claves: ["tablero de despiece", "indicadores", "merma por especie", "rendimiento", "cortes fuera de estándar"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cómo se hace un despiece de principio a fin?",
      respuesta:
        "Crea una orden de tipo despiece en Nueva orden con la plantilla activa y libérala. En Despiece en curso registra la canal y pesa cada corte. Revisa el Balance de masa y el Costeo conjunto, y el jefe de producción la cierra.",
    },
    {
      pregunta: "¿Qué diferencia hay entre corte principal, subproducto y merma?",
      respuesta:
        "Los cortes principales reciben el costo de la canal según su valor de mercado. Los subproductos se valoran a su valor neto de realización (VNR) y no reciben reparto. La merma no lleva costo.",
    },
    {
      pregunta: "¿Qué frena el cierre de un despiece?",
      respuesta:
        "Que el balance de masa no cuadre (salvo que el jefe de producción lo autorice), que falte el precio de referencia de un corte, que el VNR de los subproductos iguale o pase el costo conjunto, o que falten los motivos de desvío o merma.",
    },
    {
      pregunta: "¿Cuándo se avisa que un corte está fuera de estándar?",
      respuesta:
        "Al pesarlo en Despiece en curso, si se aleja de su estándar más de lo permitido (3 puntos, salvo otro ajuste). Al cerrar el despiece, esos cortes se avisan al jefe de producción y quedan en los informes.",
    },
  ],
};
