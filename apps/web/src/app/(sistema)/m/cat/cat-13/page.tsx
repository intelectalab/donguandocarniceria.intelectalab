"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowRightLeft, ArrowUp, Plus, Tags } from "lucide-react";
import { Alert, Badge, Button, Checkbox, Cifra, DataTable, Field, FiltroSelect, IconButton, Input, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea, toast, type Column, type Tone } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { kg, numero, porcentaje, soles } from "@/lib/formato";
import { useSesion } from "@/lib/sesion";
import type { CategoriaResumen, ResumenCategorias } from "@/modulos/cat/tipos";

const ESTADOS: Record<string, [string, Tone]> = { ACTIVE: ["Activa", "ok"], INACTIVE: ["Inactiva", "neutral"] };
const PERIODOS = [{ key: "7", label: "7 días" }, { key: "30", label: "30 días" }, { key: "90", label: "90 días" }] as const;

/** CAT-13 Categorías: cómo agrupa la empresa sus productos, con su orden, color, dónde se muestran y cuánto vende cada una. */
export default function Categorias() {
  const { can } = useSesion();
  const puedeEditar = can("cat.product.manage");
  const [dias, setDias] = useState<"7" | "30" | "90">("30");
  const [datos, setDatos] = useState<ResumenCategorias | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [buscar, setBuscar] = useState("");
  const [linea, setLinea] = useState("");
  const [estado, setEstado] = useState("");
  const [visible, setVisible] = useState("");
  const [editar, setEditar] = useState<{ cat: CategoriaResumen | null } | null>(null);
  const [mover, setMover] = useState<CategoriaResumen | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    api<ResumenCategorias>(`/v1/cat/categorias/resumen?dias=${dias}`).then((r) => { if (vigente) { setDatos(r); setError(""); } })
      .catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [dias, version]);
  const cargar = () => setVersion((n) => n + 1);
  const cargando = !datos && !error;
  const cats = useMemo(() => datos?.categorias ?? [], [datos]);

  const filas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return cats.filter((c) => (!linea || c.line === linea) && (!estado || c.status === estado)
      && (!visible || (visible === "POS" ? c.show_pos : visible === "WEB" ? c.show_web : !c.show_pos && !c.show_web))
      && (q.length < 2 || [c.name, c.code, c.linea, c.description ?? ""].some((x) => x.toLowerCase().includes(q))));
  }, [cats, buscar, linea, estado, visible]);
  const filtrado = !!(buscar.trim().length >= 2 || linea || estado || visible);
  const maxVenta = Math.max(1, ...cats.map((c) => Math.abs(c.ventas)));

  async function reordenar(c: CategoriaResumen, dir: -1 | 1) {
    setOcupado(true);
    try {
      await api(`/v1/cat/categorias/${c.id}/orden`, { method: "POST", body: { dir } });
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  }

  async function plantilla() {
    setOcupado(true);
    try {
      const r = await api<{ creadas: number }>("/v1/cat/categorias/plantilla", { method: "POST" });
      toast.ok(r.creadas ? `${r.creadas} categorías creadas` : "Ya tienes todas las categorías de una carnicería");
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  }

  const columnas: Column<CategoriaResumen>[] = [
    { key: "sort_order", header: "#", align: "right", hideOnMobile: true, render: (c) => <span className="tabular-nums text-muted">{c.sort_order ?? "—"}</span> },
    { key: "name", header: "Categoría", cardTitle: true, render: (c) => (
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3 shrink-0 rounded-[3px] border border-line" style={{ background: c.color ?? "var(--line)" }} />
        <span className="font-semibold text-ink">{c.name}</span>
      </span>
    ) },
    { key: "code", header: "Código", hideOnMobile: true, render: (c) => <span className="font-mono text-[12.5px]">{c.code}</span> },
    { key: "linea", header: "Especie o línea", render: (c) => c.linea },
    { key: "productos", header: "Productos", align: "right", render: (c) => <span className="tabular-nums">{numero(c.productos)}</span> },
    { key: "ventas", header: `Ventas ${dias} días`, render: (c) => (
      <span className="flex min-w-[150px] items-center gap-2" title={`${porcentaje(c.participacion, 1)} de las ventas`}>
        <span aria-hidden="true" className="h-2 rounded" style={{ width: `${Math.max(2, Math.round(Math.abs(c.ventas) / maxVenta * 90))}px`, background: c.color ?? "var(--accent)" }} />
        <span className="tabular-nums text-[12.5px]">{soles(c.ventas)}</span>
      </span>
    ) },
    { key: "kg", header: "Kg vendidos", align: "right", hideOnMobile: true, render: (c) => <span className="tabular-nums">{kg(c.kg)}</span> },
    { key: "unidades", header: "Unidades", align: "right", hideOnMobile: true, render: (c) => <span className="tabular-nums">{numero(c.unidades)}</span> },
    { key: "show", header: "Se muestra en", render: (c) => (
      <span className="flex flex-wrap gap-1">
        {c.show_pos && <Badge tone="neutral">Caja</Badge>}
        {c.show_web && <Badge tone="neutral">Web</Badge>}
        {!c.show_pos && !c.show_web && <span className="text-[12px] text-muted">Solo catálogo</span>}
      </span>
    ) },
    { key: "status", header: "Estado", render: (c) => <StatusBadge status={c.status} labels={ESTADOS} /> },
    ...(puedeEditar ? [{ key: "acciones", header: "", align: "right" as const, render: (c: CategoriaResumen) => {
      const i = cats.findIndex((x) => x.id === c.id);
      return (
        <span className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
          <IconButton icon={ArrowUp} label={`Subir ${c.name}`} disabled={ocupado || filtrado || i <= 0} onClick={() => reordenar(c, -1)} />
          <IconButton icon={ArrowDown} label={`Bajar ${c.name}`} disabled={ocupado || filtrado || i >= cats.length - 1} onClick={() => reordenar(c, 1)} />
          {c.productos > 0 && <IconButton icon={ArrowRightLeft} label={`Mover productos de ${c.name}`} onClick={() => setMover(c)} />}
        </span>
      );
    } }] : []),
  ];

  const c = datos?.cifras;
  return (
    <div className="space-y-5">
      <PageHeader description="Cómo agrupa tu empresa sus productos (res, cerdo, pollo, menudencia, embutidos…). Ordenan la caja, el catálogo del pedido y la tienda web, y muestran cuánto vende cada una."
        actions={puedeEditar && <Button variant="primary" icon={Plus} onClick={() => setEditar({ cat: null })}>Nueva categoría</Button>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Categorías activas" icono={Tags} destacada valor={cargando ? undefined : numero(c?.activas)} detalle={c?.inactivas ? `${numero(c.inactivas)} inactivas` : "Ninguna inactiva"} />
        <Cifra titulo="Productos sin categoría" tono={c?.sin_categoria ? "warn" : undefined} valor={cargando ? undefined : numero(c?.sin_categoria)} detalle="No se agrupan en la caja ni en la web" />
        <Cifra titulo={`Ventas ${dias} días`} valor={cargando ? undefined : soles(c?.ventas)} detalle="Comprobantes menos notas de crédito" />
        <Cifra titulo="Categoría que más vende" valor={cargando ? undefined : c?.top?.name ?? "—"} detalle={c?.top ? `${porcentaje(c.top.participacion, 1)} de las ventas` : "Sin ventas en el periodo"} />
      </div>

      {datos && !cats.length && (
        <Alert tone="info">Tu empresa aún no tiene categorías.{puedeEditar && <> <Button size="sm" variant="primary" loading={ocupado} onClick={plantilla}>Crear las de una carnicería</Button></>}</Alert>
      )}
      {filtrado && puedeEditar && <p className="text-[12.5px] text-muted">Para cambiar el orden, quita el buscador y los filtros.</p>}

      <Tabs value={dias} onChange={setDias} tabs={PERIODOS.map((p) => ({ key: p.key, label: p.label }))} />
      <DataTable columns={columnas} rows={filas} rowKey={(x) => x.id} loading={cargando} error={error} onRetry={cargar}
        onRowClick={puedeEditar ? (x) => setEditar({ cat: x }) : undefined}
        empty={filtrado ? "Ninguna categoría con estos filtros." : "Sin categorías."}
        search={{ value: buscar, onChange: setBuscar, placeholder: "Buscar categoría, código o línea…" }}
        toolbar={<>
          <FiltroSelect etiqueta="Línea" todos="todas" ancho={170} value={linea} onChange={setLinea} options={datos?.opciones.lineas ?? []} />
          <FiltroSelect etiqueta="Estado" ancho={150} value={estado} onChange={setEstado} options={[{ value: "ACTIVE", label: "Activas" }, { value: "INACTIVE", label: "Inactivas" }]} />
          <FiltroSelect etiqueta="Se muestra en" todos="todas" ancho={190} value={visible} onChange={setVisible}
            options={[{ value: "POS", label: "Caja" }, { value: "WEB", label: "Tienda web" }, { value: "NINGUNA", label: "Solo catálogo" }]} />
        </>} />

      {editar && datos && <CategoriaForm cat={editar.cat} opciones={datos.opciones} siguiente={(Math.max(0, ...cats.map((x) => x.sort_order ?? 0)) || 0) + 10}
        onClose={() => setEditar(null)} onGuardado={() => { setEditar(null); cargar(); }} />}
      {mover && <MoverProductos origen={mover} destinos={cats.filter((x) => x.status === "ACTIVE" && x.id !== mover.id)}
        onClose={() => setMover(null)} onMovido={() => { setMover(null); cargar(); }} />}
    </div>
  );
}

/** Crear o editar una categoría. */
function CategoriaForm({ cat, opciones, siguiente, onClose, onGuardado }: {
  cat: CategoriaResumen | null; opciones: ResumenCategorias["opciones"]; siguiente: number; onClose: () => void; onGuardado: () => void;
}) {
  const [v, setV] = useState(() => ({
    name: cat?.name ?? "", code: cat?.code ?? "", line: cat?.line ?? "RES", sort_order: String(cat?.sort_order ?? siguiente),
    color: cat?.color ?? opciones.colores[0]?.value ?? "", show_pos: cat?.show_pos ?? true, show_web: cat?.show_web ?? true,
    description: cat?.description ?? "", status: cat?.status ?? "ACTIVE",
  }));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const set = <K extends keyof typeof v>(k: K) => (x: (typeof v)[K]) => setV((y) => ({ ...y, [k]: x }));

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true); setError(""); setErrores({});
    try {
      const body = { ...v, sort_order: v.sort_order === "" ? null : Number(v.sort_order), color: v.color || null };
      await api(cat ? `/v1/cat/categorias/${cat.id}` : "/v1/cat/categorias", { method: cat ? "PUT" : "POST", body });
      toast.ok(cat ? "Categoría guardada" : "Categoría creada");
      onGuardado();
    } catch (err) {
      const porCampo = erroresDe(err);
      setErrores(porCampo);
      if (!Object.keys(porCampo).length) setError(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title={cat ? `Editar categoría ${cat.name}` : "Nueva categoría"}
      footer={<>
        <Button onClick={onClose} disabled={guardando}>Cancelar</Button>
        <Button type="submit" form="f-categoria" variant="primary" loading={guardando}>{cat ? "Guardar" : "Crear categoría"}</Button>
      </>}>
      <form id="f-categoria" onSubmit={guardar} noValidate className="grid gap-4 sm:grid-cols-2">
        {error && <p role="alert" className="rounded-[9px] border border-bad/25 bg-bad-soft px-3 py-2.5 text-[13px] text-bad sm:col-span-2">{error}</p>}
        {cat && cat.productos > 0 && <div className="sm:col-span-2"><Alert tone="info">Tiene {numero(cat.productos)} producto(s) activo(s): para inactivarla o cambiar su línea, primero muévelos a otra categoría.</Alert></div>}
        <Field label="Nombre" required error={errores.name}>
          <Input value={v.name} onChange={(e) => set("name")(e.target.value)} maxLength={80} placeholder="Res, Pollo, Menudencia…" />
        </Field>
        <Field label="Código" required error={errores.code} hint="Ej.: MENUDENCIA">
          <Input value={v.code} onChange={(e) => set("code")(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_"))} maxLength={40} className="font-mono uppercase" />
        </Field>
        <Field label="Especie o línea" required error={errores.line} hint="Define qué tipos de corte se ofrecen a sus productos.">
          <Select value={v.line} onChange={(e) => set("line")(e.target.value)} options={opciones.lineas} />
        </Field>
        <Field label="Orden" error={errores.sort_order} hint="Menor aparece primero.">
          <Input type="number" min={0} step={1} value={v.sort_order} onChange={(e) => set("sort_order")(e.target.value)} />
        </Field>
        <Field label="Color" error={errores.color}>
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="size-5 shrink-0 rounded border border-line" style={{ background: v.color || "var(--line)" }} />
            <Select value={v.color} onChange={(e) => set("color")(e.target.value)} options={opciones.colores} />
          </div>
        </Field>
        <Field label="Estado" required error={errores.status}>
          <Select value={v.status} onChange={(e) => set("status")(e.target.value)} options={[{ value: "ACTIVE", label: "Activa" }, { value: "INACTIVE", label: "Inactiva" }]} />
        </Field>
        <div className="grid gap-2 sm:col-span-2">
          <Checkbox checked={v.show_pos} onChange={set("show_pos")} label="Se muestra en la caja" />
          <Checkbox checked={v.show_web} onChange={set("show_web")} label="Se muestra en la tienda web" />
        </div>
        <Field label="Descripción (tienda web)" error={errores.description} className="sm:col-span-2">
          <Textarea value={v.description} onChange={(e) => set("description")(e.target.value)} maxLength={500} />
        </Field>
      </form>
    </Modal>
  );
}

type ProductoMover = { id: string; code: string; name: string; line: string };

/** Mueve los productos marcados de una categoría a otra activa. */
function MoverProductos({ origen, destinos, onClose, onMovido }: {
  origen: CategoriaResumen; destinos: CategoriaResumen[]; onClose: () => void; onMovido: () => void;
}) {
  const [productos, setProductos] = useState<ProductoMover[] | null>(null);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [destino, setDestino] = useState(destinos[0]?.id ?? "");
  const [buscar, setBuscar] = useState("");
  const [error, setError] = useState("");
  const [moviendo, setMoviendo] = useState(false);

  useEffect(() => {
    let vigente = true;
    api<ProductoMover[]>(`/v1/cat/categorias/${origen.id}/productos`)
      .then((r) => { if (vigente) { setProductos(r); setMarcados(new Set(r.map((p) => p.id))); } })
      .catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [origen.id]);

  const visibles = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (productos ?? []).filter((p) => q.length < 2 || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q));
  }, [productos, buscar]);
  const dest = destinos.find((d) => d.id === destino);

  async function moverlos() {
    setMoviendo(true); setError("");
    try {
      const r = await api<{ movidos: number }>(`/v1/cat/categorias/${origen.id}/mover`, { method: "POST", body: { destino, productos: [...marcados] } });
      toast.ok(`${r.movidos} producto(s) movidos a ${dest?.name ?? "la categoría"}`);
      onMovido();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setMoviendo(false);
    }
  }

  const alternar = (id: string, si: boolean) => setMarcados((s) => { const n = new Set(s); if (si) n.add(id); else n.delete(id); return n; });
  return (
    <Modal open onClose={onClose} dismissable={!moviendo} title={`Mover productos de ${origen.name}`}
      footer={<>
        <Button onClick={onClose} disabled={moviendo}>Cancelar</Button>
        <Button variant="primary" loading={moviendo} disabled={!destino || !marcados.size} onClick={moverlos}>Mover {numero(marcados.size)}</Button>
      </>}>
      <div className="grid gap-4">
        {error && <Alert tone="bad">{error}</Alert>}
        {!destinos.length ? <Alert tone="warn">No hay otra categoría activa a la cual moverlos.</Alert> : (
          <Field label="Mover a" required>
            <Select value={destino} onChange={(e) => setDestino(e.target.value)} options={destinos.map((d) => ({ value: d.id, label: d.name === d.linea ? d.name : `${d.name} · ${d.linea}` }))} />
          </Field>
        )}
        {dest && dest.line !== origen.line && (
          <Alert tone="info">La línea cambia de {origen.linea} a {dest.linea}: solo se mueven si los cortes de sus variantes valen para {dest.linea}.</Alert>
        )}
        <Input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar producto o código…" aria-label="Buscar producto" />
        <div className="flex items-center justify-between text-[12.5px] text-muted">
          <span>{numero(marcados.size)} de {numero(productos?.length ?? 0)} marcados</span>
          <span className="flex gap-3">
            <button type="button" className="font-medium text-accent hover:underline" onClick={() => setMarcados(new Set((productos ?? []).map((p) => p.id)))}>Marcar todos</button>
            <button type="button" className="font-medium text-accent hover:underline" onClick={() => setMarcados(new Set())}>Ninguno</button>
          </span>
        </div>
        <div className="grid max-h-[300px] gap-1.5 overflow-auto rounded-lg border border-line p-3">
          {!productos && !error && <p className="text-[13px] text-muted">Cargando…</p>}
          {productos && !visibles.length && <p className="text-[13px] text-muted">Ningún producto coincide.</p>}
          {visibles.map((p) => (
            <Checkbox key={p.id} checked={marcados.has(p.id)} onChange={(si) => alternar(p.id, si)}
              label={<span>{p.name} <span className="font-mono text-[11.5px] text-muted">{p.code}</span></span>} />
          ))}
        </div>
      </div>
    </Modal>
  );
}
