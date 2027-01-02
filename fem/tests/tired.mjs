// node tests/tired.mjs [toy]  A tired iPad: a screen counts in whole frames, so one small step down often shows no gain. Every toy must go far enough down to find it,
// and go back to sharp where fewer pixels do not help (Low Power Mode is 30 fps). Time is made up here, so it does not depend on the machine.
import { serve, launch } from '../tools/shoot.mjs'; import assert from 'node:assert/strict';
const s = await serve(process.env.ROOT || undefined), b = await launch(), only = process.argv[2];
const run = async (toy, good) => {
  const c = await b.newContext({ viewport: { width: 420, height: 320 }, deviceScaleFactor: 2 }), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript((good) => {
    for (const G of [WebGLRenderingContext, WebGL2RenderingContext]) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (G.prototype[k]) G.prototype[k] = () => {};   // the picture does not matter here, only its size
    let t = performance.now(), n = 0; self.__n = () => n; const real = self.requestAnimationFrame.bind(self); performance.now = () => t;
    self.requestAnimationFrame = (f) => real(() => { const k = [...document.querySelectorAll('canvas')].reduce((m, c) => Math.max(m, c.clientWidth ? c.width / c.clientWidth : 0), 0); self.__k = k; n++; t += k > good ? 33.34 : 16.67; f(t); });
  }, good);
  await p.goto(`${s.base}/dev/toy.html?toy=${toy}&secs=9999&fresh=1`); await p.waitForSelector('canvas'); let down = 9;
  await p.evaluate(() => { const c = document.querySelector('canvas'); let i = 0; const ev = (t) => c.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: 210 + 150 * Math.sin(i / 23), clientY: 180 + 80 * Math.cos(i / 17), bubbles: true, cancelable: true })); ev('pointerdown'); setInterval(() => { i++; ev(i % 200 === 0 ? 'pointerup' : i % 200 === 80 ? 'pointerdown' : 'pointermove'); }, 16); });   // the pause lets the dominoes fall
  for (let i = 0; i < 450 && (await p.evaluate(() => __n())) < 900; i++) { down = Math.min(down, await p.evaluate(() => __k)); await p.waitForTimeout(60); }
  const r = await p.evaluate(() => [__k, __n()]); await c.close(); assert.deepEqual(errs, []); return [r[0], down, r[1]];
};
// How far down each must be for the heavy case to run well: a little above its lowest.
const LOW = { kemi: 1.3, bobler: 1.3, slim: 1.3, kugler: 1.3, perler: 1.3, sand: 1.55, domino: 1.35 };
await Promise.all(Object.entries(LOW).filter(([t]) => !only || t === only).map(async ([toy, low]) => {
  const [[k, , n], [k2, down, n2]] = await Promise.all([run(toy, low), run(toy, 0)]); console.log(toy.padEnd(7), 'heavy: settles at', k.toFixed(2), `(${n})`, ' always 30 fps: down to', down.toFixed(2), 'and back at', k2.toFixed(2), `(${n2})`);
  if (!process.env.LOOK) { assert.ok(k <= low, toy + ' must find the size that runs'); assert.ok(k2 > 1.9, toy + ' must be sharp again where it does not help'); }
}));
await b.close(); s.close();
