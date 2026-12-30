/* Viajeros con Pasaporte v1.6 — service worker offline básico © 2026 Héctor Valencia */
const VERSION = "v1.6";
const CACHE = "viajeros-con-pasaporte-" + VERSION;
const SHELL = [
  ".", "index.html", "descarga.html", "css/styles.css", "js/hv-intro.js", "js/auth-config.js", "js/app.js", "js/v13.js", "js/gift.js", "js/v16.js", "data/travelers-data.js", "data/travelers.json", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png",
  "privacidad.html", "terminos.html", "fuentes.html",
  "img/portada-realista-720.webp", "img/bajo-el-mar-720.webp", "img/aves-golfo-720.webp", "img/tampico-atardecer-720.webp",
  "img/cachalote-400.webp", "img/ballena-aleta-400.webp", "img/ballena-azul-400.webp",
  "img/tiburon-ballena-400.webp", "img/tortuga-caguama-400.webp", "img/tortuga-verde-400.webp",
  "img/aguja-cafe-400.webp", "img/gaviota-argentea-400.webp", "img/chotacabras-400.webp",
  "img/aguila-pescadora-400.webp", "img/fragata-400.webp", "img/tiburon-400.webp",
  "img/ballena-jorobada-400.webp", "img/grulla-trompetera-400.webp",
  "img/playero-rojizo-400.webp", "img/pelicano-blanco-400.webp"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .catch(() => caches.open(CACHE).then(cache => cache.add("index.html")))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  // Datos: red primero (rutas frescas), caché como respaldo sin internet.
  if (url.pathname.endsWith("data/travelers.json")) {
    event.respondWith(
      fetch(event.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }
  // Tiles de OpenStreetMap: red directa, sin guardar en caché.
  if (url.hostname.endsWith("tile.openstreetmap.org") || url.hostname.endsWith("open-meteo.com")) return;
  // App: caché primero, red de respaldo; navegación sin red -> index.
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached =>
      cached || fetch(event.request)
        .then(res => {
          if (res.ok && url.origin === location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => event.request.mode === "navigate" ? caches.match("index.html") : Response.error())
    )
  );
});
