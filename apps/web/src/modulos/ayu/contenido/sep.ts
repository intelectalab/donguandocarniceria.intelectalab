// Ayuda del módulo Separación de marcas. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaSep: AyudaModulo = {
  modulo: "SEP",
  resumen:
    "Aquí se separa una marca para que pase a otro RUC de la misma cuenta, a otra empresa de la plataforma o a otro sistema, con una fecha de corte a fin de mes. Un asistente guía cada paso: validaciones, catálogo, stock, clientes, canales y usuarios; luego otra persona aprueba, se ejecuta y queda un acta. El historial anterior al corte no se toca.",
  pantallas: {
    "SEP-01": {
      queHaces:
        "Ves todos los proyectos de separación de la empresa. Arriba tienes cinco cifras: «En curso» (desde el borrador hasta la ejecución), «Completadas» (separaciones reales terminadas), «Simulaciones» (ensayos que no cambian datos), «Diferencia de stock» (lo enviado menos lo recibido en los lotes traspasados; la meta es cero) y «Pedidos abiertos resueltos» (porcentaje de pedidos completados o excluidos en las separaciones ejecutadas). La tabla muestra número (con la etiqueta «Simulación» si lo es), marca con su código y color, destino, fecha de corte con «Mes cerrado» o «Mes abierto», estado, quién preparó y quién aprobó con su fecha, y una barra de avance con los elementos resueltos. Tiene buscador por número, marca, empresa o destino y filtros por marca, destino, estado y tipo (real o simulación).",
      acciones: [
        { boton: "«Nueva separación»", hace: "Abre el formulario para crear un proyecto. El botón se ve siempre, pero solo puede crear quien tiene permiso para preparar separaciones (por lo general administración, contabilidad o el administrador del sistema); a los demás el sistema les responde que no tienen permiso." },
        { boton: "«Actualizar»", hace: "Vuelve a cargar la lista y las cifras." },
        { boton: "«Validaciones» y «Alcance»", hace: "Abren el proyecto en el paso de validaciones previas o en el de catálogo y series, y lo dejan como proyecto activo." },
        { boton: "«Usuarios y locales»", hace: "Aparece cuando el proyecto está validado o aprobado y abre ese paso del asistente." },
        { boton: "«Ejecutar»", hace: "Aparece cuando el proyecto está aprobado, en ejecución o con error, y abre la pantalla de resumen, aprobación y ejecución." },
        { boton: "«Acta»", hace: "Aparece en los proyectos completados y abre el acta de separación." },
        { boton: "Botón de cancelar (x roja)", hace: "Cancela el proyecto pidiendo un motivo de al menos 5 caracteres. No aparece en los completados ni en los cancelados. Pueden cancelar quienes preparan o aprueban separaciones. Una separación completada no se cancela ni se revierte." },
        { boton: "Clic en una fila", hace: "Abre el panel lateral con todo el proyecto: empresa de origen y RUC, destino, corte y desde cuándo rige, si es simulación, estado del período, política de cuentas por cobrar, elementos (hechos, excluidos y fallidos), quién preparó y aprobó, notas, paquete, acta e historial de estados. Desde ahí puedes «Abrir asistente» o ver el «Historial de la marca»." },
      ],
      pasos: [
        "Usa los filtros de marca, destino, estado o tipo para encontrar el proyecto, o escribe en el buscador.",
        "Haz clic en la fila para ver su detalle y su historial en el panel lateral.",
        "Pulsa «Abrir asistente» para seguir desde el paso que le toca.",
        "Si vas a empezar una separación nueva, pulsa «Nueva separación».",
      ],
      dudas: [
        { pregunta: "¿Qué diferencia hay entre una separación real y una simulación?", respuesta: "La simulación recorre todos los pasos y la ejecución, pero no emite comprobantes, no mueve stock ni cambia canales o usuarios. Sirve para ensayar el alcance. Se decide al crear el proyecto y no se cambia después." },
        { pregunta: "¿Puedo tener dos separaciones de la misma marca a la vez?", respuesta: "No. Mientras una separación de la marca esté en borrador, validada, aprobada, en ejecución o con error, no se puede crear otra. Cancela la anterior o termínala." },
      ],
      claves: ["separaciones", "separar marca", "proyectos de separación", "cambio de RUC", "traspaso de marca", "vender marca", "simulación"],
    },

    "SEP-02": {
      queHaces:
        "Creas un proyecto de separación o cambias el destino y el corte de uno que todavía no está aprobado. Eliges la marca (solo las que no fueron separadas), el destino («Otro RUC en esta cuenta», «Otra empresa en la plataforma» u «Otro sistema externo») y sus datos: para otro RUC eliges una razón social existente o registras una nueva con RUC de 11 dígitos y razón social; para otra empresa o sistema escribes su nombre, la razón social receptora y, si quieres, su RUC. También eliges la fecha de corte (la lista muestra los fines de mes con el estado del período contable: cerrado, en cierre, abierto o sin período), qué pasa con las cuentas por cobrar anteriores al corte, si es simulación y unas notas. A la derecha, el «Resumen» se actualiza solo: marca, empresa de origen, destino, hasta qué fecha y desde qué fecha rige, cierre de mes, período contable, si hay otra separación vigente, coherencia del destino, pedidos abiertos, pedidos en preparación o reparto, lotes y almacenes con stock.",
      acciones: [
        { boton: "«Crear separación»", hace: "Crea el proyecto en borrador, arma todos sus elementos y te lleva a las validaciones previas. Se activa cuando la marca, el destino y la fecha (último día del mes) son válidos. Solo con permiso para preparar separaciones." },
        { boton: "«Guardar cambios»", hace: "Al editar, guarda destino, corte, política de cuentas por cobrar y notas. La separación vuelve a borrador y se validan otra vez sus elementos. La marca y la simulación no cambian." },
        { boton: "«O crea la empresa destino · RUC» y «Razón social de la nueva empresa»", hace: "Registran una razón social nueva en preparación y la usan como destino. El RUC se revisa con su dígito verificador; si ya existe, debes elegirla de la lista. No se puede con la simulación marcada." },
        { boton: "«Simulación: revisar el alcance sin modificar datos operativos»", hace: "Crea un ensayo: se puede recorrer y ejecutar sin cambiar datos. Solo se elige al crear." },
        { boton: "«Volver a separaciones»", hace: "Regresa a la lista sin guardar." },
      ],
      pasos: [
        "Elige la marca que quieres separar.",
        "Elige el destino y completa sus datos: la razón social existente o una nueva, o el nombre de la empresa o sistema receptor.",
        "Elige la fecha de corte; debe ser el último día de un mes y, para una separación real, ese período contable tendrá que estar cerrado antes de aprobar.",
        "Decide si las cuentas por cobrar anteriores al corte se cobran en la empresa de origen o se ceden al destino.",
        "Revisa el «Resumen» de la derecha (pedidos abiertos, stock, período) y pulsa «Crear separación».",
      ],
      dudas: [
        { pregunta: "¿Por qué dice «Ya no se edita»?", respuesta: "Porque la separación ya está aprobada, en ejecución, completada, con error o cancelada. Desde la aprobación el destino, el alcance y la fecha de corte quedan congelados." },
        { pregunta: "¿Desde cuándo emite la marca con la nueva empresa?", respuesta: "Desde el día siguiente a la fecha de corte. Lo ves en «Vigencia en destino desde»." },
      ],
      claves: ["nueva separación", "fecha de corte", "empresa destino", "otro RUC", "razón social nueva", "editar separación", "fin de mes"],
    },

    "SEP-03": {
      queHaces:
        "Revisas los 15 chequeos automáticos que se corren antes de poder validar la separación. Arriba ves la barra del proyecto (número, marca, destino, estado, corte y si el período está cerrado, con un selector para cambiar de proyecto activo) y los pasos del asistente. Las cifras muestran chequeos totales, conformes, advertencias (exigen nota de aceptación) y bloqueantes (impiden validar). La tabla lista cada chequeo con su número, nombre, detalle, casos y resultado «Conforme», «Advertencia» o «Bloqueante»: fecha de corte a fin de mes, período contable cerrado, destino válido y distinto del origen, pedidos en preparación o reparto, rutas abiertas, comprobantes aceptados por el OSE y SUNAT, comprobantes emitidos después del corte, series y conexión OSE del destino, saldos de inventario conciliados, lotes con cantidad válida y sin reservas, política de cuentas por cobrar, canales, usuarios, consignaciones y consentimiento de los clientes. Arriba ves cuándo fue la última corrida.",
      acciones: [
        { boton: "«Volver a verificar»", hace: "Corre otra vez los 15 chequeos con los datos de hoy. Solo con permiso para preparar separaciones." },
        { boton: "«Marcar como validada»", hace: "Pasa el proyecto de borrador a validada. Se bloquea si hay algún chequeo bloqueante. Si hay advertencias, se usa la nota que escribas en «Nota de aceptación de advertencias»." },
        { boton: "«Ir a Catálogo y series»", hace: "Sigue al siguiente paso del asistente." },
        { boton: "Clic en un chequeo", hace: "Abre su resultado y detalle completo." },
      ],
      pasos: [
        "Revisa las cifras de conformes, advertencias y bloqueantes.",
        "Si hay bloqueantes (en rojo), corrígelos en su módulo, por ejemplo termina los pedidos en preparación o reparto de la marca.",
        "Pulsa «Volver a verificar» hasta que no quede ninguno bloqueante.",
        "Si quedan advertencias, escribe por qué se aceptan en la nota.",
        "Pulsa «Marcar como validada» y sigue con «Ir a Catálogo y series».",
      ],
      dudas: [
        { pregunta: "¿Una advertencia impide seguir?", respuesta: "No. Se acepta con una nota que queda en el proyecto. Solo los bloqueantes impiden validar. Ojo: si no escribes nota, la pantalla envía un texto genérico de aceptación; conviene escribir el motivo real." },
        { pregunta: "El período del corte sale como advertencia, ¿qué pasa después?", respuesta: "Puedes validar, pero para aprobar y ejecutar una separación real el período contable del mes de corte debe estar cerrado en la empresa de origen." },
      ],
      claves: ["validaciones previas", "chequeos", "bloqueantes", "advertencias", "validar separación", "requisitos antes de separar"],
    },

    "SEP-04": {
      queHaces:
        "Revisas qué pasa con el catálogo, las listas de precio y las series de la marca. Las cifras muestran productos y presentaciones, listas de precio y precios, series nuevas (con sus códigos) y series que se cierran. Hay tres pestañas: «Productos» (elemento, presentaciones, línea, acción y estado), «Listas de precio» (precios, canales, acción y estado) y «Series» (las nuevas que se crearán en la empresa destino con su código, tipo de comprobante y desde cuándo rigen, y las propias de la marca en el origen con su último número emitido y qué pasa al corte). Cada fila muestra su estado: pendiente, ejecutado, con error o excluido.",
      acciones: [
        { boton: "Acción de cada producto o lista («Mover», «Copiar» o «Solo exportar»)", hace: "Define qué se hace con ese elemento al ejecutar. Solo se cambia mientras el elemento está pendiente y la separación no está aprobada." },
        { boton: "Código de serie", hace: "Cambia el código de una serie nueva pendiente. Debe empezar con F o B, tener cuatro caracteres y no estar registrada ni reservada." },
        { boton: "«Cerrar al corte» o «Mantener para comprobantes anteriores»", hace: "Decide qué pasa con cada serie propia de la marca en la empresa de origen." },
        { boton: "«Excluir»", hace: "Saca el elemento del alcance pidiendo un motivo de al menos 3 caracteres. «Incluir» lo devuelve." },
        { boton: "«Actualizar» e «Ir a Stock y almacenes»", hace: "Recarga los datos o sigue al siguiente paso." },
      ],
      pasos: [
        "Revisa la pestaña «Productos» y elige la acción de cada uno.",
        "En «Listas de precio», decide si se mueven, se copian o solo se exportan.",
        "En «Series», revisa los códigos de las series nuevas y decide si las propias se cierran al corte o se mantienen.",
        "Excluye con su motivo lo que no deba entrar en la separación.",
        "Pulsa «Ir a Stock y almacenes».",
      ],
      dudas: [
        { pregunta: "¿Por qué no puedo cambiar las acciones?", respuesta: "Porque la separación ya está aprobada o cerrada, o porque el elemento ya no está pendiente. Desde la aprobación el alcance queda congelado." },
      ],
      claves: ["catálogo", "series", "listas de precio", "series nuevas", "cerrar series", "productos de la marca"],
    },

    "SEP-05": {
      queHaces:
        "Revisas el stock de la marca lote por lote y decides qué se traspasa. Las cifras muestran lotes de la marca y almacenes, lo que se va a traspasar (unidades, kilos y lotes), el valor al costo promedio con el monto de la factura con IGV, y la diferencia entre lo enviado y lo recibido (meta cero). La tabla muestra producto y lote, almacén, vencimiento (con aviso si faltan 10 días o menos), saldo del kardex al corte, disponible hoy, cantidad a traspasar, valor, recibido, acción y estado. Se filtra por almacén, acción y estado. Abajo, «Comprobantes y guías del traspaso» lista las facturas emitidas con sus guías de remisión, total y fecha.",
      acciones: [
        { boton: "Acción de cada lote", hace: "«Traspaso con comprobante y guía», «Solo exportar» o «Dejar en el origen». Solo mientras el lote está pendiente y la separación no está aprobada." },
        { boton: "Cantidad", hace: "Cambia cuánto se traspasa del lote. Debe ser mayor que cero y no superar lo disponible sin reservas." },
        { boton: "«Excluir» e «Incluir»", hace: "Saca un lote del alcance con un motivo de al menos 3 caracteres, o lo devuelve." },
        { boton: "«Actualizar» e «Ir a Clientes y pedidos»", hace: "Recarga los datos o sigue al siguiente paso." },
      ],
      pasos: [
        "Filtra por almacén si la marca tiene stock en varios.",
        "Revisa en cada lote el saldo al corte y lo disponible hoy.",
        "Elige la acción y ajusta la cantidad a traspasar.",
        "Revisa el valor y el total de la factura con IGV en las cifras.",
        "Pulsa «Ir a Clientes y pedidos».",
      ],
      dudas: [
        { pregunta: "¿Cómo se sustenta el traspaso a otro RUC?", respuesta: "Al ejecutar se emite una factura al costo promedio más IGV y una guía de remisión motivo venta por cada local. Quedan en «Comprobantes y guías del traspaso» y en el acta." },
      ],
      claves: ["stock al corte", "traspaso de stock", "lotes", "guía de remisión", "factura de traspaso", "inventario de la marca"],
    },

    "SEP-06": {
      queHaces:
        "Revisas los clientes de la marca, sus pedidos abiertos y las cuentas por cobrar. Las cifras muestran clientes de la marca (de los últimos 24 meses), los que tienen consentimiento, pedidos abiertos con su importe, porcentaje de pedidos resueltos (meta 100 %) y el saldo por cobrar al corte con la cantidad de comprobantes. Tiene tres pestañas. «Clientes»: nombre, documento, celular, última compra, consentimiento y si se exporta, con buscador y filtro por consentimiento. «Pedidos abiertos»: pedidos confirmados sin despachar con cliente, entrega, importe, estado, decisión y estado del elemento. «Cuentas por cobrar»: comprobantes con saldo pendiente, vencimiento, saldo y decisión de cobro.",
      acciones: [
        { boton: "«Acción sobre la cartera»", hace: "Hacia otro RUC los clientes quedan «Compartidos (no se copian)». Hacia otra empresa o sistema se elige «Exportar con consentimiento»: solo salen en el paquete los clientes con consentimiento comercial vigente." },
        { boton: "Decisión de cada pedido", hace: "Hacia otro RUC: «Mantener y facturar con la nueva empresa». Hacia otra empresa o sistema: «Cancelar (avisar al cliente por fuera)» o «Solo exportar». Al ejecutar, cancelar deja el pedido cancelado con el motivo de la separación y lo anota en su historial; el sistema no le envía ningún aviso: avísale tú por teléfono o WhatsApp." },
        { boton: "«Política general para las cuentas por cobrar al corte»", hace: "Cambia todas de una vez: cobrar en la empresa de origen o ceder la cobranza a la empresa destino. También puedes decidir comprobante por comprobante." },
        { boton: "«Excluir» e «Incluir»", hace: "Saca un elemento del alcance con su motivo (mínimo 3 caracteres) o lo devuelve." },
        { boton: "«Ir a Canales»", hace: "Sigue al siguiente paso." },
      ],
      pasos: [
        "En «Clientes», revisa cuántos tienen consentimiento y la acción sobre la cartera.",
        "En «Pedidos abiertos», decide qué pasa con cada pedido confirmado sin despachar.",
        "En «Cuentas por cobrar», elige la política general y ajusta los comprobantes que lo necesiten.",
        "Verifica que «Pedidos resueltos» llegue al 100 % al ejecutar.",
        "Pulsa «Ir a Canales».",
      ],
      dudas: [
        { pregunta: "¿Se exportan los clientes sin consentimiento?", respuesta: "No. Hacia otra empresa o sistema solo se incluyen en el paquete los que tienen consentimiento comercial vigente. Hacia otro RUC de la misma cuenta no se copia nada: la cartera se comparte." },
      ],
      claves: ["clientes de la marca", "pedidos abiertos", "cuentas por cobrar", "cesión de cobranza", "consentimiento", "cartera"],
    },

    "SEP-07": {
      queHaces:
        "Revisas los canales de la marca y qué pasa con cada uno. Las cifras muestran números de WhatsApp con sus conversaciones, otros canales, la tienda web y las cuentas de anuncios. Hay cuatro bloques: «Mensajería» (tipo de canal, conversaciones, estado del canal, acción y estado), «Tienda web» (productos publicados), «Cuentas de anuncios» (plataforma) y «Cajas y pasarelas». Un aviso explica qué pasa según el destino.",
      acciones: [
        { boton: "Acción de cada canal de mensajería", hace: "Hacia otro RUC: «Seguir en la bandeja con sus conversaciones». Hacia otra empresa de la plataforma: «Marcar para migrar a mano con el proveedor oficial» (el sistema no migra el número: la decisión queda registrada y la migración se coordina con el proveedor). Hacia otro sistema: «Desconectar y exportar el historial»." },
        { boton: "Acción de la tienda web y las cuentas de anuncios", hace: "Hacia otro RUC: «Reasignar a la empresa nueva» o «Desconectar». Hacia fuera de la cuenta: «Desconectar». Desconectar la tienda la apaga y retira los productos de publicación." },
        { boton: "Cajas y pasarelas", hace: "Se comparten entre marcas y no se trasladan. Los cobros posteriores de comprobantes anteriores al corte se registran en la empresa de origen." },
        { boton: "«Excluir» e «Incluir»", hace: "Saca un canal del alcance con su motivo o lo devuelve." },
        { boton: "«Ir a Usuarios y locales»", hace: "Sigue al siguiente paso." },
      ],
      pasos: [
        "Revisa los números de WhatsApp y las conversaciones de cada uno.",
        "Elige la acción de cada canal según el destino.",
        "Decide si la tienda web y las cuentas de anuncios se reasignan o se desconectan.",
        "Pulsa «Ir a Usuarios y locales».",
      ],
      dudas: [
        { pregunta: "¿Los gastos de anuncios pasan a la nueva empresa?", respuesta: "No. Los gastos anteriores a la fecha de corte quedan en la empresa de origen." },
      ],
      claves: ["canales", "WhatsApp de la marca", "tienda web", "cuentas de anuncios", "desconectar canal", "pasarelas"],
    },

    "SEP-08": {
      queHaces:
        "Revisas quién tiene acceso a la marca y cómo está repartido su inventario. Las cifras muestran usuarios con acceso (y cuántos solo a esta marca), almacenes con stock de la marca (y cuántos dedicados) y locales de la empresa. El bloque «Usuarios» muestra cada persona con su rol, las marcas de su alcance, si tiene solo esta marca, la acción y el estado. «Almacenes y locales» muestra cada almacén con su local, lotes de la marca, su participación por valor y la decisión. «Almacenes dedicados» lista los que solo guardan esta marca.",
      acciones: [
        { boton: "Acción de cada usuario", hace: "Hacia otro RUC: «Mantener acceso a la marca» o «Quitar esta marca de su alcance». Hacia fuera de la cuenta: «Quitar esta marca de su alcance» o «Mover al destino (queda inactivo aquí)». Mover al destino desactiva a la persona en el origen, con sus sesiones. Si el destino es otra empresa de la plataforma, su cuenta se crea allí como invitada con el mismo nombre, correo y rol, sin enviarle el correo: la invitación se manda desde Seguridad con «Reenviar invitación». Si el destino no tiene ese rol, o es otro sistema, el resultado avisa que hay que darla de alta allí." },
        { boton: "Decisión de cada almacén", hace: "Hacia otro RUC: «Mantener compartido». Hacia fuera: «Mantener en la empresa de origen» o «Mover al destino (queda inactivo aquí)», que deja el almacén inactivo y sin ventas en el origen." },
        { boton: "«Excluir» e «Incluir»", hace: "Saca un elemento del alcance con su motivo o lo devuelve." },
        { boton: "«Ir a Resumen y aprobación»", hace: "Sigue al paso de aprobación." },
      ],
      pasos: [
        "Revisa la lista de usuarios y marca quiénes tienen solo esta marca.",
        "Elige la acción de cada persona.",
        "Revisa la participación de la marca en cada almacén y decide qué pasa con los dedicados.",
        "Pulsa «Ir a Resumen y aprobación».",
      ],
      claves: ["usuarios de la marca", "accesos", "almacenes dedicados", "locales", "quitar alcance", "personal de la marca"],
    },

    "SEP-09": {
      queHaces:
        "Ves el resumen de todo lo propuesto, registras la aprobación de otra persona y sigues la ejecución elemento por elemento. Las cifras muestran elementos, hechos, excluidos, fallidos y el avance en porcentaje. El «Resumen por área» muestra cada grupo (series, productos, precios, stock, clientes, pedidos, cuentas por cobrar, canales, tienda, anuncios, cajas, usuarios y almacenes) con sus elementos, acciones y avance. «Aprobación y ejecución» muestra quién preparó y aprobó y el estado del período de corte. La «Bitácora del proyecto» lista los cambios de estado con fecha, responsable y nota. La tabla «Avance por elemento» muestra área, elemento, acción, estado y resultado o detalle, con buscador y filtros por área y estado.",
      acciones: [
        { boton: "«Confirmar aprobación»", hace: "Aprueba una separación validada con una nota de al menos dos caracteres. Debe hacerlo una persona distinta de quien la preparó y con permiso para aprobar (por lo general gerencia o el administrador del sistema). En una separación real exige el período contable del corte cerrado. Al aprobar se congelan el alcance y la fecha de corte." },
        { boton: "«Ejecutar separación» o «Ejecutar simulación»", hace: "Ejecuta todos los elementos pendientes: emite las facturas y guías del traspaso, mueve lo que corresponda y registra el resultado de cada uno. La simulación no cambia datos. Solo con permiso para ejecutar. Si al terminar todo está hecho o excluido (y, si la marca sale de la cuenta, el paquete ya está generado), la separación se completa sola." },
        { boton: "«Continuar y reintentar»", hace: "Si hubo errores, vuelve a ejecutar los pendientes y los fallidos sin duplicar lo ya hecho." },
        { boton: "«Reintentar» y «Excluir» en un elemento", hace: "Reintenta solo ese elemento fallido, o lo saca de la separación con un motivo que queda en el elemento y en el acta." },
        { boton: "«Completar»", hace: "Cierra la vigencia de la marca con la empresa de origen, activa las series nuevas o deja la marca como separada y genera el acta. Es irreversible. Solo se activa cuando todo está hecho o excluido y, si la marca sale de la cuenta, cuando el paquete de exportación existe." },
        { boton: "«Cancelar proyecto»", hace: "Disponible en borrador, validada o aprobada; pide un motivo de al menos 5 caracteres." },
        { boton: "«Paquete» y «Ver Acta»", hace: "Llevan a la exportación y, cuando está completada, al acta." },
      ],
      pasos: [
        "Revisa el «Resumen por área» y la bitácora.",
        "Pide a otra persona con permiso que escriba su nota y pulse «Confirmar aprobación».",
        "Pulsa «Ejecutar separación» y sigue el avance por elemento.",
        "Si algún elemento falla, reinténtalo o exclúyelo con su motivo.",
        "Si la marca sale de la cuenta, genera el paquete en la exportación.",
        "Pulsa «Completar» para cerrar la separación y generar el acta.",
      ],
      dudas: [
        { pregunta: "¿Por qué no puedo aprobar mi propia separación?", respuesta: "Porque la aprobación exige a una persona distinta de quien la preparó, para que siempre la revisen dos personas." },
        { pregunta: "¿Por qué «Completar» está desactivado?", respuesta: "Porque faltan elementos por hacer o excluir, o porque la marca sale de la cuenta y todavía no se generó el paquete de exportación. Al pasar el cursor sobre el botón ves el motivo." },
      ],
      claves: ["aprobar separación", "ejecutar separación", "completar separación", "reintentar", "cuatro ojos", "bitácora", "avance"],
    },

    "SEP-10": {
      queHaces:
        "Generas el paquete de exportación de la marca: un archivo ZIP con seis archivos CSV (catálogo de productos y variantes, listas de precios vigentes, clientes y su consentimiento comercial, saldos de stock por lote al corte, cuentas por cobrar al corte y pedidos abiertos) y un manifiesto con la huella de cada uno. Las cifras muestran registros y conjuntos de datos, la huella digital del paquete, su tamaño y el estado de la descarga. La tabla del contenido muestra cada archivo con su contenido, registros, si tiene datos personales y su huella. El «Registro de la exportación» muestra número, estado, archivo, tamaño, huella completa, datos personales, quién la solicitó y quién la aprobó o rechazó, vencimiento, marca de agua y la lista de descargas con fecha y usuario. Si la marca sale de la cuenta, el paquete es obligatorio para completar; hacia otro RUC es un respaldo opcional.",
      acciones: [
        { boton: "«Generar paquete de exportación» o «Regenerar paquete»", hace: "Arma el ZIP con su huella y lo registra en auditoría. Se habilita desde que la separación está aprobada. Siempre nace «Por aprobar». Lo pueden generar quienes preparan, ejecutan o descargan separaciones." },
        { boton: "«Aprobar descarga (4 ojos)»", hace: "Aprueba el paquete para que se pueda descargar. Debe hacerlo una persona distinta de quien lo generó, con permiso para aprobar separaciones o exportaciones. El acceso vence a las 72 horas." },
        { boton: "«Descargar paquete ZIP»", hace: "Pide un enlace seguro de descarga. Solo cuando el paquete está aprobado y vigente, y solo con permiso para descargar el paquete (por lo general gerencia o el administrador del sistema). Cada descarga queda registrada." },
        { boton: "«Descargar CSV» y clic en un archivo", hace: "Descarga o muestra un archivo suelto del paquete, solo con el paquete aprobado y vigente." },
        { boton: "«Ir al Acta»", hace: "Sigue al acta de separación." },
      ],
      pasos: [
        "Pulsa «Generar paquete de exportación» cuando la separación esté aprobada.",
        "Revisa en la tabla los seis archivos, sus registros y cuáles tienen datos personales.",
        "Pide a otra persona que pulse «Aprobar descarga (4 ojos)».",
        "Dentro de las 72 horas, pulsa «Descargar paquete ZIP».",
        "Guarda la huella del paquete para que el destino compruebe que el archivo llegó íntegro.",
      ],
      dudas: [
        { pregunta: "¿Por qué el enlace dice vencido?", respuesta: "El acceso dura 72 horas desde que se generó el paquete. Regenera el paquete para emitir un enlace nuevo; tendrá que aprobarse otra vez." },
        { pregunta: "¿El paquete sale en Excel?", respuesta: "No. Hoy sale como ZIP con archivos CSV y un manifiesto JSON." },
      ],
      claves: ["exportación", "paquete", "descargar paquete", "ZIP", "CSV", "huella", "respaldo de la marca"],
    },

    "SEP-11": {
      queHaces:
        "Ves y generas el acta de separación. El acta resume, con la fecha de corte, que la marca deja de emitir con la empresa de origen (con su RUC) y desde qué fecha pasa al destino, y que el histórico anterior al corte se conserva tal como se emitió. Muestra la empresa de origen, la fecha de corte, el stock traspasado y su valor, las cuentas por cobrar que quedan en el origen y las cedidas, los pedidos abiertos resueltos, el paquete de exportación, los comprobantes y guías de remisión del traspaso (con total), el stock transferido por lote (almacén, enviado, recibido y estado) y quién preparó y aprobó. Si la separación es una simulación, se indica «sin efectos operativos». Cuando el PDF existe, ves su nombre, fecha, tamaño y huella.",
      acciones: [
        { boton: "«Generar acta PDF» o «Actualizar acta PDF»", hace: "Crea o rehace el documento PDF del acta. Se habilita desde que empieza la ejecución (en ejecución, con error o completada). Pueden hacerlo quienes preparan, ejecutan o aprueban separaciones." },
        { boton: "«Descargar acta PDF»", hace: "Pide un enlace seguro para bajar el PDF. Solo con permiso para descargar el paquete de la separación; si el PDF aún no existe, avisa que hay que generarlo." },
        { boton: "«Ver Marcas separadas e historial»", hace: "Lleva al historial de la marca." },
      ],
      pasos: [
        "Abre el acta del proyecto desde la lista o desde la ejecución.",
        "Revisa la vista previa: corte, empresas, stock, saldos y comprobantes.",
        "Pulsa «Generar acta PDF» si aún no existe.",
        "Pulsa «Descargar acta PDF» y hazla firmar por quien preparó y quien aprobó.",
      ],
      claves: ["acta", "acta de separación", "PDF", "constancia", "documento de cierre", "firmas"],
    },

    "SEP-12": {
      queHaces:
        "Ves qué empresa emitió para cada marca en cada período y sus separaciones. Eliges la marca y el período (todos, últimos 3, 6 o 12 meses, año actual o un rango personalizado). Las cifras muestran la marca y su estado, la empresa vigente hoy, la cantidad de vigencias (sin superposición de fechas) y las separaciones con cuántas se ejecutaron. Hay un bloque «Empresas emisoras por vigencia» con la razón social de cada período, un gráfico «Ventas por empresa emisora», la tabla «Ventas por mes y empresa» (mes, empresa emisora, RUC, comprobantes, valor venta y total) y la lista «Separaciones de la marca» (número, destino, corte, estado y fecha de completada). Cada comprobante conserva la razón social con la que fue emitido.",
      acciones: [
        { boton: "Filtros de marca y período", hace: "Cambian la marca y los meses que se muestran. En el rango personalizado eliges mes inicial y final." },
        { boton: "«Actualizar»", hace: "Vuelve a cargar el historial." },
        { boton: "Clic en una separación", hace: "Abre su detalle: empresa de origen, corte, estado, cuentas por cobrar y su bitácora, con «Abrir asistente»." },
        { boton: "«Cancelar proyecto»", hace: "Desde el detalle, cancela una separación que aún no está completada, con motivo de al menos 5 caracteres." },
      ],
      pasos: [
        "Elige la marca.",
        "Elige el período que quieres revisar.",
        "Revisa qué empresa emitió en cada mes y cuánto vendió.",
        "Haz clic en una separación para ver su detalle.",
      ],
      dudas: [
        { pregunta: "¿Cambian los comprobantes antiguos después de una separación?", respuesta: "No. Los meses anteriores siguen mostrando la empresa que emitió entonces." },
      ],
      claves: ["historial de la marca", "empresas emisoras", "vigencias", "ventas por empresa", "marcas separadas", "razón social por período"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Qué pasos sigue una separación de marca?",
      respuesta:
        "Se crea con destino y corte, se corren las validaciones previas y se marca como validada, se revisan catálogo, stock, clientes, canales y usuarios, otra persona la aprueba, se ejecuta, se genera el paquete si la marca sale de la cuenta, se completa y queda el acta.",
    },
    {
      pregunta: "¿Quién puede preparar, aprobar y ejecutar una separación?",
      respuesta:
        "Depende del rol. Por lo general preparan administración, contabilidad y el administrador del sistema; aprueban gerencia y el administrador del sistema (nunca quien la preparó); ejecutan administración y el administrador del sistema; y descargan el paquete gerencia y el administrador del sistema.",
    },
    {
      pregunta: "¿Se puede deshacer una separación completada?",
      respuesta:
        "No. Completar es irreversible: cierra la vigencia de la marca con la empresa de origen. Antes de completar sí puedes cancelar el proyecto, con su motivo.",
    },
    {
      pregunta: "¿Por qué debo cerrar el período contable antes de aprobar?",
      respuesta:
        "Para que todo lo anterior al corte quede fijo en la empresa de origen. Una separación real no se aprueba ni se ejecuta si el período del mes de corte sigue abierto. La simulación no lo exige.",
    },
    {
      pregunta: "¿Qué datos de clientes salen de la empresa?",
      respuesta:
        "Hacia otro RUC de la misma cuenta, ninguno: la cartera se comparte. Hacia otra empresa o sistema, solo los clientes con consentimiento comercial vigente, dentro del paquete que aprueba otra persona y cuyo acceso vence a las 72 horas.",
    },
  ],
};
