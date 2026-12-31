// Laver tusinder af opgaver på alle niveauer til Prinsesse Rim og Bogstavdragen og løser dem efter reglen, ikke efter facit:
// der skal være præcis de rigtige svar, opgaven regner med. URL=http://localhost:4326/ node tests/opgaver.mjs [antal]
import { open, browser } from './lib.mjs';
const s = await open('?test'), N = +(process.argv[2] ?? 400);
const r = await s.A(async (N) => {
  const [R, V, P, L, K, S, W, D] = await Promise.all(['games/rim', 'games/rim-vers', 'games/rim-par', 'games/lyd', 'games/lyd-klap', 'games/lyd-stav', 'words', 'art/vers'].map((f) => import(`/src/${f}.ts`)));
  const fejl = {}, antal = {}, ud = {}, c = R.clash, rimer = (a, b) => a !== b && R.fam(a) === R.fam(b), unik = (l) => new Set(l).size === l.length, ens = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const koer = (spil, TYPER, f) => { for (const [t, [a, b]] of Object.entries(TYPER)) for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < (lv < a || lv > b ? N / 20 : N); i++) { // også uden for typens egne niveauer: første besøg kan være på et højt trin
    antal[spil] = (antal[spil] ?? 0) + 1; let e; try { e = f(t, lv, i); } catch (x) { e = 'smed ' + x.message; } if (e) (fejl[`${spil} ${t} ${lv}: ${e[0]}`] ??= []).push(e[1]); } };
  const j = (o) => JSON.stringify(o);

  koer('rim', R.TYPER, (t, lv) => { const o = R.lavRim(t, lv), C = o.cards; ud[t] ??= new Set(); if (o.target) ud[t].add(o.target); if (!unik(C)) return ['samme kort to gange', j(o)];
    if (t === 'par') { const n = C.filter((x) => C.filter((y) => c(x, y) && x !== y).length === 1 && C.some((y) => rimer(x, y))).length; return n !== o.good.length * 2 && ['uklare par', j(o)]; }
    if (t === 'ud') { const x = C.filter((w) => !C.some((y) => y !== w && c(w, y))); return !ens(x, o.good) && ['flere uden for', j(o)]; }
    if (C.includes(o.target) || C.includes(o.two)) return ['målet ligger som kort', j(o)];
    const maa = t === 'dob' ? (w) => c(w, o.target) && W.firstOf(w) === W.firstOf(o.two) : (w) => c(w, o.target) || (o.two && c(w, o.two)); return (!ens(C.filter(maa), o.good) || o.good.some((g) => !rimer(g, o.target) && !(t !== 'dob' && o.two && rimer(g, o.two)))) && ['svar passer ikke', j(o)]; });

  koer('lyd', L.TYPER, (t, lv, i) => { const elin = i % 9 === 0 && ['ligesom', 'som', 'hvilket'].includes(t), o = L.lavLyd(t, lv, i % 5, elin), C = o.cards.map((b) => b.w ?? '#' + b.l), G = o.good.map((b) => b.w ?? '#' + b.l), f = (w) => W.firstOf(w); if (!unik(C) || C.length < 2) return ['kortene', j(o)]; if (C.includes(o.model)) return ['forbilledet ligger som kort', j(o)];
    const loes = t === 'uden' ? C.filter((w) => C.filter((y) => f(y) === f(w)).length === 1) : t === 'makker' ? C.filter((w) => C.filter((y) => f(y) === f(w)).length === 2) : t === 'slut' ? C.filter((w) => W.spell(w).at(-1) === W.spell(o.model).at(-1)) : t === 'spis' ? C.filter((w) => W.spell(w) === W.spell(o.model).slice(1)) : t === 'hvilket' ? C.filter((l) => l === '#' + (o.model === 'elin' ? 'e' : f(o.model))) : C.filter((w) => f(w) === o.l);
    return !ens(loes, G) && ['svar passer ikke', j(o)]; });

  for (const v of D.VERSENE) { const q = D.vers(v); if (!rimer(q.a, q.b)) (fejl['vers rimer ikke'] ??= []).push(v); for (const w of q.naer ?? []) if (!rimer(w, q.b) || w === q.a) (fejl['naer rimer ikke'] ??= []).push(v + w); for (const w of q.snyd ?? []) if (c(w, q.b) || w === q.a) (fejl['snyd rimer'] ??= []).push(v + w); }
  koer('rim.vers', V.TYPER, (t, lv) => {
    if (t === 'tosse') { const o = V.lavTosse(lv); if (o.helte.some((a) => o.helte.some((b) => a !== b && c(a, b)))) return ['heltene rimer', j(o)]; for (const a of o.helte) { const q = o.rim(a); if (!unik(q.cards) || q.cards.includes(a) || !q.good.length || !ens(q.cards.filter((w) => c(w, a)), q.good)) return ['tosserim', a + j(q)]; } return; }
    const o = V.lavVers(t, lv), v = o.vers.map((x) => D.vers(x)); if (!unik(o.cards)) return ['samme kort', j(o)]; for (const q of v) { if (!o.cards.includes(q.b)) return ['svaret mangler', j(o)]; const m = o.cards.filter((w) => c(w, q.b)); if (m.length !== (t === 'passer' ? 2 : 1)) return ['antal rim', j(o)]; if (o.cards.some((w) => q.forbi?.includes(w) || w === q.a)) return ['kunne også passe', j(o)]; } });

  koer('rim.par', P.TYPER, (t, lv) => { const o = P.lavIs(t, lv), C = o.ord; if (!unik(C) || C.length > 12) return ['flagerne', j(o)]; if (o.hver > 1) { for (const w of C) { const m = C.filter((x) => x !== w && c(x, w)); if (m.length && (m.length !== o.hver - 1 || m.some((x) => !rimer(x, w)))) return ['uklart sæt', j(o)]; } return; }
    for (const k of o.kald) if (C.includes(k) || C.filter((w) => c(w, k)).length !== 1 || !C.some((w) => rimer(w, k))) return ['kald', j(o)]; return o.kald.length < 2 && ['for få kald', j(o)]; });

  const n = (w) => K.STAVELSER[w];
  koer('lyd.klap', K.TYPER, (t, lv) => { const o = K.lavKlap(t, lv), C = o.cards; if (!unik(C) || C.some((w) => !n(w))) return ['kortene', j(o)]; if (t === 'slaa' || t === 'dryp') return n(o.ord) !== o.slag && ['antal', j(o)]; if (t === 'kurv') return (C.some((w) => !o.trommer.includes(n(w))) || o.trommer.some((k) => !C.some((w) => n(w) === k))) && ['tromme', j(o)];
    if (t === 'sum') { for (const w of C) if (K.gaarOp(w, C, o.slag) !== C.some((x) => x !== w && n(x) + n(w) === o.slag)) return ['gaarOp', j(o)]; return !C.some((w) => K.gaarOp(w, C, o.slag)) && ['ingen sum', j(o)]; }
    const m = t === 'laengst' ? Math.max(...C.map(n)) : t === 'kortest' ? Math.min(...C.map(n)) : o.slag; return (m !== o.slag || C.filter((w) => n(w) === m).length !== 1) && ['ikke ét svar', j(o)]; });

  const st = (w) => [...W.spell(w).toUpperCase()], laes = (A) => A.join('');
  koer('lyd.stav', S.TYPER, (t, lv) => { const o = S.lavStav(t, lv), B = o.brikker; if (B.length > 7) return ['for mange brikker', j(o)];
    if (!o.trin.length) { const A = st(o.ord), m = o.huller.map((i) => A[i]), rest = [...B]; for (const x of m) { const k = rest.indexOf(x); if (k < 0) return ['bogstav mangler', j(o)]; rest.splice(k, 1); } if (t !== 'hel') { if (!unik(B) || m.length !== 1) return ['brikker', j(o)]; for (const x of rest) { const w = laes(A.map((y, i) => (i === o.huller[0] ? x : y))); if (x === m[0]) return ['to svar', j(o)]; if (S.lovligt(w)) return ['et rigtigt ord dømmes forkert', w]; } } return; }
    let nu = o.ord; for (const [i, q] of o.trin.entries()) { if (q.fra !== nu) return ['kæden hopper', j(o)]; const br = i ? S.brikker(q, lv) : B, F = st(q.fra), T = laes(st(q.til)); const lav = (ch) => { const X = [...F]; if (q.k === 'byt') X[q.pos] = ch; else if (q.k === 'til') X.splice(q.pos, 0, ch); else X.splice(q.pos, 1); return laes(X); }; if (lav(q.ch) !== T) return ['trin', j(q)]; if (q.k !== 'fra') { if (br.filter((x) => x === q.ch).length !== 1 || !unik(br)) return ['trin-brikker', j(br)]; for (const x of br) if (x !== q.ch && S.lovligt(lav(x))) return ['et rigtigt ord dømmes forkert', lav(x)]; } nu = q.til; } });
  return { antal, trin: S.TRIN.length, fejl: Object.fromEntries(Object.entries(fejl).map(([k, l]) => [k, [l.length, ...new Set(l)].slice(0, 12)])), klap: Object.keys(K.STAVELSER).length, kaeder: S.TRIN.map((t) => t.fra + '>' + t.til).join(' ') };
}, N);
console.log(r.antal, `${r.klap} ord med stavelser, ${r.trin} trin fra ord til ord`); if (process.env.VIS) console.log(r.kaeder);
const e = Object.entries(r.fejl); for (const [k, l] of e) console.log('FEJL', k, l); console.log(e.length ? `${e.length} slags fejl` : 'Alt løst: præcis de svar, der skal være'); await browser.close(); process.exit(e.length ? 1 : 0);
