// Ayuda del módulo Clientes empresariales, segunda parte: de Reclamos B2B a las pantallas del portal del cliente.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/b2b.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasB2b2: Record<string, AyudaPantalla> = {
  "B2B-10": {
    queHaces:
      "Atiendes los reclamos que los clientes empresariales hacen desde su portal. Los de calidad y peso llegan con foto. Hay 48 horas para dar la primera respuesta. Las cifras muestran «Abiertos» (por responder o resolver), «Fuera de plazo» (abiertos que pasaron las 48 horas sin respuesta) y «Abonado» (lo devuelto en notas de crédito), según los filtros puestos. La tabla muestra el número del reclamo con el cliente, el tipo («Calidad», «Peso», «Atraso», «Facturación» u «Otro»), el detalle, cuándo se abrió con su pedido y comprobante, hasta cuándo responder (en rojo si se pasó), el estado («Abierto», «En revisión», «Resuelto» o «Rechazado», con la resolución y el monto) y quién lo atiende, que de inicio es la vendedora del cliente.",
    acciones: [
      {
        boton: "Clic en un reclamo",
        hace: "Abre el detalle: descripción, pedido y comprobante, fotos (tócalas para verlas), la respuesta dada y la resolución.",
      },
      {
        boton: "Responder",
        hace: "Envía una respuesta al cliente (al menos 5 letras). El reclamo pasa a «En revisión» y deja de contar como fuera de plazo. Solo para quien resuelve reclamos (por lo general supervisora de ventas, calidad y administración) y con el reclamo abierto.",
      },
      {
        boton: "Resolver",
        hace: "Cierra el reclamo con «Nota de crédito», «Reposición» o «Sin acción», y una nota. Con nota de crédito pide el monto (no puede superar el comprobante) y la serie y número de la nota ya emitida; el reclamo debe tener pedido facturado o comprobante.",
      },
      { boton: "Rechazar reclamo", hace: "Cierra el reclamo como rechazado. Exige escribir en «Nota» por qué se rechaza." },
      { boton: "Filtros «Estado», «Tipo» y «Cliente»", hace: "Muestran solo los reclamos que cumplen con lo elegido." },
    ],
    pasos: [
      "Empieza por los que están «Fuera de plazo» o vencen pronto.",
      "Haz clic en el reclamo y revisa la descripción y las fotos.",
      "Escribe tu respuesta y pulsa «Responder».",
      "Cuando decidas, elige la resolución; si es nota de crédito, escribe el monto y su serie y número.",
      "Pulsa «Resolver», o «Rechazar reclamo» con el motivo en la nota.",
    ],
    dudas: [
      {
        pregunta: "¿Dónde emito la nota de crédito?",
        respuesta:
          "La nota de crédito se emite en Facturación. Aquí solo escribes su serie y número para enlazarla al reclamo; si ya existe en el sistema, debe ser del mismo cliente.",
      },
      {
        pregunta: "¿Quién se entera de un reclamo nuevo o atrasado?",
        respuesta: "La supervisora de ventas recibe un aviso cuando entra un reclamo y otro, una sola vez, si pasa el plazo sin respuesta.",
      },
    ],
    claves: ["reclamos", "quejas", "devolución", "nota de crédito", "producto en mal estado", "reclamo de peso", "reposición"],
  },

  "B2B-11": {
    queHaces:
      "Administras quién de cada cliente entra al portal. Cada usuario del portal ve solo los pedidos, comprobantes y reclamos de su empresa. La tabla muestra el usuario con su correo, la empresa, el rol («Dueño», «Comprador» o «Contabilidad», con lo que puede: pedir y ver el estado de cuenta), el último ingreso (o «Nunca»), el estado («Invitado», «Activo» o «Desactivado») y un interruptor «Activo». El usuario pasa de «Invitado» a «Activo» la primera vez que entra.",
    acciones: [
      {
        boton: "Invitar usuario",
        hace: "Abre «Invitar al portal»: empresa (solo clientes con crédito), nombre, correo y rol. Le llega un correo para crear su contraseña. El correo no puede estar usado por otro usuario del sistema. Si eliges «Dueño» y la empresa ya tiene dueño, queda como comprador. Solo aparece si tu rol gestiona los usuarios del portal.",
      },
      {
        boton: "Interruptor «Activo»",
        hace: "Desactiva o reactiva el acceso de la persona; al desactivarlo ya no puede entrar. No puedes desactivar tu propio usuario. Solo para quien gestiona los usuarios del portal.",
      },
      { boton: "Filtro «Cliente»", hace: "Muestra solo los usuarios de una empresa. Al entrar desde la Ficha de crédito ya viene elegido." },
    ],
    pasos: [
      "Elige al cliente en el filtro (o entra desde su Ficha de crédito con «Accesos al portal»).",
      "Pulsa «Invitar usuario».",
      "Escribe el nombre y el correo de la persona y elige su rol: el primero de la empresa, como «Dueño».",
      "Pulsa «Enviar invitación» y pídele que revise su correo.",
      "Si alguien deja la empresa, apaga su interruptor «Activo».",
    ],
    dudas: [
      {
        pregunta: "¿Qué diferencia hay entre los roles?",
        respuesta:
          "El dueño hace pedidos e invita o desactiva a los demás desde el portal. El comprador hace pedidos. Contabilidad solo ve pedidos, comprobantes y estado de cuenta, sin pedir.",
      },
      {
        pregunta: "¿Y si el código de la invitación venció o no llegó?",
        respuesta:
          "El código vale 48 horas. La persona puede pedir otro en el ingreso, con «¿Olvidaste tu contraseña?» y su correo. También puedes apagar y volver a encender su interruptor «Activo»: si aún no creó su contraseña, le llega un código nuevo. Si no lo ve, que revise la carpeta de no deseados.",
      },
    ],
    claves: ["usuarios del portal", "acceso del cliente", "invitar cliente", "contraseña del portal", "desactivar usuario", "cuenta del cliente"],
  },

  "B2B-12": {
    queHaces:
      "Es la portada del portal para el cliente empresarial. Arriba ves el nombre de tu empresa y tu rol, la hora de corte, la fecha más pronta de entrega y el pedido mínimo. Las cifras muestran «Disponible para pedir» (o «Pago al contado» si tu empresa no tiene crédito), «Por pagar» con lo vencido, «Pedidos en curso» y «Reclamos abiertos». El catálogo muestra los productos que puedes pedir con su marca, código, peso aproximado, precio por kilo o por unidad y la etiqueta «Precio pactado» (con el de lista al lado) cuando tu empresa tiene un precio especial. Abajo están tus últimos cinco pedidos. Si tu crédito está bloqueado, ves un aviso rojo: puedes pedir, pero el pedido queda por confirmar hasta regularizar el pago.",
    acciones: [
      {
        boton: "Agregar / «+» y «−»",
        hace: "Pone el producto en el carrito y ajusta la cantidad: de 1 en 1 por unidad o de medio kilo en medio kilo por kilo. También puedes escribir la cantidad. Solo si tu usuario puede hacer pedidos.",
      },
      { boton: "Ver carrito", hace: "Abre Pedido nuevo con lo que agregaste; muestra cuántos productos llevas y el total estimado." },
      { boton: "Buscador y filtro «Marca»", hace: "Encuentra productos por nombre o código y deja solo los de una marca." },
      { boton: "Repetir", hace: "En tus últimos pedidos, abre Pedido nuevo con los mismos productos a los precios de hoy." },
      { boton: "Tarjetas de cifras", hace: "«Por pagar» abre tu estado de cuenta, «Pedidos en curso» tus pedidos y «Reclamos abiertos» tus reclamos." },
    ],
    pasos: [
      "Revisa la hora de corte y la fecha de entrega más pronta.",
      "Busca los productos o filtra por marca.",
      "Pulsa «Agregar» y ajusta la cantidad con «+» y «−».",
      "Cuando termines, pulsa «Ver carrito».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no veo el botón «Agregar»?",
        respuesta: "Tu usuario es de contabilidad o no tiene permiso para pedir. Pide al dueño de la cuenta que te cambie o que haga el pedido.",
      },
      {
        pregunta: "¿Se pierde mi carrito si cierro la página?",
        respuesta: "No: se guarda en este navegador hasta que envíes el pedido. En otro equipo o navegador empezarás con el carrito vacío.",
      },
    ],
    claves: ["catálogo", "productos", "precios", "comprar", "carrito", "portal del cliente", "hacer pedido"],
  },

  "B2B-13": {
    queHaces:
      "Revisas tu carrito y envías el pedido. A la izquierda está el carrito con cada producto, su precio, su importe estimado, una indicación para el corte o la presentación y la cantidad. A la derecha eliges la entrega: fecha (desde la más pronta según la hora de corte: antes del corte se entrega mañana, después, pasado mañana), horario y una nota para el reparto. Debajo ves el total estimado; los productos por kilo se cobran con el peso real de la balanza. Si vienes de «Repetir», arriba ves el panel «Cambios desde el pedido» con cada producto: mismo precio, precio que subió o bajó, o «Ya no está disponible» (ese no se agrega).",
    acciones: [
      {
        boton: "Enviar pedido",
        hace: "Envía el pedido. Se desactiva si el carrito está vacío, si no llega al pedido mínimo (por defecto S/ 150) o si tu usuario no puede pedir. Si hay productos de varias marcas, se crea un pedido por marca. Cada pedido se confirma solo si cabe en tu crédito y tiene todos sus datos; si no, queda «Por confirmar» y tu vendedora lo revisa y te avisa.",
      },
      { boton: "Quitar (papelera)", hace: "Saca el producto del carrito." },
      {
        boton: "Horario",
        hace: "Elige mañana, tarde o noche. Si lo dejas en «El de siempre», se usa el primer horario de reparto del local.",
      },
      { boton: "Ver mis pedidos / «Seguir comprando»", hace: "Después de enviar, te llevan a tus pedidos o de vuelta al catálogo." },
    ],
    pasos: [
      "Revisa las cantidades y escribe las indicaciones de corte si las necesitas.",
      "Elige la fecha de entrega y el horario.",
      "Escribe una nota para el reparto, por ejemplo por dónde se ingresa.",
      "Mira el total estimado y los avisos de pedido mínimo o de crédito.",
      "Pulsa «Enviar pedido» y revisa si quedó «Confirmado» o «Por confirmar».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué mi pedido quedó «Por confirmar»?",
        respuesta:
          "Debajo del pedido ves el motivo: puede superar tu disponible, tu crédito puede estar bloqueado por deuda vencida o puede faltar un dato, como la dirección de entrega. Tu vendedora lo revisa y te confirma.",
      },
      {
        pregunta: "¿Por qué se dividió mi pedido?",
        respuesta: "Cada marca despacha por separado, así que se crea un pedido por marca con la misma fecha de entrega.",
      },
    ],
    claves: ["carrito", "enviar pedido", "repetir pedido", "fecha de entrega", "hora de corte", "pedido mínimo", "comprar otra vez"],
  },

  "B2B-14": {
    queHaces:
      "Ves todos los pedidos de tu empresa, también los que hicieron tus compañeros o la vendedora. Cada pedido muestra su número con la marca (y si fue una repetición), la fecha y el horario de entrega, el estado («Por confirmar», «Confirmado», «En preparación», «Pesado», «Listo», «En camino», «Entregado», «Cerrado», «Anulado» o «No entregado») y el total: estimado hasta que se pesa, o final con el peso real.",
    acciones: [
      {
        boton: "Clic en un pedido",
        hace: "Abre su detalle: cada producto con la cantidad, el peso aproximado o el que pesó, el precio, la indicación de corte y el importe; el total estimado o final, y sus comprobantes con su estado ante SUNAT y los botones de descarga.",
      },
      { boton: "Repetir / «Repetir pedido»", hace: "Abre Pedido nuevo con los mismos productos a los precios de hoy y te muestra qué cambió." },
      { boton: "PDF, XML y CDR", hace: "Descargan el comprobante. Solo se activan cuando SUNAT lo aceptó." },
      { boton: "Filtro «Estado»", hace: "Muestra solo los pedidos en un estado." },
    ],
    pasos: [
      "Busca tu pedido en la lista o filtra por estado.",
      "Haz clic en él para ver el detalle y el peso real.",
      "Si ya tiene comprobante aceptado, descárgalo.",
      "Para volver a pedir lo mismo, pulsa «Repetir pedido».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué el total final es distinto del estimado?",
        respuesta: "Los productos por kilo se cobran con el peso de la balanza. Hasta que se pesan, el total usa un peso aproximado.",
      },
    ],
    claves: ["mis pedidos", "seguimiento", "estado del pedido", "dónde está mi pedido", "peso real", "historial de compras"],
  },

  "B2B-15": {
    queHaces:
      "Ves tu saldo con nosotros y tus comprobantes. Las cifras muestran «Saldo» (con lo que está en pedidos por facturar), «Vencido» con los días de atraso, «Línea de crédito» con su plazo y «Disponible» (o «Crédito bloqueado»). El panel «Comprobantes» lista cada factura, boleta o nota con su pedido, fecha de emisión, vencimiento, total, lo que falta pagar (o «Pagado»), los días de atraso y los botones de descarga. El panel «Movimientos» muestra comprobantes, notas de crédito y pagos con el cargo, el abono y el saldo después de cada uno.",
    acciones: [
      {
        boton: "PDF, XML y CDR",
        hace: "Descargan el comprobante, su archivo XML y la constancia de SUNAT. Solo se activan cuando SUNAT lo aceptó y solo para comprobantes de tu empresa.",
      },
    ],
    pasos: [
      "Revisa tu saldo, lo vencido y tu disponible.",
      "En «Comprobantes», mira cuáles tienen saldo por pagar y cuántos días de atraso.",
      "Descarga el comprobante que necesites con «PDF», «XML» o «CDR».",
      "Revisa en «Movimientos» que tus pagos estén aplicados.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué el botón de descarga está gris?",
        respuesta: "El comprobante todavía no está aceptado por SUNAT. Podrás descargarlo cuando tenga su constancia.",
      },
      {
        pregunta: "Pagué y sigo viendo saldo, ¿por qué?",
        respuesta: "El pago aparece cuando se confirma y se aplica a tus comprobantes. Si ya pasó un día, escríbele a tu vendedora con el número de operación.",
      },
    ],
    claves: ["estado de cuenta", "facturas", "descargar factura", "comprobantes", "XML", "constancia SUNAT", "cuánto debo"],
  },

  "B2B-16": {
    queHaces:
      "Nos cuentas qué pasó con tu pedido y sigues la respuesta. Respondemos en 48 horas. La lista muestra cada reclamo con su número y tipo, el detalle, cuándo lo enviaste con el pedido, y el estado («Abierto», «En revisión», «Resuelto» o «Rechazado»), con el aviso «Tiene respuesta» cuando ya te contestamos.",
    acciones: [
      {
        boton: "Nuevo reclamo",
        hace: "Abre el formulario: qué pasó («Calidad», «Peso», «Atraso», «Facturación» u «Otro»), el pedido (opcional), el comprobante (solo en facturación), la descripción y las fotos. Calidad y peso exigen al menos una foto. Hasta 4 fotos de 2 MB cada una, en JPG, PNG o WEBP.",
      },
      { boton: "Agregar foto", hace: "Adjunta una foto; la equis al lado del nombre la quita." },
      { boton: "Clic en un reclamo", hace: "Abre su detalle con las fotos, nuestra respuesta y cómo se resolvió (por ejemplo, la nota de crédito y su monto)." },
    ],
    pasos: [
      "Pulsa «Nuevo reclamo».",
      "Elige qué pasó y el pedido; en facturación, también el comprobante.",
      "Cuenta lo que pasó en «Cuéntanos».",
      "Si es de calidad o peso, pulsa «Agregar foto» y adjunta al menos una.",
      "Pulsa «Enviar reclamo» y vuelve a esta pantalla para ver la respuesta.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué no me deja enviar el reclamo?",
        respuesta: "Revisa que hayas escrito la descripción y, si es de calidad o peso, que tenga al menos una foto de hasta 2 MB en JPG, PNG o WEBP.",
      },
    ],
    claves: ["reclamo", "queja", "producto malo", "falta peso", "llegó tarde", "error en factura", "devolución"],
  },

  "B2B-17": {
    queHaces:
      "Ves las personas de tu empresa que usan el portal. Los compradores hacen pedidos; contabilidad ve comprobantes y estado de cuenta. La tabla muestra el usuario con su correo, el rol («Dueño», «Comprador» o «Contabilidad», con «Hace pedidos» o «Solo consulta»), el último ingreso (o «Nunca»), el estado («Invitado», «Activo» o «Desactivado») y el interruptor «Activo». Si no eres el dueño de la cuenta, un aviso te recuerda que solo el dueño invita o desactiva usuarios.",
    acciones: [
      {
        boton: "Invitar",
        hace: "Abre «Invitar a alguien de tu empresa»: nombre, correo y rol, «Comprador» o «Contabilidad». Le llega un correo para crear su contraseña. El correo no puede estar usado por otro usuario. Solo lo ve el dueño de la cuenta.",
      },
      {
        boton: "Interruptor «Activo»",
        hace: "Desactiva o reactiva a un comprador o a alguien de contabilidad. El dueño no se desactiva desde aquí y nadie puede desactivarse a sí mismo. Solo el dueño puede usarlo.",
      },
    ],
    pasos: [
      "Pulsa «Invitar».",
      "Escribe el nombre y el correo de la persona.",
      "Elige «Comprador» si hará pedidos o «Contabilidad» si solo verá comprobantes.",
      "Pulsa «Enviar invitación».",
      "Si alguien deja tu empresa, apaga su interruptor «Activo».",
    ],
    dudas: [
      {
        pregunta: "¿Cómo cambio al dueño de la cuenta?",
        respuesta: "Desde el portal no se puede cambiar. Pídeselo a tu vendedora.",
      },
    ],
    claves: ["usuarios de mi empresa", "invitar compañero", "comprador", "contabilidad", "desactivar usuario", "accesos"],
  },
};
