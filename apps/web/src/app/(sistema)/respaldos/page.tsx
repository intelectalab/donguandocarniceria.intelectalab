"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Archive, DatabaseBackup, Download, FileSpreadsheet, History, LifeBuoy, ShieldCheck } from "lucide-react";
import { Alert, Button, Cifra, PageHeader, StatusBadge, buttonClass, toast } from "@/components/ui";
import { api, apiDescargar, mensajeDe } from "@/lib/api";
import { fechaHora, numero } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import { ESTADOS_COPIA, PedirCopia, PedirRestauracion, descargarCopia, tamano, type Copia } from "@/modulos/rsp/comun";

type Resumen = {
  areas: { nombre: string; registros: number }[]; en_curso: Copia | null; lista: Copia | null; ultima_descarga: string | null;
  horas_enlace: number; respaldo_plataforma: string | null; segundo_factor: boolean; puede: { pedir: boolean; aprobar: boolean; restauracion: boolean };
};

/** Exportaciones rápidas en Excel: las mismas de cada pantalla, juntas aquí. Cada una con el acceso que pide su módulo. */
const RAPIDAS = [
  { titulo: "Pedidos", texto: "Los pedidos del periodo con su estado y totales.", ruta: "/v1/ped/pedidos/exportar", archivo: "pedidos.xlsx", modulo: "PED" },
  { titulo: "Cobros", texto: "Los cobros registrados en caja, con su medio de pago.", ruta: "/v1/caj/cobros/exportar", archivo: "cobros.xlsx", modulo: "CAJ" },
  { titulo: "Cuentas por cobrar", texto: "Lo que deben los clientes, por antigüedad.", ruta: "/v1/caj/por-cobrar/exportar", archivo: "cuentas-por-cobrar.xlsx", modulo: "CAJ" },
  { titulo: "Comprobantes", texto: "Boletas y facturas emitidas con su estado ante SUNAT.", ruta: "/v1/fac/comprobantes/exportar", archivo: "comprobantes.xlsx", modulo: "FAC" },
  { titulo: "Clientes", texto: "La cartera de clientes con sus datos de contacto.", ruta: "/v1/cli/clientes/exportar", archivo: "clientes.xlsx", modulo: "CLI", permiso: "cli.customer.export" },
];

/**
 * Respaldos y exportaciones: la copia completa de los datos de la empresa (con aprobación de otra persona), las
 * exportaciones rápidas en Excel y el pedido de restauración a soporte.
 */
export default function Respaldos() {
  const sesion = useSesion();
  const [r, setR] = useState<Resumen | null>(null);
  const [error, setError] = useState("");
  const [pedir, setPedir] = useState(false);
  const [restaurar, setRestaurar] = useState(false);
  const [bajando, setBajando] = useState("");

  const cargar = useCallback(() => {
    api<Resumen>("/v1/rsp/resumen").then((x) => { setR(x); setError(""); }).catch((e) => setError(mensajeDe(e)));
  }, []);
  useEffect(() => cargar(), [cargar]);

  async function exportar(x: (typeof RAPIDAS)[number]) {
    setBajando(x.ruta);
    try {
      await apiDescargar(x.ruta, x.archivo);
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setBajando("");
    }
  }

  const rapidas = RAPIDAS.filter((x) => sesion.puede(x.modulo) && (!x.permiso || sesion.can(x.permiso)));
  const curso = r?.en_curso;
  return (
    <div className="grid gap-5">
      <PageHeader description="Descarga una copia completa de los datos de tu empresa para guardarla en tu propio equipo, exporta en Excel lo que más se usa y, si algo se borró o cambió por error, pide a soporte que restaure los datos."
        actions={<Link href="/respaldos/copias" className={buttonClass("secondary")}><History size={16} /> Copias descargadas</Link>} />
      {error && <Alert tone="bad">{error}</Alert>}

      {r && (
        <>
          {r.respaldo_plataforma && (
            <Alert tone="ok" title="Tus datos están respaldados">El último respaldo de la plataforma se hizo el {fechaHora(r.respaldo_plataforma)}. Igual conviene guardar tu propia copia.</Alert>
          )}
          {!r.ultima_descarga && !r.lista && !curso && (
            <Alert tone="warn" title="Todavía no hay una copia en tu equipo">
              GestionCarnica respalda los datos en sus servidores, pero conviene que la empresa guarde también su propia copia. Pide la copia completa y guárdala en un lugar seguro.
            </Alert>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra titulo="Última copia descargada" valor={r.ultima_descarga ? fechaHora(r.ultima_descarga) : "Ninguna"} icono={Download} destacada tono={r.ultima_descarga ? undefined : "warn"} />
            <Cifra titulo="Copia en curso" valor={curso ? curso.status_name : "Ninguna"} detalle={curso ? `${curso.number} · ${curso.requested_by}` : undefined} icono={Archive} tono={curso?.status === "PENDING_APPROVAL" ? "warn" : undefined} />
            <Cifra titulo="Lista para descargar" valor={r.lista ? r.lista.number : "Ninguna"} detalle={r.lista?.link_expires_at ? `Hasta el ${fechaHora(r.lista.link_expires_at)}` : undefined} icono={DatabaseBackup} tono={r.lista ? "ok" : undefined} />
            <Cifra titulo="El enlace dura" valor={`${r.horas_enlace} horas`} detalle="Luego el archivo se borra del servidor" icono={ShieldCheck} />
          </div>

          <section className="rounded-xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-2xl">
                <h2 className="text-[15px] font-semibold text-ink">Copia completa de los datos</h2>
                <p className="mt-1 text-[13px] text-muted">
                  Un archivo ZIP con un CSV por cada tabla (se abren en Excel), los archivos adjuntos, un resumen y la huella de cada archivo para comprobar que no se alteró.
                  No incluye contraseñas, claves ni sesiones. Como trae datos personales, la aprueba otra persona antes de prepararse.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {r.lista?.puede_descargar && <Button variant="primary" icon={Download} onClick={() => descargarCopia(r.lista!)}>Descargar {r.lista.number} ({tamano(r.lista.size_bytes)})</Button>}
                {r.puede.pedir && !curso && <Button variant={r.lista?.puede_descargar ? "secondary" : "primary"} icon={DatabaseBackup} onClick={() => setPedir(true)}>Pedir copia completa</Button>}
              </div>
            </div>
            {curso && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-bg px-3 py-2.5 text-[13px]">
                <StatusBadge status={curso.status} labels={ESTADOS_COPIA} />
                <span className="text-ink">{curso.number}</span>
                <span className="text-muted">pedida por {curso.requested_by} el {fechaHora(curso.requested_at)}.</span>
                <span className="text-muted">{curso.status === "PENDING_APPROVAL" ? (curso.mia ? "Espera la aprobación de otra persona." : "") : "Te avisamos cuando esté lista."}</span>
                {curso.puede_aprobar && <Link href="/respaldos/copias?estado=PENDING_APPROVAL" className="font-medium text-primary hover:underline">Revisar y aprobar</Link>}
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {r.areas.map((a) => (
                <div key={a.nombre} className="rounded-lg border border-line px-3 py-2">
                  <div className="text-[11.5px] text-muted">{a.nombre}</div>
                  <div className="text-[15px] font-semibold text-ink tabular-nums">{numero(a.registros)}</div>
                </div>
              ))}
            </div>
          </section>

          {rapidas.length > 0 && (
            <section className="grid gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">Exportaciones rápidas</h2>
                <p className="text-[13px] text-muted">En Excel, con los datos de hoy. Para un periodo o filtros, usa el botón Exportar de cada pantalla.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {rapidas.map((x) => (
                  <div key={x.ruta} className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
                    <FileSpreadsheet size={20} className="mt-0.5 shrink-0 text-ok" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold text-ink">{x.titulo}</div>
                      <p className="text-[12.5px] text-muted">{x.texto}</p>
                    </div>
                    <Button size="sm" icon={Download} loading={bajando === x.ruta} disabled={Boolean(bajando)} onClick={() => exportar(x)}>Excel</Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-surface p-5">
            <div className="max-w-2xl">
              <h2 className="text-[15px] font-semibold text-ink">Restaurar datos</h2>
              <p className="mt-1 text-[13px] text-muted">
                Si algo se borró o se cambió por error, soporte puede devolver los datos a como estaban en una fecha. Lo revisa contigo antes de tocar nada,
                porque lo que se registró después podría perderse.
              </p>
            </div>
            {r.puede.restauracion
              ? <Button icon={LifeBuoy} onClick={() => setRestaurar(true)}>Pedir una restauración</Button>
              : <p className="text-[12.5px] text-muted">Pídela a quien administra el sistema.</p>}
          </section>
        </>
      )}
      {!r && !error && <div className="h-40 animate-pulse rounded-xl bg-surface" />}

      {pedir && r && <PedirCopia segundoFactor={r.segundo_factor} horas={r.horas_enlace} onClose={() => setPedir(false)} onListo={() => { setPedir(false); cargar(); }} />}
      {restaurar && <PedirRestauracion onClose={() => setRestaurar(false)} onListo={() => setRestaurar(false)} />}
    </div>
  );
}
