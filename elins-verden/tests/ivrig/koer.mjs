// Urolige fingre i hurtig tid: robotten spiller hele spil, mens den trykker forkert, holder to ting på én gang og slipper alle vegne.
// node tests/ivrig/koer.mjs [spil,spil|alle] [trin] [antal frø] [uro 0–1, −1 = ivrig, 2 = svarer forkert fem gange i hver opgave] [første frø]. Kræver en server på URL.
import { readFileSync } from 'node:fs'; import { page, browser } from './sim.mjs';
const [spil = 'alle', lvs = '1,2,3,4,5,6,7,8', n = '1', kaos = '0.55', s0 = '1'] = process.argv.slice(2), js = readFileSync(new URL('spil.js', import.meta.url), 'utf8'), t0 = Date.now(), B = +(process.env.BUDGET ?? 900) * 1000;
{ const { ctx, p } = await page('?test&hub'); globalThis.LEGE = await p.evaluate(() => __elin.legs); await ctx.close(); }
let bad = 0; const errs = new Map();
ud: for (const g of spil === 'alle' ? LEGE : spil.split(',')) {
  let tot = 0, galt = 0, forkert = 0; const t1 = Date.now();
  for (let s = +s0; s < +s0 + +n; s++) for (const lv of lvs.split(',')) {
    if (Date.now() - t0 > B) { console.log('tid brugt ved', g, 'frø', s, 'trin', lv); break ud; }
    const { ctx, p } = await page('?test&hub', { ls: {} }); await p.evaluate(js);
    const r = await Promise.race([p.evaluate(([g, lv, s, k]) => __play(g, lv, s, { kaos: k }), [g, +lv, s, +kaos]), new Promise((ok) => setTimeout(() => ok({ slut: 'hænger' }), 60000))]).catch((e) => ({ slut: 'nedbrud', e: e.message.slice(0, 300) }));
    tot++; forkert += r.galtI ?? 0; for (const e of r.err ?? []) errs.set(e.slice(0, 260), `${g} trin ${lv} frø ${s}`); if (r.slut !== 'ok') { galt++; console.log(`✗ ${g} trin ${lv} frø ${s}:`, JSON.stringify(r).slice(0, 2600)); } await ctx.close().catch(() => {});
  }
  bad += galt; console.log(`${galt ? '✗' : '✓'} ${g}: ${tot} spil, ${galt} galt${+kaos > 1 ? `, ${forkert} forkerte svar` : ''}, ${((Date.now() - t1) / 1000) | 0} s`);
}
for (const [e, h] of errs) console.log('FEJL', h, e);
await browser.close(); process.exit(bad || errs.size ? 1 : 0);
