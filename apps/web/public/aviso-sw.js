/*
 * Service worker unificado de GestionCarnica:
 * 1. Caché offline del armazón y assets estáticos (permite abrir la App de campo en modo avión).
 * 2. Avisos push (Firebase Cloud Messaging) y apertura segura de enlaces del mismo origen.
 */
const CACHE_SHELL = "gc-shell-v2";
const CACHE_ASSETS = "gc-assets-v2";
const PRECACHE = [
  "/manifest.webmanifest",
  "/icon.svg",
  "/apple-icon.png",
  "/login",
  "/m/del/del-04",
  "/m/del/del-05",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE_SHELL)
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_SHELL && k !== CACHE_ASSETS)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Navegaciones de página: red primero, respaldo de caché en modo avión.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE_SHELL).then((c) => c.put(req, copia)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            // Cada respaldo se espera antes de probar el siguiente (una promesa siempre cuenta como «encontrada»).
            .then((hit) => hit || caches.match(url.pathname))
            .then((hit) => hit || caches.match("/m/del/del-04"))
            .then((hit) => hit || Response.error()),
        ),
    );
    return;
  }

  // Manifiesto dinámico por empresa: red primero para reflejar nombre/color actual, con respaldo en caché.
  if (url.pathname === "/manifest.webmanifest") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE_SHELL).then((c) => c.put(req, copia)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req)),
    );
    return;
  }

  // Assets estáticos (_next/static, fuentes, íconos, marca): stale-while-revalidate.
  if (
    url.pathname.startsWith("/_next/static/")
    || url.pathname.startsWith("/marca/")
    || url.pathname.endsWith(".woff2")
    || url.pathname.endsWith(".png")
    || url.pathname.endsWith(".svg")
  ) {
    e.respondWith(
      caches.open(CACHE_ASSETS).then((cache) =>
        cache.match(req).then((cached) => {
          const red = fetch(req)
            .then((res) => {
              if (res.ok) cache.put(req, res.clone()).catch(() => {});
              return res;
            })
            .catch(() => cached);
          return cached || red;
        }),
      ),
    );
  }
});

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
