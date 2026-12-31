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
};
for (const [k, f] of Object.entries(PROEVER)) if (hvad === 'alle' || hvad === k) for (const [navn, tekst, fejl] of await s.A(f, +n)) { galt += fejl; console.log(fejl ? '✗' : '✓', k, navn, '–', tekst, fejl ? `${fejl} FEJL` : ''); }
await browser.close(); process.exit(galt ? 1 : 0);
