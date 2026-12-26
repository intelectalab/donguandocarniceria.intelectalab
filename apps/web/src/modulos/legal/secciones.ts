// Cookies, cancelación y derechos ARCO salen de los mismos documentos publicados (privacidad y términos): se muestran
// sus apartados, no una copia. Así hay un solo texto que mantener y que revisar el abogado.

/** Los apartados del documento cuyo título contiene alguna de las palabras, en ese orden y sin su número. Vacío si no están. */
export function apartados(html: string, palabras: string[]): string {
  const partes = html.split(/(?=<h2>)/).filter((p) => p.startsWith("<h2>"));
  const titulo = (p: string) => p.slice(4, p.indexOf("</h2>")).toLowerCase();
  return palabras.map((w) => partes.find((p) => titulo(p).includes(w)) ?? "").join("").replace(/<h2>\s*\d+\.\s*/g, "<h2>");
}
