"use client";

import { useEffect, useMemo, useState } from "react";
import { Plug, Plus } from "lucide-react";
import { Alert, Button, DataTable, Field, FiltroSelect, Input, Modal, Select, toast } from "@/components/ui";
import { useUsuarioConsola } from "@/components/consola/sesion";
import { erroresDe, mensajeDe } from "@/lib/api";
import { apiConsola } from "@/lib/consola";
import { usePaginaLocal } from "@/lib/paginas";
import { PasosConector } from "@/modulos/int/pasos";
import { Entorno, EstadoConector, nombreModulo, type Conector } from "@/modulos/int/tipos";

type Proveedor = { code: string; name: string; kind: string; kind_name: string; owner_module: string; scope: "EMPRESA" | "MARCA" | "LOCAL"; instalado: boolean; pasos: string[] };
type Datos = { data: Conector[]; marcas: { id: string; name: string }[]; locales: { id: string; name: string }[]; proveedores: Proveedor[] };
const ESTADOS = [{ value: "ACTIVE", label: "Activo" }, { value: "PENDING", label: "Por configurar" }, { value: "ERROR", label: "En error" }, { value: "DISABLED", label: "Desactivado" }];

/**
 * OPS-03 pestaña «Conectores»: los conectores de la empresa y «Nuevo conector». El conector nace «Por configurar»;
 * la empresa carga sus credenciales y lo activa desde su ficha (Integraciones › Conectores).
 */
export function ConectoresEmpresa({ empresa }: { empresa: string }) {
  const yo = useUsuarioConsola();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const [f, setF] = useState({ search: "", status: "" });
  const cargar = () => apiConsola<Datos>(`/empresas/${empresa}/conectores`).then((r) => { setDatos(r); setError(""); }).catch((e) => setError(mensajeDe(e)));
  useEffect(() => { cargar(); }, [empresa]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = f.search.trim().toLowerCase();
  const vis = (datos?.data ?? []).filter((c) => (!f.status || c.status === f.status)
    && (q.length < 2 || `${c.name} ${c.code} ${c.kind_name} ${c.adapter_name} ${c.brand_name ?? ""} ${c.establishment_name ?? ""}`.toLowerCase().includes(q)));
  const pag = usePaginaLocal(vis, JSON.stringify(f), 25);
  const puede = Boolean(yo.puede["connectors.manage"]);

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-[13px] text-muted">
          Cada proveedor externo (WhatsApp, comprobantes, pagos, correo, mapas…) se usa a través de un conector. Uno nuevo nace «Por configurar»:
          no se conecta a nada hasta que la empresa carga sus credenciales y lo activa desde Integraciones › Conectores. La consola no ve ni carga claves.
        </p>
        {puede && <Button variant="primary" icon={Plus} onClick={() => setNuevo(true)} disabled={!datos}>Nuevo conector</Button>}
      </div>
      <DataTable rowKey={(c) => c.id} rows={pag.filas} pagination={pag.props} loading={!datos && !error} error={error}
        empty={q || f.status ? "Nada con estos filtros." : "La empresa todavía no tiene conectores."}
        search={{ value: f.search, onChange: (v) => setF({ ...f, search: v }), placeholder: "Buscar por nombre, código o proveedor…" }}
        toolbar={<FiltroSelect etiqueta="Estado" todos="todos" ancho={190} value={f.status} onChange={(v) => setF({ ...f, status: v })} options={ESTADOS} />}
        columns={[
          { key: "name", header: "Conector", cardTitle: true, render: (c) => <div><p className="font-semibold text-ink">{c.name}</p><p className="font-mono text-[12px] text-muted">{c.code}</p></div> },
          { key: "kind_name", header: "Tipo", render: (c) => <div><p>{c.kind_name}</p><p className="text-[12px] text-muted">{c.adapter_name}</p></div> },
          { key: "marca", header: "Marca · Local", hideOnMobile: true, render: (c) => [c.brand_name, c.establishment_name].filter(Boolean).join(" · ") || "Empresa" },
          { key: "environment", header: "Entorno", render: (c) => <Entorno e={c.environment} /> },
          { key: "owner_module", header: "Módulo", hideOnMobile: true, render: (c) => <span>{nombreModulo(c.owner_module)}{!c.module_on && <span className="text-[12px] text-warn"> · apagado</span>}</span> },
          { key: "status", header: "Estado", render: (c) => <EstadoConector c={c} /> },
        ]} />
      {nuevo && datos && <NuevoConector empresa={empresa} datos={datos} onClose={() => setNuevo(false)} onCreado={() => { setNuevo(false); cargar(); }} />}
    </section>
  );
}

function NuevoConector({ empresa, datos, onClose, onCreado }: { empresa: string; datos: Datos; onClose: () => void; onCreado: () => void }) {
  const [f, setF] = useState({ provider: "", environment: "PRODUCTION", name: "", brand_id: "", establishment_id: "" });
  const [nombreTocado, setNombreTocado] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const p = datos.proveedores.find((x) => x.code === f.provider);

  // Nombre sugerido: el del proveedor con la marca o el local, y «(prueba)» en el entorno de prueba; se puede cambiar.
  const sugerido = useMemo(() => {
    if (!p) return "";
    const marca = datos.marcas.find((m) => m.id === f.brand_id)?.name;
    const local = datos.locales.find((l) => l.id === f.establishment_id)?.name;
    return [p.name, marca, local].filter(Boolean).join(" · ") + (f.environment === "SANDBOX" ? " (prueba)" : "");
  }, [p, f.brand_id, f.establishment_id, f.environment, datos]);
  const nombre = nombreTocado ? f.name : sugerido;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      const r = await apiConsola<{ code: string }>(`/empresas/${empresa}/conectores`, { method: "POST",
        body: { ...f, name: nombre, brand_id: f.brand_id || null, establishment_id: f.establishment_id || null } });
      toast.ok(`Conector ${r.code} creado «Por configurar»`);
      onCreado();
    } catch (err) {
      setErrores(erroresDe(err));
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  const grupos = [...new Set(datos.proveedores.map((x) => x.kind_name))];
  return (
    <Modal open onClose={onClose} dismissable={!guardando} title="Nuevo conector" size="lg"
      description="Nace «Por configurar»: la empresa carga sus credenciales y lo activa desde su ficha."
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button variant="primary" type="submit" form="f-conector" icon={Plug} loading={guardando}>Crear conector</Button></>}>
      <form id="f-conector" onSubmit={enviar} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Proveedor" required error={errores.provider}>
            <Select value={f.provider} placeholder="Elige el proveedor" onChange={(e) => setF({ ...f, provider: e.target.value })}
              options={grupos.flatMap((g) => datos.proveedores.filter((x) => x.kind_name === g).map((x) => ({ value: x.code, label: `${g} · ${x.name}` })))} />
          </Field>
          <Field label="Entorno" required error={errores.environment}
            hint={f.environment === "SANDBOX" ? "Usa el adaptador falso: responde como el proveedor pero nunca sale a internet." : "Se conecta al proveedor real cuando la empresa lo active."}>
            <Select value={f.environment} onChange={(e) => setF({ ...f, environment: e.target.value })}
              options={[{ value: "PRODUCTION", label: "Producción" }, { value: "SANDBOX", label: "Prueba (sin internet)" }]} />
          </Field>
          <Field label="Marca" error={errores.brand_id} hint={p?.scope === "MARCA" ? "Este proveedor suele ir por marca (un número, una tienda o una cuenta por marca)." : "Vacío: de toda la empresa."}>
            <Select value={f.brand_id} placeholder="Toda la empresa" onChange={(e) => setF({ ...f, brand_id: e.target.value })}
              options={datos.marcas.map((m) => ({ value: m.id, label: m.name }))} />
          </Field>
          <Field label="Local" error={errores.establishment_id} hint={p?.scope === "LOCAL" ? "Este proveedor va por local (por ejemplo, la balanza de un mostrador)." : "Vacío: de todos los locales."}>
            <Select value={f.establishment_id} placeholder="Todos los locales" onChange={(e) => setF({ ...f, establishment_id: e.target.value })}
              options={datos.locales.map((l) => ({ value: l.id, label: l.name }))} />
          </Field>
        </div>
        <Field label="Nombre" required error={errores.name} hint="Lo ve la empresa en su lista de conectores.">
          <Input value={nombre} maxLength={120} onChange={(e) => { setNombreTocado(true); setF({ ...f, name: e.target.value }); }} />
        </Field>
        {p && f.environment === "PRODUCTION" && !p.instalado && (
          <Alert tone="warn">La conexión real con {p.name} todavía no está construida en el sistema: el conector se crea, pero «Probar conexión» avisará que falta y no podrá enviar nada.</Alert>
        )}
        {p && p.pasos.length > 0 && (
          <div className="grid gap-2 rounded-lg border border-line bg-surface-2 p-4">
            <p className="text-[13px] font-semibold text-ink">Cómo dejarlo funcionando</p>
            <PasosConector pasos={p.pasos} />
          </div>
        )}
      </form>
    </Modal>
  );
}
