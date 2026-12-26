"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, FileText, RefreshCw, Send, Settings2 } from "lucide-react";
import { Alert, Badge, Button, Field, Input, PageHeader, Select, Tabs, Textarea, toast } from "@/components/ui";

type Tab = "mensajes" | "plantillas";

type MetaResponse = {
  ok: boolean;
  status?: number;
  endpoint?: string;
  data?: Record<string, unknown>;
  error?: string;
  at?: string;
};

type PlantillaMeta = {
  id: string;
  name: string;
  status: string;
  category: string;
  language: string;
};

const STORE_KEY = "gc_meta_demo_cfg_v1";

const ESTADO_PLANTILLA: Record<string, [string, "ok" | "warn" | "bad" | "neutral"]> = {
  APPROVED: ["Aprobada", "ok"],
  PENDING: ["En revisión", "warn"],
  REJECTED: ["Rechazada", "bad"],
  PAUSED: ["Pausada", "neutral"],
};

export default function DemoMetaWhatsApp() {
  const [tab, setTab] = useState<Tab>("mensajes");
  const [mostrarConfig, setMostrarConfig] = useState(true);
  const [verToken, setVerToken] = useState(false);

  const [phoneNumberId, setPhoneNumberId] = useState("1148182165047233");
  const [wabaId, setWabaId] = useState("2098867617344260");
  const [accessToken, setAccessToken] = useState("");

  // Video 1: Envío de mensaje
  const [to, setTo] = useState("51974549976");
  const [mode, setMode] = useState<"template" | "text">("template");
  const [templateName, setTemplateName] = useState("hello_world");
  const [templateLang, setTemplateLang] = useState("en_US");
  const [freeText, setFreeText] = useState("Hola, este es un mensaje de confirmación de pedido enviado desde GestionCarnica.");
  const [enviando, setEnviando] = useState(false);
  const [respEnvio, setRespEnvio] = useState<MetaResponse | null>(null);

  // Video 2: Plantillas
  const [tplName, setTplName] = useState("confirmacion_pedido");
  const [tplCategory, setTplCategory] = useState("UTILITY");
  const [tplLang, setTplLang] = useState("es");
  const [tplBody, setTplBody] = useState("Hola {{1}}, su pedido {{2}} fue confirmado y sale a reparto el {{3}}. Gracias por su compra.");
  const [tplExamples, setTplExamples] = useState("Maria, P-10428, 20/12");
  const [creandoTpl, setCreandoTpl] = useState(false);
  const [respTpl, setRespTpl] = useState<MetaResponse | null>(null);
  const [listando, setListando] = useState(false);
  const [plantillas, setPlantillas] = useState<PlantillaMeta[]>([]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { phoneNumberId?: string; wabaId?: string; accessToken?: string };
      if (saved.phoneNumberId) setPhoneNumberId(saved.phoneNumberId);
      if (saved.wabaId) setWabaId(saved.wabaId);
      if (saved.accessToken) {
        setAccessToken(saved.accessToken);
        setMostrarConfig(false);
      }
    } catch {
      // ignore
    }
  }, []);

  function guardarEnSesion() {
    if (!accessToken.trim()) {
      toast.error("Pega primero el ACCESS_TOKEN de Meta.");
      return;
    }
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ phoneNumberId: phoneNumberId.trim(), wabaId: wabaId.trim(), accessToken: accessToken.trim() }));
    } catch {
      // ignore
    }
    setMostrarConfig(false);
    toast.ok("Credenciales listas en esta pestaña (ocultas para grabar).");
  }

  async function enviarMensaje() {
    if (!accessToken.trim()) {
      setMostrarConfig(true);
      toast.error("Primero ingresa el ACCESS_TOKEN en Configuración.");
      return;
    }
    setEnviando(true);
    setRespEnvio(null);
    try {
      const res = await fetch("/m/crm/demo-meta/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          accessToken,
          phoneNumberId,
          to,
          mode,
          templateName,
          templateLang,
          text: freeText,
        }),
      });
      const json = (await res.json()) as MetaResponse;
      const at = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      setRespEnvio({ ...json, at });
      if (json.ok) toast.ok("Mensaje enviado por la API de WhatsApp.");
      else toast.error(json.error || "Meta devolvió un error. Revisa la respuesta.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al enviar.");
    } finally {
      setEnviando(false);
    }
  }

  async function crearPlantilla() {
    if (!accessToken.trim()) {
      setMostrarConfig(true);
      toast.error("Primero ingresa el ACCESS_TOKEN en Configuración.");
      return;
    }
    setCreandoTpl(true);
    setRespTpl(null);
    try {
      const examples = tplExamples.split(",").map((x) => x.trim()).filter(Boolean);
      const res = await fetch("/m/crm/demo-meta/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_template",
          accessToken,
          wabaId,
          name: tplName,
          category: tplCategory,
          language: tplLang,
          bodyText: tplBody,
          examples,
        }),
      });
      const json = (await res.json()) as MetaResponse;
      const at = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      setRespTpl({ ...json, at });
      if (json.ok) {
        toast.ok("Plantilla enviada a aprobación en Meta.");
        void cargarPlantillas();
      } else {
        toast.error(json.error || "Meta devolvió un error. Revisa la respuesta.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al crear plantilla.");
    } finally {
      setCreandoTpl(false);
    }
  }

  async function cargarPlantillas() {
    if (!accessToken.trim()) return;
    setListando(true);
    try {
      const res = await fetch("/m/crm/demo-meta/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "list_templates", accessToken, wabaId }),
      });
      const json = (await res.json()) as MetaResponse;
      const list = (json.data?.data as PlantillaMeta[] | undefined) ?? [];
      setPlantillas(list);
    } finally {
      setListando(false);
    }
  }

  const wamid = (respEnvio?.data?.messages as { id?: string }[] | undefined)?.[0]?.id;
  const tplId = respTpl?.data?.id as string | undefined;
  const tplStatus = respTpl?.data?.status as string | undefined;

  return (
    <div className="mx-auto max-w-[960px] space-y-5">
      <PageHeader
        description="GestionCarnica · Intelectalab — Integración oficial con WhatsApp Business Platform (Graph API v26.0)."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={accessToken ? "ok" : "warn"}>
              {accessToken ? "Conectado · +1 (555) 633-4627 · v26.0" : "Sin token configurado"}
            </Badge>
            <Button size="sm" variant="ghost" icon={Settings2} onClick={() => setMostrarConfig((v) => !v)}>
              {mostrarConfig ? "Ocultar credenciales" : "Credenciales"}
            </Button>
          </div>
        }
      />

      {mostrarConfig && (
        <section className="rounded-xl border border-line bg-surface p-4 shadow-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-ink">Credenciales de conexión (solo en esta pestaña, no se guardan en BD)</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="PHONE_NUMBER_ID" required>
              <Input className="font-mono" value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} />
            </Field>
            <Field label="WABA_ID" required>
              <Input className="font-mono" value={wabaId} onChange={(e) => setWabaId(e.target.value)} />
            </Field>
          </div>
          <Field label="ACCESS_TOKEN (Meta)" required>
            <div className="flex gap-2">
              <Input
                type={verToken ? "text" : "password"}
                className="font-mono"
                placeholder="EAA..."
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
              />
              <Button variant="ghost" icon={verToken ? EyeOff : Eye} onClick={() => setVerToken((v) => !v)}>
                {verToken ? "Ocultar" : "Ver"}
              </Button>
            </div>
          </Field>
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={guardarEnSesion}>
              Listo, ocultar credenciales para grabar
            </Button>
          </div>
        </section>
      )}

      <Tabs
        value={tab}
        onChange={(v) => {
          setTab(v);
          if (v === "plantillas" && accessToken && plantillas.length === 0) void cargarPlantillas();
        }}
        tabs={[
          { key: "mensajes", label: "Envío de mensajes WhatsApp" },
          { key: "plantillas", label: "Plantillas de mensaje" },
        ]}
      />

      {tab === "mensajes" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-line bg-surface p-5 shadow-card space-y-4">
            <div>
              <h3 className="text-[15px] font-semibold text-ink">Enviar mensaje de WhatsApp</h3>
              <p className="text-[13.5px] text-muted">Remitente: +1 (555) 633-4627 · Phone ID {phoneNumberId}</p>
            </div>

            <Field label="Número de destino (con código de país)" required hint="Ejemplo: 51974549976">
              <Input
                className="font-mono text-[15px]"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="51974549976"
              />
            </Field>

            <Field label="Tipo de envío">
              <Select
                value={mode}
                onChange={(e) => setMode(e.target.value as "template" | "text")}
                options={[
                  { value: "template", label: "Plantilla aprobada (hello_world)" },
                  { value: "text", label: "Mensaje de texto libre" },
                ]}
              />
            </Field>

            {mode === "template" ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Plantilla">
                  <Input className="font-mono" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
                </Field>
                <Field label="Idioma">
                  <Input className="font-mono" value={templateLang} onChange={(e) => setTemplateLang(e.target.value)} />
                </Field>
              </div>
            ) : (
              <Field label="Mensaje">
                <Textarea rows={3} value={freeText} onChange={(e) => setFreeText(e.target.value)} />
              </Field>
            )}

            <Button className="w-full" variant="primary" icon={Send} loading={enviando} onClick={() => void enviarMensaje()}>
              Enviar mensaje por WhatsApp
            </Button>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5 shadow-card space-y-3">
            <h3 className="text-[15px] font-semibold text-ink">Respuesta de la API de Meta</h3>
            {!respEnvio ? (
              <p className="py-10 text-center text-[13px] text-muted">Presiona «Enviar mensaje por WhatsApp» para ver la confirmación y respuesta de Meta.</p>
            ) : (
              <>
                {respEnvio.ok ? (
                  <Alert tone="ok" title={`Mensaje enviado correctamente (HTTP ${respEnvio.status}) · ${respEnvio.at}`}>
                    {wamid && (
                      <span className="block break-all font-mono text-[13.5px]">
                        ID del mensaje: <b>{wamid}</b>
                      </span>
                    )}
                  </Alert>
                ) : (
                  <Alert tone="bad" title={`Error al enviar (HTTP ${respEnvio.status ?? "—"})`}>
                    {respEnvio.error ?? "Meta rechazó la solicitud. Revisa el detalle inferior."}
                  </Alert>
                )}
                {respEnvio.endpoint && (
                  <p className="break-all font-mono text-[13px] text-muted">POST {respEnvio.endpoint}</p>
                )}
                <pre className="max-h-[300px] overflow-auto rounded-lg border border-line bg-surface-2 p-3 font-mono text-[13.5px] text-ink">
                  {JSON.stringify(respEnvio.data ?? respEnvio, null, 2)}
                </pre>
              </>
            )}
          </section>
        </div>
      )}

      {tab === "plantillas" && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-line bg-surface p-5 shadow-card space-y-3">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">Nueva plantilla de mensaje</h3>
                <p className="text-[13.5px] text-muted">Cuenta WABA {wabaId} · Envío directo a aprobación de Meta</p>
              </div>

              <Field label="Nombre de la plantilla" required hint="Solo minúsculas, números y guiones bajos.">
                <Input className="font-mono" value={tplName} onChange={(e) => setTplName(e.target.value)} />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Categoría">
                  <Select
                    value={tplCategory}
                    onChange={(e) => setTplCategory(e.target.value)}
                    options={[
                      { value: "UTILITY", label: "Utilidad (UTILITY)" },
                      { value: "AUTHENTICATION", label: "Autenticación" },
                      { value: "MARKETING", label: "Marketing" },
                    ]}
                  />
                </Field>
                <Field label="Idioma">
                  <Select
                    value={tplLang}
                    onChange={(e) => setTplLang(e.target.value)}
                    options={[
                      { value: "es", label: "Español (es)" },
                      { value: "es_PE", label: "Español Perú (es_PE)" },
                      { value: "en_US", label: "Inglés (en_US)" },
                    ]}
                  />
                </Field>
              </div>

              <Field label="Cuerpo del mensaje" required hint="Usa {{1}}, {{2}}, {{3}} para las variables.">
                <Textarea rows={3} value={tplBody} onChange={(e) => setTplBody(e.target.value)} />
              </Field>

              <Field label="Ejemplos de variables (separados por coma)" hint="Requerido por Meta cuando el texto tiene variables.">
                <Input value={tplExamples} onChange={(e) => setTplExamples(e.target.value)} placeholder="Maria, P-10428, 20/12" />
              </Field>

              <Button className="w-full" variant="primary" icon={FileText} loading={creandoTpl} onClick={() => void crearPlantilla()}>
                Crear plantilla y enviar a aprobación
              </Button>
            </section>

            <section className="rounded-xl border border-line bg-surface p-5 shadow-card space-y-3">
              <h3 className="text-[15px] font-semibold text-ink">Respuesta de la API de Meta</h3>
              {!respTpl ? (
                <p className="py-10 text-center text-[13px] text-muted">Completa la plantilla y presiona «Crear plantilla» para ver el identificador devuelto por Meta.</p>
              ) : (
                <>
                  {respTpl.ok ? (
                    <Alert tone="ok" title={`Plantilla creada en Meta (HTTP ${respTpl.status}) · ${respTpl.at}`}>
                      <span className="flex flex-wrap items-center gap-2 font-mono text-[13.5px]">
                        <CheckCircle2 size={14} /> ID: <b>{tplId ?? "—"}</b> · Estado: <b>{tplStatus ?? "PENDING"}</b>
                      </span>
                    </Alert>
                  ) : (
                    <Alert tone="bad" title={`Error al crear plantilla (HTTP ${respTpl.status ?? "—"})`}>
                      {respTpl.error ?? "Meta rechazó la solicitud. Revisa el detalle inferior."}
                    </Alert>
                  )}
                  {respTpl.endpoint && (
                    <p className="break-all font-mono text-[13px] text-muted">POST {respTpl.endpoint}</p>
                  )}
                  <pre className="max-h-[280px] overflow-auto rounded-lg border border-line bg-surface-2 p-3 font-mono text-[13.5px] text-ink">
                    {JSON.stringify(respTpl.data ?? respTpl, null, 2)}
                  </pre>
                </>
              )}
            </section>
          </div>

          <section className="rounded-xl border border-line bg-surface p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-ink">Plantillas registradas en la cuenta ({plantillas.length})</h3>
              <Button size="sm" variant="secondary" icon={RefreshCw} loading={listando} onClick={() => void cargarPlantillas()}>
                Actualizar lista
              </Button>
            </div>
            {!plantillas.length ? (
              <p className="text-[13px] text-muted">Pulsa «Actualizar lista» para consultar las plantillas actuales en Meta.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-line text-[13px] uppercase text-muted">
                      <th className="py-2 pr-3">Nombre</th>
                      <th className="py-2 pr-3">ID de Meta</th>
                      <th className="py-2 pr-3">Categoría</th>
                      <th className="py-2 pr-3">Idioma</th>
                      <th className="py-2">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {plantillas.map((p) => {
                      const [lbl, tono] = ESTADO_PLANTILLA[p.status] ?? [p.status, "neutral"];
                      return (
                        <tr key={p.id}>
                          <td className="py-2 pr-3 font-mono font-medium text-ink">{p.name}</td>
                          <td className="py-2 pr-3 font-mono text-[13.5px] text-muted">{p.id}</td>
                          <td className="py-2 pr-3">{p.category}</td>
                          <td className="py-2 pr-3 font-mono">{p.language}</td>
                          <td className="py-2"><Badge tone={tono}>{lbl}</Badge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
