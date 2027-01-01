// Offline after the first visit, and the version in the corner. A new version is fetched in the background
// and takes over as soon as the front page is open: never under a word or a toy.
import { VERSION } from './version.js';
const label = (s) => document.documentElement.style.setProperty('--ver', JSON.stringify(s)), atFront = () => !!document.querySelector('.home');
label(`version ${VERSION}`);
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const sw = navigator.serviceWorker; let first = sw.controller, reg = null, done = false, begun = false, again = 0;
  // The browser may be slow to swap the workers, or miss the message. So ask until it has happened, as long as the front page is open.
  const apply = () => {
    clearTimeout(again); first ??= sw.controller; // on the very first visit the worker comes a moment later
    if (!first || done || !atFront()) return;
    if (sw.controller !== first) { done = true; location.reload(); return; }
    if (reg?.waiting) { begun = true; reg.waiting.postMessage('begin'); }
    if (begun) again = setTimeout(apply, 1000);
  };
  sw.addEventListener('controllerchange', apply);
  const look = () => reg?.update().catch(() => {});
  // The registration that is already there is enough: register() can fail when the iPad starts without net.
  const watch = (r) => {
    if (!r || reg) return; reg = r; apply();
    const coming = (w) => { if (!w || !first) return; label(`version ${VERSION} · henter ny`); w.addEventListener('statechange', () => { if (w.state === 'installed') apply(); if (w.state === 'redundant') label(`version ${VERSION}`); }); };
    coming(r.installing); r.addEventListener('updatefound', () => coming(r.installing)); look();
  };
  sw.getRegistration().then(watch).catch(() => {}); sw.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(watch).catch(() => {});
  addEventListener('front', apply);
  // An app on the home screen is mostly woken, not started: look for news then too.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
}
