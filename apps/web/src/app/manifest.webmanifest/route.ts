import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface TenantManifest {
  general?: boolean;
  name?: string | null;
  short?: string | null;
  trade_name?: string | null;
  primary_color?: string | null;
}

const COLOR_HEX = /^#[0-9a-fA-F]{6}$/;
const HOST_VALIDO = /^[a-z0-9.-]+(:\d{1,5})?$/;
const IP_LITERAL = /^\d{1,3}(\.\d{1,3}){3}(:\d{1,5})?$/;

const ICONOS = [
  { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
];

function limpiarTexto(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const limpio = v.replace(/[\r\n\t]+/g, " ").trim();
  if (!limpio) return null;
  return limpio.length > max ? limpio.slice(0, max).trim() : limpio;
}

async function consultarEmpresa(req: NextRequest): Promise<TenantManifest | null> {
  // Solo sirve para decirle a la API de qué empresa es el manifiesto: nunca se usa como dirección a la que llamar.
  const hostBruto = (
    req.headers.get("x-tenant-host")
    ?? req.headers.get("host")
    ?? ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  if (!hostBruto || !HOST_VALIDO.test(hostBruto)) return null;

  const esLocal = /^(localhost|127\.0\.0\.1|[a-z0-9-]+\.localhost)(:\d{1,5})?$/.test(hostBruto);
  if (!esLocal && IP_LITERAL.test(hostBruto)) return null;

  const apiBase = process.env.API_URL?.trim().replace(/\/+$/, "");
  // En producción Nginx sirve /api en el mismo dominio y fija X-Tenant-Host con el host del sitio: se llama al
  // propio host (ya no a X-Forwarded-Host, que lo puede escribir cualquiera). En local se usa API_URL.
  const url = esLocal
    ? `${apiBase || "http://127.0.0.1:8010"}/api/v1/tenant`
    : `https://${hostBruto}/api/v1/tenant`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Tenant-Host": hostBruto,
      },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as TenantManifest;
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const tenant = await consultarEmpresa(req);

  const esEmpresa = Boolean(tenant && tenant.general === false);
  const nombreLargo = esEmpresa
    ? limpiarTexto(tenant?.trade_name, 60)
      ?? limpiarTexto(tenant?.short, 60)
      ?? limpiarTexto(tenant?.name, 60)
      ?? "GestionCarnica · Comercial"
    : "GestionCarnica · Comercial";

  const nombreCorto = esEmpresa
    ? limpiarTexto(tenant?.short, 20)
      ?? limpiarTexto(tenant?.trade_name, 20)
      ?? limpiarTexto(tenant?.name, 20)
      ?? "GestionCarnica"
    : "GestionCarnica";

  const color = esEmpresa && typeof tenant?.primary_color === "string" && COLOR_HEX.test(tenant.primary_color)
    ? tenant.primary_color
    : "#6E1423";

  const manifest = {
    name: nombreLargo,
    short_name: nombreCorto,
    description: "Pedidos, reparto, producción y comprobantes en un solo lugar",
    start_url: "/inicio",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f6f3ee",
    theme_color: color,
    icons: ICONOS,
    id: "/inicio",
    scope: "/",
  };

  return new NextResponse(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "private, max-age=300",
      Vary: "Host, X-Tenant-Host",
    },
  });
}
