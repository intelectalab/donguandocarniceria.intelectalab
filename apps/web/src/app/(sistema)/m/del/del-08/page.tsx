"use client";

import { useMemo, useState } from "react";
import { Copy, ExternalLink, Link2 } from "lucide-react";
import { Alert, Button, Cifra, DataTable, FiltroFecha, FiltroSelect, PageHeader, StatusBadge, confirmAction, toast, type Column } from "@/components/ui";
import { api, mensajeDe } from "@/lib/api";
import { fechaHora } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";
import { hoyLima, useDatos, useOpciones } from "@/modulos/del/comunes";
import { PEDIDO } from "@/modulos/del/tipos";

type Pedido = { id: string; number: string; status: string; cliente: string | null; franja: string | null; ruta: { code: string; seq: number } | null };

/**
 * Enlace de seguimiento: la página que ve el cliente (estado, hora estimada y nombre de pila del repartidor,
 * sin datos de otros clientes). Aquí se copia el enlace de cada pedido para enviarlo o revisarlo.
 */
export default function Enlaces() {
  const { can } = useSesion();
  const [dia, setDia] = useState(hoyLima());
  const [local, setLocal] = useState("");
  const [estado, setEstado] = useState("");
  const [buscar, setBuscar] = useState("");
  const op = useOpciones(dia);
  const localId = local || op.datos?.locales[0]?.id || "";
  const { datos, error, cargando } = useDatos<{ pedidos: Pedido[] }>(localId ? `/v1/del/planificador?fecha=${dia}&establishment_id=${localId}` : `/v1/del/planificador?fecha=${dia}`);
  const [enlaces, setEnlaces] = useState<Record<string, { url: string; vence: string }>>({});

  async function obtener(p: Pedido) {
    try {
      const r = await api<{ token: string; expires_at: string }>(`/v1/del/pedidos/${p.id}/enlace`);
      const url = `${window.location.origin}/s/${r.token}`;
      setEnlaces((e) => ({ ...e, [p.id]: { url, vence: r.expires_at } }));
      return url;
    } catch (e) { toast.error(mensajeDe(e)); return null; }
  }

  const todos = useMemo(() => datos?.pedidos ?? [], [datos]);
  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return todos.filter((p) => {
      if (estado && p.status !== estado) return false;
      if (!q) return true;
      return `${p.number} ${p.cliente ?? ""} ${p.franja ?? ""} ${p.ruta?.code ?? ""}`.toLowerCase().includes(q);
    });
  }, [todos, estado, buscar]);
  const pag = usePaginaLocal(filtrados, `${dia}|${localId}|${estado}|${buscar}`, 15);

  const cols: Column<Pedido>[] = [
    {
      key: "pedido",
      header: "Pedido",
      render: (p) => (
        <div>
          <span className="font-semibold text-ink">{p.number}</span>
          <span className="block text-[12px] text-muted">{p.cliente ?? "—"}</span>
        </div>
      ),
    },
    { key: "estado", header: "Estado", render: (p) => <StatusBadge status={p.status} labels={PEDIDO} /> },
    { key: "ruta", header: "Franja / Ruta", render: (p) => <span className="text-[12.5px] text-muted">{p.franja ?? "Sin franja"}{p.ruta ? ` · ${p.ruta.code} (#${p.ruta.seq})` : ""}</span> },
    {
      key: "enlace",
      header: "Enlace de seguimiento",
      render: (p) => {
        const e = enlaces[p.id];
        return e ? (
          <div className="max-w-[260px]">
            <span className="block truncate font-mono text-[11.5px] text-ink">{e.url}</span>
            <span className="block text-[11px] text-muted">Vence {fechaHora(e.vence)}</span>
          </div>
        ) : <span className="text-[12px] text-muted">Sin consultar</span>;
      },
    },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (p) => {
        const e = enlaces[p.id];
        return (
          <div className="flex justify-end gap-1.5">
            {!e ? <Button size="sm" icon={Link2} onClick={() => void obtener(p)}>Ver enlace</Button> : (
              <>
                <Button size="sm" icon={Copy} onClick={async () => { await navigator.clipboard?.writeText(e.url); toast.ok("Enlace copiado."); }}>Copiar</Button>
                <a className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[12px] text-ink hover:bg-surface-2" href={e.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} />Abrir</a>
                {can("del.route.plan") && <Button size="sm" variant="ghost" onClick={async () => {
                  const c = await confirmAction({ title: "Anular el enlace", message: "El cliente ya no podrá abrirlo. Se genera uno nuevo al pedirlo.", danger: true, confirmLabel: "Anular" });
                  if (!c) return;
                  try { await api(`/v1/del/pedidos/${p.id}/enlace/anular`, { method: "POST", body: {} }); setEnlaces((x) => { const y = { ...x }; delete y[p.id]; return y; }); toast.ok("Enlace anulado."); }
                  catch (x) { toast.error(mensajeDe(x)); }
                }}>Anular</Button>}
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader description="Cada pedido tiene un enlace con un código al azar. El cliente ve el estado, la hora estimada y el nombre de pila del repartidor; vence 48 horas después de la entrega." />
      <div className="flex flex-wrap items-end gap-3">
        <FiltroFecha etiqueta="Fecha de entrega" value={dia} onChange={(v) => setDia(v || hoyLima())} />
        {(op.datos?.locales.length ?? 0) > 1 && (
          <FiltroSelect etiqueta="Local" todos="" value={localId} onChange={setLocal}
            options={(op.datos?.locales ?? []).map((l) => ({ value: l.id, label: `${l.code} · ${l.name}` }))} />
        )}
      </div>
      {(error || op.error) && <Alert tone="bad">{error || op.error}</Alert>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cifra titulo="Pedidos del día" valor={String(todos.length)} destacada />
        <Cifra titulo="En ruta" valor={String(todos.filter((p) => p.status === "IN_ROUTE").length)} />
        <Cifra titulo="Entregados" valor={String(todos.filter((p) => p.status === "DELIVERED").length)} tono="ok" />
        <Cifra titulo="Enlaces consultados" valor={String(Object.keys(enlaces).length)} />
      </div>

      <DataTable
        rows={pag.filas}
        rowKey={(p) => p.id}
        columns={cols}
        loading={cargando}
        empty="No hay pedidos de delivery para esta fecha."
        pagination={pag.props}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar pedido, cliente o ruta..." }}
        toolbar={
          <FiltroSelect
            etiqueta="Estado"
            value={estado}
            onChange={setEstado}
            todos="Todos"
            options={Object.entries(PEDIDO).map(([k, [label]]) => ({ value: k, label }))}
          />
        }
      />
    </div>
  );
}
