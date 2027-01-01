// node tests/offline.mjs  One visit, then no net, then a new version that takes over on the front page.
import { serve, launch, ROOT } from '../tools/shoot.mjs'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
const D = path.join(ROOT, 'dist'); let s = await serve(D); const port = +new URL(s.base).port, b = await launch(), c = await b.newContext({ viewport: { width: 1180, height: 820 } }), errs = []; let p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(s.base + '/'); await p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise((ok) => { const t = () => navigator.serviceWorker.controller ? ok() : setTimeout(t, 50); t(); })));
s.close();
// As on an iPad that starts without net: register() fails once. The update must come through all the same.
await c.addInitScript(() => { const r = ServiceWorkerContainer.prototype.register; ServiceWorkerContainer.prototype.register = function (...a) { if (self.name) return r.apply(this, a); self.name = 'x'; return Promise.reject(new Error('no net')); }; });
await c.setOffline(true); await p.reload(); await p.waitForSelector('.panels');
const r = await p.evaluate(async () => { const w = (await import('./data/words.js')).WORDS; const bad = []; for (const o of w) { const q = await fetch(`./img/${o.i}.webp`).catch(() => null); if (!q?.ok) bad.push(o.w); } for (const t of ['sand', 'perler', 'domino', 'blaek']) await import(`./js/toys/${t}.js`); return bad; });
assert.deepEqual(r, []); console.log('offline: all pictures and toys load');
await c.setOffline(false); const sw = path.join(D, 'sw.js'), was = fs.readFileSync(sw, 'utf8'); fs.writeFileSync(sw, was.replace(/fem-[0-9a-f]{10}/, 'fem-0000000000')); s = await serve(D, port);
try {
  // Opened again: Chromium can hold on to a worker from the simulated time without net (seen 1 in 10), and then swaps at the next start instead.
  await p.close(); p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(s.base + '/'); await p.waitForSelector('.panels');
  // Found while she reads: must wait. Back on the front page: takes over by itself.
  await p.click('.p-ord'); await p.waitForSelector('.tile'); await p.evaluate(() => { self.__old = true; return navigator.serviceWorker.getRegistration().then((r) => r.update()); });
  await p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.waiting), null, { timeout: 20000 }); await p.waitForTimeout(600); assert.ok(await p.evaluate(() => self.__old && !!document.querySelector('.tile')));
  await p.click('.set .icon'); await p.waitForFunction(() => !self.__old && !!document.querySelector('.home'), null, { timeout: 20000 });
  await p.waitForFunction(() => caches.keys().then((k) => k.length === 1 && k[0].startsWith('fem-0000000000')), null, { timeout: 20000 }); console.log('update: waits under a word, takes over by itself on the front page'); } finally { fs.writeFileSync(sw, was); }
assert.deepEqual(errs, []); await b.close(); s.close();
