import { notFound } from "next/navigation";
import DemoMetaWhatsApp from "./DemoMetaWhatsApp";

// Pantalla temporal para la revisión de Meta: cerrada para todos. El código se guarda por si Meta pide otra
// revisión; para abrirla, poner DEMO_META=1 en el entorno del servidor web y reiniciarlo.
export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.DEMO_META !== "1") notFound();
  return <DemoMetaWhatsApp />;
}
