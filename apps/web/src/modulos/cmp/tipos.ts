import type { Etiquetas, Num } from "@/modulos/canales/comunes";

// CMP · etiquetas con los valores de la base (CHECK de 2026_11_24_000200_cmp_campanas).
export const ESTADO_CAMPANA: Etiquetas = { DRAFT: ["Borrador", "neutral"], PENDING_APPROVAL: ["Por aprobar", "warn"], APPROVED: ["Aprobada", "info"], SENT: ["Enviada", "ok"], CANCELLED: ["Cancelada", "neutral"] };
export const ESTADO_DESTINATARIO: Etiquetas = { QUEUED: ["En cola", "neutral"], CONTROL: ["Grupo de control", "info"], SKIPPED_CONSENT: ["Sin consentimiento", "neutral"], SKIPPED_FREQUENCY: ["Tope semanal", "neutral"],
  SKIPPED_NO_EMAIL: ["Sin correo", "neutral"], SKIPPED_SUPPRESSED: ["En la lista de supresión", "neutral"],
  SENT: ["Enviado", "info"], DELIVERED: ["Entregado", "info"], READ: ["Leído", "ok"], REPLIED: ["Respondió", "ok"], FAILED: ["Falló", "bad"] };
export const CANAL_CAMPANA: Record<string, string> = { WHATSAPP: "WhatsApp", EMAIL: "Correo" };
export const MOTIVO_SUPRESION: Etiquetas = { HARD_BOUNCE: ["Rebote duro", "bad"], SOFT_BOUNCE: ["Rebotes blandos", "warn"], COMPLAINT: ["Queja", "bad"], UNSUBSCRIBE: ["Baja", "neutral"], MANUAL: ["Agregado a mano", "neutral"] };
export const ESTADO_SEGMENTO: Etiquetas = { ACTIVE: ["Activo", "ok"], ARCHIVED: ["Archivado", "neutral"] };
export const ESTADO_CUPON: Etiquetas = { ACTIVE: ["Activo", "ok"], PAUSED: ["Pausado", "warn"], EXPIRED: ["Vencido", "neutral"] };
export const MOVIMIENTO: Etiquetas = { EARN: ["Ganó", "ok"], REDEEM: ["Canjeó", "info"], EXPIRE: ["Venció", "neutral"], REVERSAL: ["Reverso", "bad"], ADJUST: ["Ajuste", "warn"], REFERRAL_BONUS: ["Bono por referido", "ok"] };
export const ESTADO_REFERIDO: Etiquetas = { PENDING: ["Pendiente", "warn"], QUALIFIED: ["En curso", "info"], REWARDED: ["Premiado", "ok"], REJECTED: ["Rechazado", "neutral"] };
export const FUENTE_CONSENTIMIENTO: Record<string, string> = { FIRST_ORDER: "Primer pedido", KEYWORD: "Palabra de baja", MANUAL: "Registro manual", WEB: "Tienda web", PORTAL: "Portal", IMPORT: "Importación" };
export const CANAL_PEDIDO: Record<string, string> = { WHATSAPP: "WhatsApp", FACEBOOK: "Facebook", INSTAGRAM: "Instagram", TIKTOK: "TikTok", WEB: "Tienda web", COUNTER: "Mostrador", PHONE: "Teléfono", B2B: "Empresas" };

export type Opciones = {
  brands: { id: string; name: string }[]; zones: { id: string; name: string }[]; products: { id: string; name: string; brand_id: string; line: string }[]; lines: string[];
  channels: { id: string; brand_id: string; display_name: string; number: string; status: string }[];
  templates: { id: string; brand_id: string; channel_id: string; name: string; body: string; provider_status: string; category: string }[];
  email_templates: { id: string; brand_id: string; code: string; name: string; subject: string; preheader: string | null; text_body: string }[];
  /** Marcas con conector de correo activo («*» = uno para toda la empresa). */
  email_brands: string[]; channel_kinds: Record<string, string>; suppression_reasons: Record<string, string>;
  segments: { id: string; code: string; name: string; brand_id: string | null; member_count: number; consent_count: number }[];
  coupons: { id: string; code: string; brand_id: string | null; discount_type: string; value: string; valid_from: string; valid_to: string; campaign_id: string | null }[];
  objectives: Record<string, string>; rfm: Record<string, string>; tags: { tag: string; customers: number }[]; discount_types: Record<string, string>; order_channels: string[];
  params: { rate: number; fee: number; email_rate: number; threshold: number; control_pct: number; window_days: number; max_per_week: number; inactive_days: number; refresh_hours: number; optout_keywords: string[] };
  can: Record<string, boolean>; today: string; me: string;
};

export type Reglas = {
  brands?: string[]; last_purchase_days?: { min?: number | null; max?: number | null }; inactive?: boolean; never_bought?: boolean; rebuy_product?: string; rebuy_due?: boolean;
  products?: string[]; lines?: string[]; zones?: string[]; channels?: string[]; min_avg_ticket?: number | null; min_orders?: number | null; rfm?: string[]; b2b?: "ONLY" | "EXCLUDE" | ""; customer_types?: string[]; tags?: string[];
};

export type Segmento = { id: string; code: string; name: string; brand_id: string | null; brand_name?: string | null; segment_type: string; rules: Reglas; refresh_hours: number;
  member_count: number; consent_count: number; status: string; last_refreshed_at: string | null; description: string; campaigns?: number; created_name?: string | null };

export type Resultados = { channel?: string; clicked?: number; failed?: number; sent: number; delivered: number; read: number; replied: number; optouts: number; orders: number; paid_orders: number; by_coupon: number; collected: number;
  discounts: number; message_cost: number; total_cost: number; roi: number | null; buy_rate: number | null; control_rate: number | null; lift: number | null; control: number;
  window_end: string | null; redemptions: number; cost_per_order: number | null; optout_rate: number | null };

export type Campana = { id: string; code: string; name: string; brand_id: string; brand_name: string; segment_id: string; segment_code: string; segment_name: string; channel: string; channel_id: string | null;
  template_id: string | null; email_template_id: string | null; email_template_name?: string | null; email_subject?: string | null; connector_name?: string | null; objective: string; coupon_id: string | null; coupon_code: string | null; scheduled_at: string | null; attribution_window_days: number; control_group_pct: Num;
  status: string; created_by_user: string; approved_by: string | null; approved_at: string | null; sent_at: string | null; cancel_reason: string | null; target_count: number | null;
  control_count: number | null; excluded_consent_count: number | null; excluded_frequency_count: number | null; effective_count: number | null; unit_cost: Num; estimated_cost: Num;
  estimated_discount: Num; estimated_at: string | null; actual_cost: Num; history: { at: string; to: string; user: string; reason?: string }[]; results?: Resultados;
  orders?: number; collected?: number; roi?: number | null; total_cost?: number };

/** Retorno: cuánto se ganó, neto, por cada sol gastado en la campaña. */
export const roiTexto = (roi: number | null | undefined) => (roi == null ? "—" : `S/ ${roi.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} por sol`);

// CMP-14/15 · constructor de plantillas de correo (RN-CMP-23 a 25).
export const ESTADO_PLANTILLA_CORREO: Etiquetas = { DRAFT: ["Borrador", "warn"], ACTIVE: ["Activa", "ok"], ARCHIVED: ["Archivada", "neutral"] };
export type EstiloCorreo = { color: string; fondo: string };
export type Alineacion = "left" | "center" | "right";
export type BloqueCorreo =
  | { tipo: "titulo"; texto: string; tamano: "grande" | "chico"; alineacion: Alineacion }
  | { tipo: "texto"; texto: string; alineacion: Alineacion }
  | { tipo: "imagen"; imagen_id: string; alt: string; ancho: 100 | 75 | 50; enlace: string | null }
  | { tipo: "boton"; texto: string; enlace: string; alineacion: Alineacion }
  | { tipo: "cupon"; texto: string }
  | { tipo: "separador" }
  | { tipo: "espacio"; alto: number };
export type DocCorreo = { estilo: EstiloCorreo; bloques: BloqueCorreo[] };
export type ImagenCorreo = { id: string; brand_id: string; name: string; width: number; height: number; size_bytes: number; url: string; created_at: string };
export type PlantillaCorreo = { id: string; code: string; name: string; subject: string; preheader: string | null; status: string; brand_id: string; brand_name: string;
  created_name?: string | null; created_at: string; updated_at: string | null; campaigns: number };
export type FichaPlantillaCorreo = Omit<PlantillaCorreo, "campaigns"> & { blocks: DocCorreo; html: string; text_body: string; has_connector: boolean;
  campaigns: { id: string; code: string; name: string; status: string }[] };
export type OpcionesConstructor = { brands: { id: string; name: string; estilo: EstiloCorreo }[]; types: Record<string, string>; variables: Record<string, string>; statuses: Record<string, string> };

/* ------------------------------------------------------------ automatizaciones (CMP-16 a 18) */

export const ESTADO_AUTOMATIZACION: Etiquetas = { DRAFT: ["Borrador", "warn"], ACTIVE: ["Activa", "ok"], PAUSED: ["Pausada", "neutral"], ARCHIVED: ["Archivada", "neutral"] };
export const ESTADO_EN_FLUJO: Etiquetas = { WAITING: ["En el flujo", "info"], DONE: ["Terminó", "ok"], STOPPED: ["Salió", "neutral"] };
export const MOTIVO_SALIDA: Record<string, string> = { CONDITION_NOT_MET: "No cumplió la condición", ARCHIVED: "Se archivó el flujo" };
export const TONO_RESULTADO: Record<string, Etiquetas[string][1]> = {
  MET: "ok", NOT_MET: "neutral", DONE: "ok", SENT: "ok", DELIVERED: "ok", READ: "ok", FAILED: "bad",
  SKIPPED_CONSENT: "warn", SKIPPED_FREQUENCY: "warn", SKIPPED_NO_CHANNEL: "warn", SKIPPED_NO_EMAIL: "warn", SKIPPED_SUPPRESSED: "warn",
};
export type CanalPaso = "AUTO" | "WHATSAPP" | "EMAIL";
export type PasoFlujo =
  | { tipo: "esperar"; horas: number }
  | { tipo: "condicion"; regla: string; segmento_id?: string | null; etiqueta?: string | null; si_no?: "salir" | "saltar"; ir_al_paso?: number | null }
  | { tipo: "enviar"; canal: CanalPaso; texto: string | null; plantilla_whatsapp_id: string | null; plantilla_correo_id: string | null }
  | { tipo: "tarea"; nota: string; vence_horas: number; asignar: "responsable" | "usuario"; usuario_id: string | null }
  | { tipo: "etiqueta"; etiqueta: string }
  | { tipo: "segmento"; segmento_id: string | null }
  | { tipo: "fin" };
export type Automatizacion = {
  id: string; code: string; name: string; status: string; trigger_event: string; trigger_label: string; brand_id: string; brand_name: string;
  steps_count: number; entered: number; inside: number; sent: number; cost: number; activated_at: string | null; updated_at: string | null;
};
export type FichaAutomatizacion = {
  id: string; code: string; name: string; status: string; trigger_event: string; brand_id: string; brand_name: string; reentry_days: number; steps: PasoFlujo[];
  activated_at: string | null; updated_at: string | null; history: { status: string; at: string; by_name?: string; note?: string }[];
  per_step: Record<string, Record<string, number>>; runs: Record<string, number>;
};
export type OpcionesFlujo = {
  brands: { id: string; name: string }[]; triggers: { value: string; label: string; hint: string }[]; step_types: Record<string, string>;
  conditions: Record<string, string>; if_not: Record<"salir" | "saltar", string>; tags: { tag: string; customers: number }[]; channels: Record<CanalPaso, string>; assign: Record<string, string>; results: Record<string, string>; statuses: Record<string, string>;
  email_templates: { id: string; code: string; name: string; brand_id: string; status: string }[];
  whatsapp_templates: { id: string; name: string; category: string; brand_id: string | null; provider_status: string; body: string }[];
  segments: { id: string; code: string; name: string; brand_id: string | null; segment_type: string }[]; users: { id: string; name: string }[];
  variables: Record<string, string>; max_per_week: number;
};
export type AccionFlujo = { run_id: string; step_index: number; step_type: string; channel: string | null; status: string; detail: string | null; cost: number | string; created_at: string };
export type ClienteEnFlujo = {
  id: string; customer_id: string; full_name: string; status: string; step_index: number; next_at: string | null; stop_reason: string | null;
  entered_at: string; finished_at: string | null; event_name: string; actions: AccionFlujo[];
};
