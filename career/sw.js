const CACHE = 'hekayat-kora-v2';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './app.bundle.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./index.html', c)).catch(() => {}); return r; })
      .catch(() => caches.match('./index.html').then((h) => h || Response.error())));
    return;
  }
  e.respondWith(caches.match(req).then((c) => c || fetch(req).then((r) => {
    if (r && r.ok && new URL(req.url).origin === self.location.origin) { const cp = r.clone(); caches.open(CACHE).then((x) => x.put(req, cp)).catch(() => {}); }
    return r;
  }).catch(() => Response.error())));
});
