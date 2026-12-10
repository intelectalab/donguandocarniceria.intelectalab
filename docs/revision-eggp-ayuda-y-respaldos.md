# Revisión de eggp: «Manual y autoayuda» y «Respaldo y mantenimiento»

Revisión hecha el 10/12/2026 en el gestor de proyectos de eggp, solo leyendo y con el perfil Administrador. No se guardó, descargó, restauró ni ejecutó nada. No se abrieron «Respaldo ahora», «Copia completa», «Restaurar», «Limpiar caché», «Descargar Manual PDF» ni las tarjetas de exportación. Lo que hacen esas acciones sale de la propia ayuda de eggp y de los textos que muestra la pantalla.

El objetivo es replicar las dos secciones como módulos de GestionCarnica. Al final hay una propuesta de códigos y tandas para aprobar.

---

## 1. Manual y autoayuda en eggp

### 1.1 Dónde aparece

| Lugar | Qué hace |
|---|---|
| Menú lateral, al pie: «Manual y Autoayuda» | Abre la página completa del centro de ayuda. |
| Encabezado: botón «?» («Manual de uso y Autoayuda») | Abre el panel lateral «Autoayuda contextual» con la ayuda de la pantalla abierta. |
| En cada pantalla: botón «Ayuda de ‹pestaña›», junto al título | Abre el mismo panel, ya en la pestaña que se está viendo (por ejemplo, «Ayuda de Respaldos y Mantenimiento»). |
| Botón redondo abajo a la derecha (Alt+K) | Asistente que responde preguntas con los datos del sistema. Es otro módulo: en eggp está dentro de «Panel, Mi perfil y Asistente». |

### 1.2 Página «Centro de Autoayuda y Manual de Uso»

**Encabezado**
- Título y subtítulo: «Guía interactiva detallada por módulos y áreas del sistema, flujos de trabajo según tu perfil y resolución de dudas».
- Botón «Descargar Manual PDF Completo».

**Barra de búsqueda y filtro**
- Buscador: «¿Qué necesitas hacer? Busca por acción, pantalla o concepto (ej: respaldos, rúbrica, semáforo)…».
  - Filtra en vivo, sin pulsar Enter. Con «respaldo», la lista quedó en 1 módulo y abrió la pestaña que coincide; las preguntas frecuentes quedaron vacías.
  - Si nada coincide, no aparece ningún mensaje de «sin resultados». Conviene agregarlo.
- Filtro «Perfil»: botones Todos / Administrador / Jefe / Consultor.
  - Deja solo los módulos que aplican a ese perfil: con «Consultor» quedaron 4 de 10.
  - No filtra las preguntas frecuentes.

**Áreas de ayuda destacadas** (4 tarjetas de colores, accesos directos)
- Respaldos y Mantenimiento: estado del sistema, limpieza de la caché y exportaciones rápidas a Excel.
- Subir o corregir entrega.
- Calificar con Rúbrica.
- Portada y Vista Previa.

**Módulos del sistema (10)**: lista a la izquierda con nombre y descripción corta.
- Al elegir uno, a la derecha se ve su ficha:
  - nombre del módulo;
  - «Aplica a:» con los perfiles como etiquetas;
  - botón «Ir a este módulo», que lleva a la pantalla real;
  - una pestaña por cada pantalla o área del módulo.
- Cada pestaña tiene siempre las mismas partes:
  1. **¿Qué estás haciendo en ‹pantalla›?** Un párrafo con el propósito.
  2. **Acciones clave y botones.** Tarjetas con el nombre del botón y lo que hace, con límites y reglas (tamaños, formatos, efectos).
  3. **Guía operativa paso a paso.** Pasos numerados.
  4. **Dudas frecuentes de esta pantalla.** Pregunta y respuesta. No todas las pestañas tienen.

Pestañas de cada módulo en eggp. Sirven como medida de cuánto contenido hay: 1 a 14 pestañas por módulo, unas 45 en total.

| Módulo | Aplica a | Pestañas |
|---|---|---|
| Configuración del sistema | Administrador | 10 (institución, portada, apariencia, consultas RUC/DNI, reglas, semáforo, constancias, portal, módulos opcionales, respaldos y mantenimiento) |
| Panel, Mi perfil y Asistente | Todos | 4 |
| Entidades y contactos | Administrador | 2 |
| Proyectos | Todos | 14 |
| Entregables y calificaciones | Admin, Jefe, Consultor | 2 |
| Actas y visitas | Admin, Jefe, Consultor | 1 |
| Fases y rúbricas | Administrador | 2 |
| Seguridad, historial y papelera | Administrador | 3 |
| Usuarios y permisos | Administrador | 3 |
| Reportes | Admin, Jefe | 1 |

**Preguntas frecuentes del sistema**: 13 preguntas generales al final, con la respuesta a la vista. Responden «¿por qué no puedo…?», «¿cómo restauro…?», «¿quién ve…?» y explican reglas del negocio y dónde está cada cosa.

### 1.3 Panel «Autoayuda contextual»

Se abre a la derecha sin salir de la pantalla. Arriba dice el módulo y la pestaña («Configuración del Sistema · Respaldos y Mantenimiento») y tiene el botón «Cerrar autoayuda».

Tiene dos pestañas:
- **Ayuda de esta pantalla**:
  - las partes de la ficha: qué estás haciendo, acciones clave, paso a paso;
  - «Otras pestañas de ‹módulo›», para saltar entre ellas.
- **Explorar todos los módulos**:
  - el buscador «Buscar en todo el manual…»;
  - todos los módulos con sus pestañas como botones.

Al pie están «Ver Manual Completo», que lleva a la página, y «Descargar Manual PDF».

### 1.4 Comparación con GestionCarnica

| eggp | GestionCarnica hoy | Qué falta |
|---|---|---|
| Centro de ayuda por módulos y pantallas | No existe. Las pantallas tienen textos de ayuda bajo los campos (`Field`) y tooltips en los botones de ícono. | Todo el módulo. |
| Ayuda de la pantalla abierta (panel lateral) | No existe. El encabezado tiene «Ayuda y soporte», que lleva a «Mis tickets». | Panel lateral y botón «?» por pantalla. Desde la ayuda, «¿No se resolvió? Abrir un ticket». |
| Filtro por perfil | Ya sabemos qué módulos y pantallas ve cada persona (menú por roles, permisos y módulos activos de la empresa). | Mostrar la ayuda de lo que la persona puede ver, sin elegir el perfil a mano. Opcionalmente, un filtro por rol para el administrador. |
| Manual en PDF | No existe. Hay generación de PDF en otros módulos. | El PDF del manual, con lo que la persona ve. |
| Preguntas frecuentes | No existe. | Lista general y preguntas por pantalla. |
| Contenido del manual | No existe. En el prototipo y en `docs/` hay propósito, reglas y flujos de cada pantalla que sirven de base. | Escribir el contenido: unos 40 módulos y más de 500 pantallas. Es la parte más grande. |

Diferencias que conviene aprovechar:
- **Mostrar solo lo que aplica.** GestionCarnica tiene módulos activables por empresa y permisos finos. La ayuda debe mostrar solo los módulos activos de la empresa y las pantallas que la persona puede abrir. En eggp el filtro de perfil es manual.
- **Ayuda con el código interno.** La ayuda se puede enlazar con la clave de la pantalla sin mostrarla. En pantalla solo van nombres, nunca códigos.

---

## 2. Respaldo y mantenimiento en eggp

### 2.1 Dónde está

No es un ítem del menú. Es la última pestaña de **Configuración general**: Institución, Portada y Login, Apariencia, Consultas externas, Proyectos, Seguimiento, Constancias, Portal público, Módulos y **Respaldos y Mantenimiento**. Solo la ve el administrador.

### 2.2 Qué muestra

**Tarjeta «Respaldos y Mantenimiento»**
- Línea de estado: «Último respaldo: ‹fecha y hora› (‹tamaño›)».
- A la derecha: «BD: ‹tamaño› · ‹N› tablas».
- Cuatro botones:

| Botón | Qué hace, según la pantalla y la ayuda |
|---|---|
| Respaldo ahora (verde) | Genera en el momento un respaldo de la base en el servidor. Aparece en el historial. |
| Copia completa a este equipo (azul) | Tooltip: «Base de datos y archivos subidos en un ZIP que se descarga a este equipo». En el servidor no queda nada. |
| Restaurar (naranja) | Restaura la base desde una copia. La ayuda no explica el flujo y no se abrió. |
| Limpiar caché (rosado) | «Borra la memoria caché de configuración, rutas y vistas. Soluciona desfases temporales después de cambiar la configuración». |

- Aviso amarillo, mientras no se haya bajado ninguna copia completa: «Todavía no se ha descargado ninguna copia completa. Los respaldos diarios quedan en el mismo servidor: si el servidor falla, se pierden con él. Descargue una copia completa a este equipo con regularidad…». Indica que hay respaldos diarios automáticos.

**Exportar datos rápidos**: 4 tarjetas que descargan Excel al pulsarlas, y el enlace «Módulo de reportes».
- Proyectos (General · Excel)
- Entregables (Seguimiento · Excel; la ayuda dice «vencidos»)
- Calificaciones (Rúbricas · Excel)
- Indicadores (Mediciones · Excel)

**Historial de respaldos disponibles (N)**: botón «Actualizar lista» y una tabla.
- Columnas: Archivo, Fecha y hora, Tamaño (como etiqueta) y Acción.
- Los archivos son `.sql.gz` con la fecha y la hora en el nombre.
- La tabla no tiene buscador, filtros ni paginación.
- Menú de tres puntos por fila: **Descargar respaldo** y, separado, **Restaurar esta copia**.

**Ayuda de la pestaña**: tiene botón propio, «Ayuda de Respaldos y Mantenimiento», que abre el panel contextual. Paso a paso:
1. Revisa la fecha del último respaldo.
2. Si cambiaste la configuración y no ves el efecto, pulsa «Limpiar caché».
3. Para una descarga rápida, pulsa la tarjeta del reporte.

### 2.3 Comparación con GestionCarnica

La diferencia de fondo: eggp es **una base por institución**. GestionCarnica es **SaaS**: muchas empresas comparten la misma base y cada una ve solo lo suyo (RLS). Por eso las acciones de eggp no pasan tal cual:
- un respaldo `.sql` de la base trae a todas las empresas;
- restaurar la base pisa a todas las empresas;
- limpiar la caché de Laravel afecta a toda la plataforma.

Hay que partir cada acción en lo que hace **la empresa** y lo que hace **la plataforma**, desde la consola.

| eggp | GestionCarnica hoy | Propuesta |
|---|---|---|
| Último respaldo, tamaño de la base, N.° de tablas | El servidor ya respalda con `infrastructure/deploy/backup.sh`: base, `.env`, nginx y archivos subidos, y guarda los últimos 14. No se ve en ninguna pantalla. La consola tiene «Salud de componentes». | **Empresa**: «Tus datos están respaldados: último respaldo de la plataforma ‹fecha›», solo lectura y sin tamaños de toda la base. En vez de «tablas», cuántos registros tiene cada módulo. **Consola**: último respaldo, tamaño, tablas e historial reales. |
| Respaldo ahora | Solo por consola SSH (`backup.sh`). | Solo en la consola de plataforma. Una empresa no dispara respaldos de la base compartida. |
| Copia completa a este equipo (ZIP con base y archivos) | Separación de marcas → «Exportación completa» arma el paquete de **una marca** (catálogo, precios, stock al corte, cuentas por cobrar, pedidos abiertos) con huella SHA-256. Auditoría → «Exportaciones» registra quién exporta qué. | **Empresa**: «Copia completa de mis datos», un ZIP con un Excel por área y los archivos subidos, **solo de esa empresa**, con huella SHA-256. Usa lo que ya existe de la exportación de marca y del registro de exportaciones. |
| Restaurar / Restaurar esta copia | No existe. Se restaura a mano en el servidor (`pg_restore` en una base aparte). | **Empresa**: no restaura por su cuenta. Pide la restauración con un ticket a soporte, con fecha y motivo. **Consola**: lista de respaldos con «Descargar» y «Probar restauración» en una base aparte. Restaurar la base de producción sigue siendo manual en el servidor. |
| Limpiar caché (configuración, rutas, vistas) | `php artisan config:cache / route:cache / view:cache` en cada despliegue. | **Consola**: «Limpiar caché de la plataforma», con confirmación y registro en la bitácora de la consola. **Empresa**: como mucho «Refrescar mi configuración», que borra solo las claves de caché de esa empresa (parámetros, menú, permisos). Solo se agrega si hay casos reales de desfase. |
| Exportar datos rápidos (4 Excel) | Cada lista ya tiene «Exportar» en Excel gerencial (`App\Support\Exportar`). No hay un lugar que las junte. | **Empresa**: tarjetas de exportación rápida de lo más pedido (pedidos, ventas, clientes, stock, cuentas por cobrar), en el mismo Excel gerencial, y enlace al Tablero. |
| Historial de respaldos (tabla simple) | — | **Empresa**: historial de **copias descargadas**: quién, cuándo, tamaño, huella. Con buscador y filtros en la barra de la tabla y paginado, como toda lista del sistema. **Consola**: historial de respaldos del servidor. |

Lo que se cuida en seguridad:
- La copia completa lleva datos personales de clientes y trabajadores. Requisitos:
  - permiso propio;
  - volver a pedir el segundo factor antes de generarla;
  - límite por ruta con prefijo, por ejemplo 2 por hora;
  - generación en cola;
  - enlace firmado que vence;
  - el archivo se borra del servidor al vencer;
  - registro en Auditoría → Exportaciones.
- La empresa nunca ve nombres de archivo, tamaños ni datos de la base compartida.
- Restaurar producción no se ofrece en pantalla.

---

## 3. Propuesta de módulos y tandas

Códigos nuevos, que no están usados: **AYU** (Manual y autoayuda) y **RSP** (Respaldos y mantenimiento). No se usa «MNT» para que no se confunda con «Equipos y mantenimiento». En pantalla solo se ven los nombres.

### AYU · Manual y autoayuda

| Código | Pantalla | Qué tiene |
|---|---|---|
| AYU-01 | Centro de ayuda | La página completa: buscador en vivo con mensaje de «sin resultados», áreas destacadas, módulos activos de la empresa que la persona puede ver, ficha por pantalla (qué estás haciendo, acciones clave, paso a paso, dudas), «Ir a esta pantalla», preguntas frecuentes generales con buscador y «¿No se resolvió? Abrir un ticket». |
| AYU-02 | Ayuda de esta pantalla | Panel lateral desde el «?» del encabezado y desde un botón «Ayuda» en cada pantalla, con dos pestañas: «Esta pantalla» y «Explorar el manual» (con buscador). Enlaces a «Ver manual completo» y «Descargar PDF». |
| AYU-03 | Manual en PDF | El PDF del manual con lo que la persona puede ver (o con un módulo elegido), con el diseño de los PDF del sistema. |
| AYU-04 | Contenido del manual (consola) | Para el equipo de plataforma: editar el texto de cada pantalla y las preguntas frecuentes, con vista previa y marca de «sin ayuda todavía». |

### RSP · Respaldos y mantenimiento

| Código | Pantalla | Qué tiene |
|---|---|---|
| RSP-01 | Respaldos y exportaciones (empresa) | Estado «Tus datos están respaldados» con la fecha del último respaldo de la plataforma, registros por módulo, aviso si nunca se bajó una copia, «Copia completa de mis datos», «Pedir una restauración» (ticket) y tarjetas de exportación rápida a Excel. |
| RSP-02 | Copias descargadas (empresa) | Historial de copias: quién, cuándo, tamaño, huella y estado (lista, vencida). Con buscador, filtros en la barra y paginado. Se puede volver a bajar mientras no venza. |
| RSP-03 | Respaldos de la plataforma (consola) | Último respaldo, tamaño de la base, tablas, «Respaldo ahora», historial del servidor con «Descargar» y «Probar restauración» en una base aparte. Todo queda en la bitácora de la consola. |
| RSP-04 | Mantenimiento de la plataforma (consola) | «Limpiar caché» (configuración, rutas, vistas) con confirmación, estado de las colas y enlace a Anuncios para avisar un mantenimiento programado. |

### Tandas (2-3 pantallas cada una)

1. **Tanda 1: ayuda dentro del sistema.** AYU-01 Centro de ayuda y AYU-02 Ayuda de esta pantalla. Incluye la estructura del contenido, que se guarda en el repositorio en un archivo por módulo, y el contenido de un primer grupo de módulos para probar. Por ejemplo: Pedidos, Mostrador, Clientes y Seguridad.
2. **Tanda 2: respaldos de la empresa.** RSP-01 Respaldos y exportaciones y RSP-02 Copias descargadas, con la copia en cola, el enlace firmado y el registro en Auditoría.
3. **Tanda 3: plataforma.** RSP-03 Respaldos de la plataforma y RSP-04 Mantenimiento, en la consola.
4. **Tanda 4: manual completo.** AYU-03 Manual en PDF y AYU-04 Contenido del manual en la consola.

Después de la tanda 1, el contenido del resto de los módulos se escribe por grupos y lo revisa cada dueño de módulo. No hace falta pantalla nueva.

### Decisiones para confirmar

1. **Restaurar desde la empresa**: se propone que no exista. La empresa pide la restauración por ticket y soporte la hace a mano.
2. **Dónde vive el contenido del manual**: se propone que en la tanda 1 esté en el repositorio, versionado con el código, y que pase a la consola (AYU-04) en la tanda 4. La otra opción es hacer el editor de la consola desde el inicio.
3. **Primer grupo de módulos** con contenido en la tanda 1.
4. **El asistente con preguntas (Alt+K) de eggp** queda fuera de estos dos módulos. Si se quiere, va aparte.
