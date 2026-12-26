"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, buttonClass } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import type { ResumenInicio } from "@/components/consola/pendientes";
import { apiConsola } from "@/lib/consola";
import { fecha, fechaHora, numero, soles } from "@/lib/formato";

const enLima = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", ...o }).format(new Date());

function saludo() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Lima", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

type Tema = { clave: string; n: number; titulo: string; detalle: string; tono: string; href: string; boton: string };

/** Lo que espera una respuesta, de lo más urgente a lo menos. Lo que está en cero no sale. */
function temasDe(r: ResumenInicio): Tema[] {
  const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);
  const temas: Tema[] = [];
  if (r.reclamos?.n) {
    const { n, vencidos, vence } = r.reclamos;
    temas.push({ clave: "reclamos", n, titulo: plural(n, "Reclamo por responder", "Reclamos por responder"), tono: "text-bad", href: "/consola/reclamaciones", boton: "Responder",
      detalle: vencidos ? `${vencidos} ya ${plural(vencidos, "pasó", "pasaron")} su plazo.` : `${plural(n, "Vence", "El primero vence")} el ${fecha(vence)}.` });
  }
  if (r.tickets.n) {
    const { n, vencidos, desde } = r.tickets;
    temas.push({ clave: "tickets", n, titulo: plural(n, "Ticket sin primera respuesta", "Tickets sin primera respuesta"), tono: vencidos ? "text-bad" : "text-warn", href: "/consola/tickets", boton: "Ver tickets",
      detalle: `${plural(n, "Llegó", "El más antiguo llegó")} el ${fechaHora(desde)}.${vencidos ? ` ${vencidos} fuera de plazo.` : ""}` });
  }
  if (r.pagos.n) {
    temas.push({ clave: "pagos", n: r.pagos.n, titulo: plural(r.pagos.n, "Empresa con pago vencido", "Empresas con pago vencido"), tono: "text-warn", href: "/consola/mora", boton: "Ver mora",
      detalle: `${plural(r.pagos.n, "Debe", "Suman")} ${soles(r.pagos.deuda)}.` });
  }
  if (r.demos.n) {
    temas.push({ clave: "demos", n: r.demos.n, titulo: plural(r.demos.n, "Pedido de demo por atender", "Pedidos de demo por atender"), tono: "text-ink", href: "/consola/registros?tab=demos", boton: "Contactar",
      detalle: `${plural(r.demos.n, "Llegó", "El más antiguo llegó")} el ${fecha(r.demos.desde)}.` });
  }
  return temas;
}

/** En una frase, y sin inventar un «todo bien» cuando no hay lecturas. */
function sistema(s: ResumenInicio["sistema"]): { texto: string; tono: string; href: string } {
  if (s.incidentes) return { texto: s.incidentes === 1 ? "1 incidente abierto" : `${s.incidentes} incidentes abiertos`, tono: "text-bad", href: "/consola/incidentes" };
  if (s.caidos) return { texto: s.caidos === 1 ? "1 parte caída" : `${s.caidos} partes caídas`, tono: "text-bad", href: "/consola/salud" };
  if (s.degradados) return { texto: "Funciona lento", tono: "text-warn", href: "/consola/salud" };
  return s.operativos ? { texto: "Funciona", tono: "text-ok", href: "/consola/salud" } : { texto: "Sin lecturas", tono: "text-muted", href: "/consola/salud" };
}

/** Inicio de la consola: el saludo con cuánto hay pendiente, lo que espera una respuesta y cómo va el negocio. */
export default function InicioConsola() {
  const yo = useUsuarioConsola();
  const [r, setR] = useState<ResumenInicio | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    apiConsola<ResumenInicio>("/inicio").then((d) => vigente && setR(d)).catch((e: Error) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, []);

  const temas = r ? temasDe(r) : [];
  const estado = r && sistema(r.sistema);
  const frase = !r ? "" : temas.length === 0 ? " No tienes nada pendiente." : temas.length === 1 ? " Hay un tema que te espera." : ` Hay ${temas.length} temas que te esperan.`;
  const cifras = r && estado ? [
    { t: "Empresas activas", d: `de ${numero(r.negocio.total)} en la plataforma`, v: numero(r.negocio.activas), href: "/consola/empresas", tono: "" },
    { t: "En prueba gratis", d: "", v: numero(r.negocio.prueba), href: "/consola/suscripciones", tono: "" },
    { t: "Ingreso al mes", d: "sin IGV", v: soles(r.negocio.mrr), href: "/consola/metricas", tono: "" },
    { t: "Pruebas que terminan", d: "en los próximos 7 días", v: numero(r.negocio.pruebas_por_terminar), href: "/consola/suscripciones", tono: r.negocio.pruebas_por_terminar ? "text-warn" : "" },
    { t: "El sistema", d: "", v: estado.texto, href: estado.href, tono: estado.tono },
  ] : [];

  return (
    <div className="space-y-9">
      <div>
        <p className="text-[16px] text-muted first-letter:uppercase">{enLima({ weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="mt-1 max-w-[24ch] font-display text-[clamp(34px,4.2vw,56px)] leading-none font-extrabold text-ink">{saludo()}, {yo.full_name.split(" ")[0]}.{frase}</h1>
      </div>

      {error ? <Alert tone="bad" title="No se pudo cargar el inicio">{error} El menú y las demás pantallas siguen disponibles.</Alert> : !r ? (
        <div role="status" aria-label="Cargando" className="grid gap-3">{[0, 1, 2].map((n) => <div key={n} className="h-16 animate-pulse rounded-lg bg-surface-2" />)}</div>
      ) : (
        <div className="grid items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <section aria-labelledby="consola-espera">
            <h2 id="consola-espera" className="border-b-2 border-ink pb-2 text-[25px] leading-tight font-bold">Lo que te espera</h2>
            {temas.length ? temas.map((t) => (
              <div key={t.clave} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line py-4">
                <span className={`min-w-10 font-display text-[36px] leading-none font-extrabold tabular-nums ${t.tono}`}>{numero(t.n)}</span>
                <div className="min-w-0 flex-1 basis-[200px]">
                  <p className="text-[18px] font-semibold text-ink">{t.titulo}</p>
                  <p className="text-[16px] text-muted">{t.detalle}</p>
                </div>
                <Link href={t.href} className={buttonClass("secondary", "md")}>{t.boton}</Link>
              </div>
            )) : <p className="py-4 text-[17px] text-muted">Nada por ahora. Aquí salen los reclamos, tickets, pagos vencidos y pedidos de demo.</p>}
          </section>

          <section aria-labelledby="consola-va">
            <h2 id="consola-va" className="border-b-2 border-ink pb-2 text-[25px] leading-tight font-bold">Cómo va el negocio</h2>
            {cifras.map((c) => (
              <Link key={c.t} href={c.href} className="flex items-baseline justify-between gap-4 border-b border-line py-3 hover:text-primary">
                <span className="min-w-0"><span className="block text-[16px]">{c.t}</span>{c.d && <span className="block text-[14.5px] text-muted">{c.d}</span>}</span>
                <strong className={`shrink-0 font-display text-[26px] leading-none font-extrabold tabular-nums ${c.tono}`}>{c.v}</strong>
              </Link>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
