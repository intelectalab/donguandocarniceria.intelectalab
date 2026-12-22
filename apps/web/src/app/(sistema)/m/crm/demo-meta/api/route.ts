import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE } from "@/lib/auth";

const GRAPH_VERSION = "v26.0";
const SOLO_DIGITOS = /^\d{5,30}$/;

type Body =
  | {
      action: "send";
      accessToken: string;
      phoneNumberId: string;
      to: string;
      mode: "template" | "text";
      templateName?: string;
      templateLang?: string;
      text?: string;
    }
  | {
      action: "create_template";
      accessToken: string;
      wabaId: string;
      name: string;
      language: string;
      category: string;
      bodyText: string;
      examples: string[];
    }
  | {
      action: "list_templates";
      accessToken: string;
      wabaId: string;
    };

/**
 * Solo la usa quien puede conectar el WhatsApp de la empresa: se pregunta a la API con la sesión de la
 * persona (la misma regla que «Conectar WhatsApp»). No basta con que exista la cookie.
 */
async function puedeUsarla(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) return false;
  const host = (req.headers.get("x-tenant-host") ?? req.headers.get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (!/^[a-z0-9.-]+(:\d{1,5})?$/.test(host)) return false;
  // Como el manifiesto: en local, API_URL; en el servidor, /api del mismo dominio (Nginx la sirve ahí).
  const local = /^(localhost|127\.0\.0\.1|[a-z0-9-]+\.localhost)(:\d{1,5})?$/.test(host);
  const base = local ? (process.env.API_URL ?? "http://127.0.0.1:8010").replace(/\/+$/, "") : `https://${host}`;
  try {
    const r = await fetch(`${base}/api/v1/int/whatsapp`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "X-Tenant-Host": host.split(":")[0] },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  // Cerrada para todos (ver page.tsx): solo responde con DEMO_META=1 en el servidor.
  if (process.env.DEMO_META !== "1") return NextResponse.json({ message: "No encontrado." }, { status: 404 });
  if (!(await puedeUsarla(req))) {
    return NextResponse.json({ ok: false, error: "Esta herramienta es solo para quien conecta el WhatsApp de la empresa: inicia sesión con esa cuenta." }, { status: 403 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false, error: "Solicitud JSON inválida." }, { status: 400 });
  }

  const token = (body.accessToken ?? "").trim();
  if (!token) {
    return NextResponse.json({ ok: false, error: "Falta el ACCESS_TOKEN de Meta." }, { status: 422 });
  }

  try {
    if (body.action === "send") {
      const phoneId = (body.phoneNumberId ?? "").trim();
      const to = (body.to ?? "").replace(/\D/g, "");
      if (!SOLO_DIGITOS.test(phoneId)) {
        return NextResponse.json({ ok: false, error: "PHONE_NUMBER_ID inválido (solo dígitos)." }, { status: 422 });
      }
      if (to.length < 8 || to.length > 16) {
        return NextResponse.json({ ok: false, error: "Número de destino inválido. Incluye el código de país (ej. 51974549976)." }, { status: 422 });
      }

      const payload =
        body.mode === "text"
          ? {
              messaging_product: "whatsapp",
              recipient_type: "individual",
              to,
              type: "text",
              text: { preview_url: false, body: (body.text ?? "").trim() || "Mensaje de prueba desde GestionCarnica." },
            }
          : {
              messaging_product: "whatsapp",
              to,
              type: "template",
              template: {
                name: (body.templateName ?? "hello_world").trim() || "hello_world",
                language: { code: (body.templateLang ?? "en_US").trim() || "en_US" },
              },
            };

      const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneId}/messages`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      return NextResponse.json({ ok: res.ok, status: res.status, endpoint, payload, data });
    }

    if (body.action === "create_template") {
      const wabaId = (body.wabaId ?? "").trim();
      const name = (body.name ?? "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
      const bodyText = (body.bodyText ?? "").trim();
      if (!SOLO_DIGITOS.test(wabaId)) {
        return NextResponse.json({ ok: false, error: "WABA_ID inválido (solo dígitos)." }, { status: 422 });
      }
      if (!name || !bodyText) {
        return NextResponse.json({ ok: false, error: "Completa el nombre y el texto de la plantilla." }, { status: 422 });
      }

      const examples = (body.examples ?? []).map((x) => x.trim()).filter(Boolean);
      const component: Record<string, unknown> = { type: "BODY", text: bodyText };
      if (examples.length > 0) {
        component.example = { body_text: [examples] };
      }

      const payload = {
        name,
        language: (body.language ?? "es").trim() || "es",
        category: (body.category ?? "UTILITY").trim() || "UTILITY",
        components: [component],
      };

      const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${wabaId}/message_templates`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      return NextResponse.json({ ok: res.ok, status: res.status, endpoint, payload, data });
    }

    if (body.action === "list_templates") {
      const wabaId = (body.wabaId ?? "").trim();
      if (!SOLO_DIGITOS.test(wabaId)) {
        return NextResponse.json({ ok: false, error: "WABA_ID inválido (solo dígitos)." }, { status: 422 });
      }
      const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${wabaId}/message_templates?fields=id,name,status,category,language&limit=25`;
      const res = await fetch(endpoint, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      return NextResponse.json({ ok: res.ok, status: res.status, endpoint, data });
    }

    return NextResponse.json({ ok: false, error: "Acción no soportada." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error de red al consultar Meta." },
      { status: 502 },
    );
  }
}
