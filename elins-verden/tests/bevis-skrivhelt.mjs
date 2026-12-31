// Beviser, at de lavede opgaver hos feen og superheltene kan løses og kun har de svar, spillene godtager.
// node tests/bevis-skrivhelt.mjs (URL peger på en kørende vite). Hver slags prøves 400 gange på hvert af sine niveauer.
import { open, browser } from './lib.mjs';
const s = await open('?test');
const ud = await s.p.evaluate(async () => {
  const [P, L, S, V, H, R, { lines }, W] = await Promise.all(['games/skriv-prik', 'games/skriv-labyrint', 'games/skriv', 'games/helt-hvem', 'games/helt', 'games/helt-signal', 'lines', 'words'].map((f) => import(`/src/${f}.ts`)));
  const N = 400, fejl = {}, n = {}, F = (k, v) => { (fejl[k] ??= []).length < 3 && fejl[k].push(JSON.stringify(v).slice(0, 300)); }, hver = (navn, T, f) => { for (const sl of Object.keys(T)) for (let lv = T[sl][0]; lv <= T[sl][1]; lv++) for (let i = 0; i < N; i++) { n[navn] = (n[navn] ?? 0) + 1; f(sl, lv); } }, ens = (a) => new Set(a).size === a.length;
  // Stjernebilleder: rækkerne er uden gengangere, lokkestjernerne hører ikke til, og rækken følger en regel
  hver('prik', P.TYPER, (sl, lv) => { const o = P.lav(sl, lv), alle = [...o.raekker.flatMap((r) => r.ord), ...o.lok]; for (const r of o.raekker) { if (r.ord.length < 4 || !ens(r.ord) || r.vist >= r.ord.length) F('prik ' + sl, o); const v = r.ord.map((q) => (/^\d/.test(q) ? +q : P.ABC.indexOf(q) + 1)), t = v[1] - v[0]; if (sl !== 'bland' && sl !== 'gaet' && v.some((q, i) => i && q - v[i - 1] !== t)) F('prik trin ' + sl, o); if (sl === 'gaet' && (r.vist < (v[2] - v[1] === t ? 3 : 4) || v.some((q, i) => i > 2 && q - v[i - 1] !== v[i - 2] - v[i - 3]))) F('prik trin gaet', o); if (sl === 'bland' && r.ord.some((q, i) => i % 2 && (q !== P.ABC[+r.ord[i - 1] - 1] || (r.ord[i + 1] && +r.ord[i + 1] !== +r.ord[i - 1] + 1)))) F('prik bland', o); } if (o.raekker.length === 1 && !ens(alle)) F('prik lok ' + sl, o); if (o.raekker.some((r) => r.ord.some((q) => o.lok.includes(q)))) F('prik lok ' + sl, o); });
  // Haverne: et træ (én vej mellem to steder), og nøglerne kan nås, før deres låge åbnes
  hver('have', { blomst: L.TYPER.blomst, have: L.TYPER.have, noegle: L.TYPER.noegle, moerke: L.TYPER.moerke }, (sl, lv) => {
    const h = L.lavHave(sl, lv), A = h.c * h.r, kanter = h.gang.reduce((q, v) => q + v.length, 0) / 2, naa = (lukket) => { const set = new Set([h.start]); for (const x of set) for (const y of h.gang[x]) if (!lukket.some((l) => (l.a === x && l.b === y) || (l.a === y && l.b === x))) set.add(y); return set; };
    if (kanter !== A - 1 || naa([]).size !== A || h.start === h.maal || !ens(h.ting)) F('have træ ' + sl, h);
    let lukket = [...h.laase]; for (let i = 0; i < 9 && lukket.length; i++) { const kan = naa(lukket), aabn = lukket.filter((l) => kan.has(l.noegle)); if (!aabn.length) { F('have låst ' + sl, h); break; } lukket = lukket.filter((l) => !aabn.includes(l)); } if (h.laase.length && naa(h.laase).has(h.maal)) F('have låge uden nytte', h);
  });
  for (const [k, b] of [[3, 2], [3, 3], [4, 4], [4, 5], [4, 6], [5, 7]]) for (let i = 0; i < N; i++) { n.traade = (n.traade ?? 0) + 1; const r = L.lavTraade(k, b); for (let q = 0; q <= b; q++) if (!ens(r.map((v) => v[q]))) F('tråde', r); }
  // Tryllestaven
  for (const sl of Object.keys(S.TYPER)) for (let lv = S.TYPER[sl][0]; lv <= S.TYPER[sl][1]; lv++) { const ws = S.ORD[sl](lv); if (ws.length < 6 || !ens(ws)) F('ord få ' + sl, [lv, ws]); for (const w of ws) for (let i = 0; i < 40; i++) { n.ord = (n.ord ?? 0) + 1; const o = W.spell(w).toUpperCase(); if ([...o].some((c) => !S.GLYPHS[c]) || !('w.' + w in lines)) F('ord tegn', w);
    if (sl === 'mangler') { const h = S.hul(o, lv), m = h.valg.filter((c) => W.WORDS.some((q) => W.spell(q).toUpperCase() === o.slice(0, h.i) + c + o.slice(h.i + 1))); if (h.valg.length !== 3 || !ens(h.valg) || m.length !== 1 || m[0] !== o[h.i] || h.valg.some((c) => !S.GLYPHS[c])) F('hul', [o, h, m]); }
    if (sl === 'byg') { const b = S.bunke(o, lv), r = [...b]; for (const c of o) { const k = r.indexOf(c); if (k < 0) F('bunke', [o, b]); r.splice(k, 1); } if (r.some((c) => o.includes(c))) F('bunke', [o, b]); }
    if (sl === 'laes') { const a = S.andre(w); if (a.length !== 2 || !ens([w, ...a])) F('andre', [w, a]); } } }
  // Detektiven: hvert spor lægger mindst én ned, til sidst er der netop én, og alle spor kan siges
  hver('hvem', V.TYPER, (sl, lv) => {
    const o = V.lavSag(sl, lv), id = (l) => `helt.s.${l.nej ? 'ikke.' : ''}${l.k}`; let st = o.folk.map((_, i) => i); if (!ens(o.folk.map((p) => p.hvem))) F('hvem ens', o); if (o.folk.length !== V.antal(sl, lv)) F('hvem antal', o);
    for (const t of o.trin) { const ned = t.spor.map((q) => st.filter((i) => !V.alt(q, o.folk, i)).length); for (const q of t.spor) for (const l of q) { if (!V.passer(l, o.folk, o.tyv)) F('hvem falsk spor ' + sl, o); if (!(id(l) in lines)) F('hvem linje ' + id(l), 0); } if (ned[t.bedst] < 1) F('hvem uden nytte ' + sl, o); if (t.spor.length > 1 && ned.some((v, i) => i !== t.bedst && v > ned[t.bedst] - 2)) F('hvem bedst ' + sl, ned); if (t.spor[t.bedst].length > 1) for (const l of t.spor[t.bedst]) { const u = t.spor[t.bedst].filter((q) => q !== l); if (st.filter((i) => V.alt(u, o.folk, i)).length <= st.filter((i) => V.alt(t.spor[t.bedst], o.folk, i)).length) F('hvem led uden nytte', o); } st = st.filter((i) => V.alt(t.spor[t.bedst], o.folk, i)); }
    if (st.length !== 1 || st[0] !== o.tyv) F('hvem svar ' + sl, o); if (sl === 'direkte') { const A = o.trin.map((t) => t.spor[0]); if (A.some((_, j) => o.folk.filter((_, i) => A.every((q, k) => k === j || V.alt(q, o.folk, i))).length < 2)) F('hvem overflødig', o); }
  });
  // Superheltene: uanset hvilke rigtige valg hun tager, kan opgaven altid gøres færdig, og en bestemt ting er der kun én af
  hver('helt', H.TYPER, (sl, lv) => {
    const o = H.lavOpg(sl, lv), B = o.bord, orden = o.mode === 'raekke' || o.mode === 'foerst'; if (!ens(B.map((g) => g.k + g.c)) || B.length > 8) F('helt bord ' + sl, o); if (o.mode === 'ikke') { if (o.uden.length + o.parts.length !== 4 || B.length < o.parts.length) F('helt ikke', o); return; }
    if (o.plain && o.parts.some((p) => B.filter((g) => g.k === p.k).length !== 1)) F('helt tvivl', o); for (const p of o.parts) { const m = B.filter((g) => H.passer(p, g)).length; if (!m || m === B.length || (!p.som && m !== 1)) F('helt passer ' + sl, o); }
    const gaa = (ps, bord) => { if (!ps.length) return true; for (const p of orden ? ps.slice(0, 1) : ps) { const m = bord.filter((g) => H.passer(p, g)); if (!m.length || !m.every((g) => gaa(ps.filter((q) => q !== p), bord.filter((q) => q !== g)))) return false; } return true; }; if (!gaa(o.parts, B)) F('helt blindgyde ' + sl, o);
  });
  // Signalrummet: rækkerne holder sig til knapperne og gentager aldrig den samme tre gange
  for (let lv = 1; lv <= 8; lv++) for (const k of ['raek', 'bagl']) for (let i = 0; i < N; i++) { n.raek = (n.raek ?? 0) + 1; const [a, z] = R.SVAER[k][lv - 1], b = R.SVAER.knapper[lv - 1], r = R.lavRaek(z, b); if (a > z || r.length !== z || r.some((v, j) => v >= b || (j > 1 && v === r[j - 1] && v === r[j - 2]))) F('raek', r); }
  return { n, fejl };
});
await browser.close(); console.log(Object.entries(ud.n).map(([k, v]) => `${k}: ${v}`).join(', ')); const f = Object.entries(ud.fejl); for (const [k, v] of f) console.log('✗', k, v.join('\n   ')); console.log(f.length ? `${f.length} slags fejl` : '✓ alle kan løses og har kun de svar, spillet godtager'); process.exit(f.length ? 1 : 0);
