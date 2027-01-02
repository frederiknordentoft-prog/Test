// The last page with real touches: everybody comes, Viskeren gets a face, the book ends; and then the free page.
// node tools/e2e-finale.mjs [dist|dev] [come|again|free|many]: all four without the second word. Ends with PASS or FAIL. Runs after e2e-night.mjs, never beside it.
import { tmpdir } from 'node:os';
import { golden, start } from './player.mjs';

const [, , mode = 'dist', part] = process.argv, t0 = Date.now(), g = await start({ mode }), { page } = g;
let failed = 0;
const say = (mark, what) => console.log(`${mark}  ${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${what}`);
const check = (ok, what, more) => { if (!ok) failed++; say(ok ? 'ok  ' : 'FAIL', ok || more === undefined ? what : `${what}  (${JSON.stringify(more)})`); };
/** What storage holds, read past the game. */
const stored = (key) => page.evaluate(async (key) => {
  const db = await new Promise((r) => { const q = indexedDB.open('dagmars-verden'); q.onsuccess = () => r(q.result); }), t = db.transaction(['books', 'drawings', 'kv']);
  const ask = (q) => new Promise((r) => { q.onsuccess = () => r(q.result); }), [books, drawings, kv] = await Promise.all([ask(t.objectStore('books').getAll()), ask(t.objectStore('drawings').getAll()), ask(t.objectStore('kv').get(`${key}:b`))]);
  db.close();
  const b = books[0];
  return { kv, drawings: drawings.map((d) => ({ id: d.id, lines: d.strokes.length })), face: b.face?.length, ended: b.ended, white: b.pages.find((p) => p.pageId === 'white')?.restored };
}, key);
const now = () => page.evaluate(() => { const { stage: s, sheet, mode, scene } = window.__game, t = s.page.things, b = s.run.body; return { mode, scene: scene.mode, page: s.page.id, act: t.act, guests: t.guests, there: t.there, stair: t.stair, lift: t.lift, x: b.x, y: b.y, who: s.hero.drawing.id, lines: s.hero.drawing.strokes.length, sheet: sheet.isOpen, on: sheet.strokes?.length }; });
const act = (n) => `window.__game.stage.page.things.act >= ${n}`;
/** Somewhere else on the page, to save the walk. */
const put = (x) => page.evaluate((x) => { const s = window.__game.stage, b = s.run.body; b.x = b.px = x; b.y = b.py = s.floor(x) - 0.3; b.mode = 'air'; b.vy = 0; b.ledge = -1; s.cam.cut = true; }, x);
const at = (x, y) => page.evaluate(([x, y]) => { const { f } = window.__game; return [((x - f.camX) * f.ppt + f.resX / 2) / f.dpr, ((y - f.camY) * f.ppt + f.resY / 2) / f.dpr]; }, [x, y]);
const wake = async () => { await g.run(2.4); await g.tap(...await g.onSheet(15.4, 11.4)); await g.run(0.1); };
const climb = async () => { await put(50); await g.hold(1, act(1), { limit: 10 }); await g.until(act(3), 50); await g.hold(1, act(4), { limit: 30 }); await g.until(act(5), 15); };

try {
  if (!part || part === 'come') {
    await g.seed({ page: 'white', hero: 'cat', done: 'before', others: [['horse', 'shore'], ['bird', 'gale'], ['snake', 'deep']] });
    const first = await now();
    check(first.page === 'white' && first.act === 0 && first.guests === 3, 'after page 12 everything is white, and three are on their way', first);
    await put(46); await g.hold(1, act(1), { limit: 10 });
    const seen = await now(); await g.press(1100, 400); await g.run(1.5);
    check(Math.abs((await now()).x - seen.x) < 1.5, 'it is seen, and stands still'); await g.lift();
    await g.until(act(2), 8); check((await now()).there === 0, 'then they come');
    await g.until(act(3), 50); await g.run(1);
    const stair = await now(); check(stair.there === 3 && stair.stair > 1, 'and there is a stair', stair);
    await g.hold(1, act(4), { limit: 30 }); await g.until(act(5), 15);
    const up = await now(); check(up.lift === 1 && up.y < -8, 'the hand has lifted it', up);
    await g.run(2.4); check((await now()).sheet && (await now()).on === 0, 'the sheet unfolds by itself, empty');
    await g.shot(`${tmpdir()}/dagmar-e2e-sheet.png`);
    const [a, b] = [await g.onSheet(5, 4), await g.onSheet(6, 5)];
    await g.stroke([a, [a[0] + 30, a[1] + 10], b]); await g.run(0.2);
    await g.tap(20, 20); await g.run(1.5); check(!(await now()).sheet, 'it can be put away');
    await g.tap(600, 400); await g.run(1.5);
    const again = await now(); check(again.sheet && again.on === 1, 'and a touch brings it back with what was on it', again);
    check((await stored('face')).kv?.length === 1, 'the draft is kept by itself');
    await g.draw('only-eyes'); await wake();
    const saved = await stored('face');
    check(saved.white && saved.face > 1 && !saved.kv, 'with its eyes still shut it is all saved', saved);
    check(saved.drawings.length === 4 && saved.drawings.find((d) => d.id === 'd99').lines === golden('cat').strokes.length, 'and nobody else was drawn over', saved.drawings);
    await g.until(act(7), 10); await g.run(8); await g.glCheck(); await g.shot(`${tmpdir()}/dagmar-e2e-land.png`);
    check(await page.evaluate(() => window.__game.stage.finale.crowd.all.every((q) => q.wx > 38 && q.wx < 104)), 'all of the land, and everybody is still in it, on dry ground');
    await g.run(4); await g.tap(400, 200); await g.until(() => window.__game.mode === 'table', 3); await g.until(() => window.__game.scene.mode === 'back', 20);
    check(typeof (await stored('face')).ended === 'string', 'a touch, and the book closes and lies on its face, with its day');
    await g.glCheck(); await g.shot(`${tmpdir()}/dagmar-e2e-back.png`);
  }
  if (!part || part === 'again') {
    const others = [['horse', 'shore'], ['bird', 'gale'], ['snake', 'deep']];
    await g.seed({ page: 'white', hero: 'cat', done: 'before', others, sketch: 'only-eyes' });
    const half = await now(); check(half.act === 5 && half.lift === 1 && half.y < -8, 'closed while the face was drawn, it opens up on the hand', half);
    await g.run(3); const sheet = await now(); check(sheet.sheet && sheet.on === golden('only-eyes').strokes.length && sheet.there === 3, 'and the sheet comes with what was on it', sheet);
    // Closed just after it was drawn: nobody has seen it wake.
    await g.seed({ page: 'white', hero: 'cat', done: 'before', others, face: 'only-eyes' });
    check((await now()).act === 6, 'closed while it woke, it wakes once more', await now());
    await g.until(act(7), 10); await g.run(11); await g.tap(400, 200); await g.until(() => window.__game.scene.mode === 'back', 20);
    check(!!(await stored('face')).ended, 'and then the book ends');
  }
  if (!part || part === 'free') {
    await g.seed({ page: 'white', hero: 'cat', done: 'before', others: [['horse', 'shore'], ['bird', 'gale'], ['snake', 'deep']], face: 'only-eyes', ended: '2026-12-01T10:00:00.000Z' });
    check((await now()).act === 8 && (await now()).page === 'white', 'a book that has ended opens on the free page', await now());
    await put(66);
    const who = async () => page.evaluate(() => { const { stage: s, f } = window.__game, { crowd } = s.finale; const b = crowd.bodies.find((q) => Math.abs(q.x - f.camX) < f.resX / f.ppt / 2 - 2 && Math.abs(q.x - s.run.body.x) > 6 && crowd.at(q.x, q.y - q.shape.height / 2)); return b ? [b.x, b.y - b.shape.height / 2] : null; });
    let them = null;
    for (let i = 0; i < 30 && !(them = await who()); i++) { await g.run(0.5); if (i % 6 === 5) await put(66 - 10 * (i / 6)); }
    if (them) { await g.tap(...await at(...them)); await g.run(0.3); }
    const led = await now(); check(led.who !== 'd99' && led.guests === 3, 'a touch, and it is another one that is led', [them, led]);
    await put(77); await g.until(() => window.__game.stage.page.things.lift === 1, 12); await g.run(2);
    check(await page.evaluate(() => window.__game.f.resX / window.__game.f.ppt > 80), 'from the palm one sees all of the land'); await g.shot(`${tmpdir()}/dagmar-e2e-free.png`);
    await put(66); await g.run(3);
    const sky = (k) => page.evaluate((k) => { const s = window.__game.stage.world.heavens[k]; return [(s.x + 1) / 2 * innerWidth, (s.y + 1) / 2 * innerHeight]; }, k), sun = await sky('sun');
    await g.press(...sun); for (let i = 1; i <= 6; i++) { await g.slide(sun[0] + (1175 - sun[0]) * i / 6, sun[1]); await g.run(0.1); } await g.lift(); await g.run(2);
    const x = (await now()).x; check(await page.evaluate(() => window.__game.stage.world.heavens.night) > 0.5 && Math.abs(x - 66) < 3, 'the sun goes down by a finger, and nobody walks after it', x);
    const cloud = await page.evaluate(() => { const { stage: { world: { heavens: h } }, f } = window.__game; for (const c of h.clouds) { const q = [(c.x + 1) / 2 * innerWidth, (c.y + 1) / 2 * innerHeight]; if (q[0] > 20 && q[0] < innerWidth - 20 && h.hit(f, ...q) === 'cloud' && !window.__game.stage.finale.crowd.at(...q)) return q; } return null; });
    const was = await page.evaluate(() => window.__game.stage.world.heavens.weather); if (cloud) await g.tap(...cloud); await g.run(0.3);
    check(await page.evaluate(() => window.__game.stage.world.heavens.weather) !== was && (await stored('sky')).kv?.hour > 18, 'a cloud brings other weather, and the evening is kept', [cloud, was]);
    await put(66); await g.run(1.5);
    await g.tap(...await at(82, -15)); await g.run(1.8); check((await now()).sheet && (await now()).on === golden('only-eyes').strokes.length, 'a touch on its face brings the face', await now());
    await g.stroke([await g.onSheet(6, 9), await g.onSheet(8, 10), await g.onSheet(10, 9)]); await wake(); await g.run(7);
    check((await stored('face')).face === golden('only-eyes').strokes.length + 1 && (await now()).act === 8, 'and it is drawn anew', await stored('face'));
    // Lines on the sheet of somebody, who is then left.
    await put(66); await g.run(0.5); await page.keyboard.press('KeyE'); await g.run(1.2); const had = (await now()).on, who2 = (await now()).who;
    await g.stroke([await g.onSheet(2, 2), await g.onSheet(4, 2.5), await g.onSheet(6, 2)]); await g.run(0.3); await g.tap(1160, 500); await g.run(1.2);
    await page.evaluate(() => { const s = window.__game.stage; s.leadGuest(s.finale.crowd.all.find((q) => q.who).who); }); await g.run(0.5);
    await page.waitForTimeout(300); await g.load(); await g.run(1.5); await g.tap(590, 430); await g.until(() => window.__game.mode === 'page', 20); await g.run(1);
    check(await page.evaluate((id) => window.__game.stage.finale.sheets[id]?.length, who2) === had + 1, 'lines on the sheet of somebody who was left are still there', [who2, had]);
    await g.tap(1120, 30); await g.until(() => window.__game.mode === 'table' && window.__game.scene.mode === 'table', 20); await g.run(1);
    await g.tap(590, 430); await g.until(() => window.__game.mode === 'page', 20);
    check((await now()).page === 'white', 'and opens there again', await now());
    await put(160); await g.hold(1, () => window.__game.mode !== 'page', { limit: 10 });
    await g.until(() => window.__game.mode === 'field' || window.__game.stage.page.id === 'shore', 30);
    if ((await g.state()).mode === 'field') { await g.run(9); await g.tap(600, 400); }
    await g.until(() => window.__game.mode === 'page' && window.__game.stage.page.id === 'shore', 30); await g.run(0.3);
    await g.hold(-1, () => window.__game.mode !== 'page', { limit: 8 }); await g.until(() => window.__game.mode === 'page' && window.__game.stage.page.id === 'white', 30);
    check((await now()).x > 150, 'past the last page lies the first, and before the first the last', await now()); await g.glCheck();
  }
  if (!part || part === 'many') {
    for (const everybody of [0, 25, 80]) {
      await g.seed({ page: 'white', hero: 'stickman', done: 'before', everybody }); await climb();
      const end = await now(); check(end.guests === everybody && end.act === 5, `${everybody} of them, and it gets up to the face`, end);
      const ms = await page.evaluate(() => { const { stage: { finale }, f } = window.__game, t = performance.now(); for (let i = 0; i < 60; i++) { finale.step(null); finale.crowd.update(f, 1); } return (performance.now() - t) / 60; });
      say('    ', `${ms.toFixed(1)} ms of script for them in a frame`);
      await g.glCheck(); await g.shot(`${tmpdir()}/dagmar-e2e-many-${everybody}.png`);
    }
  }
} catch (e) { check(false, e.message); await g.shot(`${tmpdir()}/dagmar-e2e-finale.png`).catch(() => {}); }
check(page.errors.length === 0, 'no errors on the page or in WebGL', page.errors.slice(0, 3));
await g.close();
console.log(failed ? `FAIL: ${failed}` : 'PASS');
process.exit(failed ? 1 : 0);
