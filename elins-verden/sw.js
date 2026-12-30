// Hele spillet hentes ved første besøg og kører derefter uden net.
// En ny version hentes i baggrunden og tages i brug ved næste start, aldrig midt i en leg.
const VERSION = '9db6c6e0d1', PREFIX = 'elins-verden-', FILES = ["./","./assets/index-6KIvUbPq.js","./assets/index-Bi_VwNkF.css","./fonts/fredoka-500.woff2","./fonts/fredoka-700.woff2","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png","./manifest.webmanifest","./musik/elin.mp3","./optager.js","./voice.bin"];
const NAME = PREFIX + VERSION;
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(NAME).then(async (c) => (await c.match(e.request, { ignoreSearch: true, ignoreVary: true })) ?? (e.request.mode === 'navigate' ? (await c.match('./')) ?? fetch(e.request) : fetch(e.request))));
});
