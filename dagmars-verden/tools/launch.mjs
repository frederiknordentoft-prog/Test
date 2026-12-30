// node tools/launch.mjs [out dir] - opens the production build cold, the way a person does: the game's own clock, no test hooks. Is there something to see?
// One at a time: software WebGL takes the whole machine.
import { launch, newPage } from './browser.mjs';
import { serveBuilt } from './static.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = process.argv[2], s = await serveBuilt(), SIZES = { 'phone-upright': [390, 664], 'phone-sideways': [750, 342], 'tablet-upright': [820, 1106] };
if (out) mkdirSync(out, { recursive: true });
let failed = 0;
const check = (ok, what, more) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${ok ? '' : `  (${more})`}`); };
/** Average light of the middle of the screen, 0..255. An unlit table is below 5. */
const light = (p, png) => p.evaluate(async (d) => {
  const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${d}`)).blob()), c = new OffscreenCanvas(32, 32).getContext('2d');
  c.drawImage(i, i.width / 4, i.height / 4, i.width / 2, i.height / 2, 0, 0, 32, 32);
  const q = c.getImageData(0, 0, 32, 32).data; let n = 0; for (let k = 0; k < q.length; k += 4) n += (q[k] + q[k + 1] + q[k + 2]) / 3; return n / 1024;
}, png);
/** Software WebGL is slow; the lamp needs 1.8 s of game time. */
async function lit(p, name) {
  let l = 0, png;
  for (let i = 0; i < 40 && l < 25; i++) { await p.waitForTimeout(1000); png = (await p.screenshot({ timeout: 60000 })).toString('base64'); l = await light(p, png); }
  if (out) writeFileSync(`${out}/${name}.png`, Buffer.from(png, 'base64'));
  return l;
}
const b = await launch();
for (const [name, [w, h]] of Object.entries(SIZES)) {
  const p = await newPage(b, { w, h, dpr: 1 });
  try {
    await p.goto(s.url); await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000, polling: 100 });
    const l = await lit(p, name), asks = () => p.evaluate(() => getComputedStyle(document.getElementById('turn')).display !== 'none');
    check(l >= 25, `${name}: the table is lit`, l.toFixed(1));
    check(await asks() === h > w, `${name}: asks to be turned only when upright`);
    if (h > w) {
      await p.setViewportSize({ width: h, height: w }); await p.waitForTimeout(1500);
      const t = await lit(p, `${name}-turned`);
      check(t >= 25 && !(await asks()), `${name}: turned, it is ready to play`, t.toFixed(1));
    }
    check(p.errors.length === 0, `${name}: no errors`, p.errors[0]);
  } catch (e) { check(false, name, e.message); }
  await p.context().close();
}
await b.close(); await s.close();
console.log(failed ? `FAIL (${failed})` : 'PASS');
process.exit(failed ? 1 : 0);
