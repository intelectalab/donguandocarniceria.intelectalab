# Rediseño del ingreso, el sistema y la página pública

Fecha: 2026-12-23. Base: commit `35c5499`.

## 1. Qué se pidió

Que GestionCarnica se vea hecha por personas y no por una plantilla, **sin cambiar los colores ni el logo**. La página pública
pasa a varias páginas (funciones, precios, videos, blog, preguntas, contacto) y suma el Libro de Reclamaciones y las políticas.

## 2. Reglas del diseño

- Títulos en Archivo angosta (`font-display`, eje `wdth`); texto en Source Sans 3, más grande que antes.
- Esquinas de 4 px y sin sombras: se cambian en `globals.css` (`--radius-*`, `--shadow`), no en cada pantalla. Solo lo que
  flota (ventanas, menús, avisos) lleva sombra.
- Sin rótulos en mayúsculas, sin íconos en cuadritos y sin animaciones de entrada. Se separa con espacio y líneas finas.
- La pantalla abierta va en dorado en el menú (`--side-active`, `--side-active-ink`). Con colores propios de una empresa
  va un velo blanco (`lib/temaMarca.ts`).

## 3. Sistema

- **Ingreso** (`components/auth`): panel liso con frase y formulario sin tarjeta. Conserva PIN, segundo factor y marca por empresa.
- **Partes compartidas** (`components/ui`, `components/layout`): llegan a todas las pantallas. `Cifra` acepta `icono`, pero ya no lo dibuja.
- **Menú corto** agrupado por tema (`agruparPorTema` en `lib/menuDia.ts`).
- **Inicio**: saludo con lo más importante, pedidos de hoy por etapa (`GET /v1/ped/pedidos/resumen?vista=HOY`, para gerencia,
  supervisión, coordinación de delivery y administración) y «Esperan tu respuesta» (las tarjetas con `tono` de `/v1/me/inicio`).
- **Inicio de campo**: un botón principal y las cifras en filas.
- Textos de `app/Http/Inicio`: «6 comprobantes» en vez de «6 comprobante(s)» (`Ayuda::cuantos`). `InicioPorRolTest` se ajustó a esos textos.

### Guía y ayuda por puesto

Varios clientes encontraron el sistema difícil: la ayuda existía, pero escondida, y muchos nombres eran técnicos. No se quitó
ni se renombró ninguna pantalla: todo esto se suma.

- **«Tu día, paso a paso»** en el Inicio (`lib/tareas.ts`, `components/inicio/TuDia.tsx`): las herramientas de cada puesto como
  tareas, en el orden del día, con para qué sirven y «Cómo se hace». Hay guía para 21 roles. Para cambiarla se edita `TAREA`
  (las frases) y `DIA` (el orden). Lo que esté en `ESENCIALES` y falte en `DIA` sale igual, en «También puedes».
  El repartidor, que no pasa por el Inicio, la tiene en «Más».
- **Primera visita** (`modulos/ayu/PrimeraVisita.tsx`): la primera vez que alguien abre una pantalla sale para qué sirve y su paso
  a paso; con «Entendido» no vuelve. Se guarda por persona en el navegador.
- **Botón «Ayuda» en la vista de celular** (`AppCampoShell`): los seis puestos de campo no tenían ninguno.
- En la ayuda, los pasos van antes que la explicación de los botones.
- Las cifras de `app/Http/Inicio` usan palabras simples («Interesados sin vendedora» en vez de «Leads sin asignar»). Las claves no cambian.

## 4. Página pública

| Ruta | Archivo |
|---|---|
| `/`, `/funciones`, `/precios`, `/videos`, `/preguntas`, `/contacto`, `/registro` | `components/landing` |
| `/blog`, `/blog/…` | `app/(publico)/blog`, `components/blog` |
| `/terminos`, `/privacidad` | la versión publicada en Consola → Documentos legales |
| `/cookies`, `/cancelacion`, `/derechos-arco` | apartados de esos mismos documentos (`modulos/legal/secciones.ts`); si cambia el título del apartado, revisar ahí la palabra que se busca |
| `/libro-de-reclamaciones` | `components/landing/Reclamaciones.tsx` |

- Una página pública nueva se agrega en `PAGINAS` de `proxy.ts`; si no, pide iniciar sesión.
- `proxy.ts` ahora deja pasar los `.mp4`: antes, sin sesión, el video redirigía al ingreso.
- Datos del negocio: `components/landing/datos.ts`, desde el `.env` de la web. **Por defecto son de prueba.**
- Fotos en `public/fotos`: son de Unsplash (uso libre). Se cambian reemplazando el archivo con el mismo nombre.
- La ventana del pedido de demo se reemplazó por la página de contacto. `Vistas.tsx` y `Movimiento.tsx` se quitaron.

## 5. Libro de Reclamaciones

- Tabla `complaint_sheets` (global). La página solo inserta; leer y responder, solo con contexto de plataforma (RLS). La app no
  puede cambiar ni borrar una hoja: solo escribir su respuesta.
- `POST /v1/publico/reclamaciones`: guarda, numera (`2026-000001`), calcula el plazo y envía la copia por correo.
- Plazo: 15 días hábiles de lunes a viernes. No descuenta feriados, así que la fecha mostrada nunca pasa del plazo.
- `GET /v1/consola/reclamaciones` y `POST …/{id}/responder` (permiso `complaint.manage`: administración y soporte nivel 2).
  La respuesta se envía por correo y no se cambia; si el correo falla, no se guarda.
- `LIBRO_RECLAMACIONES_CORREO` (API): correo del equipo que recibe cada hoja.

## 6. Qué se comprobó y qué no

La guía de los 21 roles se abrió con cada rol: salen todas sus herramientas y todas tienen paso a paso.

Comprobado: tipos (`tsc`), lint sin errores nuevos (quedan los 6 que ya había), compilación de producción, y las pantallas en
computadora y celular **con respuestas simuladas de la API**. La tabla y sus permisos se probaron en PostgreSQL 16.

Sin comprobar: **el código PHP no se ejecutó** (solo revisión de sintaxis), ni las pruebas de PHPUnit, incluida la nueva
`OpsReclamacionesTest`. Tampoco el envío real de correos, ni las pantallas del PIN y del segundo factor.

## 7. Pendiente

- Lista «Vienen a recoger» y el desglose de efectivo, Yape y Plin en el inicio del cajero (la API no los envía).
- «Esperan tu respuesta» con gastos, lotes y cierres por separado para gerencia.
- Los términos dicen «los precios incluyen IGV salvo que se indique lo contrario» y la página dice «más IGV»: unificar.
- Textos legales: revisión de un abogado y completar lo que sigue entre corchetes.
- Foto real de Don Guando, videos que faltan y publicar los artículos del blog (están en borrador).
