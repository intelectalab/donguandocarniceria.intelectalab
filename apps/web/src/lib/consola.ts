import { ApiError } from "./api";
import { CONSOLA_COOKIE } from "./auth";

// Consola de Intelectalab (OPS): sesión propia, separada de la de las empresas. Su token («gcc_…») va en otra
// cookie, que dura solo mientras el navegador está abierto; la API la cierra además por inactividad (RN-OPS-16).

export type UsuarioConsola = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  role_name: string;
  status: string;
  twofa_activo: boolean;
  puede: Record<string, boolean>;
};

export function getTokenConsola(): string | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CONSOLA_COOKIE}=`))?.split("=")[1];
  return raw ? decodeURIComponent(raw) : null;
}

export function setTokenConsola(token: string) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSOLA_COOKIE}=${encodeURIComponent(token)}; Path=/consola; SameSite=Lax${secure}`;
}

export function clearTokenConsola() {
  document.cookie = `${CONSOLA_COOKIE}=; Path=/consola; Max-Age=0; SameSite=Lax`;
}

type Options = Omit<RequestInit, "body"> & { body?: unknown };

/** Llama a la API de la consola (/api/v1/consola/...). Sin sesión válida, vuelve al ingreso de la consola. */
export async function apiConsola<T = unknown>(path: string, { body, headers, ...init }: Options = {}): Promise<T> {
  const token = getTokenConsola();
  const res = await fetch(`/api/v1/consola${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      clearTokenConsola();
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/consola/ingreso?vencida=1";
    }
    throw new ApiError(data.message ?? "No se pudo completar la operación.", res.status, data.code, data.errors);
  }
  return data as T;
}

/** Descarga un archivo de la API de la consola con su sesión (el adjunto de un ticket…). */
export async function apiConsolaDescargar(path: string, respaldo = "archivo"): Promise<void> {
  const token = getTokenConsola();
  const res = await fetch(`/api/v1/consola${path}`, {
    headers: { Accept: "application/json, application/octet-stream", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.message ?? "No se pudo descargar el archivo.", res.status, data.code, data.errors);
  }
  const disposicion = res.headers.get("Content-Disposition") ?? "";
  const nombre = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposicion)?.[1];
  const url = URL.createObjectURL(await res.blob());
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre ? decodeURIComponent(nombre) : respaldo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
