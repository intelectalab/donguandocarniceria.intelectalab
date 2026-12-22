"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Copy, Download, PlugZap, RefreshCw, Unplug } from "lucide-react";
import { Alert, Badge, Button, Cifra, DataTable, Field, FiltroSelect, Input, Modal, PageHeader, Textarea, toast, type Column, type Tone } from "@/components/ui";
import { api, erroresDe, mensajeDe } from "@/lib/api";
import { fechaHora, numero, soles } from "@/lib/formato";
import { usePaginaLocal } from "@/lib/paginas";
import { useSesion } from "@/lib/sesion";

type Opcion = { value: string; label: string };
type Tienda = {
  id: string; name: string; url: string; marca: string; status: string; estado_tienda: string;
  conexion: "SIN_CONECTAR" | "PRUEBA" | "SIN_CLAVES" | "DESCONECTADA" | "CON_ERROR" | "CONECTADA"; conexion_nombre: string; prueba: boolean;
  ultima_respuesta: string | null; ultimo_error: string | null; webhook_url: string | null; webhook_con_clave: boolean; webhook_ultimo: string | null;
  ultima_revision: string | null; pedidos: number; pedidos_hoy: number; sync_orders: boolean;
};
type Recibido = {
  id: string; tienda: string; store_id: string; pedido: string; received_at: string; llego_por: string; woo_status: string | null; en_la_tienda: string;
  status: string; estado: string; repetidos: number; error: string | null; cliente: string; total: number;
};
type Pantalla = {
  tiendas: Tienda[];
  cifras: { tiendas: number; conectadas: number; con_error: number; hoy: number; por_procesar: number; con_error_pedidos: number };
  ultimos: Recibido[];
  estados: Opcion[];
};
type Conectada = { productos: number; moneda: string | null; webhook_url: string; webhook_secret: string | null; mensaje: string };

const TONO: Record<Tienda["conexion"], Tone> = { CONECTADA: "ok", PRUEBA: "info", SIN_CONECTAR: "warn", SIN_CLAVES: "warn", DESCONECTADA: "neutral", CON_ERROR: "bad" };
const TONO_PEDIDO: Record<string, Tone> = { PROCESSED: "ok", RECEIVED: "info", ERROR: "bad", IGNORED: "neutral" };

async function copiar(texto: string, que = "Copiado") {
  try {
    await navigator.clipboard.writeText(texto);
    toast.ok(que);
  } catch {
    toast.info(texto);
  }
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <section className="grid content-start gap-3"><h2 className="text-[15px] font-semibold text-ink">{titulo}</h2>{children}</section>;
}

/**
 * WEB-09 Conexión con las tiendas: conectar cada tienda WooCommerce con su API REST. Los pedidos llegan al instante por
 * webhook y una revisión cada 10 minutos recoge los que se pierdan; se envían stock, precios y productos nuevos, y se trae
 * el catálogo para vincularlo por SKU.
 */
export default function ConexionTiendas() {
  const { can } = useSesion();
  const puede = can("web.store.manage");
  const puedeTraer = puede || can("web.sync.run");
  const puedeCatalogo = puede || can("web.mapping.manage");
  const [datos, setDatos] = useState<Pantalla | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [conectar, setConectar] = useState<Tienda | null>(null);
  const [resultado, setResultado] = useState<{ tienda: string; r: Conectada } | null>(null);
  const [desconectar, setDesconectar] = useState<Tienda | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [buscarT, setBuscarT] = useState("");
  const [conexionT, setConexionT] = useState("");
  const [buscarP, setBuscarP] = useState("");
  const [tiendaP, setTiendaP] = useState("");
  const [estadoP, setEstadoP] = useState("");

  useEffect(() => {
    let vigente = true;
    api<Pantalla>("/v1/web/conexiones").then((r) => { if (vigente) { setDatos(r); setError(""); } }).catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [version]);
  const cargar = useCallback(() => setVersion((n) => n + 1), []);
  const cargando = !datos && !error;

  const tiendas = useMemo(() => {
    const q = buscarT.trim().toLowerCase();
    return (datos?.tiendas ?? []).filter((t) => (!conexionT || t.conexion === conexionT) && (q.length < 2 || [t.name, t.url, t.marca].some((x) => x.toLowerCase().includes(q))));
  }, [datos, buscarT, conexionT]);
  const pedidos = useMemo(() => {
    const q = buscarP.trim().toLowerCase();
    return (datos?.ultimos ?? []).filter((p) => (!tiendaP || p.store_id === tiendaP) && (!estadoP || p.status === estadoP)
      && (q.length < 2 || [p.pedido, p.cliente, p.tienda].some((x) => x.toLowerCase().includes(q))));
  }, [datos, buscarP, tiendaP, estadoP]);
  const pagT = usePaginaLocal(tiendas, `${buscarT}|${conexionT}`, 10);
  const pagP = usePaginaLocal(pedidos, `${buscarP}|${tiendaP}|${estadoP}`, 10);

  async function traer(t: Tienda, que: "pedidos" | "productos") {
    setOcupado(t.id + que);
    try {
      if (que === "pedidos") {
        const r = await api<{ pedidos: number; fallidos: number; detalle: string }>(`/v1/web/conexiones/${t.id}/pedidos`, { method: "POST" });
        (r.fallidos ? toast.error : toast.ok)(`${t.name}: ${r.detalle || `${r.pedidos} pedido(s) nuevos`}`);
      } else {
        const r = await api<{ productos: number; vinculados: number; por_vincular: number; sin_sku: number }>(`/v1/web/conexiones/${t.id}/productos`, { method: "POST" });
        const texto = `${numero(r.productos)} productos de la tienda: ${numero(r.vinculados)} vinculados por SKU, ${numero(r.por_vincular)} por vincular en Productos y mapeos${r.sin_sku ? `, ${numero(r.sin_sku)} sin SKU` : ""}`;
        (r.por_vincular || r.sin_sku ? toast.info : toast.ok)(texto);
      }
      cargar();
    } catch (e) {
      toast.error(mensajeDe(e));
    } finally {
      setOcupado(null);
    }
  }

  const colTiendas: Column<Tienda>[] = [
    { key: "name", header: "Tienda", cardTitle: true, render: (t) => <div><p className="font-semibold text-ink">{t.name}</p><p className="text-[12px] text-muted">{t.url}</p></div> },
    { key: "marca", header: "Marca", hideOnMobile: true, render: (t) => <span className="text-[12.5px]">{t.marca}</span> },
    { key: "conexion", header: "Conexión", render: (t) => (
      <div className="grid gap-0.5">
        <span><Badge tone={TONO[t.conexion]}>{t.conexion_nombre}</Badge></span>
        {t.ultimo_error ? <span className="max-w-[260px] text-[11.5px] text-bad">{t.ultimo_error}</span>
          : t.ultima_respuesta ? <span className="text-[11.5px] text-muted">Última respuesta {fechaHora(t.ultima_respuesta)}</span> : null}
        {t.status !== "ACTIVE" && <span className="text-[11.5px] text-muted">Tienda: {t.estado_tienda}</span>}
      </div>
    ) },
    { key: "webhook", header: "Webhook", hideOnMobile: true, render: (t) => t.webhook_url ? (
      <div className="grid gap-0.5">
        <span>{t.webhook_con_clave ? <Badge tone="ok">Con clave</Badge> : <Badge tone="warn">Sin clave</Badge>}</span>
        <span className="text-[11.5px] text-muted">{t.webhook_ultimo ? `Último aviso ${fechaHora(t.webhook_ultimo)}` : "Sin avisos aún"}</span>
      </div>
    ) : <span className="text-muted">—</span> },
    { key: "ultima_revision", header: "Última revisión de pedidos", hideOnMobile: true, render: (t) => <span className="text-[12.5px]">{t.ultima_revision ? fechaHora(t.ultima_revision) : "—"}</span> },
    { key: "pedidos", header: "Pedidos recibidos", align: "right", render: (t) => <span className="tabular-nums">{numero(t.pedidos)}{t.pedidos_hoy > 0 && <span className="text-[11.5px] text-muted"> · {numero(t.pedidos_hoy)} hoy</span>}</span> },
    { key: "acciones", header: "", align: "right", render: (t) => {
      const conectada = ["CONECTADA", "PRUEBA", "CON_ERROR"].includes(t.conexion);
      return (
        <span className="flex flex-wrap justify-end gap-1.5">
          {conectada && puedeTraer && <Button size="sm" icon={RefreshCw} loading={ocupado === t.id + "pedidos"} onClick={() => traer(t, "pedidos")}>Traer pedidos</Button>}
          {conectada && puedeCatalogo && <Button size="sm" icon={Download} loading={ocupado === t.id + "productos"} onClick={() => traer(t, "productos")}>Traer productos</Button>}
          {puede && <Button size="sm" variant={conectada ? "secondary" : "primary"} icon={PlugZap} onClick={() => setConectar(t)}>{conectada ? "Datos" : "Conectar"}</Button>}
          {conectada && puede && <Button size="sm" variant="danger" icon={Unplug} onClick={() => setDesconectar(t)}>Desconectar</Button>}
        </span>
      );
    } },
  ];

  const colPedidos: Column<Recibido>[] = [
    { key: "received_at", header: "Recibido", render: (p) => <span className="text-[12.5px] whitespace-nowrap">{fechaHora(p.received_at)}</span> },
    { key: "tienda", header: "Tienda", render: (p) => <span className="text-[12.5px]">{p.tienda}</span> },
    { key: "pedido", header: "Pedido", cardTitle: true, render: (p) => <div><p className="font-semibold text-ink">#{p.pedido}</p><p className="text-[11.5px] text-muted">{p.cliente} · {soles(p.total)}</p></div> },
    { key: "llego_por", header: "Llegó por", hideOnMobile: true, render: (p) => <span className="text-[12.5px]">{p.llego_por}{p.repetidos > 0 && <span className="text-muted"> (+{p.repetidos} avisos repetidos)</span>}</span> },
    { key: "en_la_tienda", header: "En la tienda", render: (p) => <span className="text-[12.5px]">{p.en_la_tienda}</span> },
    { key: "estado", header: "Estado", render: (p) => (
      <div className="grid gap-0.5"><span><Badge tone={TONO_PEDIDO[p.status] ?? "neutral"}>{p.status === "PROCESSED" ? "En la bandeja" : p.estado}</Badge></span>
        {p.error && <span className="text-[11.5px] text-bad">{p.error}</span>}</div>
    ) },
  ];

  const c = datos?.cifras;
  return (
    <div className="space-y-6">
      <PageHeader description="Conecta cada tienda WooCommerce con su API REST. Los pedidos llegan al instante por webhook, y una consulta de respaldo recoge los que se pierdan (cada cuánto corre se ve en Sincronización). Se envían a la tienda el stock, los precios y los productos nuevos, y se trae el catálogo para vincularlo por SKU." />
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Tiendas" icono={PlugZap} destacada valor={cargando ? undefined : numero(c?.tiendas)} detalle="Creadas en Tiendas" />
        <Cifra titulo="Conectadas" tono={c && c.tiendas && !c.conectadas ? "warn" : c?.con_error ? "bad" : undefined} valor={cargando ? undefined : numero(c?.conectadas)}
          detalle={c?.con_error ? `${numero(c.con_error)} con error` : "Con la API REST o de prueba"} />
        <Cifra titulo="Pedidos recibidos hoy" valor={cargando ? undefined : numero(c?.hoy)} detalle="Por webhook o revisión" />
        <Cifra titulo="Por procesar" tono={c?.con_error_pedidos ? "bad" : undefined} valor={cargando ? undefined : numero(c?.por_procesar)}
          detalle={c?.con_error_pedidos ? `${numero(c.con_error_pedidos)} con error en la bandeja` : "Esperan la bandeja de pedidos web"} />
      </div>

      {datos && !datos.tiendas.length && (
        <Alert tone="info">Primero crea tus tiendas en <Link href="/m/web/web-01" className="font-semibold underline">Tiendas</Link> (marca, lista de precios web y almacenes).</Alert>
      )}

      <Seccion titulo="Tiendas">
        <DataTable columns={colTiendas} rows={pagT.filas} pagination={pagT.props} rowKey={(t) => t.id} loading={cargando}
          empty={datos?.tiendas.length ? "Ninguna tienda con estos filtros." : "Sin tiendas."}
          search={{ value: buscarT, onChange: setBuscarT, placeholder: "Buscar tienda, dirección o marca…" }}
          toolbar={<FiltroSelect etiqueta="Conexión" todos="todas" ancho={190} value={conexionT} onChange={setConexionT} options={datos?.estados ?? []} />} />
      </Seccion>

      <Seccion titulo="Últimos pedidos recibidos">
        <DataTable columns={colPedidos} rows={pagP.filas} pagination={pagP.props} rowKey={(p) => p.id} loading={cargando}
          empty={datos?.ultimos.length ? "Ningún pedido con estos filtros." : "Todavía no llegó ningún pedido de las tiendas."}
          search={{ value: buscarP, onChange: setBuscarP, placeholder: "Buscar pedido, cliente o tienda…" }}
          toolbar={<>
            <FiltroSelect etiqueta="Tienda" todos="todas" ancho={200} value={tiendaP} onChange={setTiendaP} options={(datos?.tiendas ?? []).map((t) => ({ value: t.id, label: t.name }))} />
            <FiltroSelect etiqueta="Estado" ancho={170} value={estadoP} onChange={setEstadoP}
              options={[{ value: "RECEIVED", label: "Por procesar" }, { value: "PROCESSED", label: "En la bandeja" }, { value: "ERROR", label: "Con error" }, { value: "IGNORED", label: "Ignorados" }]} />
          </>} />
        <p className="text-[12.5px] text-muted">Cada pedido pasa por la <Link href="/m/web/web-04" className="font-semibold text-accent hover:underline">bandeja de pedidos web</Link> con sus reglas: cliente, dirección, SKU, precios y pago.</p>
      </Seccion>

      <Seccion titulo="Cómo conectar una tienda WooCommerce">
        <ol className="grid list-decimal gap-2 rounded-xl border border-line bg-surface p-4 pl-9 text-[13px] text-ink shadow-card">
          <li>En WordPress: WooCommerce → Ajustes → Avanzado → API REST → «Añadir clave». Permisos: Lectura/Escritura. Copia la consumer key (ck_…) y el consumer secret (cs_…).</li>
          <li>Aquí: «Conectar», pega las dos claves. GestionCarnica prueba la conexión antes de guardarlas y te da la dirección del webhook y su clave secreta.</li>
          <li>En WordPress: WooCommerce → Ajustes → Avanzado → Webhooks → «Añadir webhook» dos veces: tema «Pedido creado» y «Pedido actualizado», estado Activo, la dirección y la clave secreta que te dimos, versión de la API WP REST v3.</li>
          <li>«Traer productos» vincula por SKU los productos de la tienda con tus variantes; lo que no coincida queda en <Link href="/m/web/web-02" className="font-semibold text-accent hover:underline">Productos y mapeos</Link> para vincularlo a mano.</li>
        </ol>
      </Seccion>

      {conectar && <Conectar tienda={conectar} onClose={() => setConectar(null)} onConectada={(r) => { setResultado({ tienda: conectar.name, r }); setConectar(null); cargar(); }} />}
      {resultado && (
        <Modal open onClose={() => setResultado(null)} title={`${resultado.tienda} conectada`} size="lg"
          footer={<Button variant="primary" onClick={() => setResultado(null)}>Listo</Button>}>
          <div className="grid gap-4">
            <Alert tone="ok">{resultado.r.mensaje}</Alert>
            <p className="text-[13.5px]">Crea en WooCommerce los webhooks «Pedido creado» y «Pedido actualizado» con estos datos:</p>
            <div className="grid gap-1.5">
              <p className="text-[12.5px] font-semibold text-muted">Dirección de entrega</p>
              <div className="flex items-start gap-2"><code className="flex-1 rounded-lg bg-surface-2 p-3 font-mono text-[12.5px] break-all text-ink">{resultado.r.webhook_url}</code>
                <Button size="sm" icon={Copy} onClick={() => copiar(resultado.r.webhook_url, "Dirección copiada")}>Copiar</Button></div>
            </div>
            {resultado.r.webhook_secret ? (
              <div className="grid gap-1.5">
                <p className="text-[12.5px] font-semibold text-muted">Clave secreta (cópiala ahora: no se vuelve a mostrar)</p>
                <div className="flex items-start gap-2"><code className="flex-1 rounded-lg bg-surface-2 p-3 font-mono text-[12.5px] break-all text-ink">{resultado.r.webhook_secret}</code>
                  <Button size="sm" icon={Copy} onClick={() => copiar(resultado.r.webhook_secret ?? "", "Clave copiada")}>Copiar</Button></div>
              </div>
            ) : <p className="text-[12.5px] text-muted">La clave secreta de los webhooks no cambió: usa la que ya tienes en WooCommerce.</p>}
          </div>
        </Modal>
      )}
      {desconectar && <Desconectar tienda={desconectar} onClose={() => setDesconectar(null)} onListo={() => { setDesconectar(null); cargar(); }} />}
    </div>
  );
}

function Conectar({ tienda, onClose, onConectada }: { tienda: Tienda; onClose: () => void; onConectada: (r: Conectada) => void }) {
  const yaConectada = ["CONECTADA", "CON_ERROR", "PRUEBA"].includes(tienda.conexion);
  const [v, setV] = useState({ url: tienda.url, consumer_key: "", consumer_secret: "", webhook_secret: "" });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof v) => (x: string) => setV((y) => ({ ...y, [k]: x }));

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true); setError(""); setErrores({});
    try {
      const body = Object.fromEntries(Object.entries(v).filter(([, x]) => x.trim() !== "").map(([k, x]) => [k, x.trim()]));
      onConectada(await api<Conectada>(`/v1/web/conexiones/${tienda.id}`, { method: "POST", body }));
    } catch (err) {
      const porCampo = erroresDe(err);
      setErrores(porCampo);
      if (!Object.keys(porCampo).length) setError(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!guardando} title={`Conectar ${tienda.name}`}
      footer={<><Button onClick={onClose} disabled={guardando}>Cancelar</Button><Button type="submit" form="f-conexion" variant="primary" loading={guardando}>Probar y guardar</Button></>}>
      <form id="f-conexion" onSubmit={guardar} noValidate className="grid gap-4">
        {error && <Alert tone="bad">{error}</Alert>}
        {tienda.webhook_url && (
          <Alert tone="info">
            <span className="grid gap-1"><b>Dirección del webhook</b><code className="font-mono text-[12px] break-all">{tienda.webhook_url}</code>
              {yaConectada && <span className="text-[12px]">Deja las claves vacías para conservar las que ya están guardadas.</span>}</span>
          </Alert>
        )}
        {tienda.prueba && <Alert tone="info">Esta tienda usa el conector de prueba: no sale a internet y responde con los datos de la demostración.</Alert>}
        <Field label="Dirección de la tienda" required error={errores.url} hint="Con https. La tienda debe estar publicada en internet.">
          <Input value={v.url} onChange={(e) => set("url")(e.target.value)} placeholder="https://www.mitienda.pe" maxLength={80} />
        </Field>
        <Field label="Consumer key" required={!yaConectada} error={errores.consumer_key}>
          <Input value={v.consumer_key} onChange={(e) => set("consumer_key")(e.target.value)} placeholder="ck_…" autoComplete="off" spellCheck={false} className="font-mono" />
        </Field>
        <Field label="Consumer secret" required={!yaConectada} error={errores.consumer_secret} hint="Se guardan cifradas y nunca vuelven a mostrarse.">
          <Input type="password" value={v.consumer_secret} onChange={(e) => set("consumer_secret")(e.target.value)} placeholder="cs_…" autoComplete="new-password" spellCheck={false} className="font-mono" />
        </Field>
        <Field label="Clave secreta de los webhooks (opcional)" error={errores.webhook_secret} hint="Si la dejas vacía, GestionCarnica genera una y te la muestra una sola vez.">
          <Input type="password" value={v.webhook_secret} onChange={(e) => set("webhook_secret")(e.target.value)} autoComplete="new-password" spellCheck={false} />
        </Field>
      </form>
    </Modal>
  );
}

function Desconectar({ tienda, onClose, onListo }: { tienda: Tienda; onClose: () => void; onListo: () => void }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function confirmar() {
    setEnviando(true); setError("");
    try {
      await api(`/v1/web/conexiones/${tienda.id}/desconectar`, { method: "POST", body: { motivo } });
      toast.ok(`${tienda.name} desconectada`);
      onListo();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal open onClose={onClose} dismissable={!enviando} title={`Desconectar ${tienda.name}`}
      footer={<><Button onClick={onClose} disabled={enviando}>Cancelar</Button><Button variant="danger" loading={enviando} disabled={motivo.trim().length < 10} onClick={confirmar}>Desconectar</Button></>}>
      <div className="grid gap-4">
        <Alert tone="warn">Los pedidos dejan de entrar y el stock deja de enviarse hasta que la conectes de nuevo. Las claves guardadas se revocan.</Alert>
        {error && <Alert tone="bad">{error}</Alert>}
        <Field label="Motivo" required hint="Al menos 10 caracteres; queda en el historial de la tienda.">
          <Textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} />
        </Field>
      </div>
    </Modal>
  );
}
