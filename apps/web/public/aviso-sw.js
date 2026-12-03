/*
 * Service worker de los avisos push (Firebase Cloud Messaging). Muestra el aviso y, al tocarlo, abre su pantalla
 * dentro del sistema. Solo abre direcciones del mismo sitio: un enlace de otro dominio no se sigue.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = {};
  }
  const n = d.notification || {};
  const datos = d.data || {};
  const enlace = (d.fcmOptions && d.fcmOptions.link) || datos.link || "/";
  e.waitUntil(
    self.registration.showNotification(String(n.title || "GestionCarnica").slice(0, 120), {
      body: String(n.body || "").slice(0, 400),
      icon: "/favicon.ico",
      tag: datos.notification_id || undefined,
      data: { link: enlace },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  let destino = "/";
  try {
    const u = new URL((e.notification.data && e.notification.data.link) || "/", self.location.origin);
    if (u.origin === self.location.origin) destino = u.pathname + u.search;
  } catch {
    destino = "/";
  }
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) {
        if (new URL(v.url).origin === self.location.origin && "focus" in v) {
          v.navigate(destino);
          return v.focus();
        }
      }
      return self.clients.openWindow(destino);
    }),
  );
});
