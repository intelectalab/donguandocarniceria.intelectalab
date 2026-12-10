# AYU · Contenido del manual por grupos del menú

Siguiendo el «Manual y autoayuda» de erp-saas: allá está escrita la ayuda de todas las pantallas (80 de la empresa y 18 de la consola). Aquí se completa por grupos del menú, en 7 tandas.

| Tanda | Grupo | Estado |
|---|---|---|
| 1 | Ventas y canales (Catálogo, Clientes, Pedidos, Mostrador, Tienda web) + perfiles y candado | Hecha |
| 2 | Finanzas e indicadores (Facturación, Caja, Gastos, Tablero) | Pendiente |
| 3 | Almacén y reparto | Pendiente |
| 4 | Producción y calidad | Pendiente |
| 5 | Abastecimiento y contabilidad + Nuevos canales | Pendiente |
| 6 | Atención y marketing + Control fino | Pendiente |
| 7 | Plataforma + Producto SaaS + manual de la consola | Pendiente |

## Tanda 1

**Contenido.** Se agregó la ayuda de Catálogo y listas de precio (13 pantallas) y de Tienda web y Mercado Pago (9 pantallas), escrita a partir de las pantallas y las reglas de la API como están hoy. Clientes, Pedidos y Mostrador ya estaban completos. Ventas y canales queda con ayuda en sus 60 pantallas, y el manual pasa de 48 a 70 pantallas.

Para revisar con quien lleva cada módulo:
- Publicación web: «Enviar» solo marca el cambio como enviado. El envío real a la tienda lo hará otro módulo.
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
