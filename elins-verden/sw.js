// Hele spillet hentes ved første besøg og kører derefter uden net.
// En ny version hentes i baggrunden og tages i brug ved næste start, aldrig midt i en leg.
const VERSION = 'dc78f903c3', PREFIX = 'elins-verden-', FILES = ["./","./assets/index-D3shcaef.js","./assets/index-PdNLcNxF.css","./fonts/fredoka-500.woff2","./fonts/fredoka-700.woff2","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png","./manifest.webmanifest","./musik/elin.mp3","./optager.js","./voice.bin"];
const NAME = PREFIX + VERSION;
// Nummeret bag på adressen går uden om mellemlagre på nettet. Passer siden alligevel ikke til udgaven, kasseres hele hentningen, og der prøves igen senere.
// Udgaver fra før versionsfeltet (2.0 og ældre) kan ikke selv fortælle, at der er kommet en ny, og "opdater" i browseren hjælper ikke. Dem afløser vi med det samme.
const udenFelt = async () => { for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== NAME) { const s = await (await caches.open(k)).match('./', { ignoreSearch: true }); if (s && !(await s.text()).includes('name="udgave"')) return true; } return false; };
self.addEventListener('install', (e) => e.waitUntil((async () => {
  try {
    const c = await caches.open(NAME); await c.addAll(FILES.map((f) => new Request(f + '?' + VERSION, { cache: 'reload' })));
    if (!(await (await c.match('./', { ignoreSearch: true })).text()).includes(`content="${VERSION}"`)) throw new Error('blandet udgave');
    if (await udenFelt()) self.skipWaiting();
  } catch (f) { await caches.delete(NAME); throw f; }
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const gammel = await udenFelt(); for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== NAME) await caches.delete(k);
  await self.clients.claim(); if (gammel) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate?.(c.url).catch(() => {}); // kan browseren ikke det, kommer den nye ved næste opdatering
})()));
// Den voksne har trykket på "Ny version klar" på startskærmen (src/version.ts)
self.addEventListener('message', (e) => { if (e.data === 'skift') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(NAME).then(async (c) => (await c.match(e.request, { ignoreSearch: true, ignoreVary: true })) ?? (e.request.mode === 'navigate' ? (await c.match('./', { ignoreSearch: true })) ?? fetch(e.request) : fetch(e.request))));
});
