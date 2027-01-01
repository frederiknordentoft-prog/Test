// node tests/ids.mjs  Safari on iPad gives fingers large negative ids. A held finger must pour all the same.
import { serve, launch } from '../tools/shoot.mjs'; import assert from 'node:assert/strict';
const s = await serve(), b = await launch();
const held = async (id) => {
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }); await p.goto(`${s.base}/dev/toy.html?toy=sand&secs=999&fresh=1`); await p.waitForSelector('canvas'); await p.waitForTimeout(300);
  const grains = () => p.evaluate(() => { let n = 0; const A = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter((c) => c !== '\\').join(''); for (const c of __toy().save().s) { const k = A.indexOf(c); if (k >= 15) n += k % 15 + 1; } return n; });
  const ev = (t) => p.evaluate(([t, id]) => { document.querySelector('canvas').dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: 590, clientY: 300, bubbles: true, cancelable: true })); }, [t, id]);
  const a = await grains(); await ev('pointerdown'); await p.waitForTimeout(2500); const c = await grains(); await ev('pointerup'); await p.waitForTimeout(900); const d = await grains(); await p.waitForTimeout(600); const e = await grains(); await p.close(); return [c - a, e - d];
};
for (const id of [7, 0, -1, -1518413523]) { const [poured, after] = await held(id); console.log('finger', id, 'poured', poured, 'after lift', after); assert.ok(poured > 800, 'a held finger must keep pouring'); assert.ok(after < 50, 'and stop when it lifts'); }
await b.close(); s.close();
