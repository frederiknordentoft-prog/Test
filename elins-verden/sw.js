// Hele spillet hentes ved første besøg og kører derefter uden net.
// En ny version hentes i baggrunden og tages i brug ved næste start, aldrig midt i en leg.
const VERSION = 'bc82b76f75', PREFIX = 'elins-verden-', FILES = ["./","./assets/index-BJ61VFwT.js","./assets/index-PdNLcNxF.css","./fonts/fredoka-500.woff2","./fonts/fredoka-700.woff2","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png","./manifest.webmanifest","./musik/elin.mp3","./optager.js","./voice.bin"];
const NAME = PREFIX + VERSION;
// Nummeret bag på adressen går uden om mellemlagre på nettet. Passer siden alligevel ikke til udgaven, kasseres hele hentningen, og der prøves igen senere.
self.addEventListener('install', (e) => e.waitUntil((async () => {
  try {
    const c = await caches.open(NAME); await c.addAll(FILES.map((f) => new Request(f + '?' + VERSION, { cache: 'reload' })));
    if (!(await (await c.match('./', { ignoreSearch: true })).text()).includes(`content="${VERSION}"`)) throw new Error('blandet udgave');
  } catch (f) { await caches.delete(NAME); throw f; }
})()));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Den voksne har trykket på "Ny version klar" på startskærmen (src/version.ts)
self.addEventListener('message', (e) => { if (e.data === 'skift') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(NAME).then(async (c) => (await c.match(e.request, { ignoreSearch: true, ignoreVary: true })) ?? (e.request.mode === 'navigate' ? (await c.match('./', { ignoreSearch: true })) ?? fetch(e.request) : fetch(e.request))));
});
