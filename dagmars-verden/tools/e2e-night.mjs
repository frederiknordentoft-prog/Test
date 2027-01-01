// The third chapter with real touches: a book of eight pages goes on into the night, light is drawn, and the hand takes a piece of somebody who runs on without it.
// node tools/e2e-night.mjs [dist|dev] [dark|hand]: both halves without the second word. Ends with PASS or FAIL. Runs after e2e-forest.mjs, never beside it.
import { tmpdir } from 'node:os';
import { PIGMENTS, start } from './player.mjs';

const [, , mode = 'dist', half] = process.argv, t0 = Date.now(), g = await start({ mode }), { page } = g;
let failed = 0;
const say = (mark, what) => console.log(`${mark}  ${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${what}`);
const check = (ok, what, more) => { if (!ok) failed++; say(ok ? 'ok  ' : 'FAIL', ok || more === undefined ? what : `${what}  (${JSON.stringify(more)})`); };
/** What storage holds of the drawings, read past the game. */
const drawings = () => page.evaluate(async () => {
  const db = await new Promise((r) => { const q = indexedDB.open('dagmars-verden'); q.onsuccess = () => r(q.result); }), q = db.transaction('drawings').objectStore('drawings').getAll();
  const all = await new Promise((r) => { q.onsuccess = () => r(q.result); });
  db.close();
  return all.map((d) => ({ id: d.id, page: d.pageId, lines: d.strokes.length, glows: d.strokes.some((s) => s.ink === 'glow') }));
});
const led = () => page.evaluate(() => { const { run, hero, whole } = window.__game.stage, b = run.body; return { id: hero.drawing.id, x: b.x, v: b.vx, mode: b.mode, limbs: hero.rig.limbs.length, lines: hero.drawing.strokes.length, whole: whole !== null, light: b.a.lightRadius }; });
const tools = () => page.evaluate(() => { const { rect: r, items, size, panSize } = window.__game.sheet; return items.map((i) => ({ id: i.id, x: r.x + i.x, y: r.y + i.y, r: (i.ny ? 33 * panSize : 30 * size) })); });
const knows = () => page.evaluate(() => window.__game.stage.hero.animator.place === window.__game.stage.page);
/** How far down in the world the picture shows anything of the one who is led: the same picture with it and without. */
const lowest = () => page.evaluate(() => {
  const { gl, f, stage } = window.__game, { view } = stage.hero, { width: w, height: h } = gl.canvas;
  const look = () => { window.__game.picture(); const p = new Uint8Array(4 * w * h); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
  const a = look(); view.draw = () => {}; const b = look(); delete view.draw;
  let i = 0;
  while (i < a.length && Math.abs(a[i] - b[i]) < 25) i++;
  return f.camY + (h / 2 - Math.floor(i / 4 / w)) / f.ppt;
});
const roomy = (all, w, h) => all.every((a) => a.x > a.r - 12 && a.x < w - a.r && a.y > 0 && a.y < h - a.r) && all.every((a, i) => all.slice(i + 1).every((b) => Math.hypot(a.x - b.x, a.y - b.y) > 1.4 * Math.min(a.r, b.r)));
/** A finger far to the right until cond. */
const race = async (cond, limit) => {
  await g.press(1100, 400);
  try { for (let t = 0; t < limit; t += 0.1) { if (await page.evaluate(cond)) return true; await g.run(0.1); } } finally { await g.lift(); }
  return false;
};

try {
  if (half !== 'hand') {
    await g.seed({ page: 'shore', hero: 'cat', old: 8 });
    const book = await page.evaluate(() => { const { finished, inks, pages } = window.__game.book; return { finished, inks, pages: pages.length }; }), at = await g.state();
    check(at.page === 'sleeper' && at.x > 60, 'a book that ended after eight pages opens by the night', at);
    check(!book.finished && book.pages === 13 && book.inks.includes('glow'), 'it is not finished any more, and has light to draw with', book);
    await g.press(1100, 400); await g.until(() => window.__game.mode === 'field' || window.__game.stage?.page.id === 'dark', 30); await g.lift();
    if ((await g.state()).mode === 'field') { await g.run(9); await g.tap(600, 400); }
    await g.until(() => window.__game.mode === 'page' && window.__game.stage.page.id === 'dark', 30); await g.run(0.5);
    check(!(await g.state()).restored, 'over the edge of page 8 lies page 9');

    await g.tap(75, 755); await g.run(3.6);
    const flask = (await tools()).find((i) => i.id === 'glow');
    await g.tap(flask.x, flask.y); await g.run(0.4);
    await g.stroke([await g.onSheet(9, 5.9), await g.onSheet(10, 6.4), await g.onSheet(11, 7.2), await g.onSheet(11.4, 8)]);
    await g.wake(); await g.until(() => window.__game.stage.hero && !window.__game.stage.awake, 20); await g.run(0.3);
    const lit = await led();
    check(lit.light > 2.5 && (await drawings()).some((d) => d.id === lit.id && d.glows), 'a line of glow: the creature shines, and is stored so', lit);
    await g.hold(1, () => window.__game.stage.run.body.x > 15.5, { limit: 10 });
    await g.run(1); check(await page.evaluate(() => window.__game.stage.page.things.lit[0] > 0.5), 'and there is a stone where its light falls');
    await g.glCheck(); await g.shot(`${tmpdir()}/dagmar-e2e-dark.png`);
    // Between two stones, and down.
    await page.evaluate(() => { const b = window.__game.stage.run.body; b.x = b.px = 22.4; b.y = b.py = 2; b.vx = 0; b.mode = 'air'; }); await g.run(0.2);
    const down = { at: (await g.state()).y, mode: (await g.state()).bodyMode, seen: await lowest() };
    check(await knows() && down.mode === 'air' && down.at > 2.3 && down.seen > 1.6, 'it knows the page it woke up on, and falls into the dark in one piece', down);
    await g.shot(`${tmpdir()}/dagmar-e2e-fall.png`);

    await page.evaluate((all) => { window.__game.book.pigments = all; }, PIGMENTS);
    await g.until(() => window.__game.stage.run.body.mode === 'ground', 10); await g.tap(75, 755); await g.run(0.4);
    // The smallest first: all the pans land there, where a picture costs least.
    for (const [w, h, seconds] of [[852, 393, 9], [1024, 768, 0.4], [1180, 820, 0.4]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400); await g.run(seconds);
      const pad = await tools();
      check(pad.length === 20 && roomy(pad, w, h), `five inks and twelve pans have room on ${w} x ${h}`, pad);
    }
    await g.glCheck();
  }
  if (half !== 'dark') {
    await g.seed({ page: 'hand', hero: 'cat', done: 'before' });
    const before = await led();
    await race(() => window.__game.stage.run.body.x > 26, 12);
    await g.until(() => window.__game.stage.whole, 20, 0.05);
    const less = await led();
    check(less.limbs < before.limbs && less.lines < before.lines && less.id === before.id, 'the hand has got a limb, and its lines are gone', [before, less]);
    await race(`window.__game.stage.run.body.x > ${less.x + 4}`, 6);
    const on = await led();
    check(on.x > less.x + 3.5 && on.mode !== 'ink', 'and it runs on without it', on);
    await g.shot(`${tmpdir()}/dagmar-e2e-hand.png`);
    check((await drawings()).find((d) => d.id === 'd99').lines === before.lines, 'in the book it is whole');
    await g.tap(75, 755); await g.run(1.2);
    const hand0 = await page.evaluate(() => window.__game.stage.page.things.handX); await g.run(2);
    check(await page.evaluate(() => window.__game.stage.page.things.handX) - hand0 < 3, 'over the paper the hand takes its time');
    await g.stroke([await g.onSheet(6, 6), await g.onSheet(5, 5), await g.onSheet(4, 3)]);
    await g.wake(); await g.until(() => window.__game.stage.hero && !window.__game.stage.awake, 20);
    await page.waitForTimeout(200);
    const anew = await led(), kept = await drawings();
    check(await knows() && anew.id !== before.id && kept.length === 2 && kept.find((d) => d.id === 'd99').lines === before.lines, 'a limb drawn on in the chase: somebody new, and the first one still whole', { anew, kept });
    await g.until(() => window.__game.stage.whole, 30, 0.05);
    // The book is closed in the middle of it, and opened again.
    await g.tap(1120, 30); await g.run(3); await g.tap(590, 430); await g.until(() => window.__game.mode === 'page', 20); await g.run(0.3);
    const again = await led();
    check(again.id === anew.id && !again.whole && again.lines === kept.find((d) => d.id === anew.id).lines, 'closed and opened in mid-chase: whole, at a safe place', again);
    await g.glCheck();
  }
} catch (e) { check(false, e.message); await g.shot(`${tmpdir()}/dagmar-e2e-night.png`).catch(() => {}); }
check(page.errors.length === 0, 'no errors on the page or in WebGL', page.errors.slice(0, 3));
await g.close();
console.log(failed ? `FAIL: ${failed}` : 'PASS');
process.exit(failed ? 1 : 0);
