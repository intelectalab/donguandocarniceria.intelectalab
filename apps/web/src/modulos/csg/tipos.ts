import type { Etiquetas, Num } from "@/modulos/canales/comunes";

// CSG · etiquetas con los valores de la base (CHECK de 2026_11_24_000300_csg_consignacion).
export const ESTADO_PUNTO: Etiquetas = { PROSPECT: ["Prospecto", "info"], ACTIVE: ["Activo", "ok"], SUSPENDED: ["Suspendido", "warn"], CLOSED: ["Cerrado", "neutral"] };
export const ESTADO_CONTRATO: Etiquetas = { DRAFT: ["Borrador", "neutral"], ACTIVE: ["Vigente", "ok"], EXPIRED: ["Vencido", "neutral"], TERMINATED: ["Terminado", "bad"] };
export const COMPENSACION: Record<string, string> = { COMMISSION: "Comisión sobre la venta", MARGIN: "Margen (precio al punto)" };
export const TIPO_EQUIPO: Record<string, string> = { FREEZER: "Congeladora", COOLER: "Conservadora", DISPLAY: "Exhibidora", SHELF: "Anaquel", OTHER: "Otro" };
export const ESTADO_EQUIPO: Etiquetas = { LOANED: ["Prestado", "info"], RETURNED: ["Devuelto", "ok"], WRITTEN_OFF: ["De baja", "bad"] };
export const ESTADO_ENTREGA: Etiquetas = { DRAFT: ["Borrador", "neutral"], DISPATCHED: ["Despachada", "ok"], VOIDED: ["Anulada", "bad"] };
export const ESTADO_VISITA: Etiquetas = { PLANNED: ["Planificada", "info"], IN_PROGRESS: ["En curso", "warn"], DONE: ["Hecha", "ok"], MISSED: ["No cumplida", "bad"], CANCELLED: ["Cancelada", "neutral"] };
export const ESTADO_LIQ: Etiquetas = { DRAFT: ["Por aprobar", "warn"], APPROVED: ["Aprobada", "info"], INVOICED: ["Facturada", "ok"], VOIDED: ["Anulada", "neutral"] };
export const TIPO_ASIENTO: Etiquetas = {
  DELIVERY: ["Entrega", "info"], SALE: ["Venta informada", "ok"], RETURN: ["Devolución", "neutral"], WITHDRAWAL: ["Retiro por vencer", "warn"],
  SURPLUS: ["Sobrante", "warn"], REVERSAL: ["Reverso", "bad"],
};

export type Opciones = {
  visitors: { id: string; name: string }[];
  establishments: { id: string; code: string; name: string; short: string }[];
  zones: { id: string; name: string; establishment_id: string }[];
  candidates: { id: string; full_name: string; trade_name: string | null; doc_type: string; doc_number: string }[];
  points: { id: string; point_name: string; status: string; visitor_user_id: string | null }[];
  variants: { id: string; name: string; sku: string; std_cost: Num; storage: string; brand_id: string }[];
  holidays: { id: string; holiday_date: string; name: string }[];
  params: { min_shelf_days: number; gre_reason: string; radius_m: number; withdraw_days: number; min_photos: number; max_visit_interval: number;
    invoice_days: number; alert_days: number; max_commission: Num; default_visit_cost: Num; block_overdue_days: number };
  can: Record<string, boolean>;
  today: string;
};

export type Luz = { code: string; tone: string; label: string; left?: number | null } | null;

export type Punto = {
  id: string; customer_id: string; warehouse_id: string; supply_establishment_id: string; zone_id: string | null; visitor_user_id: string | null;
  visit_frequency_days: number; visit_weekdays: number[] | string; visit_cost: Num; lat: Num; lng: Num; status: string; opened_on: string | null;
  closed_on: string | null; close_reason: string | null; point_name: string; legal_name: string; ruc: string; phone: string | null; visitor_name: string | null;
  stock_value?: number; stock_units?: number; month_sales?: number; last_visit?: string | null; days_since_visit?: number | null; light?: Luz;
  contract?: { id: string; number: string; compensation_type: string; commission_pct: Num; valid_to: string | null } | null; loans?: number; expiring?: number;
};

export type Contrato = {
  id: string; point_id: string; number: string; version: number; previous_id: string | null; valid_from: string; valid_to: string | null;
  compensation_type: string; commission_pct: Num; settlement_frequency_days: number; withdraw_days_before_expiry: number; signed_file_url: string | null;
  status: string; approved_by: string | null; approved_at: string | null; terminated_reason: string | null; point_name?: string; approved_by_name?: string | null;
  products?: number; tiers?: { id: string; from_amount: Num; pct: Num }[];
};

export type StockLinea = {
  variant_id: string; lot_id: string | null; qty: number; variant_name: string; sku: string; lot_code: string | null; expiry_date: string | null;
  qc_status: string | null; key: string; price: number; value: number; cost: number; days_left: number | null; recalled: boolean; point_id?: string; point_name?: string;
};

export type Equipo = {
  id: string; point_id: string; equipment_type: string; asset_code: string; serial_number: string | null; description: string | null; asset_value: Num;
  loan_agreement_url: string; delivered_on: string; returned_on: string | null; last_check_on: string | null; last_temp_c: Num; status: string;
  status_reason: string | null; point_name?: string; last_photo?: { photo_url: string; temp_c: Num; taken_at: string } | null; days_since_check?: number | null;
};
