// Plays the production build with real touches: from an empty shelf to page 2, with the power cut on the way.
// npm run test:e2e. Ends with PASS or FAIL. node tools/e2e.mjs dev: the same against the sources, without a build. The second chapter: e2e-forest.mjs.
import { tmpdir } from 'node:os';
import { start } from './player.mjs';

const t0 = Date.now(), g = await start({ mode: process.argv[2] ?? 'dist' }), { page } = g;
const picture = `${tmpdir()}/dagmar-e2e.png`;
let failed = 0;
const say = (mark, what) => console.log(`${mark}  ${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${what}`);
const check = (ok, what, more) => { if (!ok) failed++; say(ok ? 'ok  ' : 'FAIL', ok || more === undefined ? what : `${what}  (${JSON.stringify(more)})`); };
/** What storage holds, read past the game. */
const saved = () => page.evaluate(async () => {
  const db = await new Promise((r) => { const q = indexedDB.open('dagmars-verden'); q.onsuccess = () => r(q.result); }), t = db.transaction(['books', 'drawings', 'kv']);
  const ask = (q) => new Promise((r) => { q.onsuccess = () => r(q.result); });
  const books = await ask(t.objectStore('books').getAll()), drawings = await ask(t.objectStore('drawings').getAll());
  const draft = books[0] && await ask(t.objectStore('kv').get(`draft:${books[0].id}`));
  db.close();
  return { books, drawings, draft: draft?.strokes.length ?? 0 };
});

try {
  await g.load();
  await g.nameBook('Prøve'); await g.run(8);
  check(await page.evaluate(() => window.__game.scene.mode) === 'naming', 'a name is never finished by itself, however long the pen rests');
  await g.okay();
  await g.until(() => window.__game.mode === 'page', 30);
  await g.until(() => window.__game.sheet.isOpen, 10); await g.run(1);
  check(true, 'an empty shelf: a book is named and opens, the paper unfolds by itself');
  await g.tap(1120, 700); await g.run(1);
  check(!(await g.state()).sheet, 'the paper can be put away');
  await g.tap(800, 300); await g.run(1);
  check((await g.state()).sheet, 'a touch anywhere brings it back while nobody lives here');

  await g.draw('cat');
  const onPaper = () => page.evaluate(() => window.__game.sheet.drawing.length), lines = await onPaper();
  const tool = async (id) => { await g.run(0.6); await g.tap(...await page.evaluate((id) => { const { rect: r, items } = window.__game.sheet, i = items.find((q) => q.id === id); return [r.x + i.x, r.y + i.y]; }, id)); await g.run(0.6); };
  await tool('blank'); const none = await onPaper();
  await tool('undo');
  check(none === 0 && await onPaper() === lines && lines > 3, 'the paper ball clears the sheet in one touch, and one step back brings it all back', { none, lines, back: await onPaper() });
  await g.wake(); await g.until(() => window.__game.stage.hero && !window.__game.stage.awake, 20);
  await g.press(1100, 400); await g.until(() => window.__game.stage.run.restored, 40); await g.lift();
  check((await g.state()).restored, 'the drawing wakes, and a finger leads it to the colour');
  await g.run(4); await g.glCheck();

  // The app is gone from one moment to the next, in the middle of a redrawing.
  await g.tap(75, 755); await g.run(1.5);
  await g.stroke([await g.onSheet(2, 2), await g.onSheet(4, 2.4), await g.onSheet(6, 2)]);
  await page.waitForTimeout(200);
  const s = await saved();
  check(s.books.length === 1 && s.books[0].pages[0].restored && s.books[0].pigments[0] === 'coral', 'stored: the page and its colour', s.books[0]?.pages[0]);
  check(s.drawings.length === 1 && s.drawings[0].strokes.length === lines && s.draft === lines + 1, 'stored: the creature, and the new line beside it', [s.drawings.length, s.draft]);
  await g.load(); await g.run(1.5); await g.tap(590, 430);
  await g.until(() => window.__game.mode === 'page', 20); await g.run(0.3);
  check(await page.evaluate(() => window.__game.stage.hero?.drawing.strokes.length) === lines && (await g.state()).restored, 'after a restart it stands in the coloured page');
  await g.tap(75, 755); await g.run(1.5);
  check(await onPaper() === lines + 1, 'and the new line lies on the paper', await onPaper());
  await g.tap(1120, 700); await g.run(1);

  await g.press(1100, 400); await g.until(() => window.__game.mode === 'field', 60); await g.lift();
  await g.run(9); await g.glCheck();
  await g.tap(600, 400);
  await g.until(() => window.__game.mode === 'page', 30); await g.run(0.5);
  const there = await g.state(), first = await g.live();
  check(there.page === 'chasm' && !there.restored, 'through the field book to page 2', there);
  await g.shot(picture);

  // To page 1 and back: nothing may stay behind on the graphics card.
  for (const [dir, at] of [[80, 'shore'], [1100, 'chasm']]) {
    await g.press(dir, 400); await g.until(`window.__game.mode === 'page' && window.__game.stage.page.id === '${at}'`, 60); await g.lift(); await g.run(0.5);
    await page.evaluate(() => window.__game.picture());
  }
  const now = await g.live();
  check(Object.keys(first).every((k) => now[k] <= first[k]), 'two more page turns leave nothing behind', { first, now });
  await g.glCheck();
} catch (e) { check(false, e.message); await g.shot(picture).catch(() => {}); }
check(page.errors.length === 0, 'no errors on the page or in WebGL', page.errors.slice(0, 3));
await g.close();
console.log(failed ? `FAIL: ${failed}` : 'PASS');
process.exit(failed ? 1 : 0);
