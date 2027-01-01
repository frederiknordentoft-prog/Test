// node tests/ids.mjs  Safari on iPad gives fingers large negative ids. A held finger must pour all the same, sand as well as water.
import { serve, launch } from '../tools/shoot.mjs'; import assert from 'node:assert/strict';
const s = await serve(), b = await launch();
const held = async (id, wet) => {
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }), errs = []; p.on('pageerror', (e) => errs.push(String(e))); await p.goto(`${s.base}/dev/toy.html?toy=sand&secs=999&fresh=1`); await p.waitForSelector('canvas'); await p.waitForTimeout(300);
  const amount = () => p.evaluate(() => { const v = __toy().save(); let n = 0; const A = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter((c) => c !== '\\').join(''); for (const c of v.s) { const k = A.indexOf(c); if (k >= 15) n += k % 15 + 1; } return [n, v.w?.v || 0]; });
  const ev = (t, sel = 'canvas', x = 590, y = 300) => p.evaluate(([t, id, sel, x, y]) => { document.querySelector(sel).dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })); }, [t, id, sel, x, y]);
  if (wet) { await ev('pointerdown', 'button[aria-label=Vand]', 0, 0); await ev('pointerup', 'button[aria-label=Vand]', 0, 0); }
  const k = wet ? 1 : 0, a = await amount(); await ev('pointerdown'); await p.waitForTimeout(2500); const c = await amount(); await ev('pointerup'); await p.waitForTimeout(1200); const d = await amount(); await p.waitForTimeout(600); const e = await amount();
  await p.evaluate(() => __remake()); const r = await amount(); assert.ok(Math.abs(r[0] - e[0]) < 60 && Math.abs(r[1] - e[1]) < 60, `kept between visits: ${e} -> ${r}`);
  assert.equal(await p.getAttribute('button[aria-label=Vand]', 'aria-pressed'), String(!!wet)); assert.deepEqual(errs, []); await p.close(); return [c[k] - a[k], e[k] - d[k], c[1 - k] - a[1 - k]];
};
for (const wet of [false, true]) for (const id of [7, 0, -1, -1518413523]) { const [poured, after, other] = await held(id, wet); console.log(wet ? 'water' : 'sand', 'finger', id, 'poured', poured, 'after lift', after); assert.ok(poured > 800, 'a held finger must keep pouring'); assert.ok(after < 50, 'and stop when it lifts'); assert.ok(Math.abs(other) < 60, 'only what was chosen'); }
await b.close(); s.close();
