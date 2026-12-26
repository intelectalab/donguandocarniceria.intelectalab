// Datos del negocio que salen en la página pública (pie, contacto, Libro de Reclamaciones y documentos legales).
// OJO: los valores por defecto son DE PRUEBA. Antes de publicar se cambian en el .env de la web (ver .env.example);
// lo que empieza con NEXT_PUBLIC_ queda fijo al compilar, así que después de cambiarlo hay que volver a compilar.
const o = (valor: string | undefined, prueba: string) => valor?.trim() || prueba;

export const NEGOCIO = {
  razonSocial: o(process.env.NEXT_PUBLIC_RAZON_SOCIAL, "INTELECTALAB SAC"),
  ruc: o(process.env.NEXT_PUBLIC_RUC, "20000000000"),
  direccion: o(process.env.NEXT_PUBLIC_DIRECCION, "Av. de Prueba 123, Lima, Perú"),
  telefono: o(process.env.NEXT_PUBLIC_TELEFONO, "+51 900 000 000"),
  correoSoporte: o(process.env.NEXT_PUBLIC_CORREO_SOPORTE, "soporte@gestioncarnica.com"),
  correoPrivacidad: o(process.env.NEXT_PUBLIC_CORREO_PRIVACIDAD, "privacidad@gestioncarnica.com"),
  horario: o(process.env.NEXT_PUBLIC_HORARIO, "Lunes a sábado, de 8:00 a 18:00"),
};

/** Redes de GestionCarnica: solo salen las que tienen dirección. */
export const REDES = [
  { nombre: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK },
  { nombre: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM },
  { nombre: "TikTok", url: process.env.NEXT_PUBLIC_TIKTOK },
  { nombre: "YouTube", url: process.env.NEXT_PUBLIC_YOUTUBE },
].filter((r): r is { nombre: string; url: string } => /^https:\/\//.test(r.url ?? ""));
