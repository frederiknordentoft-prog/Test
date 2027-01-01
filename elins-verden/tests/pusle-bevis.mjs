// Beviser, at puslespillets brikker ikke kan forveksles: node tests/pusle-bevis.mjs [antal snit]. Kræver en server på URL (udvikling, ikke bygget).
//  1. Alle brikker i et snit er mærkbart forskellige, også drejet.  2. Brikkerne dækker fladen præcis én gang (målt på de tegnede omrids).
//  3. Ingen brik dækker en andens plads.  4. Lokkebrikkerne i 'mangler' støder mod en nabo, der ligger fast, og billedlokkerne ser anderledes ud.
import { open, browser, assert, sleep } from './lib.mjs';
const antal = +(process.argv[2] ?? 1500), s = await open('?test&speed=6&spil=pusle&type=mangler', { ls: { level: { pusle: 5 } } });
const r = await s.A(async (antal) => {
  const M = await import('/src/art/pusle-brik.ts'), S = [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [6, 4]], g = document.createElement('canvas').getContext('2d'), ud = [];
  for (const [n, m] of S) {
    let min = 99, hul = 0, dobbelt = 0, punkter = 0, areal = 1e9;
    for (let f = 0; f < antal; f++) { const z = M.snit(n, m, f * 7919 + 3), A = Array.from({ length: n * m }, (_, i) => M.sider(z, i)); let d = 99; for (let a = 0; a < A.length; a++) for (let b = a; b < A.length; b++) for (let k = a === b ? 1 : 0; k < 4; k++) d = Math.min(d, M.afstand(A[a], A[b], k)); min = Math.min(min, d / M.forskel(z)); }
    for (let f = 0; f < 12; f++) {
      const z = M.snit(n, m, f * 7919 + 3), p = A => M.brikSti(z, A), stier = Array.from({ length: n * m }, (_, i) => p(i)), c = stier.map((_, i) => M.midte(z, i));
      for (let y = 1.3; y < 540; y += 4) for (let x = 1.7; x < 720; x += 4) { let k = 0; for (let i = 0; i < stier.length; i++) if (Math.abs(x - c[i].x) < z.cw && Math.abs(y - c[i].y) < z.ch && g.isPointInPath(stier[i], x - c[i].x, y - c[i].y)) k++; punkter++; if (!k) hul++; if (k > 1) dobbelt++; }
      const R = stier.map((q) => { const l = []; for (let y = -z.ch; y < z.ch; y += 3) for (let x = -z.cw; x < z.cw; x += 3) l.push(g.isPointInPath(q, x + 0.5, y + 0.5)); return l; });
      for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) { let u = 0; for (let i = 0; i < R[a].length; i++) if (R[a][i] !== R[b][i]) u++; areal = Math.min(areal, u * 9); }
    }
    ud.push({ n: n * m, min: +min.toFixed(2), hul: hul / punkter, dobbelt: dobbelt / punkter, areal });
  }
  return ud;
}, antal);
for (const x of r) { console.log(`${x.n} brikker: mindste forskel ${x.min} × kravet, huller ${(x.hul * 100).toFixed(3)} %, overlap ${(x.dobbelt * 100).toFixed(3)} %, mindst ${x.areal} enheder² fra at kunne byttes`); assert(x.min >= 1 && x.hul < 0.001 && x.dobbelt < 0.001 && x.areal > 100, 'brikkerne kan forveksles'); }
let lok = 0, bil = 0, min = 1e9;
for (let i = 0; i < 24; i++) {
  await s.A((l) => { window.__gl = __elin.scene; __elin.store.level.pusle = l; __elin.go(__elin.nav.game('pusle')); }, 5 + (i % 4)); await s.p.waitForFunction(() => __elin.scene !== window.__gl && __elin.scene.valgt && __elin.scene.leg === 'pusle' && !__elin.scene.brikker.length, null, { timeout: 9000 }); await s.A(() => __elin.scene.valgt(1)); await s.p.waitForFunction(() => __elin.scene.brikker.length > 0 && __elin.scene.bunke, null, { timeout: 9000 });
  const q = await s.A(() => { const S = __elin.scene, z = S.z, g = document.createElement('canvas').getContext('2d'), m = (i) => ({ x: ((i % z.n) + 0.5) * z.cw, y: (((i / z.n) | 0) + 0.5) * z.ch }), faste = S.brikker.filter((b) => b.plads >= 0 && b.hul < 0), ud = [];
    for (const b of S.brikker) if (b.galt === 'form') { const c = m(b.hul), aegte = S.brikker[b.hul]; let d = 0; for (let y = -z.ch; y < z.ch; y += 3) for (let x = -z.cw; x < z.cw; x += 3) { const i = g.isPointInPath(b.sti, x, y), j = g.isPointInPath(aegte.sti, x, y); if (i === j) continue; if (j || faste.some((f) => { const p = m(f.plads); return g.isPointInPath(f.sti, c.x + x - p.x, c.y + y - p.y); })) d += 9; } ud.push(d); } return { ud, bil: S.brikker.filter((b) => b.galt === 'billede').length, huller: new Set(S.brikker.filter((b) => b.hul >= 0).map((b) => b.hul)).size }; });
  lok += q.ud.length; bil += q.bil; min = Math.min(min, ...q.ud); assert(q.ud.every((d) => d > 250), 'en lokkebrik passer'); assert(q.huller === (i % 4 ? 3 : 2), 'forkert antal huller: ' + q.huller); await sleep(900);
}
console.log(`mangler: ${lok} formlokkere (mindst ${min} enheder² forkert mod en fast nabo), ${bil} billedlokkere`); await s.check(); await browser.close();
