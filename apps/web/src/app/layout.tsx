import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { SCRIPT_TEMA } from "@/lib/temaMarca";
import { MonitorErroresWeb } from "@/components/MonitorErroresWeb";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const sourceSans = Source_Sans_3({ variable: "--font-source-sans", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "GestionCarnica · Comercial",
  description: "Pedidos, reparto, producción y comprobantes en un solo lugar",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "GestionCarnica",
  },
};

export const viewport: Viewport = {
  themeColor: "#6E1423",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Primero pasa lo guardado con el nombre anterior («aycha…») al nuevo («gc…»), sin perder nada (tema, marca, local,
// aviso de cookies, carrito B2B, filas por página). Luego aplica el tema guardado antes de pintar, para que no parpadee.
const THEME_SCRIPT = `try{var s=localStorage,v=[],i,k,n;for(i=0;i<s.length;i++){k=s.key(i);if(k&&k.indexOf('aycha')===0)v.push(k)}for(i=0;i<v.length;i++){k=v[i];n='gc'+k.slice(5);if(s.getItem(n)===null)s.setItem(n,s.getItem(k));s.removeItem(k)}}catch(e){}try{var t=localStorage.getItem('gc-tema');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${archivo.variable} ${sourceSans.variable} ${jetbrains.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Colores de la marca guardados (solo #RRGGBB, validados en lib/temaMarca). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full">
        <MonitorErroresWeb />
        {children}
      </body>
    </html>
  );
}
