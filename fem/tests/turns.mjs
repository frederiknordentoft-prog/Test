// node tests/turns.mjs  The game picks the toy: all seven before any comes again, and a broken-off one comes back. (ROOT=dist to test the build)
import { serve, launch } from '../tools/shoot.mjs'; import assert from 'node:assert/strict';
const s = await serve(process.env.ROOT || undefined), b = await launch(), ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('fem.v1'))), owe = async (n, more = {}) => { await p.goto(s.base + '/dev/blank.html').catch(() => {}); await p.evaluate(([n, more]) => { const o = JSON.parse(localStorage.getItem('fem.v1') || '{"v":1}'); localStorage.setItem('fem.v1', JSON.stringify({ ...o, ...more, owed: Array(n).fill(1) })); }, [n, more]); await p.goto(s.base + '/'); await p.waitForSelector('.room canvas', { timeout: 15000 }); await p.waitForTimeout(250); };
// As version 1.4 left it: five beads owed, four known toys, a set of five half done.
const seen = []; await owe(5, { v: 1, sets: 9, toys: { sand: null, perler: null, domino: null, blaek: null }, open: { ord: { keys: ['is', 'sol', 'bil', 'ko', 'hus'], res: ['clean'] }, byg: null, saet: null } });
for (let i = 0; i < 14; i++) {
  if (i) await owe(8); const a = await st(); seen.push(a.last); assert.equal(await p.locator('.door').count(), 0);
  if (i === 2) { // the app is closed in the middle, and opened again
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); assert.equal((await st()).toy, a.last); await p.goto(s.base + '/'); await p.waitForSelector('.room canvas'); assert.equal((await st()).last, a.last, 'the same toy comes back');
  }
  await p.locator('.skip').click(); await p.waitForSelector('.home', { timeout: 8000 }); const z = await st(); assert.equal(z.owed, null); assert.equal(z.toy, '');
}
console.log(seen.join(' ')); assert.deepEqual(seen.slice(0, 3).sort(), ['bobler', 'kugler', 'slim'], 'new ones first'); for (const k of [0, 7]) assert.equal(new Set(seen.slice(k, k + 7)).size, 7); assert.notEqual(seen[6], seen[7]);
// A toy that cannot start costs her nothing but that toy.
const next = (await st()).bag[0]; await p.route(`**/js/toys/*.js`, (r) => r.abort()); await p.goto(s.base + '/dev/blank.html'); await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('fem.v1')); o.owed = Array(8).fill(1); localStorage.setItem('fem.v1', JSON.stringify(o)); }); await p.goto(s.base + '/'); await p.waitForSelector('.home', { timeout: 8000 });
assert.ok(!next || (await st()).last === next); assert.deepEqual(errs, []); console.log('turns ok'); await b.close(); s.close();
