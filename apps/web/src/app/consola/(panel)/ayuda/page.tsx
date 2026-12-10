"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, FilePen, FileQuestion, TriangleAlert } from "lucide-react";
import { Alert, Badge, Cifra, DataTable, FiltroSelect, PageHeader, StatusBadge, type Column } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { fechaHora, numero } from "@/lib/formato";
import { MODULOS } from "@/lib/modulos";
import { useOrdenLocal, usePaginaLocal } from "@/lib/paginas";
import { normalizar } from "@/modulos/ayu/manual";
import { ESTADOS_AYUDA, TIPOS_AYUDA, catalogoDelManual, type ItemManual, type MetaEdicion } from "@/modulos/ayu/consola";

/**
 * Contenido del manual: lo que ve cada empresa en «Manual y autoayuda». El texto del sistema viene con cada versión;
 * lo que se edita aquí manda sobre él y llega a todas las empresas al instante.
 */
export default function ContenidoDelManual() {
  const router = useRouter();
  const yo = useUsuarioConsola();
  const [ediciones, setEdiciones] = useState<MetaEdicion[] | null>(null);
  const [error, setError] = useState("");
  const [buscar, setBuscar] = useState("");
  const [f, setF] = useState({ modulo: "", estado: "", tipo: "" });

  useEffect(() => {
    apiConsola<{ ediciones: MetaEdicion[] }>("/ayuda").then((r) => setEdiciones(r.ediciones)).catch((e) => setError(mensajeDe(e)));
  }, []);

  const catalogo = useMemo(() => (ediciones ? catalogoDelManual(ediciones) : []), [ediciones]);
  const pantallas = catalogo.filter((x) => x.tipo === "SCREEN");
  const conAyuda = pantallas.filter((x) => x.estado !== "SIN").length;
  const cuenta = (e: string) => catalogo.filter((x) => x.estado === e).length;

  const filtradas = useMemo(() => {
    const ps = normalizar(buscar).split(/\s+/).filter(Boolean);
    return catalogo.filter((x) => (!f.modulo || x.modulo === f.modulo) && (!f.estado || x.estado === f.estado) && (!f.tipo || x.tipo === f.tipo)
      && ps.every((p) => normalizar(`${x.nombre} ${x.moduloNombre} ${x.edicion?.por ?? ""} ${x.edicion?.motivo ?? ""}`).includes(p)));
  }, [catalogo, buscar, f]);
  const ord = useOrdenLocal(filtradas, { nombre: (x) => x.nombre, modulo: (x) => x.moduloNombre, estado: (x) => ESTADOS_AYUDA[x.estado][0], actualizado: (x) => x.edicion?.actualizado ?? "" });
  const pag = usePaginaLocal(ord.filas, JSON.stringify([buscar, f]));
  const hayFiltro = Boolean(buscar || f.modulo || f.estado || f.tipo);

  const columnas: Column<ItemManual>[] = [
    { key: "nombre", sortable: true, header: "Ayuda de", cardTitle: true, render: (x) => (
      <span className="grid">
        <span className="font-medium text-ink">{x.nombre}</span>
        <span className="text-[12px] text-muted">{TIPOS_AYUDA[x.tipo]}</span>
      </span>
    ) },
    { key: "modulo", sortable: true, header: "Módulo", render: (x) => x.moduloNombre },
    { key: "estado", sortable: true, header: "Estado", render: (x) => <StatusBadge status={x.estado} labels={ESTADOS_AYUDA} /> },
    { key: "actualizado", sortable: true, header: "Última edición", render: (x) => (x.edicion ? (
      <span className="grid">
        <span className="whitespace-nowrap">{fechaHora(x.edicion.actualizado)}</span>
        <span className="text-[12px] text-muted">{x.edicion.por} · versión {x.edicion.version}</span>
      </span>
    ) : <span className="text-muted">—</span>) },
  ];

  return (
    <div className="grid gap-5">
      <PageHeader description="Lo que cada empresa lee en «Manual y autoayuda» y en el PDF del manual. El texto del sistema llega con cada versión; lo que escribas aquí manda sobre él y se ve al instante en todas las empresas." />

      {!yo.puede["help.manage"] && <Alert tone="info">Puedes ver el contenido. Editarlo lo hacen soporte nivel 2, ingeniería y administración de plataforma.</Alert>}
      {cuenta("CAMBIO") > 0 && (
        <Alert tone="warn" title="El texto del sistema cambió después de editarlo">
          {cuenta("CAMBIO") === 1 ? "Una ayuda editada aquí tiene" : `${cuenta("CAMBIO")} ayudas editadas aquí tienen`} un texto del sistema más nuevo. Revísalas: puede que tu versión ya no esté al día con la pantalla.
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Pantallas con ayuda" icono={BookOpen} destacada valor={ediciones ? `${numero(conAyuda)} de ${numero(pantallas.length)}` : "…"}
          detalle={pantallas.length ? `${Math.round((conAyuda / pantallas.length) * 100)} % del sistema` : undefined} />
        <Cifra titulo="Editadas en la consola" icono={FilePen} valor={ediciones ? numero(cuenta("EDITADA") + cuenta("CAMBIO")) : "…"} detalle="Mandan sobre el texto del sistema" />
        <Cifra titulo="Sin ayuda todavía" icono={FileQuestion} valor={ediciones ? numero(pantallas.filter((x) => x.estado === "SIN").length) : "…"} detalle="Pantallas sin texto" tono="warn" />
        <Cifra titulo="El sistema cambió" icono={TriangleAlert} valor={ediciones ? numero(cuenta("CAMBIO")) : "…"} detalle="Editadas con un texto del sistema más nuevo"
          tono={cuenta("CAMBIO") ? "warn" : undefined} />
      </div>

      <DataTable {...ord.orden} columns={columnas} rows={pag.filas} rowKey={(x) => x.clave} pagination={pag.props} loading={!ediciones && !error} error={error}
        onRowClick={(x) => router.push(`/consola/ayuda/editar?clave=${encodeURIComponent(x.clave)}`)}
        empty={hayFiltro ? "Nada coincide con la búsqueda o los filtros." : "No hay pantallas."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pantalla, módulo o persona…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Módulo" ancho={190} value={f.modulo} onChange={(v) => setF({ ...f, modulo: v })} options={MODULOS.map((m) => ({ value: m.code, label: m.name }))} />
          <FiltroSelect etiqueta="Estado" ancho={190} value={f.estado} onChange={(v) => setF({ ...f, estado: v })}
            options={Object.entries(ESTADOS_AYUDA).map(([k, [l]]) => ({ value: k, label: l }))} />
          <FiltroSelect etiqueta="Tipo" ancho={170} value={f.tipo} onChange={(v) => setF({ ...f, tipo: v })} options={Object.entries(TIPOS_AYUDA).map(([k, l]) => ({ value: k, label: l }))} />
          {hayFiltro && <Badge tone="info">{numero(filtradas.length)} de {numero(catalogo.length)}</Badge>}
        </>} />
    </div>
  );
}
