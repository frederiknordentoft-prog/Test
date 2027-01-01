// node tests/offline.mjs  One visit, then no net, then a new version that takes over at the next start.
import { serve, launch, ROOT } from '../tools/shoot.mjs'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
const D = path.join(ROOT, 'dist'); let s = await serve(D); const port = +new URL(s.base).port, b = await launch(), c = await b.newContext({ viewport: { width: 1180, height: 820 } }), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(s.base + '/'); await p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise((ok) => { const t = () => navigator.serviceWorker.controller ? ok() : setTimeout(t, 50); t(); })));
s.close(); await c.setOffline(true); await p.reload(); await p.waitForSelector('.panels');
const r = await p.evaluate(async () => { const w = (await import('./data/words.js')).WORDS; const bad = []; for (const o of w) { const q = await fetch(`./img/${o.i}.webp`).catch(() => null); if (!q?.ok) bad.push(o.w); } for (const t of ['sand', 'perler', 'domino', 'blaek']) await import(`./js/toys/${t}.js`); return bad; });
assert.deepEqual(r, []); console.log('offline: all pictures and toys load');
await c.setOffline(false); const sw = path.join(D, 'sw.js'), was = fs.readFileSync(sw, 'utf8'); fs.writeFileSync(sw, was.replace(/fem-[0-9a-f]{10}/, 'fem-0000000000')); s = await serve(D, port);
try { await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.waiting), null, { timeout: 20000 }); assert.equal(await p.evaluate(() => caches.keys().then((k) => k.length)), 2); await p.reload(); await p.waitForFunction(() => caches.keys().then((k) => k.length === 1 && k[0].startsWith('fem-0000000000')), null, { timeout: 20000 }); console.log('update: waits, then takes over at the next start'); } finally { fs.writeFileSync(sw, was); }
assert.deepEqual(errs, []); await b.close(); s.close();
