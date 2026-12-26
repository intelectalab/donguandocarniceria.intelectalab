import { ESENCIALES, pantallasDelDia, type PantallaDelDia } from "./menuDia";
import type { GrupoDelMenu } from "./modulos";

/**
 * «Tu día, paso a paso»: las mismas pantallas de «Lo de todos los días» de cada puesto, dichas como tareas y en el orden en
 * que se hacen. No quita ni cambia pantallas ni menús: solo agrega cómo se llama la tarea en palabras del negocio y para
 * qué sirve. El nombre de la pantalla se muestra al lado, para que la persona la reconozca en el menú.
 */
const TAREA: Record<string, [tarea: string, paraQue: string]> = {
  // Ventas
  "PED-14": ["Ver cómo van los pedidos de hoy", "Cuántos faltan preparar, cuáles están en ruta y cuáles se atrasan."],
  "PED-01": ["Buscar un pedido", "Por número, cliente o celular, y ver en qué está."],
  "PED-02": ["Tomar un pedido", "Elige al cliente, los cortes y la hora de entrega."],
  "PED-10": ["Aprobar descuentos", "Los que pidió tu equipo y pasan de su límite."],
  "CLI-01": ["Buscar o registrar un cliente", "Con su celular basta."],
  "CRM-01": ["Responder a los clientes", "Los mensajes de WhatsApp y redes, en un solo lugar."],
  "CRM-05": ["Atender a los interesados", "Personas que preguntaron y todavía no compran."],
  "CRM-06": ["Ver a quién le falta responder", "Los chats que esperan y cómo va cada vendedora."],
  "CRM-17": ["Hacer mis pendientes", "Llamadas por devolver y clientes por volver a buscar."],
  "WEB-04": ["Revisar los pedidos de la tienda web", "Los que entraron y si alguno tuvo un problema."],
  "CAT-09": ["Elegir qué se vende en la web", "Los productos, su foto y su descripción."],
  "CAT-13": ["Ordenar los productos por categoría", "Res, pollo, cerdo: cómo salen en la caja y en la web."],
  // Mostrador
  "POS-01": ["Abrir mi caja", "Cuenta con cuánto efectivo empiezas."],
  "POS-02": ["Hacer una venta", "Elige el corte, pésalo y cobra."],
  "POS-07": ["Cerrar mi caja", "Cuenta el dinero y mira si cuadra."],
  "POS-09": ["Devolver una compra", "El cliente trae el producto y le regresas su dinero."],
  "POS-10": ["Ver o reimprimir mis ventas", "Las boletas de tu turno."],
  "POS-12": ["Entregar un pedido que recogen aquí", "Búscalo, cobra lo que falta y entrégalo."],
  // Dinero
  "CAJ-03": ["Ver lo que nos pagaron", "Cada pago, con su fecha y si fue en efectivo, Yape o banco."],
  "CAJ-11": ["Ver quién nos debe", "Cuánto debe cada cliente y desde cuándo."],
  "CAJ-13": ["Revisar si la caja cuadró", "Lo cobrado en el día y si falta o sobra."],
  "GAS-03": ["Aprobar gastos", "Los que registró tu equipo y esperan tu visto bueno."],
  "GAS-09": ["Revisar gastos observados", "Los que no tienen boleta o factura válida."],
  "COM-09": ["Ver a quién le debemos", "Las facturas de proveedores y cuándo vencen."],
  "CSG-13": ["Cobrar lo que se vendió en las bodegas", "Lo vendido en cada punto, su comisión y lo que te toca."],
  "FAC-01": ["Buscar una boleta o factura", "Descárgala, envíala o mira si SUNAT la aceptó."],
  "FAC-12": ["Ver las boletas y facturas del mes", "El total por tipo, listo para bajar a Excel."],
  "SUS-01": ["Ver mi plan y mis pagos", "Qué plan tienes y cuándo toca pagar."],
  // Contabilidad
  "CNT-03": ["Ver los registros contables", "Los asientos: quién los hizo y quién los aprobó."],
  "CNT-05": ["Clasificar los documentos pendientes", "Los que el sistema no pudo registrar solo."],
  "CNT-07": ["Comparar las ventas con SUNAT", "Lo que emitiste frente a lo que propone el SIRE."],
  "CNT-12": ["Cerrar el mes", "La lista de lo que falta para cerrarlo."],
  "CNT-16": ["Ver cómo va la contabilidad", "Lo que está al día y lo que falta."],
  // Tableros
  "TAB-01": ["Ver cómo va el negocio", "Ventas, pedidos y costos en una sola página."],
  "TAB-02": ["Ver cómo van mis ventas", "Lo que vendiste, por canal y por día."],
  "TAB-03": ["Ver cómo va el equipo", "Ventas y tiempo de respuesta de cada vendedora."],
  "TAB-04": ["Ver cómo va el reparto", "Entregas a tiempo, no entregadas y cuánto cuestan."],
  "TAB-05": ["Ver cómo va el almacén", "Pedidos preparados, errores y demoras."],
  "TAB-06": ["Ver si la publicidad funciona", "Cuánto gastas y cuántas ventas trae."],
  "TAB-11": ["Ver qué se vende y cuánto se gana", "Por corte, por local y por vendedora."],
  // Almacén y preparación
  "ALM-02": ["Ver cuánta carne hay", "Lo que queda de cada producto y cuándo vence."],
  "ALM-04": ["Registrar lo que llegó", "Peso, temperatura y fecha de vencimiento."],
  "ALM-07": ["Enviar o recibir de otro local", "Lo que sale y lo que llega entre tus locales."],
  "ALM-08": ["Contar lo que hay en cámara", "Cuentas, y el sistema te dice si falta o sobra."],
  "ALM-09": ["Anotar lo que se perdió", "Merma: lo que se malogró, se cayó o se venció."],
  "ALM-11": ["Ver qué vence pronto", "Lo que debes sacar o vender primero."],
  "PRE-03": ["Ver qué lleva cada pedido", "Los cortes, las notas y cuántas bolsas."],
  "PRE-04": ["Armar un pedido", "Pasa cada paquete por el lector: verde es correcto."],
  "PRE-05": ["Pesar un pedido", "Anota el peso real de cada corte."],
  "PRE-07": ["Revisar un pedido armado", "Compruébalo y tómale la foto."],
  "PRE-08": ["Cargar el vehículo", "Sube las bolsas en el orden de la ruta."],
  "PRE-11": ["Ver qué falta preparar hoy", "Los pedidos del día y cuáles van atrasados."],
  // Reparto
  "DEL-01": ["Armar las rutas de hoy", "Junta los pedidos por zona en el mapa."],
  "DEL-02": ["Asignar los repartidores", "Quién sale con cada ruta y en qué vehículo."],
  "DEL-04": ["Ver mi ruta de hoy", "Todas tus paradas y cuántas te faltan."],
  "DEL-05": ["Hacer mi próxima entrega", "Cómo llegar, a quién llamar y cuánto cobrar."],
  "DEL-06": ["Entregar el dinero", "Lo cobrado en la ruta, al volver al local."],
  "DEL-07": ["Ver dónde están los repartidores", "En el mapa, con lo que llevan entregado."],
  "DEL-16": ["Resolver lo que no se entregó", "Por qué falló y para cuándo se reprograma."],
  "DEL-17": ["Anotar un gasto de la ruta", "Combustible, peaje o estacionamiento."],
  "DEL-21": ["Escribir a la oficina", "Si tienes un problema en el camino."],
  "DEL-22": ["Leer los mensajes de los repartidores", "Lo que te escriben desde la ruta."],
  "DEL-23": ["Confirmar pagos por banco", "Transferencias que hay que revisar antes de entregar."],
  "DEL-24": ["Recibir lo que el cliente rechazó", "Vuelve al local y se decide qué hacer."],
  // Compras
  "COM-01": ["Buscar o registrar un proveedor", "Sus datos y qué te vende."],
  "COM-03": ["Ver qué hay que comprar", "Lo que pidieron el almacén y la producción."],
  "COM-04": ["Hacer una orden de compra", "Qué pides, a quién y a qué precio."],
  "COM-06": ["Recibir una compra", "Compara lo que llegó con lo que pediste."],
  "COM-12": ["Ver cómo van las compras", "Precios, demoras y proveedores."],
  // Producción y calidad
  "PRO-02": ["Planear la semana", "Cuánto producir según los pedidos y lo que queda."],
  "PRO-04": ["Ver qué toca producir", "Las órdenes del día y cómo va cada una."],
  "PRO-05": ["Crear una orden de producción", "Qué se va a hacer, cuánto y con qué receta."],
  "PRO-08": ["Anotar lo que se produjo", "Los kilos que salieron y lo que se perdió."],
  "PRO-12": ["Ver cómo va la producción", "Kilos, costos y demoras."],
  "DES-04": ["Despiezar una pieza", "Pesa la pieza que entra y cada corte que sale."],
  "DES-09": ["Ver cuánto rinde el despiece", "Cuánta carne vendible sale de cada pieza."],
  "CAL-03": ["Hacer una revisión de calidad", "Responde la lista y toma las fotos."],
  "CAL-05": ["Anotar la temperatura", "De la cámara, la vitrina o el vehículo."],
  "CAL-06": ["Ver temperaturas fuera de rango", "Qué se salió, cuánto tiempo y qué carne afecta."],
  "CAL-07": ["Aprobar lotes para la venta", "Los retenidos: decides si se venden o no."],
  "CAL-08": ["Resolver problemas de calidad", "Qué pasó, por qué y quién lo corrige."],
  "CAL-13": ["Ver cómo va la calidad", "Revisiones, temperaturas y problemas abiertos."],
  // Consignación
  "CSG-06": ["Preparar una entrega para un punto", "Los productos que vas a dejar."],
  "CSG-08": ["Ver mis visitas de la semana", "A qué bodegas toca ir y qué día."],
  "CSG-09": ["Contar lo que queda en el punto", "Lo que falta es lo que se vendió."],
  "CSG-10": ["Retirar lo vencido o malogrado", "Y lo que está por vencer."],
  "CSG-11": ["Tomar las fotos del punto", "De la exhibición y del equipo prestado."],
  "CSG-12": ["Reponer productos", "Te sugiere cuánto dejar según lo que se vende."],
  // Publicidad
  "CMP-03": ["Ver mis campañas", "A quién se le envió y qué resultado dio."],
  "CMP-04": ["Crear una campaña", "Un mensaje para un grupo de clientes."],
  "ADS-05": ["Ver qué anuncio vende más", "Cuánto costó cada uno y cuántas ventas trajo."],
  // Personal
  "PER-05": ["Armar los horarios", "Quién trabaja cada día y quién descansa."],
  "PER-08": ["Revisar la asistencia de hoy", "Quién llegó, quién faltó y quién llegó tarde."],
  "PER-11": ["Ver comisiones y bonos", "Cuánto le toca a cada persona."],
  "PER-12": ["Pagar al personal", "Lo que se le paga a cada uno y sus descuentos."],
  "MAE-01": ["Buscar o registrar un trabajador", "Sus datos, su puesto y su local."],
  // Administración del sistema y auditoría
  "ONB-02": ["Terminar de configurar la empresa", "La lista de lo que falta, en orden."],
  "ONB-14": ["Invitar a una persona", "Le llega un correo para entrar al sistema."],
  "SEG-08": ["Ver quién usa el sistema", "Da acceso, cámbialo o quítalo."],
  "SEG-10": ["Ver qué puede hacer cada puesto", "Los permisos de cada rol."],
  "PLT-03": ["Ver los datos de la empresa", "RUC, razón social y dirección."],
  "PLT-04": ["Ver o agregar locales", "Tiendas, almacenes y plantas."],
  "PLT-08": ["Configurar la numeración de boletas", "Las series y por qué número van."],
  "WEB-09": ["Conectar la tienda web", "Para que sus pedidos entren solos."],
  "INT-12": ["Ver si todo está conectado", "WhatsApp, SUNAT, pagos: qué funciona y qué no."],
  "AUD-01": ["Ver quién cambió algo", "Qué decía antes y qué dice ahora."],
  "AUD-03": ["Ver quién entró al sistema", "Los ingresos y los intentos fallidos."],
  // Cliente empresarial
  "B2B-12": ["Ver productos y precios", "Con el precio acordado para tu empresa."],
  "B2B-13": ["Hacer un pedido", "Uno nuevo, o repite uno anterior."],
  "B2B-14": ["Ver en qué va mi pedido", "Su estado, el peso real y el monto."],
  "B2B-15": ["Ver cuánto debo", "Tus facturas y sus fechas de pago."],
  "B2B-16": ["Presentar un reclamo", "Con una foto, y sigue la respuesta."],
  "B2B-17": ["Dar acceso a mi equipo", "Las personas de tu empresa que hacen pedidos."],
};

/** El día de cada puesto, en orden. Las pantallas que falten aquí salen al final, en «También puedes»: nunca se pierde ninguna. */
const DIA: Record<string, [momento: string, codigos: string[]][]> = {
  GERENTE: [["Al empezar el día", ["PED-14", "TAB-01", "ALM-02"]], ["Durante el día", ["PED-01", "GAS-03", "DEL-07", "POS-02"]], ["Al cerrar", ["CAJ-13", "CAJ-11"]], ["Cada semana", ["TAB-11", "CSG-13", "CAT-13"]]],
  ADMINISTRACION: [["Al empezar el día", ["DEL-23", "GAS-03", "TAB-01"]], ["Durante el día", ["CAJ-03", "FAC-01", "CAJ-11"]], ["Al cerrar", ["CAJ-13"]], ["Cada semana", ["COM-09", "CSG-13", "TAB-11", "SUS-01"]]],
  SUPERVISORA_VENTAS: [["Al empezar el día", ["CRM-06", "PED-14"]], ["Durante el día", ["PED-10", "CRM-01", "PED-02", "PED-01", "CLI-01"]], ["Al cerrar", ["TAB-03", "TAB-11"]]],
  VENDEDORA: [["Al empezar el día", ["CRM-01", "CRM-17"]], ["Durante el día", ["PED-02", "CLI-01", "CRM-05", "PED-01"]], ["Al cerrar", ["TAB-02", "TAB-11"]]],
  CAJERO: [["Al empezar", ["POS-01"]], ["Durante tu turno", ["POS-02", "POS-12", "CLI-01", "POS-10", "POS-09"]], ["Al terminar", ["POS-07"]]],
  ALMACENERO: [["Al empezar el día", ["ALM-11", "ALM-02"]], ["Durante el día", ["ALM-04", "COM-06", "PRE-11", "ALM-07"]], ["Cuando haga falta", ["ALM-08", "ALM-09"]]],
  PREPARADOR: [["Al empezar", ["PRE-11", "PRE-03"]], ["Con cada pedido", ["PRE-04", "PRE-05", "PRE-07"]], ["Antes de que salga la ruta", ["PRE-08"]]],
  COORDINADOR_DELIVERY: [["Al empezar el día", ["DEL-01", "DEL-02", "DEL-23"]], ["Mientras reparten", ["DEL-07", "DEL-22", "DEL-16"]], ["Al cerrar", ["DEL-24", "TAB-04"]]],
  REPARTIDOR: [["Al salir", ["DEL-04"]], ["En la ruta", ["DEL-05", "DEL-17", "DEL-21"]], ["Al volver", ["DEL-06"]]],
  MARKETING: [["Al empezar el día", ["TAB-06", "CRM-05", "WEB-04"]], ["Para vender más", ["CMP-04", "CMP-03", "CAT-09"]], ["Cada semana", ["ADS-05", "TAB-11"]]],
  JEFE_PRODUCCION: [["Al empezar el día", ["PRO-04", "PRO-12"]], ["Durante el día", ["PRO-05", "DES-04"]], ["Cada semana", ["PRO-02", "DES-09", "TAB-05"]]],
  OPERARIO_PRODUCCION: [["Al empezar", ["PRO-04", "CAL-05"]], ["Durante el día", ["DES-04", "PRO-08"]]],
  CALIDAD: [["Al empezar el día", ["CAL-06", "CAL-05"]], ["Durante el día", ["CAL-03", "CAL-07", "CAL-08"]], ["Cada semana", ["CAL-13"]]],
  COMPRAS: [["Al empezar el día", ["COM-03"]], ["Durante el día", ["COM-04", "COM-06", "COM-01"]], ["Cada semana", ["COM-09", "COM-12"]]],
  CONTADORA: [["Cada día", ["CNT-05", "GAS-09"]], ["Durante el mes", ["CNT-03", "FAC-12", "CNT-16"]], ["Al cerrar el mes", ["CNT-07", "CNT-12"]]],
  PRACTICANTE_CONTABLE: [["Cada día", ["CNT-05", "GAS-09"]], ["Durante el mes", ["CNT-03", "FAC-12"]]],
  VISITADOR_CONSIGNACION: [["Antes de salir", ["CSG-08", "CSG-06"]], ["En cada punto", ["CSG-09", "CSG-10", "CSG-12", "CSG-11"]]],
  RRHH: [["Al empezar el día", ["PER-08"]], ["Cada semana", ["PER-05"]], ["Al pagar", ["PER-11", "PER-12"]], ["Cuando haga falta", ["MAE-01"]]],
  AUDITOR: [["Para revisar", ["AUD-01", "AUD-03", "FAC-12"]], ["Cada semana", ["SEG-10", "TAB-01"]]],
  ADMIN_SISTEMA: [["Para empezar", ["ONB-02", "PLT-03", "PLT-04", "PLT-08"]], ["Las personas", ["ONB-14", "SEG-08"]], ["Las conexiones", ["INT-12", "WEB-09"]], ["Tu plan", ["SUS-01"]]],
  CLIENTE_B2B: [["Para comprar", ["B2B-13", "B2B-12"]], ["Después de pedir", ["B2B-14", "B2B-15", "B2B-16"]], ["Tu equipo", ["B2B-17"]]],
};

export type Tarea = PantallaDelDia & { tarea: string; paraQue: string };
export type Momento = { momento: string; tareas: Tarea[] };

/** La tarea de una pantalla en palabras simples, si la tiene. */
export const tareaDe = (codigo: string | null) => (codigo && TAREA[codigo] ? { tarea: TAREA[codigo][0], paraQue: TAREA[codigo][1] } : null);

/**
 * El día de la persona: por momentos, con todas las pantallas de su puesto que puede abrir. Con varios puestos sale el día del
 * primero que tenga guía y, al final, lo que agregan los demás y lo que ella fijó.
 */
export function diaDe(menu: GrupoDelMenu[], roles: string[], fijadas: string[], principal?: string): Momento[] {
  const rol = [principal, ...roles].find((r): r is string => Boolean(r && DIA[r]));
  const guia = rol ? DIA[rol] : [];
  const pantallas = pantallasDelDia(menu, roles, [...guia.flatMap(([, c]) => c).filter((c) => !roles.some((r) => ESENCIALES[r]?.includes(c))), ...fijadas]);
  const quedan = new Map(pantallas.map((p) => [p.code, { ...p, fijada: fijadas.includes(p.code), tarea: TAREA[p.code]?.[0] ?? p.label, paraQue: TAREA[p.code]?.[1] ?? "" }]));
  const tomar = (codigos: string[]) => codigos.flatMap((c) => { const t = quedan.get(c); quedan.delete(c); return t ? [t] : []; });
  const dia = guia.map(([momento, codigos]) => ({ momento, tareas: tomar(codigos) }));
  return [...dia, { momento: dia.length ? "También puedes" : "Tus herramientas", tareas: [...quedan.values()] }].filter((m) => m.tareas.length > 0);
}
