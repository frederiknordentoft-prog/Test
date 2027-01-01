// node tools/offline.mjs - one visit, then no network at all: does the game still play? And does a new version arrive as it should?
// Builds dist into a folder of its own and serves it under /Test/dagmars-verden/. Ends with PASS or FAIL.
import { launch, newPage } from './browser.mjs';
import { start } from './player.mjs';
import { BASE, serveBuilt } from './static.mjs';

let failed = 0;
const check = (ok, what, more = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${ok || !more ? '' : `  (${more})`}`); };
/** Up and running; from then on the clock is run by hand, because software WebGL is slow. */
const ready = async (p) => { await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000, polling: 100 }); await p.evaluate(() => { window.__game.manual = true; }); };

const s = await serveBuilt(), b = await launch();
try {
  const p = await newPage(b, { w: 1180, h: 820 }), away = [], lost = [];
  p.context().on('request', (r) => { if (/^(https?|wss?):/.test(r.url()) && !r.url().startsWith(s.origin)) away.push(r.url()); });
  await p.goto(`${s.origin}/`);
  await p.evaluate(async () => { for (const n of ['other-app-v1', 'dagmar-somewhere http://x/else/']) await (await caches.open(n)).put('/x', new Response('theirs')); });

  await p.goto(`${s.url}?test=1`); await ready(p);
  await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 });
  const all = await p.evaluate(async () => { const src = await (await fetch('./sw.js')).text(), name = (await caches.keys()).find((k) => k.endsWith(location.pathname)); return { want: JSON.parse(/FILES = (\[.*?\])/.exec(src)[1]).length, have: (await (await caches.open(name)).keys()).length }; });
  check(all.have === all.want && all.want > 8, `one visit stores all ${all.want} files`, JSON.stringify(all));
  check(s.log.every((f) => f === '/' || f.startsWith(BASE)), 'every request stays inside the sub-path', s.log.find((f) => f !== '/' && !f.startsWith(BASE)));

  await s.stop(); await p.context().setOffline(true);
  p.on('requestfailed', (r) => lost.push(r.url()));
  await p.reload(); await ready(p);
  const g = await start({ page: p });
  await g.nameBook('Test'); await g.okay();
  await g.until(() => window.__game.mode === 'page', 30);
  await g.until(() => window.__game.sheet.isOpen, 20); await g.run(1);
  await g.draw('cat'); await g.wake();
  await g.until(() => window.__game.stage.hero && !window.__game.stage.awake, 20);
  await g.hold(1, () => window.__game.stage.run.body.x > 9, { limit: 20 });
  check((await g.state()).x > 9, 'offline: a book is named, a creature is drawn, wakes and walks');
  const running = p.workers().map((w) => w.url());
  check(['synth.worker', 'worker'].every((n) => running.some((u) => u.includes(`/assets/${n}-`))), 'offline: both workers run', running.join(' '));
  check(await p.evaluate(() => [...document.fonts].length === 3 && [...document.fonts].every((f) => f.status === 'loaded')), 'offline: all fonts are there');
  check(lost.length === 0, 'offline: nothing was missing', lost.join(' '));
  await p.goto(`${s.url}?anything=else&test=1`); await ready(p);
  check(await p.evaluate(() => indexedDB.databases().then((d) => d.some((q) => q.name === 'dagmars-verden'))), 'offline: opens with another query, the book is kept');

  s.change = (name, body) => (name === 'sw.js' ? String(body).replace(/dagmar-\w+/, 'dagmar-next') : name === 'index.html' ? String(body).replace('<body>', '<body data-next>') : body);
  await s.again(); await p.context().setOffline(false);
  const isNew = () => p.evaluate(() => 'next' in document.body.dataset);
  await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await p.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting, null, { timeout: 30000, polling: 200 });
  await p.waitForTimeout(1000);
  check(!await isNew(), 'a new version does not disturb a running game');
  const says = () => p.textContent('#version');
  check(/^Version \d+ · .*Rør her\.$/.test(await says()), 'the table says that it is ready', await says());
  await p.click('#version', { timeout: 20000 });
  await p.waitForFunction(() => 'next' in document.body.dataset && window.__ready === true, null, { timeout: 60000, polling: 100 }).catch(() => {});
  check(await isNew(), 'the next start is the new version', await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return `waiting ${r.waiting?.state}, active ${r.active?.state}`; }));
  const newest = await p.waitForFunction(() => document.getElementById('version')?.textContent.endsWith('den nyeste'), null, { timeout: 20000, polling: 200 }).catch(() => null);
  check(!!newest, 'and then that this is the newest', await says());
  const names = await p.evaluate(() => caches.keys());
  check(names.length === 3 && names.includes('other-app-v1') && names.some((n) => n.includes('/else/')), 'old files are gone, other apps are left alone', names.join(' | '));
  // The root of the live site has a worker that empties every cache on the origin.
  await p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
  await p.reload(); await ready(p);
  const back = await p.waitForFunction(async (want) => { const n = (await caches.keys()).find((k) => k.endsWith(location.pathname)); return !!n && (await (await caches.open(n)).keys()).length === want; }, all.want, { timeout: 20000, polling: 200 }).catch(() => null);
  await s.stop(); await p.context().setOffline(true);
  const alone = await p.reload().then(() => ready(p)).then(() => true, () => false);
  check(!!back && alone, 'caches emptied by a neighbour: whole again after one start, and offline works');
  check(away.length === 0, 'nothing ever left the origin', away.join(' '));
  check(p.errors.length === 0, 'no errors on the page', p.errors[0]);
} catch (e) { check(false, 'ran to the end', e.message); }
await b.close(); await s.close();
console.log(failed ? `FAIL (${failed})` : 'PASS');
process.exit(failed ? 1 : 0);
