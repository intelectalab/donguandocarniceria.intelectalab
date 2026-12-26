import Link from "next/link";
import { abrirPreferencias, conAnalitica } from "./Analitica";
import { Logo } from "./Cabecera";
import { useNegocio } from "./Negocio";

const COLUMNAS: { titulo: string; enlaces: [string, string][] }[] = [
  { titulo: "Producto", enlaces: [["Todas las funciones", "/funciones"], ["Pedidos por WhatsApp", "/funciones#pedidos"], ["Mostrador y balanza", "/funciones#mostrador"], ["Reparto con rutas", "/funciones#reparto"],
    ["Almacén y despiece", "/funciones#almacen"], ["Boletas, facturas y caja", "/funciones#facturacion"], ["Planes y precios", "/precios"]] },
  { titulo: "Ayuda", enlaces: [["Videos", "/videos"], ["Preguntas frecuentes", "/preguntas"], ["Blog", "/blog"], ["Agenda una demo", "/contacto"], ["Soporte", "/contacto#soporte"]] },
  { titulo: "Legal", enlaces: [["Términos del servicio", "/terminos"], ["Política de privacidad", "/privacidad"], ["Política de cookies", "/cookies"], ["Cancelación y reembolsos", "/cancelacion"], ["Tus derechos ARCO", "/derechos-arco"]] },
];

const enlace = "block py-1.5 text-[#fff4e6] underline-offset-4 hover:underline";

/** Pie de la página pública: contacto, páginas, documentos legales y el Libro de Reclamaciones, siempre a la vista. */
export function Pie({ conSesion }: { conSesion: boolean }) {
  const n = useNegocio();
  return (
    <footer className="bg-[#2a0912] text-[17px] leading-snug text-[#fff4e6]">
      <div className="mx-auto max-w-[1240px] px-5 pt-14 pb-8 sm:px-7">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <Logo fondo="oscuro" />
            <p className="mt-4 max-w-[24em]">El sistema para vender, repartir y facturar en carnicerías, avícolas y distribuidoras de carne del Perú.</p>
            <address className="mt-5 leading-relaxed not-italic">
              {n.whatsappUrl && <p><a href={n.whatsappUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">WhatsApp: {n.whatsappTexto}</a></p>}
              {n.telefono && <p>Teléfono: {n.telefono}</p>}
              {n.correo_soporte && <p><a href={`mailto:${n.correo_soporte}`} className="[overflow-wrap:anywhere] underline underline-offset-4">{n.correo_soporte}</a></p>}
              {n.horario && <p>{n.horario}</p>}
              {n.direccion && <p>{n.direccion}</p>}
            </address>
          </div>
          {COLUMNAS.map((c) => (
            <nav key={c.titulo} aria-label={c.titulo}>
              <p className="mb-2 text-[18px] font-bold text-gold">{c.titulo}</p>
              {c.enlaces.map(([t, h]) => <Link key={t} href={h} className={enlace}>{t}</Link>)}
              {c.titulo === "Ayuda" && <Link href={conSesion ? "/inicio" : "/login"} className={enlace}>{conSesion ? "Ir a mi sistema" : "Ingresar al sistema"}</Link>}
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-x-10 gap-y-6 border-t border-[#6e1423] pt-7">
          <Link href="/libro-de-reclamaciones" className="flex items-center gap-3.5 rounded-lg bg-[#fffefb] py-3 pr-5 pl-4 leading-tight text-[#1d1d1d]">
            <svg aria-hidden="true" width="44" height="36" viewBox="0 0 44 36" fill="none" stroke="#6E1423" strokeWidth="2.4" strokeLinejoin="round">
              <path d="M22 7C17 3 9 2 2 3v26c7-1 15 0 20 4 5-4 13-5 20-4V3C35 2 27 3 22 7Z" /><path d="M22 7v26M8 11c3 0 6 .5 9 2M8 18c3 0 6 .5 9 2M36 11c-3 0-6 .5-9 2M36 18c-3 0-6 .5-9 2" />
            </svg>
            <span><strong className="text-[18px]">Libro de Reclamaciones</strong><br />Registra un reclamo o una queja</span>
          </Link>
          <p className="min-w-0 flex-[1_1_260px]">Pagas tu plan con tarjeta a través de Mercado Pago. Emitimos comprobante por cada pago.</p>
          {n.redes.length > 0 && (
            <div className="flex flex-wrap gap-x-5 gap-y-1">
              {n.redes.map((r) => <a key={r.nombre} href={r.url} target="_blank" rel="noopener noreferrer" className="py-1.5 underline underline-offset-4">{r.nombre}</a>)}
            </div>
          )}
        </div>

        <div className="mt-7 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-[#6e1423] pt-5 text-[16px] text-[#e3b9c1]">
          <span>© {new Date().getFullYear()} GestionCarnica. {n.razon_social && <>Un producto de {n.razon_social}{n.ruc && <>, RUC {n.ruc}</>}.</>}</span>
          {conAnalitica && <button type="button" onClick={abrirPreferencias} className="cursor-pointer underline underline-offset-4">Preferencias de cookies</button>}
        </div>
      </div>
    </footer>
  );
}
