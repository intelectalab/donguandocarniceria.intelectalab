"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, CircleHelp, LogOut, Cloud, Coins, Factory, Gauge, Home, Lock, Megaphone, ShieldCheck, ShoppingCart, Store, Truck } from "lucide-react";
import { abrirAyuda } from "@/modulos/ayu/componentes";
import { PrimeraVisita } from "@/modulos/ayu/PrimeraVisita";
import { PanelAyuda } from "@/modulos/ayu/PanelAyuda";
import { Ayudante } from "@/modulos/ayu/Ayudante";
import { pantallaDeRuta, tieneAyuda } from "@/modulos/ayu/manual";
import { useManual } from "@/modulos/ayu/ediciones";
import { RUTA_WHATSAPP, puedeConectarWhatsApp } from "@/modulos/crm/whatsapp";
import Header from "./Header";
import AppCampoShell, { guardarRolCampo, leerRolCampoGuardado, rolCampoPrincipal, useEsCelular, useEsPwaInstalada } from "./AppCampoShell";
import { FranjaSoporte } from "@/components/soporte/FranjaSoporte";
import { FranjaAnuncios } from "@/components/soporte/FranjaAnuncios";
import { FranjaSuscripcion } from "@/components/suscripcion/FranjaSuscripcion";
import Sidebar, { type MenuItem } from "./Sidebar";
import ContextSelectors from "./ContextSelectors";
import { Button, Modal, UiHost, toast } from "@/components/ui";
import { api, apiImagen, mensajeDe } from "@/lib/api";
import { clearToken } from "@/lib/auth";
import { limpiarCacheOffline } from "@/modulos/del/comunes";
import { FranjaDireccion } from "./FranjaDireccion";
import { RutaTitulo, type Miga } from "./RutaTitulo";
import { MODULOS, menuDe, rutaPantalla } from "@/lib/modulos";
import { pantallasDelDia } from "@/lib/menuDia";
import { useEstadoSesion } from "@/lib/sesion";
import { aplicarTema, cssDeTema } from "@/lib/temaMarca";

// Ícono de cada grupo del menú (los nombres deben coincidir con los de lib/menu.json).
const GROUP_ICONS = {
  Inicio: Home,
  Plataforma: ShieldCheck,
  "Ventas y canales": ShoppingCart,
  "Atención y marketing": Megaphone,
  "Almacén y reparto": Truck,
  "Finanzas e indicadores": Coins,
  "Producción y calidad": Factory,
  "Abastecimiento y contabilidad": BookOpen,
  "Nuevos canales": Store,
  "Control fino": Gauge,
  "Producto SaaS": Cloud,
};

const CUENTA = [
  { href: "/perfil", label: "Mi perfil" },
  { href: "/perfil/sesiones", label: "Mis sesiones y dispositivos" },
  { href: "/notificaciones", label: "Notificaciones" },
  { href: "/soporte", label: "Soporte" },
  { href: "/suscripcion", label: "Mi suscripción" },
];
// Manual y autoayuda: lo ve todo el que entra, con la ayuda de los módulos de su menú.
const AYUDA = { href: "/ayuda", label: "Manual y autoayuda" };
// Páginas fuera del menú, solo para el título de la cabecera.
// Respaldos: quien pide la copia completa de los datos o aprueba exportaciones.
const RESPALDOS = [{ href: "/respaldos/copias", label: "Copias descargadas" }, { href: "/respaldos", label: "Respaldos y exportaciones" }];
const OTRAS = [...CUENTA, AYUDA, ...RESPALDOS, { href: "/componentes", label: "Componentes" }];

// Barra desplegada o en modo íconos: se recuerda en el navegador.
const SIDEBAR_KEY = "gc-sidebar-abierta";
const SIDEBAR_EVENT = "gc-sidebar-abierta-cambio";
const leerSidebar = () => {
  try {
    return localStorage.getItem(SIDEBAR_KEY) !== "false";
  } catch {
    return true;
  }
};
const suscribirSidebar = (fn: () => void) => {
  window.addEventListener(SIDEBAR_EVENT, fn);
  return () => window.removeEventListener(SIDEBAR_EVENT, fn);
};

/** Armazón del sistema (como erp-saas): barra lateral, cabecera y la pantalla, con su control de acceso. */
export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { sesion, cargando, error, reintentar } = useEstadoSesion();
  const esPwa = useEsPwaInstalada();
  const esCelular = useEsCelular();
  const rolCampo = useMemo(() => (sesion && !sesion.me.soporte ? rolCampoPrincipal(sesion.me.roles) : null), [sesion]);
  const rolCampoGuardado = esPwa ? leerRolCampoGuardado() : null;
  useEffect(() => {
    if (!sesion) return;
    guardarRolCampo(sesion.me.soporte ? null : rolCampoPrincipal(sesion.me.roles));
  }, [sesion]);
  const sidebarOpen = useSyncExternalStore(suscribirSidebar, leerSidebar, () => true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Con la contraseña vencida (o si se le pidió cambiarla) solo se usa Mi cuenta hasta crear una
  // nueva; la API responde 403 a lo demás (RN-SEG-02).
  const debeCambiarClave = Boolean(sesion?.me.user.must_change_password) && pathname !== "/perfil";
  useEffect(() => {
    if (debeCambiarClave) router.replace("/perfil");
  }, [debeCambiarClave, router]);

  function toggleSidebar() {
    // En celular abre el cajón; en escritorio pliega o despliega la barra.
    if (window.matchMedia("(min-width: 768px)").matches) {
      try {
        localStorage.setItem(SIDEBAR_KEY, String(!sidebarOpen));
      } catch {}
      window.dispatchEvent(new Event(SIDEBAR_EVENT));
    } else {
      setMobileOpen((v) => !v);
    }
  }

  // OPS-06: el soporte, al salir, también termina su acceso. Si lo aprobó la empresa, antes se pregunta (otro pide su aprobación).
  const [salirSoporte, setSalirSoporte] = useState(false);
  function handleLogout() {
    if (sesion?.me.soporte?.aprobado_por_la_empresa) setSalirSoporte(true);
    else void salir(Boolean(sesion?.me.soporte));
  }

  // Pasa a la dirección propia de la empresa: cierra la sesión de la general y allá ingresa de nuevo.
  async function irAMiDireccion(url: string) {
    try {
      await api("/v1/auth/logout", { method: "POST" });
    } catch {
      // Si falla la llamada, igual se limpia la sesión aquí.
    }
    clearToken();
    guardarRolCampo(null);
    limpiarCacheOffline();
    window.location.assign(url);
  }

  async function salir(terminarAcceso: boolean) {
    setSalirSoporte(false);
    setLoggingOut(true);
    try {
      await api("/v1/auth/logout", { method: "POST", body: terminarAcceso ? { terminar_acceso: true } : undefined });
    } catch {
      // Si falla la llamada, igual se limpia la sesión aquí.
    } finally {
      clearToken();
      guardarRolCampo(null);
      limpiarCacheOffline();
      if (sesion?.me.soporte) {
        // La sesión de soporte se abrió en otra pestaña desde la consola: se cierra y se vuelve a la pestaña de la consola.
        // Si el navegador no deja cerrarla (por ejemplo, se abrió a mano), va a los accesos de la consola, no al ingreso.
        window.close();
        setTimeout(() => window.location.replace("/consola/accesos"), 300);
      } else {
        router.push("/login");
      }
    }
  }

  // Colores de la marca elegida arriba (o de la empresa) en todo el sistema (PLT-06).
  const temas = sesion?.me.themes;
  const marcaActual = sesion?.marca;
  useEffect(() => {
    if (!temas) return;
    const propias = Array.isArray(temas.brands) ? {} : temas.brands;
    const tema = (marcaActual && marcaActual !== "ALL" ? propias[marcaActual] : undefined) ?? temas.empresa;
    aplicarTema(cssDeTema(tema));
  }, [temas, marcaActual]);

  // Menú en el orden de sus grupos: solo los módulos que el rol ve; los apagados, con candado.
  const menu = useMemo(() => (sesion ? menuDe(sesion.me.modules, sesion.me.roles, sesion.me.permissions, sesion.me.pantallas_ocultas) : []), [sesion]);
  const items = useMemo<MenuItem[]>(() => {
    if (!sesion) return [];
    const modulos = menu.flatMap((g) => g.modulos.map((m) => ({
      href: `/m/${m.code.toLowerCase()}`, label: m.name, code: m.code, group: g.name, locked: !m.enabled,
      children: m.visibles.map((p) => ({ href: rutaPantalla(m.code, p.code), label: p.name, code: p.code })),
    })));
    return [{ href: "/inicio", label: "Inicio", group: "Inicio" }, ...modulos];
  }, [sesion, menu]);

  // «Lo de todos los días»: las pantallas del puesto y las fijadas con la estrella (se guardan en la
  // cuenta; mientras responde la API se ve el cambio y, si falla, vuelve a lo guardado).
  const [fijadas, setFijadas] = useState<string[] | null>(null);
  const guardadas = sesion?.me.user.menu_favs;
  const misFijadas = useMemo(() => fijadas ?? guardadas ?? [], [fijadas, guardadas]);
  const delDia = useMemo(() => (sesion ? pantallasDelDia(menu, sesion.me.roles, misFijadas) : []), [sesion, menu, misFijadas]);
  async function fijar(code: string) {
    const nuevas = misFijadas.includes(code) ? misFijadas.filter((c) => c !== code) : [...misFijadas, code];
    setFijadas(nuevas);
    try {
      const r = await api<{ menu_favs: string[] }>("/v1/seg/mi-cuenta/menu", { method: "PUT", body: { favs: nuevas } });
      setFijadas(r.menu_favs);
    } catch (e) {
      setFijadas(null);
      toast.error(mensajeDe(e));
    }
  }
  // Menú corto (solo «Lo de todos los días») o completo. Sin elegir, el corto si el puesto tiene al menos
  // 3 pantallas del día; con menos, siempre el completo. Se recuerda en la cuenta.
  const [eligioCorto, setEligioCorto] = useState<boolean | null>(null);
  const hayCorto = delDia.length >= 3;
  // Para la campana: los módulos del día a día (con menú corto); sin él, la API usa donde registra o aprueba.
  const modulosDelDia = useMemo(() => (hayCorto ? [...new Set(delDia.map((p) => p.code.slice(0, 3)))].sort() : []), [hayCorto, delDia]);
  const menuCorto = hayCorto && (eligioCorto ?? sesion?.me.user.menu_corto ?? true);
  async function cambiarMenu(corto: boolean) {
    setEligioCorto(corto);
    try {
      await api("/v1/seg/mi-cuenta/menu", { method: "PUT", body: { corto } });
    } catch (e) {
      toast.error(mensajeDe(e));
    }
  }

  const currentItem = items.find((it) => pathname === it.href || pathname.startsWith(`${it.href}/`));
  const currentScreen = currentItem?.children?.find((p) => pathname === p.href || pathname.startsWith(`${p.href}/`));
  // La dirección más larga que coincide: /perfil/sesiones antes que /perfil.
  const cuenta = [...OTRAS].sort((a, b) => b.href.length - a.href.length).find((c) => pathname.startsWith(c.href));
  // Título: la pantalla (o el módulo, en su ficha); migas: grupo · módulo.
  const currentSection = currentScreen?.label ?? currentItem?.label ?? cuenta?.label ?? "Inicio";
  // El grupo abre la lista de sus módulos encendidos; el módulo lleva a su portada. Todo sale del menú de la persona.
  const grupoMiga = (nombre: string): Miga => ({ texto: nombre, opciones: items.filter((it) => it.group === nombre && !it.locked).map((it) => ({ label: it.label, href: it.href })) });
  const migas: Miga[] = currentItem && currentItem.group !== "Inicio"
    // Si el módulo se llama igual que su grupo (Plataforma · Plataforma), va una sola vez.
    ? currentScreen && currentItem.label !== currentItem.group ? [grupoMiga(currentItem.group), { texto: currentItem.label, href: currentItem.href }] : [grupoMiga(currentItem.group)]
    : cuenta && (CUENTA.includes(cuenta) || RESPALDOS.includes(cuenta)) ? [{ texto: "Cuenta", href: "/perfil" }] : [];
  const tenantName = sesion?.me.tenant.short;
  // Logo del cliente: la imagen pide sesión, así que se trae con el token y se muestra como URL local.
  const urlLogo = sesion?.me.tenant.logo_url;
  const [logo, setLogo] = useState<{ url: string; src: string } | null>(null);
  useEffect(() => {
    if (!urlLogo) return;
    let vigente = true;
    let src: string | null = null;
    apiImagen(urlLogo.replace(/^\/api/, "")).then((s) => { src = s; if (vigente && s) setLogo({ url: urlLogo, src: s }); });
    return () => { vigente = false; if (src) URL.revokeObjectURL(src); };
  }, [urlLogo]);
  const tenantLogo = urlLogo && logo?.url === urlLogo ? logo.src : null;

  useEffect(() => {
    document.title = `${currentSection} · ${tenantName ?? "GestionCarnica"}`;
  }, [currentSection, tenantName]);

  // Un módulo o una pantalla abiertos por su dirección sin acceso del rol, o un módulo apagado,
  // no se montan: se dice por qué.
  const [, codigoMod, codigoPantalla] = /^\/m\/([a-z]+)(?:\/([a-z]+-\d+))?/.exec(pathname) ?? [];
  const codigoRuta = codigoMod?.toUpperCase();
  const itemRuta = codigoRuta ? items.find((it) => it.code === codigoRuta) : undefined;
  const pantallaDenegada = Boolean(itemRuta && codigoPantalla && !itemRuta.children?.some((p) => p.code === codigoPantalla.toUpperCase()));
  const denegado = sesion && codigoRuta && MODULOS.some((m) => m.code === codigoRuta)
    ? !itemRuta || pantallaDenegada ? "rol" : itemRuta.locked ? "apagado" : null
    : null;

  const respaldos = Boolean(sesion && (sesion.can("plt.full_copy.request") || sesion.can("aud.export.approve")));
  // Buscador: módulos y sus pantallas (por nombre o código, p. ej. «PED-02»).
  const searchScreens = [
    ...items.filter((it) => !it.locked).flatMap((it) => [
      { label: it.label, href: it.href, group: it.group === "Inicio" ? undefined : it.group, code: it.code },
      ...(it.children ?? []).map((p) => ({ label: p.label, href: p.href, group: it.label, code: p.code })),
    ]),
    ...(sesion && puedeConectarWhatsApp(sesion.can, sesion.puede) ? [{ label: "Conectar WhatsApp", href: RUTA_WHATSAPP, group: "Integraciones" }] : []),
    ...CUENTA.map((c) => ({ ...c, group: "Cuenta" })),
    { ...AYUDA, group: "Ayuda" },
    ...(respaldos ? RESPALDOS.map((c) => ({ ...c, group: "Cuenta" })) : []),
  ];
  // «Ayuda» junto al título, solo si la pantalla abierta tiene ayuda escrita.
  const pantallaAbierta = pantallaDeRuta(pathname);
  const manualAyuda = useManual();
  const conAyuda = tieneAyuda(pantallaAbierta, manualAyuda);

  const user = sesion ? { name: sesion.me.user.name, email: sesion.me.user.email, role: sesion.me.soporte ? "Soporte GestionCarnica" : (sesion.me.role_names ?? sesion.me.roles).join(", ") } : null;
  // La pantalla de Módulos (con la lista de activación de Telefonía), no la portada de Plataforma.
  const modulesHref = sesion?.puede("PLT", "E") ? "/m/plt/plt-12" : null;

  // Marca y local van en la barra de arriba, como el prototipo 2.5; en pantallas angostas, bajo la empresa en el menú.
  const sidebar = (compact: boolean, celular = false) => (
    <Sidebar items={items} compact={compact} loading={cargando} onNavigate={() => setMobileOpen(false)} onLogout={handleLogout}
      loggingOut={loggingOut} groupIcons={GROUP_ICONS} user={user} tenantName={tenantName} tenantLogo={tenantLogo} modulesHref={modulesHref} respaldos={respaldos}
      delDia={delDia} fijadas={misFijadas} onFijar={fijar} menuCorto={menuCorto} onCambiarMenu={hayCorto ? cambiarMenu : undefined}
      context={sesion ? <div className={`grid gap-1.5 ${celular ? "" : "lg:hidden"}`}><ContextSelectors variant="sidebar" /></div> : undefined} />
  );

  // Roles de campo en el navegador del celular: la misma vista que la app instalada, aunque no la instalen.
  // En la computadora ven la web normal (el cajero en su mostrador, los encargados que revisan).
  if (!esPwa && rolCampo && rolCampo !== "REPARTIDOR" && esCelular) {
    return <AppCampoShell rol={rolCampo}>{children}</AppCampoShell>;
  }

  // El repartidor ve la app de campo siempre, también en la computadora: en una pantalla ancha va centrada, como un celular.
  if (!esPwa && rolCampo === "REPARTIDOR") {
    return (
      <div className="min-h-[100dvh] w-full bg-surface-2 sm:py-0">
        <div className="mx-auto w-full max-w-[480px] shadow-xl">
          <AppCampoShell rol={rolCampo}>{children}</AppCampoShell>
        </div>
      </div>
    );
  }

  if (esPwa) {
    const rolActivo = rolCampo ?? (!sesion && !error ? rolCampoGuardado : null);
    if (rolActivo) {
      return <AppCampoShell rol={rolActivo}>{children}</AppCampoShell>;
    }
    // Mientras responde /me por primera vez en la PWA instalada, evitamos mostrar el armazón de escritorio.
    if (!sesion && !error) {
      return (
        <div className="flex h-[100dvh] w-full flex-col bg-bg">
          <div className="h-12 shrink-0 bg-primary" />
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-24 animate-pulse rounded-xl bg-surface-2" />)}
          </div>
        </div>
      );
    }
  }

  return (
    <div className="flex h-screen min-h-0 overflow-hidden bg-bg">
      <aside className={`hidden h-full min-h-0 shrink-0 overflow-visible border-r border-line transition-[width] duration-300 md:block ${sidebarOpen ? "w-64" : "w-16"}`}>
        {sidebar(!sidebarOpen)}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-[200] md:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 shadow-xl">{sidebar(false, true)}</aside>
        </div>
      )}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {sesion?.me.soporte && <FranjaSoporte s={sesion.me.soporte} onSalir={handleLogout} />}
      {salirSoporte && (
        <Modal open onClose={() => setSalirSoporte(false)} title="¿Terminar también el acceso?"
          description="Este acceso lo aprobó la empresa. Si lo terminas, para volver a entrar tendrá que aprobar otro."
          footer={<>
            <Button onClick={() => setSalirSoporte(false)}>Volver</Button>
            <Button onClick={() => salir(false)}>Salir y dejarlo vigente</Button>
            <Button variant="primary" icon={LogOut} onClick={() => salir(true)}>Terminar acceso y salir</Button>
          </>}>
          <p className="text-[13.5px] text-muted">Si lo dejas vigente, puedes volver a entrar desde Accesos de la consola hasta que venza.</p>
        </Modal>
      )}
        {sesion?.me.suscripcion && !sesion.me.soporte && <FranjaSuscripcion a={sesion.me.suscripcion} puedePagar={sesion.can("sus.payment_method.manage") || sesion.can("sus.subscription.view")} />}
        {sesion?.me.direccion && !sesion.me.soporte && <FranjaDireccion key={sesion.me.direccion.host} inicial={sesion.me.direccion} email={sesion.me.user.email} onIr={irAMiDireccion} />}
        <Header open={sidebarOpen || mobileOpen} currentSection={currentSection} crumbs={migas.map((m) => m.texto)} onToggle={toggleSidebar}
          user={user} onLogout={handleLogout} tenantName={tenantName} screens={searchScreens} ready={Boolean(sesion)} modulosDelDia={modulosDelDia}
          soporte={Boolean(sesion && ["ops.ticket.create", "ops.ticket.view_all", "ops.support_access.approve", "ops.support_access.revoke", "ops.support_access.view_log"].some((p) => sesion.can(p)))}
          suscripcion={Boolean(sesion && ["sus.subscription.view", "sus.invoice.view", "sus.payment_method.manage", "sus.subscription.cancel"].some((p) => sesion.can(p)))}
          respaldos={respaldos} />

        {/* relative: los elementos ocultos con posición absoluta (casillas, archivos) quedan dentro del área que se desplaza y no alargan la página. */}
        <main className="relative min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-10">
          {error ? (
            <Aviso titulo="No se pudo cargar tu sesión" texto={`${error} El servidor no respondió.`}>
              <button onClick={reintentar} className="rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-primary-ink hover:brightness-110">Reintentar</button>
            </Aviso>
          ) : !sesion || debeCambiarClave ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => <div key={n} className="h-24 animate-pulse rounded-xl bg-surface-2" />)}
            </div>
          ) : denegado ? (
            <Aviso titulo={MODULOS.find((m) => m.code === codigoRuta)?.name ?? codigoRuta!}
              texto={denegado === "apagado"
                ? "Este módulo está incluido, pero apagado en tu empresa. El administrador del sistema puede encenderlo en Plataforma → Módulos."
                : "Tu rol no tiene permiso para abrir esta pantalla. Si la necesitas, pídeselo al administrador de tu empresa."}>
              <Link href="/inicio" className="rounded-lg border border-line bg-surface px-4 py-2 text-[13px] font-medium hover:bg-surface-2">Ir al inicio</Link>
              {denegado === "apagado" && modulesHref && <Link href={modulesHref} className="rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-primary-ink hover:brightness-110">Ir a Módulos</Link>}
            </Aviso>
          ) : (
            <>
              <FranjaAnuncios />
              {/* Título de la pantalla con sus migas, como el prototipo 2.5 (el inicio ya saluda con su propio título). */}
              {pathname !== "/inicio" && (
                <div className="mb-5 min-w-0">
                  <RutaTitulo inicio="/inicio" migas={migas} ruta={pathname} />
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <h1 className="font-display text-[clamp(30px,3vw,40px)] leading-none font-extrabold text-ink">{currentSection}</h1>
                    {conAyuda && (
                      <button type="button" onClick={() => abrirAyuda(pantallaAbierta ?? undefined)} title={`Ver la ayuda de «${currentSection}»`}
                        className="inline-flex cursor-pointer items-center gap-1.5 py-1 text-[15px] font-medium text-primary underline-offset-4 hover:underline">
                        <CircleHelp size={14} aria-hidden="true" />
                        Ayuda
                      </button>
                    )}
                  </div>
                </div>
              )}
              <PrimeraVisita />
              {children}
            </>
          )}
        </main>
      </div>
      {sesion && <PanelAyuda />}
      {sesion && <Ayudante />}
      <UiHost />
    </div>
  );
}

function Aviso({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface shadow-card">
      <div className="flex flex-col items-center px-4 py-10 text-center">
        <Lock size={28} className="mb-2 text-muted" aria-hidden="true" />
        <p className="font-semibold text-ink">{titulo}</p>
        <p className="mt-1 max-w-[52ch] text-[13.5px] text-muted">{texto}</p>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
