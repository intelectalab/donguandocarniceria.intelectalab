// Términos del servicio y política de privacidad: lo que lee el servidor de Next desde la API (sin sesión). Siempre
// la versión publicada en este momento: lo que se publica en la consola se ve al recargar.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8010";

export type PaginaLegal = "terminos" | "privacidad";

export type DocumentoLegal = {
  tipo: PaginaLegal; titulo: string; version: number; body_html: string; publicado: string; revisado: boolean;
};

export async function documentoLegal(pagina: PaginaLegal): Promise<DocumentoLegal | null> {
  try {
    const r = await fetch(`${API_URL}/api/v1/publico/legal/${pagina}`, { headers: { Accept: "application/json" }, cache: "no-store" });
    return r.ok ? ((await r.json()) as DocumentoLegal) : null;
  } catch {
    return null;
  }
}
