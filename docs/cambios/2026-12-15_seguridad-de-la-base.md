# Seguridad de la base (paquete de gerencia, sección «Seguridad y datos»)

15/12/2026 · RN-PLT-01, RN-PLT-02 y D-AUD-03.

## Cómo estaba

- 373 tablas con `tenant_id` y 380 con RLS, **ninguna en FORCE**: el dueño de las tablas se saltaba el aislamiento.
- 1.196 llaves foráneas entre tablas de empresa y ninguna compuesta `(tenant_id, x_id)`.
- La depuración de la bitácora (AUD-07) guarda sus archivos cifrados en el disco del mismo servidor; en el servidor no hay bucket S3 configurado.
- No hay integración continua en el repositorio: `rls_gaps` solo se revisaba en `PlataformaTest` y en un aviso de `deploy.sh`.

## Plan en tandas

0. **Probar como en el servidor:** `aycha_test` pasa a ser de `aycha_owner_prueba`, sin superusuario (en Docker `aycha_owner` es superusuario y se salta RLS aunque esté en FORCE). *Hecho.*
1. **FORCE** con el rol `aycha_mantenimiento` para lo que cruza empresas. *Hecho (abajo).*
2. **Llaves compuestas** en comprobantes, pedidos, movimientos de almacén y cobros, después de revisar que los datos no tengan cruces.
3. **Llaves compuestas en el resto**, por grupos de módulos, con una vista de las que faltan.
4. **Revisión que falla sola:** `plt:verificar-aislamiento` en `deploy.sh`, que detiene el despliegue si hay huecos.
5. **Archivo de la depuración aparte**, en S3 con bloqueo de sobrescritura; sigue en el disco mientras no haya bucket.

## Tanda 0 · Dueño sin superusuario para las pruebas

En el Docker local:

- se crearon `aycha_owner_prueba` (LOGIN, sin superusuario ni BYPASSRLS) y `aycha_mantenimiento` (NOLOGIN, BYPASSRLS);
- se rehízo `aycha_test` como base de `aycha_owner_prueba`, con las extensiones creadas por el superusuario.

La clave va en `apps/api/.env`, en `DB_OWNER_TEST_USERNAME` y `DB_OWNER_TEST_PASSWORD`, fuera de git. `config/database.php` usa ese dueño cuando la base es `aycha_test`. `TestCase` se niega a correr si el dueño de las pruebas es superusuario.

## Tanda 1 · FORCE

Migración `2026_12_15_000200_plt_aislamiento_force`:

- `enable_tenant_rls` deja las tablas nuevas en FORCE, y las 381 tablas con RLS (de `public` y `audit`) pasan a FORCE.
- Las 24 funciones `SECURITY DEFINER` del dueño pasan a ser de `aycha_mantenimiento`: ingreso por correo y token, clave de API, enlaces públicos, la consola y la bitácora. Funcionan igual que antes, pero el dueño ya no se salta el aislamiento.
- `aycha_mantenimiento` recibe privilegios sobre las tablas: en `audit` solo leer, insertar y borrar lo vencido.
- `rls_gaps` también avisa de las tablas sin FORCE.
- La función nueva `plt_rls_gaps()` lista los huecos:
  - tablas sin RLS;
  - tablas con RLS sin FORCE;
  - tablas con RLS sin política;
  - funciones `SECURITY DEFINER` de un rol que obedece RLS;
  - la app con un rol que se salta RLS.
- Si el rol no existe y quien migra no es superusuario, la migración se detiene, dice qué correr y no cambia nada.

Código:

- `App\Support\Mantenimiento` y la conexión `pgsql_mantenimiento`, que hace `SET ROLE` al conectarse (`AppServiceProvider`).
- El sembrador entra con el rol de mantenimiento. `PerDemoSeeder`, `PrsDemoSeeder` y `Tab\Services\Base::enEmpresa` vuelven al rol de antes en lugar de `RESET ROLE`.
- El traspaso de RMD escribe con el rol de mantenimiento y vuelve al dueño solo para `ALTER TABLE … TRIGGER`.
- Respaldos de la plataforma: `pg_dump --role=aycha_mantenimiento`. La prueba de restauración cuenta empresa por empresa, porque la copia conserva el FORCE.
- Comando `php artisan plt:verificar-aislamiento`.
- Pruebas nuevas en `PlataformaTest`:
  - FORCE sin huecos;
  - el dueño sin empresa no ve nada, con una empresa solo ve lo suyo y no escribe en otra;
  - el rol de mantenimiento ve todas.

Las vistas `budget_vs_actual_v`, `v_kpi_latest` y `b2b_receivables_v` son del dueño. Antes se saltaban RLS; ahora filtran por la empresa de la sesión.

### Para llevarlo al servidor

Antes de desplegar, `postgres` debe crear el rol (una vez):

```sql
CREATE ROLE aycha_mantenimiento NOLOGIN NOSUPERUSER BYPASSRLS NOCREATEDB NOCREATEROLE;
GRANT aycha_mantenimiento TO aycha_owner;
GRANT aycha_app TO aycha_mantenimiento;
```

Sin el rol, la migración se detiene sin cambiar nada.

## Tanda 2 · Llaves compuestas donde más importa

Antes de escribirla se revisaron, solo leyendo, las 1.196 llaves entre tablas de empresa. Ninguna fila apunta a otra empresa, ni en la base local ni en el servidor.

Migración `2026_12_15_000300_plt_llaves_compuestas_prioridad`. Crea la función `enable_tenant_fks(tabla)`, que por cada llave simple hacia otra tabla de empresa:

- agrega en el destino `UNIQUE (tenant_id, columna)`, si no lo tiene;
- agrega la llave `(tenant_id, columna)` con la misma acción al borrar. `SET NULL` deja en blanco solo la columna, nunca `tenant_id`. Se crea `NOT VALID` y se valida enseguida.

La llave simple se conserva: el traspaso de RMD lee las llaves para saber en qué orden vaciar.

Tablas de esta tanda:

- comprobantes y guías;
- pedidos y sus líneas, historial, descuentos, reprogramaciones y avisos de peso;
- almacén: movimientos, saldos, reservas, traslados, ingresos, conteos, mermas y alertas;
- cobros: pagos, aplicaciones, promesas, recordatorios y traslados de caja.

## Tanda 3 · Llaves compuestas en el resto

Migración `2026_12_15_000400_plt_llaves_compuestas_resto`: la misma función en todas las demás tablas con `tenant_id`. Desde aquí `plt_rls_gaps()` también lista las llaves entre tablas de empresa que no tienen `tenant_id`. Una tabla nueva se arregla con `SELECT enable_tenant_fks('tabla')` en su migración.

Prueba: ni el rol de mantenimiento puede hacer que una línea de pedido de Carnes Selectas apunte a un pedido de Don Guando (error 23503).

## Tanda 4 · El despliegue se detiene si hay huecos

`deploy.sh` corre `php artisan plt:verificar-aislamiento` después de migrar, en lugar del aviso de `rls_gaps`. Si encuentra huecos:

- se detiene antes de reiniciar la cola y la web;
- no anota el despliegue como completo.

Con migraciones sin correr no se comprueba. El repositorio no tiene integración continua: esta es la revisión que falla sola.

## Tanda 5 · Archivo de la depuración aparte (D-AUD-03)

- `S3::guardarBloqueado()` sube con:
  - `x-amz-object-lock-mode` (por defecto COMPLIANCE);
  - `x-amz-object-lock-retain-until-date`, por los años de la auditoría;
  - `Content-MD5`;
  - `If-None-Match: *`, para no escribir nunca encima.
- `Retencion` lo usa si hay `AUD_ARCHIVO_BUCKET`, y `archive_file` queda con el prefijo `s3:`. Si el proveedor rechaza la subida (por ejemplo, un bucket sin bloqueo), la corrida queda «Falló» y no se borra nada.
- Sin bucket, el archivo sigue en el disco del servidor y AUD-07 muestra un aviso. El detalle de cada corrida dice dónde quedó el archivo.

Para activarlo hace falta elegir un proveedor que tenga bloqueo de objetos (Amazon S3, Cloudflare R2, Wasabi, Backblaze B2 o MinIO), crear el bucket **con el bloqueo activo** y cargar en el servidor `AUD_ARCHIVO_BUCKET` y, si es otra cuenta, `AUD_ARCHIVO_KEY`, `_SECRET`, `_REGION` y `_ENDPOINT`. Conviene una clave que solo pueda subir.

## Arreglo aparte · Prueba de restauración (RSP-03)

Venía de antes y no lo causó el FORCE. Al restaurar en la base de prueba, `pg_restore --clean` intentaba borrar las extensiones (`pgcrypto`, `citext`, `btree_gist`), que son del superusuario, y terminaba con error aunque los datos quedaran bien. Ahora restaura con una lista (`-L`) que deja fuera las extensiones, que ya están creadas en la base de prueba. Se probó con un respaldo real de `aycha_test`, dos veces seguidas sobre la misma base temporal: las dos terminaron sin error.

## Lo que encontraron las llaves compuestas

Al mover un usuario a otra empresa de la plataforma (SEP), la bitácora de accesos de la empresa destino anotaba como autor el usuario de la empresa de origen: una referencia cruzada entre empresas. Ahora `Seg\Services\Bitacora` guarda el nombre y el rol de quien actúa, pero solo enlaza su usuario si es de la misma empresa.

## Pruebas

Suite completa en `aycha_test`, con un dueño sin superusuario: 889 pruebas. Fallan solo las 12 que ya fallaban antes (ALM 7, AUD revisión trimestral, ETQ, MAE y PER 2). La de grabaciones de TEL falla a veces porque tres registros tienen la misma hora y el orden sale al azar; no tiene que ver con este cambio.
