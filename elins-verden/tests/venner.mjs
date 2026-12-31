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
console.log(r);
// Ansigtsspejlet: alt skal kunne løses med knapperne, og facit skal være entydigt, hvor spillet kræver ét svar
const a = await s.A(async () => {
  const { lav, TYPER, afstand, loest } = await import('/src/games/venner-ansigt.ts'), { foeler, DELE, REN, SITUATIONER, FOELELSER } = await import('/src/art/venner-ansigt.ts'), fejl = [], tael = {};
  for (const f of FOELELSER) if (!foeler(REN[f]).includes(f)) fejl.push('REN ' + f);
  for (const type of Object.keys(TYPER)) for (let lv = TYPER[type][0]; lv <= TYPER[type][1]; lv++) for (let n = 0; n < 1500; n++) {
    const p = lav(type, lv), bad = (m) => fejl.push(`${type} ${lv} ${m} ${JSON.stringify(p)}`);
    if (p.hvem) {
      const F = p.hvem.map((x) => foeler(x.a)); if (new Set(p.hvem.map((x) => x.person)).size !== p.hvem.length) bad('to ens figurer');
      if (type === 'par') { if (F.some((f) => f.length !== 1)) bad('tvetydigt ansigt'); let par = 0; F.forEach((x, i) => F.forEach((y, j) => { if (i < j && x[0] === y[0]) { par++; if (!p.svar.includes(i) || !p.svar.includes(j)) bad('forkert par'); } })); if (par !== 1) bad(par + ' par'); }
      if (type === 'aendret') { const d = afstand(p.hvem[0].a, p.efter); if (d.join() !== p.dele.join() || d.length !== (lv >= 6 ? 2 : 1) || d.includes('h')) bad('dele'); if (foeler(p.efter).length !== 1 || foeler(p.efter)[0] === F[0][0]) bad('følelsen skifter ikke'); }
      if (type === 'skjult') { const ikke = F.flatMap((f, i) => (f.includes('glad') ? [] : [i])); if (ikke.length !== 1 || ikke[0] !== p.svar[0] || p.hvem.some((x) => x.a.m !== 'smil')) bad('skjult'); }
      continue;
    }
    const V = (d) => [...new Set([...(p.valg[d] ?? []), p.start[d]])]; let gode = 0, alle = 0, faerre = 0;
    for (const b of V('b')) for (const e of V('e')) for (const m of V('m')) for (const h of V('h')) { const x = { b, e, m, h }; alle++; if (loest(p, x)) { gode++; if (p.kun && afstand(x, p.start).length < p.kun) faerre++; } }
    if (!gode || !loest(p, p.facit)) bad('kan ikke løses'); if (loest(p, p.start)) bad('løst fra start'); if (p.ens && gode !== 1) bad(gode + ' ens'); if (faerre) bad('for let'); if (gode > alle / 2) bad('næsten alt er rigtigt');
    for (const d of Object.keys(p.valg)) if (p.facit[d] !== p.start[d] && !p.valg[d].includes(p.facit[d])) bad('knap mangler ' + d);
    if (type === 'naar') for (const f of p.maal) if (!SITUATIONER[p.sit].includes(f)) bad('mål'); tael[type + lv] = (tael[type + lv] ?? 0) + gode / alle / 1500;
  }
  return { n: fejl.length, fejl: fejl.slice(0, 6), rigtige: Object.entries(tael).map(([k, v]) => k + ':' + v.toFixed(2)).join(' ') };
});
console.log(a);
// Venneskovens blik-opgaver: løses her på en anden måde end i spillet, og svaret skal være det samme
const b = await s.A(async () => {
  const { lavBlik, BLIK } = await import('/src/games/venner-blik.ts'), fejl = [], tael = {};
  for (const type of Object.keys(BLIK)) for (let lv = BLIK[type][0]; lv <= BLIK[type][1]; lv++) for (let n = 0; n < 1500; n++) {
    const p = lavBlik(type, lv), bad = (m) => fejl.push(`${type} ${lv} ${m} ${JSON.stringify(p)}`);
    if (type === 'hvem') { const ens = p.flok.filter((f) => f.mood === p.foel); if (ens.length !== 1 || p.flok[p.svar] !== ens[0] || new Set(p.flok.map((f) => f.who)).size !== p.flok.length) bad('ikke én'); }
    if (type === 'ser') {
      if (p.rum.length !== p.kol * 2 || new Set(p.rum.map((r) => r.ting + (r.ting === 'bold' ? r.str : ''))).size !== p.rum.length) bad('to ens ting'); const synlig = p.rum.map((r, i) => [r, i]).filter(([r]) => !r.skjult);
      if (p.spg === 'ikke') { const v = new Set(synlig.map(([, i]) => i)); if (p.rum.some((_, i) => v.has(i) === p.svar.includes(i)) || !p.svar.length) bad('skjulte'); }
      else { const B = synlig.filter(([r]) => r.ting === 'bold').sort((x, y) => (p.spg === 'stor' ? y[0].str - x[0].str : x[0].str - y[0].str)); if (B.length < 2 || p.svar.length !== 1 || p.svar[0] !== B[0][1]) bad('bold'); const alle = p.rum.filter((r) => r.ting === 'bold').map((r) => r.str), yderst = p.spg === 'stor' ? Math.max(...alle) : Math.min(...alle); if (p.rum[p.svar[0]].str === yderst) bad('kan løses uden rævens blik'); }
    }
    if (type === 'tror') { const spor = [p.start, ...p.flyt.map((f) => f.til)], sidst = p.flyt.map((f) => f.set).lastIndexOf(true) + 1; if (spor.some((x, i) => x < 0 || x >= p.n || (i && x === spor[i - 1]))) bad('flyttes ikke'); if (spor[sidst] !== p.svar) bad('tro'); const k = lv + (p.svar === spor.at(-1) ? ' ved det' : ' tager fejl'); tael[k] = (tael[k] ?? 0) + 1; }
    if (type === 'gemt') { if (new Set(p.valg).size !== 3 || p.valg[p.svar] !== p.billede || !p.valg.includes(p.indhold) || p.billede === p.indhold) bad('kassen'); }
  }
  return { n: fejl.length, fejl: fejl.slice(0, 5), tror: tael };
});
console.log(b); await browser.close(); assert(!r.n && !a.n && !b.n, 'fejl i opgaverne');
