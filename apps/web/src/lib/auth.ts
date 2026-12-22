// Token de Sanctum en una cookie: el proxy la lee para redirigir y el cliente de la API la envía.
// Con "Mantener la sesión", dura lo mismo que el token largo de la API (30 días).
export const TOKEN_COOKIE = "gc_token";
// Nombre anterior: se sigue leyendo para no cerrar la sesión de nadie; al volver a entrar se guarda con el nuevo.
export const TOKEN_COOKIE_ANTERIOR = "aycha_token";
/** El token de la cookie nueva o, si no está, de la anterior (lado servidor: proxy y rutas). */
export const tokenDe = (cookies: { get(n: string): { value: string } | undefined }) => cookies.get(TOKEN_COOKIE)?.value || cookies.get(TOKEN_COOKIE_ANTERIOR)?.value;
// Sesión de la consola de Intelectalab (lib/consola): otra cookie, sin relación con la de las empresas.
export const CONSOLA_COOKIE = "gc_consola";
const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30;

export function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const leer = (n: string) => document.cookie.split("; ").find((c) => c.startsWith(`${n}=`))?.split("=")[1];
  const raw = leer(TOKEN_COOKIE) || leer(TOKEN_COOKIE_ANTERIOR);
  return raw ? decodeURIComponent(raw) : null;
}

export function setToken(token: string, remember: boolean) {
  const lifetime = remember ? `; Max-Age=${REMEMBER_MAX_AGE}` : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/${lifetime}; SameSite=Lax${secure}`;
  document.cookie = `${TOKEN_COOKIE_ANTERIOR}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function clearToken() {
  document.cookie = `${TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = `${TOKEN_COOKIE_ANTERIOR}=; Path=/; Max-Age=0; SameSite=Lax`;
  // Sin sesión, sin los colores de la empresa anterior (lib/temaMarca).
  document.getElementById("gc-tema-marca")?.remove();
  try {
    localStorage.removeItem("gc-tema-marca");
  } catch {}
}
