// Ayuda del módulo Plataforma, segunda parte: de Series y numeración al Asistente de configuración inicial.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/plt.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasPlt2: Record<string, AyudaPantalla> = {
  "PLT-08": {
    queHaces:
      "Ves las series de comprobantes, guías y documentos internos de cada empresa. Arriba hay cuatro cifras: series (activas y electrónicas), la serie más cargada con el porcentaje del rango que ya usó, cuántas pasan el aviso (por defecto el 95 % del rango de 99 999 999) y los documentos numerados en este sistema, sin contar los de series migradas. La tabla muestra serie, tipo de documento, si es electrónica o interna, local (o toda la empresa), marca (o todas), siguiente número, uso del rango con su barra y estado. Puedes buscar por serie o nota y filtrar por tipo, marca, local y estado. El número se asigna al emitir: si la emisión falla, el número no se pierde.",
    acciones: [
      { boton: "«Nueva serie»", hace: "Abre el formulario para crear una serie. Solo con permiso para administrar series y si ya hay al menos una empresa." },
      { boton: "«Crear serie»", hace: "Pide tipo de documento, serie y correlativo siguiente. Las electrónicas siguen el formato de SUNAT: factura F y 3 caracteres (F006), boleta B y 3 (B011), nota de crédito FC o BC y 2, nota de débito FD o BD y 2, guía de remisión T y 3. Las internas tienen de 2 a 4 letras o números. Local, marca y nota son opcionales; el local y la marca deben ser de la misma empresa. Una serie no se repite y, una vez creada, no se edita." },
      { boton: "Clic en una fila", hace: "Abre la ficha de la serie: estado, si es electrónica, local, marca, siguiente número, uso del rango, a qué se aplica (en notas), empresa, nota, motivo del último cambio y los últimos 8 comprobantes emitidos con ella." },
      { boton: "«Activar» / «Desactivar»", hace: "Desde la ficha o marcando varias filas. Pide un motivo de 10 a 40 caracteres. Una serie inactiva no numera documentos nuevos; al reactivarla sigue desde su siguiente número." },
    ],
    pasos: [
      "Pulsa «Nueva serie».",
      "Elige el tipo de documento: la casilla «Electrónica» se marca sola si el tipo se envía a SUNAT.",
      "Escribe la serie con el formato que te indica el campo.",
      "Si la serie es de un solo local o una sola marca, elígelos; si no, déjalos vacíos.",
      "Escribe el correlativo siguiente: 1 para una serie nueva, o el que sigue al último emitido si viene de otro sistema.",
      "Pulsa «Crear serie».",
    ],
    dudas: [
      { pregunta: "¿Qué hago si una serie pasa el aviso del rango?", respuesta: "Crea una serie nueva del mismo tipo antes de que se acaben los números y, cuando empieces a usarla, desactiva la anterior." },
      { pregunta: "¿Puedo corregir el siguiente número de una serie?", respuesta: "No. Una serie no se edita después de creada: su correlativo lo lleva el sistema al emitir. Si se creó mal, desactívala y crea otra." },
    ],
    claves: ["serie", "correlativo", "numeración", "serie de boleta", "serie de factura", "guía de remisión", "nueva serie", "rango de números"],
  },
  "PLT-09": {
    queHaces:
      "Ves los meses de cada empresa con su estado (abierto o cerrado). Arriba hay cuatro cifras: meses cerrados, porcentaje cerrado a tiempo (hasta el día límite del mes siguiente), el mes pendiente de cierre con su fecha límite (avisa si ya venció) y si Contabilidad está encendida, porque su cierre usa estos mismos meses. El calendario del año muestra cada mes con su estado, quién y cuándo lo cerró, su fecha límite y etiquetas de «A tiempo», «Fuera de plazo» y reaperturas. Abajo está el historial de aperturas, cierres y reaperturas de todos los meses, con buscador por motivo o persona y filtro por acción. Si hay más de una empresa, se elige arriba.",
    acciones: [
      { boton: "«Cerrar»", hace: "Solo aparece en el siguiente mes que toca cerrar, ya terminado. Pide confirmación y una nota opcional. Al cerrar, ningún módulo puede registrar documentos con fecha de ese mes. Los meses se cierran en orden. Solo con permiso para cerrar períodos." },
      { boton: "«Reabrir»", hace: "Solo aparece en el último mes cerrado. Pide un motivo de al menos 10 caracteres, que queda en el historial. No se puede si hay meses posteriores cerrados. Solo con permiso para reabrir períodos, que es distinto del de cerrar." },
      { boton: "«Historial»", hace: "Abre la ficha del mes: estado, cierre, si fue a tiempo, fecha límite y la línea de tiempo de sus aperturas, cierres y reaperturas." },
    ],
    pasos: [
      "Si hay varias empresas, elige la empresa arriba.",
      "Busca en el calendario el mes marcado como «Pendiente de cierre».",
      "Antes de cerrar, confirma que ya se registraron todos los documentos de ese mes.",
      "Pulsa «Cerrar», escribe una nota si quieres y confirma con «Cerrar período».",
      "Si hay que corregir algo de un mes cerrado, pulsa «Reabrir» en el último mes cerrado y escribe el motivo.",
    ],
    dudas: [
      { pregunta: "¿Por qué no aparece el botón «Cerrar» en el mes actual?", respuesta: "Porque un mes en curso se cierra recién desde el mes siguiente. Además, se cierran en orden: primero el más antiguo que siga abierto." },
      { pregunta: "¿Por qué no puedo reabrir un mes?", respuesta: "Solo se reabre el último mes cerrado. Si hay meses posteriores cerrados, primero reábrelos, del más reciente al más antiguo. También necesitas el permiso para reabrir." },
    ],
    claves: ["período", "cierre de mes", "cerrar mes", "reabrir mes", "mes cerrado", "calendario contable", "cierre mensual"],
  },
  "PLT-10": {
    queHaces:
      "Ves los valores que ajustan cómo funciona cada módulo. Arriba hay cuatro cifras: parámetros (y en cuántos módulos), cuántos tienen valor propio distinto del de por defecto, cambios registrados en el historial y cuántos tiene el módulo elegido. Eliges el módulo en una lista (indica los apagados) o buscas por clave o descripción en todos a la vez. La tabla muestra la clave, para qué sirve, el valor vigente, el ámbito (empresa o por defecto, y si tiene valores por local o marca), la unidad, el rango permitido, el tipo y el valor por defecto. Rige el más específico: el de una marca o un local, después el de la empresa y, si no hay, el de por defecto.",
    acciones: [
      { boton: "Clic en una fila", hace: "Abre la ficha del parámetro: módulo, descripción, valor que rige, de dónde sale, valor por defecto, tipo, rango, para qué se puede fijar, sus valores propios y su historial." },
      { boton: "«Guardar cambio»", hace: "En la ficha, cambia el valor para toda la empresa o, si el parámetro lo admite, para una marca o un local. Pide un motivo de al menos 10 caracteres. El valor debe respetar su tipo y su rango y ser distinto del vigente. Solo con permiso para editar parámetros; los de seguridad también con permiso para editar las políticas de seguridad." },
      { boton: "«Volver al por defecto» / «Quitar»", hace: "Quita el valor propio de la empresa (rige otra vez el de por defecto) o el de una marca o local (rige el de la empresa). Pide motivo. Mismo permiso." },
      { boton: "«Ver historial de cambios»", hace: "Lleva a Historial de parámetros." },
    ],
    pasos: [
      "Elige el módulo en la lista o escribe en el buscador lo que quieres ajustar.",
      "Haz clic en el parámetro para abrir su ficha y lee su descripción y su rango.",
      "En «Cambiar el valor», escribe o elige el nuevo valor.",
      "Si el parámetro lo permite, elige si es para toda la empresa, una marca o un local.",
      "Escribe el motivo y pulsa «Guardar cambio».",
    ],
    dudas: [
      { pregunta: "¿Se recalcula lo anterior cuando cambio un parámetro?", respuesta: "No. El valor nuevo rige desde ese momento; lo ya calculado con el valor anterior se queda como estaba." },
      { pregunta: "¿Por qué no veo el formulario para cambiar el valor?", respuesta: "Porque tu rol no tiene permiso para editar parámetros. Puedes consultar la ficha, pero el cambio lo hace quien administra el sistema." },
    ],
    claves: ["parámetros", "configuración", "ajustes", "valor por defecto", "cambiar parámetro", "reglas del sistema"],
  },
  "PLT-11": {
    queHaces:
      "Ves cada cambio de un parámetro: fecha, clave, módulo, para quién rige (empresa, un local o una marca), el valor anterior y el nuevo, quién lo hizo y el motivo. Arriba hay cuatro cifras: cambios, parámetros distintos que se cambiaron, usuarios que hicieron cambios y la fecha del último cambio. Puedes buscar por clave, motivo o persona y filtrar por módulo, clave, persona y ámbito. El historial no se edita ni se borra, y lo ya calculado con el valor anterior no se recalcula.",
    acciones: [
      { boton: "Buscar y filtros", hace: "Busca por clave, motivo o persona, y filtra por módulo, clave, persona y «Para» (empresa, un local o una marca)." },
      { boton: "Clic en una fila", hace: "Abre la ficha del parámetro con su valor actual e historial. Quien tiene permiso puede cambiarlo desde ahí, con motivo." },
    ],
    pasos: [
      "Usa los filtros o el buscador para encontrar el cambio que te interesa.",
      "Compara el valor anterior con el nuevo y lee el motivo.",
      "Si necesitas ver el valor actual o revertirlo, haz clic en la fila para abrir el parámetro.",
    ],
    dudas: [
      { pregunta: "¿Puedo deshacer un cambio desde el historial?", respuesta: "No directamente. Abre el parámetro y guarda el valor anterior como un cambio nuevo, con su motivo: así también queda registrado." },
    ],
    claves: ["historial de parámetros", "quién cambió", "auditoría de configuración", "cambios de parámetros", "bitácora de ajustes"],
  },
  "PLT-12": {
    queHaces:
      "Ves los módulos que usa la empresa. Arriba hay cuatro cifras: módulos del catálogo, encendidos, apagados (con la lista) y los del núcleo, que siempre están encendidos. La tabla muestra cada módulo con su nombre y descripción, qué módulos necesita (en rojo los que están apagados), cuáles dependen de él, su estado (núcleo, plataforma, encendido o apagado) y el motivo del último cambio, con buscador y filtro por estado. Si Telefonía está en tu plan, ves además su lista de activación: proveedor y números contratados, desvío del operador, aviso de grabación, usuarias de las vendedoras, política de grabación firmada y encendido, con el avance y quién hizo cada paso. Un módulo apagado oculta sus pantallas, botones e indicadores y sus permisos no valen; lo registrado se conserva.",
    acciones: [
      { boton: "«Encender» / «Apagar»", hace: "Cambia el estado del módulo. Pide un motivo de al menos 10 caracteres. Para encender, deben estar encendidos los módulos que necesita y el módulo debe estar en tu plan; no se apaga si otro encendido lo necesita. Los del núcleo y los que maneja Intelectalab no se cambian. Telefonía solo se enciende con los pasos 1 a 5 de su lista hechos. Solo con permiso para encender y apagar módulos." },
      { boton: "«Marcar hecho»", hace: "Registra un paso de la lista de Telefonía con su responsable y la evidencia (documento, constancia o prueba). Con permiso para encender módulos o para configurar Telefonía." },
      { boton: "«Deshacer»", hace: "Vuelve a dejar pendiente un paso de la lista. No se puede con Telefonía encendida: primero hay que apagarla." },
      { boton: "Clic en una fila", hace: "Abre la ficha del módulo: si es núcleo, estado, qué necesita, qué usa si está encendido, qué depende de él, último cambio, motivo y sus últimos encendidos y apagados." },
    ],
    pasos: [
      "Busca el módulo en la tabla.",
      "Si el botón está desactivado, pasa el cursor sobre él para ver por qué (por ejemplo, qué módulo hay que encender antes).",
      "Pulsa «Encender» o «Apagar».",
      "Escribe el motivo y confirma.",
      "Para Telefonía, completa primero su lista de activación con «Marcar hecho» en cada paso.",
    ],
    dudas: [
      { pregunta: "¿Por qué no puedo encender un módulo?", respuesta: "Porque falta encender un módulo que necesita, porque no está en tu plan (se contrata en Mi suscripción) o, en Telefonía, porque su lista de activación está incompleta." },
      { pregunta: "¿Se pierde la información al apagar un módulo?", respuesta: "No. Solo se ocultan sus pantallas y sus permisos dejan de valer. Al encenderlo de nuevo, todo aparece como estaba." },
    ],
    claves: ["módulos", "encender módulo", "apagar módulo", "activar módulo", "dependencias", "telefonía", "lista de activación"],
  },
  "PLT-13": {
    queHaces:
      "Ves la dirección web con la que entran los usuarios de tu negocio, para todas sus empresas y marcas. Arriba hay cuatro cifras: el cliente con su plan, su estado (si no está activo, no se muestra el inicio de sesión), el dominio principal y cuántos dominios hay, con los pendientes de DNS. La tabla muestra cada dominio, si es el principal, su estado (activo, en preparación, pendiente de DNS o inactivo) y su verificación (fecha, el registro TXT que falta o «Asignado por Intelectalab»). Toda empresa nueva recibe una dirección con su nombre (tunegocio.gestioncarnica.com), que se activa sola en unos minutos. Tus usuarios entran por la dirección general, por esa o por tu dominio propio verificado; los correos de invitación y de recuperar contraseña llevan la dirección del dominio principal. Cada dominio es de un solo cliente.",
    acciones: [
      { boton: "«Agregar dominio propio»", hace: "Registra un dominio tuyo, mejor un subdominio como sistema.tunegocio.pe. Queda pendiente de DNS. No se aceptan direcciones del propio sistema (esas las asigna Intelectalab) ni un dominio ya registrado. Solo con permiso para administrar el dominio de acceso." },
      { boton: "«Verificar» / «Verificar ahora»", hace: "Muestra los dos registros que debes crear en tu DNS (un CNAME y un TXT, con botón para copiarlos) y revisa si ya están. Puedes marcar «Usarlo como dominio principal al verificarse». Si el TXT todavía no se encuentra, te avisa." },
      { boton: "«Hacer principal»", hace: "Hace que un dominio activo sea la dirección que se muestra a los usuarios para entrar." },
      { boton: "«Desactivar» / «Retirar»", hace: "Desactiva un dominio activo o retira uno pendiente: ya no se podrá entrar por él. No se puede con el principal (primero elige otro) ni con los que asignó Intelectalab." },
    ],
    pasos: [
      "Pulsa «Agregar dominio propio» y escribe el subdominio, por ejemplo sistema.donguando.com.",
      "Copia los registros CNAME y TXT que te muestra la ventana de verificación.",
      "Créalos en el panel de quien te vende el dominio.",
      "Espera a que el DNS se actualice (puede tardar unas horas) y pulsa «Verificar ahora».",
      "Si quieres que sea la dirección oficial, marca usarlo como principal o pulsa «Hacer principal» después.",
    ],
    dudas: [
      { pregunta: "¿Por qué dice que no encuentra el registro TXT?", respuesta: "Porque el DNS todavía no se actualizó o el nombre quedó mal escrito. Algunos paneles piden el nombre sin el dominio final. Revisa, espera un rato y vuelve a verificar." },
      { pregunta: "¿Cuándo funciona el candado (https) de mi dominio?", respuesta: "Se activa solo unos minutos después de que el dominio se verifica." },
    ],
    claves: ["dominio", "subdominio", "dirección web", "DNS", "CNAME", "dominio propio", "URL de acceso"],
  },
  "PLT-14": {
    queHaces:
      "Sigues una lista guiada para poner en marcha el sistema, con el porcentaje de avance, cuántas comprobaciones y pasos están completos y una barra de progreso. Los pasos son: datos de la empresa, marcas, colores y logo, locales, centros de costo (uno por área), series, usuarios iniciales, medios de pago y módulos. Cada paso sale en una tarjeta con sus comprobaciones (por ejemplo «RUC válido en cada empresa», «Todos con su ubicación en el mapa», «Factura y boleta para cada marca», «Administrador del sistema», «Efectivo, Yape, Plin, tarjeta y transferencia») y un detalle de lo que encontró. Aquí no se llena nada: cada casilla se marca sola cuando el dato está en su pantalla y es válido. El siguiente paso pendiente se resalta.",
    acciones: [
      { boton: "«Volver a revisar»", hace: "Vuelve a comprobar todos los pasos con los datos actuales." },
      { boton: "Nombre de un paso (arriba)", hace: "Lleva a la tarjeta de ese paso y la resalta un momento." },
      { boton: "«Completar en su pantalla» / «Ver en su pantalla»", hace: "Abre la pantalla donde se completa ese paso: Empresas, Marcas, Locales, Centros de costo, Series, Usuarios, Medios de pago o Módulos activables." },
    ],
    pasos: [
      "Mira el porcentaje de avance y el paso resaltado: es el siguiente pendiente.",
      "Revisa sus comprobaciones pendientes y el detalle de cada una.",
      "Pulsa «Completar en su pantalla» y llena lo que falta.",
      "Vuelve al asistente y pulsa «Volver a revisar».",
      "Repite hasta llegar al 100 %.",
    ],
    dudas: [
      { pregunta: "¿Por qué una casilla sigue pendiente si ya llené el dato?", respuesta: "Porque el dato no está completo o no es válido para todos: por ejemplo, un local sin pin o una marca sin serie de factura. Lee el detalle a la derecha de la casilla y pulsa «Volver a revisar»." },
    ],
    claves: ["asistente", "configuración inicial", "puesta en marcha", "primeros pasos", "avance de configuración", "checklist"],
  },
};
