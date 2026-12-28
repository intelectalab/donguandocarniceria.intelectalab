// Ayuda de la consola de la plataforma (la usa el equipo de Intelectalab, no las empresas). Clave = ruta exacta de la pantalla.
// Describe lo que cada pantalla muestra y hace hoy, siguiendo a la API cuando no coincide con la pantalla.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla, DudaAyuda } from "../tipos";
import { pantallasConsola2 } from "./consola-2";

export const RESUMEN_CONSOLA =
  "La consola es el panel de Intelectalab para operar GestionCarnica: ver y atender a las empresas clientes (suscripciones, registros, tickets y accesos de soporte), cobrarles el servicio, vigilar la salud de la plataforma y administrar planes, parámetros, respaldos y al propio personal. Ve totales y estados de cada empresa, nunca sus datos de negocio, salvo con un acceso de soporte que la empresa apruebe.";

export const AYUDA_CONSOLA: Record<string, AyudaPantalla> = {
  "/consola": {
    queHaces:
      "Es la entrada de la consola. En «Lo que te espera» salen los reclamos por responder, los tickets sin primera respuesta, las empresas con pago vencido y los pedidos de demo, cada uno con un botón que lleva a su pantalla. Los reclamos solo los ve quien puede atenderlos. En «Cómo va el negocio» están las empresas activas, las que están en prueba, el ingreso al mes sin IGV, las pruebas que terminan en los próximos 7 días y si el sistema funciona. A la izquierda está el menú con tu nombre y tu rol arriba: Inicio, Métricas, Clientes y Atención van siempre a la vista, con el número de pendientes al lado, y los demás grupos (Cobranza y planes, Página web, Sistema y Configuración) se abren al tocarlos; el manual está abajo, junto a «Cerrar sesión»; la barra se puede plegar a íconos y lo recuerda el navegador. Arriba tienes el buscador de empresas y pantallas, el cambio de tema claro u oscuro y el menú de tu cuenta para cerrar sesión. La sesión de la consola es aparte de la de las empresas: dura mientras el navegador está abierto y se cierra sola tras un rato sin uso; al vencer vuelves al ingreso.",
    acciones: [
      { boton: "Menú lateral", hace: "Lleva a cada pantalla. Todas las cuentas ven todas las pantallas; lo que cambia según tu rol son los botones que aparecen dentro de cada una." },
      { boton: "«Buscar empresa…» (Ctrl K)", hace: "Encuentra una empresa por su nombre o RUC, desde 3 letras, y cualquier pantalla de la consola. Al elegirla, la abre." },
      { boton: "Botón de menú (tres rayas)", hace: "Pliega la barra a íconos o la despliega. En el celular la abre como panel." },
      { boton: "«Cambiar tema»", hace: "Pasa entre modo claro y oscuro en este navegador." },
      { boton: "«Cerrar sesión»", hace: "Cierra tu sesión de la consola y vuelve al ingreso. No toca nada de las empresas." },
    ],
    pasos: [
      "Entra con tu correo y tu contraseña, y con el código de tu app autenticadora si tienes activo el segundo factor.",
      "Mira «Lo que te espera» y pulsa el botón de lo más urgente.",
      "Usa el menú de la izquierda o el buscador para ir a las demás pantallas.",
      "Al terminar, pulsa «Cerrar sesión», sobre todo en equipos compartidos.",
    ],
    dudas: [
      { pregunta: "¿Por qué no veo algunos botones que ve mi compañero?", respuesta: "Porque dependen del rol. Administración de plataforma puede todo; cobranza, soporte nivel 1, soporte nivel 2 e ingeniería tienen cada uno lo suyo, y solo consulta ve todo sin cambiar nada. La lista exacta está en Usuarios de plataforma, en «Qué hace cada rol»." },
      { pregunta: "¿Por qué me sacó de la consola?", respuesta: "La sesión vence por tiempo sin uso y por duración máxima (se ajustan en Parámetros de plataforma), y también al cerrar el navegador. Vuelve a ingresar." },
    ],
    claves: ["inicio", "consola", "menú", "panel de plataforma", "cerrar sesión", "modo oscuro", "intelectalab"],
  },

  "/consola/metricas": {
    queHaces:
      "Ves cómo va el negocio del SaaS mes a mes. Eliges el mes arriba (en curso, congelado o sin datos). Las cifras: MRR (con el del inicio del mes), clientes activos, churn de clientes y de MRR, retención neta, ingreso promedio por cliente, prueba a pago, MRR en mora, tiempo de alta, tickets por cliente, primera respuesta (la mediana más lenta por prioridad), disponibilidad promedio de los componentes, resolución y horas de acceso de soporte. Debajo: gráficos de MRR y de clientes activos de los últimos 12 meses, el movimiento del MRR (inicio, clientes nuevos, expansión, contracción, cancelaciones y cierre), soporte por prioridad, disponibilidad por componente, uso por plan y lo facturado y cobrado del mes. Al final: «Volumen de la plataforma (mes en curso)» con pedidos, mensajes y usuarios activos por empresa (con buscador), «Métricas congeladas» con cada corrida guardada (filtro por corrida y buscador de indicador) y una tabla resumen por mes. El mes en curso se calcula en vivo; las empresas sin suscripción (el piloto) no cuentan como clientes; montos sin IGV.",
    acciones: [
      { boton: "Selector de mes", hace: "Cambia el mes que ves en todas las cifras y gráficos." },
      { boton: "«Congelar» / «Recalcular y congelar»", hace: "Guarda las métricas de un mes ya cerrado tal como están hoy. Si el mes ya estaba congelado, pide por qué lo recalculas y guarda otra corrida; la anterior queda en el historial (nada se borra). No se puede con el mes en curso. Lo hacen administración de plataforma y cobranza. El día 1 a las 3:00 se congela solo el mes que cerró." },
      { boton: "Buscadores de las tablas", hace: "Filtran el volumen por empresa y las métricas congeladas por nombre del indicador." },
    ],
    pasos: [
      "Elige el mes que quieres revisar.",
      "Lee las cifras de arriba y el movimiento del MRR para entender qué subió o bajó.",
      "Revisa soporte y disponibilidad para ver la calidad del servicio.",
      "Si un mes cerrado no se congeló o hubo que corregir datos, pulsa «Congelar» o «Recalcular y congelar» y escribe el motivo.",
    ],
    dudas: [
      { pregunta: "¿Por qué el tiempo de alta sale sin datos?", respuesta: "Se mide hasta el primer comprobante aceptado de cada empresa; mientras no haya, queda en blanco." },
      { pregunta: "Un mes congelado no muestra el movimiento del MRR, ¿qué hago?", respuesta: "Se congeló antes de que se guardara ese detalle. Recalcúlalo con «Recalcular y congelar» para verlo." },
    ],
    claves: ["mrr", "churn", "retención", "kpi", "indicadores", "ingresos recurrentes", "congelar métricas", "clientes activos"],
  },

  "/consola/empresas": {
    queHaces:
      "Ves a todas las empresas clientes de la plataforma, ordenadas por riesgo (la salud más baja primero). Arriba: clientes activos (activas y con deuda) de cuántas hay, MRR sin IGV con su promedio, en prueba, tickets abiertos, saludables, en riesgo, críticas y accesos de soporte vigentes; las tarjetas de salud filtran la lista y las de MRR, tickets y accesos llevan a su pantalla. La tabla muestra empresa (nombre corto, razón social y RUC), plan (o «Piloto»), estado de la suscripción con los días que lleva, MRR, uso de cada límite con su barra, uso máximo, salud de 0 a 100, tickets abiertos y fecha de alta. Hay buscador por nombre o RUC y filtros de salud, plan y estado. La salud suma actividad, cobro y soporte con los pesos de Parámetros de plataforma. La consola ve solo estos totales, nunca los pedidos ni los clientes de la empresa.",
    acciones: [
      { boton: "Buscar y filtros «Salud», «Plan» y «Estado»", hace: "Acotan la lista. «Estado» incluye «Sin suscripción» para las empresas piloto." },
      { boton: "«Recalcular salud»", hace: "Recalcula y guarda en ese momento la salud de todas las empresas (no solo de una). Lo pueden administración, cobranza, soporte nivel 2 e ingeniería. Cada mañana se guarda sola." },
      { boton: "«Nueva empresa»", hace: "Abre el alta de una empresa. Solo quien administra la plataforma." },
      { boton: "Clic en una fila", hace: "Abre la ficha de la empresa." },
    ],
    pasos: [
      "Mira las tarjetas de salud: pulsa «En riesgo» o «Críticas» para ver solo esas.",
      "Ordena o filtra por plan o estado si buscas un grupo concreto.",
      "Abre la ficha de la empresa que te preocupe para ver su suscripción, uso y tickets.",
      "Si necesitas cifras al día, pulsa «Recalcular salud».",
    ],
    dudas: [
      { pregunta: "¿Puedo ver los pedidos o clientes de una empresa desde aquí?", respuesta: "No. La consola solo ve totales y estados. Para revisar sus datos hay que pedir un acceso de soporte que la empresa debe aprobar." },
      { pregunta: "¿Qué es una empresa «Piloto»?", respuesta: "Una empresa sin suscripción (piloto o interna): no tiene límites, cobros ni bloqueos y no cuenta como cliente en las métricas." },
    ],
    claves: ["clientes", "empresas", "tenants", "lista de empresas", "salud de clientes", "riesgo", "uso de límites"],
  },

  "/consola/empresas/nueva": {
    queHaces:
      "Das de alta una empresa cliente desde la consola. El formulario tiene tres partes: «Empresa» (RUC de 11 dígitos con dígito verificador, razón social, nombre comercial, rubro, régimen tributario y domicilio fiscal, como figuran en SUNAT), «Plan y prueba gratuita» (eliges un plan publicado en tarjetas con su precio mensual más IGV, usuarios, marcas, locales y módulos, y los días de prueba, entre 1 y el tope de la plataforma) y «Administrador de la empresa» (nombre, correo, celular opcional, dominio propio opcional y su dirección en GestionCarnica, que sale del nombre comercial si no la escribes). Al crearla se generan la empresa con sus roles y permisos, se encienden los módulos del plan, se abre la suscripción de prueba y se invita al administrador, que entra como Gerencia. Su dirección (carnes-del-norte.gestioncarnica.com) se activa sola en unos minutos; mientras tanto entra por la general. Las marcas, locales y lo demás los registra la empresa con su asistente. Solo quien administra la plataforma ve el formulario.",
    acciones: [
      { boton: "Tarjetas de plan", hace: "Eligen el plan: define los módulos encendidos y los límites. Viene marcado el plan destacado." },
      { boton: "«Crear empresa»", hace: "Crea la empresa, su suscripción en prueba y la invitación. Un RUC solo puede tener una empresa en la plataforma; si el RUC, los días de prueba, el plan o el dominio no valen, el error sale junto al campo. Solo administración de plataforma; queda en la bitácora." },
      { boton: "Código de la invitación (copiar)", hace: "Tras crearla se muestra una sola vez el código para que el administrador cree su contraseña si el correo no le llega. Vence en 48 horas." },
      { boton: "«Cancelar»", hace: "Vuelve a la lista sin crear nada." },
    ],
    pasos: [
      "Escribe el RUC y los datos fiscales tal como figuran en SUNAT.",
      "Elige el rubro y el régimen tributario.",
      "Marca el plan y ajusta los días de prueba si hace falta.",
      "Completa el nombre y el correo del administrador de la empresa.",
      "Pulsa «Crear empresa» y copia el código de la invitación por si el correo no llega.",
    ],
    dudas: [
      { pregunta: "El administrador no recibió el correo, ¿qué hago?", respuesta: "Dale el código que se mostró al crear la empresa: en el ingreso del sistema elige «¿Olvidaste tu contraseña?», luego «Ya tengo un código», y lo usa con su correo. Vence en 48 horas y no se vuelve a mostrar." },
      { pregunta: "¿Puedo dar de alta una empresa sin prueba?", respuesta: "Desde aquí la prueba va de 1 al tope de días. Para una suscripción que empiece activa (0 días), usa «Nueva suscripción» en Suscripciones sobre una empresa piloto." },
    ],
    claves: ["nueva empresa", "alta de empresa", "crear cliente", "ruc", "invitar administrador", "prueba gratuita"],
  },

  "/consola/empresas/ficha": {
    queHaces:
      "Ves todo lo que la consola sabe de una empresa. Arriba: su nombre, el estado de la suscripción (o «Sin suscripción · piloto») y, si está cortada, «Acceso suspendido». Las cifras muestran plan (con descuento si tiene), estado con días en él, MRR sin IGV, salud, tickets abiertos y accesos de soporte vigentes; las tres últimas abren su pestaña. Si está en solo lectura o suspendida, ves el aviso que lee el cliente con el motivo. Pestañas: «Suscripción» (datos de la empresa, contacto del alta, dominio, último ingreso de sus usuarios, datos de la suscripción con sus acciones e historial), «Uso» (cada límite del plan con su barra, volumen del mes y módulos encendidos), «Salud» (puntaje por partes con su peso y evolución de 90 días), «Comprobantes del SaaS» (lo que Intelectalab le facturó, con mora), «Tickets», «Incidentes» que la afectaron, «Accesos de soporte» (pedidos y la bitácora de lo que hizo el soporte dentro de la empresa, con filtro por acción y buscador) y «Acciones de la consola» (todo lo que la consola cambió sobre ella, con buscador).",
    acciones: [
      { boton: "«Suspender o reactivar»", hace: "Lleva a la pantalla de cambio de estado con esta empresa elegida. Aparece si tiene suscripción no cancelada y tu rol es administración de plataforma o cobranza." },
      { boton: "«Entrar como supervisor»", hace: "Pide un acceso de soporte temporal para revisar los datos de la empresa: motivo, nivel, módulos, exportación y horas. Viene en solo lectura y sin exportar: queda vigente al pedirlo, dura 30 minutos y se entra desde Accesos de soporte (la empresa recibe el aviso y puede revocarlo; para más tiempo se vuelve a entrar); el resto lo aprueba o rechaza la empresa. Lo pueden administración, soporte nivel 1 y 2 e ingeniería; lectura y escritura solo administración, soporte nivel 2 e ingeniería." },
      { boton: "Botones de estado en «Suscripción» (Activar, Marcar con deuda, Pasar a solo lectura, Suspender, Cancelar)", hace: "Cambian el estado con motivo obligatorio y muestran antes qué pasa con la empresa. Suspender corta el ingreso de todos sus usuarios; solo lectura deja consultar, exportar y pagar pero no registrar; Cancelar es definitivo (queda en solo lectura con sus datos y no vuelve atrás). Avisa en la campana a sus administradores. Solo administración de plataforma y cobranza." },
      { boton: "«Extender prueba» y «Descuento»", hace: "Suman días a una prueba (sin pasar el tope total) o fijan el descuento pactado sobre la cuota (0 lo quita; baja el MRR). Piden motivo. Solo administración de plataforma y cobranza." },
      { boton: "«Guardar lectura de salud» (pestaña Salud)", hace: "Recalcula y guarda la salud; ojo: lo hace para todas las empresas, no solo para esta. Administración, cobranza, soporte nivel 2 e ingeniería." },
      { boton: "Clic en un ticket, incidente o acceso", hace: "Abre su detalle en la bandeja de tickets, en Incidentes o en Accesos de soporte." },
    ],
    pasos: [
      "Revisa las cifras de arriba y, si hay aviso de solo lectura o suspensión, el motivo.",
      "En «Suscripción», mira estado, prueba, descuento e historial.",
      "En «Uso», comprueba si está cerca de algún límite del plan.",
      "En «Tickets» y «Accesos de soporte», ve qué pidió y qué hizo el soporte en su sistema.",
      "Si hace falta, cambia el estado o pide un acceso de soporte con su motivo.",
    ],
    dudas: [
      { pregunta: "¿Qué diferencia hay entre solo lectura y suspendida?", respuesta: "En solo lectura sus usuarios entran, consultan, exportan y pagan, pero no registran pedidos, comprobantes, cobros ni movimientos. Suspendida: nadie de la empresa puede ingresar hasta que se reactive." },
      { pregunta: "¿Se puede deshacer una cancelación?", respuesta: "No. La suscripción cancelada es final: la empresa queda en solo lectura con sus datos. Para que vuelva a operar hay que crearle una suscripción nueva desde Suscripciones." },
    ],
    claves: ["ficha de empresa", "detalle del cliente", "suspender", "reactivar", "acceso de soporte", "historial de suscripción", "módulos encendidos"],
  },

  "/consola/empresas/estado": {
    queHaces:
      "Cambias el estado de la suscripción de una empresa y ves el historial de cambios de todas. A la izquierda, «Cambio de estado»: empresa (solo las que tienen suscripción no cancelada, con su estado), nuevo estado entre «Solo lectura», «Suspensión total» y «Reactivar» (solo los que se permiten desde su estado actual), tipo de motivo (pago o mora, uso prohibido, pedido del cliente u otro) y el motivo, que lo ve el cliente (5 a 300 caracteres). A la derecha, «Efecto»: estado actual, días en él, MRR, días de mora y deuda, lo que cambia para la empresa, la página que verá el cliente con tu motivo y a cuántos administradores se avisará. Abajo, «Cambios de estado de todas las empresas», lo más reciente primero, con buscador (empresa, motivo o quién) y filtros por empresa, estado al que pasó y tipo de motivo; al pulsar una empresa se elige arriba.",
    acciones: [
      { boton: "«Aplicar cambio»", hace: "Cambia el estado al instante. Suspensión total corta el ingreso de todos los usuarios de la empresa; solo lectura los deja consultar, exportar y pagar sin registrar nada; reactivar le devuelve la operación normal. Avisa en la campana a sus administradores y queda en el historial de la suscripción y en la bitácora. Solo administración de plataforma y cobranza; los demás ven la pantalla sin poder aplicar." },
      { boton: "Filtros y buscador del historial", hace: "Buscan en el historial en el servidor por empresa, estado destino y tipo de motivo." },
    ],
    pasos: [
      "Elige la empresa.",
      "Elige el nuevo estado y lee el efecto y la página que verá el cliente.",
      "Elige el tipo de motivo y escribe el motivo como debe leerlo el cliente.",
      "Pulsa «Aplicar cambio»: vuelves a la ficha de la empresa.",
    ],
    dudas: [
      { pregunta: "¿Por qué no aparece «Cancelar» aquí?", respuesta: "Esta pantalla solo ofrece solo lectura, suspensión y reactivar. La cancelación, que es definitiva, está entre los botones de estado de la suscripción (en la ficha de la empresa o en Suscripciones)." },
      { pregunta: "¿El proceso de mora puede cambiar el estado sin que nadie lo haga?", respuesta: "Sí. La tarea diaria de mora pasa a con deuda, solo lectura y suspendida según los días de atraso; esos cambios figuran en el historial con «Sistema» como autor." },
    ],
    claves: ["suspender empresa", "reactivar empresa", "solo lectura", "cambio de estado", "corte de servicio", "bloquear cliente"],
  },

  "/consola/suscripciones": {
    queHaces:
      "Ves la suscripción de cada empresa cliente. Arriba: MRR (activas y con deuda, sin IGV), empresas con suscripción vigente más las piloto, y una tarjeta por estado (en prueba, activa, con deuda, solo lectura y suspendida) que filtra la lista al pulsarla. La tabla muestra empresa y RUC, plan con su versión, estado, días en el estado, fin de la prueba, MRR con el descuento, usuarios usados de su límite y el uso más alto respecto de su límite; se puede ordenar y filtrar por estado (incluye «Piloto»). Al abrir una fila ves el detalle: precio, período, prueba, MRR, deuda, tarjeta guardada, cliente desde, uso de cada límite del plan (si bloquea o solo avisa), las acciones y el historial.",
    acciones: [
      { boton: "«Nueva suscripción»", hace: "Crea una suscripción para una empresa piloto o con la suscripción cancelada (una vigente por empresa): plan publicado, días de prueba (0 empieza activa) y motivo. Una piloto deja de serlo: sus módulos pasan a ser los del plan, con límites y cobros. Solo administración de plataforma y cobranza. También se abre al pulsar una fila piloto." },
      { boton: "Botones de estado en el detalle", hace: "Activar, marcar con deuda, pasar a solo lectura, suspender o cancelar, con motivo y el efecto explicado antes. Cancelar no se deshace. Avisan a los administradores de la empresa. Solo administración de plataforma y cobranza." },
      { boton: "«Extender prueba»", hace: "Solo en prueba: suma días sin pasar el tope total de la plataforma. Pide motivo. Administración y cobranza." },
      { boton: "«Descuento»", hace: "Fija el porcentaje pactado sobre la cuota (0 lo quita) y baja el MRR. No en canceladas. Pide motivo. Administración y cobranza." },
      { boton: "«Ver la ficha de la empresa»", hace: "Abre la ficha completa de esa empresa." },
    ],
    pasos: [
      "Pulsa una tarjeta de estado para ver, por ejemplo, solo las que están con deuda.",
      "Abre la suscripción que te interesa.",
      "Revisa precio, deuda, uso de límites e historial.",
      "Si corresponde, extiende la prueba, pacta un descuento o cambia el estado escribiendo el motivo.",
    ],
    dudas: [
      { pregunta: "¿Cuántos días de prueba puedo dar?", respuesta: "Hasta el tope de la plataforma (Parámetros de plataforma), sumando todo lo ya dado. El campo de «Nueva suscripción» deja escribir hasta 90, pero el sistema rechaza lo que pase del tope." },
      { pregunta: "¿Por qué una empresa no aparece al crear una suscripción?", respuesta: "Solo se listan las piloto y las que tienen la suscripción cancelada. Si ya tiene una vigente, cambia su plan o su estado." },
    ],
    claves: ["suscripciones", "planes contratados", "prueba gratuita", "extender prueba", "descuento", "mrr por cliente", "nueva suscripción"],
  },

  "/consola/registros": {
    queHaces:
      "Sigues a las empresas que llegan por la página pública. Arriba: registros por verificar, empresas creadas, rechazados, vencidos, altas en curso, tiempo de alta (mediana hasta el primer comprobante aceptado) y demos por atender, más gráficos de registros por rubro y por origen. Tres pestañas: «Altas» (empresas con su lista de pasos de puesta en marcha: plan, avance con los pasos obligatorios hechos, días, pendientes y estado, con buscador y filtro de estado), «Registros» (quién se registró con su RUC: empresa, contacto, plan y rubro, estado con intentos fallidos del código, origen y estado en SUNAT, motivo de rechazo y fecha, con buscador y filtros de estado, rubro y origen) y «Pedidos de demo» (quién pidió una demo, rubro, interés, plan, fecha y si ya se atendió). Los registros sin verificar vencen solos a los días que fija la plataforma y liberan el RUC.",
    acciones: [
      { boton: "«Recordar pasos» (Altas)", hace: "Manda un aviso en la campana a la administración y gerencia de la empresa con los pasos que le faltan. Solo en altas en curso con pendientes. Lo pueden administración, soporte nivel 1 y 2 e ingeniería." },
      { boton: "«Rechazar» (Registros)", hace: "Rechaza un registro por verificar con motivo: ya no podrá activar su cuenta con ese código y el RUC queda libre para registrarse de nuevo. No se deshace. Solo quien administra la plataforma." },
      { boton: "«Atendido» / «Reabrir» (Pedidos de demo)", hace: "Marca el pedido como atendido con una nota opcional de lo coordinado, o lo devuelve a pendiente. Solo lo hace quien puede dar de alta empresas." },
      { boton: "«Ver la empresa»", hace: "En un registro con empresa creada, abre su ficha." },
    ],
    pasos: [
      "Empieza por «Pedidos de demo»: coordina por WhatsApp y marca «Atendido» con una nota.",
      "En «Registros», revisa los que siguen por verificar y rechaza los que no correspondan.",
      "En «Altas», mira las empresas atrasadas y usa «Recordar pasos» si se quedaron.",
      "Abre la ficha de la empresa si necesitas más contexto.",
    ],
    dudas: [
      { pregunta: "¿Qué pasa con un registro que nunca se verificó?", respuesta: "Vence solo pasados los días que fija la plataforma y su RUC queda libre. No hace falta rechazarlo." },
    ],
    claves: ["registros", "demos", "pedidos de demo", "altas", "onboarding", "página pública", "leads", "puesta en marcha"],
  },

  "/consola/tickets": {
    queHaces:
      "Atiendes los pedidos de ayuda de todas las empresas. Arriba: abiertos, sin primera respuesta, plazo vencido, sin asignar y mediana de la primera respuesta del mes, más los plazos por prioridad (urgente cuenta las 24 horas; el resto, el horario de soporte de lunes a sábado de 9 a 18) y a los cuántos días se cierra solo un ticket resuelto sin respuesta del cliente. La tabla muestra ticket (asunto, número, empresa y categoría), prioridad, estado con su plazo, quién lo atiende y cuándo se abrió y por quién. Urgentes y los que vencen antes van primero. Hay buscador (asunto, número o empresa) y filtros de estado (por defecto, los abiertos), prioridad, empresa y quién atiende. Al abrir uno ves sus datos, adjuntos y la conversación.",
    acciones: [
      { boton: "«Responder»", hace: "Envía la respuesta al cliente (le llega como aviso en la campana de su sistema) y deja el ticket como «Espera respuesta del cliente», «En proceso» o «Resuelto». Lo pueden administración, soporte nivel 1 y 2 e ingeniería; los demás solo leen." },
      { boton: "«Atiende» y «Tomarlo»", hace: "Asignan el ticket a una persona del equipo o a ti. Mismos roles que responder. No en tickets cerrados." },
      { boton: "«Causado por un incidente»", hace: "Vincula o desvincula el ticket con un incidente abierto o reciente. Mismos roles." },
      { boton: "«Entrar como supervisor»", hace: "Abre el acceso de soporte ya ligado a esta empresa y ticket: en solo lectura sin exportar entras de una vez por 30 minutos; con escritura o exportación queda pedido a la empresa. Administración, soporte nivel 1 y 2 e ingeniería." },
      { boton: "Descargar adjunto", hace: "Baja el archivo que adjuntó el cliente; la descarga queda en la bitácora de la consola." },
    ],
    pasos: [
      "Deja el filtro en «Por atender» y empieza por los urgentes y los de plazo vencido.",
      "Abre el ticket y pulsa «Tomarlo» para que se sepa que lo atiendes.",
      "Lee la conversación y los adjuntos; si necesitas ver sus datos, pide acceso a la empresa.",
      "Escribe la respuesta, elige cómo queda y pulsa «Responder».",
      "Si lo causó una caída, vincúlalo al incidente.",
    ],
    dudas: [
      { pregunta: "¿Por qué no puedo responder?", respuesta: "Tu rol solo consulta tickets. Responder y asignar lo hacen administración, soporte e ingeniería." },
    ],
    claves: ["tickets", "soporte", "mesa de ayuda", "responder cliente", "asignar ticket", "plazo de respuesta", "bandeja"],
  },

  "/consola/accesos": {
    queHaces:
      "Ves los accesos de soporte pedidos a las empresas. La consola no ve los datos de negocio de una empresa: para revisarlos se pide un acceso temporal: el de solo lectura sin exportar queda vigente al pedirlo (la empresa recibe el aviso y puede revocarlo); lectura y escritura, o con exportación, lo aprueba la empresa. Es personal y todo lo que se hace con él queda registrado en los dos lados. La tabla muestra empresa y motivo (con el ticket si lo hay), para quién es, alcance (solo lectura o lectura y escritura, si puede exportar y los módulos), estado (por aprobar, vigente con el tiempo que queda, rechazado, revocado, vencido, terminado por soporte o cancelado) y vencimiento. Filtros: estado (por defecto, por aprobar y vigentes) y empresa. Abajo se explica cómo funciona. Al abrir uno ves su detalle y la bitácora de lo que hizo el soporte.",
    acciones: [
      { boton: "«Entrar como supervisor»", hace: "Abre un acceso: empresa (solo activas), ticket opcional, motivo que verá la empresa, nivel, si necesitas exportar y los módulos. En solo lectura sin exportar se entra de una vez por 30 minutos; con escritura o exportación se indican las horas sugeridas (con tope de la plataforma) y queda pedido a la empresa. Módulos sin marcar = todos. Solo uno pendiente o vigente por persona y empresa. Lo pueden administración, soporte nivel 1 y 2 e ingeniería; lectura y escritura solo administración, soporte nivel 2 e ingeniería." },
      { boton: "«Entrar»", hace: "Con el acceso vigente, abre el sistema de la empresa en otra pestaña con tu usuario de soporte. Solo la persona del acceso; la sesión vence con el acceso. Cada consulta, cambio y exportación queda registrada y la empresa la ve." },
      { boton: "«Terminar»", hace: "Cierra un acceso vigente antes de que venza: se cierran las sesiones abiertas en la empresa y ya no se puede volver a entrar con él. No se deshace. Solo quien lo pidió o administración de plataforma." },
      { boton: "«Cancelar»", hace: "Retira un pedido que la empresa aún no aprueba. Solo quien lo pidió o administración de plataforma." },
    ],
    pasos: [
      "Pulsa «Entrar como supervisor», elige la empresa y, si lo hay, el ticket.",
      "Explica en el motivo qué vas a revisar y por qué; elige nivel y módulos (las horas solo si es con escritura o exportación).",
      "Si es de solo lectura sin exportar, pulsa «Entrar»: se abre su sistema en otra pestaña por 30 minutos y la empresa recibe el aviso. Si no, espera a que la empresa lo apruebe y entra con «Entrar» en la lista.",
      "Al terminar, pulsa «Terminar» para no dejar el acceso abierto.",
    ],
    dudas: [
      { pregunta: "¿Puedo usar el acceso que aprobaron a un compañero?", respuesta: "No. El acceso es personal: solo entra la persona a la que se otorgó." },
      { pregunta: "¿Cuánto dura un acceso?", respuesta: "El de solo lectura, las horas que pediste; el que aprueba la empresa, lo que ella decida (si no cambia la duración, las horas que pediste). Nunca más del tope de la plataforma. Al vencer, terminarse o revocarse, ya no se puede entrar." },
    ],
    claves: ["acceso de soporte", "entrar a la empresa", "acceso temporal", "permiso del cliente", "soporte remoto", "impersonar"],
  },

  "/consola/facturacion": {
    queHaces:
      "Facturas el servicio a las empresas. Arriba se ve con qué RUC factura Intelectalab y el IGV; si falta ese RUC, un aviso explica que todo queda en borrador. Cifras: por cobrar, vencido, emitido este mes y borradores. «Corrida del mes» muestra la vista previa del período elegido (empresa, tipo, plan, período, líneas, subtotal, IGV y total) sin grabar nada. Pestañas: «Comprobantes» (número o borrador, empresa y documento, emisión y vencimiento, período, subtotal, IGV, total con saldo, pago y estado ante el OSE; filtros de empresa, tipo, estado, pago y período), «Corridas hechas» (cada corrida con emitidos, borradores, cobrados, total, quién y notas) y «Series» (serie, tipo, RUC emisor, siguiente número, último emitido y estado; en tabla o tarjetas). La corrida arma un comprobante por suscripción activa, con deuda o en solo lectura; factura con RUC, boleta con DNI.",
    acciones: [
      { boton: "«Corrida del mes» / «Emitir … y cobrar» / «Armar … borradores»", hace: "Arma los comprobantes que falten del período, los emite con las series de Intelectalab y cobra a quienes tienen cobro automático. Sin RUC emisor solo arma borradores. Repetirla en el mismo período solo crea los que faltan. Solo el mes en curso, el anterior o el siguiente. Administración de plataforma y cobranza." },
      { boton: "«Emitir» (borrador)", hace: "Le da serie y correlativo y fecha de vencimiento. Emitido ya no cambia: se corrige con nota de crédito. Requiere el RUC emisor. Administración y cobranza." },
      { boton: "«Borrar borrador»", hace: "Elimina un comprobante en borrador. No se deshace; un emitido no se puede borrar. Administración y cobranza." },
      { boton: "«Cobrar ahora»", hace: "Cobra el saldo con el medio de pago guardado de la empresa por la pasarela. Si no tiene medio de pago o ya hay un cobro esperando, avisa. Administración y cobranza." },
      { boton: "«Nota de crédito»", hace: "Emite una nota por un monto con IGV que no pase lo que queda sin acreditar, con motivo. No se deshace. Administración y cobranza." },
      { boton: "«Descargar PDF» y «Ver XML»", hace: "Imprimen el comprobante o muestran una vista previa del XML sin firma (el firmado lo genera el OSE). Cualquier rol." },
    ],
    pasos: [
      "Revisa que esté registrado el RUC emisor (si no, pídelo en Parámetros de plataforma).",
      "En «Corrida del mes», elige el período y revisa la vista previa.",
      "Pulsa el botón de la corrida y confirma.",
      "Revisa en «Corridas hechas» lo emitido, lo cobrado y las notas.",
      "Corrige errores con una nota de crédito sobre el comprobante.",
    ],
    dudas: [
      { pregunta: "¿Puedo corregir un comprobante emitido?", respuesta: "No se edita ni se borra. Emite una nota de crédito por el monto a corregir y, si hace falta, factura de nuevo." },
      { pregunta: "¿Por qué un plan no aparece en la corrida?", respuesta: "Solo se facturan suscripciones activas, con deuda o en solo lectura, y planes con precio aprobado. Las que están en prueba, suspendidas o canceladas no entran." },
    ],
    claves: ["facturación", "corrida mensual", "comprobantes", "factura", "boleta", "nota de crédito", "series", "cobro del saas"],
  },

  "/consola/cobros": {
    queHaces:
      "Sigues los cobros a las empresas y los concilias con lo que abona la pasarela. Cada cobro va con el medio de pago guardado de la empresa (solo su token) y su resultado llega por el aviso firmado de la pasarela; uno repetido o sin firma válida no tiene efecto. Cifras: cobros aprobados con su monto, rechazados, por conciliar con su monto y avisos repetidos descartados. Pestañas: «Cobros» (fecha, empresa, comprobante, intento, origen, monto, resultado, motivo del rechazo, pasarela, tarjeta y referencia, y si está conciliado; filtros de empresa, resultado y conciliación) con la tabla «Conciliación con el abono de la pasarela» por día (cobros, bruto, comisión estimada, abono esperado, fecha de abono y estado), «Avisos de la pasarela» (firma, resultado, fecha y el aviso crudo) y «Abonos» (referencia, fecha, cobrado, abonado y comisión). Al abrir un cobro ves su detalle completo y los avisos que llegaron de él.",
    acciones: [
      { boton: "Marcar cobros y «Conciliar con un abono» / «Conciliar abono»", hace: "Junta cobros aprobados sin conciliar con un abono de la pasarela: referencia, fecha y monto abonado (no mayor que lo cobrado); la diferencia queda como comisión. Una referencia no se repite. Administración de plataforma y cobranza." },
      { boton: "«Ver aviso»", hace: "Muestra el aviso crudo que mandó la pasarela." },
      { boton: "«Reenviar el mismo aviso»", hace: "Solo con la pasarela de prueba y en cobros confirmados: reenvía el aviso para comprobar que uno repetido no vuelve a cobrar ni cambia nada. Administración y cobranza." },
    ],
    pasos: [
      "Revisa los rechazados y su motivo para avisar a la empresa o reintentar desde Mora.",
      "Cuando llegue el abono de la pasarela, ubica el día en la tabla de conciliación.",
      "Pulsa «Conciliar abono», escribe la referencia, la fecha y el monto abonado.",
      "Comprueba en «Abonos» la comisión resultante.",
    ],
    dudas: [
      { pregunta: "¿La comisión que se ve es la real?", respuesta: "En la tabla por día es estimada. La real queda al registrar el abono: es la diferencia entre lo cobrado y lo abonado." },
    ],
    claves: ["cobros", "pasarela", "conciliación", "abonos", "webhook", "pagos de clientes", "comisión"],
  },

  "/consola/mora": {
    queHaces:
      "Ves a las empresas que deben y qué les va a pasar. Un comprobante vencido deja a la empresa con deuda (sigue operando); se reintenta el cobro en los días fijados (1, 3 y 5 por defecto); a los días de gracia pasa a solo lectura y, tras otro plazo, a suspendida. El pago confirmado la devuelve a activa en el momento; una prórroga pospone esos pasos. Cifras: en mora, deuda vencida, en solo lectura y suspendidas. «Proceso diario de mora» muestra el resultado de la última ejecución (corre sola cada día a las 6:20, hora de Lima). La tabla muestra empresa con su medio de pago, plan, estado, comprobante (y cuántos más), deuda, días de mora con el vencimiento, próximo reintento y el paso previsto (prórroga, fecha de solo lectura o de suspensión, y la última acción). Al abrir una fila ves el detalle de la suscripción con sus acciones.",
    acciones: [
      { boton: "«Ejecutar reintentos y cambios de estado»", hace: "Corre ahora el proceso diario: aplica cancelaciones y bajadas de plan que llegaron a su fecha, vence pruebas, hace los reintentos de cobro y pasa a con deuda, solo lectura o suspendida a las empresas que correspondan. Afecta de verdad a los clientes. Administración de plataforma y cobranza." },
      { boton: "«Cobrar»", hace: "Cobra ya el comprobante pendiente más antiguo con el medio de pago guardado (solo si tiene uno). Si se aprueba, la empresa vuelve a operar. Administración y cobranza." },
      { boton: "«Recordar»", hace: "Avisa en la campana a la empresa cuánto debe y cuándo vence. Administración y cobranza." },
      { boton: "«Prórroga»", hace: "Pospone el paso a solo lectura o suspensión hasta una fecha (de hoy al máximo de días de la plataforma), con motivo. No cambia el estado actual. Administración y cobranza." },
    ],
    pasos: [
      "Ordena por días de mora o deuda para ver lo más urgente.",
      "Abre la fila para ver la suscripción y su historial.",
      "Manda un «Recordar» o pulsa «Cobrar» si tiene medio de pago.",
      "Si la empresa pidió tiempo, dale una «Prórroga» con el motivo.",
      "Tras corregir un pago, puedes ejecutar el proceso a mano para que se apliquen los cambios hoy.",
    ],
    dudas: [
      { pregunta: "¿La prórroga reactiva a una empresa en solo lectura?", respuesta: "No. Solo pospone los próximos pasos. Para reactivarla, cambia el estado o cobra la deuda." },
    ],
    claves: ["mora", "deuda", "morosos", "reintento de cobro", "prórroga", "recordatorio de pago", "dunning"],
  },

  ...pantallasConsola2,
};

export const PREGUNTAS_CONSOLA: DudaAyuda[] = [
  {
    pregunta: "¿Qué es el ayudante del botón redondo de abajo?",
    respuesta: "Un ayudante al que le preguntas con tus palabras por tickets abiertos, pruebas por vencer, empresas en mora o en riesgo, facturas por cobrar, accesos de soporte, incidentes o los datos de una empresa, y también cómo hacer algo en la consola. Se abre con Alt + K. Solo consulta datos de control, como el resto de la consola, y no guarda tus preguntas.",
  },
  {
    pregunta: "¿Quién puede hacer qué en la consola?",
    respuesta:
      "Depende del rol. Administración de plataforma puede todo y es la única que crea usuarios de la consola, cambia parámetros, da de alta empresas, rechaza registros, importa catálogos, escribe el blog y descarga respaldos. Cobranza cambia estados de suscripción, planes, pruebas, descuentos, factura, cobra, maneja la mora y congela métricas. Soporte nivel 1 responde tickets y pide accesos de solo lectura; soporte nivel 2 además pide lectura y escritura y edita el manual. Ingeniería registra la salud, maneja incidentes, anuncios, respaldos y mantenimiento. Solo consulta ve todo sin cambiar nada.",
  },
  {
    pregunta: "¿Qué acciones de la consola afectan directamente a una empresa cliente?",
    respuesta:
      "Cambiar el estado de su suscripción (suspender corta el ingreso de todos sus usuarios; solo lectura les impide registrar; cancelar es definitivo), el proceso de mora ejecutado a mano, cobrar, emitir comprobantes y notas de crédito, extender la prueba o fijar un descuento, crearle una suscripción (una piloto pasa a tener límites y cobros), entrar con un acceso de soporte, publicar anuncios o avisos de incidente, y editar el manual que leen todas. Todo queda en la bitácora de la consola.",
  },
  {
    pregunta: "¿Qué no se puede deshacer?",
    respuesta:
      "Cancelar una suscripción, rechazar un registro, emitir un comprobante o una nota de crédito, borrar un borrador (de comprobante, plan o artículo), terminar un acceso de soporte, publicar una versión de plan (la anterior se retira), retirar un plan o complemento, importar un catálogo global, descartar un trabajo fallido y dar de baja a un usuario de la consola (se puede reactivar, pero sus sesiones ya se cerraron). Suspender sí se revierte reactivando.",
  },
  {
    pregunta: "¿La consola puede ver los datos de negocio de las empresas?",
    respuesta:
      "No. Ve suscripción, uso, salud, tickets y comprobantes del SaaS. Para ver pedidos, clientes u otros datos hay que pedir un acceso de soporte: el de solo lectura sin exportar queda vigente al pedirlo y la empresa recibe el aviso; el resto lo aprueba la empresa. Es personal, temporal y todo lo que se hace con él queda en una bitácora que ven la empresa y la consola.",
  },
  {
    pregunta: "¿Dónde veo quién hizo un cambio?",
    respuesta:
      "En la Bitácora de la consola: toda acción con quién, empresa, motivo, IP y detalle. Nadie la puede cambiar ni borrar. Cada empresa tiene además su pestaña «Acciones de la consola» en su ficha.",
  },
  {
    pregunta: "¿Cómo se entra a la consola y qué pasa si pierdo el celular?",
    respuesta:
      "Con correo y contraseña y, si tienes activo el segundo factor, el código de la app autenticadora. Se desactiva o se vuelve a activar en Usuarios de plataforma. Si pierdes el celular, pide a otro administrador de plataforma que lo desactive o lo reinicie: al reiniciarlo vuelves a invitado y te llega un código para configurarlo de nuevo.",
  },
];
