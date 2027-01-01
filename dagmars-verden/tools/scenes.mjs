// Photographs one scene from a prepared book. node tools/scenes.mjs <scene> [out dir] [dpr]
import { mkdirSync } from 'node:fs';
import { start } from './player.mjs';
const [name, out = 'tmp-shots', dpr = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const g = await start({ dpr: +dpr });
let n = 0;
const shot = async (label) => { const f = `${out}/${name}-${n++}-${label}.png`; await g.shot(f); console.log(f, JSON.stringify(await g.state())); };
/** The simulation's own bot plays; only its three inputs reach the game. */
const pilot = async () => g.page.evaluate(async () => { const { Bot } = await import('/src/sim/bot.ts'); let b = null, on = null; window.__game.stage.pilot = (run) => { if (on !== run) { on = run; b = new Bot(run, 3); } return b.think(); }; });
const solve = async (limit = 60) => {
  await pilot(); await g.until(() => window.__game.stage.run.restored, limit); await g.page.evaluate(() => { window.__game.stage.pilot = null; });
};
const flow = async () => { await solve(); await g.run(1.6); await shot('front'); await g.run(2.4); await shot('vista'); await g.run(5); await shot('restored'); };
const scenes = {
  async chasm() { await g.seed({ page: 'chasm', hero: 'stick-dog', done: ['shore'], others: [['cat', 'shore']] }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 25.5 || window.__game.stage.run.body.mode === 'air', { jump: () => window.__game.stage.run.body.x > 24.6 }); await g.run(0.25); await shot('jump'); await flow(); },
  async bridge() { await g.seed({ page: 'chasm', hero: 'snake', done: ['shore'] }); await g.hold(1, () => window.__game.stage.run.body.x > 29); await shot('bridge'); },
  async crevice() { await g.seed({ page: 'crevice', hero: 'snake', done: ['shore', 'chasm'] }); await g.hold(1, () => window.__game.stage.run.body.x > 18); await shot('mouth'); await g.hold(1, () => window.__game.stage.run.body.x > 30); await shot('inside'); await flow(); },
  async giraffe() { await g.seed({ page: 'crevice', hero: 'giraffe', done: ['shore', 'chasm'] }); await g.hold(1, () => window.__game.stage.run.body.blocked !== 0); await g.run(0.4); await shot('blocked'); await g.page.keyboard.press('KeyE'); await g.run(1.3); await shot('sheet'); },
  async gale() { await g.seed({ page: 'gale', hero: 'loose-wings', done: ['shore', 'chasm', 'crevice'] }); await shot('start'); await g.page.keyboard.press('KeyE'); await g.run(1.3); await shot('sheet'); await g.tap(1120, 700); await g.run(1); await pilot(); await g.until(() => window.__game.stage.run.body.y < -7 && window.__game.stage.run.body.mode === 'air', 40); await shot('flight'); await flow(); await g.run(12); await shot('wisp'); await g.hold(1, () => window.__game.mode !== 'page'); await g.until(() => window.__game.mode === 'field'); await g.run(9.5); await shot('field'); await g.tap(600, 400); await g.until(() => window.__game.scene.mode === 'table'); await g.run(0.5); await shot('closed'); },
  async home() { await g.seed({ page: 'shore', hero: 'bird', done: ['shore', 'chasm', 'crevice', 'gale'], others: [['cat', 'shore'], ['spider', 'shore'], ['snake', 'shore']] }); await g.run(4); await shot('dwellers'); await g.hold(1, () => window.__game.stage.run.body.x > 22); await g.run(1.5); await shot('met'); await g.hold(1, () => window.__game.stage.run.body.x > 41); await g.run(1.5); await shot('well'); await g.page.keyboard.press('KeyE'); await g.run(1.3); await shot('sheet-all-tools'); },
  /** A page as one finds it, with nobody having touched it. */
  async pond() { await g.seed({ page: 'pond', hero: 'cat', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 24); await g.run(1); await shot('water'); },
  async lever() { await g.seed({ page: 'lever', hero: 'cat', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 20); await shot('trunk'); },
  async trunk() { await g.seed({ page: 'trunk', hero: 'cat', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 26); await shot('foot'); },
  async sleeper() { await g.seed({ page: 'sleeper', hero: 'cat', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 28); await shot('back'); },
  async dark() { await g.seed({ page: 'dark', hero: 'cat', ink: 'glow', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 15.5); await g.run(0.6); await shot('stones'); },
  async deep() { await g.seed({ page: 'deep', hero: 'cat', ink: 'graphite', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 15.5); await shot('bank'); await g.hold(1, () => window.__game.stage.run.body.x > 30); await shot('shut'); },
  async thread() { await g.seed({ page: 'thread', hero: 'spider', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 24); await shot('thread'); },
  async hand() { await g.seed({ page: 'hand', hero: 'cat', done: 'before' }); await shot('start'); await g.hold(1, () => window.__game.stage.run.body.x > 28); await shot('run'); await g.until(() => window.__game.stage.losing, 20, 0.05); await shot('touch'); await g.until(() => window.__game.stage.whole, 5, 0.05); await g.run(0.5); await shot('less'); await g.page.keyboard.press('KeyE'); await g.run(1.3); await shot('sheet'); },
  async portrait() { await g.seed({}); await g.page.setViewportSize({ width: 820, height: 1180 }); await g.page.waitForTimeout(300); await g.run(0.2); await shot('rotated'); },
};
try { await scenes[name](); } catch (e) { console.error(name, e.message); await shot('FAILED').catch(() => {}); process.exitCode = 1; }
if (g.page.errors.length) { console.log('page errors', g.page.errors.length); process.exitCode = 1; }
await g.close();
