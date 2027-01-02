// Precache on install, cache-first at runtime. A new build gets a new cache; the old one is dropped on activate.
// No skipWaiting on install: an update takes over when the page asks for it at its next start, never under a running game.
const CACHE = 'lygten-ed25d42bf0';
const FILES = ["./","assets/index-DyWTjfms.js","assets/1a-pBNxIdKP.js","assets/1b-DjH58DSg.js","assets/2a-CsJ8j7oj.js","assets/2b-Di_2hSMi.js","assets/2c-Cbbclum0.js","assets/3a-hU1v9QB1.js","assets/3b-DGFZWLnO.js","assets/4a-BhbOSBXH.js","assets/4b-CCZcYbg_.js","assets/5a-CeeXST9f.js","assets/5b-Ebh0__5y.js","assets/5c-EEUt2o2X.js","assets/6a-XRFltBsd.js","assets/6b-CQ8xfx5J.js","assets/dyb-D5rxvzvt.js","assets/flora-Cfibr1x4.js","assets/foreground-D34TTKe_.js","assets/forest-mwSPIyJX.js","assets/fugl-qaEwPVYI.js","assets/heaven-CjWsRQIk.js","assets/hjem-2HlcMzUi.js","assets/kanin-cCSBW1Bj.js","assets/killing-DC-ZGh50.js","assets/konge-BDidQ2MW.js","assets/land-8lLfxQoi.js","assets/muld-Cu5TZg9_.js","assets/raev-DvzO9tMB.js","assets/reef-C3eQ4IRJ.js","assets/rock-B0LPeCKi.js","assets/rod-B9i3OQlc.js","assets/sael-BhHZldBE.js","assets/skov-CaiFFFzh.js","assets/almendra-latin-700-normal-DadPt8-H.woff2","assets/andika-latin-400-normal-CnM-tubr.woff2","assets/andika-latin-700-normal-C9BdmXS4.woff2","assets/index-4_FVzlIv.css","assets/synth.worker-Cih3ZPGp.js","assets/worker-8zu2oTrd.js","assets/1a-CAYIPgFt.js","assets/1b-Cp8K7OkJ.js","assets/2a-C1Z_GgJA.js","assets/2b-Ddy2APdt.js","assets/2c-jRHEbd8x.js","assets/3a-kN6uu_2m.js","assets/3b-DGh7eUy-.js","assets/4a-YePkmwQ_.js","assets/4b-C1EMw0cb.js","assets/5a-DcrFzvDC.js","assets/5b-DwDeBkjQ.js","assets/5c-B2rRZVzg.js","assets/6a-oarbOLKA.js","assets/6b-DQ0i21N1.js","assets/dyb-CingNxR-.js","assets/flora-Dzl716Wk.js","assets/foreground-C-QMeOx5.js","assets/forest-IIYdy8tE.js","assets/fugl-Dob-8CP1.js","assets/heaven-CYT8_tH_.js","assets/hjem-B4rHL6-L.js","assets/kanin-C3ILCX9X.js","assets/killing-DWrdxrum.js","assets/konge-CxmFw5L_.js","assets/land-BZQs7IFF.js","assets/muld-BFTrppGN.js","assets/nat-CIr1Rvzk.js","assets/raev-DrRuA_4H.js","assets/reef-CPvWBLHz.js","assets/rng-BiXqbNnf.js","assets/rock-CfEiZNCp.js","assets/rod-BdmauHBg.js","assets/sael-OBTtviHI.js","assets/sif-D5fuQedI.js","assets/skov-DZdiFBpQ.js","ikon-180.png","ikon-192.png","ikon-512.png","manifest.webmanifest","forsider/1f.webp","forsider/1g.webp","forsider/2f.webp","forsider/2g.webp","forsider/3f.webp","forsider/3g.webp","forsider/4f.webp","forsider/4g.webp","forsider/5f.webp","forsider/5g.webp","forsider/6f.webp","forsider/6g.webp","stemme/1.mp3","stemme/2.mp3","stemme/3.mp3","stemme/4.mp3","stemme/5.mp3","stemme/6.mp3"];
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
