// node tests/chaos.mjs [seconds] [seed] [toy]  With a toy it starts there, 30 s of it.  Several fingers tap at random and fast, the app turns and hides. It must never throw and never get stuck.
import { serve, launch } from '../tools/shoot.mjs';
const secs = +(process.argv[2] || 45), s = await serve(), b = await launch(), c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(), errs = [];
let x = +(process.argv[3] || 1); const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
p.on('pageerror', (e) => errs.push(e.stack || String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await p.goto(s.base + '/'); await p.waitForTimeout(500);
await p.evaluate((toy) => { const raw = JSON.parse(localStorage.getItem('fem.v1') || '{}'); localStorage.setItem('fem.v1', JSON.stringify({ ...raw, v: 1, set: { ...(raw.set || {}), play: toy ? 6 : 1.2 }, ...(toy ? { toy, owed: Array(8).fill(1) } : {}) })); }, process.argv[4]); await p.reload(); await p.waitForTimeout(500);
const cdp = await c.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }), end = Date.now() + secs * 1000; let n = 0, rounds = 0;
while (Date.now() < end) {
  const size = p.viewportSize(), out = rnd() < 0.04, spots = await p.evaluate((out) => [...document.querySelectorAll(out ? 'button' : 'button:not(.icon):not(.shelf):not(.tool):not(.tally):not(.done)')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }).filter(([a, b]) => a > 0 && b > 0 && a < innerWidth && b < innerHeight), out);
  const pts = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => (spots.length && rnd() < 0.8 ? spots[Math.floor(rnd() * spots.length)] : [rnd() * size.width, rnd() * size.height]));
  await touch('touchStart', pts); if (rnd() < 0.2) await touch('touchMove', pts.map(([a, b]) => [Math.min(size.width - 1, a + 60), b])); await touch(rnd() < 0.05 ? 'touchCancel' : 'touchEnd', []); n++;
  if (rnd() < 0.5) await p.waitForTimeout(rnd() * 260); if (rnd() < 0.01) await p.setViewportSize(size.width > size.height ? { width: 820, height: 1180 } : { width: 1180, height: 820 });
}
// From wherever it is, she must be able to get on.
const state = () => p.evaluate(() => document.querySelector('.screen')?.className + '|' + localStorage.getItem('fem.v1').length + '|' + document.querySelector('.stage')?.textContent);
rounds = await p.evaluate(() => JSON.parse(localStorage.getItem('fem.v1')).sets); let ok = false;
const t0 = Date.now(); for (let i = 0; i < 80 && !ok; i++) { ok = await p.evaluate(() => !!document.querySelector('.home .panel')); if (!ok) { const r = await p.evaluate(() => { const e = document.querySelector('.bar .icon'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + 20, r.top + 20]; }); if (r) { await touch('touchStart', [r]); await touch('touchEnd', []); } await p.waitForTimeout(700); } }
console.log(n, 'touches,', rounds, 'sets,', ok ? `home again after ${((Date.now() - t0) / 1000).toFixed(0)} s` : 'STUCK at ' + (await state()), errs.length ? 'ERRORS\n' + [...new Set(errs)].slice(0, 5).join('\n') : 'no errors'); await b.close(); s.close(); process.exit(ok && !errs.length ? 0 : 1);
