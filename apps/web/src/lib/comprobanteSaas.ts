import { toast } from "@/components/ui";
import { fecha, soles } from "@/lib/formato";

/** Lo que hace falta de un comprobante del SaaS para imprimirlo o armar su XML (consola y «Mi suscripción»). */
export type ComprobanteImprimible = {
  number: string | null; doc_type: string; doc_type_name: string; issue_date: string | null; due_date: string | null;
  customer_doc_type: string; customer_doc_number: string; customer_name: string; customer_address: string | null;
  subtotal: number; igv: number; total: number; sunat_status_name: string; original?: string | null; reason?: string | null;
  lineas: { description: string; quantity?: number; unit_price?: number; subtotal: number; igv: number; total: number }[];
};

const esc = (t: string | number | null | undefined) => String(t ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[ch]!);

/** Representación impresa en una ventana aparte (Imprimir → Guardar como PDF). */
export function imprimirComprobante(c: ComprobanteImprimible, emisor: { ruc: string | null | undefined; nombre: string | null | undefined }) {
  const filas = c.lineas.map((l) => `<tr><td>${esc(l.description)}</td><td class="n">${Number(l.quantity ?? 1)}</td><td class="n">${soles(l.unit_price ?? l.subtotal)}</td><td class="n">${soles(l.subtotal)}</td><td class="n">${soles(l.igv)}</td><td class="n">${soles(l.total)}</td></tr>`).join("");
  const w = window.open("", "_blank", "width=800,height=900");
  if (!w) return toast.error("El navegador bloqueó la ventana: permite las ventanas emergentes.");
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(c.number)}</title><style>
    body{font-family:Arial,sans-serif;color:#222;margin:32px;font-size:13px} h1{font-size:18px;margin:0} .caja{border:1px solid #333;padding:10px 14px;text-align:center;float:right}
    table{width:100%;border-collapse:collapse;margin-top:18px} th,td{border-bottom:1px solid #ccc;padding:6px;text-align:left} .n{text-align:right} .t td{font-weight:bold;border:0}
    .muted{color:#666} @media print{button{display:none}}</style></head><body>
    <div class="caja"><b>RUC ${esc(emisor.ruc)}</b><br>${esc(c.doc_type_name).toUpperCase()} ELECTRÓNICA<br><b>${esc(c.number ?? "BORRADOR")}</b></div>
    <h1>${esc(emisor.nombre)}</h1><p class="muted">GestionCarnica · Intelectalab</p><br style="clear:both">
    <p><b>Cliente:</b> ${esc(c.customer_name)}<br><b>${esc(c.customer_doc_type)}:</b> ${esc(c.customer_doc_number)}<br>${c.customer_address ? `<b>Dirección:</b> ${esc(c.customer_address)}<br>` : ""}
    <b>Emisión:</b> ${c.issue_date ? fecha(c.issue_date) : "—"}${c.due_date ? ` · <b>Vence:</b> ${fecha(c.due_date)}` : ""}${c.original ? `<br><b>Modifica a:</b> ${esc(c.original)} · ${esc(c.reason)}` : ""}</p>
    <table><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">Valor unit.</th><th class="n">Valor</th><th class="n">IGV</th><th class="n">Importe</th></tr></thead><tbody>${filas}</tbody>
    <tfoot><tr class="t"><td class="n" colspan="5">Total</td><td class="n">${soles(c.total)}</td></tr></tfoot></table>
    <p class="muted">Representación impresa. Estado ante SUNAT: ${esc(c.sunat_status_name)}.</p><button onclick="print()">Imprimir</button></body></html>`);
  w.document.close();
}

/**
 * XML del comprobante en formato UBL 2.1, armado con sus datos. Es la vista previa: el XML firmado lo genera el OSE
 * cuando GestionCarnica le envíe sus comprobantes, así que este no lleva firma ni código hash.
 */
export function xmlComprobante(c: ComprobanteImprimible, emisorRuc: string | null | undefined): string {
  const raiz = c.doc_type === "CREDIT_NOTE" ? "CreditNote" : "Invoice";
  const tipo = c.doc_type === "INVOICE" ? "01" : c.doc_type === "RECEIPT" ? "03" : "07";
  const doc = c.customer_doc_type === "RUC" ? "6" : "1";
  const lineas = c.lineas.map((l, i) => `  <cac:${raiz === "Invoice" ? "InvoiceLine" : "CreditNoteLine"}>
    <cbc:ID>${i + 1}</cbc:ID>
    <cbc:${raiz === "Invoice" ? "InvoicedQuantity" : "CreditedQuantity"} unitCode="ZZ">${Number(l.quantity ?? 1)}</cbc:${raiz === "Invoice" ? "InvoicedQuantity" : "CreditedQuantity"}>
    <cbc:LineExtensionAmount currencyID="PEN">${l.subtotal.toFixed(2)}</cbc:LineExtensionAmount>
    <cac:TaxTotal><cbc:TaxAmount currencyID="PEN">${l.igv.toFixed(2)}</cbc:TaxAmount></cac:TaxTotal>
    <cac:Item><cbc:Description>${esc(l.description)}</cbc:Description></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="PEN">${Number(l.unit_price ?? l.subtotal).toFixed(2)}</cbc:PriceAmount></cac:Price>
  </cac:${raiz === "Invoice" ? "InvoiceLine" : "CreditNoteLine"}>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<${raiz} xmlns="urn:oasis:names:specification:ubl:schema:xsd:${raiz}-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:ID>${esc(c.number ?? "BORRADOR")}</cbc:ID>
  <cbc:IssueDate>${esc(c.issue_date ?? "")}</cbc:IssueDate>
  ${raiz === "Invoice" ? `<cbc:InvoiceTypeCode>${tipo}</cbc:InvoiceTypeCode>` : `<cac:DiscrepancyResponse><cbc:ReferenceID>${esc(c.original)}</cbc:ReferenceID><cbc:Description>${esc(c.reason)}</cbc:Description></cac:DiscrepancyResponse>`}
  <cbc:DocumentCurrencyCode>PEN</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="6">${esc(emisorRuc)}</cbc:ID></cac:PartyIdentification></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="${doc}">${esc(c.customer_doc_number)}</cbc:ID></cac:PartyIdentification>
    <cac:PartyLegalEntity><cbc:RegistrationName>${esc(c.customer_name)}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:TaxTotal><cbc:TaxAmount currencyID="PEN">${c.igv.toFixed(2)}</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="PEN">${c.subtotal.toFixed(2)}</cbc:LineExtensionAmount>
    <cbc:PayableAmount currencyID="PEN">${c.total.toFixed(2)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lineas}
</${raiz}>`;
}
