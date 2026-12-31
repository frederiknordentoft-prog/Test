// The second chapter with real touches: an old finished book goes on, several creatures work together, and all the tools have room.
// node tools/e2e-forest.mjs [dev]. Ends with PASS or FAIL. Runs after e2e.mjs, never beside it.
import { tmpdir } from 'node:os';
import { start } from './player.mjs';

const t0 = Date.now(), g = await start({ mode: process.argv[2] ?? 'dist' }), { page } = g;
let failed = 0;
const say = (mark, what) => console.log(`${mark}  ${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${what}`);
const check = (ok, what, more) => { if (!ok) failed++; say(ok ? 'ok  ' : 'FAIL', ok || more === undefined ? what : `${what}  (${JSON.stringify(more)})`); };
const kv = (key) => page.evaluate(async (key) => {
  const db = await new Promise((r) => { const q = indexedDB.open('dagmars-verden'); q.onsuccess = () => r(q.result); }), q = db.transaction('kv').objectStore('kv').get(key);
  const v = await new Promise((r) => { q.onsuccess = () => r(q.result); });
  db.close();
  return v;
}, key);
const who = () => page.evaluate(() => { const s = window.__game.stage; return { hero: s.hero.drawing.id, x: s.run.body.x, others: s.dwellers.filter((d) => !d.leaving).map((d) => ({ id: d.who.drawing.id, x: d.body.x })) }; });
const touch = async (id) => { await g.tap(...await page.evaluate((id) => { const s = window.__game.stage, { f } = s, b = s.dwellers.find((d) => d.who.drawing.id === id).body, k = f.ppt / f.dpr; return [innerWidth / 2 + (b.x - f.camX) * k, innerHeight / 2 + (b.y - 0.4 * b.shape.height - f.camY) * k]; }, id)); };
const tools = () => page.evaluate(() => { const { rect: r, items, size } = window.__game.sheet; return items.map((i) => ({ id: i.id, x: r.x + i.x, y: r.y + i.y, r: 30 * size })); });
/** Everything can be seen and touched: inside the screen, and no two things on top of each other. */
const roomy = (all, w, h) => all.every((a) => a.x > a.r - 12 && a.x < w - a.r && a.y > 0 && a.y < h - a.r) && all.every((a, i) => all.slice(i + 1).every((b) => Math.hypot(a.x - b.x, a.y - b.y) > 1.5 * a.r));

try {
  await g.seed({ page: 'shore', hero: 'cat', old: true });
  const book = await page.evaluate(() => { const { finished, inks, pages } = window.__game.book; return { finished, inks, pages: pages.length }; }), at = await g.state();
  check(at.page === 'gale' && at.x > 55, 'a book that ended after four pages opens where it now goes on', at);
  check(!book.finished && book.pages === 8 && book.inks.includes('graphite'), 'it is not finished any more, and has the graphite the pond asks for', book);
  await g.press(1100, 400); await g.until(() => window.__game.mode === 'field' || window.__game.stage?.page.id === 'pond', 30); await g.lift();
  if ((await g.state()).mode === 'field') { await g.run(9); await g.tap(600, 400); }
  await g.until(() => window.__game.mode === 'page' && window.__game.stage.page.id === 'pond', 30); await g.run(0.5);
  check(!(await g.state()).restored, 'over the edge of page 4 lies page 5');
  await g.glCheck();
  await g.load(); await g.run(1.5); await g.tap(590, 430); await g.until(() => window.__game.mode === 'page', 20);
  check((await g.state()).page === 'pond', 'and there the book opens the next time', await g.state());

  await g.seed({ page: 'lever', hero: 'cat', done: 'before', others: [['spider', 'lever'], ['giraffe', 'lever']] });
  await g.hold(1, () => window.__game.stage.run.body.x > 23.5, { limit: 12 }); await g.run(0.5);
  const a = await who();
  await touch('d0'); await g.run(0.5);
  const b = await who(), left = b.others.find((o) => o.id === 'd99');
  check(a.hero === 'd99' && b.hero === 'd0' && Math.abs(left.x - a.x) < 0.05 && b.others.length === 2, 'a touch on another creature: that one is led, and the first stays on the trunk', [a, b]);
  await g.press(1100, 400); await g.run(1.2); await g.lift(); await g.run(0.6);
  const c = await who();
  check(c.x > b.x + 1 && Math.abs(c.others.find((o) => o.id === 'd99').x - a.x) < 0.05, 'a finger leads it on, and only it', [b, c]);
  await g.tap(75, 755); await g.run(1.5);
  const ball = (await tools()).find((i) => i.id === 'blank');
  await g.tap(ball.x, ball.y); await g.run(1); await g.draw('snake'); await g.wake(); await g.until(() => window.__game.stage.hero && !window.__game.stage.awake, 20);
  const d = await who();
  check(d.others.length === 2 && d.others.some((o) => o.id === 'd99' && Math.abs(o.x - a.x) < 0.05), 'somebody new: never more than three, and whoever stands on the trunk still does', d);
  await page.waitForTimeout(200);
  const place = await kv('place:b');
  check(place.hero === d.hero && place.others.length === 2, 'stored: who is led, and who is with it', place);
  await g.shot(`${tmpdir()}/dagmar-e2e-flock.png`);

  const all = ['shore', 'chasm', 'crevice', 'gale', 'pond', 'lever', 'trunk', 'sleeper'];
  await g.seed({ page: 'shore', hero: 'cat', done: all });
  await g.tap(75, 755); await g.run(8);
  const pad = await tools();
  check(pad.length === 15 && roomy(pad, 1180, 820), 'four inks, eight pans, rubber, arrow and ball have room beside the sheet', pad);
  const [night, ball2] = ['night', 'blank'].map((id) => pad.find((i) => i.id === id));
  await g.tap(night.x, night.y); check(await page.evaluate(() => window.__game.sheet.tool.pigment) === 'night', 'the eighth pan can be picked');
  await g.tap(ball2.x, ball2.y); await g.run(0.6); check(await page.evaluate(() => window.__game.sheet.drawing.length) === 0, 'and the ball still clears the sheet');
  await g.shot(`${tmpdir()}/dagmar-e2e-tools.png`);
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(1200); await g.run(0.5);
  check(roomy(await tools(), 844, 390), 'on a telephone held sideways too', await tools());
  await g.glCheck();
} catch (e) { check(false, e.message); await g.shot(`${tmpdir()}/dagmar-e2e-forest.png`).catch(() => {}); }
check(page.errors.length === 0, 'no errors on the page or in WebGL', page.errors.slice(0, 3));
await g.close();
console.log(failed ? `FAIL: ${failed}` : 'PASS');
process.exit(failed ? 1 : 0);
