# AYU · Manual y autoayuda

Módulo nuevo, tomado de la sección «Manual y autoayuda» del gestor de eggp. La revisión de eggp y el plan completo están en [revision-eggp-ayuda-y-respaldos.md](../revision-eggp-ayuda-y-respaldos.md).

## Plan de tandas

| Tanda | Pantallas | Estado |
|---|---|---|
| 1 | AYU-01 Centro de ayuda, AYU-02 Ayuda de esta pantalla. Contenido de Seguridad, Clientes, Pedidos y Mostrador. | Hecha (el resto del contenido va por grupos: [nota](2026-12-10_ayu-contenido-por-grupos.md)) |
| 2 | RSP-01 Respaldos y exportaciones, RSP-02 Copias descargadas (empresa) | Hecha: [nota](2026-12-10_rsp-respaldos-de-la-empresa.md) |
| 3 | RSP-03 Respaldos de la plataforma, RSP-04 Mantenimiento (consola) | Hecha: [nota](2026-12-10_rsp-respaldos-de-la-plataforma.md) |
| 4 | AYU-03 Manual en PDF, AYU-04 Contenido del manual en la consola | Hecha: [nota](2026-12-10_ayu-manual-pdf-y-contenido.md) |

Decisiones de la tanda 1 (aprobadas con el plan):
- El contenido del manual vive en el repositorio, un archivo por módulo. Pasará a la consola en la tanda 4.
- Una empresa no restaura respaldos por su cuenta: pide la restauración por ticket (tanda 2).
- El asistente con preguntas de eggp queda fuera de este módulo.

## Tanda 1

Solo web. No hay API, migraciones ni permisos nuevos: el manual no tiene datos de la empresa. Se arma con la sesión que ya está cargada.

**AYU-01 Centro de ayuda** (`/ayuda`; en el menú, abajo, en «Cuenta → Manual y autoayuda»; también aparece en el buscador Ctrl K):
- Buscador que filtra mientras se escribe, sin mayúsculas ni tildes y con todas las palabras. Busca en nombres, textos, botones, pasos, dudas y sinónimos. Si no encuentra nada, lo dice.
- Áreas destacadas: tomar un pedido, vender en el mostrador, fijar la dirección en el mapa, usuarios y accesos. Solo salen las que la persona puede abrir.
- Lista de módulos con resumen. El módulo elegido muestra una pestaña por pantalla y la ficha de esa pantalla: «¿Qué estás haciendo?», acciones clave y botones, paso a paso, dudas frecuentes, y el enlace «Ir a esta pantalla».
- La pantalla elegida va en la dirección (`/ayuda?pantalla=ped-02`) para compartirla.
- Preguntas frecuentes: las generales del sistema y las de cada módulo, filtradas por la búsqueda. Al final, «Pide ayuda a soporte» si el rol puede abrir tickets.

**AYU-02 Ayuda de esta pantalla** (panel lateral):
- Se abre desde el «?» de la cabecera o desde el botón «Ayuda» junto al título. Ese botón solo sale si la pantalla tiene ayuda escrita.
- Pestaña «Ayuda de esta pantalla»: la ficha de la pantalla abierta y botones para ver las otras pantallas del módulo, con «Ir a esta pantalla».
- Pestaña «Explorar el manual»: buscador y todos los módulos con sus pantallas.
- Abajo: «Ver el manual completo» y «Pedir ayuda a soporte».
- Al cambiar de pantalla, el panel se cierra.

**Qué ayuda ve cada persona:** solo la de los módulos de su menú que están encendidos en la empresa, y solo de las pantallas que su rol puede abrir. «Mi cuenta» y «Mis sesiones» las ve todo el que entra. En eggp el filtro de perfil era manual; aquí sale solo de la sesión.

**Contenido** (`apps/web/src/modulos/ayu/`):
- `tipos.ts`: formato de la ayuda de un módulo y de cada pantalla.
- `contenido/<módulo>.ts`: un archivo por módulo, con las pantallas por código. Los nombres de módulos y pantallas salen de `lib/modulos.json` y no se repiten.
- `contenido/generales.ts`: preguntas frecuentes del sistema.
- `manual.ts`: índice, búsqueda y filtro por persona. Para sumar un módulo: crear su archivo y agregarlo a `AYUDAS`.
- Regla de redacción: nada de códigos internos (pantallas, reglas, permisos, estados en inglés). Solo nombres como los ve la persona.

En esta tanda tienen contenido Seguridad (de «Mi cuenta» en adelante), Clientes y zonas de reparto, Pedidos y Mostrador.

**Seguridad:** los textos se muestran como texto, sin HTML, y la búsqueda es local, en el navegador. No se agregaron rutas a la API ni se exponen datos. Lo que la persona no puede abrir tampoco se le describe.

## Pendiente
- Ayuda del resto de los módulos, por grupos, revisada por cada dueño de módulo.
