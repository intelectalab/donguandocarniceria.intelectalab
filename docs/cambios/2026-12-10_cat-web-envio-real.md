# Publicación web llega de verdad a la tienda (10/12/2026)

Antes, lo que se marcaba en Catálogo → Publicación web no llegaba a WooCommerce cuando se esperaba:
- El botón «Enviar» solo cambiaba el estado a «Sincronizado», sin enviar nada.
- La corrida automática de catálogo de Tienda web sí recogía los cambios, pero solo si la tienda ya tenía una corrida de catálogo hecha a mano. En una tienda nueva no corría nunca.
- Solo se enviaba publicado o borrador. El título y la descripción web no viajaban.

## Qué cambió

- **«Enviar» envía.** Corre una corrida de catálogo de Tienda web solo con las variantes de ese producto, en cada tienda que cumple todo esto:
  - está activa o en prueba;
  - sincroniza el catálogo;
  - tiene conector;
  - tiene el producto vinculado en Mapeo de productos.

  La corrida queda en Sincronización como manual, con el nombre de quien la pidió. Si todas las tiendas quedan al día, el producto pasa a «Sincronizado» o «No publicado». Si alguna falla, sigue «Pendiente» y el aviso dice qué tienda falló y por qué.
- **Sin vínculo, lo explica.** Si el producto no está vinculado en ninguna tienda, «Enviar» responde que hay que vincularlo en Tienda web → Mapeo de productos.
- **Título y descripción.** En el envío a mano también van el título web y la descripción web:
  - si están vacíos, no se tocan los de WooCommerce;
  - en productos con variaciones van una sola vez al producto padre.

  La imagen no se envía: se sube en la tienda.
- **La corrida automática arranca sola.** Si la tienda nunca tuvo corrida de catálogo, el programador mira los cambios del último día.
- **Pantalla.** El aviso y el mensaje de Publicación web dicen lo que hace ahora. La ayuda de Catálogo (Publicación web) también, con una duda nueva sobre qué hacer si no está vinculado.

## Seguridad

- **Permisos.** La ruta sigue pidiendo el módulo Catálogo con edición y el permiso de publicar en la web. Solo se envían las variantes del producto que la persona puede ver (`delAlcance`).
  - La tienda no se filtra por las tiendas asignadas a la persona: publicar en la web es su permiso, y la corrida queda acotada a ese producto.
- **Límite de intentos.** La ruta tiene su propio límite (`throttle:20,1,cat-web-enviar`), porque ahora habla con WooCommerce.
- **Descripción.** Va como texto escapado: no puede llevar HTML ni scripts a la tienda. Se corta a 5000 caracteres y el título a 200.
- **Datos aislados.** Todo corre con RLS de la empresa. Las credenciales de WooCommerce siguen en Integraciones y no salen en la respuesta.

## Pruebas (aycha_test)

`CatWebTest`, 8 pruebas:
- «Enviar» con una tienda que responde y otra sin credenciales: el producto queda pendiente. Sin la que falla, queda «No publicado».
- El título y la descripción llegan escapados.
- En un producto con variaciones, los textos van al padre.
- Un producto sin vínculo recibe el aviso.
- El programador envía aunque la tienda no tenga corridas de catálogo.

`WebTest`, `AyuTest` y `CatTest` siguen pasando (27 pruebas). Pint sin observaciones.

En el navegador, con la cuenta de Marketing de prueba, «Enviar» en un producto pendiente de la tienda principal (sin credenciales en aycha_test) mostró el error de esa tienda, y el producto siguió pendiente.

Nota: durante el diagnóstico se borraron con la conexión de dueño las corridas de catálogo viejas de aycha_test. Es la base de pruebas; su base aycha no se tocó.

## Queda igual (para Tienda web)

En la corrida automática, si un producto está en dos tiendas y una falla, la otra lo deja «Sincronizado». El envío a mano sí lo deja pendiente.

Publicación web sigue mostrando códigos internos en sus cifras («KPI-CAT-02», «RN-CAT-09») y en el aviso de registro vencido. No se tocaron.
