// Precache on install, cache-first at runtime. A new build gets a new cache; the old one is dropped on activate.
// No skipWaiting on install: an update takes over when the page asks for it at its next start, never under a running game.
const CACHE = 'dagmar-b9b94ef10f';
const FILES = ["./","assets/index-BtjmIppA.js","assets/diag-czjf6tpu.js","assets/alegreya-latin-400-italic-B_rE0_lU.woff2","assets/alegreya-latin-500-normal-BUskTZZP.woff2","assets/alegreya-sans-latin-500-normal-CI8wLRgG.woff2","assets/synth.worker-Drl6yYxG.js","assets/worker-D3anzeJ1.js","assets/worker-uytMM3V1.js","version.txt","icon-180.png","icon-192.png","icon-512-maskable.png","icon-512.png","manifest.webmanifest"];
// The same origin hosts other apps, perhaps another copy of this one: the cache is named after where it lives.
const MINE = `${CACHE} ${self.registration.scope}`;
const isOurs = (k) => k.startsWith('dagmar-') && k.endsWith(` ${self.registration.scope}`);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(MINE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', (e) => { if (e.data === 'begin') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => isOurs(k) && k !== MINE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? './' : request;
  e.respondWith(caches.open(MINE).then((c) => c.match(key, { ignoreSearch: true, ignoreVary: true }).then((r) => {
    // Another app on this origin may have emptied every cache. Then everything is fetched again, whole or not at all.
    if (!r && key === './') e.waitUntil(c.addAll(FILES).catch(() => {}));
    return r || fetch(request);
  })));
});
