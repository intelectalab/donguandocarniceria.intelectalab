// Ayuda del módulo Consignación, segunda parte: de App · Retiros y devoluciones a Stock en puntos y vencimientos.
// Se une con la primera parte (resumen, preguntas y primeras pantallas) en contenido/csg.ts.
// Describe lo que cada pantalla muestra y hace hoy. En los textos no van códigos internos: solo nombres como los ve la persona.
import type { AyudaPantalla } from "../tipos";

export const pantallasCsg2: Record<string, AyudaPantalla> = {
  "CSG-10": {
    queHaces:
      "Es el paso Retiros de la app del visitador. Ves cada producto y lote del punto con su vencimiento y una marca «Lote retirado», «Vencido» o «Vence en N d» cuando toca. El sistema propone retirar todo lo que vence dentro de los días de retiro del contrato (3 si el contrato no dice otra cosa) y todo lote que calidad retiró del mercado; esas líneas salen resaltadas con la cantidad propuesta y su razón. Para cada línea registras el retiro por vencer y la devolución en buen estado. Lo devuelto y retirado vuelve al almacén de devoluciones del local; lo vencido no se vuelve a vender. Con la visita cerrada, ves el resultado del conteo.",
    acciones: [
      { boton: "Aplicar", hace: "Copia la cantidad propuesta en «Retiro por vencer» con su razón como motivo." },
      { boton: "Retiro por vencer", hace: "Cantidad que sacas del punto porque vence pronto, está vencida o el lote fue retirado." },
      {
        boton: "Devolución en buen estado",
        hace: "Cantidad que el punto devuelve sin problema (por ejemplo, por baja rotación). Si pones una cantidad, el motivo es obligatorio para cerrar la visita.",
      },
      {
        boton: "Cerrar visita",
        hace: "Igual que en el Conteo: registra todo junto. Lo devuelto y retirado no puede superar lo que debía haber en el punto.",
      },
    ],
    pasos: [
      "Registra la llegada y haz el conteo.",
      "Abre el paso «Retiros».",
      "En las líneas resaltadas, pulsa «Aplicar» o escribe otra cantidad.",
      "Si el punto devuelve algo en buen estado, escribe la cantidad y el motivo.",
      "Saca físicamente la mercadería y pulsa «Cerrar visita» cuando termines los demás pasos.",
    ],
    dudas: [
      {
        pregunta: "¿Los retiros cuentan como venta?",
        respuesta:
          "No. Lo devuelto y retirado se resta antes de calcular lo vendido, así que no se le factura al punto. Sí cuenta como merma en la rentabilidad del punto.",
      },
    ],
    claves: ["retiro de productos", "devolución del punto", "productos vencidos", "por vencer", "lote retirado", "merma", "recojo de mercadería"],
  },

  "CSG-11": {
    queHaces:
      "Es el paso Fotos y equipo de la app del visitador. En «Fotos de la exhibición» tomas las fotos del anaquel y ves cuántas llevas frente al mínimo que pide la empresa (al menos una). Luego aparece un panel por cada equipo prestado al punto, con su código y tipo: ahí escribes la temperatura que marca el termómetro y tomas la foto del equipo. La última lectura se muestra en rojo si una congeladora está sobre −15 °C. Puedes ver cada foto tomada con su fecha y hora.",
    acciones: [
      {
        boton: "Tomar foto",
        hace: "Abre la cámara para una foto de la exhibición. Acepta PNG, JPG o WEBP de hasta 4 MB. Solo con la visita en curso.",
      },
      {
        boton: "Foto del equipo",
        hace: "Primero escribe la «Temperatura (°C)» (entre −40 y 30); luego abre la cámara. Sin temperatura no se toma la foto.",
      },
      { boton: "Ver foto", hace: "Muestra una foto ya tomada en la visita." },
      {
        boton: "Cerrar visita",
        hace: "No deja cerrar si faltan fotos de exhibición o la foto de algún equipo prestado. Al cerrar, la temperatura pasa a ser la última revisión del equipo.",
      },
    ],
    pasos: [
      "Abre el paso «Fotos y equipo».",
      "Pulsa «Tomar foto» y fotografía la exhibición hasta llegar al mínimo.",
      "En cada equipo, lee el termómetro y escribe la temperatura.",
      "Pulsa «Foto del equipo» y toma la foto mostrando el termómetro.",
      "Revisa que ningún equipo diga que falta su foto.",
    ],
    dudas: [
      {
        pregunta: "¿Qué hago si la congeladora marca más de −15 °C?",
        respuesta:
          "Registra la lectura igual: queda en rojo en Equipos prestados para que se revise el equipo. Avisa a tu supervisora.",
      },
    ],
    claves: ["fotos de exhibición", "foto del anaquel", "temperatura", "termómetro", "foto de congeladora", "evidencia de visita"],
  },

  "CSG-12": {
    queHaces:
      "Es el paso Reposición de la app del visitador. Después de cerrar la visita, ves por cada producto habilitado del contrato cuánto hay, cuánto vende por día, en cuántos días es la próxima visita, el máximo del punto y la cantidad sugerida. El sugerido es la venta diaria de las últimas 4 semanas por los días hasta la próxima visita, más 2 días de seguridad, menos lo contado, sin pasar el máximo. Abajo ves el valor de la reposición a precio al punto. Si ya se creó la entrega, aparece su número con un enlace.",
    acciones: [
      {
        boton: "Llevar",
        hace: "Cantidad a reponer de cada producto. Si la cambias respecto del sugerido, pide un motivo. Si deja al punto sobre su máximo, pide otro motivo y autorización de gerencia.",
      },
      {
        boton: "Crear entrega de reposición",
        hace: "Solo con la visita cerrada. Crea una entrega en borrador con fecha de la visita, tomando los lotes que vencen primero. Exige que tu rol haga visitas y despache entregas, y que el punto tenga contrato vigente y no tenga más de 15 días de mora. Después falta registrar la guía y despachar en Nueva entrega.",
      },
    ],
    pasos: [
      "Cierra la visita en el paso Conteo o Retiros.",
      "Abre el paso «Reposición» y revisa el sugerido de cada producto.",
      "Ajusta «Llevar» si hace falta y escribe el motivo del cambio.",
      "Pulsa «Crear entrega de reposición».",
      "En Nueva entrega, registra la guía y despacha lo que traes en el vehículo.",
    ],
    dudas: [
      {
        pregunta: "¿Por qué dice «Cierra la visita para crear la reposición»?",
        respuesta: "La reposición se calcula con el conteo final; hasta cerrar la visita solo ves el sugerido.",
      },
      {
        pregunta: "¿Por qué el sugerido sale cero?",
        respuesta: "Con lo que hay en el punto alcanza hasta la próxima visita, o el punto ya está en su máximo.",
      },
    ],
    claves: ["reposición", "pedido sugerido", "reabastecer punto", "cuánto llevar", "rotación", "entrega del mismo día"],
  },

  "CSG-13": {
    queHaces:
      "Ves lo vendido por los puntos y lo que falta facturar. Se factura lo vendido, no lo entregado, y el plazo corre desde la primera venta del período: 9 días hábiles, sin contar sábados, domingos ni feriados. Arriba tienes cuatro cifras: «Por facturar» (neto y cantidad de liquidaciones no facturadas), «Vencidas o en rojo», «Días hábiles promedio» de la venta a la factura en el mes y «Facturadas tarde» en el mes. El panel «Ventas por liquidar» lista los puntos con conteos cerrados aún sin liquidación: cuántos conteos, la primera venta, el día límite, el semáforo y el importe. Cada liquidación muestra su número y punto, el período con la primera venta, el estado (Por aprobar, Aprobada, Facturada o Anulada), lo vendido, la comisión, el neto a facturar, la fecha límite con la factura y el semáforo: verde a tiempo, ámbar si faltan 2 días hábiles o menos, rojo si venció. Las anuladas no aparecen salvo que filtres por ellas.",
    acciones: [
      {
        boton: "Liquidar",
        hace: "Junta todos los conteos por liquidar del punto en una liquidación por aprobar: vendido por precio al punto, menos la comisión del contrato (con su escala según la venta del mes). Te lleva a su detalle. Solo si tu rol aprueba liquidaciones.",
      },
      {
        boton: "Filtros «Estado», «Plazo» y «Punto»",
        hace: "«Plazo» deja solo vencidas, por vencer, a tiempo, facturadas a tiempo o facturadas tarde; se aplica a la lista de liquidaciones, no al panel de ventas por liquidar.",
      },
      { boton: "Tarjeta «Vencidas o en rojo»", hace: "Filtra las liquidaciones vencidas." },
      { boton: "Clic en una liquidación", hace: "Abre su detalle." },
    ],
    pasos: [
      "Revisa el panel «Ventas por liquidar», empezando por las que están en rojo o ámbar.",
      "Pulsa «Liquidar» en el punto.",
      "En el detalle, revisa las líneas y apruébala.",
      "Registra la factura antes del día límite.",
      "Vuelve aquí y revisa que no queden liquidaciones en rojo.",
    ],
    dudas: [
      {
        pregunta: "¿Quién se entera de una liquidación vencida?",
        respuesta: "El sistema avisa una vez a administración y a la contadora cuando una liquidación por aprobar o aprobada pasa su día límite.",
      },
      {
        pregunta: "¿Por qué no veo una liquidación anulada?",
        respuesta: "La lista oculta las anuladas. Elige «Anulada» en el filtro «Estado» para verlas.",
      },
    ],
    claves: ["liquidación", "facturar consignación", "plazo de facturación", "9 días hábiles", "semáforo", "por facturar", "ventas por liquidar"],
  },

  "CSG-14": {
    queHaces:
      "Ves una liquidación completa: número, punto, RUC, contrato y período, con su estado. Las cifras muestran lo vendido por el punto con la cantidad de líneas, la comisión del punto (o «Contrato a margen»), el neto a facturar y la fecha límite con su semáforo. La tabla tiene cada línea por producto y lote: la fecha del conteo y de la venta, el cálculo «había + entregado − contado − devuelto y retirado», lo vendido, el precio y el importe. El panel «Factura» lista las líneas de la factura por producto al precio neto de comisión (cuadran con el neto), el comprobante, la fecha de emisión, el estado en SUNAT y el plazo; el panel «Aprobación» muestra quién aprobó, cuándo y la primera venta del período. Si está anulada, ves el motivo y la nota de crédito.",
    acciones: [
      {
        boton: "Aprobar",
        hace: "Solo en liquidaciones por aprobar y si tu rol aprueba liquidaciones. Confirma el neto que se facturará al punto.",
      },
      {
        boton: "Registrar factura",
        hace: "Solo en liquidaciones aprobadas y si tu rol factura. Mientras la facturación electrónica no esté conectada, escribes la serie y número de la factura emitida (empieza con F, por ejemplo F001-00000052) y la fecha de emisión. Si esa factura ya existe en el sistema para el cliente, debe tener el mismo total que el neto.",
      },
      {
        boton: "Anular",
        hace: "Pide un motivo y deja los conteos otra vez por liquidar. Si la liquidación ya está facturada, exige además el número de la nota de crédito emitida y solo la puede anular quien factura.",
      },
    ],
    pasos: [
      "Revisa las líneas: que el cálculo de cada producto tenga sentido.",
      "Comprueba la comisión y el neto a facturar.",
      "Pulsa «Aprobar».",
      "Emite la factura por el neto y pulsa «Registrar factura» con su serie, número y fecha.",
      "Revisa que el plazo diga «Facturada a tiempo».",
    ],
    dudas: [
      {
        pregunta: "¿Por qué la factura no lleva el precio al punto completo?",
        respuesta:
          "En contratos con comisión, cada producto se factura al precio al punto menos la comisión, para que el total sea el neto a facturar.",
      },
      {
        pregunta: "Me equivoqué en una liquidación ya facturada, ¿qué hago?",
        respuesta: "Emite la nota de crédito y anula la liquidación con su número. Los conteos vuelven a quedar por liquidar y puedes liquidarlos de nuevo.",
      },
    ],
    claves: ["detalle de liquidación", "aprobar liquidación", "registrar factura", "nota de crédito", "anular liquidación", "neto a facturar"],
  },

  "CSG-15": {
    queHaces:
      "Ves el ranking del mes de los puntos (sin prospectos), ordenado por venta, con trofeo para los tres primeros. Cada punto muestra la venta, la meta con su barra de avance (o «Sin meta»), la comisión con su porcentaje y el tramo alcanzado, el porcentaje vendido sobre lo entregado, las visitas cumplidas, la rotación en días y el margen neto. Abajo, «Escalas de comisión por contrato» muestra cada contrato vigente a comisión con su comisión base y sus tramos. La escala sube la comisión cuando la venta del mes pasa un tramo; el texto de arriba explica si el porcentaje del tramo se aplica a toda la venta del mes o solo a la parte que cae en cada tramo.",
    acciones: [
      { boton: "Mes", hace: "Elige el mes del ranking." },
      {
        boton: "Meta",
        hace: "Pone o cambia la venta meta del punto para el mes elegido. Debe ser mayor que cero. Solo si tu rol aprueba contratos.",
      },
      {
        boton: "Tramo",
        hace: "Agrega un tramo a la escala: desde qué venta mensual y qué comisión (de 0 a 100 %). Dos tramos del mismo contrato no pueden empezar en el mismo monto. Solo si tu rol aprueba contratos.",
      },
      { boton: "Quitar tramo", hace: "Borra un tramo de la escala." },
    ],
    pasos: [
      "Elige el mes.",
      "Revisa el ranking: venta, avance de la meta y margen neto.",
      "Pulsa «Meta» en un punto y escribe su venta meta.",
      "En la escala del contrato, pulsa «Tramo» y escribe desde qué venta y qué comisión.",
    ],
    dudas: [
      {
        pregunta: "¿Cuándo se aplica la escala?",
        respuesta:
          "Al crear la liquidación: se suma la venta ya liquidada del mes más la nueva, y con ese total se busca el tramo alcanzado.",
      },
      {
        pregunta: "¿Por qué un contrato no aparece en las escalas?",
        respuesta: "Solo salen los contratos vigentes a comisión. Los contratos a margen no tienen escala.",
      },
    ],
    claves: ["incentivos", "metas de venta", "ranking de puntos", "escala de comisión", "tramos", "bonificación"],
  },

  "CSG-16": {
    queHaces:
      "Ves cuánto deja cada punto (sin prospectos) mes a mes. Hay una columna por mes con el margen neto (en rojo si es negativo) y la venta. El margen neto es la venta menos la comisión, menos el costo de las visitas hechas (15 soles por visita si el punto no tiene otro costo) y menos lo devuelto y retirado valorizado a costo. La columna «Último mes» desglosa comisión, mermas y visitas, con el porcentaje vendido de lo entregado y la rotación. Luego ves el margen en % y la recomendación: «Mantener» (margen de 45 % o más), «Renegociar» (de 25 % a menos de 45 %), «Cerrar o cambiar surtido» (menos de 25 %) o «Sin venta».",
    acciones: [
      { boton: "Hasta el mes", hace: "Elige el último mes que se muestra; vacío es el mes actual." },
      { boton: "Meses", hace: "Muestra 3, 6 o 12 meses." },
      { boton: "Clic en un punto", hace: "Abre la ficha del punto." },
    ],
    pasos: [
      "Elige hasta qué mes y cuántos meses quieres ver.",
      "Busca los puntos con margen en rojo o con recomendación «Cerrar o cambiar surtido».",
      "Revisa en «Último mes» si el problema es la comisión, las mermas o las visitas.",
      "Abre la ficha del punto para decidir: renegociar el contrato, cambiar productos o cerrarlo.",
    ],
    dudas: [
      {
        pregunta: "¿El margen neto descuenta el costo de la mercadería vendida?",
        respuesta:
          "No. Aunque el texto de la pantalla lo menciona, el cálculo es venta menos comisión, menos visitas y menos lo devuelto y retirado a costo.",
      },
    ],
    claves: ["rentabilidad", "margen por punto", "punto no rentable", "costo de visitas", "mermas", "cerrar punto", "renegociar"],
  },

  "CSG-17": {
    queHaces:
      "Ves todo lo nuestro que está en los puntos (sin los cerrados), por punto, producto y lote, empezando por los lotes retirados y los que vencen antes. Arriba tienes cuatro cifras: «Valor en puntos» con la cantidad de lotes, «Por retirar» (vencen en 3 días o menos), «Vencidos en el punto» y «Lotes retirados», que generan visita urgente. Cada línea muestra el punto, el producto con su código y lote, la cantidad, el vencimiento con los días que faltan o que pasaron, la alerta («Lote retirado: visita urgente», «Vencido», «Retirar» o «En vida útil») y el valor a precio al punto con su costo. Si eres visitador, solo ves tus puntos.",
    acciones: [
      { boton: "Filtros «Punto» y «Alerta»", hace: "Dejan solo un punto o un tipo de alerta: retirar en la visita, vencido o lote retirado." },
      { boton: "Tarjetas «Por retirar», «Vencidos en el punto» y «Lotes retirados»", hace: "Filtran la lista por esa alerta." },
      { boton: "Clic en una línea", hace: "Abre la ficha del punto." },
    ],
    pasos: [
      "Pulsa «Lotes retirados» para ver primero lo que calidad sacó del mercado.",
      "Pulsa «Por retirar» y «Vencidos en el punto» para ver qué sacar en las próximas visitas.",
      "Filtra por punto para preparar la visita.",
      "En la visita, retira esos lotes en el paso Retiros.",
    ],
    claves: ["stock en puntos", "vencimientos", "lotes por vencer", "recall", "lote retirado", "inventario en consignación", "valor en puntos"],
  },
};
