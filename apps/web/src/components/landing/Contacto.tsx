"use client";

import Link from "next/link";
import { FormDemo } from "./FormDemo";
import { MarcoPublico, useMarco } from "./MarcoPublico";
import { Banda, ENLACE, Foto, T1 } from "./piezas";
import { useNegocio } from "./Negocio";

export default function PaginaContacto() {
  return <MarcoPublico actual="contacto"><Contenido /></MarcoPublico>;
}

function Contenido() {
  const { planes, plan, setPlan } = useMarco();
  const n = useNegocio();
  const correo = (v: string) => <a href={`mailto:${v}`} className={`${ENLACE} [overflow-wrap:anywhere]`}>{v}</a>;
  // Solo lo que está puesto en la consola (Datos del negocio).
  const datos = ([
    ["Ventas y demos", n.whatsappUrl && <a key="w" href={n.whatsappUrl} target="_blank" rel="noopener noreferrer" className={ENLACE}>WhatsApp {n.whatsappTexto}</a>],
    ["Teléfono", n.telefono],
    ["Soporte para clientes", n.correo_soporte && correo(n.correo_soporte)],
    ["Datos personales", n.correo_privacidad && correo(n.correo_privacidad)],
    ["Horario", n.horario],
    ["Oficina", n.direccion],
  ] as [string, React.ReactNode][]).filter(([, d]) => d);
  return (
    <main>
      <Banda>
        <div className="grid items-start gap-11 lg:grid-cols-[1.1fr_1fr] lg:gap-[72px]">
          <div>
            <h1 className={T1}>Hablemos de tu negocio</h1>
            <p className="mt-5 mb-8 max-w-[32em] text-[20px] text-muted">Cuéntanos qué vendes y cómo trabajas. Te escribimos para coordinar una demo de 20 minutos con tus propios cortes.</p>
            <dl id="soporte" className="scroll-mt-28">
              {datos.map(([t, d]) => <div key={t} className="grid gap-x-6 border-t border-line py-3.5 sm:grid-cols-[210px_1fr]"><dt className="font-bold">{t}</dt><dd>{d}</dd></div>)}
            </dl>
            <Foto src="mostrador" alt="Carnicero trabajando en el mostrador" pos="60% center" className="mt-7 h-[240px] sm:h-[320px]" />
            <p className="mt-6">¿Tienes un problema con el servicio? <Link href="/libro-de-reclamaciones" className={ENLACE}>Usa el Libro de Reclamaciones</Link></p>
          </div>
          <div id="demo" className="scroll-mt-28 rounded-lg border border-line bg-surface p-5 sm:p-8">
            <h2 className="mb-5 font-display text-[38px] leading-[1.03] font-extrabold">Agenda una demo</h2>
            <FormDemo planes={planes} plan={plan} onPlan={setPlan} />
          </div>
        </div>
      </Banda>
    </main>
  );
}
