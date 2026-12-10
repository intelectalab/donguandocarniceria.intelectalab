// Manual y autoayuda (AYU): formato del contenido de la ayuda.
// El texto del sistema vive en el repositorio, un archivo por módulo en ./contenido; lo editado en la consola (AYU-04) manda sobre él.
// Los nombres de módulos y pantallas NO se repiten aquí: salen de lib/modulos.json por su código.
// En los textos nunca van códigos internos (PED-02, RN-…, permisos): solo nombres como los ve la persona.

/** Un botón o acción de la pantalla y lo que hace. */
export type AccionAyuda = {
  /** Nombre del botón o acción, tal como se lee en la pantalla. */
  boton: string;
  /** Qué hace, con sus límites y reglas (quién puede, qué pide, qué bloquea). */
  hace: string;
};

/** Una duda frecuente con su respuesta. */
export type DudaAyuda = { pregunta: string; respuesta: string };

/** La ayuda de una pantalla. */
export type AyudaPantalla = {
  /** «¿Qué estás haciendo aquí?»: un párrafo con el propósito de la pantalla. */
  queHaces: string;
  /** Botones y acciones clave. */
  acciones: AccionAyuda[];
  /** Guía paso a paso de la tarea principal. */
  pasos: string[];
  /** Dudas frecuentes de esta pantalla (opcional). */
  dudas?: DudaAyuda[];
  /** Palabras extra para el buscador (sinónimos que la persona podría escribir). */
  claves?: string[];
};

/** La ayuda de un módulo: un resumen y la de cada pantalla, por su código. */
export type AyudaModulo = {
  /** Código del módulo (PED, POS…), solo para enlazar; nunca se muestra. */
  modulo: string;
  /** Una o dos frases: para qué sirve el módulo, en palabras de quien lo usa. */
  resumen: string;
  /** Ayuda por pantalla, con el código de la pantalla como clave (PED-01…). */
  pantallas: Record<string, AyudaPantalla>;
  /** Preguntas frecuentes del módulo que se muestran también en «Preguntas frecuentes». */
  preguntas?: DudaAyuda[];
};

/** Un área destacada del centro de ayuda: acceso directo a la ayuda de una pantalla. */
export type AreaDestacada = { pantalla: string; titulo: string; texto: string };
