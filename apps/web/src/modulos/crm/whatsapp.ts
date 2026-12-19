import type { useSesion } from "@/lib/sesion";

type Sesion = ReturnType<typeof useSesion>;

/** «Conectar WhatsApp» toca el número (CRM) y sus claves (Integraciones): pide los permisos de ambos, igual que la API. */
export const puedeConectarWhatsApp = (can: Sesion["can"], puede: Sesion["puede"]) =>
  Boolean(can("crm.channel.manage") && can("int.connector.manage") && can("int.credential.rotate") && puede("CRM") && puede("INT", "E"));

export const RUTA_WHATSAPP = "/m/crm/crm-07/whatsapp";
