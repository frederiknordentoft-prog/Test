// Hele spillet hentes ved første besøg og kører derefter uden net.
// En ny version hentes i baggrunden og tages i brug ved næste start, aldrig midt i en leg.
const VERSION = '__HASH__', PREFIX = 'elins-verden-', FILES = __FILES__;
const NAME = PREFIX + VERSION;
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Den voksne har trykket på "Ny version klar" på startskærmen (src/version.ts)
self.addEventListener('message', (e) => { if (e.data === 'skift') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(NAME).then(async (c) => (await c.match(e.request, { ignoreSearch: true, ignoreVary: true })) ?? (e.request.mode === 'navigate' ? (await c.match('./')) ?? fetch(e.request) : fetch(e.request))));
});
