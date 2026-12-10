# RSP · Respaldos de la empresa (tanda 2)

Tanda 2 del plan de [revision-eggp-ayuda-y-respaldos.md](../revision-eggp-ayuda-y-respaldos.md): RSP-01 Respaldos y exportaciones y RSP-02 Copias descargadas. Las tandas 3 (consola) y 4 (manual en PDF y editor) siguen pendientes; el estado de las tandas está en [2026-12-10_ayu-manual-y-autoayuda.md](2026-12-10_ayu-manual-y-autoayuda.md).

## Qué ve la empresa

**RSP-01 Respaldos y exportaciones** (`/respaldos`, en «Cuenta» del menú, en el menú de la persona y en el buscador). Solo la ven quienes pueden pedir la copia completa o aprobar exportaciones.
- Cifras: última copia descargada, copia en curso, copia lista para descargar y cuánto dura el enlace.
- Aviso si la empresa nunca descargó una copia. No dice «respaldo diario» porque la plataforma todavía no lo garantiza: eso se verá en la tanda 3.
- **Copia completa de los datos**: registros por área (clientes, pedidos, comprobantes, cobros, productos, trabajadores, archivos), «Pedir copia completa» y, cuando está lista, «Descargar».
- **Exportaciones rápidas** en Excel: pedidos, cobros, cuentas por cobrar, comprobantes y clientes. Usan los mismos endpoints de cada pantalla y cada tarjeta sale solo si la persona tiene ese módulo (clientes pide además el permiso de exportarlos).
- **Restaurar datos**: «Pedir una restauración» abre un ticket a soporte con prioridad alta. Lleva la fecha y hora a la que se quiere volver, qué recuperar y qué pasó. La empresa nunca restaura por su cuenta.

**RSP-02 Copias descargadas** (`/respaldos/copias`): historial de las copias completas, con buscador, filtros de estado y fechas en la barra, y paginado. La ficha de cada copia muestra quién la pidió, quién la aprobó, su contenido, su tamaño, su huella SHA-256 y sus descargas. Desde ahí se aprueba o se rechaza. Mientras una copia se prepara, la lista se actualiza sola.

## Cómo funciona la copia completa

1. Se pide con motivo (al menos 10 caracteres), **contraseña** y, si la persona tiene segundo factor, **código de la app**. Se pueden hacer 5 pedidos por hora y solo hay una copia en curso por empresa.
2. Queda **por aprobar**: trae todos los datos personales, así que otra persona con el permiso de aprobar exportaciones la revisa. Quien la pide no la puede aprobar; son las reglas de Auditoría → Exportaciones. Se avisa a quienes aprueban.
3. Al aprobarla, pasa a **Preparando** y la cola arma un ZIP con:
   - `datos/`: un CSV en UTF-8 por cada tabla con datos de la empresa. Trae solo las filas de la empresa: el RLS las filtra y además cada consulta pide la empresa. Las celdas que empiezan como fórmula llevan un apóstrofo.
   - `archivos/`: los adjuntos guardados en el servidor, hasta un tope (`rsp_full_copy_files_max_mb`, 1024 MB). Los que están en el bucket externo o pasan el tope quedan listados en el manifiesto.
   - `resumen.xlsx` (con el formato de Exportar), `manifiesto.json` con filas y huella de cada archivo, y `LEEME.txt`.
   - No incluye tablas de tokens, sesiones, códigos de recuperación, colas ni caché. Tampoco columnas de contraseñas, secretos, claves cifradas, huellas de códigos ni rutas internas de almacenamiento.
4. Queda **lista** y se avisa a quien la pidió. Se descarga con el enlace firmado de Auditoría (solo quien la pidió, o gerencia y administración). El enlace dura `rsp_full_copy_link_hours` (24 h) y cada descarga queda registrada.
5. Cada hora, `rsp:vencer-copias` borra del servidor el ZIP de las copias vencidas y deja el registro. Si una copia lleva más de 6 horas preparándose, la marca como **No se pudo preparar**.

Las copias también se ven en Auditoría → Exportaciones, con sus estados nuevos: «Preparando» y «No se pudo preparar».

## Cambios técnicos

- Permiso nuevo `plt.full_copy.request` (Plataforma), para Administración del sistema. Gerencia lo tiene por tener todos los permisos. Se agrega en el seeder, en las empresas nuevas (`Ops\Services\Empresas`) y en la migración, para las que ya existen.
- Migración `2026_12_11_000300_rsp_copia_completa`:
  - suma `GENERATING` y `FAILED` a los estados de `data_exports`;
  - pasa `size_bytes` a bigint;
  - agrega el índice por módulo de origen.
- `Aud\Services\Exportaciones`: con origen RSP, al aprobar se encola la copia en lugar de generar el Excel.
- `Seg\Services\SegundoFactor::confirmar()`: confirma un código de la app antes de una acción sensible.
- Módulo `app/Modulos/Rsp` (servicio `CopiaCompleta`, trabajo `GenerarCopiaCompleta`, controlador) y rutas en `routes/modulos/rsp.php`. Todas las rutas tienen permiso y throttle con prefijo.
- Web: `src/app/(sistema)/respaldos` y `src/modulos/rsp/comun.tsx`.
- Pruebas: `tests/Feature/Modulos/RspTest.php`.

## Seguridad

- Permisos verificados en la API, en cada ruta. Aprobar exige otra persona.
- Confirmación de identidad: contraseña y segundo factor.
- Datos solo de la empresa, con RLS y además el filtro por empresa en cada consulta. Sin secretos en la copia.
- Validación de todas las entradas.
- SQL con parámetros: los nombres de tablas y columnas salen del catálogo de la base y van entre comillas.
- Enlace firmado que vence y archivo borrado al vencer.
- Throttle con prefijo en cada ruta.
- Todo queda en eventos y en la bitácora de descargas.
