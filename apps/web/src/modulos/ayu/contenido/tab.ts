// Ayuda del módulo Tablero e indicadores. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

/** Acciones que comparten los seis tableros por rol. */
const accionesTablero = [
  {
    boton: "Mes",
    hace: "Elige el mes que quieres ver: el actual o uno de los 11 anteriores. Un mes congelado se lee de su corrida guardada; el mes en curso y un mes terminado sin congelar se calculan en vivo.",
  },
  {
    boton: "Actualizar",
    hace: "Solo aparece mientras el mes no ha terminado. Vuelve a calcular los valores en vivo en el momento, sin esperar el recálculo automático de cada 15 minutos. Los meses congelados no cambian.",
  },
  {
    boton: "Excel",
    hace: "Descarga en Excel todos los indicadores del tablero con su valor, unidad, meta, semáforo, mes anterior, origen y cómo se calcula. Solo aparece si tu rol puede exportar (normalmente Gerencia, Administración y Marketing).",
  },
  { boton: "Imprimir / PDF", hace: "Abre el tablero del mes en PDF, listo para imprimir o guardar." },
  {
    boton: "Cierre de indicadores",
    hace: "Atajo a la pantalla Cierre de indicadores. Solo aparece si tu rol puede congelar meses.",
  },
  {
    boton: "Clic en una tarjeta o en una fila de «Todos los indicadores del tablero»",
    hace: "Abre Detalle y exportación con ese indicador y el mismo mes, marca y local, para ver las filas que forman el valor. Pasa el cursor sobre el nombre para leer cómo se calcula.",
  },
];

/** Pasos comunes de los seis tableros por rol. */
const pasosTablero = [
  "Revisa arriba la marca y el local elegidos en el selector superior: el tablero se calcula con ellos.",
  "Elige el mes. Debajo verás si es «mes en curso», «mes terminado, aún sin congelar» o si está congelado y con qué corrida.",
  "Mira las tarjetas: cada una tiene su valor, el semáforo, la meta y la comparación con el mes anterior (verde si mejoró, rojo si empeoró).",
  "Revisa los gráficos propios del tablero y la tabla «Todos los indicadores del tablero».",
  "Toca un indicador para ver de dónde sale su valor.",
];

/** Dudas comunes de los seis tableros por rol. */
const dudaNoEsDeTuRol = {
  pregunta: "¿Por qué me sale «Esta pantalla no es de tu rol»?",
  respuesta:
    "Cada rol ve su tablero. Abre el tuyo desde el menú de Tablero e indicadores. Gerencia y Auditoría pueden abrir todos los tableros.",
};
const dudaSinMeta = {
  pregunta: "¿Por qué un indicador dice «Sin meta» o «Sin cálculo»?",
  respuesta:
    "«Sin meta» significa que nadie le puso meta en Metas y semáforo, así que no tiene semáforo. «Sin cálculo» significa que el sistema aún no lo calcula en vivo: solo verás el valor de los meses que ya se congelaron.",
};

export const ayudaTab: AyudaModulo = {
  modulo: "TAB",
  resumen:
    "Aquí ves cómo va el negocio con indicadores: un tablero para cada rol (gerencia, ventas, supervisión, delivery, almacén y marketing), con su meta y su semáforo. Cada mes terminado se congela para que sus cifras no cambien, y de cualquier valor puedes bajar al detalle que lo forma.",
  pantallas: {
    "TAB-01": {
      queHaces:
        "Ves el tablero de gerencia del mes: ventas cobradas, pedidos, ticket promedio, costo por entrega, error de armado, gastos frente a meta y alertas de control, cada uno con su semáforo. Debajo de las tarjetas hay dos gráficos de barras, «Ventas cobradas por marca» y «Ventas cobradas por canal», y la tabla «Todos los indicadores del tablero» con valor, meta, semáforo, mes anterior y origen («Congelado» o «En vivo»). Lo ven Gerencia, Administración, la Contadora y Auditoría.",
      acciones: accionesTablero,
      pasos: pasosTablero,
      dudas: [
        dudaNoEsDeTuRol,
        dudaSinMeta,
        {
          pregunta: "¿Por qué faltan algunos indicadores?",
          respuesta:
            "Si un módulo está apagado para tu empresa (por ejemplo Publicidad o Telefonía), sus indicadores no se muestran y lo verás en una nota. Tampoco salen los indicadores desactivados en el Catálogo de indicadores ni los que están reservados a otros roles.",
        },
      ],
      claves: ["tablero de gerencia", "indicadores", "resumen del mes", "ventas cobradas", "semáforo", "dashboard"],
    },

    "TAB-02": {
      queHaces:
        "Ves el tablero de ventas del mes: pedidos y ventas por canal, número de WhatsApp, vendedora y franja; clientes nuevos y recurrentes, recompra y ventas por la web. Además de las tarjetas tienes el bloque «Clientes del mes» (pedidos, clientes que compraron, nuevos y recurrentes) y los gráficos «Pedidos por canal», «Pedidos por número de WhatsApp», «Ventas cobradas por vendedora» y «Pedidos por franja». Lo ven Supervisión de ventas, las vendedoras, Marketing, Administración y Caja.",
      acciones: accionesTablero,
      pasos: pasosTablero,
      dudas: [
        dudaNoEsDeTuRol,
        {
          pregunta: "¿Qué pedidos cuentan aquí?",
          respuesta:
            "Los gráficos de pedidos cuentan los pedidos del mes por su fecha de entrega, sin borradores ni cancelados. Las ventas por vendedora son ventas cobradas.",
        },
      ],
      claves: ["tablero de ventas", "ventas por canal", "ventas por vendedora", "clientes nuevos", "recompra", "pedidos por franja"],
    },

    "TAB-03": {
      queHaces:
        "Ves el tablero de supervisión de ventas: ventas cobradas por vendedora, alertas de control y clientes; si Telefonía está encendida, también llamadas atendidas, perdidas y devoluciones de llamada a tiempo. Debajo de las tarjetas están el gráfico «Ventas cobradas por vendedora» y el bloque «Alertas de control del mes» con las alertas «Abiertas», «Confirmadas» y «Descartadas». Lo ve Supervisión de ventas.",
      acciones: accionesTablero,
      pasos: pasosTablero,
      dudas: [
        dudaNoEsDeTuRol,
        {
          pregunta: "¿Por qué no veo los indicadores de llamadas?",
          respuesta: "Solo se muestran si el módulo de Telefonía está encendido para tu empresa. Si está apagado, verás una nota que lo dice.",
        },
      ],
      claves: ["supervisión de ventas", "vendedoras", "alertas de control", "llamadas perdidas", "desempeño"],
    },

    "TAB-04": {
      queHaces:
        "Ves el tablero de delivery: entregas, entregas a tiempo, no entregados, costo por entrega, por kg y por zona y modalidad, subsidio, descuadres de caja, vehículos y documentos por vencer. Tienes el gráfico «Entregas por zona» y la tabla «Vehículos y documentos por vencer (30 días)» con el vehículo o conductor, el documento (SOAT, revisión técnica y otros), la fecha y los días que faltan. Lo ven el Coordinador de delivery y Administración, solo con los locales de su alcance.",
      acciones: accionesTablero,
      pasos: [
        ...pasosTablero,
        "Revisa la tabla de documentos por vencer y renueva primero los que tienen menos días.",
      ],
      dudas: [
        dudaNoEsDeTuRol,
        {
          pregunta: "¿Por qué solo veo un local?",
          respuesta:
            "Tu alcance es de un solo local: el tablero se calcula con ese local y no ves rutas, costos ni ventas de otros. Lo verás en una nota arriba.",
        },
      ],
      claves: ["tablero de delivery", "reparto", "costo por entrega", "entregas a tiempo", "SOAT", "documentos por vencer"],
    },

    "TAB-05": {
      queHaces:
        "Ves el tablero de almacén y preparación: pedidos por preparar por franja, preparados por hora-persona, errores bloqueados y escapados, listos a tiempo, desviación de peso y los indicadores del almacén. En el mes en curso aparece el gráfico «Pedidos de hoy por franja», con los pedidos «Por preparar», «En preparación», «Pesados» y «Listos». También tienes el bloque «Peso pedido frente a real»: kg estimados, kg reales, desviación (en ámbar si pasa el 2 %) y pedidos con aviso de peso. Lo ven Almacén, Preparación, el Jefe de producción y Calidad.",
      acciones: accionesTablero,
      pasos: [
        ...pasosTablero,
        "En el mes en curso, mira «Pedidos de hoy por franja» para saber qué franjas tienen más pedidos sin preparar.",
      ],
      dudas: [
        dudaNoEsDeTuRol,
        {
          pregunta: "¿Por qué no veo «Pedidos de hoy por franja»?",
          respuesta: "Ese gráfico solo aparece cuando miras el mes en curso. En meses pasados no se muestra.",
        },
      ],
      claves: ["tablero de almacén", "preparación", "errores de armado", "desviación de peso", "pedidos por preparar"],
    },

    "TAB-06": {
      queHaces:
        "Ves el tablero de marketing: inversión por plataforma, leads, clientes nuevos, ventas por la web y costo de WhatsApp por pedido. Tienes los gráficos «Inversión por plataforma» y «Leads de las plataformas» (Meta, Google y TikTok). Una nota avisa que el retorno y los costos por lead y por pedido se calcularán cuando el módulo de publicidad esté listo; mientras tanto ves los meses congelados. Lo ve Marketing.",
      acciones: accionesTablero,
      pasos: pasosTablero,
      dudas: [
        dudaNoEsDeTuRol,
        {
          pregunta: "¿Por qué los gráficos salen vacíos si elijo un local?",
          respuesta: "La inversión en publicidad se registra por marca, no por local. Para verla, deja el local en «todos».",
        },
      ],
      claves: ["tablero de marketing", "publicidad", "inversión", "leads", "anuncios", "costo por lead"],
    },

    "TAB-07": {
      queHaces:
        "Ves todos los indicadores que registran los módulos, con su nombre, cómo se calcula, unidad, «Mejor si» (más alto, más bajo o cerca de la meta), la meta general vigente hoy y su estado («Activo» o «Inactivo», «Módulo apagado», «Sin cálculo» o «Solo N roles»). Arriba tienes las cifras «Registrados», «Se calculan», «Con meta vigente» y «De módulos apagados». Un indicador inactivo o de un módulo apagado no se calcula, no se congela ni se muestra en los tableros.",
      acciones: [
        { boton: "Excel", hace: "Descarga el catálogo completo en Excel. Solo aparece si tu rol puede exportar." },
        {
          boton: "Filtros «Módulo» y «Estado» y buscador",
          hace: "Filtra por módulo y por estado: «Activos», «Inactivos», «Se calculan», «Sin cálculo» o «Módulo apagado». El buscador encuentra por código, nombre o fórmula.",
        },
        { boton: "Nombre del indicador", hace: "Abre Detalle y exportación con ese indicador en el mes actual." },
        {
          boton: "Interruptor «Activar» / «Desactivar»",
          hace: "Prende o apaga el indicador en el momento. Solo lo ve quien administra el catálogo (normalmente el administrador del sistema).",
        },
        {
          boton: "Editar",
          hace: "Abre la ficha del indicador. Cambias si está activo, la pantalla de detalle, los decimales (de 0 a 6), la frecuencia y los «Roles que lo ven». Sin ningún rol marcado lo ven todos los roles del tablero; Gerencia y Auditoría ven todo.",
        },
      ],
      pasos: [
        "Usa los filtros o el buscador para encontrar el indicador.",
        "Revisa cómo se calcula, su unidad y su meta de hoy.",
        "Si administras el catálogo, pulsa «Editar» (o haz clic en la fila).",
        "Marca si está activo, ajusta decimales y frecuencia y elige los roles que lo ven.",
        "Pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo editar ni activar indicadores?",
          respuesta: "Editar el catálogo es solo para quien lo administra, normalmente el administrador del sistema. Los demás solo lo consultan.",
        },
        {
          pregunta: "¿Qué pasa si limito los roles que ven un indicador?",
          respuesta:
            "Desaparece de los tableros para los demás roles, que tampoco pueden ponerle meta ni ver su detalle. Gerencia y Auditoría lo siguen viendo.",
        },
      ],
      claves: ["catálogo de indicadores", "fórmula", "activar indicador", "roles que ven", "lista de KPI"],
    },

    "TAB-08": {
      queHaces:
        "Defines la meta de cada indicador por marca y local, con su vigencia y su tolerancia. Cada indicador tiene una sola meta vigente por marca y local en cada fecha. Arriba ves «Metas vigentes», «En verde», «En ámbar» y «En rojo» en el mes actual, y la «Vista previa del semáforo». La tabla muestra el indicador, la marca y el local, la meta con su tolerancia, la vigencia, el valor de este mes y el semáforo.",
      acciones: [
        {
          boton: "Nueva meta",
          hace: "Elige el indicador, la meta, la tolerancia en % (por defecto la general), la marca y el local (o todos), desde cuándo vale, hasta cuándo (vacío es sin fin) y una nota corta. No se guarda si choca con otra meta vigente del mismo indicador, marca y local: primero cierra esa.",
        },
        {
          boton: "Proponer desde el real",
          hace: "Con el último mes congelado, lista los indicadores de los tableros que no tienen meta general, con su valor real como punto de partida. «Usar» abre Nueva meta con ese valor; solo se guarda lo que elijas.",
        },
        {
          boton: "Cerrar",
          hace: "Termina hoy la vigencia de una meta vigente. Pide confirmación.",
        },
        {
          boton: "Vista previa del semáforo",
          hace: "Escribe «Mejor si», «Meta», «Tolerancia %» y «Valor» para ver qué color daría, con las bandas de verde, ámbar y rojo. No guarda nada.",
        },
        { boton: "Filtros «Ver» y «Semáforo»", hace: "Muestran las metas «Vigentes», «No vigentes» o «Todas», y solo las verdes, ámbar o rojas." },
      ],
      pasos: [
        "Revisa las cifras de arriba y filtra las metas en rojo para ver qué indicadores van mal.",
        "Para una meta nueva, pulsa «Nueva meta» (o «Proponer desde el real» y luego «Usar»).",
        "Elige el indicador, escribe la meta y la tolerancia y elige marca y local.",
        "Indica desde cuándo vale y, si quieres, hasta cuándo. Pulsa «Guardar».",
        "Para cambiar una meta, ciérrala con «Cerrar» y crea la nueva desde mañana.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se decide el color del semáforo?",
          respuesta:
            "Si más alto es mejor: verde desde la meta, ámbar hasta la tolerancia por debajo y rojo más abajo. Si más bajo es mejor: verde hasta la meta, ámbar hasta la tolerancia por encima y rojo más arriba. Si es «cerca de la meta»: verde dentro de la tolerancia, ámbar hasta el doble y rojo más lejos.",
        },
        {
          pregunta: "¿Qué meta usa el tablero si hay varias?",
          respuesta: "La más específica: la de la marca y el local; si no hay, la de la marca; luego la del local; y al final la general.",
        },
        {
          pregunta: "¿Por qué no veo «Nueva meta»?",
          respuesta: "Definir metas es solo para quien tiene ese permiso, normalmente Gerencia. Los demás pueden ver las metas y usar la vista previa.",
        },
      ],
      claves: ["metas", "objetivos", "semáforo", "tolerancia", "vigencia", "meta mensual"],
    },

    "TAB-09": {
      queHaces:
        "Ves cada mes con su estado: «Congelado», «Terminado, sin congelar» o «En curso», su corrida vigente, la fecha en que se congeló, cuántos valores guardó, los días que tardó desde el fin de mes y el motivo. Un mes terminado se congela solo el día 3 del mes siguiente a las 02:00 (hora de Lima). Arriba tienes «Último mes congelado», «Días al cierre», «Meses sin congelar» y «Corridas fallidas». Debajo está «Todas las corridas» con su resultado («Correcta», «Falló» o «Congelando»), inicio, valores, quién la hizo y el motivo o error.",
      acciones: [
        {
          boton: "Congelar",
          hace: "En un mes terminado sin congelar, guarda los valores de todos los indicadores del mes para toda la empresa, cada marca y cada local. Tarda unos segundos. Un mes en curso no se puede congelar.",
        },
        {
          boton: "Recalcular",
          hace: "En un mes ya congelado, crea una corrida nueva con los datos de hoy y el tablero pasa a usarla. Pide un motivo de al menos 10 caracteres. La corrida anterior se conserva.",
        },
        { boton: "Nombre del mes", hace: "Abre el Tablero de gerencia en ese mes." },
      ],
      pasos: [
        "Revisa la cifra «Meses sin congelar»: si no está en cero, hay meses terminados con valores en vivo.",
        "En un mes «Terminado, sin congelar», pulsa «Congelar» y confirma.",
        "Si un mes congelado tenía datos mal registrados y ya se corrigieron, pulsa «Recalcular» y escribe el motivo.",
        "Revisa «Todas las corridas» para confirmar que la corrida salió «Correcta».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo los botones «Congelar» y «Recalcular»?",
          respuesta: "Congelar o recalcular un mes lo hacen Gerencia y Administración. Los demás solo ven el estado de cada mes.",
        },
        {
          pregunta: "¿Qué pasa si una corrida falla?",
          respuesta: "La corrida fallida no reemplaza a la anterior: el tablero sigue usando la última corrida correcta. Revisa el error en «Todas las corridas» y vuelve a intentarlo.",
        },
      ],
      claves: ["cierre de mes", "congelar", "recalcular", "corrida", "cierre mensual", "fotografía del mes"],
    },

    "TAB-10": {
      queHaces:
        "Ves de dónde sale un valor: las filas que lo forman, con el mismo mes, marca y local del tablero. Arriba está el indicador con su valor, semáforo, origen, cómo se calcula, la meta con su tolerancia, «Mejor si», numerador y denominador cuando los hay, y el mes anterior. Debajo tienes el gráfico «Últimos 6 meses» (color del semáforo de cada mes, la meta como línea punteada y más claro lo que aún está en vivo), «Corridas de este mes» y la tabla «Lo que forma el valor» con sus totales.",
      acciones: [
        {
          boton: "Indicador y «Mes»",
          hace: "Elige otro indicador activo o cambia el mes. También llegas aquí tocando una tarjeta de cualquier tablero.",
        },
        { boton: "Volver", hace: "Regresa a la pantalla anterior, por ejemplo al tablero." },
        {
          boton: "Excel",
          hace: "Descarga el detalle completo en Excel, con todas las filas aunque en pantalla se muestren menos. Solo aparece si tu rol puede exportar.",
        },
        { boton: "Imprimir / PDF", hace: "Abre el detalle en PDF, listo para imprimir o guardar." },
        {
          boton: "Ir al módulo",
          hace: "Aparece cuando el indicador no tiene detalle propio aquí: te lleva a la pantalla de su módulo, donde está el detalle.",
        },
      ],
      pasos: [
        "Toca una tarjeta en tu tablero, o elige el indicador y el mes aquí.",
        "Revisa el valor, la meta y el semáforo, y compara con el mes anterior.",
        "Mira «Últimos 6 meses» para ver la tendencia.",
        "Revisa «Lo que forma el valor» para encontrar las filas que explican la cifra.",
        "Si necesitas todas las filas, pulsa «Excel»; para imprimir, «Imprimir / PDF».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el valor es distinto del que vi en otro momento?",
          respuesta:
            "Si el mes no está congelado, el valor es en vivo y cambia con los datos nuevos. En «Corridas de este mes» ves cada corrida y cuál vale; si se recalculó, vale la última correcta.",
        },
        {
          pregunta: "¿Por qué no sale la tabla de filas?",
          respuesta: "Algunos indicadores no tienen detalle propio aquí: se ven en la pantalla de su módulo. Usa «Ir al módulo» si aparece.",
        },
      ],
      claves: ["detalle del indicador", "de dónde sale", "exportar", "PDF", "tendencia", "bajar al detalle"],
    },

    "TAB-11": {
      queHaces:
        "Analizas las ventas sin IGV de boletas y facturas (menos notas de crédito), con costo y margen. Comparas un período con el anterior o con el mismo del año pasado. Arriba ves «Venta neta (sin IGV)», «Margen bruto», «Margen %», «Comprobantes», «Ticket promedio», «Clientes que compraron» y «Kilos vendidos», cada una con su variación. Debajo están la venta neta por día o por semana, las ventas abiertas por la dimensión que elijas, «Lo que más sube», «Lo que más baja» y «Productos ABC». Si eres vendedora, ves solo tus ventas.",
      acciones: [
        {
          boton: "Período",
          hace: "Elige «Este mes», «Mes anterior», «7 días», «30 días», «90 días», «Este año» o «Elegir fechas» (con «Desde» y «Hasta», hasta dos años).",
        },
        {
          boton: "Comparar con",
          hace: "Compara con el «Período anterior», el «Mismo período del año pasado» o «Sin comparar».",
        },
        { boton: "Filtros «Canal», «Marca» y «Local»", hace: "Limitan el análisis a un canal, una marca o un local de tu alcance." },
        {
          boton: "Pestañas de dimensión",
          hace: "Abren las ventas por «Categoría», «Marca», «Local», «Canal», «Vendedora», «Cliente», «Producto», «Zona», «Día de la semana» u «Hora». La tabla muestra venta neta, comparación, variación, participación, margen, kg, comprobantes y ticket.",
        },
        {
          boton: "Productos ABC y filtro «Clase»",
          hace: "A son los productos que hacen el 80 % de la venta, B el siguiente 15 % y C el último 5 %. Los C son candidatos a revisar precio, exhibición o retirarlos.",
        },
        { boton: "Exportar a Excel", hace: "Descarga el análisis con los filtros que tengas puestos. Se bloquea si no hay comprobantes en el período." },
      ],
      pasos: [
        "Elige el período y con qué lo quieres comparar.",
        "Si hace falta, filtra por canal, marca o local.",
        "Revisa las cifras de arriba y su variación frente al período de comparación.",
        "Elige una pestaña (por ejemplo «Producto» o «Vendedora») y usa el buscador de la tabla.",
        "Revisa «Lo que más sube», «Lo que más baja» y los productos clase C.",
        "Pulsa «Exportar a Excel» si necesitas el análisis completo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece la comparación con el año pasado?",
          respuesta: "No hay ventas registradas en el mismo período del año pasado. La comparación aparecerá cuando tengas un año de historia.",
        },
        {
          pregunta: "¿Por qué estas ventas no coinciden con las ventas cobradas del tablero?",
          respuesta:
            "Aquí se cuentan comprobantes emitidos sin IGV, restando las notas de crédito y sin los anulados ni rechazados. Los tableros cuentan ventas cobradas de los pedidos, así que las cifras pueden diferir.",
        },
        {
          pregunta: "¿Por qué no veo la pestaña «Vendedora»?",
          respuesta: "Si tu rol es vendedora, el análisis muestra solo tus ventas y no se abre por vendedora.",
        },
      ],
      claves: ["análisis de ventas", "margen", "comparar períodos", "productos ABC", "ventas sin IGV", "ranking de productos"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué significa que un mes esté «Congelado»?",
      respuesta:
        "Que sus valores se guardaron en una corrida y ya no cambian aunque lleguen datos nuevos. Pasa solo el día 3 del mes siguiente, o antes si Gerencia o Administración lo congela en Cierre de indicadores. Mientras tanto, los valores son «En vivo» y se recalculan cada 15 minutos.",
    },
    {
      pregunta: "¿Qué tablero me toca?",
      respuesta:
        "Cada rol tiene el suyo: gerencia, ventas, supervisión de ventas, delivery, almacén y preparación, o marketing. Si abres uno que no es de tu rol, verás un aviso. Gerencia y Auditoría pueden abrir todos.",
    },
    {
      pregunta: "¿Por qué el tablero muestra solo una marca o un local?",
      respuesta:
        "El tablero se calcula con la marca y el local del selector superior, siempre dentro de tu alcance. Si tu usuario tiene marcas o locales limitados, se usa el tuyo y verás una nota que lo explica.",
    },
    {
      pregunta: "¿Cómo veo de dónde sale una cifra?",
      respuesta:
        "Toca la tarjeta o la fila del indicador en el tablero. Se abre Detalle y exportación con el mismo mes, marca y local, y ahí ves las filas que forman el valor, su tendencia y su Excel.",
    },
  ],
};
