// Precache on install, cache-first at runtime. A new build gets a new cache; the old one is dropped on activate.
// No skipWaiting on install: an update takes over when the page asks for it at its next start, never under a running game.
const CACHE = 'lygten-60f0ad0176';
const FILES = ["./","assets/index-DxpAWH1z.js","assets/1a-Tns5Q2Ti.js","assets/1b-DkvMAJeZ.js","assets/2a-BPdIreWA.js","assets/2b-DM0nUteh.js","assets/2c-C4Jrcrrv.js","assets/3a-ChQW-dzs.js","assets/3b-BwOfP4UX.js","assets/4a-mKRpkkjS.js","assets/4b-CCyf0pU_.js","assets/5a-DfhqNm5K.js","assets/5b-DT_r4aFq.js","assets/5c-BUS9YxE6.js","assets/6a-BZSuZ8Wz.js","assets/6b-CXbPmrkH.js","assets/dyb-DOp7uaod.js","assets/flora-Cfibr1x4.js","assets/foreground-BNYrt4Vc.js","assets/forest-Cd2tHozC.js","assets/fugl-DeI33EIf.js","assets/heaven-x1Ue-a8F.js","assets/hjem-tsefUafs.js","assets/kanin-52djqc9v.js","assets/killing-JwTfGn1o.js","assets/konge-BTgXVxkS.js","assets/land-CPD9lLPd.js","assets/muld-DmxzsE-1.js","assets/raev-BDiMoR0R.js","assets/reef-DLl_fTK0.js","assets/rock-BRODkoRX.js","assets/rod-BJO13AEC.js","assets/sael-DoDTU46z.js","assets/skov-D0eob6mk.js","assets/almendra-latin-700-normal-DadPt8-H.woff2","assets/andika-latin-400-normal-CnM-tubr.woff2","assets/andika-latin-700-normal-C9BdmXS4.woff2","assets/index-4_FVzlIv.css","assets/synth.worker-Cih3ZPGp.js","assets/worker-wa0xa-yN.js","assets/1a-DijzcVtP.js","assets/1b-CzaJ0dlU.js","assets/2a-Ch7YABtf.js","assets/2b-Yk6_zcPV.js","assets/2c-DIIhQT7S.js","assets/3a-DASeuDc7.js","assets/3b-ChwWtQYA.js","assets/4a--lbFOCfk.js","assets/4b-BWGhBHIL.js","assets/5a-D-MkBzkC.js","assets/5b-Ctig4jLx.js","assets/5c-B6olu9Sz.js","assets/6a-RLLeUD9v.js","assets/6b-DPBEyRu1.js","assets/dyb-D-_5Yx7K.js","assets/flora-Dzl716Wk.js","assets/foreground-CxO5nx-g.js","assets/forest-BUY8tKj1.js","assets/fugl-CSfCdROI.js","assets/heaven-DehTiy_y.js","assets/hjem-DaYs9iBk.js","assets/kanin-CfVkrg5a.js","assets/killing-Q77Xym3Y.js","assets/konge-TzCvtfgF.js","assets/land-C_a6VKCQ.js","assets/muld-BCOqweuB.js","assets/nat-DxCe8RaY.js","assets/raev-Dqow9VCp.js","assets/reef-CuU3LptZ.js","assets/rng-BiXqbNnf.js","assets/rock-DU2wcsVv.js","assets/rod-BbLJvyYH.js","assets/sael-Bg2igNAr.js","assets/sif-BPPVDhDw.js","assets/skov-BJyTx5eD.js","ikon-180.png","ikon-192.png","ikon-512.png","manifest.webmanifest","forsider/1f.webp","forsider/1g.webp","forsider/2f.webp","forsider/2g.webp","forsider/3f.webp","forsider/3g.webp","forsider/4f.webp","forsider/4g.webp","forsider/5f.webp","forsider/5g.webp","forsider/6f.webp","forsider/6g.webp","stemme/1.mp3","stemme/2.mp3","stemme/3.mp3","stemme/4.mp3","stemme/5.mp3","stemme/6.mp3"];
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
