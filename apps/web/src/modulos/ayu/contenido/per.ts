// Ayuda del módulo Personal (pantallas de Puestos y funciones a Asistencia diaria). Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";
import { pantallasPer2 } from "./per-2";

export const ayudaPer: AyudaModulo = {
  modulo: "PER",
  resumen:
    "Aquí se ordena al personal por puesto, local y centro de costo, se programan los turnos y se registra la asistencia con el GPS del celular o el QR del local. También se manejan los permisos, los adelantos, las comisiones de las vendedoras y los bonos de los repartidores, los pagos al personal, la supervisión y el costo de personal. La planilla legal no se calcula aquí: se importa su costo y se exportan las variables del mes para Ayni HR o el contador.",
  pantallas: {
    "PER-01": {
      queHaces:
        "Ves y defines los puestos de la empresa. Arriba tienes las cifras «Puestos activos», «Personas con puesto», «Áreas» y «Sin personas» (puestos activos que nadie ocupa). La tabla muestra cada puesto con su código, el área (Producción, Calidad, Almacén y preparación, Reparto, Ventas, Marketing, Administración, Finanzas, RR. HH. u Otro), el local (o todos), sus funciones, el rol del sistema sugerido, la forma de pago habitual (sueldo mensual, jornal diario o tarifa por hora), cuántas personas lo ocupan hoy y su estado. Puedes filtrar por área. El rol sugerido es el que se le propone a la persona cuando se le crea usuario; la forma de pago es solo la habitual del puesto, la de cada persona se fija en Condiciones de pago.",
      acciones: [
        {
          boton: "Puesto",
          hace: "Abre «Nuevo puesto». Pide código (único), área y nombre; opcionalmente local, forma de pago habitual, rol del sistema sugerido, estado y funciones (una por línea, hasta 20). Solo lo ve quien administra el personal (RR. HH.).",
        },
        {
          boton: "Editar (o tocar la fila)",
          hace: "Abre el mismo formulario para cambiar el puesto. No se puede desactivar un puesto que todavía tiene trabajadores vigentes: primero cámbialos de puesto en su ficha.",
        },
        { boton: "Filtro «Área»", hace: "Muestra solo los puestos de esa área. Las cifras de arriba siempre cuentan todos los puestos activos." },
      ],
      pasos: [
        "Pulsa «Puesto».",
        "Escribe el código y el nombre del puesto y elige su área.",
        "Si el puesto es de un solo local, elígelo; si no, deja «Todos los locales».",
        "Elige la forma de pago habitual y, si corresponde, el rol del sistema que se le sugerirá al crear el usuario.",
        "Escribe las funciones, una por línea, y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no me deja desactivar un puesto?",
          respuesta: "Porque todavía hay personas asignadas a ese puesto. Abre la ficha de cada una, cambia su asignación a otro puesto y luego desactiva este.",
        },
        {
          pregunta: "¿El rol sugerido le da permisos a la persona?",
          respuesta: "No por sí solo. Es la propuesta que aparece al crearle el usuario; los permisos los da el rol que finalmente se le asigne en la administración de usuarios.",
        },
      ],
      claves: ["puestos", "cargos", "funciones del puesto", "áreas", "organigrama", "rol sugerido", "perfil de puesto"],
    },

    "PER-02": {
      queHaces:
        "Ves la lista del personal y la ficha de cada trabajador, que amplía al trabajador del maestro con su puesto, local, centros de costo, supervisor y usuario. Arriba de la lista tienes «Activos» (con el detalle por local), «Sin asignación» (sin puesto ni centro de costo), «En varios centros» (su costo se reparte por porcentaje) y «Sin usuario» (no pueden marcar desde la app). La tabla muestra trabajador con su DNI, puesto y área, local, centros de costo, supervisor, usuario con su rol y estado; se filtra por local y área y se busca por nombre, DNI o puesto. Al abrir una persona ves su estado, las alertas graves abiertas, las cifras del mes (días trabajados y faltas, tardanzas y minutos, horas extra autorizadas, comisión y bonos), sus datos (documento, ingreso, puesto, local principal, supervisor, teléfono, correo, usuario), su condición de pago vigente (forma, remuneración mensual, fuente de planilla, código externo y desde cuándo), las asignaciones vigentes con su porcentaje, las programadas a futuro y el historial. Los datos personales y los sueldos solo los ve RR. HH. o quien tiene permiso de ver sueldos (Ley 29733); el resto ve «•••». Cada persona ve su propia ficha y el supervisor la de su equipo.",
      acciones: [
        { boton: "Buscador y filtros «Local» y «Área»", hace: "Buscan por nombre, DNI o puesto y filtran la lista. Tocar una fila abre la ficha." },
        {
          boton: "Cambiar asignación",
          hace: "Solo para quien administra el personal. Abre la asignación con la fecha «Vigente desde» (por defecto mañana) y una fila por centro de costo con puesto, local, centro de costo, supervisor, porcentaje y casilla «Principal». Los porcentajes deben sumar 100 %, debe haber exactamente una fila principal, todas las filas llevan el mismo puesto y local que la principal (las demás solo reparten el costo), y nadie puede ser su propio supervisor. Al guardar, la asignación anterior se cierra el día previo.",
        },
        { boton: "Otro centro de costo", hace: "Agrega una fila para repartir el costo de la persona en otro centro, con el porcentaje que falta para llegar a 100 %." },
        { boton: "Trabajadores", hace: "Vuelve de la ficha a la lista." },
      ],
      pasos: [
        "Busca a la persona por su nombre o DNI y abre su ficha.",
        "Revisa su puesto, local principal, supervisor y si tiene usuario para marcar.",
        "Pulsa «Cambiar asignación» y elige desde qué fecha rige.",
        "Elige puesto, local, centro de costo y supervisor; si su costo va a varios centros, agrega filas con «Otro centro de costo».",
        "Comprueba que la suma diga 100 %, marca la fila principal y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Qué pasa si un trabajador queda sin asignación?",
          respuesta: "Aparece en rojo «Sin asignación»: su costo no se reparte a ningún centro de costo, no tiene local para marcar con GPS y la importación de planilla lo salta. Dale una asignación cuanto antes.",
        },
        {
          pregunta: "¿Por qué veo «•••» en el documento o el sueldo?",
          respuesta: "Porque tu rol no tiene permiso para ver datos personales ni remuneraciones. Solo RR. HH. y quienes lo tienen asignado los ven; cada persona sí ve los suyos.",
        },
        {
          pregunta: "¿Dónde vinculo el usuario con el trabajador?",
          respuesta: "En esta pantalla solo se ve si tiene usuario. El vínculo se hace al crear o editar el usuario en la administración de usuarios.",
        },
      ],
      claves: ["ficha del trabajador", "empleados", "colaboradores", "centro de costo", "supervisor", "asignación", "legajo", "datos del personal"],
    },

    "PER-03": {
      queHaces:
        "Ves la condición de pago de cada trabajador: sueldo mensual, jornal diario o tarifa por hora, con su vigencia y su fuente de planilla. Arriba tienes «Planilla mensual» (suma de las remuneraciones vigentes; el jornal cuenta por 26 días y la hora por 208), «Condiciones vigentes», «Sueldo mensual» (personas) y «Jornal o por hora» (se pagan por asistencia). La tabla muestra trabajador, forma, monto (al mes, por día o por hora), fuente de planilla («Ayni HR (API)», «Archivo del contador» o «Sin planilla (externo)») con su código externo, vigencia y estado («Vigente», «Programada» o «Anterior»). Se filtra por vigencia (por defecto las vigentes) y por forma. Cada persona tiene una sola condición en cada fecha: un aumento es una condición nueva con su fecha de inicio. Los montos solo los ve quien tiene permiso de ver sueldos.",
      acciones: [
        {
          boton: "Condición",
          hace: "Abre «Nueva condición de pago». Pide trabajador, forma de pago, monto en soles, fuente de planilla, código en Ayni HR o del contador y «Vigente desde» (por defecto el primer día del mes). Solo para quien administra el personal.",
        },
        { boton: "Nueva condición (en la fila)", hace: "Abre el mismo formulario con el trabajador ya elegido. No aparece en condiciones anteriores." },
        {
          boton: "«Cerrar la condición anterior el día previo»",
          hace: "Aparece si la nueva condición choca con la vigente. Al marcarla, la vigente se cierra el día antes de la nueva. Solo funciona si la que choca es una sola, abierta y empezó antes; si choca con una programada a futuro, no se guarda.",
        },
        { boton: "Filtros «Vigencia» y «Forma»", hace: "Muestran vigentes, programadas o anteriores, y sueldo mensual, jornal o por hora." },
      ],
      pasos: [
        "Pulsa «Nueva condición» en la fila del trabajador (o «Condición» arriba y elígelo).",
        "Elige la forma de pago y escribe el monto.",
        "Revisa la fuente de planilla y, si lo tiene, escribe su código en Ayni HR o del contador.",
        "Elige desde qué fecha rige y pulsa «Guardar».",
        "Si aparece el aviso de traslape, marca «Cerrar la condición anterior el día previo» y vuelve a guardar.",
      ],
      dudas: [
        {
          pregunta: "¿Cómo registro un aumento de sueldo?",
          respuesta: "Con una condición nueva desde la fecha del aumento, marcando que se cierre la anterior el día previo. La condición vieja queda en el historial como «Anterior».",
        },
        {
          pregunta: "¿Para qué sirve la fuente de planilla?",
          respuesta: "Indica quién calcula la planilla legal de esa persona. Quien está como «Sin planilla (externo)» no entra en el costo estimado ni en la importación desde Ayni HR.",
        },
      ],
      claves: ["sueldo", "remuneración", "jornal", "pago por hora", "aumento", "condición laboral", "fuente de planilla"],
    },

    "PER-04": {
      queHaces:
        "Defines los turnos de cada local. La tabla muestra el turno (código y nombre) con su local, el horario de entrada a salida (con la marca «cruza medianoche» si termina al día siguiente), el refrigerio en minutos, las horas del turno, la tolerancia de tardanza (si dice «general», usa la de la empresa, por defecto 10 minutos), cuántos turnos de ese tipo hay programados esta semana y su estado. Se filtra por local. La tardanza se cuenta pasada la tolerancia, y un turno que cruza la medianoche se cuenta en el día en que empieza.",
      acciones: [
        {
          boton: "Turno",
          hace: "Abre «Nuevo turno»: local, código (único en el local), nombre, entrada, salida, refrigerio (0 a 240 min), tolerancia (0 a 120 min; vacío usa la general), estado y «Cruza la medianoche». Solo para quien administra el personal.",
        },
        {
          boton: "Editar",
          hace: "Cambia el turno. Si la salida es antes que la entrada debes marcar «Cruza la medianoche»; si no lo es, no se acepta marcarla.",
        },
        { boton: "Filtro «Local»", hace: "Muestra solo los turnos de ese local." },
      ],
      pasos: [
        "Pulsa «Turno» y elige el local.",
        "Escribe un código corto y el nombre (por ejemplo, Mañana).",
        "Pon la hora de entrada, la de salida y los minutos de refrigerio.",
        "Deja la tolerancia vacía para usar la general, o escribe la del turno.",
        "Si termina después de medianoche, marca «Cruza la medianoche» y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Cuándo cuenta una tardanza?",
          respuesta: "Cuando la primera entrada válida pasa la hora de inicio del turno más la tolerancia. Se cuentan solo los minutos después de la tolerancia.",
        },
      ],
      claves: ["turnos", "horario", "tolerancia", "refrigerio", "turno noche", "jornada", "hora de entrada"],
    },

    "PER-05": {
      queHaces:
        "Programas la semana de un local, de lunes a domingo, por trabajador. Cada casilla muestra el código y horario del turno, «Desc.» si es descanso, el permiso o vacaciones aprobados si los hay, y las horas extra autorizadas («+N min»). Los colores distinguen turno, cambio de turno, descanso y permiso o vacaciones; los feriados se marcan en la cabecera y el día de hoy resalta. A la derecha ves las horas de la semana de cada persona y abajo la fila «Cobertura» con cuántas personas trabajan cada día. Aparece el personal cuyo local principal es el elegido. Las horas extra se autorizan aquí antes del día: las que no se autorizan no se pagan.",
      acciones: [
        {
          boton: "Casilla de un día",
          hace: "Abre el día de esa persona: «Qué hace ese día» (Trabaja, Descanso o Sin turno), el turno, las horas extra autorizadas en minutos y una nota. Si cambias un turno ya programado por otro, queda como «Cambio de turno». Programar lo hacen RR. HH. y los supervisores; autorizar horas extra solo un supervisor con permiso de aprobar asistencia, y nunca las suyas.",
        },
        {
          boton: "Copiar semana anterior",
          hace: "Copia los turnos y descansos de la semana pasada en los días que aún no tienen nada. No pisa lo ya programado ni copia las horas extra.",
        },
        { boton: "Flechas, «Esta semana» y filtro «Local»", hace: "Cambian la semana y el local que ves." },
      ],
      pasos: [
        "Elige el local y la semana.",
        "Si la semana se parece a la anterior, pulsa «Copiar semana anterior».",
        "Toca la casilla del día que quieras cambiar.",
        "Elige si trabaja, descansa o queda sin turno; si trabaja, elige el turno.",
        "Si va a quedarse más tiempo, escribe los minutos de horas extra autorizadas y pulsa «Guardar».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece un trabajador en la semana?",
          respuesta: "Porque su local principal es otro o no tiene asignación vigente. Revísalo en su ficha.",
        },
        {
          pregunta: "¿Se le pagan las horas que se quedó sin autorización?",
          respuesta: "No. La asistencia las muestra como «sin autorizar», pero no cuentan como horas extra ni se pagan a quien cobra por hora.",
        },
      ],
      claves: ["programación", "horario semanal", "rol de turnos", "descanso", "horas extra", "cambio de turno", "cobertura"],
    },

    "PER-06": {
      queHaces:
        "Marcas tu asistencia desde el celular: entrada, salida a refrigerio, regreso de refrigerio y salida. Arriba ves tu nombre, tu local, la fecha y tu turno de hoy (o si es tu descanso), con el estado del día. En «Marcar» se propone la marcación que te toca y eliges el método: «Con GPS» (debes estar dentro del radio del local, por defecto 100 m) o «Con QR del local» (lees el código que cambia en la tablet de la entrada). Puedes agregar una foto opcional. En «Hoy» ves tus marcaciones con hora y método, si alguna fue inválida o se envió sin conexión, y tu tardanza. En «Este mes» ves días trabajados, tardanzas con sus minutos y faltas. Si no hay señal, la marcación se guarda en el celular con su hora y se envía sola al volver la conexión, hasta 48 horas después.",
      acciones: [
        { boton: "Tipo de marcación", hace: "Viene elegido el que te toca («te toca»). Puedes cambiarlo si hace falta." },
        {
          boton: "Marcar … (con GPS)",
          hace: "Pide la ubicación del celular y registra la marcación. Fuera del radio queda registrada pero inválida, con la distancia al local. Si el local no tiene ubicación en el mapa, no se acepta: marca con el QR.",
        },
        {
          boton: "Lector del QR (con QR del local)",
          hace: "Lee el código de la pantalla del local o deja escribirlo. Un código vencido, de otro local o que no existe se rechaza.",
        },
        { boton: "Foto (opcional)", hace: "Adjunta una foto a la marcación." },
        { boton: "Enviar ahora", hace: "Aparece si hay marcaciones guardadas sin conexión; las envía en ese momento." },
        { boton: "«Pedir permiso o vacaciones» y «Pedir adelanto»", hace: "Te llevan a Asistencia diaria y a Adelantos para hacer esas solicitudes." },
      ],
      pasos: [
        "Abre la pantalla desde tu celular al llegar al local.",
        "Revisa que el tipo de marcación sea el que te toca.",
        "Elige «Con GPS» y pulsa el botón grande, o elige «Con QR del local» y lee el código de la tablet.",
        "Si quieres, agrega una foto.",
        "Revisa el aviso verde con la hora registrada; si sale en rojo, lee el motivo.",
      ],
      dudas: [
        {
          pregunta: "Dice «Tu usuario no está vinculado a un trabajador», ¿qué hago?",
          respuesta: "Pide a RR. HH. que vincule tu usuario a tu ficha de trabajador. Sin ese vínculo no puedes marcar.",
        },
        {
          pregunta: "¿Qué pasa si marco sin señal?",
          respuesta: "La marcación queda guardada en el celular con la hora en que marcaste y se envía sola al volver la señal. Si pasan más de 48 horas ya no se acepta y tu supervisor debe registrarla como manual.",
        },
        {
          pregunta: "Mi marcación salió inválida, ¿cuenta?",
          respuesta: "No. Una marcación inválida queda registrada para revisión, pero no se usa para armar tu día. Vuelve a marcar dentro del local o con el QR, o pide a tu supervisor una marcación manual.",
        },
      ],
      claves: ["marcar asistencia", "marcación", "reloj", "check in", "GPS", "QR", "entrada y salida", "sin conexión"],
    },

    "PER-07": {
      queHaces:
        "Es la pantalla que se deja abierta en la tablet de la entrada del local. Muestra el nombre del local, un QR grande y su código en letras, una barra con el tiempo que le queda, «Cambia en N s» y desde qué hora hasta qué hora vale. El código cambia cada minuto (o el tiempo que tenga configurado la empresa), así que una foto del QR deja de servir. A la derecha ves las últimas marcaciones hechas con QR en ese local, con trabajador, tipo y hora. Se elige el local arriba. La abren RR. HH. y los supervisores.",
      acciones: [
        { boton: "Pantalla completa", hace: "Pone la pantalla en modo completo para dejarla fija en la tablet." },
        { boton: "Filtro «Local»", hace: "Elige de qué local es el QR que se muestra." },
      ],
      pasos: [
        "Inicia sesión en la tablet con un usuario de RR. HH. o de supervisor.",
        "Abre esta pantalla y elige el local.",
        "Pulsa «Pantalla completa» y deja la tablet en la entrada, con carga.",
        "El personal lee el QR desde la marcación de su celular.",
      ],
      dudas: [
        {
          pregunta: "¿El QR se actualiza solo?",
          respuesta: "Sí. La pantalla pide un código nuevo al terminar cada minuto y, como respaldo, cada 15 segundos, aunque la hora de la tablet esté corrida.",
        },
      ],
      claves: ["QR del local", "tablet", "código QR", "pantalla de asistencia", "marcar con QR", "kiosco"],
    },

    "PER-08": {
      queHaces:
        "Revisas la asistencia ya consolidada. Tiene tres pestañas. «Día»: eliges el día (no futuro) y el local, y ves las cifras «Asistieron», «Tardanzas» (con los minutos), «Faltas» (y cuántos con permiso) y «Marcaciones inválidas» (con las horas extra autorizadas). La tabla muestra por trabajador su turno, entrada, salida, tiempo trabajado, tardanza, horas extra (y las no autorizadas) y estado (Asistió, Tardanza, Falta, Permiso, Descanso o Feriado), con «justificada» si se justificó; se filtra por estado. Abajo, «Marcaciones a revisar» lista las inválidas con su motivo, las manuales con su motivo y quién las registró, y las enviadas sin conexión. Si el día es feriado, aparece un aviso. «Resumen del mes»: por trabajador, días trabajados de los programados, porcentaje de asistencia (en ámbar bajo 95 %), tardanzas, faltas, permisos, horas extra y tiempo sin autorizar. «Permisos y vacaciones»: las solicitudes con trabajador, tipo (vacaciones, permiso personal o descanso médico), fechas y días, motivo, estado y quién lo aprobó. Cada día se arma con las marcaciones válidas y el turno programado; justificar o marcar a mano lo hace siempre una persona distinta del trabajador.",
      acciones: [
        {
          boton: "Justificar",
          hace: "En una tardanza o falta, pide un motivo de al menos 10 letras. Queda aprobada por ti: la falta pasa a permiso y la tardanza a asistió, sin descuento. Solo para quien aprueba asistencia y nunca sobre sí mismo.",
        },
        {
          boton: "Marcación manual",
          hace: "Para cuando el celular o el QR fallaron: trabajador, local, tipo, hora y motivo (al menos 10 letras). Queda con tu nombre como quien la aprueba. No puedes marcarte a ti mismo, ni con hora futura, y tu usuario debe estar vinculado a tu ficha.",
        },
        { boton: "Recalcular el día", hace: "Vuelve a armar el día de todos los que tienen turno o marcaciones en esa fecha, con las marcaciones y la programación actuales." },
        { boton: "Día anterior, «Día», «Local» y «Estado»", hace: "Cambian el día, el local y los estados que ves." },
        {
          boton: "Pedir permiso",
          hace: "En la pestaña de permisos: tipo, desde, hasta y motivo. Quien administra el personal o aprueba asistencia puede pedirlo para otra persona. No se acepta si ya hay otro permiso en esas fechas.",
        },
        {
          boton: "Aprobar / Rechazar (permisos)",
          hace: "Para quien aprueba asistencia, nunca sobre su propia solicitud. Al rechazar pide una nota. Al aprobar, esos días pasan a «Permiso» y no cuentan como falta.",
        },
      ],
      pasos: [
        "Elige el día y el local en la pestaña «Día».",
        "Revisa las faltas, tardanzas y las «Marcaciones a revisar».",
        "Si alguien marcó mal por una falla, registra una «Marcación manual» con el motivo.",
        "Justifica las tardanzas o faltas que correspondan.",
        "Si cambiaste turnos o marcaciones, pulsa «Recalcular el día».",
        "Revisa la pestaña «Permisos y vacaciones» y aprueba o rechaza lo pendiente.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué hoy no aparece la falta de alguien que no vino?",
          respuesta: "El día de hoy no marca falta mientras no hay entrada; la falta aparece desde el día siguiente o al recalcular un día pasado.",
        },
        {
          pregunta: "Soy de RR. HH. y no me deja registrar una marcación manual.",
          respuesta: "La marcación manual y las justificaciones requieren el permiso de aprobar asistencia y que tu usuario esté vinculado a una ficha de trabajador. Pídelo a quien administra los roles.",
        },
      ],
      claves: ["asistencia", "tardanzas", "faltas", "justificar", "marcación manual", "permisos", "vacaciones", "descanso médico"],
    },

    ...pantallasPer2,
  },
  preguntas: [
    {
      pregunta: "¿El sistema calcula la planilla legal?",
      respuesta:
        "No. La planilla la calculan Ayni HR o el contador. Aquí se importa el costo de planilla del mes y se exporta un Excel con la asistencia, comisiones, bonos y descuentos. Hoy no hay envío automático a Ayni HR: el Excel se descarga y se les entrega.",
    },
    {
      pregunta: "¿Cómo marca asistencia el personal?",
      respuesta:
        "Desde su celular, en App · Marcación: con el GPS dentro del local o leyendo el QR que cambia cada minuto en la tablet de la entrada. Funciona sin señal hasta 48 horas. Si algo falla, el supervisor registra una marcación manual con motivo.",
    },
    {
      pregunta: "¿Cuándo se paga la comisión de una vendedora?",
      respuesta:
        "Cada cobro confirmado de un pedido suyo genera su comisión sobre lo cobrado sin IGV. Las comisiones del mes cierran el día 5 del mes siguiente (o el que tenga configurado la empresa) y luego se generan las liquidaciones en Pagos al personal.",
    },
    {
      pregunta: "¿Por qué un pago al personal quedó retenido?",
      respuesta:
        "Porque la persona tiene alertas de control graves abiertas. Se atienden en Supervisión registrando la acción tomada; después se puede liberar el pago con un motivo.",
    },
    {
      pregunta: "¿Quién ve los sueldos y datos personales?",
      respuesta:
        "Solo RR. HH. y quienes tienen permiso de ver sueldos. Cada persona ve los suyos y el supervisor ve a su equipo, pero sin montos de los demás; donde no corresponde aparece «•••».",
    },
  ],
};
