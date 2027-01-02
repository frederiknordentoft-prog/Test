// node tests/ids.mjs [toy]  Safari on iPad gives fingers large negative ids. A held finger must work all the same, in every toy that is held.
import { serve, launch } from '../tools/shoot.mjs'; import assert from 'node:assert/strict';
const s = await serve(), b = await launch(), only = process.argv[2];
const held = async (id, wet) => {
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }), errs = []; p.on('pageerror', (e) => errs.push(String(e))); await p.goto(`${s.base}/dev/toy.html?toy=sand&secs=999&fresh=1`); await p.waitForSelector('canvas'); await p.waitForTimeout(300);
  const amount = () => p.evaluate(() => { const v = __toy().save(); let n = 0; const A = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter((c) => c !== '\\').join(''); for (const c of v.s) { const k = A.indexOf(c); if (k >= 15) n += k % 15 + 1; } return [n, v.w?.v || 0]; });
  const ev = (t, sel = 'canvas', x = 590, y = 300) => p.evaluate(([t, id, sel, x, y]) => { document.querySelector(sel).dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })); }, [t, id, sel, x, y]);
  if (wet) { await ev('pointerdown', 'button[aria-label=Vand]', 0, 0); await ev('pointerup', 'button[aria-label=Vand]', 0, 0); }
  const k = wet ? 1 : 0, a = await amount(); await ev('pointerdown'); await p.waitForTimeout(2500); const c = await amount(); await ev('pointerup'); await p.waitForTimeout(1200); const d = await amount(); await p.waitForTimeout(600); const e = await amount();
  await p.evaluate(() => __remake()); const r = await amount(); assert.ok(Math.abs(r[0] - e[0]) < 60 && Math.abs(r[1] - e[1]) < 60, `kept between visits: ${e} -> ${r}`);
  assert.equal(await p.getAttribute('button[aria-label=Vand]', 'aria-pressed'), String(!!wet)); assert.deepEqual(errs, []); await p.close(); return [c[k] - a[k], e[k] - d[k], c[1 - k] - a[1 - k]];
};
if (!only || only === 'sand') for (const wet of [false, true]) for (const id of [7, 0, -1, -1518413523]) { const [poured, after, other] = await held(id, wet); console.log(wet ? 'water' : 'sand', 'finger', id, 'poured', poured, 'after lift', after); assert.ok(poured > 800, 'a held finger must keep pouring'); assert.ok(after < 50, 'and stop when it lifts'); assert.ok(Math.abs(other) < 60, 'only what was chosen'); }
// Those that came in 1.5 and 1.6: something must keep happening under a still finger, and leave it alone afterwards.
const Y = { bobler: [500, 260], slim: [590, 430], kugler: [760, 330], kemi: [590, 430] };
await Promise.all(Object.entries(Y).filter(([t]) => !only || t === only).map(async ([toy, [x, y]]) => {
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }), errs = []; p.on('pageerror', (e) => errs.push(String(e))); await p.goto(`${s.base}/dev/toy.html?toy=${toy}&secs=999&fresh=1`); await p.waitForSelector('canvas'); await p.waitForTimeout(600);
  const ev = (t) => p.evaluate(([t, x, y]) => document.querySelector('canvas').dispatchEvent(new PointerEvent(t, { pointerId: -1518413523, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })), [t, x, y]);
  const look = async () => (await p.screenshot({ clip: { x: x - 110, y: y - 110, width: 220, height: 220 } })).toString('base64'), diff = (a, c) => p.evaluate(async ([a, c]) => { const px = async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const k = document.createElement('canvas'); k.width = k.height = 220; const g = k.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, 220, 220).data; }, A = await px(a), C = await px(c); let n = 0; for (let i = 0; i < A.length; i += 4) n += Math.abs(A[i] - C[i]) + Math.abs(A[i + 1] - C[i + 1]) + Math.abs(A[i + 2] - C[i + 2]); return n / (220 * 220 * 3); }, [a, c]);
  const a = await look(); await ev('pointerdown'); await p.waitForTimeout(1600); const c = await look(); await p.waitForTimeout(2500); const d = await look(); await ev('pointerup'); const one = await diff(a, c), two = await diff(c, d);
  console.log(toy, 'held: changed', one.toFixed(1), 'then', two.toFixed(1)); assert.ok(one > 2 && two > 0.4, toy + ' must answer a held finger and go on'); await p.evaluate(() => __remake()); await p.waitForTimeout(300); assert.deepEqual(errs, []); await p.close();
}));
await b.close(); s.close();
