"use client";

import Link from "next/link";
import { UltimosArticulos } from "@/components/blog/Ultimos";
import { BalanzaDePrueba } from "./BalanzaDePrueba";
import { MarcoPublico, useMarco } from "./MarcoPublico";
import { useNegocio } from "./Negocio";
import { Banda, Boton, ENLACE, Foto, Pregunta, T2, T3, claseBoton } from "./piezas";
import { Planes } from "./Planes";
import { PREGUNTAS_INICIO } from "./preguntas";
import { PosterVideo } from "./VideoPublico";

const RAZONES = [
  ["Está hecho para la carne", "Peso variable, lotes con vencimiento, despiece y merma vienen de fábrica. No adaptas un sistema de bodega."],
  ["Tu equipo lo entiende rápido", "El cajero ve su caja y el repartidor su ruta. Nadie se pierde entre pantallas que no usa."],
  ["No cobramos por vender", "Pagas tu plan y nada más. Vendas diez kilos o diez mil, el precio es el mismo."],
  ["Te vas cuando quieras", "Es mes a mes, sin contrato de permanencia. Subes, bajas o cancelas tú mismo."],
  ["Tus datos son tuyos", "Hacemos copias todos los días y puedes pedir una exportación completa de tu información."],
  ["Te responde una persona", "Te ayudamos por WhatsApp a cargar tus precios, probar tu balanza y abrir tu primera caja."],
];

const COMPARACION = [
  ["Cobrar por peso exacto", "A mano", "Suele vender por unidad", "Con la balanza o la etiqueta"],
  ["Saber qué lote vence primero", "Mirando la cámara", "No siempre", "Aviso por lote y fecha"],
  ["Costo real de cada corte", "Difícil de sacar", "No siempre", "Se calcula en el despiece"],
  ["Pedidos de WhatsApp", "Se copian a mano", "Van por separado", "Se arman junto al chat"],
  ["Cuentas del repartidor", "Al final del día", "No siempre", "Se liquidan con cada entrega"],
  ["Boletas y facturas", "Aparte", "Sí", "Salen del mismo pedido"],
];

const RUBROS = [
  { foto: "tienda", pos: "center 45%", titulo: "Carnicería o puesto", texto: "Mostrador por peso, boletas al toque y fiados bajo control.", alt: "Carnicero atendiendo detrás de su vitrina" },
  { foto: "avicola", pos: "center 80%", titulo: "Avícola", texto: "Venta por unidad o por kilo, lotes del día y reparto temprano.", alt: "Vitrina con pollos frescos" },
  { foto: "moto", pos: "center", titulo: "Distribuidora", texto: "Pedidos de restaurantes y bodegas, rutas y cobranza.", alt: "Repartidor en moto con caja de reparto" },
  { foto: "camara", pos: "center", titulo: "Planta de proceso", texto: "Despiece con costo real, recetas, calidad y trazabilidad.", alt: "Piezas de res colgadas en cámara" },
];

const DIA = [
  ["5:30", "El almacenero", "Sabe qué vence antes de que se venza"],
  ["7:15", "La vendedora", "Arma el pedido sin salir del chat"],
  ["10:00", "El cajero", "Cobra por lo que marca la balanza"],
  ["11:30", "El repartidor", "Sale con la ruta y vuelve con las cuentas hechas"],
  ["16:00", "El visitador", "Liquida lo vendido en cada bodega"],
  ["19:30", "La administradora", "Cierra sabiendo que la caja cuadra"],
  ["21:00", "El dueño", "Ve cuánto ganó, no solo cuánto vendió"],
];

const PASOS = [
  ["Crea tu cuenta con tu RUC.", "Toma dos minutos. Empiezas con datos de ejemplo para practicar o con tu empresa vacía."],
  ["Carga tus cortes y precios.", "Res, cerdo, pollo, cuy, embutidos. Si ya tienes la lista en un archivo CSV, la importas."],
  ["Abre la caja y sal a repartir.", "El mostrador trabaja en la computadora y tus repartidores, en su celular."],
];

/**
 * Página de inicio de GestionCarnica: la promesa, una balanza para probar, por qué elegirla, la comparación, los rubros,
 * un día de trabajo, el video, la empresa piloto, cómo empezar, los planes (de la API), preguntas y lo último del blog.
 */
export default function Landing() {
  return <MarcoPublico actual="inicio"><Contenido /></MarcoPublico>;
}

function Contenido() {
  const { planes, pruebaDias, cargando, probar } = useMarco();
  const { whatsappUrl } = useNegocio();
  return (
    <main>
      <section className="grid bg-[var(--cabecera-web)] text-white lg:min-h-[600px] lg:grid-cols-[1.08fr_1fr]">
        <div className="flex flex-col justify-center px-5 py-12 sm:px-7 lg:py-14 lg:pr-12 lg:pl-[max(28px,calc((100vw-1240px)/2+28px))]">
          <h1 className="font-display text-[clamp(52px,7.2vw,100px)] leading-[0.95] font-extrabold tracking-[-0.01em]">Lo que pesa,<br />se cobra.<br />Lo que sale,<br />se anota.</h1>
          <p className="mt-7 max-w-[28em] text-[20px] text-[#fff4e6] sm:text-[21px]">Un sistema para carnicerías, avícolas y distribuidoras del Perú. Toma los pedidos de WhatsApp, cobra por peso en el mostrador, ordena el reparto y emite tus boletas.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3.5">
            <button type="button" onClick={() => probar()} className={claseBoton("dorado")}>Pruébalo gratis {pruebaDias} días</button>
            <Link href="/videos" className="py-3 text-[19px] font-semibold underline decoration-gold underline-offset-[6px]">Mira cómo funciona</Link>
          </div>
          <p className="mt-4 text-[17px] text-[#e3b9c1]">No pedimos tarjeta. Si te trabas, te ayudamos por WhatsApp.</p>
        </div>
        <Foto src="corte" alt="Carnicero cortando un costillar sobre una tabla de madera" pos="52% center" pronto className="h-[320px] rounded-none sm:h-[420px] lg:h-full" />
      </section>

      <Banda>
        <div className="grid items-start gap-11 lg:grid-cols-2 lg:gap-[72px]">
          <div>
            <h2 className={T2}>Pon un corte en la balanza</h2>
            <p className="mt-3 max-w-[34em] text-[20px] text-muted">Así cobra tu cajero: elige el corte, el peso llega de la balanza y el total sale solo. Haz la prueba.</p>
            <Foto src="balanza" alt="Vendedora pesando un pollo en la balanza de su puesto" pos="40% 60%" className="mt-8 h-[260px] sm:h-[340px]" />
          </div>
          <BalanzaDePrueba />
        </div>
      </Banda>

      <Banda fondo="crema">
        <div className="grid items-center gap-11 lg:grid-cols-[1fr_2fr] lg:gap-[72px]">
          <Foto src="carnicero" alt="Carnicero en su mesa de trabajo con varias piezas de carne" pos="center 70%" className="h-[320px] lg:h-[510px]" />
          <div>
            <h2 className={T2}>Por qué elegir GestionCarnica</h2>
            <div className="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {RAZONES.map(([t, d]) => <div key={t}><h3 className={`${T3} text-primary`}>{t}</h3><p className="mt-2">{d}</p></div>)}
            </div>
          </div>
        </div>
      </Banda>

      <Banda>
        <h2 className={`${T2} mb-8`}>Comparado con lo que usas hoy</h2>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de comparación">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left leading-snug">
            <thead><tr className="align-bottom text-[19px]">
              {["Lo que necesitas", "Cuaderno y Excel", "Sistema de ventas común", "GestionCarnica"].map((t, i) => (
                <th key={t} scope="col" className={`border-b-2 border-primary px-4 py-4 font-bold ${i === 3 ? "bg-primary text-primary-ink" : ""}`}>{t}</th>
              ))}
            </tr></thead>
            <tbody>
              {COMPARACION.map(([que, a, b, c]) => (
                <tr key={que}>
                  <th scope="row" className="border-b border-line px-4 py-3 font-semibold">{que}</th>
                  <td className="border-b border-line px-4 py-3 text-muted">{a}</td><td className="border-b border-line px-4 py-3 text-muted">{b}</td>
                  <td className="border-b border-line bg-primary-soft px-4 py-3 font-semibold">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Banda>

      <Banda className="pb-16">
        <h2 className={`${T2} mb-8`}>Hecho para tu tipo de negocio</h2>
        <div className="grid gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {RUBROS.map((r) => (
            <div key={r.titulo}>
              <Foto src={r.foto} alt={r.alt} pos={r.pos} className="h-[226px]" />
              <h3 className={`${T3} mt-4`}>{r.titulo}</h3>
              <p className="mt-1.5 mb-2.5 text-muted">{r.texto}</p>
              <Link href="/funciones" className={ENLACE}>Ver lo que incluye</Link>
            </div>
          ))}
        </div>
      </Banda>

      <Banda fondo="vino" id="como-funciona">
        <div className="grid items-center gap-11 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
          <div>
            <h2 className={T2}>Un día de trabajo, puesto por puesto</h2>
            <p className="mt-3 text-[20px] text-[#fff4e6]">Cada persona entra y encuentra lo suyo.</p>
            <ol className="mt-6">
              {DIA.map(([hora, quien, que]) => (
                <li key={hora} className="grid grid-cols-[76px_1fr] items-baseline gap-x-5 border-t border-[#a4606c] py-3 sm:grid-cols-[76px_160px_1fr]">
                  <span className="font-display text-[30px] leading-tight font-extrabold text-gold">{hora}</span>
                  <span className="text-[#fff4e6]">{quien}</span>
                  <strong className="col-start-2 text-[19px] leading-snug font-semibold sm:col-start-3">{que}</strong>
                </li>
              ))}
            </ol>
            <Link href="/funciones" className="mt-6 inline-block text-[19px] font-semibold text-gold underline underline-offset-[5px]">Ver todas las funciones</Link>
          </div>
          <Foto src="mostrador" alt="Carnicero cortando carne en el mostrador" pos="62% center" className="h-[320px] lg:h-[540px]" />
        </div>
      </Banda>

      <Banda>
        <div className="grid items-center gap-9 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <div>
            <h2 className={T2}>Míralo funcionando</h2>
            <p className="mt-3 text-[20px] text-muted">Videos cortos, grabados en el sistema real y con subtítulos. Para que veas cómo se usa antes de probarlo.</p>
            <h3 className={`${T3} mt-6`}>Cómo funciona la caja</h3>
            <p className="mt-1.5">Cobros, conciliación y cierre del día. Dura tres minutos.</p>
            <Link href="/videos" className={`${ENLACE} mt-6 inline-block text-[19px]`}>Ver los videos</Link>
          </div>
          <PosterVideo />
        </div>
      </Banda>

      <Banda fondo="crema">
        <h2 className={`${T2} max-w-[18em]`}>Se prueba primero en el mostrador de Don Guando</h2>
        <div className="mt-5 grid gap-x-16 gap-y-3 text-[20px] lg:grid-cols-[1.4fr_1fr]">
          <p>Agropecuaria Don Guando es nuestra empresa piloto. Tiene cuatro marcas, dos locales, pedidos por WhatsApp y por la web, reparto y producción propia.</p>
          <p className="font-semibold">Lo que ahí no funciona, no llega a tu negocio.</p>
        </div>
      </Banda>

      <Banda>
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-[72px]">
          <h2 className={T2}>Puedes estar vendiendo hoy mismo</h2>
          <ol className="grid list-decimal gap-5 pl-7 text-[20px]">
            {PASOS.map(([t, d]) => <li key={t} className="pl-2.5"><strong>{t}</strong> {d}</li>)}
          </ol>
        </div>
      </Banda>

      <Banda id="precios" className="pb-16">
        <h2 className={T2}>El precio a la vista</h2>
        <p className="mt-3.5 mb-9 max-w-[36em] text-[20px] text-muted">Al mes, más IGV. No cobramos comisión por lo que vendes y puedes irte cuando quieras.</p>
        <Planes planes={planes} cargando={cargando} onElegir={probar} />
        <Link href="/precios" className={`${ENLACE} mt-6 inline-block text-[19px]`}>Compara los planes y calcula cuál te conviene</Link>
      </Banda>

      <Banda id="preguntas" className="pb-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-[72px]">
          <div><h2 className={T2}>Lo que siempre nos preguntan</h2><Link href="/preguntas" className={`${ENLACE} mt-5 inline-block text-[19px]`}>Ver todas las preguntas</Link></div>
          <div>{PREGUNTAS_INICIO.map((q) => <Pregunta key={q.p} p={q.p} r={q.r} />)}</div>
        </div>
      </Banda>

      <UltimosArticulos />

      <Banda fondo="vino" id="contacto">
        <div className="grid items-center gap-8 lg:grid-cols-[2fr_1fr] lg:gap-20">
          <div>
            <h2 className="font-display text-[clamp(40px,5vw,70px)] leading-[1.02] font-extrabold text-balance">Te lo mostramos con tus propios cortes</h2>
            <p className="mt-5 max-w-[34em] text-[20px] text-[#fff4e6]">Son 20 minutos por videollamada o WhatsApp. Trae tu lista de precios y armamos un pedido, una venta y una ruta contigo.</p>
          </div>
          <div className="grid gap-3.5">
            <Boton href="/contacto">Agenda una demo</Boton>
            {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={claseBoton("linea")}>Escríbenos por WhatsApp</a>}
          </div>
        </div>
      </Banda>
    </main>
  );
}
