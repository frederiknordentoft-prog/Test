// Udvikling: node tests/spil.mjs <spil> [niveau] [hastighed] – spiller med bot() og tager billeder pr. runde.
import { open, playthrough, browser, sleep, OUT } from './lib.mjs';
const [g, lv = '1', sp = '4'] = process.argv.slice(2);
const s = await open(`?test&speed=${sp}&spil=${g}`, { ls: { level: { [g]: +lv } } });
try {
  const r = await playthrough(s, { shots: 6, name: `${g}-${lv}` }); await s.check();
  console.log(`✓ ${g} niveau ${lv}: ${r.moves} handlinger, ${r.wrongs} forkerte, ${(r.ms / 1000).toFixed(0)} s. Billeder: ${OUT}/${g}-${lv}-*.png`);
} catch (e) { console.log('✗', e.message, s.errs.slice(0, 3)); }
await sleep(50); await browser.close();
