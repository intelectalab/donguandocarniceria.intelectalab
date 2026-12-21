/**
 * Quién usa este teléfono ahora (para la app de campo sin señal). Las colas de lo hecho sin señal y la
 * copia local de las rutas se guardan por persona: si otra persona entra en el mismo teléfono no ve las
 * rutas de la anterior ni envía sus entregas con su propia sesión, y al cerrar sesión no se borra nada
 * pendiente: se envía cuando su dueña vuelve a entrar.
 */
const CLAVE = "gc:usuario-local";
let actual: string | null = null;

export function fijarUsuarioLocal(id: string | null) {
  actual = id;
  try {
    if (id) localStorage.setItem(CLAVE, id);
  } catch {}
}

/** Id de la persona con sesión en este teléfono (también sin señal: el último que entró). */
export function usuarioLocal(): string | null {
  if (actual) return actual;
  if (typeof window === "undefined") return null;
  try {
    actual = localStorage.getItem(CLAVE);
  } catch {}
  return actual;
}

/** Clave de localStorage propia de la persona actual (sin persona conocida, la clave sola). */
export function clavePorUsuario(base: string): string {
  const u = usuarioLocal();
  return u ? `${base}:${u}` : base;
}
