import AppShell from "@/components/layout/AppShell";
import { RegistrarApp } from "@/components/layout/RegistrarApp";
import { SesionProvider } from "@/lib/sesion";

// Todas las pantallas del sistema: requieren sesión (proxy.ts) y cargan /me una vez.
export default function SistemaLayout({ children }: LayoutProps<"/">) {
  return (
    <SesionProvider>
      <RegistrarApp />
      <AppShell>{children}</AppShell>
    </SesionProvider>
  );
}
