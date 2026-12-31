// Beviser Venneskovens laver-selv-opgaver: tusindvis på alle niveauer, og hver skal have netop de svar, spillet godtager. URL=… node tests/venner.mjs
import { open, browser, assert } from './lib.mjs';
const s = await open('?test&hub');
const r = await s.A(async () => {
  const { lav, TYPER, FAKTA, passer } = await import('/src/games/venner-historie.ts'), ud = [], fejl = [];
  const perm = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  for (const type of Object.keys(TYPER)) for (let lv = TYPER[type][0]; lv <= TYPER[type][1]; lv++) for (let n = 0; n < 1500; n++) {
    const p = lav(type, lv), R = p.raekke, bad = (m) => fejl.push(`${type} ${lv} ${m} ${JSON.stringify(p)}`), id = (k) => k.h + k.i;
    if (R.some((k, i) => k.h !== p.h || (i && k.i <= R[i - 1].i))) bad('rækken er ikke i orden');
    if (p.gaest && (p.gaest.h === p.h || R.some((k) => id(k) === id(p.gaest)))) bad('gæsten hører til');
    if (new Set(p.bunke.map(id)).size !== p.bunke.length) bad('to ens kort');
    if (type === 'forkert') { if (p.fejl.length !== 1 || !p.gaest || p.fejl[0] >= R.length) bad('gæst'); continue; }
    if (type === 'byt') { if (p.fejl.length !== 2 || p.fejl[0] === p.fejl[1] || p.fejl.some((i) => i >= R.length)) bad('bytte'); continue; }
    const tomme = R.map((_, i) => i).filter((i) => !p.fast.includes(i)); let antal = 0;
    const kom = (v, l) => { if (v.length === tomme.length) { if (v.every((k, j) => passer(p, tomme[j], k))) antal++; return; } for (const k of l) kom([...v, k], l.filter((x) => x !== k)); }; kom([], p.bunke);
    if (antal !== (type === 'saa' ? 2 : 1)) bad(antal + ' løsninger');
    // Et hul i midten: de andre kort fra historien må ikke også kunne være der
    if (type === 'midt' && p.bunke.some((k) => k.i !== R[1].i && k.i > R[0].i && k.i < R[2].i)) bad('to passer i hullet');
    if (type === 'saa' && p.bunke.some((k) => k.h === p.h && k.i < 4 && k.i > R[2].i)) bad('et mellembillede er også et svar');
  }
  ud.push(`historier: ${Object.keys(FAKTA).length}`); return { ud, fejl: fejl.slice(0, 5), n: fejl.length };
});
console.log(r); await browser.close(); assert(!r.n, 'fejl i opgaverne');
