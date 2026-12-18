// Ayuda del módulo Cajas, cobros y conciliación. Describe lo que cada pantalla muestra y hace hoy.
// En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaModulo } from "../tipos";

export const ayudaCaj: AyudaModulo = {
  modulo: "CAJ",
  resumen:
    "Aquí sabes cuánto se cobró, dónde está el dinero y qué falta conciliar. Registras cada cobro (Yape, Plin, transferencia, tarjeta, Mercado Pago o efectivo) con su número de operación, lo aplicas a pedidos y comprobantes, liquidas a los repartidores, cuadras los abonos de la pasarela y del POS, y cierras el día por cuenta.",
  pantallas: {
    "CAJ-01": {
      queHaces:
        "Ves todas las cuentas donde está el dinero de la empresa: cajas de efectivo, cajas chicas, cajas de los repartidores, billeteras de Yape o Plin, pasarela de pago, POS de tarjeta y cuentas bancarias. Arriba tienes las cifras «Total en cuentas», «Efectivo», «Digital por abonar» y «Bancos». Cada cuenta muestra su local y marca, titular, comisión y días de abono, y el saldo según el sistema, con avisos si pasa su tope o tiene cobros por conciliar. Los datos de pago que ve el cliente (número, QR, enlace) salen de aquí.",
      acciones: [
        {
          boton: "Nueva cuenta",
          hace: "Abre el formulario para crear una cuenta: código, nombre, tipo, local, marca, titular y, según el tipo, banco, número de cuenta o de celular, CCI, enlace de pago, texto del QR oficial, comisión (%), comisión fija, días de abono, saldo inicial y tope de saldo. Solo aparece si administras las cuentas (normalmente la gerencia).",
        },
        {
          boton: "Filtros «Tipo» y «Estado»",
          hace: "Muestran solo un tipo de cuenta, o las activas, las inactivas o ambas. Al entrar se ven las activas.",
        },
        {
          boton: "Clic en una cuenta",
          hace: "Abre su detalle: cómo se forma el saldo (saldo inicial, cobros vigentes, traslados recibidos y lo que salió), sus datos de pago y los últimos movimientos de 14 días. En la caja del repartidor ves lo que tiene por liquidar.",
        },
        {
          boton: "Editar cuenta",
          hace: "Desde el detalle, abre el formulario con los datos de la cuenta. Puedes desactivarla con «Estado»: una cuenta inactiva no recibe cobros ni traslados. No se cambia el tipo de una cuenta que ya tiene cobros, ni se desactiva una que usa una caja registradora activa.",
        },
      ],
      pasos: [
        "Revisa las cifras de arriba para ver cuánto hay en efectivo, en digital y en bancos.",
        "Usa el filtro «Tipo» si buscas, por ejemplo, solo las billeteras o los bancos.",
        "Fíjate en los avisos debajo del saldo: «pasa el tope» o cuántos cobros faltan conciliar.",
        "Haz clic en la cuenta para ver cómo se forma su saldo y sus últimos movimientos.",
        "Si administras las cuentas, pulsa «Nueva cuenta» o «Editar cuenta» y completa los datos de pago con cuidado: son los que recibirá el cliente.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué veo el número de la cuenta bancaria con puntos?",
          respuesta:
            "Los datos de pago completos (número de cuenta, CCI y QR) solo los ve quien administra las cuentas. Los demás ven los últimos 4 dígitos.",
        },
        {
          pregunta: "¿Cómo creo la caja de un repartidor?",
          respuesta:
            "No se crea a mano: aparece sola cuando el repartidor cobra su primera entrega. En el formulario solo puedes cambiarle el nombre, el tope y el estado.",
        },
        {
          pregunta: "¿Qué pasa si pongo un tope de saldo?",
          respuesta: "La cuenta avisa en la lista cuando su saldo pasa ese monto, para que deposites o traslades el dinero. Vacío significa sin tope.",
        },
      ],
      claves: ["cuentas bancarias", "cajas", "billetera Yape", "saldo de caja", "comisión", "QR de Yape", "datos de pago"],
    },

    "CAJ-02": {
      queHaces:
        "Registras un cobro que entra a una cuenta de la empresa. A la izquierda llenas quién paga y cómo: cliente, medio, cuenta, monto, fecha, número de operación, foto del voucher o captura y una nota. A la derecha ves lo que el cliente tiene por pagar (comprobantes y pedidos) y escribes cuánto aplicas a cada uno. Si llegas desde un pedido o desde Cuentas por cobrar, el cliente ya viene elegido.",
      acciones: [
        {
          boton: "Cliente",
          hace: "Busca al cliente por nombre, DNI, RUC o celular (desde 2 letras). Al cambiar de cliente se borra lo que habías aplicado.",
        },
        {
          boton: "Medio y «Cuenta de la empresa»",
          hace: "Elige el medio (Yape, Plin, transferencia, tarjeta, Mercado Pago, efectivo…) y luego la cuenta que lo recibe. Solo salen las cuentas activas del medio, de la marca y, para las cajas de efectivo, del local. Si hay una sola, se elige sola.",
        },
        {
          boton: "Número de operación",
          hace: "Obligatorio en los medios digitales (Yape, Plin, transferencia, tarjeta, pasarela). Va hasta 40 caracteres y no se puede repetir en otro cobro vigente del mismo medio. Con tarjeta también pide la marca y los 4 últimos dígitos.",
        },
        {
          boton: "Tomar o subir foto",
          hace: "Adjunta la foto del voucher o la captura de Yape o Plin (imagen o PDF). Es opcional y luego se ve desde el detalle del cobro.",
        },
        {
          boton: "Repartir en orden",
          hace: "Llena los montos de los comprobantes y pedidos en orden hasta agotar el monto del cobro. Puedes corregir cada monto a mano; no pasa lo que falta pagar de cada uno.",
        },
        {
          boton: "Dejar … como saldo a favor del cliente",
          hace: "Aparece si sobra dinero después de aplicar. Marcado, lo que sobra queda como saldo a favor; si no, queda sin aplicar para usarlo luego en Aplicar cobro.",
        },
        {
          boton: "Registrar cobro",
          hace: "Guarda el cobro. Se activa cuando tienes cliente, medio, cuenta, monto y, si hace falta, número de operación y datos de tarjeta. Si no aplicas nada, pide la marca y el local. Luego puedes «Registrar otro cobro», «Ver el cobro» o «Aplicar lo que queda».",
        },
      ],
      pasos: [
        "Busca y elige al cliente que paga.",
        "Elige el medio y revisa la cuenta de la empresa que lo recibe.",
        "Escribe el monto y, si el cobro no es de hoy, la fecha.",
        "Escribe el número de operación tal como aparece en la captura, el voucher o el estado de cuenta, y sube la foto si la tienes.",
        "En «2. A qué pedido o comprobante se aplica», escribe cuánto va a cada uno o pulsa «Repartir en orden».",
        "Si sobra, decide si queda como saldo a favor o sin aplicar.",
        "Pulsa «Registrar cobro».",
      ],
      dudas: [
        {
          pregunta: "Dice que la operación ya está registrada, ¿qué hago?",
          respuesta:
            "Ese número de operación ya está en otro cobro vigente del mismo medio. Búscalo en la pantalla Cobros: puede que el pago ya se haya registrado. No lo repitas.",
        },
        {
          pregunta: "¿Puedo registrar un cobro de hace varios días?",
          respuesta: "Sí, hasta 60 días atrás y nunca con fecha futura. Además, el periodo contable de esa fecha debe estar abierto.",
        },
        {
          pregunta: "¿Por qué no puedo cobrar un pedido que está en ruta?",
          respuesta:
            "Si el pedido va en una ruta con cobro contra entrega, lo cobra el repartidor desde su app al entregar. Así no se cobra dos veces.",
        },
      ],
      claves: ["cobrar", "registrar pago", "pago Yape", "transferencia", "voucher", "número de operación", "abonar a pedido"],
    },

    "CAJ-03": {
      queHaces:
        "Ves todos los cobros: los de caja, los del mostrador y los contra entrega. Arriba tienes «Cobrado vigente», «Cobros», «Por conciliar» y «Revertidos», según los filtros. Cada cobro muestra cliente y marca, medio y cuenta con su operación, origen y quién cobró, conciliación, monto (con lo que queda sin aplicar o a favor) y estado. Si no eliges fechas, ves los últimos 30 días. Un cobro no se borra: si se registró mal, se revierte con su motivo.",
      acciones: [
        { boton: "Registrar cobro", hace: "Abre la pantalla Registrar cobro. Solo aparece si tu rol registra cobros." },
        { boton: "Exportar", hace: "Descarga en Excel los cobros con los filtros que tengas puestos." },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Desde», «Hasta», «Medio», «Cuenta», «Estado», «Conciliación», «Origen» y «Cobrado por». El buscador encuentra por número de cobro, operación, cliente o ticket.",
        },
        {
          boton: "Clic en un cobro",
          hace: "Abre su detalle: monto, cliente, cuenta, operación, tarjeta, marca y local, quién cobró, comisión estimada, abono o liquidación donde está, y a qué pedidos y comprobantes se aplicó.",
        },
        { boton: "Ver foto del voucher", hace: "En el detalle, abre la foto o captura que se subió con el cobro." },
        {
          boton: "Revertir",
          hace: "En el detalle, deshace el cobro y sus aplicaciones pidiendo un motivo de al menos 5 letras. Un cobro revertido no se reactiva. Solo aparece si tu rol puede revertir y el cobro no es del mostrador, no está en un abono y no se liquidó con el repartidor.",
        },
        { boton: "Aplicar …", hace: "En el detalle, si el cobro tiene monto sin aplicar, te lleva a Aplicar cobro para repartirlo." },
      ],
      pasos: [
        "Elige las fechas con «Desde» y «Hasta» si no quieres los últimos 30 días.",
        "Afina con los filtros de medio, cuenta, estado, conciliación u origen, o busca por operación o cliente.",
        "Revisa las cifras de arriba para ver lo cobrado y lo que falta conciliar.",
        "Haz clic en el cobro para ver su detalle y a qué se aplicó.",
        "Si el cobro está mal, pulsa «Revertir», escribe el motivo y confirma.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no aparece «Revertir» en un cobro?",
          respuesta:
            "Puede que tu rol no lo permita, o que el cobro sea del mostrador (se corrige con una devolución en el Mostrador), esté en un abono (primero quítalo del abono) o ya se haya liquidado con el repartidor. El detalle te dice cuál es el caso.",
        },
        {
          pregunta: "¿Qué significa «Por conciliar»?",
          respuesta:
            "Es un cobro digital que todavía no se cruzó con su abono o con el banco. Se concilia en Abonos de pasarela y adquirente. El efectivo aparece como «No aplica».",
        },
      ],
      claves: ["lista de cobros", "buscar pago", "revertir cobro", "anular pago", "pagos recibidos", "exportar cobros"],
    },

    "CAJ-04": {
      queHaces:
        "Repartes lo que queda de un cobro entre los pedidos y comprobantes del mismo cliente. Al entrar ves la lista de cobros vigentes con monto sin aplicar; al elegir uno, a la izquierda ves sus datos (cliente, medio, fecha, operación, monto y lo ya aplicado) con lo que queda por aplicar, y a la derecha lo que el cliente tiene por pagar.",
      acciones: [
        {
          boton: "Clic en un cobro de la lista",
          hace: "Abre ese cobro para aplicarlo. El buscador encuentra por número de cobro, operación o cliente.",
        },
        {
          boton: "Repartir en orden",
          hace: "Llena los montos en orden hasta agotar lo que queda del cobro. Puedes corregir cada monto a mano.",
        },
        {
          boton: "Aplicar …",
          hace: "Guarda las aplicaciones. No deja pasar lo que queda del cobro ni lo que falta pagar de cada pedido o comprobante. Solo funciona si tu rol registra cobros; si no, ves el cobro pero no lo aplicas.",
        },
        { boton: "Cobros sin aplicar", hace: "Vuelve a la lista de cobros con monto sin aplicar." },
      ],
      pasos: [
        "Elige en la lista el cobro que quieres aplicar.",
        "Revisa cuánto «Queda por aplicar».",
        "Escribe el monto para cada comprobante o pedido, o pulsa «Repartir en orden».",
        "Pulsa «Aplicar» con el monto total que vas a aplicar.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo aplicar el cobro a un pedido de otro cliente?",
          respuesta: "No. Un cobro se aplica solo a pedidos y comprobantes del mismo cliente que pagó, y nunca a un pedido anulado.",
        },
        {
          pregunta: "¿Por qué no aparece un comprobante del cliente?",
          respuesta:
            "Solo salen los que tienen saldo por cobrar. Un comprobante rechazado por SUNAT no tiene cuenta por cobrar hasta que se corrija.",
        },
      ],
      claves: ["aplicar pago", "repartir cobro", "imputar", "saldo sin aplicar", "pagar comprobante"],
    },

    "CAJ-05": {
      queHaces:
        "Armas el mensaje de pago para el cliente con el monto pendiente de su pedido y los datos oficiales de la empresa: número de Yape o Plin con su QR, enlace de Mercado Pago o cuenta bancaria. El texto solo se copia: no se edita, y los datos de la cuenta salen de Cuentas, así nadie los escribe a mano.",
      acciones: [
        {
          boton: "Buscar pedido",
          hace: "Busca por número de pedido, cliente o celular. Solo salen pedidos confirmados (no borradores ni cancelados) con saldo por pagar, con lo que falta pagar.",
        },
        {
          boton: "«2. ¿Cómo pagará?» y «Cuenta»",
          hace: "Elige Yape, Plin, Mercado Pago o transferencia; solo salen los medios que la marca del pedido tiene configurados. Si hay más de una cuenta para ese medio, elige cuál. Al elegir, el mensaje se arma solo.",
        },
        { boton: "Copiar mensaje", hace: "Copia el texto para pegarlo en el chat con el cliente." },
        {
          boton: "Abrir WhatsApp",
          hace: "Abre WhatsApp con el celular del cliente y el mensaje listo. Si el cliente no tiene celular registrado, no aparece.",
        },
        { boton: "Cambiar", hace: "Quita el pedido elegido para buscar otro." },
      ],
      pasos: [
        "Busca el pedido por número, cliente o celular y elígelo.",
        "Elige cómo pagará el cliente y, si hay varias, la cuenta.",
        "Revisa el mensaje armado en «3. Mensaje para el cliente».",
        "Pulsa «Copiar mensaje» o «Abrir WhatsApp».",
        "Si el medio es Yape o Plin, haz una captura del QR oficial y envíala junto con el mensaje.",
      ],
      dudas: [
        {
          pregunta: "¿Puedo cambiar el número de Yape del mensaje?",
          respuesta:
            "No. El número, el QR y el enlace salen de la cuenta de la empresa y solo los cambia quien administra las cuentas en Cuentas.",
        },
        {
          pregunta: "Dice que la marca no tiene cuentas para cobrar a distancia, ¿qué hago?",
          respuesta: "La marca del pedido no tiene una cuenta activa de Yape, Plin, Mercado Pago o banco. Pídele a gerencia que la configure en Cuentas.",
        },
      ],
      claves: ["enviar datos de pago", "mensaje de cobro", "QR de Yape", "enlace de Mercado Pago", "WhatsApp pago"],
    },

    "CAJ-06": {
      queHaces:
        "Ves lo que cada repartidor cobró contra entrega en el día, en efectivo y en digital, lo que aún le falta cobrar y si ya liquidó. Arriba están «Efectivo cobrado», «Digital cobrado», «Falta cobrar» y «Entregas». Cada repartidor muestra sus rutas con las entregas, los cobros (cliente, pedido, medio, operación y hora) y, en amarillo, las paradas por cobrar. Es una pantalla de consulta: el efectivo se entrega en Liquidación del repartidor.",
      acciones: [
        { boton: "Día", hace: "Elige el día que quieres ver. Al entrar se ve hoy; no se eligen días futuros." },
        {
          boton: "Liquidar",
          hace: "Aparece en una ruta que ya volvió al local y aún no se liquida. Te lleva a Liquidación del repartidor con esa ruta abierta.",
        },
        { boton: "Estado de la liquidación", hace: "Si la ruta ya se liquidó, ves su número y si quedó «Liquidada», «Con diferencia» o «Aprobada»." },
      ],
      pasos: [
        "Elige el día con el filtro «Día».",
        "Revisa las cifras de arriba: cuánto efectivo deben entregar y cuánto falta cobrar.",
        "Mira cada repartidor y sus rutas: cobros hechos y paradas por cobrar.",
        "Cuando una ruta vuelve, pulsa «Liquidar» para recibir el efectivo.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué una ruta dice «Sin liquidar» y no tiene el botón «Liquidar»?",
          respuesta: "La ruta todavía no vuelve al local. El botón aparece cuando la ruta se marca como de vuelta.",
        },
      ],
      claves: ["contra entrega", "efectivo del repartidor", "cobros de la ruta", "motorizado", "delivery"],
    },

    "CAJ-07": {
      queHaces:
        "Recibes el efectivo de los repartidores al volver de ruta. Arriba ves las «Rutas por liquidar» con cuánto debe entregar cada repartidor; abajo, la tabla de liquidaciones con esperado, entregado, diferencia y estado. El efectivo esperado es lo cobrado en efectivo menos los gastos de ruta pagados con ese dinero. Si lo contado no cuadra, la diferencia queda con su motivo y la aprueba otra persona.",
      acciones: [
        {
          boton: "Liquidar",
          hace: "Abre la liquidación de la ruta: ves lo que debe entregar, el detalle de cobros y gastos, y escribes el «Efectivo contado». Solo aparece si tu rol liquida a repartidores; no puedes liquidar tu propia ruta.",
        },
        {
          boton: "Registrar liquidación",
          hace: "Guarda la liquidación y pasa el efectivo de la caja del repartidor a la caja que lo recibe (la del mostrador o la caja chica del local). Si la diferencia pasa la tolerancia, pide un motivo de al menos 5 letras y queda «Con diferencia», con aviso a gerencia.",
        },
        {
          boton: "Lo recibe la caja",
          hace: "Si el local tiene más de una caja de efectivo, eliges cuál recibe el dinero. Sin caja de efectivo activa no se puede liquidar.",
        },
        {
          boton: "Aprobar",
          hace: "Aparece en una liquidación «Con diferencia». Confirma la diferencia con una nota opcional. No la aprueba el repartidor ni quien registró la liquidación, y requiere permiso de aprobación.",
        },
        {
          boton: "Filtros «Desde», «Hasta» y «Estado»",
          hace: "Muestran las liquidaciones de esas fechas (por defecto, las últimas dos semanas). Las que esperan aprobación se ven siempre.",
        },
      ],
      pasos: [
        "Busca la ruta del repartidor en «Rutas por liquidar» y pulsa «Liquidar».",
        "Revisa «Lo que debe entregar»: cobrado en efectivo menos gastos de ruta.",
        "Cuenta el efectivo y escríbelo en «Efectivo contado (S/)».",
        "Mira la «Diferencia». Si pasa la tolerancia, escribe el motivo.",
        "Elige la caja que recibe el dinero, si hay varias, y pulsa «Registrar liquidación».",
        "Si quedó con diferencia, otra persona con permiso la aprueba desde la tabla.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no puedo liquidar la ruta?",
          respuesta:
            "No puedes liquidar tu propia ruta: la recibe otra persona. También se frena si el local no tiene una caja de efectivo activa o si el repartidor no tiene ficha de trabajador registrada.",
        },
        {
          pregunta: "¿El cobro digital del repartidor se entrega?",
          respuesta: "No. Lo cobrado por Yape, Plin o tarjeta en la puerta ya está en la cuenta de la empresa; solo se muestra como referencia.",
        },
        {
          pregunta: "¿Qué pasa con los gastos que pagó de su bolsillo?",
          respuesta: "Se muestran aparte como «Gastos que pagó de su bolsillo»: no se descuentan del efectivo que entrega.",
        },
      ],
      claves: ["rendición del repartidor", "liquidar ruta", "entregar efectivo", "diferencia de caja", "faltante", "sobrante"],
    },

    "CAJ-08": {
      queHaces:
        "Registras y cuadras cada abono de Mercado Pago, del POS de tarjeta o el estado de cuenta de Yape y Plin contra los cobros que trae. La tabla muestra referencia y fecha, de dónde viene y a qué banco llega, bruto, comisión con IGV, neto al banco, cuántos cobros incluye con su diferencia, y estado. Al cerrar un abono, sus cobros quedan conciliados, se registra la comisión real y el neto entra al banco. Si no eliges fechas, ves los abiertos y los de los últimos 60 días.",
      acciones: [
        {
          boton: "Nuevo abono",
          hace: "Abre el formulario: «Origen», «Banco que recibe», «Fecha del abono», referencia, «Bruto (S/)», «Comisión real (S/)» e «IGV de la comisión (S/)» (vacío se calcula solo). Abajo marcas los cobros que incluye; vienen marcados los que ya debieron abonarse según los días de abono. Ves el neto al banco y la diferencia con el bruto. Solo aparece si tu rol gestiona la conciliación.",
        },
        {
          boton: "Clic en un abono",
          hace: "Abre su detalle con los montos, el cuadre (suma de los cobros y diferencia con el bruto), quién lo registró y lo cerró, y la lista de cobros.",
        },
        {
          boton: "Agregar … / quitar un cobro",
          hace: "En un abono abierto, marca cobros por conciliar y pulsa «Agregar», o quita un cobro con el ícono de papelera.",
        },
        {
          boton: "Cerrar abono",
          hace: "Concilia sus cobros y pasa el neto al banco. Si la suma de los cobros no cuadra con el bruto, pide un motivo de al menos 5 letras y queda «Con diferencia». No se cierra sin cobros ni con un cobro revertido dentro.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Desde», «Hasta», «Estado» y «Origen».",
        },
      ],
      pasos: [
        "Pulsa «Nuevo abono» y elige el origen (pasarela, POS o billetera) y el banco que recibe.",
        "Escribe la fecha, la referencia del abono y el bruto que muestra la liquidación o el estado de cuenta.",
        "Escribe la comisión real; el IGV se calcula solo si lo dejas vacío. En billeteras no hay comisión.",
        "Revisa los cobros marcados hasta que la diferencia con el bruto diga «Cuadra», y pulsa «Registrar abono».",
        "En el detalle, agrega o quita cobros si hace falta y pulsa «Cerrar abono».",
      ],
      dudas: [
        {
          pregunta: "¿Por qué la comisión real es distinta de la estimada?",
          respuesta:
            "Al cobrar se estima la comisión con el porcentaje de la cuenta. Al cerrar el abono se toma la comisión real que cobró la pasarela o el POS y se reparte entre sus cobros según su monto; el monto del cobro no cambia.",
        },
        {
          pregunta: "Un cobro del abono está mal, ¿puedo revertirlo?",
          respuesta: "Un cobro dentro de un abono no se revierte. Quítalo primero del abono abierto; un abono cerrado ya no cambia.",
        },
      ],
      claves: ["abono Mercado Pago", "liquidación de la pasarela", "POS Visa", "comisión", "neto al banco", "conciliar"],
    },

    "CAJ-09": {
      queHaces:
        "Ves los cobros por Yape, Plin, tarjeta, Mercado Pago o transferencia que todavía no se cruzan con su abono o con el banco, del más antiguo al más nuevo. Arriba están «Por conciliar» y los cobros con más días que el plazo de alerta. En «Por cuenta» ves cuánto falta en cada cuenta y su cobro más antiguo. En la tabla, la antigüedad sale en rojo cuando pasa el plazo, y «En abono» marca los que ya están en un abono abierto. Es una pantalla de consulta: la conciliación se hace en Abonos de pasarela y adquirente.",
      acciones: [
        { boton: "Tarjetas «Por cuenta»", hace: "Púlsala para ver solo los cobros de esa cuenta; púlsala otra vez para quitar el filtro." },
        {
          boton: "Filtros «Cuenta» y «Antigüedad»",
          hace: "Filtra por cuenta o deja solo los cobros que pasan el plazo de alerta. El buscador encuentra por cobro, operación o cliente.",
        },
        { boton: "Clic en un cobro", hace: "Abre su detalle, igual que en la pantalla Cobros." },
        {
          boton: "Conciliar con el banco",
          hace: "En el detalle de un cobro por transferencia (que llegó directo a una cuenta bancaria). Pide la fecha y el número de operación de su línea en el estado de cuenta y lo deja «Conciliado», con quién lo hizo. Solo con el permiso de conciliar.",
        },
      ],
      pasos: [
        "Revisa la cifra de cobros atrasados.",
        "Pulsa la cuenta con más atraso en «Por cuenta».",
        "Busca esos cobros en el estado de cuenta o en la liquidación de la pasarela.",
        "Si son de Yape, Plin, tarjeta o Mercado Pago, ve a Abonos de pasarela y adquirente y regístralos en su abono para conciliarlos.",
        "Si son transferencias a una cuenta del banco, abre cada cobro y pulsa «Conciliar con el banco» con la fecha y el número de operación del estado de cuenta.",
      ],
      dudas: [
        {
          pregunta: "¿Cuántos días son el plazo de alerta?",
          respuesta: "Lo define la configuración de la empresa; la pantalla lo muestra en la cifra «Con más de … días» y en el filtro «Antigüedad».",
        },
        {
          pregunta: "¿Cómo concilio una transferencia que llegó al banco?",
          respuesta: "Una transferencia no tiene abono: el dinero llega directo a tu cuenta bancaria. Abre el cobro, pulsa «Conciliar con el banco» y copia la fecha y el número de operación que salen en el estado de cuenta. La misma operación no se puede usar en dos cobros de la misma cuenta.",
        },
      ],
      claves: ["sin conciliar", "cobros pendientes", "cruce bancario", "antigüedad", "alerta de conciliación"],
    },

    "CAJ-10": {
      queHaces:
        "Ves los clientes con saldo a favor: pagaron más que el peso real, dejaron un sobrante de un cobro o tienen una nota de crédito. Arriba está el «Saldo a favor total». La tabla muestra el cliente, su último movimiento y el saldo. Al abrir un cliente puedes ver sus movimientos, usar el saldo en un pedido o comprobante, o devolverlo.",
      acciones: [
        {
          boton: "Clic en un cliente",
          hace: "Abre su saldo. El buscador encuentra por nombre, documento o celular.",
        },
        {
          boton: "Pestaña «Movimientos»",
          hace: "Lista cada entrada y salida del saldo (pagó de más, nota de crédito, usado en una compra, devolución, reverso de cobro) con fecha, quién lo hizo y el motivo.",
        },
        {
          boton: "Pestaña «Usar»",
          hace: "Elige el pedido o comprobante del cliente y el monto, hasta lo que falta pagar y lo que alcanza el saldo, y pulsa «Usar». Aparece si tu rol registra cobros.",
        },
        {
          boton: "Pestaña «Devolver» / «Registrar devolución»",
          hace: "Registra una devolución ya hecha al cliente: monto, cuenta de donde sale (solo banco o billetera, por transferencia o Yape), número de operación y motivo de al menos 5 letras. Aparece solo si tienes permiso de devolución.",
        },
      ],
      pasos: [
        "Busca al cliente y ábrelo.",
        "Revisa sus movimientos para entender de dónde viene el saldo.",
        "Para usarlo, ve a «Usar», elige el pedido o comprobante, revisa el monto y pulsa «Usar».",
        "Para devolverlo, primero haz la transferencia o el Yape al cliente.",
        "Luego ve a «Devolver», escribe el monto, la cuenta, el número de operación y el motivo, y pulsa «Registrar devolución».",
      ],
      dudas: [
        {
          pregunta: "¿Puedo devolver el saldo a favor en efectivo?",
          respuesta: "No. El saldo a favor se devuelve solo por transferencia o Yape, desde una cuenta bancaria o la billetera de la empresa.",
        },
        {
          pregunta: "¿Por qué no veo la pestaña «Devolver»?",
          respuesta: "Devolver dinero requiere un permiso especial. Si lo necesitas, pídeselo a gerencia.",
        },
      ],
      claves: ["saldo a favor", "pagó de más", "devolución", "nota de crédito", "crédito del cliente", "reembolso"],
    },

    "CAJ-11": {
      queHaces:
        "Ves los comprobantes con saldo por cobrar: el total menos las notas de crédito y los cobros aplicados. Arriba están «Por cobrar», «Vencido», «31 a 60 días» y «Más de 60 días» (la antigüedad se cuenta desde la emisión). En «Por cliente» ves los clientes que más deben. La tabla muestra comprobante, cliente y vendedora, emisión, vencimiento con los días vencidos, antigüedad y saldo. Si tu rol no ve toda la cartera, solo ves los comprobantes de tus ventas.",
      acciones: [
        { boton: "Exportar", hace: "Descarga en Excel las cuentas por cobrar con los filtros que tengas puestos." },
        {
          boton: "Registrar cobro",
          hace: "Abre Registrar cobro; si elegiste un cliente en «Por cliente», llega ya elegido. Aparece si tu rol registra cobros.",
        },
        {
          boton: "Tarjetas «Por cliente»",
          hace: "Púlsala para ver solo los comprobantes de ese cliente; «Ver todos» quita el filtro.",
        },
        {
          boton: "Filtros «Antigüedad» y «Vencimiento»",
          hace: "Filtra por tramo (0 a 30, 31 a 60 o más de 60 días) o deja solo los vencidos. El buscador encuentra por comprobante, cliente o documento.",
        },
        { boton: "Clic en un comprobante", hace: "Te lleva a Registrar cobro con ese cliente elegido, si tu rol registra cobros." },
      ],
      pasos: [
        "Revisa las cifras de arriba para ver cuánto está vencido.",
        "Usa «Solo vencidos» o el tramo «Más de 60 días» para priorizar.",
        "Pulsa un cliente en «Por cliente» para ver todo lo que debe.",
        "Cuando el cliente pague, pulsa «Registrar cobro» y aplícalo a sus comprobantes.",
      ],
      dudas: [
        {
          pregunta: "¿Por qué no veo a todos los clientes?",
          respuesta: "Si tu rol no tiene acceso a toda la cartera, solo ves los comprobantes de las ventas que hiciste tú.",
        },
      ],
      claves: ["cuentas por cobrar", "deudas", "cartera", "crédito", "vencidos", "cobranza", "morosos"],
    },

    "CAJ-12": {
      queHaces:
        "Ves y registras los movimientos de dinero entre cuentas de la empresa: depositar el efectivo de la caja al banco, reponer la caja chica, pasar de una billetera al banco. La tabla muestra fecha y referencia, de qué cuenta a cuál, motivo y quién lo registró, tipo y monto. Las liquidaciones del repartidor y los abonos crean su traslado solos y salen con su tipo.",
      acciones: [
        {
          boton: "Nuevo traslado",
          hace: "Abre el formulario: «Sale de», «Entra a» (otra cuenta), «Monto (S/)», «Fecha» (no futura), «Referencia» (número de depósito u operación) y «Motivo». Aparece si tu rol puede editar en Caja.",
        },
        {
          boton: "Filtros de la tabla",
          hace: "Filtra por «Desde», «Hasta», «Cuenta» y «Tipo» («Manual», «Liquidación del repartidor» o «Abono»). El buscador encuentra por referencia, motivo o cuenta.",
        },
      ],
      pasos: [
        "Pulsa «Nuevo traslado».",
        "Elige la cuenta de donde sale el dinero y la cuenta a la que entra.",
        "Escribe el monto y, si no es de hoy, la fecha.",
        "Escribe la referencia del depósito u operación y el motivo.",
        "Pulsa «Registrar traslado».",
      ],
      dudas: [
        {
          pregunta: "¿Puedo sacar dinero de la caja del repartidor con un traslado?",
          respuesta: "No. La caja del repartidor se mueve solo con su liquidación, en Liquidación del repartidor.",
        },
      ],
      claves: ["depósito al banco", "traslado", "reponer caja chica", "mover dinero", "transferencia interna"],
    },

    "CAJ-13": {
      queHaces:
        "Ves el resumen del día por cuenta y por medio de pago. Arriba están «Cobrado», «Revertido», «Trasladado» (con lo conciliado) y «Diferencias». La tabla muestra cada cuenta con lo cobrado, revertido, traslados que entran y salen, conciliado y el saldo hoy. Abajo tienes «Por medio de pago» con la comisión estimada y «Diferencias del día» de liquidaciones, cierres de turno del mostrador y abonos. Es una pantalla de consulta: cada diferencia se revisa en su pantalla.",
      acciones: [
        { boton: "Día", hace: "Elige el día del cierre. Al entrar se ve hoy; no se eligen días futuros." },
        { boton: "Local", hace: "Si trabajas en más de un local, muestra solo uno." },
        {
          boton: "Número de una diferencia",
          hace: "Te lleva a la pantalla donde se revisa: Liquidación del repartidor, Abonos de pasarela y adquirente o el cierre de turno del Mostrador.",
        },
      ],
      pasos: [
        "Elige el día y, si aplica, el local.",
        "Revisa las cifras: cuánto se cobró, cuánto se revirtió y cuánto se trasladó.",
        "Revisa la tabla por cuenta y compara el saldo con lo que hay en caja o en el banco.",
        "Mira «Por medio de pago» para ver cuánto entró por cada medio.",
        "Si hay «Diferencias del día», pulsa cada una para revisarla en su pantalla.",
      ],
      dudas: [
        {
          pregunta: "¿Este cierre bloquea los cobros del día?",
          respuesta: "No. Es un resumen de consulta: no cierra ni bloquea nada. Los cuadres se hacen en la liquidación del repartidor, los abonos y el cierre de turno del mostrador.",
        },
      ],
      claves: ["cierre de caja", "arqueo", "resumen del día", "cuadre diario", "diferencias"],
    },
  },
  preguntas: [
    {
      pregunta: "¿Por qué el número de operación es obligatorio?",
      respuesta:
        "Con Yape, Plin, transferencia, tarjeta o pasarela, el número de operación permite cruzar el cobro con el banco o el abono y evita registrar el mismo pago dos veces: no se puede repetir en otro cobro vigente del mismo medio.",
    },
    {
      pregunta: "Registré mal un cobro, ¿lo puedo borrar?",
      respuesta:
        "Un cobro no se borra. Se revierte desde su detalle en la pantalla Cobros, con un motivo, y se vuelve a registrar bien. Un cobro del mostrador se corrige con una devolución en el Mostrador, y uno que está en un abono se quita primero del abono.",
    },
    {
      pregunta: "¿Qué es conciliar un cobro?",
      respuesta:
        "Es confirmar que el dinero de un cobro digital llegó de verdad: se cruza con el abono de Mercado Pago o del POS, o con el estado de cuenta de Yape y Plin, en Abonos de pasarela y adquirente. Los pendientes se ven en Conciliación pendiente.",
    },
    {
      pregunta: "¿Qué pasa con lo que sobra de un cobro?",
      respuesta:
        "Puedes dejarlo como saldo a favor del cliente (se usa o devuelve en Saldos a favor) o dejarlo sin aplicar para repartirlo después en Aplicar cobro.",
    },
    {
      pregunta: "¿Quién cambia los datos de Yape, Plin o la cuenta bancaria que ve el cliente?",
      respuesta:
        "Solo quien administra las cuentas, normalmente la gerencia, desde la pantalla Cuentas. El mensaje de pago toma esos datos tal cual, así nadie los escribe a mano.",
    },
  ],
};
