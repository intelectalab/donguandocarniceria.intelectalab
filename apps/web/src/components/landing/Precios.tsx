"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { MarcoPublico, useMarco } from "./MarcoPublico";
import { Banda, ENLACE, Portada, Pregunta, T2, claseBoton } from "./piezas";
import { Planes, soles, type PlanPublico } from "./Planes";
import { PREGUNTAS_PRECIOS } from "./preguntas";

// Página de precios, como la del prototipo: los planes, «¿Qué plan necesitas?», la tabla para comparar y
// las preguntas sobre precios y pagos. Todo sale de los planes de la API (lo que incluye cada uno).

/** Filas de la tabla: cada una se marca según los módulos que la API dice que tiene el plan. */
const TABLA: { grupo: string; filas: { texto: string; modulos: string[] }[] }[] = [
  {
    grupo: "Vender", filas: [
      { texto: "Pedidos de todos los canales (WhatsApp, teléfono, web)", modulos: ["PED"] },
      { texto: "Mostrador con venta por peso y balanza", modulos: ["POS"] },
      { texto: "Clientes, direcciones con pin y zonas de reparto", modulos: ["CLI"] },
      { texto: "Catálogo, cortes, peso variable y listas de precio", modulos: ["CAT"] },
      { texto: "CRM: bandeja, leads de la web y control de vendedoras", modulos: ["CRM"] },
      { texto: "Tienda WooCommerce y pasarela Mercado Pago", modulos: ["WEB"] },
      { texto: "Venta a negocios (B2B)", modulos: ["B2B"] },
      { texto: "Consignación", modulos: ["CSG"] },
      { texto: "Campañas y fidelización", modulos: ["CMP"] },
      { texto: "Gasto de anuncios y atribución a ventas", modulos: ["ADS"] },
      { texto: "Telefonía con grabación", modulos: ["TEL"] },
    ],
  },
  {
    grupo: "Operar", filas: [
      { texto: "Preparación con escaneo y bolsas numeradas", modulos: ["PRE"] },
      { texto: "Reparto: rutas, app del repartidor y costo por entrega", modulos: ["DEL"] },
      { texto: "Almacenes, lotes y vencimientos (primero lo que vence)", modulos: ["ALM"] },
      { texto: "Compras y cuentas por pagar", modulos: ["COM"] },
      { texto: "Despiece y costeo", modulos: ["DES"] },
      { texto: "Órdenes de producción y recetas", modulos: ["PRO", "REC"] },
      { texto: "Calidad, etiquetas y trazabilidad de lotes", modulos: ["CAL", "ETQ"] },
      { texto: "Equipos, calibración y mantenimiento", modulos: ["EQU"] },
      { texto: "Flota avanzada", modulos: ["FLO"] },
    ],
  },
  {
    grupo: "Administrar", filas: [
      { texto: "Comprobantes electrónicos y guía de remisión", modulos: ["FAC"] },
      { texto: "Cajas, cobros y conciliación", modulos: ["CAJ"] },
      { texto: "Gastos, centros de costo y caja chica", modulos: ["GAS"] },
      { texto: "Tablero e indicadores", modulos: ["TAB"] },
      { texto: "Usuarios, roles, permisos y auditoría", modulos: ["SEG", "AUD"] },
      { texto: "Contabilidad", modulos: ["CNT"] },
      { texto: "Personal", modulos: ["PER"] },
      { texto: "Presupuesto", modulos: ["PRS"] },
      { texto: "API pública y webhooks", modulos: ["API"] },
      { texto: "Separación de una marca a otro RUC", modulos: ["SEP"] },
    ],
  },
];


const tiene = (p: PlanPublico, modulos: string[]) => modulos.every((m) => p.modulos.some((x) => x.code === m));

export default function PaginaPrecios() {
  return <MarcoPublico actual="precios"><Contenido /></MarcoPublico>;
}

function Contenido() {
  const { planes, pruebaDias, cargando, probar } = useMarco();
  const router = useRouter();
  return (
    <main>
      <Portada titulo="Un plan para cada tamaño de negocio" texto={`Pruebas ${pruebaDias} días con todos los módulos. Sin tarjeta, sin contrato de permanencia y sin comisión por venta.`} />
      <Banda>
        <Planes planes={planes} cargando={cargando} onElegir={probar} />
        <p className="mt-6 text-muted">Precios al mes en soles, más IGV. El cobro es automático y lo cancelas cuando quieras.</p>
      </Banda>

      {planes.length > 0 && <Calculadora planes={planes} onProbar={(codigo) => (codigo ? probar(codigo) : router.push("/contacto"))} />}
      {planes.length > 0 && <Comparar planes={planes} />}

      <Banda className="pb-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-[72px]">
          <div><h2 className={T2}>Sobre pagos y precios</h2><Link href="/preguntas" className={`${ENLACE} mt-5 inline-block text-[19px]`}>Ver todas las preguntas</Link></div>
          <div>{PREGUNTAS_PRECIOS.map((q) => <Pregunta key={q.p} p={q.p} r={q.r} />)}</div>
        </div>
      </Banda>
    </main>
  );
}

const MAS_MENOS = "grid size-[46px] cursor-pointer place-items-center rounded-lg border border-primary bg-surface text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-40";

function Contador({ etiqueta, valor, onCambio, max }: { etiqueta: string; valor: number; onCambio: (v: number) => void; max: number }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-muted/50 py-3.5">
      <strong className="text-[19px]">{etiqueta}</strong>
      <span className="flex shrink-0 items-center gap-1.5">
        <button type="button" aria-label={`Menos: ${etiqueta}`} disabled={valor <= 1} onClick={() => onCambio(valor - 1)} className={MAS_MENOS}><Minus size={20} /></button>
        <output aria-live="polite" className="min-w-12 text-center font-display text-[32px] leading-none font-extrabold tabular-nums">{valor}</output>
        <button type="button" aria-label={`Más: ${etiqueta}`} disabled={valor >= max} onClick={() => onCambio(valor + 1)} className={MAS_MENOS}><Plus size={20} /></button>
      </span>
    </div>
  );
}

function Opcion({ etiqueta, ayuda, valor, onCambio }: { etiqueta: string; ayuda: string; valor: boolean; onCambio: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3.5 border-t border-muted/50 py-4">
      <input type="checkbox" checked={valor} onChange={(e) => onCambio(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-[var(--primary)]" />
      <span><strong className="block text-[19px] leading-snug">{etiqueta}</strong><span className="text-muted">{ayuda}</span></span>
    </label>
  );
}

/** «¿Qué plan necesitas?»: el plan más económico que cubre locales, personas, marcas y lo que se necesita. */
function Calculadora({ planes, onProbar }: { planes: PlanPublico[]; onProbar: (plan: string) => void }) {
  const [locales, setLocales] = useState(1);
  const [personas, setPersonas] = useState(4);
  const [marcas, setMarcas] = useState(1);
  const [canales, setCanales] = useState(false);
  const [avanzado, setAvanzado] = useState(false);

  const e = [...planes].sort((a, b) => a.price_pen - b.price_pen).find((p) => p.sites_max >= locales && p.users_max >= personas && p.brands_max >= marcas
    && (!canales || tiene(p, ["CRM", "WEB", "B2B", "CSG"])) && (!avanzado || tiene(p, ["API", "TEL", "FLO"])));

  return (
    <Banda fondo="crema">
      <div className="grid items-center gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-[72px]">
        <div>
          <h2 className={T2}>¿Qué plan necesitas?</h2>
          <p className="mt-3 mb-6 text-[20px] text-muted">Cuéntanos cómo es tu negocio y te decimos el más económico que lo cubre.</p>
          <Contador etiqueta="Locales o puntos de venta" valor={locales} onCambio={setLocales} max={20} />
          <Contador etiqueta="Personas que lo usarán" valor={personas} onCambio={setPersonas} max={200} />
          <Contador etiqueta="Marcas" valor={marcas} onCambio={setMarcas} max={20} />
          <Opcion etiqueta="Vendo por la web, a negocios o en consignación" ayuda="También producción, compras y contabilidad" valor={canales} onCambio={setCanales} />
          <Opcion etiqueta="Necesito API, telefonía o flota avanzada" ayuda="Para operaciones grandes" valor={avanzado} onCambio={setAvanzado} />
        </div>
        <div aria-live="polite" className="rounded-lg bg-[var(--cabecera-web)] p-7 text-white sm:p-9">
          <p className="text-[19px] text-[#fff4e6]">Te conviene</p>
          <p className="font-display text-[clamp(44px,4.4vw,56px)] leading-[1.02] font-extrabold text-gold">{e ? `Plan ${e.name}` : "Un plan a tu medida"}</p>
          <p className="mt-3.5 text-[22px] font-semibold">{e ? `${soles(e.price_pen)} al mes, más IGV` : "Lo armamos contigo"}</p>
          <p className="mt-2.5 mb-6 text-[#fff4e6]">
            {e ? `Cubre hasta ${e.users_max} personas, ${e.brands_max} ${e.brands_max === 1 ? "marca" : "marcas"} y ${e.sites_max} ${e.sites_max === 1 ? "local" : "locales"}.`
              : "Tu operación es más grande que nuestros planes. Escríbenos y lo vemos."}
          </p>
          <button type="button" onClick={() => onProbar(e?.code ?? "")} className={claseBoton("dorado", "w-full")}>{e ? `Probar ${e.name} gratis` : "Hablar con nosotros"}</button>
        </div>
      </div>
    </Banda>
  );
}

/** «Compara todo lo que incluye»: los límites de cada plan y lo que incluye, desde sus módulos. */
function Comparar({ planes }: { planes: PlanPublico[] }) {
  const grupos: { grupo: string; filas: { texto: string; valores: string[] }[] }[] = [
    { grupo: "Capacidad", filas: ([["Usuarios", "users_max"], ["Marcas", "brands_max"], ["Locales", "sites_max"]] as const).map(([texto, k]) => ({ texto, valores: planes.map((p) => String(p[k])) })) },
    ...TABLA.map((g) => ({ grupo: g.grupo, filas: g.filas.map((f) => ({ texto: f.texto, valores: planes.map((p) => (tiene(p, f.modulos) ? "Sí" : "No")) })) })),
  ];
  return (
    <Banda>
      <h2 className={T2}>Compara todo lo que incluye</h2>
      {grupos.map((g) => (
        <div key={g.grupo}>
          <h3 className="mt-11 mb-1 font-display text-[30px] font-bold">{g.grupo}</h3>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Comparación: ${g.grupo}`}>
            <table className="w-full min-w-[500px] table-fixed text-[16px] sm:text-[18px] border-separate border-spacing-0 text-left leading-snug">
              <thead><tr>
                <th scope="col" className="sticky left-0 w-[38%] border-b-2 border-primary bg-bg py-3 pr-3 text-[17px] sm:w-[46%] sm:px-4 sm:text-[19px] font-bold">{g.grupo === "Capacidad" ? "Límite" : "Módulo"}</th>
                {planes.map((p) => <th key={p.code} scope="col" className={`border-b-2 border-primary px-2.5 py-3 text-[16px] sm:px-4 sm:text-[19px] font-bold ${p.is_featured ? "bg-primary text-primary-ink" : ""}`}>{p.name}</th>)}
              </tr></thead>
              <tbody>
                {g.filas.map((f) => (
                  <tr key={f.texto}>
                    <th scope="row" className="sticky left-0 border-b border-line bg-bg py-3 pr-3 font-semibold sm:px-4">{f.texto}</th>
                    {f.valores.map((v, i) => <td key={planes[i].code} className={`border-b border-line px-2.5 py-3 sm:px-4 ${planes[i].is_featured ? "bg-primary-soft" : ""} ${v === "No" ? "text-muted" : "font-semibold"}`}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </Banda>
  );
}
