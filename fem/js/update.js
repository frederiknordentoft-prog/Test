// Offline after the first visit. A new version waits, and takes over at the next start, never under a running game.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const had = !!navigator.serviceWorker.controller; let once = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once && self.__fresh) { once = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then((r) => {
    if (r.waiting && had) { self.__fresh = true; r.waiting.postMessage('begin'); }
    addEventListener('pointerdown', () => { self.__fresh = false; }, { once: true, capture: true });
    r.update().catch(() => {});
  }).catch(() => {});
}
