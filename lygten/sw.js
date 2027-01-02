// Precache on install, cache-first at runtime. A new build gets a new cache; the old one is dropped on activate.
// No skipWaiting on install: an update takes over when the page asks for it at its next start, never under a running game.
const CACHE = 'lygten-faf0600148';
const FILES = ["./","assets/index-iyyoLmAh.js","assets/1a-yTgkBh3V.js","assets/1b-C0h3Cu0T.js","assets/2a-DC8gxtWh.js","assets/2b-D8N3HV_I.js","assets/2c-BHn4kCHY.js","assets/3a-BAJIeqTI.js","assets/3b-CLfKVXrX.js","assets/4a-C5Gu0iKb.js","assets/4b-3zXDEeCQ.js","assets/5a-B5O7h_ZO.js","assets/5b-Uwr-67Uq.js","assets/5c-H4XZt4-j.js","assets/6a-C4OFBUij.js","assets/6b-B9hWLhNS.js","assets/dyb-C50RlrZh.js","assets/flora-Cfibr1x4.js","assets/foreground-Bu6eCuCs.js","assets/forest-BvVenBVP.js","assets/fugl-CP7YVyww.js","assets/heaven-CfXT9nP6.js","assets/hjem-C1RIvZ_v.js","assets/kanin-BGOWneNf.js","assets/killing-Ch9lKgoz.js","assets/konge-k2EaSGlI.js","assets/land-CuEjQcmT.js","assets/muld-uKi998Qw.js","assets/raev-D9Y11CuS.js","assets/reef-TnOZ4LL0.js","assets/rock-Bs80O2ZJ.js","assets/rod-C_jfnj7K.js","assets/sael-nWOY-1VC.js","assets/skov-D2yTFhp8.js","assets/almendra-latin-700-normal-DadPt8-H.woff2","assets/andika-latin-400-normal-CnM-tubr.woff2","assets/andika-latin-700-normal-C9BdmXS4.woff2","assets/index-4_FVzlIv.css","assets/synth.worker-Cih3ZPGp.js","assets/worker-_VXSC2dZ.js","assets/1a-z5r1cSrD.js","assets/1b-CNibNpOX.js","assets/2a-CqoTMjpG.js","assets/2b-B4ZXKPCy.js","assets/2c-C9iQ56Zy.js","assets/3a-ZDpaLBu0.js","assets/3b-DXXqVehn.js","assets/4a-D2a6Z2xv.js","assets/4b-BVkBCjdT.js","assets/5a-Bbm1mfVg.js","assets/5b-tEVocUbU.js","assets/5c-BfDNginz.js","assets/6a-DNZggdTU.js","assets/6b-BBfKnCgZ.js","assets/dyb-BRQAp1LT.js","assets/flora-Dzl716Wk.js","assets/foreground-CfD_csDK.js","assets/forest-Bmengt1F.js","assets/fugl-7movkzZn.js","assets/heaven-DQij_MR2.js","assets/hjem-TnEqkHwQ.js","assets/kanin-B27i3PRF.js","assets/killing-B17ZCtPH.js","assets/konge-DhQF8Xbw.js","assets/land-CLjcE6OA.js","assets/muld-CWOvyPJk.js","assets/nat-B3eeJ8ts.js","assets/raev-BVY4R7jV.js","assets/reef-BicxSqMC.js","assets/rng-BiXqbNnf.js","assets/rock-DqCE6xZY.js","assets/rod-ZuZHFvJZ.js","assets/sael-jYtZ33Wl.js","assets/sif-ie3kY_x2.js","assets/skov-BX68I9Ky.js","ikon-180.png","ikon-192.png","ikon-512.png","manifest.webmanifest","forsider/1f.webp","forsider/1g.webp","forsider/2f.webp","forsider/2g.webp","forsider/3f.webp","forsider/3g.webp","forsider/4f.webp","forsider/4g.webp","forsider/5f.webp","forsider/5g.webp","forsider/6f.webp","forsider/6g.webp","stemme/1.mp3","stemme/2.mp3","stemme/3.mp3","stemme/4.mp3","stemme/5.mp3","stemme/6.mp3"];
// The same origin hosts other apps, perhaps another copy of this one: the cache is named after where it lives.
const MINE = `${CACHE} ${self.registration.scope}`;
const isOurs = (k) => k.startsWith('lygten-') && k.endsWith(` ${self.registration.scope}`);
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
