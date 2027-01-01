// node tools/kept.mjs [out dir] - much of the picture is kept from one frame to the next. Is what is kept ever out of date?
// The same scenes twice, with nearly every frame drawn as on a real iPad, and drawn only where a photograph is taken. The photographs must be alike.
import { mkdirSync, writeFileSync } from 'node:fs';
import { start } from './player.mjs';

const out = process.argv[2], W = 944, H = 656;
if (out) mkdirSync(out, { recursive: true });

async function play(dense) {
  const g = await start({ w: W, h: H }), { page: p } = g, shots = {};
  // Ink dries by the clock on the wall; here that is the game's own.
  const clock = () => p.evaluate(() => { performance.now = () => 1e6 + window.__game.f.time * 1000; });
  if (dense) g.run = async (seconds) => {
    for (let t = 0; t < seconds - 1e-6; t += 0.25) { await g.idle(); await p.evaluate((d) => { const game = window.__game; for (let i = Math.round(d * 60); i > 0; i--) { game.advance(1 / 60); if (i % 2) game.picture(); } }, Math.min(0.25, seconds - t)); }
  };
  const load = g.load; g.load = async () => { await load(); await clock(); };
  const shot = async (name) => {
    await p.evaluate(() => window.__game.picture()); await g.glCheck();
    shots[name] = (await p.screenshot({ timeout: 120000 })).toString('base64');
    if (out) writeFileSync(`${out}/${name}-${dense ? 'dense' : 'sparse'}.png`, Buffer.from(shots[name], 'base64'));
  };
  const line = async (x0, y0, x1, y1) => g.stroke([await g.onSheet(x0, y0), await g.onSheet((x0 + x1) / 2, (y0 + y1) / 2 + 0.3), await g.onSheet(x1, y1)]);

  await g.seed({ page: 'gale', hero: 'loose-wings', done: ['shore', 'chasm', 'crevice'] });
  await shot('page');
  await p.keyboard.press('KeyE'); await g.run(6); await shot('sheet-news');
  await line(3, 10, 6, 10); await g.run(0.5); await line(9, 10, 12, 10); await g.run(0.5); await shot('sheet-wet');
  await g.tap(...await p.evaluate(() => { const { rect: r, items } = window.__game.sheet, u = items.find((i) => i.id === 'undo'); return [r.x + u.x, r.y + u.y]; })); await g.run(3); await shot('sheet-undone');
  await g.run(4); await shot('sheet-curl');
  await g.tap(...await g.onSheet(15.4, 11.4)); await g.run(0.25); await g.idle();
  // The hole in the sheet stays where the drawing lay when it was first drawn, so one picture is due before it gets up.
  await p.evaluate(() => window.__game.picture()); await g.run(1); await shot('waking');
  await g.run(3); await shot('awake');
  await p.keyboard.press('KeyE'); await g.run(3); await shot('sheet-again');
  await g.run(2);
  await g.seed({ page: 'shore', hero: 'bird', done: ['shore', 'chasm', 'crevice', 'gale'], others: [['cat', 'shore'], ['snake', 'shore']] });
  await g.run(2); await shot('home');
  await p.keyboard.press('KeyE'); await g.run(3); await shot('home-sheet');
  const { errors } = p;
  await g.close();
  return { shots, errors };
}

const sparse = await play(false), dense = await play(true), again = await play(false);
const g = await start({ w: 100, h: 100 });
/** Share of pixels that differ clearly. */
const differ = (a, b) => g.page.evaluate(async ([a, b]) => {
  const read = async (s) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; };
  const [p, q] = [await read(a), await read(b)]; let n = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 24) n++;
  return n / (p.length / 4);
}, [a, b]);
let failed = 0;
for (const k in sparse.shots) {
  // What is out of date differs from both; somebody who is moving may have come a pixel further in one of them.
  const d = Math.min(await differ(sparse.shots[k], dense.shots[k]), await differ(again.shots[k], dense.shots[k])), noise = await differ(sparse.shots[k], again.shots[k]), ok = d < 0.004 + 2 * noise;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${k.padEnd(14)} differs ${(100 * d).toFixed(2)} %   same run twice ${(100 * noise).toFixed(2)} %`);
}
for (const r of [sparse, dense, again]) if (r.errors.length) { failed++; console.log('FAIL  page errors', r.errors[0]); }
await g.close();
console.log(failed ? `FAIL (${failed})` : 'PASS');
process.exit(failed ? 1 : 0);
