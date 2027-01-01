// Offline after the first visit, and the version in the corner. A new version is fetched in the background
// and takes over as soon as the front page is open: never under a word or a toy.
import { VERSION } from './version.js';
const label = (s) => document.documentElement.style.setProperty('--ver', JSON.stringify(s)), atFront = () => !!document.querySelector('.home');
label(`version ${VERSION}`);
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const sw = navigator.serviceWorker, had = !!sw.controller; let reg = null, changed = false, done = false;
  const reload = () => { if (!done) { done = true; location.reload(); } };
  const apply = () => { if (!had || !atFront()) return; if (changed) reload(); else reg?.waiting?.postMessage('begin'); };
  sw.addEventListener('controllerchange', () => { if (had) { changed = true; if (atFront()) reload(); } });
  const look = () => reg?.update().catch(() => {});
  // The registration that is already there is enough: register() can fail when the iPad starts without net.
  const watch = (r) => {
    if (!r || reg) return; reg = r; apply();
    const coming = (w) => { if (!w || !had) return; label(`version ${VERSION} · henter ny`); w.addEventListener('statechange', () => { if (w.state === 'installed') apply(); if (w.state === 'redundant') label(`version ${VERSION}`); }); };
    coming(r.installing); r.addEventListener('updatefound', () => coming(r.installing)); look();
  };
  sw.getRegistration().then(watch).catch(() => {}); sw.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(watch).catch(() => {});
  addEventListener('front', apply);
  // An app on the home screen is mostly woken, not started: look for news then too.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
}
