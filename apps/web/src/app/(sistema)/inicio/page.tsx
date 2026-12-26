"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { buttonClass } from "@/components/ui";
import { PrimerPaso, type PrimerPasoInicio } from "@/components/inicio/PrimerPaso";
import InicioCampo, { formatearValor, type ListaInicio, type TarjetaInicio } from "@/components/inicio/InicioCampo";
import PedidosDeHoy, { resumirPedidos, type PedidosHoy } from "@/components/inicio/PedidosDeHoy";
import { TuDia } from "@/components/inicio/TuDia";
import { useEnAppCampo } from "@/components/layout/AppCampoShell";
import { api } from "@/lib/api";
import { numero, porcentaje, soles } from "@/lib/formato";
import { menuDe, rutaPantalla } from "@/lib/modulos";
import { diaDe } from "@/lib/tareas";
import { useSesion } from "@/lib/sesion";

type AltaInicio = {
  run: { status: string; tenant_name: string };
  progress: { pct: number; done: number; req: number; next_step: { name: string; url: string } | null };
};

type RespuestaInicio = {
  rol_principal: string;
  tablero: { codigo: string; url: string } | null;
  tarjetas: TarjetaInicio[];
  lista?: ListaInicio;
  primer_paso?: PrimerPasoInicio;
};

/** Puestos que organizan los pedidos del día: a ellos el Inicio les abre con la barra de preparación, ruta y entrega. */
const ROLES_DEL_DIA = ["GERENTE", "SUPERVISORA_VENTAS", "COORDINADOR_DELIVERY", "ADMINISTRACION"];

const enLima = (opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", ...opciones }).format(new Date());

function saludo() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Lima", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

/** Lo más importante del día, en una frase: los pedidos por preparar o, si el puesto no los ve, cuántas cosas piden atención. */
function frase(pedidos: PedidosHoy | null, porAtender: number): string {
  if (pedidos && pedidos.preparar + pedidos.ruta + pedidos.entregados > 0) {
    if (pedidos.preparar === 1) return "Queda 1 pedido por preparar.";
    return pedidos.preparar ? `Quedan ${numero(pedidos.preparar)} pedidos por preparar.` : "No queda ningún pedido por preparar.";
  }
  if (porAtender === 1) return "Hay un tema que te espera.";
  return porAtender ? `Hay ${porAtender} temas que te esperan.` : "No tienes nada pendiente.";
}

/**
 * Inicio por rol (01-inicio-por-rol), en el orden en que se usa:
 * - El saludo con lo más importante y, para quien organiza el día, los pedidos de hoy por etapa.
 * - Lo que espera una respuesta (las cifras de su puesto en aviso) y, al lado, cómo va el resto.
 * - «Tu día, paso a paso»: las herramientas del puesto (ESENCIALES + fijadas) como tareas, con su ayuda; y el directorio completo, plegado.
 */
export default function Inicio() {
  const { me, puede } = useSesion();
  const menu = useMemo(() => menuDe(me.modules, me.roles, me.permissions, me.pantallas_ocultas), [me]);
  const total = menu.reduce((n, g) => n + g.modulos.length, 0);
  const tieneOnb = menu.some((g) => g.modulos.some((m) => m.code === "ONB" && m.enabled));
  const enAppCampo = useEnAppCampo();
  const vePedidos = !enAppCampo && puede("PED") && me.roles.some((r) => ROLES_DEL_DIA.includes(r));

  const cacheKey = `gc-inicio:${me.tenant.id}:${me.user.id}`;
  const [alta, setAlta] = useState<AltaInicio | null>(null);
  const [pedidos, setPedidos] = useState<PedidosHoy | null>(null);
  const [inicio, setInicio] = useState<RespuestaInicio | null>(() => {
    try {
      const raw = sessionStorage.getItem(cacheKey);
      return raw ? (JSON.parse(raw) as RespuestaInicio) : null;
    } catch {
      return null;
    }
  });
  // El día del puesto principal (el mismo de las cifras), con todas sus herramientas en orden.
  const rolPrincipal = inicio?.rol_principal;
  const dia = useMemo(() => diaDe(menu, me.roles, me.user.menu_favs ?? [], rolPrincipal), [menu, me.roles, me.user.menu_favs, rolPrincipal]);
  const [todosAbiertos, setTodosAbiertos] = useState(false);

  useEffect(() => {
    let vivo = true;
    api<RespuestaInicio>("/v1/me/inicio")
      .then((r) => {
        if (!vivo) return;
        setInicio(r);
        try { sessionStorage.setItem(cacheKey, JSON.stringify(r)); } catch {}
      })
      .catch(() => {});
    if (tieneOnb) {
      api<AltaInicio>("/v1/onb/pasos")
        .then((r) => { if (vivo && r.run.status === "IN_PROGRESS") setAlta(r); })
        .catch(() => {});
    }
    return () => { vivo = false; };
  }, [tieneOnb, cacheKey]);

  useEffect(() => {
    if (!vePedidos) return;
    let vivo = true;
    api<{ por_estado: Record<string, number | string> }>("/v1/ped/pedidos/resumen?vista=HOY")
      .then((r) => { if (vivo) setPedidos(resumirPedidos(r.por_estado)); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [vePedidos]);

  if (enAppCampo) {
    return (
      <InicioCampo
        nombre={me.user.name.split(" ")[0]}
        rol={inicio?.rol_principal ?? ""}
        tarjetas={inicio?.tarjetas ?? null}
        lista={inicio?.lista ?? null}
        primerPaso={inicio?.primer_paso ?? null}
        dia={dia}
      />
    );
  }

  // «Ver mi tablero» solo si la persona puede abrir esa pantalla (los roles de campo ven el suyo, con sus propias cifras).
  const tableroVisible = !!inicio?.tablero && menu.some((g) => g.modulos.some((m) => m.enabled && m.visibles.some((v) => v.code === inicio.tablero?.codigo)));
  const porAtender = inicio?.tarjetas.filter((t) => t.tono === "warn" || t.tono === "bad") ?? [];
  // Con la barra de pedidos a la vista, su tarjeta repetiría lo mismo.
  const resto = inicio?.tarjetas.filter((t) => !porAtender.includes(t) && !(pedidos && t.clave === "pedidos_hoy")) ?? [];
  const principal = resto.find((t) => t.meta) ?? resto[0];
  const otras = resto.filter((t) => t !== principal);
  const pct = alta ? Math.min(100, Math.max(0, Math.round(alta.progress.pct))) : 0;

  return (
    <div className="max-w-[1180px] space-y-9">
      <div>
        <p className="text-[16px] text-muted first-letter:uppercase">{enLima({ weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="mt-1 max-w-[24ch] font-display text-[clamp(34px,4.2vw,56px)] leading-none font-extrabold text-ink">
          {saludo()}, {me.user.name.split(" ")[0]}.{inicio ? ` ${frase(pedidos, porAtender.length)}` : ""}
        </h1>
      </div>

      <PrimerPaso paso={inicio?.primer_paso ?? null} />

      {pedidos && <PedidosDeHoy pedidos={pedidos} />}

      {inicio ? (
        <div className="grid items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <section aria-labelledby="inicio-atender">
            <h2 id="inicio-atender" className="border-b-2 border-ink pb-2 text-[25px] leading-tight font-bold">Esperan tu respuesta</h2>
            {porAtender.length ? porAtender.map((t) => (
              <div key={t.clave} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-4">
                <div className="min-w-0 flex-1 basis-[240px]">
                  <p className="text-[18px] font-semibold text-ink">
                    {t.titulo}: <span className={`tabular-nums ${t.tono === "bad" ? "text-bad" : ""}`}>{formatearValor(t)}</span>
                  </p>
                  <p className="text-[16px] text-muted first-letter:uppercase">{t.detalle}</p>
                </div>
                <Link href={t.url} className={buttonClass("secondary", "md")} aria-label={`Revisar ${t.titulo.toLowerCase()}`}>Revisar</Link>
              </div>
            )) : <p className="py-4 text-[17px] text-muted">Nada por ahora. Cuando algo necesite tu visto bueno, saldrá aquí.</p>}
          </section>

          {principal && (
            <section aria-labelledby="inicio-va">
              <h2 id="inicio-va" className="border-b-2 border-ink pb-2 text-[25px] leading-tight font-bold">
                {principal.clave.endsWith("_mes") ? `Cómo va ${enLima({ month: "long" }).toLowerCase()}` : "Cómo va lo tuyo"}
              </h2>
              <Principal t={principal} />
              {otras.map((t) => (
                <Link key={t.clave} href={t.url} className="flex items-baseline justify-between gap-4 border-t border-line py-3 hover:text-primary">
                  <span className="min-w-0"><span className="block text-[16px]">{t.titulo}</span><span className="block text-[14.5px] text-muted">{t.detalle}</span></span>
                  <strong className="shrink-0 text-[17px] tabular-nums">{formatearValor(t)}</strong>
                </Link>
              ))}
              {tableroVisible && (
                <Link href={inicio.tablero?.url ?? "/inicio"} className="mt-2 inline-block py-2 text-[16px] font-semibold text-primary underline underline-offset-4 hover:text-ink">
                  Ver mi tablero
                </Link>
              )}
            </section>
          )}
        </div>
      ) : (
        <div role="status" aria-label="Cargando tus cifras" className="grid gap-3">
          {[0, 1, 2].map((n) => <div key={n} className="h-16 animate-pulse rounded-lg bg-surface-2" />)}
        </div>
      )}

      {/* Aviso de configuración inicial (ONB) */}
      {alta && (
        <section className="border-l-4 border-gold bg-surface-2 px-5 py-4">
          <h2 className="text-[21px] font-bold">Falta terminar la configuración de {alta.run.tenant_name}</h2>
          <p className="mt-1 text-[16px] text-muted">
            Llevas {alta.progress.done} de {alta.progress.req} pasos obligatorios ({porcentaje(pct, 0)}).
            {alta.progress.next_step && <> Sigue: {alta.progress.next_step.name}.</>}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={alta.progress.next_step?.url ?? "/m/onb/onb-02"} className={buttonClass("primary")}>
              {alta.progress.next_step ? "Continuar con ese paso" : "Ir a Alta de empresas"}
            </Link>
            <Link href="/m/onb/onb-02" className={buttonClass("secondary")}>Ver todos los pasos</Link>
          </div>
        </section>
      )}

      <TuDia momentos={dia} />

      <section>
        <button type="button" onClick={() => setTodosAbiertos((v) => !v)} aria-expanded={todosAbiertos}
          className="flex cursor-pointer items-center gap-2 py-2 text-[16px] font-semibold text-primary underline-offset-4 hover:underline">
          {todosAbiertos ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
          {todosAbiertos ? "Ocultar los módulos" : `Ver todos los módulos (${total})`}
        </button>
        {todosAbiertos && (
          <div className="mt-4 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {menu.map((g) => (
              <div key={g.name}>
                <h3 className="mb-1 text-[16px] font-bold">{g.name}</h3>
                {g.modulos.map((m) => (
                  <Link key={m.code} href={m.enabled ? rutaPantalla(m.code, m.visibles[0].code) : `/m/${m.code.toLowerCase()}`}
                    className={`block py-1.5 text-[16px] underline-offset-4 hover:underline ${m.enabled ? "text-primary" : "text-muted"}`}>
                    {m.name}{!m.enabled && " (apagado)"}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** La cifra principal: grande y, si tiene meta, con lo que falta para llegar. */
function Principal({ t }: { t: TarjetaInicio }) {
  const conMeta = typeof t.valor === "number" && !!t.meta && t.meta > 0;
  const valor = Number(t.valor);
  const pct = conMeta ? Math.min(100, Math.round((valor / t.meta!) * 100)) : 0;
  const texto = (n: number) => (t.formato === "soles" ? soles(n) : numero(n));
  return (
    <div className="py-4">
      <Link href={t.url} className="font-display text-[44px] leading-none font-extrabold tabular-nums hover:text-primary">{formatearValor(t)}</Link>
      <p className="mt-2 text-[16px] text-muted">
        {t.titulo}: {t.detalle}.
        {conMeta && (valor >= t.meta! ? ` Ya pasaste la meta de ${texto(t.meta!)}.` : ` Faltan ${texto(t.meta! - valor)} para la meta de ${texto(t.meta!)}.`)}
      </p>
      {conMeta && (
        <div role="img" aria-label={`${pct} por ciento de la meta`} className="mt-3 h-3 rounded-sm bg-line">
          <div className="h-full rounded-sm bg-primary" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
