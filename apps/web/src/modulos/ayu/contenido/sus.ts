// Ayuda del módulo Planes y suscripciones (lo que ve la empresa en «Mi suscripción»). Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaSus: AyudaModulo = {
  modulo: "SUS",
  resumen:
    "Aquí ves y manejas tu contrato con GestionCarnica: el plan y lo que usas de él, los complementos, los comprobantes que te emite GestionCarnica, tu tarjeta y la cancelación. El cobro mensual y los reintentos los hace el sistema solo; tú solo pagas a mano un comprobante pendiente si quieres.",
  pantallas: {
    "SUS-01": {
      queHaces:
        "Ves el resumen de tu suscripción en la pestaña «Plan y uso». Arriba tienes cuatro cifras: el plan con su versión y la cuota al mes más IGV, el estado (En prueba, Activa, Con deuda, Solo lectura, Suspendida o Cancelada) y desde cuándo, los días que quedan de prueba (o el período actual con la fecha del próximo cobro) y la deuda vencida. Debajo, la ficha del plan con su descripción, lo que significa tu estado, la cuota con su descuento, la fecha de fin de la prueba o del próximo cobro, desde cuándo eres cliente y la tarjeta registrada. A la derecha, una barra por cada límite (usuarios, empresas, locales, marcas, pedidos del mes, números de WhatsApp, minutos de telefonía, llamadas de la API y almacenamiento) con lo usado, el límite, el porcentaje, si «Bloquea» o «Solo avisa» y lo que suman los complementos. Más abajo están los complementos contratados con su precio al mes, los módulos que tienes encendidos (marcados como Núcleo, Del plan o Complemento) y una tabla con los usuarios, marcas y locales de los últimos 12 meses. Si hay un cambio de plan programado, una deuda o una cancelación pedida, aparece un aviso arriba. Si tu empresa opera sin suscripción (piloto), solo ves lo que usa de cada límite y qué planes le alcanzarían.",
      acciones: [
        { boton: "Pestañas «Plan y uso», «Cambiar de plan», «Complementos», «Comprobantes», «Medio de pago» y «Cancelar»", hace: "Cambian lo que ves. «Cambiar de plan» y «Complementos» no aparecen si la suscripción ya está cancelada. «Comprobantes», «Medio de pago» y «Cancelar» solo aparecen si tu rol puede ver los comprobantes, manejar el medio de pago o cancelar." },
        { boton: "«Pagar ahora»", hace: "Aparece en el aviso de deuda si tu rol maneja el medio de pago. Te lleva a «Comprobantes» para pagar el pendiente." },
        { boton: "«Ver el detalle del uso»", hace: "Abre Uso del plan, con cada límite en detalle y su historial." },
      ],
      pasos: [
        "Abre Mi suscripción y quédate en «Plan y uso».",
        "Revisa el estado y la fecha del próximo cobro o del fin de la prueba.",
        "Mira las barras de uso: en amarillo vas por el 80 % y en rojo llegaste al límite.",
        "Si tienes deuda, pulsa «Pagar ahora».",
        "Si te falta espacio, ve a «Cambiar de plan» o a «Complementos».",
      ],
      dudas: [
        { pregunta: "¿Qué pasa cuando llego a un límite?", respuesta: "Si el límite «Bloquea», el sistema no deja agregar otro (por ejemplo, otro usuario o local) hasta que cambies de plan o contrates más. Si «Solo avisa» (pedidos del mes y almacenamiento), sigues operando y se avisa a la administración al 80 % y al 100 %, una vez por mes." },
        { pregunta: "¿Qué significa «piloto»?", respuesta: "Que tu empresa opera sin suscripción: no tiene plan, límites, cobros ni mora. Solo ves lo que usa." },
      ],
      claves: ["mi plan", "suscripción", "estado de la cuenta", "límites", "prueba gratuita", "próximo cobro", "módulos contratados"],
    },
    "SUS-02": {
      queHaces:
        "Comparas los planes publicados de GestionCarnica y cambias el tuyo. Cada tarjeta muestra el nombre y la versión del plan, su descripción, el precio al mes más IGV, sus límites (con «(avisa)» en los que solo avisan, «Sin límite» o «No incluido»), sus puntos fuertes y la lista de módulos que trae. Tu plan actual lleva la etiqueta «Tu plan» y el sugerido, «Recomendado». En los planes más caros ves cuánto pagarías hoy por la diferencia de los días que quedan del mes; en los más baratos, si tu uso actual no entra, ves en rojo qué límite te pasas. Los precios se muestran sin IGV y pueden cambiar antes de su versión final.",
      acciones: [
        { boton: "«Subir a este plan»", hace: "El cambio es inmediato y los módulos del plan nuevo se encienden al momento. Se emite un comprobante aparte por la diferencia de los días que quedan del mes y, si tienes cobro automático, el sistema lo cobra solo a tu tarjeta. En prueba el cambio es inmediato y sin cobro. Solo con permiso para cambiar el plan." },
        { boton: "«Bajar a este plan»", hace: "Se programa para el primer día del mes siguiente; hasta entonces sigues con tu plan. Está apagado si tu uso actual no entra en ese plan (por ejemplo, tienes más locales de los que permite). En prueba el cambio es inmediato." },
        { boton: "«Quedarme en mi plan»", hace: "Aparece si tienes una bajada programada y la deshace." },
      ],
      pasos: [
        "Abre Mi suscripción y entra a «Cambiar de plan».",
        "Compara precios, límites y módulos de cada plan.",
        "Si vas a subir, revisa cuánto pagarías hoy por los días que quedan.",
        "Pulsa «Subir a este plan» o «Bajar a este plan» y confirma.",
        "Si te arrepientes de una bajada, pulsa «Quedarme en mi plan» antes de fin de mes.",
      ],
      dudas: [
        { pregunta: "¿Por qué no puedo bajar de plan?", respuesta: "Porque usas más de lo que permite el plan más barato. La tarjeta te dice qué límite te pasas; reduce ese uso (por ejemplo, desactiva usuarios o locales) y vuelve a intentarlo." },
        { pregunta: "¿Cuánto me cobran al subir?", respuesta: "La diferencia entre la cuota nueva y la actual por los días que quedan del mes, más IGV, en un comprobante aparte. El mes siguiente ya se cobra la cuota completa del plan nuevo." },
      ],
      claves: ["cambiar plan", "subir de plan", "bajar de plan", "comparar planes", "prorrateo", "mejorar plan", "precios"],
    },
    "SUS-03": {
      queHaces:
        "Contratas o quitas complementos: unos encienden un módulo que tu plan no trae (por ejemplo telefonía, contabilidad o consignación) y otros suben un límite (más números de WhatsApp, minutos, usuarios, marcas, locales, pedidos o llamadas de la API). La tabla muestra cada complemento con su descripción, qué hace, su precio por unidad al mes, si lo tienes contratado (y cuántos) o si ya viene «En tu plan», y su efecto actual. Si un módulo necesita otro que no tienes, ves «Necesita…». Los complementos se cobran desde el siguiente comprobante, por mes y sin IGV.",
      acciones: [
        { boton: "Buscador y filtro «Tipo»", hace: "Buscan por nombre o descripción y filtran por «Encienden un módulo», «Suben un límite» o «Contratados»." },
        { boton: "«Contratar» / «Más»", hace: "Un módulo se enciende al instante. Para un límite se abre una ventana para elegir la cantidad (de 1 a 50) con el precio al mes. No aparece si ya viene en tu plan o si le falta un módulo que necesita. Solo con permiso para cambiar el plan." },
        { boton: "«Quitar» / «Quitar uno»", hace: "Pide confirmar. No deja quitarlo si tu uso quedaría por encima del límite o si otro módulo encendido lo necesita." },
      ],
      pasos: [
        "Abre Mi suscripción y entra a «Complementos».",
        "Busca el complemento o filtra por tipo.",
        "Revisa qué hace y su efecto actual.",
        "Pulsa «Contratar» y, si es un límite, elige la cantidad.",
        "Confirma: se cobra desde tu próximo comprobante.",
      ],
      dudas: [
        { pregunta: "¿Se cobra el mes completo si contrato a mitad de mes?", respuesta: "El complemento se suma desde el siguiente comprobante mensual, por mes completo y sin cobro por los días que quedan del mes actual." },
        { pregunta: "¿Por qué no me deja quitar un complemento?", respuesta: "Porque usas más de lo que quedaría sin él (por ejemplo, tienes 5 números y quedarías con 3) o porque otro módulo encendido lo necesita. Primero baja tu uso o quita el que depende de él." },
      ],
      claves: ["complementos", "adicionales", "contratar módulo", "más usuarios", "más números de WhatsApp", "minutos de telefonía", "subir límite"],
    },
    "SUS-04": {
      queHaces:
        "Ves cuánto usa tu empresa de cada límite del plan. Arriba tienes cuatro cifras: el límite más usado con su porcentaje, los avisos (al 80 % y al 100 %, una vez por mes y límite), cuántos avisos se enviaron este mes a la administración y la regla del exceso de pedidos (cuánto puedes pasarte del límite). La tabla muestra cada límite con lo usado, lo que trae el plan, lo que suman los complementos, el límite efectivo («Sin límite» o «No incluido» cuando corresponde), si «Bloquea» o «Solo avisa», una barra de uso en color y los avisos del mes. Abajo, un gráfico de los últimos 12 meses por límite, con la línea del aviso y la del límite. Si tu empresa opera sin suscripción (piloto), ves el uso pero no tiene límites.",
      acciones: [
        { boton: "Buscador y filtro «Tipo»", hace: "Buscan un límite por nombre y filtran por «Bloquea» o «Solo avisa»." },
        { boton: "Pestañas del gráfico", hace: "Cambian el límite que ves en el gráfico de 12 meses (por ejemplo, pedidos del mes o usuarios)." },
        { boton: "«Cambia de plan» / «contrata un complemento»", hace: "Enlaces al pie de la tabla que te llevan a esas pestañas de Mi suscripción." },
      ],
      pasos: [
        "Abre Uso del plan.",
        "Mira el límite más usado en la primera cifra.",
        "Filtra por «Bloquea» para ver los que pueden frenarte.",
        "Elige un límite en el gráfico para ver cómo creció en el año.",
        "Si estás cerca del 100 %, cambia de plan o contrata un complemento.",
      ],
      dudas: [
        { pregunta: "¿Qué diferencia hay entre «Bloquea» y «Solo avisa»?", respuesta: "Un límite que bloquea no deja agregar más al llegar al 100 %. Uno que solo avisa manda el aviso a la administración, pero puedes seguir operando." },
      ],
      claves: ["uso del plan", "consumo", "cuánto uso", "límites del plan", "historial de uso", "pedidos del mes", "almacenamiento"],
    },
    "SUS-05": {
      queHaces:
        "Ves los comprobantes que te emite GestionCarnica por tu suscripción. Arriba tienes cuatro cifras: lo que falta pagar, los días de mora desde el vencimiento más antiguo, lo pagado en el año y el costo del sistema por pedido (la cuota del mes sin IGV entre los pedidos entregados este mes). La tabla muestra cada comprobante con su número, tipo (factura, boleta o nota de crédito), período, importe, fecha de emisión, vencimiento (en rojo si venció), estado del pago y estado ante SUNAT. Al abrir uno ves quién lo emite y a nombre de quién, sus fechas, el detalle de conceptos con IGV y los intentos de cobro con su resultado, motivo y referencia.",
      acciones: [
        { boton: "Buscador y filtro «Estado»", hace: "Buscan por número o período y filtran por «Por cobrar», «Vencidos», «Pagados» o «Notas de crédito»." },
        { boton: "«Pagar» / «Pagar S/ …»", hace: "Pide confirmar y cobra en ese momento el saldo del comprobante a tu tarjeta registrada. Si la pasarela no aprueba, ves el motivo y el intento queda en el detalle. Solo con permiso para manejar el medio de pago y si tienes una tarjeta registrada; no deja pagar si ya hay un cobro esperando respuesta." },
        { boton: "«Imprimir o guardar en PDF»", hace: "Abre la versión impresa del comprobante para imprimirla o guardarla como PDF." },
        { boton: "Clic en un comprobante", hace: "Abre su detalle con conceptos e intentos de cobro." },
      ],
      pasos: [
        "Abre Mi suscripción y entra a «Comprobantes».",
        "Filtra por «Vencidos» o «Por cobrar» para ver lo pendiente.",
        "Abre el comprobante y revisa sus conceptos.",
        "Pulsa «Pagar» y confirma.",
        "Si no se aprueba, revisa el motivo y actualiza tu tarjeta en «Medio de pago».",
      ],
      dudas: [
        { pregunta: "¿Tengo que pagar a mano cada mes?", respuesta: "No, si tienes el cobro automático activo: el primer día de cada mes el sistema emite el comprobante y lo cobra solo a tu tarjeta, y si falla lo reintenta los días 1, 3 y 5 de mora. Pagar a mano sirve cuando no tienes cobro automático o un cobro falló." },
        { pregunta: "¿Dónde está el XML?", respuesta: "Por ahora solo está la versión impresa. El XML estará disponible cuando GestionCarnica envíe sus comprobantes al OSE." },
      ],
      claves: ["comprobantes de GestionCarnica", "facturas del sistema", "pagar mensualidad", "deuda", "recibo", "pago vencido", "nota de crédito"],
    },
    "SUS-06": {
      queHaces:
        "Registras la tarjeta con la que se pagan tus comprobantes y a nombre de quién salen. Si ya hay una, ves su marca y sus 4 últimos dígitos, el vencimiento, la pasarela, el cliente y el inicio del código de la tarjeta en la pasarela, y si el cobro es automático. La tarjeta se convierte en un código en la pasarela: GestionCarnica nunca guarda el número completo ni el código de seguridad. Hoy está conectada la pasarela de prueba. Abajo está «Datos del comprobante»: RUC para factura o DNI para boleta y la razón social o nombre; si no los cambias, salen con el RUC y la razón social de tu empresa.",
      acciones: [
        { boton: "«Guardar tarjeta»", hace: "Pide número, nombre, vencimiento (MM/AA), código de seguridad, correo para los comprobantes y si quieres el cobro automático. Revisa que el número sea válido y no deja guardar una tarjeta vencida. La tarjeta nueva reemplaza a la anterior. Solo con permiso para manejar el medio de pago y con una suscripción no cancelada." },
        { boton: "«Cambiar tarjeta»", hace: "Muestra el formulario para registrar otra tarjeta." },
        { boton: "«Guardar preferencias»", hace: "Cambia el cobro automático (sí o no) y el correo para los comprobantes sin tocar la tarjeta." },
        { boton: "«Guardar datos del comprobante»", hace: "Guarda RUC (11 dígitos válidos) o DNI (8 dígitos) y el nombre. Se usan desde el próximo comprobante." },
      ],
      pasos: [
        "Abre Mi suscripción y entra a «Medio de pago».",
        "Escribe los datos de la tarjeta y el correo para los comprobantes.",
        "Deja marcado «Cobrar automáticamente cada mes» si quieres que se cobre solo.",
        "Pulsa «Guardar tarjeta».",
        "Revisa «Datos del comprobante» y cámbialos si quieres otro RUC o una boleta.",
      ],
      dudas: [
        { pregunta: "¿Qué pasa si apago el cobro automático?", respuesta: "El sistema sigue emitiendo el comprobante cada mes, pero no lo cobra ni lo reintenta: tienes que pagarlo tú en «Comprobantes» antes del vencimiento para no entrar en mora." },
        { pregunta: "¿Qué pasa si termina mi prueba sin tarjeta?", respuesta: "La empresa pasa a solo lectura hasta que registres una tarjeta y pagues. Con tarjeta registrada pasa a activa sola." },
      ],
      claves: ["tarjeta", "medio de pago", "cobro automático", "cambiar tarjeta", "datos de facturación", "RUC del comprobante", "correo de facturación"],
    },
    "SUS-07": {
      queHaces:
        "Pides cancelar tu suscripción. Ves un resumen con el plan, la fecha efectiva (el primer día del mes siguiente, o el fin de la prueba si estás en prueba), hasta cuándo tus datos quedan en solo lectura y qué pasa después (se borran y queda constancia en la bitácora de GestionCarnica). Un aviso te recuerda exportar tus datos (pedidos, clientes, comprobantes y kárdex) durante los días de conservación. El formulario pide el motivo, qué tan probable es que vuelvas (de 1 a 5) y un comentario opcional. Si ya pediste cancelar, ves la fecha programada y el motivo.",
      acciones: [
        { boton: "«Ir a la exportación»", hace: "Abre Exportación completa para descargar tus datos antes de cancelar." },
        { boton: "«Programar cancelación»", hace: "Pide confirmar. No cancela en el momento: sigues operando normal hasta la fecha efectiva y ese día el sistema la cancela solo. Exige motivo y la nota de 1 a 5. Solo con permiso para cancelar la suscripción." },
        { boton: "«Mantener mi suscripción»", hace: "Deshace la cancelación programada antes de su fecha." },
      ],
      pasos: [
        "Abre Mi suscripción y entra a «Cancelar».",
        "Pulsa «Ir a la exportación» y descarga tus datos.",
        "Elige el motivo y qué tan probable es que vuelvas.",
        "Escribe un comentario si quieres.",
        "Pulsa «Programar cancelación» y confirma.",
      ],
      dudas: [
        { pregunta: "¿Puedo arrepentirme?", respuesta: "Sí, antes de la fecha efectiva con «Mantener mi suscripción». Una vez cancelada no vuelve atrás." },
        { pregunta: "¿Qué pasa con mis datos?", respuesta: "Quedan en solo lectura (puedes consultar y exportar) durante los días de conservación que ves en el resumen. Después se borran." },
      ],
      claves: ["cancelar suscripción", "dar de baja", "darse de baja", "terminar contrato", "exportar datos", "anular plan"],
    },
    "SUS-08": {
      queHaces:
        "Ves qué pasa cuando un comprobante de GestionCarnica vence y en qué punto está tu empresa. Arriba, «Lo que ve hoy tu empresa» con tu estado, lo que significa y, si GestionCarnica te dio una prórroga, hasta cuándo. Las cifras muestran la deuda vencida, los días de mora, los días de reintento de cobro y tu tarjeta (con o sin cobro automático). «Pasos de la mora» lista con sus fechas el vencimiento, cada reintento de cobro, el paso a solo lectura y la suspensión, marcando los que ya pasaron y el de hoy; si no tienes deuda, explica los pasos en general. La tabla «Qué se puede hacer en cada estado» compara Activa, Con deuda, Solo lectura y Suspendida. Al final ves cómo se ve la franja de aviso que aparece arriba de todas las pantallas para quien puede pagar.",
      acciones: [
        { boton: "«Pagar ahora»", hace: "Aparece si tienes deuda y tu rol maneja el medio de pago. Te lleva a «Comprobantes» para pagar." },
        { boton: "«Actualizar tarjeta»", hace: "Te lleva a «Medio de pago» para registrar otra tarjeta." },
        { boton: "Franja de aviso («Pagar», «Registrar tarjeta», «Ver mi suscripción»)", hace: "En toda la aplicación avisa la deuda, el solo lectura, la cancelación o una prueba por vencer, con su botón. Solo la ve con botón quien puede pagar." },
      ],
      pasos: [
        "Abre Aviso de mora y solo lectura.",
        "Revisa tu estado y la deuda vencida.",
        "Mira en «Pasos de la mora» la fecha del próximo paso.",
        "Pulsa «Pagar ahora» para pagar el comprobante vencido.",
        "Si la tarjeta falló, pulsa «Actualizar tarjeta».",
      ],
      dudas: [
        { pregunta: "¿Qué hace el sistema solo y qué hago yo?", respuesta: "El sistema solo, cada día: pasa la cuenta a «Con deuda» cuando vence un comprobante, reintenta el cobro a la tarjeta los días de reintento si tienes cobro automático, la pasa a solo lectura y luego la suspende en las fechas indicadas. Tú solo pagas el comprobante o cambias la tarjeta. Al confirmarse el pago, la cuenta vuelve a activa al instante." },
        { pregunta: "¿Qué puedo hacer en solo lectura?", respuesta: "Consultar, exportar y pagar. No puedes registrar pedidos, comprobantes, cobros ni movimientos." },
      ],
      claves: ["mora", "solo lectura", "suspendida", "pago vencido", "cuenta bloqueada", "deuda", "reintento de cobro"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Cuándo y cómo me cobra GestionCarnica?",
      respuesta: "El primer día de cada mes el sistema emite tu comprobante con la cuota del plan y los complementos, más IGV. Si tienes una tarjeta con cobro automático, la cobra en ese momento sin que hagas nada. Si no, debes pagarlo en «Comprobantes» antes de su vencimiento.",
    },
    {
      pregunta: "Venció mi comprobante, ¿qué pasa?",
      respuesta: "Sigues operando con un aviso de deuda. El sistema reintenta el cobro los días de reintento (si tienes cobro automático); a los días de gracia pasa a solo lectura y, si sigue sin pagarse, se suspende y nadie de la empresa puede ingresar. Pagar en cualquier momento devuelve la cuenta a activa al instante. Las fechas exactas están en Aviso de mora y solo lectura.",
    },
    {
      pregunta: "¿GestionCarnica guarda mi tarjeta?",
      respuesta: "No. La pasarela convierte la tarjeta en un código y el sistema solo guarda ese código, la marca, los 4 últimos dígitos y el vencimiento.",
    },
    {
      pregunta: "¿Quién puede ver y cambiar la suscripción?",
      respuesta: "Las personas de administración con permiso. Ver los comprobantes, manejar la tarjeta y pagar, cambiar el plan y cancelar son permisos distintos: si no ves una pestaña o un botón, tu rol no lo tiene.",
    },
    {
      pregunta: "Llegué al límite de usuarios (o de locales), ¿qué hago?",
      respuesta: "Ese límite bloquea: no podrás agregar otro hasta subir de plan en «Cambiar de plan» o contratar más en «Complementos». También puedes liberar espacio desactivando usuarios que ya no usas.",
    },
  ],
};
