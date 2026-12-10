# RSP · Respaldos y mantenimiento de la plataforma (tanda 3, consola)

Tanda 3 del plan de [revision-eggp-ayuda-y-respaldos.md](../revision-eggp-ayuda-y-respaldos.md): RSP-03 Respaldos de la plataforma y RSP-04 Mantenimiento, en la consola, en el grupo Plataforma del menú. La tanda 4 (manual en PDF y editor del manual) sigue pendiente.

## Antes de esta tanda

Revisé el servidor solo leyendo. Encontré tres cosas:
- **No había respaldo diario.** `backup.sh` corre solo antes de cada despliegue, como root, y guarda en `/root/backups/aycha`, que la aplicación no puede leer.
- El programador de tareas sí corre cada minuto como `www-data`, y `pg_dump` 17 está instalado.
- El usuario dueño de la base no puede crear bases. Por eso la prueba de restauración completa necesita una base aparte creada a mano (ver abajo).

## RSP-03 Respaldos de la plataforma (`/consola/respaldos`)

- **Respaldo diario automático** con `rsp:respaldar`, a las 03:30 de Lima. Hace dos partes:
  - la base completa con `pg_dump -Fc`, usando el usuario dueño;
  - los archivos subidos (`storage/app`) en un `tar.gz`.

  Cada parte se guarda con su huella SHA-256 en `storage/app/private/respaldos-plataforma/`. Se conservan los últimos `rsp_platform_backup_keep` (14); los más antiguos se borran del servidor y su registro queda como «Borrado».
- **Respaldar ahora** (ingeniería y administración): con motivo, en la cola. Solo puede haber uno en curso.
- Cifras: último respaldo, tamaño y tablas de la base, respaldos guardados en el servidor y disco libre. La pantalla avisa si un respaldo falló en los últimos 7 días y recuerda que los respaldos están en el mismo servidor y hay que bajar uno de vez en cuando.
- Historial con buscador, filtros de estado, origen y fechas en la barra, y paginado. La ficha muestra las partes con su huella, la duración, la versión del sistema, las descargas y la última prueba.
- **Descargar** una parte (base o archivos): solo administración de plataforma, con el **código de su app cada vez**. El enlace firmado vale `rsp_platform_backup_link_minutes` (10 minutos). Cada descarga queda en la ficha y en la bitácora.
- **Probar restauración** (ingeniería y administración), en la cola:
  1. revisa que las huellas coincidan;
  2. lee el índice de la base con `pg_restore --list`;
  3. lista el paquete de archivos;
  4. si está configurada `RSP_BASE_PRUEBA`, restaura en esa base aparte y cuenta empresas, usuarios, pedidos y comprobantes.

  Restaurar la base de producción no se ofrece en pantalla: se sigue haciendo a mano en el servidor.
- La empresa (RSP-01) ahora ve «Tus datos están respaldados: el último respaldo de la plataforma se hizo el…». Ve solo la fecha, nunca tamaños ni archivos.

## RSP-04 Mantenimiento (`/consola/mantenimiento`)

- **Aplicación**: entorno, versión de PHP y de Laravel, y disco libre. Avisa si el modo de depuración está encendido en producción o si la configuración no está en caché.
- **Caché** (ingeniería y administración, con motivo):
  - «Caché de datos»: vacía la caché de la aplicación;
  - «Caché de la aplicación»: corre `optimize:clear` y, en producción, `optimize`, como en un despliegue.
- **Cola de trabajos**: pendientes y en proceso por cola, y desde cuándo espera el más antiguo.
- **Trabajos fallidos**: buscador, filtros de cola y fechas, y paginado. La ficha trae el error completo. Se puede reintentar uno o todos, o descartar uno con motivo.
- **Tareas programadas**: las de `routes/console.php`, con su horario y la próxima corrida en hora de Lima. Tienen buscador y paginado.
- Enlace «Avisar un mantenimiento» a Anuncios.

## Cambios técnicos

- Permisos nuevos de la consola (`Ops\Services\Consola`):
  - `backup.manage` y `maintenance.manage`: ingeniería y administración;
  - `backup.download`: solo administración.
- Migración `2026_12_11_000400_rsp_respaldos_plataforma`: crea la tabla global `platform_backups` (sin empresa, la aplicación no puede vaciarla con TRUNCATE) y los dos parámetros nuevos.
- `config/aycha.php`: `RSP_PG_DUMP` y `RSP_PG_RESTORE` (ruta de los programas, si no están en el PATH) y `RSP_BASE_PRUEBA`.
- `app/Modulos/Rsp`:
  - servicios `RespaldosPlataforma` y `Mantenimiento`;
  - trabajos `GenerarRespaldoPlataforma` y `ProbarRespaldoPlataforma`;
  - `ConsolaRespaldoController`.
- Comando `rsp:respaldar`. Además, `rsp:vencer-copias` marca como fallidos los respaldos trabados más de 3 horas.
- Rutas en `routes/api.php`, dentro de la consola, más la descarga firmada `consola.respaldo`.
- `infrastructure/deploy/backup.sh` ya no mete los respaldos de la aplicación en su paquete de archivos.
- Pruebas: `tests/Feature/Modulos/RspPlataformaTest.php` (los programas se simulan).
- Lo probé también con `pg_dump` y `pg_restore` reales sobre aycha_test:
  - respaldo de 32 MB en 3 segundos;
  - prueba correcta: 411 tablas y 577 archivos.

## Para activarlo en el servidor

1. Desplegar y aplicar la migración.
2. El respaldo diario empieza solo esa madrugada. Para la prueba de restauración completa, crear una vez la base aparte como root y ponerla en el `.env` de la API:

   ```
   sudo -u postgres createdb -O aycha_owner aycha_prueba_restauracion
   ```

   ```
   RSP_BASE_PRUEBA=aycha_prueba_restauracion
   ```

## Seguridad

- Roles verificados en la API, en cada acción. Descargar exige ser administración y el código del segundo factor.
- Enlace firmado de pocos minutos, que lleva quién lo pidió. Al descargar se vuelve a comprobar que esa persona siga siendo administración de plataforma.
- La contraseña de la base va solo en una variable de entorno del proceso y se borra de cualquier mensaje de error.
- Los programas se llaman con la lista de argumentos, sin pasar por el shell.
- Las rutas de archivos se limitan a la carpeta de respaldos.
- La base de prueba nunca puede ser la principal.
- Entradas validadas y throttle con prefijo en cada ruta.
- Todo queda en la bitácora de la consola.
