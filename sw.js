const CACHE = 'stonebrook-vale-2-v3';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './app.js', './app.css'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(ASSETS.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // RoKit's page and its downloads live under /rokit/ and are versioned by query string.
  // Leave them to the network so a new build is never served from the app cache.
  if (url.origin === self.location.origin && url.pathname.includes('/rokit/')) return;
  if (request.mode === 'navigate') {
    // Only the game's own page is the app shell. Another page in scope must not
    // overwrite the cached shell (that would show the wrong page offline).
    if (url.pathname !== new URL('./', self.location.href).pathname) return;
    event.respondWith(
      fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put('./index.html', copy)).catch(() => {});
        return response;
      }).catch(() => caches.match('./index.html').then((hit) => hit || Response.error()))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response && response.ok && new URL(request.url).origin === self.location.origin) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
      }
      return response;
    }).catch(() => Response.error()))
  );
});
