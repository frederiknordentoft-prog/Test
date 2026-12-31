import type { Leg } from '.';
import type { G } from '../engine/scene';
import { TAU, clamp, ease, lerp } from '../engine/util';
import { box, circle, clay, fill, line, path, shadow, sprite } from '../art/kit';
import { PONIES, pony } from '../art/pony';
import { VAND, klods, maalet, rende } from '../art/vej';
import { Vej, drawGoal, drawTile } from '../games/vej';
import { Stald } from '../games/vej-stald';
import { Vand } from '../games/vej-vand';

const flade = (g: G, key: string, c: string, d: string) => sprite(g, 'kort-' + key, 270, 270, (q) => { const s = q.createLinearGradient(0, -130, 0, 130); s.addColorStop(0, c); s.addColorStop(1, d); q.fillStyle = s; q.fillRect(-135, -135, 270, 270); });
const enh = (g: G, t: number, walk: number, s: number, vend = 1) => { g.save(); g.scale(s * vend, s); pony(g, { t, walk, happy: !walk, open: 0, look: { x: 0.6, y: 0 } }, PONIES.enhjoerning); g.restore(); };

/** Tre pile tændes én for én, og enhjørningen går et felt for hver, hen til regnbuen. */
function vej(g: G, t: number) {
  flade(g, 'vej', '#c9ecb0', '#9ad67f'); const k = 84, u = t % 6, trin = u < 0.8 ? 0 : Math.min(3, u - 0.8), i = Math.min(2, Math.floor(trin)), e = ease.inOut(clamp((trin - i) * 1.6)), P = [[-1, 0], [0, 0], [0, -1], [1, -1]].map(([x, y]) => [x * k, y * k + 10]);
  sprite(g, 'kort-vejfelter', 270, 270, (q) => { for (let y = -1; y < 1; y++) for (let x = -1; x < 2; x++) clay(q, box(x * k - 40, y * k - 28, 80, 80, 18), (x + y) % 2 ? '#8fd070' : '#b9ea98', y * k - 28, y * k + 52, 4); });
  g.save(); g.translate(P[3][0], P[3][1] + 32); g.scale(0.66, 0.66); drawGoal(g, t); g.restore(); const a = P[i], b = P[i + 1];
  g.save(); g.translate(lerp(a[0], b[0], e), lerp(a[1], b[1], e) + 34 - Math.sin(e * Math.PI) * 12); enh(g, t, trin > 0 && trin < 3 && e < 1 ? 1 : 0, 0.42); g.restore();
  g.save(); g.translate(0, 90); sprite(g, 'kort-vejraekke', 260, 100, (q) => { clay(q, box(-122, -40, 244, 82, 26), '#e2ab72', -40, 42, 6); }); g.restore(); ([1, 0, 1] as const).forEach((d, j) => { g.save(); g.translate((j - 1) * 76, 90); g.scale(0.7, 0.7); drawTile(g, { d, n: 1 }, trin > 0 && trin < 3 && i === j ? 1 : 0); g.restore(); });
}
/** Kassen kører op, så enhjørningen kan komme ud på engen. */
function stald(g: G, t: number) {
  flade(g, 'stald', '#f0cf9c', '#dcae74'); const u = t % 5.5, op = ease.inOut(clamp(u - 0.7)) * (1 - ease.inOut(clamp(u - 4.8) / 0.7)), frem = ease.inOut(clamp((u - 1.8) / 1.1)) * (1 - ease.inOut(clamp((u - 4.6) / 0.6)));
  sprite(g, 'kort-stald', 270, 270, (q) => { for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) clay(q, box(x * 84 - 40, y * 84 - 40, 80, 80, 16), '#e9c18a', y * 84 - 40, y * 84 + 40, 3); fill(q, box(92, -42, 60, 84, 0), '#a5e085'); for (const y of [-58, 42]) clay(q, box(100, y, 40, 16, 6), '#a8713c', y, y + 16, 3); });
  g.save(); g.translate(-84, -84); sprite(g, 'kort-halm', 110, 110, (q) => klods(q, 'halm', 76, 76, false)); g.restore(); g.save(); g.translate(-42, 84); sprite(g, 'kort-roer', 200, 110, (q) => klods(q, 'roer', 160, 74, false)); g.restore();
  g.save(); g.translate(84, -op * 84); sprite(g, 'kort-aebler', 120, 120, (q) => klods(q, 'aebler', 76, 76, true)); g.restore();
  g.save(); g.translate(-74 + frem * 158, 32); enh(g, t, frem > 0 && frem < 1 ? 1 : 0, 0.42); g.restore();
}
/** En rende drejes på plads, og vandet løber ned til møllen. */
function vand(g: G, t: number) {
  flade(g, 'vand', '#cdeeb4', '#a3da88'); const k = 86, u = t % 6, dr = ease.back(clamp((u - 0.9) / 0.4)), v = clamp((u - 1.4) / 1.3) * (1 - clamp((u - 5.5) / 0.4)), felt = (x: number, y: number, r: number, f: 'I' | 'L') => { g.save(); g.translate(x, y); g.rotate(r); sprite(g, 'kort-rende' + f, k + 4, k + 4, (q) => { clay(q, box(-k / 2 + 2, -k / 2 + 2, k - 4, k - 4, 16), '#bfe8a0', -k / 2, k / 2, 4); rende(q, f, k - 6); }); g.restore(); };
  felt(-k, -86, 0, 'I'); felt(-k, 0, 0, 'L'); felt(0, 0, (dr * Math.PI) / 2, 'I');
  const vej = path((q) => { q.moveTo(-k, -135); q.lineTo(-k, -36); q.quadraticCurveTo(-k, 0, -k + 40, 0); q.lineTo(46, 0); }); g.save(); g.lineCap = 'butt'; g.setLineDash([330 * Math.max(0.36, v), 999]); for (const [c, w] of [[VAND[0][0], 24], [VAND[0][1], 18]] as const) { g.strokeStyle = c; g.lineWidth = w; g.stroke(vej); } g.setLineDash([16, 26]); g.lineDashOffset = -t * 60; g.strokeStyle = VAND[0][2]; g.lineWidth = 4; g.save(); g.beginPath(); g.rect(-135, -135, v > 0 ? 92 + v * 130 : 92, v > 0.4 ? 270 : 130); g.clip(); g.stroke(vej); g.restore(); g.restore();
  g.save(); g.translate(84, 16); g.scale(0.72, 0.72); maalet(g, 'moelle', v >= 1 ? 1 : 0, t, 0); g.restore();
  // Fingeren viser, at man drejer
  if (u > 0.2 && u < 1.5) { g.save(); g.globalAlpha *= clamp((u - 0.2) * 5) * clamp((1.5 - u) * 5); g.strokeStyle = '#fffaf0'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 52, -0.6 + dr, 1 + dr); g.stroke(); fill(g, circle(Math.cos(1 + dr) * 52, Math.sin(1 + dr) * 52, 9), '#fffaf0'); g.restore(); }
  for (const [x, y] of [[-52, 96], [-104, 84], [10, 104]]) { shadow(g, x, y + 16, 18, 0.15); line(g, '#4d9f4f', 5, (q) => { q.moveTo(x, y + 16); q.lineTo(x, y); }); for (let i = 0; i < 5; i++) fill(g, circle(x + Math.cos((i * TAU) / 5 + 0.3) * 9, y - 4 + Math.sin((i * TAU) / 5 + 0.3) * 9, 7), x < -60 ? '#ffffff' : '#ff9ec4'); fill(g, circle(x, y - 4, 5), '#ffcb3a'); }
}

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'vej', spil: Vej, navn: 'valg.vej', oever: 'Planlægge en rute', kort: vej },
  { id: 'vej.stald', spil: Stald, navn: 'valg.vej.stald', oever: 'Tænke flere træk frem', kort: stald },
  { id: 'vej.vand', spil: Vand, navn: 'valg.vej.vand', oever: 'Følge og lede en vej', kort: vand },
];
