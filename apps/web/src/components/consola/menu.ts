// Menú de la consola de Intelectalab: lo usan el armazón (barra lateral y cabecera) y el manual de la consola.
import {
  Activity, AlarmClock, BarChart3, BookOpen, Bug, Building2, CircleHelp, CreditCard, Database, DatabaseBackup, Inbox, KeyRound, Layers, LifeBuoy, Megaphone, Newspaper, NotebookPen, PackagePlus, Scale, ReceiptText, ScrollText, Settings2, Siren, Store, Users, Wallet, Wrench, type LucideIcon,
} from "lucide-react";

export type Item = { href: string; label: string; icon: LucideIcon };

// Menú de la consola por grupos, como el del sistema.
export const GRUPOS: { name: string; items: Item[] }[] = [
  { name: "Clientes", items: [
    { href: "/consola/metricas", label: "Métricas del negocio", icon: BarChart3 },
    { href: "/consola/empresas", label: "Empresas", icon: Building2 },
    { href: "/consola/suscripciones", label: "Suscripciones", icon: CreditCard },
    { href: "/consola/registros", label: "Registros y demos", icon: Inbox },
    { href: "/consola/tickets", label: "Bandeja de tickets", icon: LifeBuoy },
    { href: "/consola/reclamaciones", label: "Libro de Reclamaciones", icon: NotebookPen },
    { href: "/consola/accesos", label: "Accesos de soporte", icon: KeyRound },
  ] },
  { name: "Cobranza", items: [
    { href: "/consola/facturacion", label: "Facturación del SaaS", icon: ReceiptText },
    { href: "/consola/cobros", label: "Cobros y conciliación", icon: Wallet },
    { href: "/consola/mora", label: "Mora", icon: AlarmClock },
  ] },
  { name: "Operación", items: [
    { href: "/consola/salud", label: "Salud de componentes", icon: Activity },
    { href: "/consola/incidentes", label: "Incidentes", icon: Siren },
    { href: "/consola/errores", label: "Errores", icon: Bug },
    { href: "/consola/anuncios", label: "Anuncios", icon: Megaphone },
    { href: "/consola/blog", label: "Blog de la página", icon: Newspaper },
    { href: "/consola/legales", label: "Documentos legales", icon: Scale },
    { href: "/consola/ayuda", label: "Contenido del manual", icon: BookOpen },
    { href: "/consola/manual", label: "Manual de la consola", icon: CircleHelp },
  ] },
  { name: "Producto", items: [
    { href: "/consola/planes", label: "Catálogo de planes", icon: Layers },
    { href: "/consola/complementos", label: "Complementos", icon: PackagePlus },
    { href: "/consola/catalogos", label: "Catálogos globales", icon: Database },
  ] },
  { name: "Plataforma", items: [
    { href: "/consola/usuarios", label: "Usuarios de plataforma", icon: Users },
    { href: "/consola/negocio", label: "Datos del negocio", icon: Store },
    { href: "/consola/parametros", label: "Parámetros de plataforma", icon: Settings2 },
    { href: "/consola/respaldos", label: "Respaldos de la plataforma", icon: DatabaseBackup },
    { href: "/consola/mantenimiento", label: "Mantenimiento", icon: Wrench },
    { href: "/consola/bitacora", label: "Bitácora de la consola", icon: ScrollText },
  ] },
];

// Títulos de las páginas que no están en el menú.
export const OTRAS: Record<string, [string, string]> = {
  "/consola/empresas/nueva": ["Nueva empresa", "Clientes"],
  "/consola/empresas/ficha": ["Ficha de la empresa", "Clientes"],
  "/consola/empresas/estado": ["Suspender o reactivar", "Clientes"],
  "/consola/blog/editar": ["Artículo del blog", "Operación"],
  "/consola/legales/editar": ["Versión de un documento legal", "Operación"],
  "/consola/ayuda/editar": ["Ayuda de una pantalla", "Operación"],
};
