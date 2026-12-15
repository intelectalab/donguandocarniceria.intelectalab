// Ayuda del módulo Contabilidad. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaCnt: AyudaModulo = {
  modulo: "CNT",
  resumen:
    "Aquí lleva la contadora, con sus practicantes, la contabilidad de la empresa dentro del sistema: plan de cuentas, reglas de asiento, asientos automáticos y manuales, la bandeja de lo que no se pudo asentar solo, SIRE, libros, bancos, cierre del mes y estados financieros. La practicante prepara y clasifica; la contadora aprueba, y quien prepara nunca aprueba lo suyo.",
  pantallas: {
    "CNT-01": {
      queHaces:
        "Ves el plan contable de la empresa como un árbol: cada cuenta aparece con sangría según su nivel y las que agrupan van en negrita. Arriba tienes cuatro cifras: «Cuentas» (todas), «Reciben movimientos» (las de detalle), «Exigen centro de costo» e «Inactivas». La tabla muestra la cuenta (código y nombre), el «Tipo» (activo, pasivo, patrimonio, ingreso, gasto, costo, analítica de clase 9 o control), la «Naturaleza» (deudora o acreedora), «Movimientos» («Recibe» o «Agrupa»), lo que «Exige» cada cuenta (centro de costo, tercero o marca), el «Destino» al debe y al haber (el amarre a la clase 9 y a la 79) y el «Estado» (activa o inactiva).",
      acciones: [
        {
          boton: "Nueva cuenta",
          hace: "Abre el formulario para crear una cuenta: código, nombre, tipo, naturaleza, destino al debe y al haber, y si recibe movimientos y exige centro de costo, tercero o marca. El código tiene de 2 a 10 dígitos y su cuenta madre debe existir; si la madre recibía movimientos pasa a solo agrupar, y si ya tiene movimientos no se le crean subcuentas. Solo lo ve y lo puede guardar la contadora.",
        },
        {
          boton: "Clic en una cuenta",
          hace: "Abre la cuenta para editarla (el código no cambia). Puedes desactivarla. Una cuenta que ya tiene movimientos no deja de recibirlos: para dividirla crea subcuentas nuevas y desactívala. Las cuentas de destino deben existir y recibir movimientos. Solo se abre para la contadora.",
        },
        { boton: "Filtros «Tipo» y «Movimientos»", hace: "Filtran por tipo de cuenta y por «Reciben movimientos» o «Solo agrupan». El buscador encuentra por el inicio del código o por parte del nombre." },
        { boton: "Tarjetas «Cuentas» y «Reciben movimientos»", hace: "«Cuentas» quita los filtros y «Reciben movimientos» muestra solo las cuentas de detalle." },
      ],
      pasos: [
        "Busca la cuenta madre por su código para ver dónde va la nueva.",
        "Pulsa «Nueva cuenta» y escribe el código completo (por ejemplo, la madre más dos dígitos) y el nombre.",
        "Elige el tipo y la naturaleza, y marca si recibe movimientos y qué exige: centro de costo, tercero o marca.",
        "Si es una cuenta de gasto, indica su destino al debe (clase 9) y al haber (normalmente 79).",
        "Pulsa «Guardar»; la cuenta aparece en el árbol y en los formularios de asientos.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo quitarle «Recibe movimientos» a una cuenta?",
          respuesta: "Porque ya tiene movimientos registrados. En ese caso crea subcuentas nuevas debajo de ella y desactiva la original; los movimientos anteriores se conservan.",
        },
        {
          pregunta: "¿Para qué sirve el destino de la cuenta?",
          respuesta: "Es el amarre de los gastos: cuando un asiento usa esa cuenta, el sistema agrega solo las líneas de destino (la cuenta de clase 9 al debe y la 79 al haber). Si el destino al debe depende del área, se toma según el centro de costo de la línea.",
        },
      ],
      claves: ["plan contable", "PCGE", "cuentas contables", "catálogo de cuentas", "crear cuenta", "subcuenta", "amarre clase 9", "cuenta de destino"],
    },

    "CNT-02": {
      queHaces:
        "Ves las reglas que dicen cómo se arma el asiento de cada documento según su origen (venta, compra, NTI de la granja, gasto, cobro y tesorería, pago, planilla, consumo de producción, producción, costo de ventas o ajuste de inventario) y su subtipo. Arriba tienes tres cifras: «Reglas vigentes», «Con aprobación automática» (sus asientos no pasan por la contadora) y «Orígenes cubiertos» de los que existen. Cada fila muestra el nombre de la regla con su origen, subtipo y versión, desde cuándo «Rige», cuántas «Líneas» tiene, cuántos «Asientos» generó, la «Aprobación» (automática o la contadora) y el «Estado» (vigente o inactiva).",
      acciones: [
        {
          boton: "Nueva regla",
          hace: "Abre el formulario: origen, subtipo («*» para todos los documentos del origen), nombre, fecha desde la que rige, si la aprobación es automática, si reparte los gastos comunes entre las marcas y sus líneas. Cada línea dice el lado (debe o haber), de dónde sale la cuenta (una cuenta fija, la del producto o gasto de cada línea, la de la caja o banco, la por pagar del proveedor o la de un parámetro), qué importe toma (base, IGV, total, costo, retención, EsSalud y otros) y el tercero. Exige al menos una línea al debe y otra al haber, y las cuentas fijas deben recibir movimientos. Solo la contadora la ve y la guarda.",
        },
        { boton: "Filtro «Origen»", hace: "Muestra solo las reglas de un origen." },
        { boton: "Ver versiones anteriores", hace: "Agrega a la lista las versiones que ya dejaron de regir. Púlsalo otra vez para ocultarlas." },
        { boton: "Clic en una regla", hace: "Abre su ficha con las líneas al debe y al haber, quién la aprobó y cuántos asientos generó." },
        {
          boton: "Editar / «Nueva versión»",
          hace: "Si la regla aún no generó asientos, se edita tal cual. Si ya los generó, se crea una versión nueva desde la fecha que indiques (posterior al inicio de la actual): la versión actual termina el día anterior y los asientos ya hechos no cambian. Solo para la contadora y en la versión vigente.",
        },
        {
          boton: "Desactivar / «Activar»",
          hace: "Desactiva o vuelve a activar la regla. Con la regla desactivada, los documentos nuevos de ese origen van a la bandeja de la contadora. Solo para la contadora.",
        },
      ],
      pasos: [
        "Filtra por el origen que quieres revisar, por ejemplo «Gasto».",
        "Haz clic en la regla para ver sus líneas al debe y al haber.",
        "Si hay que cambiarla, pulsa «Editar» o «Nueva versión» y ajusta las líneas.",
        "Si ya generó asientos, elige la fecha desde la que regirá la nueva versión.",
        "Pulsa «Guardar»; desde esa fecha los documentos se asientan con la nueva versión.",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa con un documento cuyo origen no tiene regla?",
          respuesta: "No se asienta solo: entra a la bandeja de la contadora con el motivo «Sin regla de asiento». Allí la practicante elige la cuenta y la contadora lo aprueba.",
        },
        {
          pregunta: "¿Qué hace la aprobación automática?",
          respuesta: "Los asientos que genera la regla y que cuadran y tienen todos sus datos quedan aprobados y numerados sin pasar por la contadora. Si les falta algo (cuenta, centro de costo o marca), van a la bandeja.",
        },
      ],
      claves: ["reglas contables", "asiento automático", "plantilla de asiento", "debe y haber", "versión de regla", "aprobación automática", "contabilización automática"],
    },

    "CNT-03": {
      queHaces:
        "Ves los asientos del mes que elijas arriba: los automáticos de ventas, compras, gastos, cobros, pagos, planilla, costo de ventas, producción y ajustes de inventario, y los manuales. Arriba tienes cuatro cifras: «Aprobados» (con su importe), «Por aprobar», «Borradores» y «Documentos sin asiento» del mes. Cada fila muestra el número (o «Sin número» si aún no se aprueba) con su glosa, la fecha, el origen (con la marca «Reversa» si lo es), la marca, el importe, quién preparó y quién aprobó (o «Aprobación automática») y el estado: borrador, por aprobar, aprobado o anulado, con avisos de «Bloqueado» o «Reversado».",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes de la lista y de las cifras." },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado», «Origen», «Marca», «Local» y por cuenta (escribe el inicio del código). El buscador encuentra por número, glosa o documento.",
        },
        { boton: "Tarjetas de cifras", hace: "«Aprobados», «Por aprobar» y «Borradores» filtran la lista por ese estado; «Documentos sin asiento» abre la lista de documentos del mes que aún no tienen asiento ni están en la bandeja." },
        {
          boton: "Generar los asientos",
          hace: "En la ventana «Documentos sin asiento», genera de una vez los asientos que faltan del mes con las reglas vigentes. Los que no tienen regla o les falta un dato van a la bandeja. Solo para la contadora y la practicante; no funciona si el período está cerrado.",
        },
        {
          boton: "Clic en un asiento",
          hace: "Abre su detalle: glosa, documento, marca y local, quién preparó y aprobó, totales al debe y al haber, sus líneas (cuenta, centro de costo, marca y tercero) e historia. Avisa si «No cuadra», si está «Bloqueado» por falta de datos o si está en la bandeja.",
        },
        {
          boton: "Aprobar",
          hace: "Aprueba el asiento y le da su número correlativo del mes. Solo la contadora, si el asiento está por aprobar, cuadra, no está bloqueado y no lo preparó ella misma. No se aprueba con fecha de un período cerrado.",
        },
        {
          boton: "Corregir línea (lápiz)",
          hace: "Cambia la cuenta, el centro de costo, la marca o los importes de una línea de un asiento en borrador o por aprobar. Un asiento aprobado no se modifica. Para la contadora y la practicante.",
        },
        { boton: "Enviar a aprobación", hace: "Pasa un borrador manual a por aprobar. Solo si cuadra." },
        { boton: "Anular", hace: "Anula un asiento en borrador o por aprobar; pide un motivo de al menos 5 caracteres. Un asiento aprobado no se anula." },
        {
          boton: "Reversar",
          hace: "Para un asiento aprobado: crea un asiento espejo con las líneas invertidas, ya aprobado y numerado, con la fecha del original si su período sigue abierto o con la de hoy si está cerrado. El original queda igual, marcado como reversado. Pide un motivo de al menos 5 caracteres y solo se reversa una vez.",
        },
      ],
      pasos: [
        "Elige el mes arriba.",
        "Mira «Documentos sin asiento»; si hay, ábrelo y pulsa «Generar los asientos».",
        "Pulsa «Por aprobar» para ver lo que espera a la contadora.",
        "Abre cada asiento, revisa sus líneas y corrige lo que haga falta con el lápiz.",
        "La contadora pulsa «Aprobar»; el asiento recibe su número.",
        "Si un asiento aprobado tenía un error, usa «Reversar» y registra el correcto.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me aparece el botón «Aprobar»?",
          respuesta: "Solo aparece a la contadora, en asientos por aprobar que no estén bloqueados y que no haya preparado ella misma. Si el asiento está bloqueado, primero se clasifica en la bandeja de la contadora.",
        },
        {
          pregunta: "¿Por qué un asiento no tiene número?",
          respuesta: "El número correlativo del mes se asigna al aprobarlo. Los borradores y los que están por aprobar se ven como «Sin número».",
        },
        {
          pregunta: "¿Puedo borrar un asiento aprobado?",
          respuesta: "No. Un asiento aprobado no se modifica ni se anula: se corrige con «Reversar», que crea el asiento contrario, y luego se registra el correcto.",
        },
      ],
      claves: ["libro de asientos", "aprobar asiento", "reversar asiento", "asiento de reverso", "anular asiento", "documentos sin asiento", "generar asientos", "glosa"],
    },

    "CNT-04": {
      queHaces:
        "Registras un asiento que no nace de un documento: provisiones, ajustes o reclasificaciones. Arriba tienes tres cifras: «Míos por aprobar» (tus manuales en borrador o por aprobar), «Manuales del mes» y «Período actual» (abierto o cerrado). En «Nuevo asiento» llenas la fecha, la marca, el local, la referencia y la glosa, y luego las líneas con su cuenta y su importe al debe o al haber; si la cuenta exige centro de costo, marca o tercero (RUC o DNI y nombre), aparecen esos campos. Abajo se ve en vivo el total al debe, al haber y la diferencia. En «Mis asientos manuales» ves los que registraste, con número, fecha, importe y estado. Si tu rol no prepara asientos, verás solo un aviso.",
      acciones: [
        { boton: "Agregar línea", hace: "Suma una línea más al asiento. El basurero quita una línea; siempre quedan al menos dos." },
        {
          boton: "Generar las líneas de destino (clase 9 contra 79) de los gastos",
          hace: "Viene marcado. Al enviar a aprobación, agrega solas las líneas de amarre de las cuentas que tienen destino. En un borrador no se agregan.",
        },
        {
          boton: "Guardar borrador",
          hace: "Guarda el asiento sin exigir que cuadre, para seguirlo después. Cada línea debe tener su cuenta válida y un importe al debe o al haber, y el período de la fecha debe estar abierto.",
        },
        {
          boton: "Enviar a aprobación",
          hace: "Registra el asiento por aprobar. Se activa solo si cuadra (debe igual a haber y mayor que cero). Exige al menos dos líneas, cuentas que reciban movimientos y los datos que pida cada cuenta. Lo aprueba la contadora; tú no puedes aprobar lo que preparas.",
        },
        { boton: "Clic en un asiento de «Mis asientos manuales»", hace: "Abre su detalle, donde puedes enviarlo a aprobación, corregir líneas o anularlo mientras no esté aprobado." },
      ],
      pasos: [
        "Revisa que el «Período actual» esté abierto.",
        "Escribe la fecha, la glosa y, si aplica, la marca, el local y la referencia.",
        "En cada línea elige la cuenta y escribe el importe al debe o al haber; llena el centro de costo, la marca o el tercero si los pide.",
        "Agrega líneas hasta que el total al debe y al haber se vea en verde, sin diferencia.",
        "Pulsa «Enviar a aprobación», o «Guardar borrador» si aún no está listo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué el botón «Enviar a aprobación» está apagado?",
          respuesta: "Porque el asiento no cuadra: el debe y el haber deben ser iguales y mayores que cero. Mira la diferencia que aparece en rojo debajo de las líneas.",
        },
        {
          pregunta: "¿Puedo aprobar mi propio asiento?",
          respuesta: "No. Quien prepara el asiento no lo aprueba; lo aprueba la contadora u otra persona con ese permiso.",
        },
      ],
      claves: ["asiento manual", "provisión", "ajuste contable", "reclasificación", "registrar asiento", "cuadre debe haber", "borrador de asiento"],
    },

    "CNT-05": {
      queHaces:
        "Ves los documentos que no pudieron asentarse solos y esperan a la contadora. Cada uno debería resolverse en pocos días (por defecto 3). Arriba tienes cuatro cifras: «Abiertos», «Clasificados por aprobar», «Devueltos» y «Vencidos» (los que pasan ese plazo). Debajo, unas barras con los abiertos por motivo: sin regla de asiento, falta la cuenta, falta el centro de costo, falta la marca, observado en el cruce de tres vías, observado por SIRE o gasto sin comprobante válido. Cada fila muestra el documento con su mes y asiento, el motivo (y lo que además falta), el importe, la antigüedad (en rojo si está vencido), quién lo clasificó o lo tiene asignado y el estado: por clasificar, clasificado por aprobar, devuelto, aprobado o resuelto.",
      acciones: [
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Estado» (por defecto los abiertos, o todos) y por «Motivo». El buscador encuentra por documento o nota. «Solo los asignados a mí» muestra lo que te asignaron.",
        },
        { boton: "Tarjetas de cifras", hace: "Filtran la lista por abiertos, clasificados o devueltos." },
        {
          boton: "Clasificar",
          hace: "La practicante (o la contadora) completa lo que falta: cuenta, centro de costo, marca y nota. La cuenta debe recibir movimientos. La nota es obligatoria si fue observado en el cruce de tres vías, por SIRE o es un gasto sin comprobante válido. Puedes marcar «Recordar para los próximos documentos de este proveedor o concepto», que guarda la cuenta para las próximas compras de ese proveedor. Queda «Clasificado, por aprobar».",
        },
        {
          boton: "Aprobar",
          hace: "La contadora aprueba: se genera o completa el asiento con la clasificación y se aprueba. En una diferencia del cruce de tres vías acepta la diferencia; en un gasto sin comprobante válido lo da por revisado; en una diferencia de SIRE la deja resuelta. Los que necesitan clasificación deben estar clasificados antes. Quien clasificó no puede aprobar.",
        },
        { boton: "Devolver", hace: "La contadora devuelve un ítem clasificado a la practicante con lo que falta corregir (al menos 5 caracteres). Le llega un aviso a quien lo clasificó." },
        { boton: "Asignado a", hace: "La contadora elige a qué persona del equipo contable le toca el ítem." },
        { boton: "Ver asiento", hace: "Abre el asiento ligado al documento, si ya existe." },
      ],
      pasos: [
        "Empieza por los «Vencidos» y por los más antiguos.",
        "Abre el documento y mira el motivo y lo que falta.",
        "Como practicante, elige la cuenta, el centro de costo o la marca, escribe la nota si la pide y pulsa «Clasificar».",
        "Como contadora, revisa lo clasificado y pulsa «Aprobar», o «Devolver» con lo que falta corregir.",
        "Si te lo devolvieron, lee el motivo en rojo, corrige y vuelve a clasificar.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo aprobar un ítem que yo clasifiqué?",
          respuesta: "Porque quien clasifica no aprueba: la practicante clasifica y otra persona, la contadora, aprueba. Así siempre hay dos miradas sobre cada asiento.",
        },
        {
          pregunta: "¿Cómo llegan los documentos a la bandeja?",
          respuesta: "Llegan solos cuando un documento no tiene regla de asiento, cuando a su asiento le falta cuenta, centro de costo o marca, cuando una compra queda observada en el cruce de tres vías, cuando un gasto no tiene comprobante válido y cuando la propuesta SIRE trae diferencias.",
        },
      ],
      claves: ["bandeja contable", "pendientes de la contadora", "clasificar documento", "practicante contable", "documentos observados", "sin regla", "devolver ítem"],
    },

    "CNT-06": {
      queHaces:
        "Cruzas la propuesta del Registro de Compras que arma SUNAT para el mes con los comprobantes registrados en Compras y Gastos. Arriba tienes cuatro cifras: «Coinciden» (de cuántos trae la propuesta), «Diferencia de importe», «Falta en el sistema» y «Falta en la propuesta» (con cuántos comprobantes y qué total tiene el sistema en el mes). Debajo ves el estado de la propuesta (importada, con diferencias, conciliada o respondida), el archivo, quién y cuándo la importó, su total y cuántas diferencias quedan por resolver. La tabla muestra cada comprobante (serie y número, tipo, proveedor y RUC), la fecha, el importe en la propuesta y en el sistema, la diferencia, el resultado del cruce y la resolución. Si aún no hay propuesta del mes, un aviso te lo dice.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes de la propuesta." },
        {
          boton: "Importar propuesta",
          hace: "Abre la ventana para subir el archivo o pegar su contenido: una línea por comprobante con RUC, razón social, tipo, serie, número, fecha, base, IGV y total separados por «|». «Usar un ejemplo» carga un archivo de prueba. «Importar y cruzar» reemplaza la propuesta anterior del mes, cruza al instante y manda las diferencias de importe y las que faltan en el sistema a la bandeja de la contadora. Solo para la contadora y la practicante.",
        },
        { boton: "Filtro «Cruce»", hace: "Muestra los que tienen diferencia (por defecto) o solo los que coinciden, tienen diferencia de importe o faltan en un lado." },
        { boton: "Tarjetas de cifras", hace: "Filtran la tabla por ese resultado del cruce." },
        {
          boton: "Resolver",
          hace: "En una fila con diferencia eliges cómo se resuelve. Diferencia de importe: ajustar la propuesta al importe registrado, corregir el registro del sistema o justificar. Falta en el sistema: se registrará, excluir porque no corresponde o justificar. Falta en la propuesta: agregar en el ajuste del registro, anotar en el período siguiente o justificar. Siempre pide una nota de sustento de al menos 5 caracteres. Solo para la contadora y la practicante.",
        },
        { boton: "Volver a cruzar", hace: "Repite el cruce con lo que hoy hay registrado, por ejemplo después de registrar un comprobante que faltaba." },
        { boton: "Ir a envíos", hace: "Abre Envíos SIRE para preparar la respuesta del mes." },
      ],
      pasos: [
        "Descarga la propuesta del Registro de Compras del portal SIRE.",
        "Elige el mes y pulsa «Importar propuesta»; sube el archivo y pulsa «Importar y cruzar».",
        "Revisa las filas con diferencia: registra lo que falte o corrige el importe y pulsa «Volver a cruzar».",
        "Para lo que quede, pulsa «Resolver», elige la resolución y escribe la nota.",
        "Cuando diga «Sin diferencias pendientes», pulsa «Ir a envíos».",
      ],
      dudas: [
        {
          pregunta: "¿Qué cuenta como diferencia de importe?",
          respuesta: "Cuando el total de la propuesta y el del sistema se separan más que la tolerancia configurada (por defecto S/ 1). Por debajo de ella, el comprobante cuenta como coincidente.",
        },
        {
          pregunta: "¿Qué pasa si importo la propuesta otra vez?",
          respuesta: "La nueva reemplaza a la anterior del mes (salvo que ya esté respondida) y se cruza desde cero.",
        },
      ],
      claves: ["SIRE compras", "Registro de Compras electrónico", "propuesta RCE", "cruce con SUNAT", "conciliar compras", "diferencias SIRE", "importar propuesta"],
    },

    "CNT-07": {
      queHaces:
        "Cruzas la propuesta del Registro de Ventas que arma SUNAT para el mes con los comprobantes emitidos en el sistema (sin contar los anulados ni los rechazados por SUNAT). Arriba tienes cuatro cifras: «Coinciden» (de cuántos trae la propuesta), «Diferencia de importe», «Falta en el sistema» y «Falta en la propuesta» (con cuántos comprobantes emitidos y qué total hay en el mes). Debajo ves el estado de la propuesta, el archivo, quién y cuándo la importó, su total y cuántas diferencias quedan. La tabla muestra cada comprobante (serie y número, tipo, cliente y su documento), la fecha, el importe en la propuesta y en el sistema, la diferencia, el resultado del cruce y la resolución.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes de la propuesta." },
        {
          boton: "Importar propuesta",
          hace: "Sube el archivo o pega su contenido: una línea por comprobante con documento del cliente, razón social, tipo, serie, número, fecha, base, IGV y total separados por «|». «Importar y cruzar» reemplaza la propuesta anterior del mes, cruza al instante y manda las diferencias a la bandeja de la contadora. Solo para la contadora y la practicante.",
        },
        { boton: "Filtro «Cruce» y tarjetas", hace: "Muestran los comprobantes con diferencia, los que coinciden o los de un resultado del cruce." },
        {
          boton: "Resolver",
          hace: "Elige cómo se resuelve cada diferencia (ajustar la propuesta, corregir el sistema, registrar, excluir, agregar en el ajuste, anotar en el período siguiente o justificar) y escribe una nota de sustento de al menos 5 caracteres. Solo para la contadora y la practicante.",
        },
        { boton: "Volver a cruzar", hace: "Repite el cruce con los comprobantes emitidos hoy." },
        { boton: "Ir a envíos", hace: "Abre Envíos SIRE para preparar la respuesta del mes." },
      ],
      pasos: [
        "Descarga la propuesta del Registro de Ventas del portal SIRE.",
        "Elige el mes, pulsa «Importar propuesta» y luego «Importar y cruzar».",
        "Revisa las diferencias: si falta un comprobante en el sistema, revisa Facturación; si falta en la propuesta, decide si va en el ajuste.",
        "Resuelve cada fila con «Resolver» y su nota.",
        "Sin diferencias pendientes, pulsa «Ir a envíos».",
      ],
      dudas: [
        {
          pregunta: "¿Cómo decide el sistema si un comprobante coincide?",
          respuesta:
            "Busca en el sistema el mismo comprobante por tipo, serie y número (sin importar los ceros a la izquierda). Si lo encuentra y el total difiere en más de la tolerancia (S/ 1,00 si no se cambió en Parámetros), queda como «Diferencia de importe»; si la diferencia es menor, cuenta como coincidente.",
        },
        {
          pregunta: "¿Qué pasa si importo la propuesta otra vez?",
          respuesta:
            "Reemplaza a la anterior del mismo mes, siempre que esa no se haya presentado aún, y se cruza de nuevo. Las resoluciones que ya habías puesto no se pasan a la nueva: revisa otra vez las diferencias que queden.",
        },
        {
          pregunta: "Emití un comprobante después de importar, ¿tengo que importar de nuevo?",
          respuesta:
            "No hace falta: pulsa «Volver a cruzar» y el cruce toma los comprobantes emitidos hasta ese momento. Si el comprobante ya estaba en la propuesta como faltante, pasa a coincidir solo.",
        },
        {
          pregunta: "¿Por qué no me deja preparar el envío?",
          respuesta:
            "Porque quedan diferencias sin resolver. Cada fila con diferencia necesita su resolución y una nota; cuando no quede ninguna, «Ir a envíos» te deja preparar la respuesta del mes.",
        },
      ],
      claves: ["SIRE ventas", "Registro de Ventas electrónico", "propuesta RVIE", "conciliar ventas", "comprobantes emitidos SUNAT", "diferencias de ventas"],
    },

    "CNT-08": {
      queHaces:
        "Sigues la respuesta a cada propuesta SIRE: se prepara aquí cuando ya no quedan diferencias sin resolver, se presenta en el portal de SUNAT y se registra el ticket y la constancia. Arriba tienes cuatro cifras: «Preparados», «Presentados sin respuesta», «Aceptados» y «Rechazados». La sección «Propuestas listas para responder» muestra las del mes actual y el anterior que aún no tienen envío, con las diferencias que les falten resolver. La tabla muestra el registro (compras o ventas) y el mes, la acción (aceptar, reemplazar o ajustar la propuesta), el archivo generado con cuántos comprobantes y ajustes, el ticket y la constancia, las fechas de preparado y presentado, y el estado.",
      acciones: [
        { boton: "Filtros «Registro» y «Estado»", hace: "Filtran por Registro de Compras o de Ventas y por preparado, presentado, aceptado o rechazado." },
        { boton: "Tarjetas de cifras", hace: "Filtran la tabla por ese estado." },
        {
          boton: "Preparar envío",
          hace: "Genera el archivo de respuesta del registro y mes. Se apaga mientras queden diferencias sin resolver. Si no hubo diferencias se acepta la propuesta tal cual; si se resolvieron diferencias el envío es de ajuste o de reemplazo (no se permite aceptar). Puedes dejar que el sistema elija la acción. Solo para la contadora y la practicante.",
        },
        { boton: "Marcar presentado", hace: "Después de subir el archivo al portal de SUNAT, registra el número de ticket que devolvió. Solo para la contadora." },
        {
          boton: "Registrar respuesta",
          hace: "En un envío presentado, registra si SUNAT lo aceptó (con el número de constancia) o lo rechazó (con el motivo). Al aceptarse, la propuesta queda respondida. Solo para la contadora.",
        },
      ],
      pasos: [
        "Resuelve todas las diferencias en la pantalla de la propuesta de compras o de ventas.",
        "En «Propuestas listas para responder», pulsa «Preparar envío» y luego «Preparar».",
        "Sube el archivo generado al portal SIRE de SUNAT.",
        "Pulsa «Marcar presentado» y escribe el número de ticket.",
        "Cuando SUNAT responda, pulsa «Registrar respuesta» y anota la constancia o el motivo del rechazo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué está apagado «Preparar envío»?",
          respuesta: "Porque la propuesta aún tiene diferencias sin resolver o justificar. Resuélvelas en la pantalla de la propuesta y vuelve aquí.",
        },
        {
          pregunta: "¿El sistema envía el archivo a SUNAT?",
          respuesta: "No. El sistema prepara el archivo y lleva el registro; la presentación se hace en el portal de SUNAT y aquí se anotan el ticket y la constancia.",
        },
      ],
      claves: ["envío SIRE", "presentar SIRE", "ticket SUNAT", "constancia SIRE", "respuesta a la propuesta", "aceptar propuesta", "ajuste SIRE"],
    },

    "CNT-09": {
      queHaces:
        "Ves los libros del mes que elijas. Un aviso arriba dice el régimen del año (libros simplificados o contabilidad completa), los ingresos del año frente al límite en UIT y qué libros se llevan. En «Libros del año» aparece cada libro (Registro de Ventas e Ingresos, Registro de Compras, Diario de formato simplificado, Diario, Mayor, Caja y Bancos, Inventarios y Balances) con la marca «Por SIRE» o «PLE» y si «Se lleva» o no lo exige el régimen. La «Vista del libro» tiene una pestaña por libro y muestra sus filas del mes (las primeras 200). En «Archivos generados» ves los archivos del año: libro, mes, formato, nombre del archivo con su huella, filas y quién y cuándo lo generó.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes de los libros y el año del régimen." },
        { boton: "Ver / pestañas de libros", hace: "Muestran las filas del libro elegido en la vista." },
        {
          boton: "Generar",
          hace: "Solo en los libros que se llevan. Eliges el formato (PDF, Excel o TXT del PLE) y se registra el archivo con su nombre, número de filas y huella. Los registros de ventas y compras se llevan en SIRE y no se exportan al PLE. Se frena si falta la UIT del año confirmada, si el libro no lo exige el régimen o si falta el código PLE del libro en los parámetros. Para la contadora y su equipo.",
        },
      ],
      pasos: [
        "Elige el mes arriba.",
        "Lee el aviso del régimen para saber qué libros se llevan este año.",
        "Revisa las filas de cada libro en la «Vista del libro».",
        "En el libro que corresponde, pulsa «Generar», elige el formato y pulsa «Generar».",
        "Comprueba el archivo en «Archivos generados», con su huella y fecha.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo generar el TXT del PLE de un libro?",
          respuesta: "Los registros de ventas y compras van por SIRE y no se exportan al PLE. En los demás, el TXT necesita que la contadora haya confirmado el código PLE del libro en los parámetros.",
        },
        {
          pregunta: "¿Qué es la huella del archivo?",
          respuesta: "Es una firma del contenido generado. Si el libro se vuelve a generar con otros datos, la huella cambia; así se sabe qué versión se entregó.",
        },
      ],
      claves: ["libros contables", "PLE", "libro diario", "libro mayor", "libros electrónicos", "exportar libros", "registro de ventas", "registro de compras"],
    },

    "CNT-10": {
      queHaces:
        "Ves qué libros debe llevar la empresa cada año: si los ingresos del año pasan del límite en UIT (por defecto 300), se lleva contabilidad completa; si no, libros simplificados. Arriba tienes cuatro cifras del año elegido: «Resultado» (o «Sin UIT» si falta), «Ingresos del año» con su origen (cargados por la contadora, indicados en la simulación o tomados de las cuentas 70 y 75 de los asientos aprobados), «Valor de la UIT» con quién lo confirmó y «Límite» en soles. Un aviso lista los libros que se llevan. La tabla muestra cada año con su UIT, los ingresos contabilizados, el resultado, la fuente y confirmación de la UIT y las notas.",
      acciones: [
        {
          boton: "Cargar un año / «Editar»",
          hace: "Abre el formulario del año: valor de la UIT, ingresos del año (si lo dejas vacío se toman de las cuentas de ingresos), fuente de la UIT y notas. Al guardar quedas como quien confirma la UIT y se calcula el régimen. Solo lo puede guardar la contadora que administra el plan de cuentas.",
        },
        { boton: "Clic en un año", hace: "Lo elige: las cifras y los libros se recalculan para ese año." },
        {
          boton: "Simular con otros ingresos",
          hace: "Escribe otros ingresos para ver qué régimen saldría, sin guardar nada. «Volver a los contabilizados» quita la simulación.",
        },
      ],
      pasos: [
        "Pulsa «Cargar un año» al empezar cada año.",
        "Escribe el valor de la UIT y su fuente; deja los ingresos vacíos para tomar los contabilizados.",
        "Pulsa «Guardar y confirmar».",
        "Revisa el resultado y los libros que se llevan.",
        "Si quieres ver qué pasaría con otros ingresos, escríbelos en «Simular con otros ingresos».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué dice «Sin UIT»?",
          respuesta: "Porque el valor de la UIT de ese año no está cargado y confirmado. Sin ese dato no se calcula el régimen ni se generan los libros; la contadora debe cargarlo con «Cargar un año».",
        },
      ],
      claves: ["régimen de libros", "UIT", "contabilidad completa", "libros simplificados", "límite de ingresos", "300 UIT", "año fiscal"],
    },

    "CNT-11": {
      queHaces:
        "Comparas el extracto del banco con los movimientos de la cuenta en el libro. Arriba ves la lista de extractos importados: cuenta, mes y archivo, «Saldo del banco», cuántos están «Sin cruzar» y el estado (abierta o cerrada). Al elegir uno ves cuatro cifras: «Saldo según el banco», «Saldo según el libro» (con su cuenta contable), «Partidas en tránsito» (movimientos del libro que no pasaron por el banco) y «Diferencia sin explicar» (con cuántos movimientos están cruzados). Debajo, «Movimientos del extracto» con su descripción, fecha, referencia, importe (en rojo los cargos) y estado (cruzada, sin cruzar o con asiento), y «En tránsito (solo en el libro)».",
      acciones: [
        {
          boton: "Importar extracto",
          hace: "Eliges la cuenta bancaria, el mes y el saldo inicial (si lo dejas vacío se toma el saldo del libro al cierre del mes anterior), y subes el archivo o pegas los movimientos: fecha, descripción, referencia e importe (negativo para cargos). Al importar se cruza solo: mismo importe y fecha con hasta 3 días de diferencia. Reimportar el mes reemplaza el extracto anterior. No se puede si la conciliación de ese mes ya está cerrada. Para la contadora y la practicante.",
        },
        { boton: "Mostrar «Sin cruzar» / «Todos»", hace: "Cambia los movimientos del extracto que ves." },
        { boton: "Volver a cruzar", hace: "Repite el cruce automático, por ejemplo después de aprobar asientos nuevos." },
        { boton: "Cruzar", hace: "Une a mano un movimiento del extracto con un movimiento del libro sin cruzar, ordenados por el importe más parecido." },
        {
          boton: "Asentar",
          hace: "Para un movimiento que solo está en el banco (comisión, ITF, interés): crea un asiento manual por aprobar contra la cuenta de contrapartida que elijas, con centro de costo y marca. Lo aprueba la contadora.",
        },
        { boton: "Deshacer", hace: "Quita el cruce de un movimiento cruzado." },
        {
          boton: "Cerrar",
          hace: "La contadora cierra la conciliación. Solo cierra si la diferencia sin explicar es cero: saldo del banco igual al saldo del libro menos las partidas en tránsito. Después ya no se cruza ni se reimporta.",
        },
      ],
      pasos: [
        "Pulsa «Importar extracto», elige la cuenta y el mes, y pega o sube los movimientos.",
        "Revisa los movimientos «Sin cruzar» y únelos con «Cruzar» cuando correspondan.",
        "Para comisiones o intereses que solo están en el banco, pulsa «Asentar» y pide a la contadora que apruebe el asiento.",
        "Pulsa «Volver a cruzar» para que entren los asientos ya aprobados.",
        "Cuando la «Diferencia sin explicar» sea cero, la contadora pulsa «Cerrar».",
      ],
      dudas: [
        {
          pregunta: "¿Qué son las partidas en tránsito?",
          respuesta: "Movimientos que ya están en el libro (cobros o pagos aprobados) pero aún no aparecen en el extracto del banco, por ejemplo un cheque no cobrado. Explican parte de la diferencia entre los dos saldos.",
        },
        {
          pregunta: "¿Por qué no me deja cerrar la conciliación?",
          respuesta: "Porque queda una diferencia sin explicar. Suele deberse a cargos del banco sin asiento aprobado o a movimientos sin cruzar; asiéntalos o crúzalos y vuelve a intentar.",
        },
      ],
      claves: ["conciliación bancaria", "extracto bancario", "estado de cuenta", "cruzar banco", "partidas en tránsito", "comisiones bancarias", "ITF"],
    },

    "CNT-12": {
      queHaces:
        "Ves el cierre del mes que elijas. Arriba están el estado del período (abierto o cerrado), cuántas tareas están hechas y quién cerró y cuándo. Si algo impide cerrar, un aviso «Falta para cerrar» lo lista: tareas pendientes, asientos en borrador o por aprobar e ítems abiertos en la bandeja. En «Tareas del cierre» aparecen: comprobantes con asiento aprobado, bandeja de la contadora vacía, SIRE de compras y ventas conciliado, bancos conciliados y producción e inventario cerrados (automáticas, que se verifican solas y dicen qué falta), y conciliación con la granja y estados financieros revisados (manuales). Cada una muestra su estado (pendiente, hecha o dispensada), quién la marcó y su sustento. En «Períodos anteriores» ves los últimos meses con su estado y cierre.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el período del cierre." },
        { boton: "Ver", hace: "Abre la pantalla donde se resuelve la tarea: asientos, bandeja, SIRE, bancos, conciliación con la granja o estados financieros." },
        {
          boton: "Marcar hecha",
          hace: "Marca la tarea como hecha, con un sustento opcional. En las automáticas y en estados financieros revisados el sistema la verifica antes y no la deja marcar si falla. La marca el equipo contable.",
        },
        { boton: "Dispensar", hace: "Deja una tarea sin hacer porque no aplica este mes. Pide un motivo de al menos 10 caracteres. Solo la contadora." },
        { boton: "Desmarcar", hace: "Vuelve a dejar pendiente una tarea hecha o dispensada, mientras el período siga abierto." },
        {
          boton: "Cerrar el período",
          hace: "Cierra el mes: desde ese momento no entran asientos con fecha de ese mes. Se apaga mientras haya algo en «Falta para cerrar». Solo la contadora.",
        },
        {
          boton: "Reabrir",
          hace: "Reabre un período cerrado con un motivo de al menos 10 caracteres; queda registrado quién lo reabrió y por qué, y la tarea de estados financieros vuelve a pendiente. Solo la contadora o el gerente.",
        },
      ],
      pasos: [
        "Elige el mes a cerrar.",
        "Revisa cada tarea; si una falla, pulsa «Ver» y resuélvela en su pantalla.",
        "Marca las tareas hechas o dispensa con motivo las que no aplican.",
        "Revisa que «Falta para cerrar» haya desaparecido.",
        "La contadora pulsa «Cerrar el período» y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo marcar hecha una tarea automática?",
          respuesta: "Porque su verificación falla: el texto en rojo debajo de la tarea dice qué falta (por ejemplo comprobantes sin asiento aprobado o una conciliación abierta). Resuélvelo y vuelve a intentar.",
        },
        {
          pregunta: "¿Qué pasa con los documentos que llegan con fecha de un mes cerrado?",
          respuesta: "No se asientan en ese mes. Si hace falta corregir algo de un período cerrado, la contadora o el gerente lo reabre con un motivo escrito.",
        },
      ],
      claves: ["cierre contable", "cierre de mes", "cerrar período", "reabrir período", "tareas de cierre", "checklist de cierre", "período contable"],
    },

    "CNT-13": {
      queHaces:
        "Ves los estados financieros del mes que elijas, con tres pestañas: «Situación financiera» (saldos acumulados al último día del mes), «Resultados por función» y «Resultados por naturaleza» (los resultados del mes). Solo cuentan los asientos aprobados. El estado muestra cada rubro con su importe; los títulos y totales van resaltados y las líneas de detalle dicen entre paréntesis qué cuentas suman. En los estados de resultados, a la derecha, ves el «Comparativo de los últimos seis meses» rubro por rubro. Arriba se indica el alcance: una marca, un local o «Consolidado».",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes del estado." },
        { boton: "Pestañas", hace: "Cambian entre situación financiera, resultados por función y resultados por naturaleza." },
        { boton: "Filtros «Marca» y «Local»", hace: "Muestran el estado de una marca o de un local; sin filtros es el consolidado de la empresa." },
      ],
      pasos: [
        "Elige el mes arriba.",
        "Elige la pestaña del estado que necesitas.",
        "Filtra por marca o local si quieres ver solo una parte del negocio.",
        "En resultados, compara el mes con los cinco anteriores en el comparativo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no coincide con lo que veo en ventas?",
          respuesta: "Porque aquí solo cuentan los asientos aprobados. Los documentos sin asiento, los asientos por aprobar y los que están en la bandeja no suman hasta aprobarse.",
        },
      ],
      claves: ["estados financieros", "balance general", "estado de resultados", "pérdidas y ganancias", "situación financiera", "comparativo mensual", "resultado por marca"],
    },

    "CNT-14": {
      queHaces:
        "Ves los saldos por cuenta del mes que elijas, solo con los asientos aprobados. Arriba tienes cuatro cifras: «Debe del período», «Haber del período», «Cuadre» («Cuadra» o la diferencia) y «Cuentas con saldo». La tabla muestra cada cuenta con su saldo inicial, debe, haber y saldo final (en rojo los negativos), y debajo los totales. Al tocar una cuenta se abre su libro mayor del mes: saldo inicial y final y cada movimiento con su asiento, fecha, glosa, debe, haber y saldo acumulado (hasta 2000 movimientos).",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el período del balance." },
        { boton: "Filtros «Marca» y «Local» y buscador", hace: "Muestran el balance de una marca o de un local. El buscador encuentra la cuenta por el inicio del código o por su nombre." },
        { boton: "Clic en una cuenta", hace: "Abre su libro mayor del período." },
        { boton: "Clic en un movimiento del mayor", hace: "Abre el asiento de ese movimiento con todas sus líneas." },
      ],
      pasos: [
        "Elige el mes arriba.",
        "Mira la cifra «Cuadre»: debe decir «Cuadra».",
        "Busca la cuenta que quieres revisar.",
        "Tócala para ver su libro mayor y abre el asiento que necesites.",
      ],
      claves: ["balance de comprobación", "libro mayor", "saldos por cuenta", "mayor de cuenta", "sumas y saldos", "movimientos de una cuenta"],
    },

    "CNT-15": {
      queHaces:
        "Ves la planilla del mes que elijas resumida por centro de costo. Arriba tienes cuatro cifras: «Remuneraciones» (con cuántos trabajadores), «EsSalud», «CTS y vacaciones» (con cada una por separado) y «Neto a pagar» (con las pensiones retenidas). Si el mes aún no se importó, ves una vista previa armada con los trabajadores activos y su sueldo mensual; si ya se importó, un aviso dice cuándo, quién, desde qué fuente y su asiento. La tabla «Por centro de costo» muestra trabajadores, remuneraciones, EsSalud, CTS, vacaciones y pensiones. En «Importaciones» ves los meses importados con su fuente, remuneraciones, trabajadores y asiento con su estado.",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes de la planilla." },
        {
          boton: "Fuente e «Importar»",
          hace: "Eliges la fuente (Ayni HR o archivo de planilla) e importas la planilla del mes: queda fija con los importes de la vista previa y genera su asiento, que aprueba la contadora. Solo aparece si el mes aún no se importó y hay trabajadores activos. No se puede si el período está cerrado ni si el mes ya tiene un asiento de planilla vigente. Para la contadora y la practicante.",
        },
        { boton: "Clic en una importación", hace: "Abre el asiento que generó esa planilla." },
      ],
      pasos: [
        "Elige el mes arriba.",
        "Revisa la vista previa por centro de costo y los totales.",
        "Elige la fuente y pulsa «Importar»; confirma.",
        "Abre la importación en la lista para ver su asiento.",
        "La contadora revisa y aprueba el asiento en Asientos.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se calculan EsSalud, CTS y vacaciones?",
          respuesta: "Sobre las remuneraciones de cada centro de costo: EsSalud 9 %, CTS 9,72 % y vacaciones 8,33 %. La pensión retenida (13 %) se resta para el neto a pagar.",
        },
        {
          pregunta: "¿Puedo volver a importar la planilla de un mes?",
          respuesta: "Solo si su asiento ya no está vigente: primero revérsalo o anúlalo en Asientos y luego importa otra vez.",
        },
      ],
      claves: ["planilla", "sueldos", "asiento de planilla", "EsSalud", "CTS", "remuneraciones", "nómina"],
    },

    "CNT-16": {
      queHaces:
        "Ves cómo va la contabilidad del mes que elijas. Arriba tienes seis indicadores: «Comprobantes sin asiento», «Asientos por aprobar» (de cuántos aprobados del mes), «Diferencias SIRE sin resolver», «Días para cerrar» (promedio de los últimos cierres), «Gastos sin comprobante válido» (porcentaje del gasto del mes, en rojo si pasa de 2 %) y «Bandeja vencida» (con cuántos abiertos hay). Debajo ves «Asientos del mes por origen» (asientos, aprobados e importe, con el estado del período), «Resultado del mes», «Bandeja abierta por motivo» y «Días que tomó cada cierre».",
      acciones: [
        { boton: "Selector de mes", hace: "Cambia el mes del tablero." },
        {
          boton: "Clic en un indicador",
          hace: "Abre la pantalla donde se atiende: Asientos (sin asiento o por aprobar), la propuesta SIRE de compras, Cierre mensual o la Bandeja de la contadora.",
        },
      ],
      pasos: [
        "Elige el mes arriba.",
        "Mira los indicadores en rojo o naranja: son lo que hay que atender primero.",
        "Haz clic en el indicador para ir a resolverlo.",
        "Revisa los asientos por origen: si los aprobados son menos que los asientos, quedan por aprobar.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo se calculan los «Días para cerrar»?",
          respuesta:
            "Es el promedio de los últimos seis meses cerrados: cuántos días pasaron desde el último día del mes hasta el día en que se cerró. Si todavía no se cerró ningún mes, no muestra cifra.",
        },
        {
          pregunta: "¿Qué cuenta como «Gasto sin comprobante válido»?",
          respuesta:
            "Los gastos con ticket, recibo simple, planilla de movilidad o sin comprobante, los marcados como sin comprobante válido y las compras con boleta o con factura que no da crédito de IGV. La cifra es su parte del total de gastos y compras del mes; pasa a rojo si supera el 2 %.",
        },
        {
          pregunta: "¿Cuándo un pendiente de la bandeja está vencido?",
          respuesta:
            "Cuando lleva abierto más días que el plazo de la bandeja (3 días si no se cambió en Parámetros), sin clasificar o clasificado sin terminar.",
        },
        {
          pregunta: "¿Los números cambian si miro un mes pasado?",
          respuesta:
            "Los asientos, las diferencias SIRE y los gastos son los de ese mes. «Días para cerrar» y «Bandeja vencida» son de hoy: no dependen del mes elegido.",
        },
      ],
      claves: ["tablero contable", "indicadores contables", "resumen de contabilidad", "días de cierre", "pendientes contables", "dashboard contable"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Quién prepara y quién aprueba los asientos?",
      respuesta:
        "La practicante contable prepara los asientos manuales y clasifica lo que llega a la bandeja; la contadora aprueba. Quien prepara o clasifica nunca aprueba lo suyo. Las reglas con aprobación automática dejan aprobados solos los asientos que cuadran y tienen todos sus datos.",
    },
    {
      pregunta: "¿Cómo corrijo un asiento que ya está aprobado?",
      respuesta:
        "Un asiento aprobado no se modifica ni se anula. Ábrelo en Asientos y pulsa «Reversar» con un motivo: se crea un asiento con las líneas invertidas. Luego registra el asiento correcto.",
    },
    {
      pregunta: "¿Por qué un documento no tiene asiento?",
      respuesta:
        "Puede que su origen no tenga regla vigente, que a su asiento le falte cuenta, centro de costo o marca (está en la bandeja de la contadora) o que aún no se haya generado. En Asientos, la cifra «Documentos sin asiento» los lista y permite generarlos.",
    },
    {
      pregunta: "¿Qué pasa cuando se cierra un mes?",
      respuesta:
        "Ya no entran asientos con fecha de ese mes, ni automáticos ni manuales, y no se aprueban asientos con esa fecha. Para corregir algo, la contadora o el gerente reabre el período con un motivo escrito, que queda registrado.",
    },
    {
      pregunta: "¿El sistema presenta el SIRE y los libros a SUNAT?",
      respuesta:
        "No. El sistema cruza la propuesta SIRE, prepara el archivo de respuesta y registra los libros con su huella; la presentación se hace en el portal de SUNAT y luego se anotan aquí el ticket y la constancia.",
    },
  ],
};
