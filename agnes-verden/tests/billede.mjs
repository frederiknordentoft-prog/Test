// Udvikling: node tests/billede.mjs "<query>" <fil> [ventetid ms] [js der køres først] – ét skærmbillede (1180×820).
//   node tests/billede.mjs "?test&spil=gaard" gaard 1500
//   node tests/billede.mjs ark.html?m=dyr dyr      tegneark (se ark.html)
import { open, browser, sleep, OUT, URL } from './lib.mjs';
const [q, f, ms = '1200', js] = process.argv.slice(2);
if (q.startsWith('ark')) { const p = await browser.newPage({ viewport: { width: 1600, height: 1100 } }), e = []; p.on('pageerror', (x) => e.push(x.message)); await p.goto(URL + q); await sleep(+ms); await p.screenshot({ path: `${OUT}/${f}.png` }); console.log(`${OUT}/${f}.png`, e); }
else { const s = await open(q); if (js) await s.A(js); await sleep(+ms); await s.shot(f); console.log(`${OUT}/${f}.png`, s.errs, await s.A(() => __agnes.stats)); }
await browser.close();
