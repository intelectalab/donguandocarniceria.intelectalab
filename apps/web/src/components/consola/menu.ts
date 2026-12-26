// Menú de la consola de Intelectalab: lo usan el armazón (barra lateral y cabecera) y el manual de la consola.
import {
  Activity, AlarmClock, BarChart3, BookOpen, Bug, Building2, CircleHelp, CreditCard, Database, DatabaseBackup, House, Inbox, KeyRound, Layers, LifeBuoy, Megaphone, Newspaper, NotebookPen, PackagePlus, Scale, ReceiptText, ScrollText, Settings2, Siren, Store, Users, Wallet, Wrench, type LucideIcon,
} from "lucide-react";

export type Item = { href: string; label: string; icon: LucideIcon };

export const INICIO: Item = { href: "/consola", label: "Inicio", icon: House };

/** Sueltas, encima de los grupos: la vista general. */
export const ARRIBA: Item[] = [
  INICIO,
  { href: "/consola/metricas", label: "Métricas del negocio", icon: BarChart3 },
];

/** Suelta, abajo, junto a «Cerrar sesión». */
export const MANUAL: Item = { href: "/consola/manual", label: "Manual de la consola", icon: CircleHelp };

// Menú por tema. Los grupos «fijo» van siempre a la vista (lo que más se usa); los demás se abren al tocarlos.
export const GRUPOS: { name: string; fijo?: boolean; items: Item[] }[] = [
  { name: "Clientes", fijo: true, items: [
    { href: "/consola/empresas", label: "Empresas", icon: Building2 },
    { href: "/consola/suscripciones", label: "Suscripciones", icon: CreditCard },
    { href: "/consola/registros", label: "Registros y demos", icon: Inbox },
    { href: "/consola/accesos", label: "Accesos de soporte", icon: KeyRound },
  ] },
  { name: "Atención", fijo: true, items: [
    { href: "/consola/tickets", label: "Bandeja de tickets", icon: LifeBuoy },
    { href: "/consola/reclamaciones", label: "Libro de Reclamaciones", icon: NotebookPen },
    { href: "/consola/anuncios", label: "Anuncios", icon: Megaphone },
  ] },
  { name: "Cobranza y planes", items: [
    { href: "/consola/facturacion", label: "Facturación del SaaS", icon: ReceiptText },
    { href: "/consola/cobros", label: "Cobros y conciliación", icon: Wallet },
    { href: "/consola/mora", label: "Mora", icon: AlarmClock },
    { href: "/consola/planes", label: "Catálogo de planes", icon: Layers },
    { href: "/consola/complementos", label: "Complementos", icon: PackagePlus },
  ] },
  { name: "Página web", items: [
    { href: "/consola/negocio", label: "Datos del negocio", icon: Store },
    { href: "/consola/blog", label: "Blog de la página", icon: Newspaper },
    { href: "/consola/legales", label: "Documentos legales", icon: Scale },
  ] },
  { name: "Sistema", items: [
    { href: "/consola/salud", label: "Salud de componentes", icon: Activity },
    { href: "/consola/incidentes", label: "Incidentes", icon: Siren },
    { href: "/consola/errores", label: "Errores", icon: Bug },
    { href: "/consola/mantenimiento", label: "Mantenimiento", icon: Wrench },
    { href: "/consola/respaldos", label: "Respaldos de la plataforma", icon: DatabaseBackup },
  ] },
  { name: "Configuración", items: [
    { href: "/consola/usuarios", label: "Usuarios de plataforma", icon: Users },
    { href: "/consola/parametros", label: "Parámetros de plataforma", icon: Settings2 },
    { href: "/consola/catalogos", label: "Catálogos globales", icon: Database },
    { href: "/consola/ayuda", label: "Contenido del manual", icon: BookOpen },
    { href: "/consola/bitacora", label: "Bitácora de la consola", icon: ScrollText },
  ] },
];

/** Todas las pantallas del menú con su grupo («» si van sueltas). */
export const TODAS = [...ARRIBA.map((i) => ({ ...i, grupo: "" })), ...GRUPOS.flatMap((g) => g.items.map((i) => ({ ...i, grupo: g.name }))), { ...MANUAL, grupo: "" }];

// Títulos de las páginas que no están en el menú.
export const OTRAS: Record<string, [string, string]> = {
  "/consola/empresas/nueva": ["Nueva empresa", "Clientes"],
  "/consola/empresas/ficha": ["Ficha de la empresa", "Clientes"],
  "/consola/empresas/estado": ["Suspender o reactivar", "Clientes"],
  "/consola/blog/editar": ["Artículo del blog", "Página web"],
  "/consola/legales/editar": ["Versión de un documento legal", "Página web"],
  "/consola/ayuda/editar": ["Ayuda de una pantalla", "Configuración"],
};
