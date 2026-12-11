// Ayuda del módulo Maestros comunes. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaMae: AyudaModulo = {
  modulo: "MAE",
  resumen:
    "Aquí están, una sola vez y bien, los datos que usan todos los módulos: trabajadores, medios de pago con sus comisiones, tipo de cambio, unidades y conversiones, catálogos de SUNAT, ubigeo y entidades financieras. Los catálogos de SUNAT, el ubigeo y las entidades son de todo el sistema y solo se consultan.",
  pantallas: {
    "MAE-01": {
      queHaces:
        "Ves al personal de la empresa con su documento, nombre, cargo, local, centro de costo, usuario vinculado (correo y estado del usuario, o «Sin usuario»), fecha de ingreso y estado (activo o cesado con su fecha). Arriba tienes cuatro cifras: trabajadores activos (con cuántos están de baja), con usuario vigente (los que entran al sistema), sin usuario (operarios y apoyo) y ceses de este año. La tabla tiene buscador por nombre, documento, cargo o correo, filtros por local, cargo y estado, y columnas ordenables. Solo ves los trabajadores de los locales de tu alcance. El sueldo nunca se muestra aquí.",
      acciones: [
        { boton: "«Nuevo trabajador»", hace: "Abre el formulario de alta: tipo y número de documento, nombre completo, cargo, local, centro de costo, fecha de ingreso, celular y correo. En «Local» solo se ofrecen los locales que tienes asignados (si no tienes locales asignados, todos). Al registrarlo se abre su ficha. Solo aparece con el permiso de gestionar trabajadores." },
        { boton: "«Importar CSV»", hace: "Lleva a Importar trabajadores para cargar muchos de una vez desde Excel o CSV. Solo aparece con el permiso de gestionar trabajadores." },
        { boton: "Buscador y filtros «Local», «Cargo» y «Estado»", hace: "Buscan por nombre, documento, cargo o correo y filtran por local, cargo y estado (activo o de baja). La búsqueda se hace sobre toda la lista, no solo la página que ves." },
        { boton: "Clic en una fila", hace: "Abre la ficha del trabajador con sus datos, su usuario vinculado y su historia." },
      ],
      pasos: [
        "Usa el buscador o los filtros para encontrar al trabajador.",
        "Revisa en la columna «Usuario» si tiene acceso al sistema y en qué estado está.",
        "Haz clic en la fila para abrir su ficha.",
        "Para registrar a alguien nuevo, pulsa «Nuevo trabajador», completa los datos y pulsa «Registrar trabajador».",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo a todos los trabajadores?", respuesta: "Porque la lista respeta tu alcance: si tu usuario tiene locales asignados, solo ves a los trabajadores de esos locales. Revisa también que no tengas un filtro puesto." },
        { pregunta: "¿Por qué no puedo registrar a alguien en otro local?", respuesta: "Porque crear, editar e importar trabajadores solo se permite en los locales asignados a tu usuario. Si debes registrar en otro local, pide que te lo asignen en Seguridad o que lo haga alguien de ese local." },
        { pregunta: "¿Dónde veo el sueldo?", respuesta: "No se muestra en Maestros. El sueldo es parte de Personal." },
      ],
      claves: ["trabajadores", "personal", "empleados", "planilla", "lista de trabajadores", "colaboradores", "cesados"],
    },
    "MAE-02": {
      queHaces:
        "Ves la ficha completa de un trabajador. En «Datos del trabajador»: documento, nombre, cargo, local, centro de costo, fecha de ingreso, antigüedad en días, celular, correo, estado y, si está cesado, fecha y motivo del cese. En «Usuario vinculado»: su correo (con enlace a la ficha del usuario en Seguridad), estado, nombre, rol, marcas y locales que ve, segundo factor, último ingreso, sesiones abiertas y, si fue desactivado, el motivo. Al pie está la «Historia»: alta, cambios, baja y vínculos de usuario, con quién lo hizo, su rol, la fecha y hora de Lima y el antes y el después de cada campo. Si entras sin elegir a nadie, ves una lista corta para elegir o dar de alta.",
      acciones: [
        { boton: "«Editar»", hace: "Cambia nombre, cargo, local, centro de costo, fecha de ingreso, celular y correo. El tipo y número de documento no se cambian: identifican al trabajador. El local solo se puede cambiar a uno de los que tienes asignados. Solo con el permiso de gestionar trabajadores y si está activo." },
        { boton: "«Vincular usuario»", hace: "Une al trabajador con un usuario del sistema. Solo ofrece usuarios vigentes que no estén con otro trabajador activo; no aparecen los de Intelectalab ni los de clientes empresariales. Un trabajador tiene a lo más un usuario vigente: para cambiarlo, primero desactiva el actual en Seguridad." },
        { boton: "«Dar de baja»", hace: "Pide fecha de cese (no antes del ingreso ni después de hoy), motivo de una lista (renuncia, término de contrato, despido, abandono, jubilación, fallecimiento u otro) y un detalle opcional. Su usuario queda inactivo, se cierran sus sesiones y se revocan sus celulares. Desde entonces no se le asignan rutas, cajas ni tareas y su ficha ya no se edita." },
        { boton: "«Lista»", hace: "Vuelve a la lista de trabajadores." },
        { boton: "Correo del usuario", hace: "Abre la ficha de ese usuario en Seguridad, donde se cambian su rol, su alcance o se desactiva." },
      ],
      pasos: [
        "Abre la ficha desde la lista de trabajadores.",
        "Revisa sus datos y su usuario vinculado.",
        "Si algo cambió, pulsa «Editar», corrige y pulsa «Guardar».",
        "Si necesita entrar al sistema, crea su usuario en Seguridad y luego pulsa «Vincular usuario».",
        "Si dejó de trabajar, pulsa «Dar de baja», elige la fecha y el motivo y confirma.",
      ],
      dudas: [
        { pregunta: "¿Puedo reactivar a un trabajador dado de baja?", respuesta: "No desde la ficha: la baja no se deshace y su usuario tampoco se puede reactivar mientras el trabajador esté de baja. Si vuelve a trabajar, consulta con administración cómo registrarlo." },
        { pregunta: "¿Por qué la historia dice «Tu rol no ve la historia de los registros»?", respuesta: "Porque ver la historia necesita un permiso aparte. Además, sin el permiso de datos personales, el documento, el celular y el correo se ven enmascarados en la historia." },
        { pregunta: "¿Cómo corrijo el número de documento?", respuesta: "No se edita después del alta. Si se registró mal, avisa a administración." },
      ],
      claves: ["ficha del trabajador", "dar de baja", "cese", "vincular usuario", "editar trabajador", "antigüedad", "historia del trabajador"],
    },
    "MAE-03": {
      queHaces:
        "Ves los medios de pago de la empresa (efectivo, Yape, Plin, POS de tarjeta, Mercado Pago, transferencia y crédito) con su código del sistema, tipo, entidad, si exige número de operación, canales donde se aceptan (mostrador, delivery, WhatsApp, TikTok, web, B2B y consignación), plazo de abono, conector, lo cobrado en el mes y su estado. Arriba hay cuatro cifras: medios activos, cuántos exigen número de operación, lo cobrado en el mes con su cantidad de cobros y la comisión vigente de Mercado Pago. Debajo está «Validar un cobro». Los medios del sistema no se borran ni cambian su código o tipo: se configuran o se desactivan.",
      acciones: [
        { boton: "Clic en una fila", hace: "Abre el detalle del medio: código, tipo, entidad, si exige número de operación, si se permite contra entrega, canales, plazo de abono, conector, comisión vigente y estado." },
        { boton: "«Configurar»", hace: "Dentro del detalle. Cambia el nombre visible, la entidad, el plazo de abono (0 a 60 días; 0 es inmediato), si se permite contra entrega y los canales (al menos uno). Pide un motivo de al menos 5 caracteres. Solo con el permiso de gestionar medios de pago." },
        { boton: "«Desactivar» / «Activar»", hace: "Dentro del detalle. Desactivar hace que deje de aceptarse en cobros nuevos; los cobros ya registrados no cambian. Pide motivo de al menos 5 caracteres. Solo con el permiso de gestionar medios de pago." },
        { boton: "«Validar»", hace: "En «Validar un cobro»: eliges el medio y escribes el número de operación para comprobar si el cobro trae lo que el medio exige. Avisa si el medio está desactivado o si falta el número." },
      ],
      pasos: [
        "Revisa en la tabla qué medios están activos y en qué canales.",
        "Haz clic en el medio que quieres ajustar.",
        "Pulsa «Configurar», cambia entidad, plazo, canales o contra entrega, escribe el motivo y pulsa «Guardar configuración».",
        "Si un medio ya no se usará, pulsa «Desactivar» y escribe el motivo.",
      ],
      dudas: [
        { pregunta: "¿Dónde cambio la comisión de un medio?", respuesta: "En Comisiones por medio de pago, con «Nueva comisión». Aquí solo ves la vigente." },
        { pregunta: "¿Puedo crear un medio de pago nuevo?", respuesta: "No desde esta pantalla. Los medios vienen con el sistema; se configuran, activan o desactivan." },
      ],
      claves: ["medios de pago", "formas de pago", "yape", "plin", "tarjeta", "mercado pago", "transferencia", "número de operación"],
    },
    "MAE-04": {
      queHaces:
        "Ves el historial de comisiones de cada medio de pago por vigencia: medio, desde, hasta (o «Sin fin»), porcentaje, monto fijo, si incluye IGV o va más IGV, si hoy está vigente, programada o histórica, y una nota. La tabla tiene buscador por medio o nota, filtro por medio y columnas ordenables; sin orden elegido va por medio y la más nueva primero. Arriba está el simulador «cobro de S/ 100,00 el día X», que calcula la comisión, el IGV de la comisión y el neto que se abona, y la «Comisión efectiva» del mes: por medio, cobros, cobrado, comisión y su porcentaje, con el total y un selector de mes. La comisión es monto × % + fijo, redondeada a 2 decimales. Un aviso recuerda las tasas que faltan confirmar.",
      acciones: [
        { boton: "«Nueva comisión»", hace: "Registra una vigencia: medio, vigente desde, vigente hasta (vacío es sin fin), porcentaje de 0 a 20, monto fijo, si incluye IGV y una nota. Si se cruza con otra vigencia del mismo medio no se registra; marca «Cerrar la vigencia abierta anterior el día previo» para que la anterior termine sola. Solo con el permiso de gestionar medios de pago." },
        { boton: "Simulador", hace: "Eliges medio, fecha del cobro y monto; muestra la comisión que le toca ese día, el IGV si la comisión va más IGV y el neto. Se recalcula solo al cambiar un dato." },
        { boton: "Selector de mes de «Comisión efectiva»", hace: "Cambia el mes de la comisión efectiva. Usa los cobros confirmados en Caja y la comisión vigente el día de cada cobro, en hora de Lima. No hay meses futuros." },
        { boton: "Buscador y filtro «Medio»", hace: "Buscan por medio, nota o porcentaje y filtran el historial por un medio." },
      ],
      pasos: [
        "Revisa la comisión vigente de cada medio en la tabla.",
        "Si el banco o la pasarela cambió la tasa, pulsa «Nueva comisión».",
        "Elige el medio, la fecha desde la que rige, el porcentaje y el monto fijo, e indica si incluye IGV.",
        "Deja marcada «Cerrar la vigencia abierta anterior» y pulsa «Registrar».",
        "Prueba la nueva tasa en el simulador con un cobro de ejemplo.",
      ],
      dudas: [
        { pregunta: "¿Por qué me dice que se cruza con otra comisión?", respuesta: "Porque un medio tiene una sola comisión por fecha. Marca «Cerrar la vigencia abierta anterior el día previo» o elige otras fechas." },
        { pregunta: "¿Por qué la comisión efectiva sale vacía?", respuesta: "Porque solo cuenta cobros confirmados en Caja en ese mes. Si no hay cobros confirmados, no hay nada que calcular." },
      ],
      claves: ["comisiones", "comisión de tarjeta", "tasa", "simulador de comisión", "neto abonado", "comisión efectiva", "IGV de la comisión"],
    },
    "MAE-05": {
      queHaces:
        "Ves el tipo de cambio del dólar día por día en un calendario del mes: compra y venta, el origen (SUNAT, manual o importado), los días hábiles sin carga en rojo, los corregidos en ámbar, los feriados y, con una flecha, la venta que se usa cuando un día no tiene publicación. Arriba hay cuatro cifras: venta aplicable hoy (publicada hoy o la del último publicado), compra aplicable hoy, porcentaje de días hábiles con carga en el mes y cuáles faltan. Más abajo está «¿Qué tipo de cambio usa un documento?» y la tabla «Cargas manuales y correcciones» con fecha, compra, venta, origen, quién cargó o corrigió y motivo, con buscador, filtro de tipo y rango de fechas. Si un día no tiene publicación se usa el último publicado dentro de 7 días; si no hay ninguno, los documentos en dólares de esa fecha no se graban.",
      acciones: [
        { boton: "«Cargar de SUNAT hoy»", hace: "Trae el tipo de cambio del día desde SUNAT. Si todavía no hay conexión con SUNAT, avisa que hay que registrarlo a mano. Si ese día ya estaba cargado, no hace nada. Solo con el permiso de editar el tipo de cambio." },
        { boton: "«Registrar a mano»", hace: "Registra compra y venta de una fecha (hoy o pasada, nunca futura). Ambas mayores que cero y la compra no mayor que la venta. No tiene campo de nota ni de motivo. Si ese día ya tiene tipo de cambio, no se registra de nuevo: corrígelo desde el calendario con su motivo. Solo con el permiso de editar el tipo de cambio." },
        { boton: "Clic en un día", hace: "Abre el detalle: día, si es hábil o feriado, compra, venta, origen, quién lo cargó y la corrección si la hubo. Desde ahí, con permiso, «Cargar de SUNAT», «Registrar a mano» o «Corregir»." },
        { boton: "«Corregir»", hace: "Cambia compra y venta de un día ya cargado. Exige un motivo de al menos 10 caracteres; la corrección queda en la auditoría con tu nombre y el valor anterior." },
        { boton: "«Calcular»", hace: "En «¿Qué tipo de cambio usa un documento?»: con la fecha del documento y un monto en dólares, dice qué venta se usa, de qué fecha y cuánto da en soles." },
        { boton: "Selector de mes", hace: "Las flechas y las listas de mes y año cambian el mes del calendario y de las cifras de cobertura." },
      ],
      pasos: [
        "Revisa la cifra «Venta aplicable hoy»: si sale en rojo, hoy no hay tipo de cambio.",
        "Pulsa «Cargar de SUNAT hoy»; si no hay conexión, pulsa «Registrar a mano».",
        "Escribe compra y venta y pulsa «Registrar».",
        "Para un día pasado sin carga, haz clic en el día rojo del calendario y regístralo.",
        "Si un valor está mal, haz clic en el día, pulsa «Corregir», escribe el valor correcto y el motivo.",
      ],
      dudas: [
        { pregunta: "¿Qué pasa si no se carga el tipo de cambio un día?", respuesta: "Se usa la venta del último día publicado dentro de los 7 días anteriores. Si no hay ninguno en ese plazo, los documentos en dólares de esa fecha no se graban hasta que lo registres." },
        { pregunta: "¿Dónde escribo el motivo de un registro a mano?", respuesta: "El registro a mano no lleva nota ni motivo. El motivo se escribe solo al corregir: haz clic en el día del calendario y pulsa «Corregir»." },
        { pregunta: "¿Se carga solo?", respuesta: "Está programado para los días hábiles a la hora indicada arriba, cuando haya conexión con SUNAT. Mientras no la haya, se registra a mano." },
      ],
      claves: ["tipo de cambio", "dólar", "compra y venta", "SUNAT", "corregir tipo de cambio", "calendario cambiario", "TC"],
    },
    "MAE-06": {
      queHaces:
        "Ves dos tablas. «Unidades de medida»: código SUNAT, nombre, tipo (unidad, peso, volumen, servicio o empaque), decimales permitidos, origen (del sistema o propia) y si el código está vigente en el catálogo de unidades de SUNAT. «Conversiones»: cada una en un sentido («1 kg = 1000 g»), con su inversa calculada y una nota. Ambas tienen columnas ordenables. Debajo está la «Calculadora de conversión». Una cantidad no lleva más decimales de los que admite su unidad (por ejemplo, 1,5 unidades se rechaza) y, sin conversión entre dos unidades, la operación se rechaza.",
      acciones: [
        { boton: "«Nueva unidad»", hace: "Da de alta una unidad propia: eliges un código vigente del catálogo de unidades de SUNAT que la empresa aún no use, su nombre (por defecto el de SUNAT), su tipo y los decimales permitidos (0 a 6). Las unidades del sistema no se cambian. Solo con el permiso de gestionar unidades." },
        { boton: "«Nueva conversión»", hace: "Registra una conversión entre dos unidades distintas con su factor (mayor que cero) y una nota. Se registra en un solo sentido: la inversa se calcula sola. No se repite un par que ya existe en ningún sentido. Solo con el permiso de gestionar unidades." },
        { boton: "«Convertir»", hace: "En la calculadora: cantidad, unidad de origen y destino. Muestra el resultado o el motivo del rechazo (decimales de más o conversión no definida)." },
      ],
      pasos: [
        "Revisa si la unidad que necesitas ya está en la tabla.",
        "Si no está, pulsa «Nueva unidad», elige su código SUNAT, tipo y decimales, y pulsa «Registrar».",
        "Para relacionarla con otra, pulsa «Nueva conversión», elige «De» y «A», escribe el factor y pulsa «Registrar».",
        "Comprueba el resultado en la calculadora.",
      ],
      dudas: [
        { pregunta: "No me aparecen códigos para una nueva unidad. ¿Qué hago?", respuesta: "La empresa ya usa todos los códigos vigentes del catálogo cargado. Pide a Intelectalab que actualice el catálogo de SUNAT." },
        { pregunta: "¿Tengo que registrar también la conversión inversa?", respuesta: "No. Se calcula sola como 1 ÷ factor, y el sistema no deja registrarla aparte." },
      ],
      claves: ["unidades de medida", "kilo", "gramos", "conversiones", "factor", "decimales", "calculadora de unidades"],
    },
    "MAE-07": {
      queHaces:
        "Consultas los catálogos de la facturación electrónica de SUNAT, cada uno en su pestaña: tipo de documento, unidad de medida, documento de identidad, afectación del IGV, tipos de nota de crédito y de débito, documentos relacionados, modalidad de transporte y motivo de traslado (solo salen los que están cargados). Cada código muestra su descripción, desde cuándo rige, hasta cuándo (o «Sin fin») y si hoy está vigente. La tabla tiene buscador por código o descripción, sin distinguir tildes, y columnas ordenables. Debajo está «¿Se puede usar este código?». Son de todo el sistema y de solo lectura: los actualiza Intelectalab cuando SUNAT los cambia.",
      acciones: [
        { boton: "Pestañas de catálogo", hace: "Cambian el catálogo que ves y limpian la búsqueda." },
        { boton: "Buscador", hace: "Encuentra por código o descripción dentro del catálogo elegido." },
        { boton: "«Validar»", hace: "En «¿Se puede usar este código?»: eliges catálogo, escribes el código y la fecha del documento. Te dice si existe y si está vigente en esa fecha, con su descripción." },
      ],
      pasos: [
        "Elige la pestaña del catálogo.",
        "Busca el código o la descripción.",
        "Revisa la columna «Hoy» para saber si está vigente.",
        "Para una fecha concreta, usa «¿Se puede usar este código?» y pulsa «Validar».",
      ],
      dudas: [
        { pregunta: "¿Puedo agregar o cambiar un código?", respuesta: "No. Los catálogos son de todo el sistema y solo los actualiza Intelectalab cuando SUNAT publica cambios." },
      ],
      claves: ["catálogos SUNAT", "códigos SUNAT", "afectación IGV", "tipo de documento", "nota de crédito", "motivo de traslado", "facturación electrónica"],
    },
    "MAE-08": {
      queHaces:
        "Consultas el ubigeo: departamento, provincia y distrito con su código del INEI. Arriba hay cuatro cifras: distritos de Lima Metropolitana, del Callao y de Arequipa (para envíos a provincia) y cantidad de departamentos. Un aviso muestra el ubigeo y el distrito de cada local activo. La tabla muestra código, nivel, departamento, provincia, distrito y cuántas direcciones de clientes usan cada uno; tiene buscador por código, departamento, provincia o distrito, filtros por nivel y departamento, columnas ordenables y páginas de 25. Es de todo el sistema y de solo lectura: lo actualiza Intelectalab con el archivo oficial del INEI.",
      acciones: [
        { boton: "Buscador", hace: "Encuentra por código, departamento, provincia o distrito en todo el ubigeo." },
        { boton: "Filtros «Nivel» y «Departamento»", hace: "Muestran solo departamentos, provincias o distritos, y solo los de un departamento." },
      ],
      pasos: [
        "Escribe el nombre del distrito o su código en el buscador.",
        "Si hay muchos resultados, filtra por departamento o por nivel «Distrito».",
        "Revisa en «Direcciones» cuántos clientes tienen dirección en ese distrito.",
      ],
      dudas: [
        { pregunta: "Falta un distrito o un código está mal. ¿Lo puedo corregir?", respuesta: "No desde aquí. El ubigeo es de todo el sistema; avisa a Intelectalab para que lo actualice con el archivo oficial." },
      ],
      claves: ["ubigeo", "distritos", "provincias", "departamentos", "INEI", "código de distrito", "zonas de Lima"],
    },
    "MAE-09": {
      queHaces:
        "Consultas las entidades financieras: bancos, billeteras (Yape, Plin), adquirentes (Niubiz, Izipay), pasarelas (Mercado Pago) y cajas municipales. Cada una muestra su código, nombre, tipo, RUC, código CCI, los medios de pago que la usan y su estado. La tabla tiene buscador por código, nombre, RUC, CCI o medio de pago, filtro por tipo y columnas ordenables. Son de todo el sistema y de solo lectura; se enlazan a los medios de pago y a las cuentas de Caja.",
      acciones: [
        { boton: "Buscador y filtro «Tipo»", hace: "Encuentran por código, nombre, RUC, CCI o medio de pago y filtran por banco, billetera, adquirente, pasarela o caja municipal." },
        { boton: "Clic en una fila", hace: "Abre la ficha de la entidad con código, tipo, RUC, código CCI, medios de pago que la usan y estado." },
      ],
      pasos: [
        "Busca la entidad por nombre o filtra por su tipo.",
        "Haz clic en ella para ver su ficha.",
        "Revisa qué medios de pago la usan.",
        "Para cambiar la entidad de un medio, ve a Medios de pago y usa «Configurar».",
      ],
      dudas: [
        { pregunta: "¿Dónde veo las cuentas de la empresa en cada banco?", respuesta: "Todavía no se muestran en esta ficha. Las cuentas de la empresa se manejan en Caja." },
      ],
      claves: ["entidades financieras", "bancos", "billeteras", "Niubiz", "Izipay", "pasarela de pago", "CCI"],
    },
    "MAE-10": {
      queHaces:
        "Cargas muchos trabajadores de una vez. En «1. Archivo» descargas el modelo en Excel (con instrucciones, ejemplos y listas de tus locales asignados y de los centros de costo), lo subes ya lleno (Excel o CSV de hasta 2 MB) o pegas las filas separadas por punto y coma: tipo de documento, número, nombre, cargo, local (L1, L2…), centro de costo, fecha de ingreso, celular y correo. Viene un ejemplo con un error a propósito. Al validar, ves tres cifras (filas leídas, válidas y con errores) y en «2. Vista previa» cada fila con su documento, nombre, cargo, local, ingreso y el resultado: «Lista para grabar» o el error. Hasta 500 filas por vez.",
      acciones: [
        { boton: "Descargar modelo / subir archivo", hace: "Descarga el modelo en Excel o sube un Excel o CSV; su contenido pasa al cuadro de texto para revisarlo. Solo con el permiso de gestionar trabajadores." },
        { boton: "«Validar»", hace: "Revisa fila por fila sin grabar nada: documento válido (DNI de 8 dígitos; carné de extranjería o pasaporte de 6 a 15 letras o números), que no exista ya ni se repita en el archivo, nombre y cargo, local y centro de costo existentes (el local, además, entre los que tienes asignados), fecha AAAA-MM-DD o DD/MM/AAAA, celular y correo válidos. Sin el permiso de gestionar trabajadores el botón queda deshabilitado." },
        { boton: "«Grabar N fila(s) válidas»", hace: "Registra solo las filas sin errores; las que tienen error no se graban. Al terminar vuelve a la lista de trabajadores." },
        { boton: "«Restaurar ejemplo»", hace: "Vuelve a poner el texto de ejemplo en el cuadro." },
      ],
      pasos: [
        "Descarga el modelo en Excel y llena una fila por trabajador.",
        "Súbelo, o pega las filas en el cuadro de texto.",
        "Pulsa «Validar» y revisa la vista previa.",
        "Corrige las filas con error en el archivo o en el cuadro y vuelve a validar.",
        "Pulsa «Grabar N fila(s) válidas».",
      ],
      dudas: [
        { pregunta: "¿Qué pasa con las filas que tienen error?", respuesta: "No se graban. Se registran solo las válidas; corrige las demás y vuelve a importarlas." },
        { pregunta: "Una fila dice que el local no está entre mis locales asignados.", respuesta: "Solo puedes importar trabajadores en los locales que tienes asignados; el modelo de Excel ya trae solo esos. Cambia el local de la fila o pide a quien tenga ese local que la importe." },
        { pregunta: "Mi archivo tiene más de 500 filas.", respuesta: "Divídelo en partes de hasta 500 filas e impórtalas por separado." },
      ],
      claves: ["importar trabajadores", "carga masiva", "subir Excel", "CSV", "plantilla de trabajadores", "alta masiva"],
    },
  },
  preguntas: [
    { pregunta: "¿Qué pasa cuando doy de baja a un trabajador?", respuesta: "Queda cesado con su fecha y motivo, su usuario se desactiva, se cierran sus sesiones y se revocan sus celulares. Ya no se le asignan rutas, cajas ni tareas, y su ficha no se edita. Se hace desde la ficha del trabajador con «Dar de baja»." },
    { pregunta: "¿Por qué no se graba un documento en dólares?", respuesta: "Porque no hay tipo de cambio para esa fecha ni en los 7 días anteriores. Regístralo en Maestros › Tipo de cambio con «Registrar a mano» o haciendo clic en el día del calendario." },
    { pregunta: "¿Cómo cambio la comisión de Yape, del POS o de Mercado Pago?", respuesta: "En Comisiones por medio de pago pulsa «Nueva comisión», elige el medio, la fecha desde la que rige y la tasa, y deja marcada «Cerrar la vigencia abierta anterior». Las comisiones pasadas no se borran: quedan como historial." },
    { pregunta: "¿Puedo cambiar los catálogos de SUNAT, el ubigeo o las entidades financieras?", respuesta: "No. Son de todo el sistema y solo se consultan. Los actualiza Intelectalab cuando cambian; si falta algo, avísale." },
    { pregunta: "¿Cómo le doy acceso al sistema a un trabajador?", respuesta: "Crea su usuario en Seguridad con «Invitar usuario» y luego, en la ficha del trabajador, pulsa «Vincular usuario». Un trabajador tiene a lo más un usuario vigente." },
  ],
};
