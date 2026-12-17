"use client";

import { useMemo, useState } from "react";
import { Plug } from "lucide-react";
import { Alert, Button, Field, Input, Modal, Select, toast } from "@/components/ui";
import { erroresDe, mensajeDe } from "@/lib/api";
import { AntesConector, PasosConector, type AntesDeEmpezar } from "@/modulos/int/pasos";

export type ProveedorConector = { code: string; name: string; kind: string; kind_name: string; owner_module: string; scope: "EMPRESA" | "MARCA" | "LOCAL"; instalado: boolean; antes: AntesDeEmpezar; pasos: string[] };
export type OpcionesConector = { marcas: { id: string; name: string }[]; locales: { id: string; name: string }[]; proveedores: ProveedorConector[] };

/**
 * «Nuevo conector»: proveedor, entorno, marca y local opcionales y nombre, con los pasos para dejarlo funcionando.
 * Se usa en Integraciones › Conectores; quien lo usa pasa cómo crearlo.
 */
export function NuevoConector({ datos, crear, onClose, onCreado }: { datos: OpcionesConector; crear: (body: Record<string, string | null>) => Promise<{ id: string; code: string }>; onClose: () => void; onCreado: (r: { id: string; code: string }) => void }) {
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
      const r = await crear({ ...f, name: nombre, brand_id: f.brand_id || null, establishment_id: f.establishment_id || null });
      toast.ok(`Conector ${r.code} creado «Por configurar»`);
      onCreado(r);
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
      description="Nace «Por configurar»: después se cargan sus credenciales y se activa desde su ficha, siguiendo los pasos de abajo."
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
        {p?.antes && (
          <div className="grid gap-2 rounded-lg border border-line bg-surface-2 p-4">
            <p className="text-[13px] font-semibold text-ink">Antes de empezar: lo que se tramita con {p.name}</p>
            <AntesConector antes={p.antes} />
          </div>
        )}
        {p && p.pasos.length > 0 && (
          <div className="grid gap-2 rounded-lg border border-line bg-surface-2 p-4">
            <p className="text-[13px] font-semibold text-ink">Después, en el sistema</p>
            <PasosConector pasos={p.pasos} />
          </div>
        )}
      </form>
    </Modal>
  );
}
