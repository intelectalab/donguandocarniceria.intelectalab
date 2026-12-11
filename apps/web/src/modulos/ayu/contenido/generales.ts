import type { DudaAyuda } from "../tipos";

/** Preguntas frecuentes del sistema en general (no de un módulo). Sin códigos internos. */
export const PREGUNTAS_GENERALES: DudaAyuda[] = [
  {
    pregunta: "¿Por qué no veo un módulo o una pantalla que usa otra persona?",
    respuesta: "Cada rol ve solo lo que necesita para su trabajo, y algunos módulos se encienden por empresa. Si necesitas una pantalla que no te sale, pídesela a quien administra el sistema en tu empresa.",
  },
  {
    pregunta: "¿Qué es el ayudante del botón redondo de abajo?",
    respuesta: "Es un ayudante al que le preguntas con tus palabras cómo hacer algo, por ejemplo «¿cómo anulo un pedido?». Responde con el manual de las pantallas que usas y te lleva a la pantalla. Se abre también con las teclas Alt + K y se cierra con Esc. La conversación se borra al cerrar la pestaña. Solo se guarda si encontró respuesta y, cuando no encontró nada, el texto de la pregunta sin números, por 90 días, para mejorar el manual.",
  },
  {
    pregunta: "¿Cómo encuentro rápido una pantalla, un cliente o un pedido?",
    respuesta: "Pulsa la lupa de arriba o las teclas Ctrl + K. Escribe el nombre de la pantalla o, desde tres letras, el cliente, el pedido, el comprobante o el producto que buscas. Solo aparece lo que puedes ver.",
  },
  {
    pregunta: "¿Qué son la marca y el local de la barra de arriba?",
    respuesta: "Eligen con qué marca y en qué local estás trabajando. Las listas y las cifras se filtran con esa elección. «Todas» muestra todo lo que tu usuario puede ver.",
  },
  {
    pregunta: "¿Cómo dejo a la mano las pantallas que uso todos los días?",
    respuesta: "En el menú de la izquierda, pasa el mouse por una pantalla y pulsa la estrella para fijarla en «Lo de todos los días». Puedes cambiar entre el menú corto y el completo cuando quieras; se recuerda en tu cuenta.",
  },
  {
    pregunta: "¿Cómo cambio entre el modo claro y el oscuro?",
    respuesta: "Con el botón de la luna o el sol, arriba a la derecha. El modo queda guardado en tu cuenta y te sigue en otros equipos.",
  },
  {
    pregunta: "¿Puedo usar el sistema desde el celular como una app?",
    respuesta: "Sí. Cuando el navegador lo permite, aparece arriba el botón para instalar la app. Se abre como una aplicación más del celular.",
  },
  {
    pregunta: "No encuentro la respuesta aquí, ¿a quién le pregunto?",
    respuesta: "Primero a quien administra el sistema en tu empresa. Si tu rol puede pedir soporte, abre un ticket en «Mi sesión → Ayuda y soporte» y el equipo de GestionCarnica te responde por ahí.",
  },
];
