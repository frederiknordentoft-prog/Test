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
};
for (const [k, f] of Object.entries(PROEVER)) if (hvad === 'alle' || hvad === k) for (const [navn, tekst, fejl] of await s.A(f, +n)) { galt += fejl; console.log(fejl ? '✗' : '✓', k, navn, '–', tekst, fejl ? `${fejl} FEJL` : ''); }
await browser.close(); process.exit(galt ? 1 : 0);
