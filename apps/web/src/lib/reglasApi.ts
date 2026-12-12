import reglas from "./reglas-api.json";

/**
 * Lo que exige cada acción de la API (lo genera «php artisan permisos:mapa» desde las rutas): módulo, letra y permisos
 * especiales (basta uno). La sesión lo usa en permite() para no mostrar un botón que la API va a rechazar.
 */
type Regla = [string | null, string | null, string[]];

const LISTA = Object.entries(reglas as unknown as Record<string, Regla>)
  .map(([clave, regla]) => {
    const [metodo, ruta] = clave.split(" ");
    const variables = (ruta.match(/\{[^}]+\}/g) ?? []).length;
    const patron = ruta.split(/\{[^}]+\}/).map((t) => t.replace(/[.*+?^$()|[\]\\]/g, "\\$&")).join("[^/]+");
    return { metodo, variables, rx: new RegExp(`^${patron}$`), regla };
  })
  // Lo literal antes que lo variable: «/pedidos/nuevo» gana a «/pedidos/{id}».
  .sort((a, b) => a.variables - b.variables);

/** La regla de una acción («POST», "/v1/cal/inspecciones" o con el id ya puesto), o null si la API no exige nada. */
export function reglaDe(metodo: string, ruta: string): Regla | null {
  const m = metodo.toUpperCase();
  const r = ruta.split("?")[0].replace(/\/+$/, "");
  return LISTA.find((x) => x.metodo === m && x.rx.test(r))?.regla ?? null;
}
