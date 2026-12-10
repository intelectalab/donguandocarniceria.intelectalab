import type { AyudaModulo } from "../tipos";

/** Ayuda del módulo Seguridad (desde «Mi cuenta»; el ingreso y la contraseña van en las preguntas frecuentes). */
export const ayudaSeg: AyudaModulo = {
  modulo: "SEG",
  resumen:
    "Aquí se controla quién entra al sistema y qué puede ver y hacer: usuarios, roles, permisos, segundo factor, sesiones abiertas y celulares de la app. Cada persona entra con su propio usuario y todo queda en la bitácora de accesos.",
  pantallas: {
    "SEG-06": {
      queHaces:
        "Ves y ajustas tu propia cuenta: tus datos (nombre, correo, empresa, rol, alcance, trabajador vinculado y último ingreso), tus preferencias, tu contraseña y tu segundo factor. Arriba ves tu rol, si tu segundo factor está activo, cuántas sesiones tienes abiertas y cuándo cambiaste tu contraseña. Todo lo que cambies queda en la bitácora de accesos.",
      acciones: [
        { boton: "«Guardar preferencias»", hace: "Guarda tu marca por defecto (la que se elige sola al entrar), el modo de color (claro, oscuro o el del sistema) y tus avisos: por correo, notificaciones en el celular y resumen diario." },
        { boton: "«Activar en este dispositivo»", hace: "Hace que este navegador o celular reciba las notificaciones. «Quitar de este dispositivo» las apaga. Solo aparece si la empresa tiene las notificaciones conectadas." },
        { boton: "«Cambiar contraseña»", hace: "Pide tu contraseña actual y la nueva dos veces. Mientras escribes, ves qué reglas cumple. Al cambiarla se cierran tus otras sesiones." },
        { boton: "«Activar segundo factor»", hace: "Vincula tu cuenta con una app autenticadora del celular: escaneas un QR, escribes el código de 6 dígitos y recibes códigos de recuperación para guardar." },
        { boton: "«Códigos de recuperación nuevos»", hace: "Genera un lote nuevo; los anteriores dejan de servir. Pide el código de tu app para confirmar que eres tú." },
        { boton: "«Desactivar»", hace: "Quita el segundo factor con un código de la app o de recuperación. No aparece si tu rol lo exige." },
      ],
      pasos: [
        "Revisa tus datos en «Mis datos».",
        "Elige tu marca por defecto y tu modo de color, y pulsa «Guardar preferencias».",
        "Para cambiar tu contraseña, escribe la actual, la nueva y repítela, y pulsa «Cambiar contraseña».",
        "Si tu rol lo exige o quieres más seguridad, pulsa «Activar segundo factor» y sigue los pasos.",
        "Guarda tus códigos de recuperación en un lugar seguro.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo el botón «Desactivar» del segundo factor?", respuesta: "Porque tu rol lo exige. Si cambiaste de celular, pide a un administrador que te lo reinicie desde la ficha de tu usuario." },
        { pregunta: "¿Puedo cambiar mi correo o mi rol aquí?", respuesta: "No. El correo no se cambia una vez creado, y el rol lo cambia un administrador en Seguridad → Ficha del usuario." },
      ],
      claves: ["mi perfil", "mi cuenta", "cambiar contraseña", "modo oscuro", "notificaciones", "segundo factor", "autenticador"],
    },
    "SEG-07": {
      queHaces:
        "Ves dónde tienes abierta tu cuenta: cada sesión con su tipo (web o app), dispositivo, IP, inicio, última actividad y cuándo vence. También ves tus sesiones anteriores con su estado y motivo de cierre, y los celulares de la app que registraste. Arriba se explica cuántas sesiones puedes tener a la vez y cuándo se cierran solas.",
      acciones: [
        { boton: "«Cerrar»", hace: "Cierra una de tus sesiones en otro equipo; ese equipo tendrá que iniciar sesión de nuevo. La sesión que estás usando no se cierra desde aquí: para salir usa «Salir»." },
        { boton: "«Cerrar todas las demás»", hace: "Cierra todas tus sesiones de otros equipos. La sesión actual sigue abierta. Solo aparece si tienes otras abiertas." },
        { boton: "Sesiones anteriores", hace: "Muestra las que ya se cerraron o vencieron, con el motivo y la fecha del cierre." },
        { boton: "Dispositivos registrados", hace: "Lista tus celulares de la app con su plataforma, estado (aprobado, por aprobar o revocado), quién lo aprobó y su último uso." },
      ],
      pasos: [
        "Revisa la lista de sesiones abiertas: la tuya dice «Esta sesión».",
        "Si ves un equipo que no reconoces, pulsa «Cerrar» en esa fila.",
        "Si dejaste la cuenta abierta en otros equipos, pulsa «Cerrar todas las demás».",
        "Si sospechas que alguien conoce tu contraseña, cámbiala en «Mi cuenta».",
      ],
      dudas: [
        { pregunta: "¿Por qué se cerró sola una sesión?", respuesta: "Porque hay un máximo de sesiones a la vez (al abrir otra se cierra la de uso más antiguo), y la web se cierra tras un tiempo sin uso o al cumplir su duración. El detalle está en el texto de arriba." },
      ],
      claves: ["mis sesiones", "cerrar sesión", "dispositivos", "equipos conectados"],
    },
    "SEG-08": {
      queHaces:
        "Ves a todas las personas con acceso al sistema: su rol, alcance (qué marcas o locales ve), estado, si tienen el segundo factor y su último ingreso. Arriba tienes las cifras de activos, bloqueados, inactivos, cobertura del segundo factor y usuarios sin uso. Desde aquí invitas a una persona nueva. Los usuarios no se borran: se desactivan.",
      acciones: [
        { boton: "Buscar y filtros", hace: "Busca por nombre, correo o rol, y filtra por rol, local, marca y estado (activo, invitado, bloqueado, inactivo)." },
        { boton: "«Invitar usuario»", hace: "Abre el formulario para crear a la persona: nombre, correo, rol, trabajador vinculado y, si su rol es de alcance asignado, sus marcas o locales. Solo con permiso para gestionar usuarios." },
        { boton: "«Crear e invitar por correo»", hace: "Crea el usuario y le envía por correo un código para crear su contraseña. Hasta entonces queda como invitado. El correo debe ser único en la empresa." },
        { boton: "Clic en una fila", hace: "Abre la ficha del usuario con sus acciones de seguridad." },
      ],
      pasos: [
        "Pulsa «Invitar usuario».",
        "Escribe nombre completo y correo.",
        "Elige su rol y, si quieres, el trabajador de planilla que usará la cuenta.",
        "Si el rol es de alcance asignado, marca al menos una marca o un local.",
        "Pulsa «Crear e invitar por correo».",
      ],
      dudas: [
        { pregunta: "¿Cómo quito el acceso a alguien que ya no trabaja?", respuesta: "Abre su ficha y usa «Desactivar». Se cierran sus sesiones al instante y se revocan sus celulares. El usuario no se borra, para conservar su historial." },
        { pregunta: "¿Qué significa «Falta» en segundo factor?", respuesta: "Que su rol exige el segundo factor y todavía no lo activó. Se le pedirá activarlo al ingresar." },
      ],
      claves: ["usuarios", "nuevo usuario", "invitar", "accesos", "personal con acceso"],
    },
    "SEG-09": {
      queHaces:
        "Ves todo sobre un usuario: rol, alcance, trabajador vinculado, estado, segundo factor, intentos fallidos seguidos, último ingreso y sesiones abiertas. Aquí tomas las acciones de seguridad y, en las pestañas, cambias su rol y alcance, ves sus sesiones, sus celulares y su bitácora de accesos. Los cambios de rol o alcance rigen desde su siguiente acción en el sistema.",
      acciones: [
        { boton: "«Desbloquear» / «Bloquear»", hace: "Desbloquear deja volver a ingresar y pone en cero sus intentos. Bloquear pide un motivo, cierra sus sesiones y no lo deja entrar hasta que alguien lo desbloquee. No puedes bloquearte a ti mismo." },
        { boton: "«Reiniciar segundo factor»", hace: "Para cuando cambió o perdió su celular: deberá activarlo de nuevo en su siguiente ingreso y sus códigos de recuperación dejan de servir. No puedes reiniciar el tuyo." },
        { boton: "«Cerrar sesiones»", hace: "Cierra todas sus sesiones; tendrá que ingresar de nuevo en todos sus equipos. En la pestaña «Sesiones» puedes cerrar una sola con «Cerrar»." },
        { boton: "«Desactivar» / «Reactivar»", hace: "Desactivar pide un motivo, cierra sus sesiones y revoca sus celulares. Reactivar lo deja como invitado y le llega un código por correo para crear una contraseña nueva. No puedes desactivarte a ti mismo." },
        { boton: "«Reenviar invitación»", hace: "Para usuarios invitados que aún no crearon su contraseña: envía un código nuevo y el anterior deja de servir." },
        { boton: "«Guardar rol y alcance»", hace: "En la pestaña «Rol y alcance»: cambia nombre, rol, trabajador y marcas o locales. Cada usuario tiene un solo rol. No puedes cambiar tu propio rol ni tu alcance." },
      ],
      pasos: [
        "Abre la ficha desde la lista de usuarios.",
        "Revisa su estado, segundo factor e intentos fallidos.",
        "Usa la acción que necesites (desbloquear, reiniciar segundo factor, cerrar sesiones…).",
        "Para cambiar lo que puede ver, ve a «Rol y alcance» y pulsa «Guardar rol y alcance».",
        "Revisa en «Bitácora de accesos» sus ingresos y cambios, con filtro por evento.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo las acciones de bloquear o desactivar?", respuesta: "Porque es tu propio usuario, o porque tu rol no tiene permiso para gestionar usuarios. Esas acciones las hace otro administrador." },
        { pregunta: "¿Por qué no puedo reactivar a un usuario?", respuesta: "Si su trabajador está dado de baja, no recupera el acceso. Si la cuenta será de otra persona, quita primero el vínculo con el trabajador." },
      ],
      claves: ["ficha del usuario", "desbloquear usuario", "reiniciar segundo factor", "cambiar rol", "alcance", "desactivar usuario"],
    },
    "SEG-10": {
      queHaces:
        "Ves los roles de la empresa: los del sistema (vienen con GestionCarnica) y los propios (creados por la empresa), con su descripción, si exigen segundo factor, su alcance (todo o asignado), cuántos usuarios los tienen y cuántos permisos especiales. Haz clic en un rol para ver y ajustar sus permisos.",
      acciones: [
        { boton: "«Copiar un rol del sistema» / «Copiar»", hace: "Crea un rol propio copiando los accesos, permisos, segundo factor y alcance del rol elegido. Pide código (mayúsculas, números y guion bajo, de 3 a 25 caracteres, no se cambia después) y nombre. Solo con permiso para gestionar roles." },
        { boton: "«Borrar»", hace: "Borra un rol propio. Los roles del sistema no se borran, y un rol con usuarios tampoco: primero cámbialos de rol." },
        { boton: "Buscar y filtro «Tipo»", hace: "Busca por nombre, código o descripción, y filtra por roles del sistema o propios." },
        { boton: "Clic en una fila", hace: "Abre los permisos de ese rol." },
      ],
      pasos: [
        "Pulsa «Copiar un rol del sistema».",
        "Elige en «Copiar de» el rol más parecido al que necesitas.",
        "Escribe el código y el nombre del rol nuevo.",
        "Pulsa «Crear rol»: se abre la pantalla de permisos para ajustarlo.",
      ],
      dudas: [
        { pregunta: "¿Puedo cambiar el nombre de un rol del sistema?", respuesta: "No. Los roles del sistema no cambian su nombre ni su código, pero sí puedes ajustar sus permisos. Si necesitas otro nombre, copia el rol." },
      ],
      claves: ["roles", "crear rol", "perfiles", "cargos"],
    },
    "SEG-11": {
      queHaces:
        "Ajustas lo que puede hacer un rol. Cada módulo tiene su acceso (crear, leer, editar, aprobar o anular) y, debajo, sus permisos especiales con su explicación. Los módulos apagados se ven en gris y no conceden nada. Cada casilla se guarda al marcarla y rige desde la siguiente acción de cada usuario.",
      acciones: [
        { boton: "Rol", hace: "Elige el rol que quieres revisar. Arriba ves si es del sistema o propio, si exige segundo factor, su alcance y cuántos usuarios tiene." },
        { boton: "Casillas «Crear», «Leer», «Editar» y «Aprobar o anular»", hace: "Dan o quitan el acceso al módulo. Se guardan al instante." },
        { boton: "Permisos especiales", hace: "Acciones delicadas (bloquear clientes, exportar, aprobar…) que se conceden aparte. Los que dicen «lo tienen todos» no se cambian por rol." },
        { boton: "«Editar»", hace: "Cambia el nombre y la descripción de un rol propio. El código no cambia." },
        { boton: "«Volver a roles»", hace: "Regresa a la lista de roles." },
      ],
      pasos: [
        "Elige el rol en el selector.",
        "Busca el módulo que quieres ajustar.",
        "Marca o desmarca crear, leer, editar o aprobar.",
        "Marca los permisos especiales que necesita ese rol.",
        "Revisa el aviso de confirmación después de cada cambio.",
      ],
      dudas: [
        { pregunta: "¿Por qué no puedo marcar las casillas?", respuesta: "Puede ser porque tu rol no puede gestionar roles, porque es tu propio rol, porque el módulo está apagado o porque el rol es de la gerencia o del soporte, que no se editan." },
        { pregunta: "¿Por qué no puedo quitarle permisos de Seguridad al administrador?", respuesta: "Porque siempre debe haber quien administre usuarios y roles. El administrador del sistema conserva esos permisos." },
      ],
      claves: ["permisos", "accesos del rol", "qué puede hacer un rol"],
    },
    "SEG-12": {
      queHaces:
        "Ves de un vistazo todos los roles contra todos los permisos, sin poder cambiarlos. Sirve para revisar los accesos de la empresa y entregarlos a auditoría o gerencia. Cada columna es un rol abreviado; la leyenda de abajo dice qué rol es cada una.",
      acciones: [
        { boton: "Pestaña «Permisos especiales»", hace: "Un punto indica qué roles tienen cada permiso. Puedes buscar un permiso y filtrar por módulo." },
        { boton: "Pestaña «Acceso por módulo»", hace: "Muestra qué letras tiene cada rol en cada módulo: C crear, L leer, E editar, A aprobar o anular." },
        { boton: "«Exportar a Excel»", hace: "Descarga la matriz en Excel con el diseño de reporte de la empresa. La descarga queda en la bitácora." },
      ],
      pasos: [
        "Elige la pestaña «Permisos especiales» o «Acceso por módulo».",
        "Busca el permiso o módulo que quieres revisar.",
        "Usa la leyenda para saber qué rol es cada columna.",
        "Pulsa «Exportar a Excel» si necesitas entregarla.",
      ],
      claves: ["matriz", "revisión de accesos", "reporte de permisos", "auditoría de roles"],
    },
    "SEG-13": {
      queHaces:
        "Controlas los celulares de repartidores y visitadores que usan la app. Un celular nuevo queda «Por aprobar» y la app solo deja ingresar desde un celular aprobado. Ves por cada uno el usuario, rol, dispositivo, plataforma, estado, quién lo aprobó, el motivo si se revocó y su último uso.",
      acciones: [
        { boton: "«Aprobar»", hace: "Deja que esa persona ingrese a la app desde ese celular; le llega un aviso. Solo con permiso para aprobar dispositivos, y nadie aprueba su propio celular." },
        { boton: "«Revocar»", hace: "Pide un motivo (por ejemplo: celular perdido). Sus sesiones en ese celular se cierran al instante y ya no podrá ingresar desde él." },
        { boton: "Buscar y filtros", hace: "Busca por usuario, correo, rol o celular, y filtra por estado y plataforma (Android o iPhone)." },
        { boton: "Clic en el usuario", hace: "Abre la ficha de ese usuario." },
      ],
      pasos: [
        "Filtra por estado «Por aprobar».",
        "Revisa que el celular sea de la persona indicada.",
        "Pulsa «Aprobar».",
        "Si un celular se perdió o la persona dejó de trabajar, pulsa «Revocar» y escribe el motivo.",
      ],
      dudas: [
        { pregunta: "¿Por qué no puedo aprobar un celular?", respuesta: "Porque es tuyo (nadie aprueba su propio celular) o porque tu rol no tiene ese permiso. Pídeselo a otra persona que sí lo tenga." },
      ],
      claves: ["dispositivos", "celulares", "aprobar celular", "app del repartidor", "revocar"],
    },
    "SEG-14": {
      queHaces:
        "Ves y ajustas las reglas de seguridad de la empresa, agrupadas en contraseñas, bloqueo, sesiones, segundo factor y recuperación, y dispositivos y revisión. Arriba ves los bloqueos del mes y el porcentaje de inicios fallidos. Abajo puedes probar una contraseña contra la política y ver el historial de cambios.",
      acciones: [
        { boton: "Clic en un parámetro", hace: "Abre su detalle para cambiar el valor. Cambiarlo exige el permiso de la política y un motivo, que queda en el historial. Los valores propios de la empresa llevan la etiqueta «Propio»." },
        { boton: "Probar la política con tu usuario", hace: "Escribe una contraseña de prueba y ves qué reglas cumple. No se guarda ni queda registrada." },
        { boton: "Historial de la política", hace: "Muestra cada cambio con fecha, parámetro, valor anterior y nuevo, usuario y motivo. Puedes buscar y filtrar por parámetro." },
      ],
      pasos: [
        "Ubica el grupo y el parámetro que quieres cambiar.",
        "Haz clic en él y escribe el nuevo valor.",
        "Escribe el motivo del cambio y guarda.",
        "Revisa el cambio en el historial.",
      ],
      dudas: [
        { pregunta: "¿Desde cuándo rige un cambio?", respuesta: "Desde el siguiente inicio de sesión o la siguiente acción de cada usuario. Lo ya calculado no se recalcula." },
      ],
      claves: ["política de contraseñas", "largo mínimo", "intentos", "bloqueo", "inactividad", "sesiones simultáneas"],
    },
    "SEG-15": {
      queHaces:
        "Ves todas las sesiones abiertas de la empresa: usuario, tipo (web o app), dispositivo, IP, inicio, última actividad y vencimiento. Arriba ves cuántas sesiones hay, cuántos usuarios están conectados y cuántas son de la app móvil. Sirve para cortar el acceso rápido si algo se ve raro.",
      acciones: [
        { boton: "«Cerrar»", hace: "Cierra una sesión; esa persona tendrá que ingresar de nuevo en ese equipo. Tu sesión actual no se cierra desde aquí." },
        { boton: "«Todas del usuario»", hace: "Cierra todas las sesiones de esa persona en todos sus equipos. Aparece si tiene más de una." },
        { boton: "Buscar y filtros", hace: "Busca por usuario, correo, IP o dispositivo, y filtra por usuario, rol y tipo (web, app android, app ios)." },
      ],
      pasos: [
        "Busca al usuario o filtra por rol o tipo de sesión.",
        "Revisa el dispositivo, la IP y la última actividad.",
        "Si una sesión no corresponde, pulsa «Cerrar».",
        "Si hay que cortar todo su acceso, pulsa «Todas del usuario» y luego revisa su ficha.",
      ],
      dudas: [
        { pregunta: "¿Por qué no veo los botones para cerrar?", respuesta: "Porque tu rol puede ver las sesiones pero no cerrarlas. Cerrarlas exige su permiso." },
      ],
      claves: ["sesiones activas", "quién está conectado", "cerrar sesión de otro", "conectados"],
    },
  },
  preguntas: [
    {
      pregunta: "Olvidé mi contraseña, ¿qué hago?",
      respuesta: "En la pantalla de ingreso pulsa «¿Olvidaste tu contraseña?», escribe tu correo y pulsa «Enviar código». Si el correo existe, te llega un código; escríbelo junto con tu nueva contraseña y pulsa «Guardar contraseña».",
    },
    {
      pregunta: "Me invitaron al sistema, ¿cómo entro la primera vez?",
      respuesta: "Te llega un correo con un código. En la pantalla de ingreso entra a «¿Olvidaste tu contraseña?» y usa «Ya tengo un código» para escribir tu correo, el código de la invitación y tu contraseña. Si pides un código nuevo, el de la invitación deja de servir.",
    },
    {
      pregunta: "Cambié o perdí mi celular y no tengo el código del segundo factor.",
      respuesta: "Al ingresar, pulsa «¿No tienes tu celular? Usa un código de recuperación» y escribe uno de tus códigos guardados. Si no los tienes, pide a un administrador que reinicie tu segundo factor desde Seguridad → Ficha del usuario; lo activarás de nuevo en tu siguiente ingreso.",
    },
    {
      pregunta: "Mi cuenta está bloqueada, ¿por qué?",
      respuesta: "Puede bloquearse tras varios intentos fallidos seguidos, o porque un administrador la bloqueó. Un administrador puede desbloquearla desde Seguridad → Ficha del usuario.",
    },
    {
      pregunta: "¿Por qué no veo algunas marcas, locales o pantallas?",
      respuesta: "Porque tu rol y tu alcance definen lo que ves. Si necesitas más acceso, pídelo a un administrador: él ajusta tu rol o tus marcas y locales en tu ficha de usuario.",
    },
  ],
};
