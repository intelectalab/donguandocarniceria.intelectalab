"use client";

import { AyudanteConsola } from "@/modulos/ayu/AyudanteConsola";
import { useEffect, useRef, useState, type FocusEvent, type MouseEvent as EventoMouse, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Loader2, LogOut, Menu, Moon, ShieldCheck, Sun } from "lucide-react";
import { UiHost } from "@/components/ui";
import { SesionConsola } from "@/components/consola/sesion";
import { ARRIBA, GRUPOS, INICIO, MANUAL, OTRAS, TODAS, type Item } from "@/components/consola/menu";
import { BuscadorConsola } from "@/components/consola/BuscadorConsola";
import type { Pendientes } from "@/components/consola/pendientes";
import { RutaTitulo, type Miga } from "@/components/layout/RutaTitulo";
import { AyudaDeLaPantalla } from "@/modulos/ayu/consola-manual";
import { iniciales } from "@/lib/empresa";
import { apiConsola, clearTokenConsola, type UsuarioConsola } from "@/lib/consola";


// Fondo propio de la consola (distinto del vino de las empresas, para que nunca se confundan).
const FONDO = "#1d1418";

// Barra desplegada o en modo íconos: se recuerda en el navegador.
const CLAVE_BARRA = "gc-consola-barra-abierta";
// Grupos del menú que la persona dejó abiertos.
const CLAVE_GRUPOS = "gc-consola-grupos-abiertos";

/** Armazón de la consola de Intelectalab: misma estructura que el sistema (barra lateral y cabecera), con colores propios. */
export default function PanelConsola({ children }: { children: ReactNode }) {
  const router = useRouter();
  const ruta = usePathname();
  const [usuario, setUsuario] = useState<UsuarioConsola | null>(null);
  const [abierta, setAbierta] = useState(true);
  const [movil, setMovil] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [pendientes, setPendientes] = useState<Pendientes | null>(null);

  useEffect(() => {
    apiConsola<UsuarioConsola>("/yo").then((u) => {
      try {
        if (localStorage.getItem(CLAVE_BARRA) === "false") setAbierta(false);
      } catch {}
      setUsuario(u);
    }).catch(() => router.replace("/consola/ingreso"));
  }, [router]);

  // Los números del menú: se piden al cambiar de pantalla, no con un reloj (eso mantendría viva una sesión sin uso).
  const conSesion = !!usuario;
  useEffect(() => {
    if (!conSesion) return;
    let vigente = true;
    apiConsola<Pendientes>("/pendientes").then((p) => vigente && setPendientes(p)).catch(() => {});
    return () => { vigente = false; };
  }, [conSesion, ruta]);

  async function salir() {
    setSaliendo(true);
    await apiConsola("/salir", { method: "POST" }).catch(() => {});
    clearTokenConsola();
    router.replace("/consola/ingreso");
  }

  function alternar() {
    if (window.matchMedia("(max-width: 767px)").matches) return setMovil((v) => !v);
    setAbierta((v) => {
      try {
        localStorage.setItem(CLAVE_BARRA, String(!v));
      } catch {}
      return !v;
    });
  }

  if (!usuario) {
    return <div className="grid min-h-screen place-items-center bg-bg text-muted"><Loader2 className="animate-spin" /></div>;
  }

  const actual = TODAS.find((i) => ruta === i.href);
  const [titulo, grupo] = OTRAS[ruta] ?? (actual ? [actual.label, actual.grupo] : ["Consola", ""]);
  // El grupo abre la lista de sus pantallas; en una página interna (la ficha de una empresa) sigue la pantalla de la que cuelga.
  const madre = OTRAS[ruta] ? TODAS.find((i) => i.href !== INICIO.href && ruta.startsWith(`${i.href}/`)) : undefined;
  const migas: Miga[] = [
    ...(grupo ? [{ texto: grupo, opciones: GRUPOS.find((g) => g.name === grupo)?.items.map((i) => ({ label: i.label, href: i.href })) }] : []),
    ...(madre ? [{ texto: madre.label, href: madre.href }] : []),
  ];
  const barra = (compacta: boolean) => (
    <BarraLateral compacta={compacta} ruta={ruta} usuario={usuario} pendientes={pendientes} saliendo={saliendo} onSalir={salir} onNavegar={() => setMovil(false)} />
  );

  return (
    <SesionConsola.Provider value={usuario}>
      <div className="flex h-screen min-h-0 overflow-hidden bg-bg">
        <aside className={`hidden h-full min-h-0 shrink-0 overflow-visible border-r border-line transition-[width] duration-300 md:block ${abierta ? "w-64" : "w-16"}`}>
          {barra(!abierta)}
        </aside>
        {movil && (
          <div className="fixed inset-0 z-[200] md:hidden">
            <div className="absolute inset-0 bg-black/30" onClick={() => setMovil(false)} />
            <aside className="absolute inset-y-0 left-0 w-64 shadow-xl">{barra(false)}</aside>
          </div>
        )}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Cabecera abierta={abierta || movil} ruta={ruta} titulo={titulo} grupo={grupo} usuario={usuario} onAlternar={alternar} onSalir={salir} />
          <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-10">
            {/* El título de cada pantalla, igual que en el sistema (el inicio saluda con el suyo). */}
            {ruta !== INICIO.href && (
              <div className="mb-5 min-w-0">
                <RutaTitulo inicio={INICIO.href} migas={migas} ruta={ruta} />
                <h1 className="mt-1.5 font-display text-[clamp(30px,3vw,40px)] leading-none font-extrabold text-ink">{titulo}</h1>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
      <AyudanteConsola />
      <UiHost />
    </SesionConsola.Provider>
  );
}

function BarraLateral({ compacta, ruta, usuario, pendientes, saliendo, onSalir, onNavegar }: {
  compacta: boolean; ruta: string; usuario: UsuarioConsola; pendientes: Pendientes | null; saliendo: boolean; onSalir: () => void; onNavegar: () => void;
}) {
  const titulo = "px-[22px] pt-3 pb-1.5 text-[13px] font-semibold text-white/60";
  // Barra en íconos: el nombre aparece en una burbuja flotante (fuera del menú, para que su scroll no la corte).
  const [tip, setTip] = useState<{ texto: string; top: number; left: number } | null>(null);
  const mostrar = (texto: string) => (e: EventoMouse<HTMLElement> | FocusEvent<HTMLElement>) => {
    if (!compacta) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ texto, top: r.top + r.height / 2, left: r.right + 10 });
  };
  const ocultar = () => setTip(null);
  const [abiertos, setAbiertos] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CLAVE_GRUPOS) ?? "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  // El grupo de la pantalla abierta se muestra solo; si la persona lo cierra, sigue cerrado hasta que cambie de pantalla.
  const [cerradoEn, setCerradoEn] = useState("");
  function alternarGrupo(nombre: string, abierto: boolean) {
    const nuevos = abierto ? abiertos.filter((n) => n !== nombre) : [...abiertos, nombre];
    setAbiertos(nuevos);
    setCerradoEn(abierto ? ruta : "");
    try {
      localStorage.setItem(CLAVE_GRUPOS, JSON.stringify(nuevos));
    } catch {}
  }
  // La opción abierta siempre a la vista, aunque el menú sea más largo que la pantalla.
  const lista = useRef<HTMLElement>(null);
  useEffect(() => {
    lista.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [ruta, compacta]);
  const numeros: Record<string, number | undefined> = {
    "/consola/tickets": pendientes?.tickets.n, "/consola/reclamaciones": pendientes?.reclamos?.n, "/consola/registros": pendientes?.demos.n,
  };
  const QUE: Record<string, string> = { "/consola/tickets": "sin primera respuesta", "/consola/reclamaciones": "por responder", "/consola/registros": "demos por atender" };
  const esActiva = (it: Item) => ruta === it.href || (it.href !== INICIO.href && ruta.startsWith(`${it.href}/`));
  function enlace(it: Item) {
    const activa = esActiva(it);
    const n = numeros[it.href];
    return (
      <Link key={it.href} href={it.href} onClick={() => { ocultar(); onNavegar(); }} aria-current={activa ? "page" : undefined} aria-label={compacta ? it.label : undefined}
        onMouseEnter={mostrar(it.label)} onMouseLeave={ocultar} onFocus={mostrar(it.label)} onBlur={ocultar}
        className={`group relative flex w-full items-center text-[15px] font-medium transition-colors ${compacta ? "h-10 justify-center rounded-lg" : "gap-3 px-[22px] py-2.5"} ${
          activa ? "bg-[var(--side-active)] text-[var(--side-active-ink)]" : "text-white/85 hover:bg-white/[.07] hover:text-white"}`}>
        <it.icon size={18} strokeWidth={2} className="shrink-0 opacity-90" />
        {!compacta && <span className="min-w-0 break-words">{it.label}</span>}
        {!!n && (compacta
          ? <span aria-hidden="true" className="absolute top-1.5 right-2 size-2 rounded-full bg-gold" />
          : <span title={`${n} ${QUE[it.href]}`} className={`ml-auto shrink-0 rounded-sm px-1.5 text-[13px] font-semibold tabular-nums ${activa ? "bg-black/10" : "bg-white/15"}`}>
              {n}<span className="sr-only"> {QUE[it.href]}</span>
            </span>)}
      </Link>
    );
  }
  return (
    <div className="relative flex h-full flex-col text-white" style={{ background: FONDO }}>
      <div className={`flex h-14 shrink-0 items-center ${compacta ? "justify-center px-2" : "gap-2.5 px-5"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/gestioncarnica-icono.svg" alt="" aria-hidden="true" className="size-9 shrink-0 rounded-lg ring-1 ring-white/15" />
        {!compacta && (
          <span className="min-w-0">
            <strong className="block truncate font-display text-[19px] leading-tight">Consola</strong>
            <small className="block text-[13px] text-white/65">GestionCarnica · Intelectalab</small>
          </span>
        )}
      </div>

      {!compacta && (
        <div className="mx-3.5 mt-1 mb-2 flex items-center gap-2.5 rounded-lg bg-white/[.09] px-3 py-2.5">
          <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-white/70 bg-white/15 text-[12px] font-semibold">
            {iniciales(usuario.full_name)}
            <span title="Sesión activa" className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 bg-[#3DDC84]" style={{ borderColor: FONDO }} />
          </span>
          <div className="min-w-0">
            <strong className="block truncate text-[14.5px] font-semibold">{usuario.full_name}</strong>
            <small className="block truncate text-[13px] text-white/65">{usuario.role_name}</small>
          </div>
        </div>
      )}

      <nav ref={lista} aria-label="Consola" className={`min-h-0 flex-1 overflow-y-auto pb-2.5 [scrollbar-color:rgba(255,255,255,.2)_transparent] [scrollbar-width:thin] ${compacta ? "space-y-1 px-2 pt-1" : ""}`}>
        {ARRIBA.map(enlace)}
        {GRUPOS.map((g) => {
          if (compacta) return <div key={g.name} className="space-y-1">{g.items.map(enlace)}</div>;
          if (g.fijo) return <div key={g.name} className="pb-2"><div className={titulo}>{g.name}</div>{g.items.map(enlace)}</div>;
          const abierto = abiertos.includes(g.name) || (g.items.some(esActiva) && cerradoEn !== ruta);
          return (
            <div key={g.name} className="border-t border-white/[.08]">
              <button type="button" onClick={() => alternarGrupo(g.name, abierto)} aria-expanded={abierto}
                className="flex w-full cursor-pointer items-center gap-3 px-[22px] py-2.5 text-left text-[15px] font-medium text-white/85 transition-colors hover:bg-white/[.07] hover:text-white">
                {g.name}
                <ChevronRight size={15} aria-hidden="true" className={`ml-auto shrink-0 transition-transform duration-200 ${abierto ? "rotate-90" : ""}`} />
              </button>
              {abierto && <div className="bg-black/20 py-1">{g.items.map(enlace)}</div>}
            </div>
          );
        })}
      </nav>

      <div className={`shrink-0 border-t border-white/[0.12] ${compacta ? "p-2" : "pt-1 pb-2.5"}`}>
        {!compacta && <div className={titulo}>Cuenta</div>}
        {enlace(MANUAL)}
        <button onClick={onSalir} disabled={saliendo} aria-label={compacta ? "Cerrar sesión" : undefined}
          onMouseEnter={mostrar("Cerrar sesión")} onMouseLeave={ocultar} onFocus={mostrar("Cerrar sesión")} onBlur={ocultar}
          className={`group relative flex w-full cursor-pointer items-center text-[15px] font-medium text-white/85 transition-colors hover:bg-white/[.07] hover:text-white disabled:opacity-60 ${compacta ? "h-10 justify-center rounded-lg" : "gap-3 px-[22px] py-2"}`}>
          <LogOut size={18} className="shrink-0 opacity-90" />
          {!compacta && (saliendo ? "Saliendo…" : "Cerrar sesión")}
        </button>
        {!compacta && (
          <div className="mx-3.5 mt-2 flex items-center justify-center gap-1.5 rounded-lg bg-black/[0.25] px-2 py-1.5 text-[11.5px] whitespace-nowrap text-white/70">
            <ShieldCheck size={12} /> <span>Consola de plataforma</span>
            <strong className="font-semibold text-white/90">· Intelectalab</strong>
          </div>
        )}
      </div>
      {compacta && tip && <Burbuja {...tip} />}
    </div>
  );
}

const BOTON_ICONO = "relative flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-primary transition-colors hover:bg-primary-soft active:scale-95";

function Cabecera({ abierta, ruta, titulo, grupo, usuario, onAlternar, onSalir }: {
  abierta: boolean; ruta: string; titulo: string; grupo: string; usuario: UsuarioConsola; onAlternar: () => void; onSalir: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fuera = (e: MouseEvent) => caja.current && !caja.current.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  function tema() {
    const actual = document.documentElement.dataset.theme ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const nuevo = actual === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nuevo;
    try {
      localStorage.setItem("gc-tema", nuevo);
    } catch {}
  }

  const avatar = (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-[12.5px] font-semibold text-primary-ink">{iniciales(usuario.full_name)}</span>
  );
  return (
    <header className="sticky top-0 z-[100] flex h-16 w-full shrink-0 items-center gap-3.5 border-b border-line bg-surface px-3 sm:px-6">
      <button onClick={onAlternar} aria-label={abierta ? "Cerrar menú" : "Abrir menú"} className={BOTON_ICONO}><Menu size={21} /></button>
      <div className="mr-auto min-w-0">
        <div className="flex items-center gap-[5px] overflow-hidden text-[13px] whitespace-nowrap text-muted">
          <ShieldCheck size={13} className="shrink-0" />
          <span className="truncate">Consola</span>
          {grupo && <><span aria-hidden="true">·</span><span className="truncate">{grupo}</span></>}
        </div>
        <span className="block truncate text-[16px] leading-tight font-semibold text-ink">{titulo}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <BuscadorConsola />
        <AyudaDeLaPantalla ruta={ruta} className={BOTON_ICONO} />
        <button type="button" onClick={tema} aria-label="Cambiar tema" title="Cambiar tema" className={BOTON_ICONO}>
          <Moon size={19} className="theme-moon-icon" />
          <Sun size={19} className="theme-sun-icon" />
        </button>
        <div className="relative" ref={caja}>
          <button onClick={() => setMenu((v) => !v)} aria-haspopup="true" aria-expanded={menu}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl py-1 pr-1.5 pl-2.5 transition-colors hover:bg-primary-soft">
            <span className="hidden text-right md:grid">
              <strong className="text-[15px] leading-tight font-semibold text-ink">{usuario.full_name}</strong>
              <small className="text-[13px] leading-tight text-muted">{usuario.role_name}</small>
            </span>
            {avatar}
            <ChevronDown size={15} className={`text-muted transition-transform duration-200 ${menu ? "rotate-180" : ""}`} />
          </button>
          {menu && (
            <div role="menu" className="absolute top-[calc(100%+8px)] right-0 z-[110] w-[290px] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_20px_50px_rgba(40,8,18,0.28)]">
              <div className="flex items-center gap-3 border-b border-line bg-surface-2 p-3.5">
                {avatar}
                <div className="min-w-0">
                  <strong className="block truncate text-[13px] font-semibold text-ink">{usuario.full_name}</strong>
                  <small className="block truncate text-[11.5px] text-muted">{usuario.email}</small>
                  <small className="block truncate text-[11.5px] text-muted">Consola · {usuario.role_name}</small>
                </div>
              </div>
              <button role="menuitem" onClick={() => { setMenu(false); onSalir(); }}
                className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] text-bad transition-colors hover:bg-surface-2">
                <LogOut size={16} className="shrink-0" /> Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/** Burbuja con el nombre de la opción cuando la barra está en íconos (como la del sistema). */
function Burbuja({ texto, top, left }: { texto: string; top: number; left: number }) {
  return createPortal(
    <span role="tooltip" className="pointer-events-none fixed z-50 -translate-y-1/2 rounded-lg bg-tooltip px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-tooltip-text shadow-lg" style={{ top, left }}>
      <span className="absolute top-1/2 right-full -translate-y-1/2 border-[5px] border-transparent" style={{ borderRightColor: "var(--tooltip)" }} />
      {texto}
    </span>,
    document.body,
  );
}
