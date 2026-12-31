// Prøver de genererede opgaver i perler.* og vej.*: laver mange på alle niveauer og løser dem. Kræver en udviklingsserver på URL.
//   URL=http://localhost:4414/ node tests/smykke-skov.mjs [spil] [antal pr. type og niveau]
import { open, browser } from './lib.mjs';
const [hvad = 'alle', n = '40'] = process.argv.slice(2), s = await open('?test&hub'); let galt = 0;
const PROEVER = {
  stald: async (N) => {
    const m = await import('/src/games/vej-stald.ts'), ud = [];
    for (let lv = 1; lv <= 8; lv++) for (const [t, [a, z]] of Object.entries(m.TYPER)) if (lv >= a && lv <= z) {
      const d = []; let fejl = 0, t0 = performance.now(), top = 0;
      for (let i = 0; i < N; i++) {
        const t1 = performance.now(), b = m.lavBane(t, lv); top = Math.max(top, performance.now() - t1); let s = [...b.start], k = 0;
        // Følg hjælpen helt til målet, og regn efter, at det er den korteste vej
        const u = m.udforsk(b, b.start, 1e6), kort = u.afstand.get(u.afstand.keys().next().value);
        while (k < 40) { const q = m.bedste(b, s); if (!q) break; const [lo, hi] = m.spor(b, s, q[0]); if (q[1] < lo || q[1] > hi) fejl++; s = m.skub(b, s, q[0], q[1]); k++; }
        if (!b.brik.every((p, i) => p.kind !== 'pony' || s[i] === 7) || k !== kort || (b.gul >= 0 && !s.at(-1))) fejl++; d.push(k);
      }
      ud.push([`${lv} ${t}`, `skub ${Math.min(...d)}-${Math.max(...d)}, snit ${(d.reduce((a, b) => a + b) / N).toFixed(1)}, ${((performance.now() - t0) / N).toFixed(0)} ms (værst ${top.toFixed(0)})`, fejl]);
    }
    return ud;
  },
  vand: async (N) => {
    const m = await import('/src/games/vej-vand.ts'), ud = [];
    for (let lv = 1; lv <= 8; lv++) for (const [t, [a, z]] of Object.entries(m.TYPER)) if (lv >= a && lv <= z) {
      let fejl = 0, top = 0, l = 0, broer = 0; const t0 = performance.now();
      for (let i = 0; i < N; i++) {
        const t1 = performance.now(), b = m.lavBane(t, lv); top = Math.max(top, performance.now() - t1); l += b.loes.length; if (b.roer.some((r) => r?.form === 'X')) broer++;
        if (t === 'gaet') { const n = m.loeb(b, [b.kilder[b.svar]]).naaet; if (n.size !== 1 || !n.has(b.svar) || b.maal.length < 2) fejl++; for (const k of b.kilder) if (m.loeb(b, [k]).naaet.size !== 1) fejl++; continue; }
        if (m.loest(b)) fejl++; // må ikke være løst fra start
        const u = { ...b, roer: [...b.roer] }; for (const [c, r] of b.loes) { const q = b.roer[c]; if (q ? q.form !== r.form : !b.huller.includes(c)) fejl++; if (q?.fast && JSON.stringify(m.grupper(q)) !== JSON.stringify(m.grupper(r))) fejl++; u.roer[c] = r; } if (!m.loest(u)) fejl++;
        if (t === 'laeg') { const g = (r) => r.form + m.grupper(r).join(), har = b.bakke.map(g); for (const [c, r] of b.loes) if (!b.roer[c]) { const j = har.indexOf(g(r)); if (j < 0) fejl++; else har.splice(j, 1); } }
      }
      ud.push([`${lv} ${t}`, `længde ${(l / N).toFixed(1)}, broer ${broer}, ${((performance.now() - t0) / N).toFixed(1)} ms (værst ${top.toFixed(0)})`, fejl]);
    }
    return ud;
  },
  sort: async (N) => {
    const m = await import('/src/games/perler-sort.ts'), { passer, kode } = await import('/src/art/perler.ts'), ud = [];
    for (let lv = 1; lv <= 8; lv++) for (const [t, [a, z]] of Object.entries(m.TYPER)) if (lv >= a && lv <= z) {
      let fejl = 0, top = 0; const t0 = performance.now(), traek = {};
      for (let i = 0; i < N; i++) {
        const t1 = performance.now(), o = m.lav(t, lv); top = Math.max(top, performance.now() - t1); if (new Set(o.sten.map(kode)).size !== o.sten.length && t !== 'ens') fejl++;
        if (t === 'ens') { const u = m.ulige(o.sten); if (u.length !== 1 || u[0][0] !== o.ulige.i || u[0][1] !== o.ulige.a) fejl++; if (o.ulige.hvorfor.length && !o.ulige.hvorfor.includes(o.ulige.a)) fejl++; traek[o.ulige.a] = 1; }
        else if (t === 'gaet') { const n = o.skilte.filter((r) => o.sten.every((s) => passer(s, r) === passer(s, o.hemmelig))); if (n.length !== 1 || n[0] !== o.hemmelig) fejl++; traek[o.hemmelig.a] = 1; }
        else if (t === 'skema') { for (const q of o.zoner) if (o.sten.filter(q.ok).length !== 1) fejl++; }
        else { for (const s of o.sten) if (o.zoner.filter((q) => q.ok(s)).length !== 1) fejl++; for (const q of o.zoner) if (!o.sten.some(q.ok)) fejl++; if (t === 'ringe' && !m.entydig(o.ligger, o.sten, o.zoner.map((_, i) => i))) fejl++; traek[o.zoner[0].regel.a] = 1; }
      }
      ud.push([`${lv} ${t}`, `træk ${Object.keys(traek).sort().join('')}, ${((performance.now() - t0) / N).toFixed(1)} ms (værst ${top.toFixed(0)})`, fejl]);
    }
    return ud;
  },
  vej: async (N) => {
    const m = await import('/src/games/vej.ts'), ud = [], X = [0, 1, 0, -1], Y = [-1, 0, 1, 0];
    // En anden udgave af reglerne: gå ét felt ad gangen. 'bump' | 'hjem' | felt
    const gaa = (b, p, stop = true) => { let x = b.start % b.cols, y = Math.floor(b.start / b.cols), key = false; const st = new Set(); const er = () => stop && y * b.cols + x === b.goal;
      for (let o = 0; o < b.gange; o++) for (const c of p) for (let i = 0; i < c.n; i++) { x += X[c.d]; y += Y[c.d]; const f = y * b.cols + x; if (x < 0 || y < 0 || x >= b.cols || y >= b.rows || b.block.has(f) || (f === b.gate && !key)) return 'bump'; if (f === b.key) key = true; if (b.stars.includes(f)) st.add(f); if (er()) return st.size === b.stars.length ? 'hjem' : 'bump'; }
      return y * b.cols + x; };
    for (let lv = 1; lv <= 8; lv++) for (const [t, [a, z]] of Object.entries(m.TYPER)) if (lv >= a && lv <= z) {
      let fejl = 0, top = 0, brik = 0, skridt = 0, sv = 0; const t0 = performance.now(), sig = new Set();
      for (let i = 0; i < N; i++) {
        const t1 = performance.now(), b = m.lavBane(t, lv); top = Math.max(top, performance.now() - t1); brik += b.plan.length; skridt += b.plan.reduce((q, c) => q + c.n, 0) * b.gange; sig.add(JSON.stringify([b.start, b.goal, b.plan]));
        const C = [0, 1, 2, 3].flatMap((d) => (b.twice ? [{ d, n: 1 }, { d, n: 2 }] : [{ d, n: 1 }]));
        if (t === 'gaet') { if (gaa({ ...b, goal: -1 }, b.plan) !== b.goal || b.maal.filter((c) => c === b.goal).length !== 1 || new Set(b.maal).size !== b.maal.length || b.maal.includes(b.start)) fejl++; continue; }
        if (gaa(b, b.plan) !== 'hjem' || b.plan.length > b.slots || b.slots > 6) fejl++;
        if (t === 'gentag') { let n = 0; const L = b.slots, tael = (p) => { if (p.length === L) { if (gaa(b, p) === 'hjem') { n++; if (!m.hjemme(b, p)) fejl++; } return; } for (const c of C) tael([...p, c]); }; if (i < 40) { tael([]); sv += n; if (n !== b.loes.length) fejl++; } }
        if (t === 'fejl') { if (gaa(b, b.lagt) === 'hjem' || b.lagt.filter((c, j) => c.d !== b.plan[j].d || c.n !== b.plan[j].n).length !== 1) fejl++; }
        if (t === 'noegle' && gaa({ ...b, key: -1 }, b.plan) === 'hjem') fejl++;
      }
      ud.push([`${lv} ${t}`, `${(brik / N).toFixed(1)} brikker, ${(skridt / N).toFixed(1)} skridt, ${sig.size}/${N} forskellige${sv ? `, ${(sv / Math.min(N, 40)).toFixed(1)} svar` : ''}, ${((performance.now() - t0) / N).toFixed(0)} ms (værst ${top.toFixed(0)})`, fejl]);
    }
    return ud;
  },
  perler: async (N) => {
    const m = await import('/src/games/perler.ts'), ud = [];
    // Alle rytmer, der er set mindst to gange, og hvad de ville sætte på de tomme pladser
    const svar = (v) => { const n = v.length, s = new Set(); for (let p = 1; 2 * p <= n; p++) { const u = {}; let ok = true; v.forEach((x, i) => { if (x === null) return; if (u[i % p] === undefined) u[i % p] = x; else if (u[i % p] !== x) ok = false; }); if (ok && Object.keys(u).length === p) s.add(JSON.stringify(v.map((_, i) => u[i % p]))); } return s; };
    for (let lv = 1; lv <= 8; lv++) for (const [t, [a, z]] of Object.entries(m.TYPER)) if (lv >= a && lv <= z) {
      let fejl = 0, lang = 0; const sig = new Set(), t0 = performance.now();
      for (let i = 0; i < N; i++) {
        const j = m.lavKaede(t, lv), f = [...j.full]; lang = Math.max(lang, f.length); sig.add(j.full + j.gaps + (j.skidt?.i ?? '') + (j.skidt?.sym ?? '')); if (f.length > 14) fejl++;
        const vis = f.map((c, k) => (j.gaps.includes(k) ? null : c));
        if (['naeste', 'mangler', 'faerdig'].includes(t)) { const s = svar(vis); if (s.size !== 1 || !s.has(JSON.stringify(f))) fejl++; }
        if (t === 'vokser') { // antallet i hver gruppe vokser eller falder med én, og ingen fast rytme passer
          if (svar(vis).size) fejl++; const g = j.full.match(/(.)\1*/g).map((x) => x.length).join(''); if (!['1234', '4321', '11121314', '112233', '11213141', '111121131'].includes(g)) fejl++; }
        if (t === 'spejl' && (j.full !== f.toReversed().join('') || j.gaps.some((k) => j.gaps.includes(f.length - 1 - k)))) fejl++;
        if (t === 'to') { const del = (h) => svar(j.koder.map((k, q) => (j.gaps.includes(q) ? null : h(k - 100)))), c = del((k) => k % 4), s = del((k) => (k >> 2) % 4); if (c.size !== 1 || s.size !== 1) fejl++; const C = JSON.parse([...c][0]), S = JSON.parse([...s][0]); for (const g of j.gaps) if ((j.koder[g] - 100) % 4 !== C[g] || ((j.koder[g] - 100) >> 2) % 4 !== S[g] || !j.bakke.includes(j.koder[g])) fejl++; if (new Set(j.bakke).size !== j.bakke.length) fejl++; }
        if (t === 'fejl') { // præcis ét sted, hvor én ny perle gør rytmen hel
          const ser = j.koder ? [(k) => (k - 100) % 4, (k) => ((k - 100) >> 2) % 4].map((h) => j.koder.map((k, q) => h(q === j.skidt.i ? j.skidt.k : k))) : [f.map((c, q) => (q === j.skidt.i ? j.skidt.sym : c))], ny = ser.filter((r) => !svar(r).size); if (ny.length !== 1) { fejl++; continue; }
          const steder = new Set(); ny[0].forEach((x, q) => { for (const r of svar(ny[0].map((y, k) => (k === q ? null : y)))) if (JSON.parse(r)[q] !== x) steder.add(q); }); if (steder.size !== 1 || !steder.has(j.skidt.i)) fejl++; }
      }
      ud.push([`${lv} ${t}`, `${sig.size} forskellige af ${N}, længste ${lang}, ${((performance.now() - t0) / N).toFixed(1)} ms`, fejl]);
    }
    return ud;
  },
  spejl: async (N) => {
    const m = await import('/src/games/perler-spejl.ts'), ud = [], nm = JSON.stringify, nh = (h) => h.map((q) => nm([q.x, q.y, q.f])).sort().join();
    for (let lv = 1; lv <= 8; lv++) for (const [t, [a, z]] of Object.entries(m.TYPER)) if (lv >= a && lv <= z) {
      let fejl = 0, top = 0, fyld = 0, pal = 0; const t0 = performance.now(), se = (p) => (t === 'soe' ? m.iVand(p) : p);
      for (let i = 0; i < N; i++) {
        const t1 = performance.now(), o = m.lav(t, lv); top = Math.max(top, performance.now() - t1);
        if (t === 'find') { if (o.valg.filter((v) => nm(v.m) === nm(o.facit)).length !== 1 || o.valg.some((v) => (nm(v.m) === nm(o.facit)) !== !v.galt)) fejl++; continue; }
        if (t === 'klip') { // fold arket ud på en anden måde: hvert hul spejles i folden(e)
          const s = new Map(); for (const h of o.huller) for (const x of [h.x, -h.x]) for (const y of o.fold > 1 ? [h.y, 3 - h.y] : [h.y]) s.set(x + ',' + y, { x, y, f: h.f }); const f = nh([...s.values()].map((q) => ({ ...q, x: q.x || 0 })));
          if (o.ark.filter((q) => nh(q.h.map((r) => ({ ...r, x: r.x || 0 }))) === f).length !== 1 || nh(o.ark.find((q) => !q.galt).h.map((r) => ({ ...r, x: r.x || 0 }))) !== f) fejl++; continue; }
        const nye = o.facit.map((p, i) => [p, i]).filter(([p, i]) => p && !o.givet[i]); fyld += nye.length; pal += o.palet.length; if (nye.length < 3 || o.palet.length > 7) fejl++;
        for (const [p, i] of nye) if (o.palet.filter((q) => nm(se(q)) === nm(p)).length !== 1 || !o.vist[i]) fejl++; if (t === 'sne') for (let i = 0; i < 16; i++) if (nm(o.facit[i]) !== nm(o.facit[i % 4])) fejl++;
      }
      ud.push([`${lv} ${t}`, `at male ${(fyld / N).toFixed(1)}, palet ${(pal / N).toFixed(1)}, ${((performance.now() - t0) / N).toFixed(1)} ms (værst ${top.toFixed(0)})`, fejl]);
    }
    return ud;
  },
};
for (const [k, f] of Object.entries(PROEVER)) if (hvad === 'alle' || hvad === k) for (const [navn, tekst, fejl] of await s.A(f, +n)) { galt += fejl; console.log(fejl ? '✗' : '✓', k, navn, '–', tekst, fejl ? `${fejl} FEJL` : ''); }
await browser.close(); process.exit(galt ? 1 : 0);
