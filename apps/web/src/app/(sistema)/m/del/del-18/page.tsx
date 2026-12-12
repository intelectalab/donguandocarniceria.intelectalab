"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, MessageCircle, Printer } from "lucide-react";
import { Alert, Badge, Button, FiltroFecha, PageHeader, Select, toast } from "@/components/ui";
import { apiVerPdf, mensajeDe } from "@/lib/api";
import { fecha, kg, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { BarraApp } from "@/modulos/del/App";
import { enviar } from "@/modulos/del/cola";
import { Dato, Seccion, Vacio, hoyLima, useDatos } from "@/modulos/del/comunes";
import { R, type Hoja, type RutaResumen } from "@/modulos/del/tipos";

type Linea = { nombre: string; cantidad: number; por_kg: boolean; precio: number; kg_pedido: number | null; kg_pesado: number | null; dif_kg: number | null; dif_pct: number | null; monto: number; monto_estimado: number };
type Ticket = {
  pedido: string; cliente: string | null; fecha: string; marca: string | null; lineas: Linea[]; subtotal: number; subtotal_estimado: number; ajustes: number; delivery: number;
  total: number; pagado: number; por_cobrar: number; diferencia_peso: number; pesado: boolean; stop_id: string; route_id: string; seq: number; status: string; telefono: string | null;
};

/** DEL-18 Ticket de entrega: lo pedido frente a lo pesado, con el total a cobrar; se muestra o se envía por WhatsApp (RN-DEL-15). */
export default function TicketEntrega() {
  return <Suspense><Pantalla /></Suspense>;
}

function texto(t: Ticket) {
  const l = t.lineas.map((x) => `• ${x.nombre}: ${x.por_kg ? `${x.kg_pesado ?? x.kg_pedido} kg` : x.cantidad} — ${soles(x.monto)}`).join("\n");
  return `${t.marca ?? ""} · Pedido ${t.pedido}\n${l}\nDelivery: ${soles(t.delivery)}\nTotal: ${soles(t.total)}\nPagado: ${soles(t.pagado)}${t.por_cobrar > 0 ? `\nPor cobrar: ${soles(t.por_cobrar)}` : ""}`;
}

function Pantalla() {
  const router = useRouter();
  const paradaParam = useSearchParams().get("parada");
  const [dia, setDia] = useState(hoyLima());
  const [rutaSel, setRutaSel] = useState("");
  const [paradaSel, setParadaSel] = useState("");

  const rutas = useDatos<{ data: RutaResumen[] }>(paradaParam ? null : `/v1/del/app/rutas?fecha=${dia}`);
  const rutaId = rutaSel || rutas.datos?.data.find((r) => r.status === "IN_ROUTE")?.id || rutas.datos?.data[0]?.id || "";
  const hoja = useDatos<Hoja>(!paradaParam && rutaId ? `/v1/del/app/rutas/${rutaId}` : null);
  const parada = paradaParam || paradaSel || hoja.datos?.paradas.find((p) => ["PENDING", "ARRIVED"].includes(p.status))?.id || hoja.datos?.paradas[0]?.id || "";

  const { datos: t, error, cargando } = useDatos<Ticket>(parada ? `/v1/del/paradas/${parada}/ticket` : null);
  // Registrar que el cliente vio el ticket es del repartidor o de control; los demás solo lo muestran o lo envían.
  const { permite } = useSesion();
  const registra = permite("POST", `/v1/del/paradas/${parada || "x"}/ticket`);
  const registrar = async (via: "SHOWN" | "WHATSAPP") => {
    if (!t) return;
    if (via === "WHATSAPP" && t.telefono) window.open(`https://wa.me/${t.telefono}?text=${encodeURIComponent(texto(t))}`, "_blank", "noopener");
    if (!registra) return;
    try {
      const r = await enviar({ type: "TICKET", stop_id: t.stop_id, resumen: `Ticket ${t.pedido}`, payload: { via } });
      toast.ok(r ? "Ticket registrado." : "Sin señal: se registrará al volver la conexión.");
    } catch (x) { toast.error(mensajeDe(x)); }
  };

  return (
    <div className="mx-auto max-w-[560px] space-y-4 pb-20 md:pb-6">
      {paradaParam && (
        <Button className="print:hidden" variant="ghost" icon={ArrowLeft} onClick={() => (t ? router.push(`${R.parada}?id=${t.stop_id}&ruta=${t.route_id}`) : router.back())}>Volver a la parada</Button>
      )}
      <PageHeader description="Muéstralo al cliente antes de cobrar: lo pedido, lo que pesó y el total." />
      {!paradaParam && (
        <div className="grid gap-2 sm:grid-cols-3 print:hidden">
          <FiltroFecha etiqueta="Fecha" value={dia} onChange={(v) => { setDia(v || hoyLima()); setRutaSel(""); setParadaSel(""); }} />
          <Select
            aria-label="Ruta"
            value={rutaId}
            onChange={(e) => { setRutaSel(e.target.value); setParadaSel(""); }}
            options={(rutas.datos?.data ?? []).map((r) => ({ value: r.id, label: `${r.code} (${r.paradas})` }))}
            placeholder="Sin rutas"
          />
          <Select
            aria-label="Parada"
            value={parada}
            onChange={(e) => setParadaSel(e.target.value)}
            options={(hoja.datos?.paradas ?? []).map((p) => ({ value: p.id, label: `${p.seq}. ${p.cliente ?? p.pedido}` }))}
            placeholder="Sin paradas"
          />
        </div>
      )}
      {error && <Alert tone="bad">{error}</Alert>}
      {!parada ? <Vacio>No hay paradas con ticket para esta fecha.</Vacio> : cargando ? <Vacio>Cargando…</Vacio> : !t ? null : (
        <>
          <Seccion titulo={`${t.marca ?? ""} · ${t.pedido}`}>
            <p className="text-[12.5px] text-muted">{t.cliente ?? "—"} · {fecha(t.fecha)}</p>
            <ul className="mt-2 divide-y divide-line">
              {t.lineas.map((l, i) => (
                <li key={i} className="py-2 text-[13.5px]">
                  <span className="flex justify-between gap-2"><span className="font-medium text-ink">{l.nombre}</span><span className="font-medium">{soles(l.monto)}</span></span>
                  <span className="block text-[12.5px] text-muted">
                    {l.por_kg ? <>Pedido {kg(l.kg_pedido)} · pesó {l.kg_pesado != null ? kg(l.kg_pesado) : "—"} · {soles(l.precio)}/kg</> : <>{l.cantidad} × {soles(l.precio)}</>}
                    {l.dif_pct != null && Math.abs(l.dif_pct) >= 0.1 && <span className="ml-1.5"><Badge tone={Math.abs(l.dif_pct) > 10 ? "warn" : "neutral"}>{l.dif_pct > 0 ? "+" : ""}{l.dif_pct}%</Badge></span>}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 border-t border-line pt-2">
              <Dato label="Subtotal">{soles(t.subtotal)}</Dato>
              {t.pesado && Math.abs(t.diferencia_peso) > 0.004 && <Dato label="Diferencia por peso">{t.diferencia_peso > 0 ? "+" : ""}{soles(t.diferencia_peso)}</Dato>}
              {Math.abs(t.ajustes - t.delivery) > 0.004 && <Dato label="Descuentos y ajustes">{soles(t.ajustes - t.delivery)}</Dato>}
              <Dato label="Delivery">{t.delivery > 0 ? soles(t.delivery) : "Gratis"}</Dato>
              <Dato label="Total">{soles(t.total)}</Dato>
              <Dato label="Pagado">{soles(t.pagado)}</Dato>
              <div className="mt-1 flex items-baseline justify-between text-[17px] font-semibold"><span>Por cobrar</span><span>{soles(t.por_cobrar)}</span></div>
            </div>
            <p className="mt-3 text-[11.5px] text-muted">Los productos de peso variable se cortan a mano; el monto final corresponde al peso exacto de balanza.</p>
          </Seccion>
          <div className="grid grid-cols-3 gap-2 print:hidden">
            {registra && <Button icon={Eye} onClick={() => registrar("SHOWN")}>Lo vio</Button>}
            <Button variant="primary" icon={MessageCircle} disabled={!t.telefono} onClick={() => registrar("WHATSAPP")}>WhatsApp</Button>
            <Button icon={Printer} onClick={() => void apiVerPdf(`/v1/del/paradas/${t.stop_id}/ticket/pdf`, `ticket-${t.pedido}.pdf`).catch((x) => toast.error(mensajeDe(x)))}>PDF</Button>
          </div>
        </>
      )}
      <BarraApp activa="parada" rutaId={t?.route_id ?? (rutaId || null)} />
    </div>
  );
}
