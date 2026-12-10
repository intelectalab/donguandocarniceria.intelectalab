# AYU · Contenido del manual por grupos del menú

Siguiendo el «Manual y autoayuda» de erp-saas: allá está escrita la ayuda de todas las pantallas (80 de la empresa y 18 de la consola). Aquí se completa por grupos del menú, en 7 tandas.

| Tanda | Grupo | Estado |
|---|---|---|
| 1 | Ventas y canales (Catálogo, Clientes, Pedidos, Mostrador, Tienda web) + perfiles y candado | Hecha |
| 2 | Finanzas e indicadores (Facturación, Caja, Gastos, Tablero) | Hecha |
| 3 | Almacén y reparto (Almacenes, Preparación, Delivery) | Hecha |
| 4 | Producción y calidad (Producción, Despiece, Recetas, Calidad, Equipos, Etiquetas) | Hecha |
| 5 | Abastecimiento y contabilidad + Nuevos canales (Compras, Granja, Contabilidad, Consignación, Clientes empresariales, Campañas) | Hecha |
| 6 | Atención y marketing + Control fino (Bandeja omnicanal, Publicidad, Telefonía, Flota avanzada, Personal, Presupuesto) | Hecha |
| 7 | Plataforma + Producto SaaS + manual de la consola | Pendiente |

## Tanda 1

**Contenido.** Se agregó la ayuda de Catálogo y listas de precio (13 pantallas) y de Tienda web y Mercado Pago (9 pantallas), escrita a partir de las pantallas y las reglas de la API como están hoy. Clientes, Pedidos y Mostrador ya estaban completos. Ventas y canales queda con ayuda en sus 60 pantallas, y el manual pasa de 48 a 70 pantallas.

Para revisar con quien lleva cada módulo:
- Publicación web: «Enviar» solo marcaba el cambio como enviado. Arreglado el 10/12/2026: ver [envío real a la tienda](2026-12-10_cat-web-envio-real.md).
- Combos: el precio en las listas de la marca, con 10 % menos en B2B, sale del aviso de la pantalla.
- Conexión con las tiendas enlaza a «Productos y mapeos», pero la pantalla se llama «Mapeo de productos».

**Perfiles, «Aplica a» y candado** (como erp-saas):
- `GET /v1/ayuda/perfiles` (`throttle:30,1,ayuda-perfiles`). Solo a quien tiene `seg.user.manage` o `seg.role.manage` le devuelve los módulos encendidos de su empresa y los módulos que usa cada rol. Al resto le devuelve un resultado vacío.
- En el centro de ayuda, quien recibe los perfiles ve los chips «Lo que puedo usar» y «Todos», y el selector «Ver como un rol…».
  - «Todos» trae todo lo escrito.
  - Un rol trae lo que ese rol usa en la empresa, con las pantallas que su menú le muestra.
  - Lo que la persona no puede abrir sale con candado y con su motivo: «Este módulo no está encendido en tu empresa» o «Tu rol no puede abrir esta pantalla». Su «Ir a esta pantalla» queda bloqueado.
- Cada ficha dice «Aplica a» con los roles de la empresa que usan esa pantalla. Las de la cuenta dicen «Todos los roles».
- Sin los perfiles, el centro de ayuda sigue como antes. El panel de cada pantalla y el PDF siguen trayendo solo lo que la persona abre, y el PDF lo vuelve a revisar la API.

**Hallazgo (arreglado después, ver [envío real a la tienda](2026-12-10_cat-web-envio-real.md)):** Publicación web solo marca productos y variantes para la web (`products.web_publishable`) y su «Enviar» solo cambia el estado a enviado. Tienda web no lee esa marca: sincroniza con sus propios vínculos de Mapeo de productos. En el prototipo no hay una tienda propia (como el landing): la tienda es el WooCommerce de la empresa.

## Cómo se probó

- `AyuTest`: 3 pruebas, 65 comprobaciones.
  - La gerencia recibe los perfiles: la vendedora usa Pedidos y no Auditoría.
  - La vendedora recibe el resultado vacío.
- Tipos de la web sin errores, y lint limpio en los archivos tocados.
- Navegador sobre aycha_test:
  - Gerencia: 6 módulos y 70 pantallas.
  - «Ver como» Vendedora: 5 módulos y 43 pantallas, sin Mostrador, y de Tienda web solo lo suyo.
  - «Aplica a» con los roles de la empresa.
  - Para ver el candado se le quitó un momento Mostrador a Administrador del sistema. Con «Todos», Mostrador sale con el motivo y el botón bloqueado. Después se le devolvió el acceso.

## Tanda 2 · Finanzas e indicadores

- Se agregó la ayuda de Comprobantes y guías (12 pantallas), Cajas, cobros y conciliación (13), Gastos (11) y Tablero e indicadores (11), escrita a partir de las pantallas y las reglas de la API. El manual pasa de 70 a 117 pantallas, en 10 módulos.
- Los módulos del centro de ayuda y del PDF siguen ahora el orden del menú, grupo por grupo. Antes seguían el orden del catálogo de módulos.
- Pie legal de las plantillas: la API exige que el texto diga «RUC». La ayuda pide escribir la razón social y el RUC.
- En Tablero, quién edita el catálogo, define metas, congela o exporta coincide con los permisos de la base de prueba. La ayuda dice «normalmente», porque cada empresa puede cambiar sus roles.

Para revisar con quien lleva cada módulo:
- Catálogo de indicadores y Cierre de indicadores muestran en pantalla códigos internos: el código de cada indicador, «KPI-TAB-01», «KPI-TAB-02», «RN-TAB-07» y la pista de «Pantalla de detalle». La ayuda no los usa.
- Bandeja de la contadora: la pantalla dice que se puede corregir la categoría o el centro de costo, y la API lo permite, pero la ficha no tiene esos campos.
- Emitir desde el pedido: la lista trae pedidos listos, en ruta, entregados y cerrados, pero la API solo factura los listos o entregados.
- Tablero de gerencia, de ventas y de supervisión: la especificación menciona indicadores de publicidad y de chats que las pantallas todavía no muestran.

Cómo se probó:
- Tipos de la web sin errores, y lint limpio en el manual.
- Un script revisó los textos: sin códigos internos y dentro de los límites de la API.
- Navegador sobre aycha_test, como Administración del sistema:
  - 10 módulos y 111 pantallas en «Lo que puedo usar»; 117 en «Todos».
  - El orden sigue el menú.
  - El PDF completo se armó en 3 s. Se capturó la descarga sin guardarla.

## Tanda 3 · Almacén y reparto

- Se agregó la ayuda de Almacenes y lotes (13 pantallas), Preparación de pedidos (12) y Delivery (24). El manual pasa de 117 a 166 pantallas, en 13 módulos.
- Delivery está en dos archivos: `contenido/del.ts` y `contenido/del-2.ts`, de Costos de reparto en adelante. Se unen en `ayudaDel`.
- Aviso «va en camino»: la pantalla dice que los clientes lo reciben al salir la ruta, pero la API no lo envía sola. Hoy la coordinación lo manda desde la Hoja de ruta, con el botón de cada parada, que abre WhatsApp con el mensaje listo. La ayuda dice eso.

Para revisar con quien lleva cada módulo:
- Delivery:
  - Hoja de ruta: el mensaje al marcar la salida promete un aviso automático que todavía no existe.
  - Apoyo y derivaciones:
    - La decisión «autorizar externo» se guarda con un estado que la etiqueta de la pantalla no reconoce.
    - Pasa lo mismo con el nivel de atraso intermedio.
    - La nota de «Rechazar» parece opcional, pero la API la exige.
  - Gastos de la ruta y Costos de reparto: al anular, la pantalla acepta un motivo de 3 letras y la API pide al menos 5.
  - Comparativo por zona: el filtro ofrece «Similar», pero la API nunca da esa sugerencia.
- Preparación:
  - Armado con escaneo y Verificación muestran códigos internos en sus textos (de pantallas y de reglas).
  - Tablero de preparación muestra los códigos de sus indicadores en las cifras.
- Almacén: la descripción de Recepción dice que los lotes se crean «en cuarentena o liberados», pero la API siempre los crea en cuarentena.

Cómo se probó:
- Tipos de la web sin errores, y lint limpio en el manual.
- Un script revisó los textos: sin códigos internos y dentro de los límites de la API.
- Navegador sobre aycha_test, como Administración del sistema:
  - 13 módulos y 151 pantallas en el orden del menú.
  - El PDF completo se armó en 9 s. Se capturó la descarga sin guardarla.

## Tanda 4 · Producción y calidad

- Se agregó la ayuda de Producción (13 pantallas), Despiece (9), Recetas (10), Calidad (13), Equipos (9) y Etiquetas (9). El manual pasa de 166 a 229 pantallas, en 19 módulos.
- Donde la pantalla y la API no coinciden, la ayuda sigue a la API (lo que de verdad pasa).

Para revisar con quien lleva cada módulo:
- Producción:
  - Al liberar una orden, la pantalla dice que reserva los insumos con FEFO, y al anular dice que lo reservado vuelve al stock. La API solo cambia el estado.
  - Puntos de control: el mensaje dice que siempre avisa al jefe y a Calidad, pero la API solo avisa en los puntos críticos.
  - La casilla «Cerrar aunque el balance de masa no cuadre» se muestra a quien crea órdenes, pero la API pide el permiso de cerrar fuera de tolerancia.
- Despiece:
  - El campo «VNR por kg» es en realidad el costo de venta por kg que se resta al precio.
  - Precios de referencia dice que por defecto toma la lista web, pero la API no la toma sola.
- Recetas:
  - Muestran códigos internos en tarjetas, ayudas de campo y validaciones (Recetas, Editor de versión, Puntos de control, Revisión, Costo de la receta). La API también los manda en el aviso de un aditivo sin límite.
  - Revisión y aprobación deja aprobar un borrador sin pasar por revisión, y la API lo acepta.
  - Escalado: la API dice que los operarios ven solo los kg, pero la pantalla pide acceso a la receta completa.
  - La tarjeta «Lecturas fuera de rango» siempre muestra una raya.
- Calidad:
  - El texto de No conformidades dice que se cierra cuando todas sus acciones están verificadas. La API pide causa raíz, una acción no anulada y ninguna pendiente.
  - En Historial de registros sanitarios, el archivo no se ve obligatorio, pero la API lo exige.
  - La inspección no manda a qué programación pertenece, así que no marca como hecha la tarea de Limpieza y BPM.
  - El cumplimiento de Limpieza y BPM y el del tablero se calculan distinto.
- Equipos y Etiquetas:
  - Impresión de etiquetas: sin impresora, la pantalla dice «La del local», pero la API guarda «PDF».
  - Seguimiento del retiro: el nombre habla de una plantilla de WhatsApp del CRM, pero abre un chat de WhatsApp con el texto listo.
  - Un retiro se puede cerrar con clientes solo «Contactado».
  - El tablero de trazabilidad muestra los códigos de sus indicadores.

Cómo se probó:
- Tipos de la web sin errores, y lint limpio en el manual.
- Un script revisó los textos: sin códigos internos y dentro de los límites de la API.
- Navegador sobre aycha_test, como Administración del sistema:
  - 19 módulos en el orden del menú: 214 pantallas que puede abrir y 229 con «Todos».
  - El PDF completo se armó en 6 s (1,3 MB). Se capturó la descarga sin guardarla.

## Tanda 5 · Abastecimiento y contabilidad + Nuevos canales

- Se agregó la ayuda de 6 módulos. El manual pasa de 229 a 311 pantallas, en 25 módulos.

  | Módulo | Pantallas |
  |---|---|
  | Compras y cuentas por pagar | 12 |
  | Integración con la granja | 7 |
  | Contabilidad | 16 |
  | Consignación | 17 |
  | Clientes empresariales | 17 |
  | Campañas y fidelización | 13 |

- Consignación y Clientes empresariales están en dos archivos cada uno (`csg.ts` y `csg-2.ts`, `b2b.ts` y `b2b-2.ts`), como Delivery.
- Donde la pantalla y la API no coinciden, la ayuda sigue a la API.

Para revisar con quien lleva cada módulo. Lo más importante va primero en cada uno.
- Contabilidad:
  - **Envíos SIRE: «Registrar respuesta» nunca aparece.** Al presentar, la API guarda el estado «SENT», pero la pantalla espera «SUBMITTED». Por eso la cifra «Presentados sin respuesta» se queda en 0. Revisado en el código.
  - Cierre mensual:
    - Para dispensar, la pantalla activa el botón con 5 letras de motivo, pero la API pide 10.
    - Marcar, dispensar y desmarcar no piden los mismos permisos en la pantalla que en la API.
  - Régimen y libros: la pantalla muestra «Cargar un año» con otro permiso que el que pide la API. Si la UIT se deja vacía, se borra el régimen del año.
  - Bandeja de la contadora:
    - La tarjeta «Vencidos» muestra todos los abiertos.
    - El «Tratamiento» de un gasto sin comprobante no se usa al aprobar.
  - Libros y PLE: «Generar» no deja descargar nada.
  - Importación de planilla: no lee ningún archivo.
  - En Reglas de asiento se ven subtipos crudos («INVOICE») y textos como «regla R-001».
- Compras:
  - **Comprobantes: registrar una nota de crédito siempre falla.** El formulario no tiene el campo del comprobante que corrige.
  - **Recepción: pasar la tolerancia siempre da error.** No hay campo para el motivo.
  - **Proveedores: es probable que la ficha falle con un cambio de cuenta pendiente.** La API lo manda como objeto y la pantalla lo espera como texto.
  - Proveedores: el aviso dice «enviado a aprobación» aunque el cambio se aplicó al momento.
  - Órdenes: la anulada (VOIDED) sale sin traducir y el filtro «Anulada» no encuentra nada.
  - Pagos: la API no impide pagar un comprobante observado ni a un proveedor bloqueado por SUNAT; solo lo frena la pantalla.
  - Evaluación de proveedores: la pantalla dice 0-100 y la API puntúa de 0 a 5.
  - Catálogo: la pantalla dice 90 días y la API cuenta 60.
- Granja:
  - **Recepción de un envío: es probable que falle con un acuerdo.** La API lo manda como objeto y la pantalla lo espera como texto.
  - Mapeo: la pantalla dice «Variante en Aycha».
  - Envíos:
    - El estado «Conciliado» sale sin traducir.
    - El estado «Falta mapeo» nunca lo pone la API.
- Consignación:
  - Registro de consignaciones: exporta un CSV, no el Excel con diseño.
  - Liquidaciones: no cuenta los sábados como días hábiles.
  - Rentabilidad: el margen neto no resta el costo de lo vendido.
  - Varios botones se muestran sin el permiso que pide la API, por ejemplo «Nueva entrega», «Anular» y «Crear entrega de reposición».
  - Ficha del punto: muestra el código del almacén.
- Clientes empresariales:
  - Estado de cuenta: exporta un CSV, no el Excel con diseño.
  - Portal: PDF, XML y CDR bajan un .txt de resumen.
  - Precios del cliente:
    - El margen mínimo se calcula distinto en la pantalla y en la API.
    - Aprobar y Rechazar se le muestran a quien registró el precio.
  - Promesa de pago: dice que avisa a la vendedora y no avisa.
  - Pedidos recurrentes: no revisan el stock.
- Campañas:
  - **Las campañas programadas no salen solas en su fecha.**
  - «Probar baja por palabra» registra una baja de verdad.
  - El canje de puntos no se liga a ningún pedido.
  - Los puntos se cargan con la tarea diaria, no al pagar.
  - El código de campaña se ve en listas y títulos.

Cómo se probó:
- Tipos de la web sin errores y lint limpio en el manual.
- Un script revisó los textos: sin códigos internos y dentro de los límites de la API.
- Navegador sobre aycha_test:
  - Como Administración del sistema: 25 módulos en el orden del menú, con 286 pantallas que puede abrir y 311 con «Todos».
  - Como Marketing: 8 módulos.
  - El PDF completo se armó en 20 s (1,7 MB). Se capturó la descarga sin guardarla.

## Tanda 6 · Atención y marketing + Control fino

- Se agregó la ayuda de 6 módulos. El manual pasa de 311 a 391 pantallas, en 31 módulos.

  | Módulo | Pantallas |
  |---|---|
  | Bandeja omnicanal | 19 |
  | Publicidad y atribución | 9 |
  | Telefonía | 12 |
  | Flota avanzada | 15 |
  | Personal | 15 |
  | Presupuesto | 10 |

- Bandeja omnicanal, Flota avanzada y Personal van en dos archivos cada uno (`crm.ts`/`crm-2.ts`, `flo.ts`/`flo-2.ts`, `per.ts`/`per-2.ts`).
- Donde la pantalla y la API no coinciden, la ayuda sigue a la API.

Para revisar con quien lleva cada módulo (en negrita, lo que deja una función rota o un riesgo):

- **Publicidad** (de Yadira):
  - Registrar gasto de creador: la API no revisaba el permiso. **Arreglado el 10/12/2026:** ahora la API pide administrar las cuentas publicitarias o poder crear gastos, lo mismo que ya revisaba la pantalla, y si no responde 403. La prueba usa la cuenta de Auditoría, que ve el módulo pero no puede registrar.
  - **Sin conector de la plataforma, la importación llena el gasto con cifras simuladas, también en producción.**
  - **Ninguna pantalla crea campañas ni anuncios: solo vienen de la carga inicial.**
  - **«Importar ayer» calcula el día con la hora universal.** Entre las 19:00 y las 24:00 de Lima pide el día de hoy y la API lo rechaza.
  - **Los pedidos web con UTM o con código no se atribuyen solos.** Solo se atribuyen los que nacen en el chat.
  - La barra de período tiene atajos fijos a setiembre y octubre de 2026.
  - Varias pantallas muestran estados crudos (ACTIVE, FAILED, WEB) y «GAS».
- **Telefonía** (de Yadira):
  - **«Transcribir» solo funciona con el proveedor de prueba.**
  - El proveedor «Otro con números de Lima» no cursa llamadas.
  - Las llamadas suenan en el celular de la ficha: no existe el teléfono en la app.
- **Bandeja omnicanal** (de Yadira):
  - **«Sincronizar con el catálogo» no publica nada en WhatsApp.**
  - Sin proveedor, varios avisos dicen «enviada» aunque el mensaje quedó «No enviado»: plantilla, recompra, resumen y encuestas.
  - «Nueva respuesta» y «Reabrir» se muestran a quien después recibe un error.
- **Flota avanzada:**
  - **Las alertas de documentos, mantenimiento y GPS silencioso solo se revisan con el Mapa en vivo abierto o con «Revisar ahora».**
  - **El conductor no tiene dónde registrar la temperatura.**
  - «Anular» aparece en órdenes hechas.
  - Al anular, la pantalla pide 5 letras y la API 10.
  - El checklist de cierre se guarda todo «bien».
  - Muchos códigos de regla en pantalla.
- **Personal:**
  - **«Anular» un adelanto aprobado da error y no hay otra forma de anularlo.**
  - **Al anular un pago, la pantalla pide 5 letras y la API 10.**
  - La integración con Ayni HR no consulta ni envía nada.
  - Las liquidaciones descuentan adelantos aún no pagados.
  - Hay códigos de regla en pantalla y en los Excel.
- **Presupuesto:**
  - Las alertas de proyección no se generan solas.
  - Una alerta cerrada no se reabre desde la pantalla.
  - «Aprobar» se le muestra a quien elaboró la versión.
  - Auditoría puede guardar proyecciones.
  - Hay códigos de regla, permisos y siglas de módulos en pantalla.

Cómo se probó:
- Tipos de la web sin errores y lint limpio en el manual.
- Un script revisó los textos: sin códigos internos y dentro de los límites de la API.
- Navegador sobre aycha_test, como Administración del sistema:
  - 31 módulos en el orden del menú: 353 pantallas que puede abrir y 391 con «Todos».
  - El PDF completo se armó en 13 s (2,2 MB). Se capturó la descarga sin guardarla.
