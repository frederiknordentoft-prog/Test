import type { Leg } from '.';
import type { G } from '../engine/scene';
import { TAU, clamp, ease, lerp } from '../engine/util';
import { box, circle, clay, fill, line, oval, sprite } from '../art/kit';
import { kisteBag, kisteFor, plet, skilt, sommerfugl, sten, PLET, type Maling, type Sten } from '../art/perler';
import { Perler, bead } from '../games/perler';
import { Sort } from '../games/perler-sort';
import { Spejl } from '../games/perler-spejl';

const flade = (g: G, key: string, c: string, d: string) => sprite(g, 'kort-' + key, 270, 270, (q) => { const s = q.createLinearGradient(0, -130, 0, 130); s.addColorStop(0, c); s.addColorStop(1, d); q.fillStyle = s; q.fillRect(-135, -135, 270, 270); });

/** Perlerne på snoren skifter, og den, der mangler, flyver op fra skrinet. */
function perler(g: G, t: number) {
  flade(g, 'perler', '#fdeaf4', '#f6cfe2'); const u = t % 5, op = ease.inOut(clamp((u - 0.8) / 0.8)), P = [0, 1, 2, 3, 4].map((i) => [(i - 2) * 54, -52 + (4 - (i - 2) ** 2) * 7]), hop = (i: number) => Math.max(0, Math.sin(clamp((u - 2.1 - i * 0.18) / 0.3) * Math.PI)) * 14;
  line(g, '#c98ad8', 5, (q) => { q.moveTo(-140, -84); for (const [x, y] of P) q.lineTo(x, y); q.lineTo(140, -84); });
  [2, 3, 2, 3, 2].forEach((k, i) => { if (i === 4) return; g.save(); g.translate(P[i][0], P[i][1] - hop(i)); g.scale(0.6, 0.6); bead(g, k); g.restore(); }); const [x, y] = P[4];
  if (op < 1) { g.save(); g.translate(x, y); g.setLineDash([7, 6]); g.lineDashOffset = -t * 9; fill(g, circle(0, 0, 25), 'rgba(255,255,255,.85)'); line(g, '#c98ad8', 4, (q) => q.arc(0, 0, 24, 0, TAU)); g.setLineDash([]); g.restore(); }
  g.save(); g.translate(0, 82); sprite(g, 'kort-skrin', 260, 130, (q) => { clay(q, box(-104, -46, 208, 100, 26), '#b48bea', -46, 54, 7); clay(q, box(-88, -30, 176, 68, 18), '#f7bfd6', -30, 38, 3); }); g.restore();
  ([[4, -54], [3, 54]] as const).forEach(([k, a]) => { g.save(); g.translate(a, 84); g.scale(0.6, 0.6); bead(g, k); g.restore(); }); g.save(); g.translate(lerp(0, x, op), lerp(84, y, op) - Math.sin(op * Math.PI) * 26 - (op === 1 ? hop(4) : 0)); g.scale(0.6 + Math.sin(op * Math.PI) * 0.15, 0.6 + Math.sin(op * Math.PI) * 0.15); bead(g, 2); g.restore();
}
/** Ædelstenene hopper i hver sin kiste efter skiltet. */
function sort(g: G, t: number) {
  flade(g, 'sort', '#8f7ad8', '#6a56b8'); fill(g, oval(0, -40, 118, 96), 'rgba(255,250,235,.5)'); const l: Sten[] = [{ c: 0, s: 0, z: 1, m: 0 }, { c: 1, s: 3, z: 1, m: 0 }, { c: 0, s: 2, z: 1, m: 0 }, { c: 1, s: 1, z: 1, m: 0 }], n = Math.floor(t / 1.7) % 4, u = (t % 1.7) / 1.7, a = l[n], e = ease.inOut(clamp((u - 0.25) / 0.55));
  for (const s of [0, 1] as const) {
    const x = s ? 62 : -62, k = { t, aaben: 0.75 + (s === a.c ? Math.sin(e * Math.PI) * 0.25 : 0), glad: s === a.c && e > 0.9, look: { x: a.c ? 0.5 : -0.5, y: -0.6 }, seed: s }, K = s ? '#2fb3a4' : '#ff8a4a';
    g.save(); g.translate(x, 74); g.scale(0.56, 0.56); kisteBag(g, K, k); g.restore(); if (s === a.c && e < 0.98) { g.save(); g.beginPath(); g.rect(-135, -135, 270, 215); g.clip(); g.translate(lerp(0, x, e), lerp(-92, 60, e) - Math.sin(e * Math.PI) * 34); const z = (u < 0.12 ? u / 0.12 : 1) * (0.78 - e * 0.2); g.scale(z, z); g.rotate(e * 0.5 * (s ? 1 : -1)); sten(g, a); g.restore(); }
    g.save(); g.translate(x, 74); g.scale(0.56, 0.56); kisteFor(g, K); g.translate(0, 40); g.scale(0.72, 0.72); skilt(g, { a: 'c', v: s }); g.restore();
  }
}
/** Den ene vinge er malet, og den anden bliver malet magen til. Så basker den. */
const V: (Maling | null)[] = [{ c: 0, f: 0 }, { c: 2, f: 0 }, null, { c: 4, f: 0 }, { c: 3, f: 0 }, null, { c: 0, f: 0 }];
function spejl(g: G, t: number) {
  flade(g, 'spejl', '#bfe6fa', '#b5e3a0'); const u = t % 6.5, nr = [0, 1, 3, 4, 6], faerdig = u > 3.9, i = Math.min(5, Math.floor(u / 0.7)), h = V.map((p, j) => (p && nr.indexOf(j) < i ? p : null)), S = 0.54;
  g.save(); g.translate(0, 6 - (faerdig ? Math.abs(Math.sin(t * 5)) * 10 : 0)); g.scale(S, S); sommerfugl(g, 1, V, h, t, faerdig ? 0.62 + Math.abs(Math.cos(t * 5)) * 0.38 : 1, faerdig, (j) => { if (V[j]) { g.setLineDash([9, 8]); fill(g, circle(0, 0, PLET[j][2] * 0.9), 'rgba(255,255,255,.7)'); line(g, '#b59ad8', 5, (q) => q.arc(0, 0, PLET[j][2] * 0.9, 0, TAU)); g.setLineDash([]); } });
  if (i < 5) { const [x, y, r] = PLET[nr[i]], e = ease.inOut(clamp((u / 0.7 - i) * 1.4)); g.translate(lerp(150, x, e), lerp(210, y, e)); plet(g, V[nr[i]]!, r); } g.restore();
}

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'perler', spil: Perler, navn: 'valg.perler', oever: 'Mønstre', kort: perler },
  { id: 'perler.sort', spil: Sort, navn: 'valg.perler.sort', oever: 'Sortere og finde regler', kort: sort },
  { id: 'perler.spejl', spil: Spejl, navn: 'valg.perler.spejl', oever: 'Spejling og symmetri', kort: spejl },
];
