// Plays the whole chapter and photographs it. node tools/shots.mjs [out dir] [dpr]
import { mkdirSync } from 'node:fs';
import { start } from './player.mjs';
const out = process.argv[2] ?? 'tmp-shots', dpr = +(process.argv[3] ?? 1);
mkdirSync(out, { recursive: true });
const g = await start({ dpr });
let n = 0;
const shot = async (name) => { const f = `${out}/${String(n++).padStart(2, '0')}-${name}.png`; await g.shot(f); console.log(f, JSON.stringify(await g.state())); };
try {
  await g.load(); await g.run(2); await shot('table');
  await g.nameBook('Dagmar'); await shot('naming'); await g.okay();
  await g.run(4.4); await shot('title');
  await g.until(() => window.__game.scene.mode === 'opening'); await g.run(1.2); await shot('opening');
  await g.until(() => window.__game.mode === 'page'); await g.run(0.5); await shot('shore-first');
  await g.until(() => window.__game.sheet.isOpen); await g.run(1); await shot('sheet-empty');
  await g.draw('cat'); await g.run(0.2); await shot('sheet-drawn');
  await g.run(2.4); await shot('sheet-curl');
  await g.wake();
  for (const t of [0.4, 0.9, 1.15, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2]) { await g.until(`window.__game.stage.wake === null || window.__game.stage.wake.t >= ${t}`, 30, 1 / 60); await shot(`wake-${t}`); }
  await g.until(() => !window.__game.stage.awake); await g.run(0.6); await shot('shore-awake');
  await g.hold(1, () => window.__game.stage.run.body.x > 18); await shot('shore-walk');
  await g.hold(1, () => window.__game.stage.run.restored); await g.run(0.9); await shot('shore-front1');
  await g.run(1); await shot('shore-front2'); await g.run(6); await shot('shore-restored');
  await g.hold(1, () => window.__game.mode !== 'page'); await g.until(() => window.__game.turn.from && window.__game.turn.t > 0.45); await shot('turn');
  await g.until(() => window.__game.mode === 'field'); await g.run(4); await shot('field-drawing'); await g.run(6); await shot('field');
  await g.tap(600, 400); await g.until(() => window.__game.mode === 'page'); await g.run(1); await shot('chasm');
  await g.hold(1, () => window.__game.stage.run.body.x > 22.5); await g.run(0.5); await shot('chasm-edge');
  await g.hold(1, () => window.__game.stage.run.body.mode === 'ink', { limit: 10 }); await g.run(0.3); await shot('ink-fall');
  await g.run(1.5); await g.page.keyboard.press('KeyE'); await g.run(1.2); await shot('chasm-sheet');
} catch (e) { console.error(e.message); await shot('FAILED').catch(() => {}); }
console.log('errors:', g.page.errors.length);
await g.close();
