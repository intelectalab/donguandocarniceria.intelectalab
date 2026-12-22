"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight, BarChart3, Bike, CalendarDays, CheckCircle2, Clock, Inbox, MessageCircleWarning, Package, Receipt, Scale,
  Snowflake, Store, Timer, Truck, type LucideIcon,
} from "lucide-react";
import { FUNCIONES } from "./Cabecera";
import { FormDemo } from "./FormDemo";
import { UltimosArticulos } from "@/components/blog/Ultimos";
import { MarcoPublico, useMarco } from "./MarcoPublico";
import { Aparece } from "./Movimiento";
import { BotonWhatsApp } from "./WhatsApp";
import { Planes } from "./Planes";
import { VistaBandeja, VistaBoleta, VistaCamara, VistaConsignacion, VistaMostrador, VistaRentabilidad, VistaRepartidor, VistaTablero } from "./Vistas";
import { PREGUNTAS_INICIO } from "./preguntas";

// Textos de la página pública del prototipo nuevo, con el nombre de GestionCarnica.

const PROBLEMAS: { icono: LucideIcon; titulo: string; texto: string; costo: string }[] = [
  { icono: MessageCircleWarning, titulo: "Pedidos perdidos en el chat", texto: "Audios de WhatsApp sin anotar, pedidos duplicados y clientes molestos esperando respuesta mientras atiendes el mostrador a toda prisa.", costo: "Ventas que se pierden" },
  { icono: Scale, titulo: "Diferencias de peso que nadie cobra", texto: "Cortes que pesan 1.250 kg pero se cobran como 1 kg al ojo, o mermas de hueso y grasa que se van a la basura sin registrar en tu caja.", costo: "Margen que se escapa" },
  { icono: Snowflake, titulo: "Carne que se vence en la cámara", texto: "Lotes antiguos olvidados al fondo de la conservadora. Nadie sabe qué ingresó primero, y lo que vence se termina botando.", costo: "Producto que se bota" },
  { icono: Bike, titulo: "Repartidores que no rinden cuentas", texto: "Cobros en efectivo no liquidados, reclamos por entregas tardías y rutas improvisadas que consumen combustible y gastan el tiempo de tu equipo.", costo: "Plata sin rendir" },
];

const MODULOS: { icono: LucideIcon; antetitulo: string; titulo: string; texto: string; puntos: string[]; vista: ReactNode }[] = [
  {
    icono: Inbox, antetitulo: "La vendedora", titulo: "Arma el pedido sin salir de la conversación",
    texto: "Está en WhatsApp con el cliente y el catálogo al costado. Marca los cortes, el peso o las piezas, y el pedido queda listo para preparar. No lo vuelve a escribir en ningún lado.",
    puntos: ["Sus ventas del mes y cuánto le falta para su meta.", "Sus pedidos de hoy y cuáles ya están en ruta.", "Los clientes nuevos que todavía no atiende.", "Sus borradores sin confirmar."],
    vista: <VistaBandeja />,
  },
  {
    icono: Scale, antetitulo: "El cajero del mostrador", titulo: "Cobra por lo que marca la balanza",
    texto: "Ingresa el peso y el sistema calcula el importe con la lista de precios del local y emite la boleta. Sin cuentas a mano cuando hay cola.",
    puntos: ["Su turno abierto y desde qué hora.", "Cuánto lleva vendido en su turno.", "La diferencia de su último cierre de caja.", "Los fiados por cobrar."],
    vista: <VistaMostrador />,
  },
  {
    icono: Truck, antetitulo: "El repartidor", titulo: "Sale con la ruta en el celular y vuelve con las cuentas hechas",
    texto: "Ve sus paradas del día, va con Google Maps o Waze y registra cómo le pagaron en cada entrega. Al volver, la liquidación ya está armada.",
    puntos: ["Sus entregas de hoy, hechas y pendientes.", "El efectivo que tiene que rendir.", "Su próxima parada.", "Sus incidencias del día."],
    vista: <VistaRepartidor />,
  },
  {
    icono: Snowflake, antetitulo: "El almacenero", titulo: "Sabe qué vence antes de que se venza",
    texto: "Cada lote entra con su fecha. El sistema avisa cuál sale primero y qué está por vencer, para que no se descubra al fondo de la cámara.",
    puntos: ["Los lotes por vencer.", "El stock bajo el mínimo.", "Las recepciones del día.", "Los traslados por recibir en su local."],
    vista: <VistaCamara />,
  },
  {
    icono: Receipt, antetitulo: "La administradora", titulo: "Cierra el día sabiendo que la caja cuadra",
    texto: "Boletas, facturas, notas de crédito y guías salen del mismo pedido. Cada turno cierra su caja y las diferencias pasan a aprobación.",
    puntos: ["Los gastos esperando su aprobación.", "Los cobros vencidos.", "La caja chica por reponer.", "Las ventas entregadas del mes."],
    vista: <VistaBoleta />,
  },
  {
    icono: BarChart3, antetitulo: "El dueño", titulo: "Ve el margen, no solo la venta",
    texto: "Qué corte deja más margen, qué vendedora rinde, qué local crece. Sin IGV y comparado con el mes pasado.",
    puntos: ["Los pedidos del día: por preparar y en ruta.", "Las ventas entregadas del mes y el ticket promedio.", "Los cobros vencidos.", "Las alertas que piden su atención."],
    vista: <VistaRentabilidad />,
  },
  {
    icono: Store, antetitulo: "El visitador de consignación", titulo: "Liquida lo vendido sin perder de vista lo que quedó en vitrina",
    texto: "Si dejas embutidos o piezas en bodegas, minimarkets o restaurantes asociados, cada visita registra lo vendido y lo que sigue en el punto.",
    puntos: ["Sus visitas de hoy.", "Los puntos que no visitó esta semana.", "Las liquidaciones pendientes.", "Lo que está por vencer en los puntos."],
    vista: <VistaConsignacion />,
  },
];

const CAMBIOS: { icono: LucideIcon; antetitulo: string; titulo: string; texto: string }[] = [
  { icono: Scale, antetitulo: "Al gramo", titulo: "Cada venta con su peso real", texto: "El precio se calcula con lo que marca la balanza, sin redondeos a mano." },
  { icono: Truck, antetitulo: "En ruta", titulo: "Repartos con hora y firma", texto: "Ves qué pedido salió, quién lo lleva y cuándo se entregó." },
  { icono: Package, antetitulo: "Por lote", titulo: "Vencimientos a la vista", texto: "Primero sale lo que vence primero y las mermas quedan registradas." },
  { icono: Receipt, antetitulo: "Al día", titulo: "Caja y comprobantes cuadrados", texto: "Boletas, facturas y cierre de caja en el mismo sistema." },
];

const PASOS: { titulo: string; texto: string; icono: LucideIcon; nota: string }[] = [
  { titulo: "Crea tu cuenta con tu RUC", texto: "Te registras en 2 minutos, sin tarjeta. Eliges si empiezas con datos de ejemplo para explorar o con tu empresa vacía.", icono: Timer, nota: "Sin tarjeta" },
  { titulo: "Carga tu catálogo", texto: "Creas tus categorías (res, cerdo, pollo, cuy, embutidos) y cargas tus productos; las listas de precios se importan desde un archivo CSV.", icono: Package, nota: "Precios desde CSV" },
  { titulo: "Empieza a vender y repartir", texto: "Abre la caja en el mostrador y la app en los celulares de tus repartidores. Todo queda registrado al momento en tu panel.", icono: CheckCircle2, nota: "Te acompañamos por WhatsApp" },
];


function Antetitulo({ children, claro = false }: { children: ReactNode; claro?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold tracking-[.08em] uppercase ${claro ? "bg-white/10 text-gold" : "bg-primary-soft text-primary"}`}>
      {children}
    </span>
  );
}

function Encabezado({ antetitulo, titulo, texto }: { antetitulo: string; titulo: string; texto?: string }) {
  return (
    <Aparece className="mx-auto max-w-[760px] text-center">
      <Antetitulo>{antetitulo}</Antetitulo>
      <h2 className="mt-4 font-display text-[clamp(1.9rem,3.4vw,2.7rem)] leading-[1.12] font-bold tracking-[-0.02em]">{titulo}</h2>
      {texto && <p className="mt-3 text-[16px] leading-relaxed text-muted">{texto}</p>}
    </Aparece>
  );
}

/**
 * Página pública de GestionCarnica, con la distribución y los textos de la página del prototipo: portada con el
 * tablero del día, el costo del desorden, los módulos con su vista, lo que cambia, los 3 pasos, los planes
 * (de la API), las preguntas y el pedido de demo. «Pruébalo gratis» lleva al registro de la empresa (ONB-01) y
 * «Agenda una demo» abre el pedido de demo.
 */
export default function Landing() {
  return <MarcoPublico actual="inicio"><ContenidoLanding /></MarcoPublico>;
}

function ContenidoLanding() {
  const { planes, pruebaDias: dias, cargando, plan, setPlan, pedirDemo, probar } = useMarco();

  const botonPrueba = (texto = "Pruébalo gratis", grande = false) => (
    <button type="button" onClick={() => probar()}
      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary font-semibold text-primary-ink shadow-[0_10px_24px_rgba(110,20,35,.25)] transition-[filter] hover:brightness-110 ${grande ? "px-6 py-3.5 text-[15.5px]" : "px-4 py-2 text-[14px]"}`}>
      {texto}{grande && <ArrowRight size={18} />}
    </button>
  );

  return (
    <>
      {/* Portada */}
      <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:pt-16 [&>*]:min-w-0">
        <div>
          <Aparece><Antetitulo><span className="size-1.5 rounded-full bg-primary" /> Software para el negocio de la carne</Antetitulo></Aparece>
          <Aparece retraso={0.08}><h1 className="mt-5 font-display text-[clamp(2.1rem,7vw,3.6rem)] leading-[1.06] font-bold tracking-[-0.025em] [overflow-wrap:anywhere]">
            Vende, reparte y factura tu carne <span className="text-primary">desde un solo lugar</span>
          </h1></Aparece>
          <Aparece retraso={0.16}><p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-muted">
            Pedidos por WhatsApp, peso variable en el mostrador, rutas de reparto, lotes con vencimiento y boletas SUNAT. Sin instalar nada en tu computadora.
          </p></Aparece>
          <Aparece retraso={0.24}><ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[14px] font-medium">
            {[`${dias} días gratis sin tarjeta`, "Tus datos de ejemplo listos", "Soporte por WhatsApp"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><CheckCircle2 size={17} className="text-ok" />{t}</li>
            ))}
          </ul></Aparece>
          <Aparece retraso={0.32} className="mt-8 flex flex-wrap gap-3">
            {botonPrueba("Pruébalo gratis", true)}
            <button type="button" onClick={() => pedirDemo()} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-6 py-3.5 text-[15.5px] font-semibold shadow-card transition-colors hover:bg-surface-2">
              <CalendarDays size={18} className="text-primary" /> Agenda una demo
            </button>
          </Aparece>
        </div>
        <Aparece desde="derecha" retraso={0.2}><VistaTablero /></Aparece>
      </section>

      {/* El costo del desorden */}
      <section className="border-y border-line bg-surface-2/70">
        <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6">
          <Encabezado antetitulo="El costo del desorden" titulo="¿Te suena familiar?" texto="El cuaderno de apuntes manchado, los mensajes de WhatsApp que se traspapelan y las cuentas que nunca cuadran al final del día." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMAS.map(({ icono: Icono, titulo, texto, costo }, i) => (
              <Aparece key={titulo} retraso={i * 0.09} className="h-full"><article className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6 shadow-card transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(40,8,18,.10)]">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-bad-soft text-bad"><Icono size={21} /></span>
                <h3 className="mt-4 text-[16.5px] leading-snug font-semibold">{titulo}</h3>
                <p className="mt-2 flex-1 text-[14px] leading-relaxed text-muted">{texto}</p>
                <span className="mt-5 border-t border-line pt-3 text-[12.5px] font-semibold text-bad">{costo}</span>
              </article></Aparece>
            ))}
          </div>
        </div>
      </section>

      {/* Módulos */}
      <section id="funciones" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 py-20 sm:px-6">
        <Encabezado antetitulo="Para cada puesto" titulo="Cada quien entra y ve lo suyo" texto="Siete puestos de una empresa cárnica, y lo que cada uno encuentra en su pantalla al empezar el día." />
        <div className="mt-16 space-y-20 lg:space-y-24">
          {MODULOS.map(({ icono: Icono, antetitulo, titulo, texto, puntos, vista }, i) => (
            <div key={titulo} id={FUNCIONES[i]?.id} className="grid scroll-mt-28 items-center gap-10 lg:grid-cols-12 lg:gap-12 [&>*]:min-w-0">
              <Aparece desde={i % 2 ? "derecha" : "izquierda"} className={`lg:col-span-5 ${i % 2 ? "lg:order-2" : ""}`}>
                <Antetitulo><Icono size={13} /> {antetitulo}</Antetitulo>
                <h3 className="mt-4 font-display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-[1.15] font-bold tracking-[-0.015em]">{titulo}</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-muted">{texto}</p>
                <p className="mt-5 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">Lo que ve al entrar</p>
                <ul className="mt-2.5 space-y-2.5">
                  {puntos.map((p) => <li key={p} className="flex gap-2.5 text-[14.5px]"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-ok" />{p}</li>)}
                </ul>
                <button type="button" onClick={() => probar()} className="mt-6 inline-flex cursor-pointer items-center gap-1.5 text-[14.5px] font-semibold text-primary hover:underline">
                  Pruébalo gratis <ArrowRight size={16} />
                </button>
              </Aparece>
              {/* Como en el prototipo: el ejemplo ocupa 7 de 12 columnas, dentro de un marco beige. */}
              <Aparece desde={i % 2 ? "izquierda" : "derecha"} retraso={0.1} className={`rounded-[18px] bg-[#F7F2EA] p-4 shadow-sm transition-transform duration-500 hover:-translate-y-1 sm:p-6 lg:col-span-7 ${i % 2 ? "lg:order-1" : ""}`}>{vista}</Aparece>
            </div>
          ))}
        </div>
      </section>

      {/* Lo que cambia */}
      <section className="border-y border-line bg-surface-2/70">
        <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6">
          <Encabezado antetitulo="Lo que cambia" titulo="Lo que cambia desde la primera semana" />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAMBIOS.map(({ icono: Icono, antetitulo, titulo, texto }, i) => (
              <Aparece key={titulo} retraso={i * 0.09} className="h-full"><article className="h-full rounded-2xl border border-line bg-surface p-6 shadow-card transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(40,8,18,.10)]">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary"><Icono size={21} /></span>
                <p className="mt-4 text-[12px] font-semibold tracking-[.08em] text-primary uppercase">{antetitulo}</p>
                <h3 className="mt-1 text-[16.5px] font-semibold">{titulo}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{texto}</p>
              </article></Aparece>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 py-20 sm:px-6">
        <Encabezado antetitulo="Rápido y práctico" titulo="Empieza en 3 pasos sencillos" texto="Sin comprar servidores caros ni esperar semanas de instalación técnica." />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {PASOS.map(({ titulo, texto, icono: Icono, nota }, i) => (
            <li key={titulo} className="h-full"><Aparece retraso={i * 0.12} className="flex h-full flex-col rounded-2xl border border-line bg-surface p-7 shadow-card">
              <span className="font-display text-[46px] leading-none font-bold text-primary/20">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-[17px] font-semibold">{titulo}</h3>
              <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-muted">{texto}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 self-start rounded-full bg-ok-soft px-3 py-1 text-[12.5px] font-semibold text-ok"><Icono size={14} />{nota}</span>
            </Aparece></li>
          ))}
        </ol>
      </section>

      {/* Precios */}
      <section id="precios" className="scroll-mt-24 border-y border-line bg-surface-2/70">
        <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6">
          <Encabezado antetitulo="Precios claros" titulo="Planes pensados para tu negocio" texto="Sin comisiones sobre lo que vendes ni cobros sorpresa a fin de mes." />
          <div className="mt-14"><Planes planes={planes} cargando={cargando} pruebaDias={dias} onElegir={probar} /></div>
          <p className="mt-10 text-center">
            <Link href="/precios" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline">
              Compara todo lo que incluye cada plan <ArrowRight size={16} />
            </Link>
          </p>
        </div>
      </section>

      {/* Preguntas */}
      <UltimosArticulos />

      <section id="preguntas" className="mx-auto max-w-[860px] scroll-mt-24 px-4 py-20 sm:px-6">
        <Encabezado antetitulo="Respuestas claras" titulo="Preguntas frecuentes" texto="Facturación, balanzas, internet, datos y soporte." />
        <div className="mt-10 divide-y divide-line rounded-2xl border border-line bg-surface shadow-card">
          {PREGUNTAS_INICIO.map((q) => (
            <details key={q.p} className="group px-6 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15.5px] font-semibold">
                {q.p}
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-[18px] text-primary transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Cierre y pedido de demo */}
      <section id="contacto" className="relative isolate scroll-mt-20 overflow-hidden bg-[#6e1423] text-white">
        <span aria-hidden="true" className="pointer-events-none absolute -top-40 -right-32 -z-10 size-[520px] rounded-full bg-[rgba(245,196,103,.18)] blur-[120px]" />
        <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-bold tracking-[-0.02em]">Ordena tu negocio de carne esta misma semana</h2>
            <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-white/85">
              Pruébalo {dias} días con tus productos y tu equipo. Si prefieres, te lo mostramos en una llamada de 20 minutos.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => probar()} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gold px-6 py-3.5 text-[15.5px] font-bold transition-[filter] hover:brightness-105" style={{ color: "var(--franja-base)" }}>
                Empezar prueba gratis <ArrowRight size={18} />
              </button>
              <BotonWhatsApp claro />
            </div>
            <ul className="mt-8 space-y-2.5 text-[15px] text-white/85">
              {["Te escribimos por WhatsApp para coordinar el día y la hora", "La demo es con tus propios cortes y productos", "Sin tarjeta ni contrato de permanencia"].map((t) => (
                <li key={t} className="flex items-center gap-2.5"><Clock size={16} className="text-gold" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-surface p-6 text-ink shadow-[0_30px_70px_rgba(0,0,0,.3)] sm:p-8">
            <h3 className="font-display text-[22px] font-bold">Agenda una demo</h3>
            <p className="mt-1 text-[14px] text-muted">Te escribimos por WhatsApp para coordinar el día y la hora.</p>
            <div className="mt-5"><FormDemo planes={planes} plan={plan} onPlan={setPlan} /></div>
          </div>
        </div>
      </section>

    </>
  );
}
