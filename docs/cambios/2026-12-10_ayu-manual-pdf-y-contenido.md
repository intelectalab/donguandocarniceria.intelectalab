# AYU · Manual en PDF y contenido del manual en la consola (tanda 4)

Última tanda del plan de [revision-eggp-ayuda-y-respaldos.md](../revision-eggp-ayuda-y-respaldos.md): AYU-03 Manual en PDF y AYU-04 Contenido del manual (consola).

## Cómo vive ahora el contenido

- El **texto del sistema** sigue en el repositorio (`apps/web/src/modulos/ayu/contenido/`), versionado con el código. Así cada dueño de módulo puede escribir la ayuda junto con su pantalla.
- Lo que se escribe en la consola **manda sobre el texto del sistema** para esa pantalla, ese módulo o las preguntas generales. Llega a todas las empresas al instante, sin desplegar.
- «Volver al texto del sistema» deja de usar lo editado. El historial lo conserva.
- Si alguien cambia el texto del sistema después de una edición, la consola lo marca como «Editada · el sistema cambió», para revisarlo.

## AYU-04 Contenido del manual (`/consola/ayuda`, en Operación)

- **Cifras:**
  - pantallas con ayuda (hoy 48 de 510);
  - editadas en la consola;
  - sin ayuda todavía;
  - el sistema cambió.
- **Lista de todo lo que se puede escribir:** las preguntas generales del sistema y, por módulo, su resumen y cada pantalla. Tiene buscador, filtros de módulo, estado y tipo en la barra, orden y paginado.
- **Editor**, en una página aparte:
  - de una pantalla: «¿Qué estás haciendo?», botones con lo que hacen, paso a paso, dudas frecuentes y palabras para el buscador;
  - de un módulo: resumen y preguntas;
  - generales: preguntas.
- Las listas se pueden ordenar (subir, bajar, quitar). Al lado está la **vista previa** tal como la ven las empresas.
- Guardar pide qué se cambió, y avisa si se sale con cambios sin guardar.
- **Historial** de versiones, con «Usar esta versión» y «Cargar el texto del sistema».
- **Quién edita:** soporte nivel 2, ingeniería y administración de plataforma (permiso nuevo `help.manage`). Los demás roles solo miran.

## AYU-03 Manual en PDF

- Botón «Descargar en PDF» en el centro de ayuda y al pie del panel «Ayuda». Se elige todo el manual o un solo módulo.
- El PDF lleva:
  - portada con los colores y el nombre de la empresa;
  - para quién se preparó, cuántos módulos y pantallas trae y la fecha;
  - índice;
  - un capítulo por módulo con la ficha de cada pantalla;
  - las preguntas frecuentes;
  - número de página.
- Trae solo lo que la persona puede abrir. La web arma el manual de la persona (el texto del sistema con lo editado encima) y la API lo vuelve a revisar: quita los módulos apagados en la empresa, los que su rol no abre y las pantallas que no son del módulo indicado.

## Cambios técnicos

- **Migración** `2026_12_11_000500_ayu_contenido_del_manual`:
  - `help_contents`: lo editado, global, el mismo para todas las empresas, sin TRUNCATE para la aplicación;
  - `help_content_versions`: el historial, solo inserción.
- **API:**
  - `app/Modulos/Ayu`: servicios `Manual` (editar, quitar, validar) y `ManualPdf` (dompdf);
  - `ManualController` (empresa): `GET /v1/ayuda/ediciones` y `POST /v1/ayuda/pdf`;
  - `ConsolaManualController` (consola): `GET/PUT /consola/ayuda/{clave}` y `POST /consola/ayuda/{clave}/quitar`.
- **Web:**
  - `manual.ts` junta el texto del sistema con lo editado (`manualEfectivo`);
  - `ediciones.ts` pide lo editado una vez por visita y lo comparte, y descarga el PDF;
  - `consola.ts` arma el catálogo con el estado de cada ayuda;
  - `apiDescargar` acepta un cuerpo y entonces va por POST.
- **Pruebas:** `tests/Feature/Modulos/AyuTest.php`.
- **Al probar en el navegador** salió que un botón del texto del sistema pasaba de 120 caracteres y el PDF fallaba. Los límites quedaron con margen sobre lo más largo de hoy:
  - nombre del botón: 200;
  - qué hace: 1500;
  - «¿Qué estás haciendo?»: 3000;
  - paso: 800;
  - respuesta: 2500.

## Seguridad

- **Solo texto plano.** La API quita los caracteres de control y los campos de más. La web lo muestra como texto y el PDF lo escapa; sin imágenes ni recursos externos.
- **Permisos en la API.** Editar exige `help.manage`. Cada cambio queda en el historial (solo inserción) y en la bitácora de la consola, con su motivo.
- **El PDF no describe lo que la persona no puede abrir.** La API lo revisa con los permisos del usuario, aunque la web mande otra cosa.
- **Entradas validadas** con límites de cantidad y largo, y throttle con prefijo en cada ruta (`ayuda-ediciones`, `ayuda-pdf`, `consola-ayuda-guardar`, `consola-ayuda-quitar`).
- El manual no tiene datos de las empresas.

## Pendiente

- Escribir la ayuda del resto de los módulos. Ya se puede hacer desde la consola o en el repositorio, por grupos y revisada por cada dueño.
