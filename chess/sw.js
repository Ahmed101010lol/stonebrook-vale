// service worker: the site must never get stuck on an old build.
const CACHE = 'chess-v13';
const FILES = ['./', './index.html', './app.css', './app.js', './engine.js', './ai.js', './coach.js', './pieces.js', './lessons.js', './lessons2.js', './bots.js', './board.js', './i18n.js', './tactics.js', './sound.js', './accounts.js', './online.js', './worker.js', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// network-first, and never trust a cached copy for the page itself or the code
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || /\.(html|js|css|json)$/.test(url.pathname);
  e.respondWith(
    fetch(isPage ? new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }) : req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))),
  );
});
